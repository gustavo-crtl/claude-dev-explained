// Database access: calls in the code (flaws 2, 7, 9), the Supabase schema
// with RLS and policies (flaws 9 and 14) and Firebase rules (flaw 14).
import { readNamedImports, resolveImport } from "./classify.mjs";
import { packageForFile } from "./detect.mjs";
import { lineFinder, lineText, matchesWithLines } from "./text.mjs";

const SUPABASE_OPERATIONS = /\.(select|insert|update|upsert|delete)\(/;

// Text of one call chain: from the match to the end of the statement.
function statementFrom(source, index, max = 600) {
  const rest = source.slice(index, index + max);
  const end = rest.search(/;\s*(\n|$)|\n\s*\n/);
  return end === -1 ? rest : rest.slice(0, end);
}

function filterColumns(statement) {
  const columns = [];
  for (const match of statement.matchAll(/\.(eq|neq|match|in|is|filter|gt|gte|lt|lte)\(\s*["'`]([\w.]+)["'`]/g)) columns.push(match[2]);
  for (const match of statement.matchAll(/\.match\(\s*\{([^}]*)\}/g)) {
    for (const key of match[1].matchAll(/([\w]+)\s*:/g)) columns.push(key[1]);
  }
  return [...new Set(columns)];
}

// Names that hold a service-role (RLS-bypassing) client in this file.
function serviceRoleNames(file, source, pkg, fileSet, readSource) {
  const names = new Set();
  if (/SERVICE_ROLE|sb_secret_|SUPABASE_SECRET/i.test(source)) {
    for (const match of source.matchAll(/\b(?:const|let|var)\s+([\w$]+)\s*=\s*createClient\(/g)) names.add(match[1]);
    for (const match of source.matchAll(/export\s+(?:async\s+)?function\s+([\w$]+)/g)) names.add(match[1]);
  }
  for (const entry of readNamedImports(source)) {
    const target = resolveImport(entry.specifier, file, pkg, fileSet);
    if (!target) continue;
    const targetSource = readSource(target);
    if (targetSource && /SERVICE_ROLE|sb_secret_|SUPABASE_SECRET/i.test(targetSource)) entry.names.forEach((name) => names.add(name));
  }
  return names;
}

function supabaseCalls(file, source, adminNames, lineOf) {
  const calls = [];
  for (const { match, line } of matchesWithLines(source, /([\w$]+)?(\)?)\s*\.from\(\s*["'`]([\w.-]+)["'`]\s*\)/g, lineOf)) {
    const statement = statementFrom(source, match.index);
    const operation = statement.match(SUPABASE_OPERATIONS);
    const receiver = match[1] || null;
    calls.push({
      file, line, library: "supabase", table: match[3],
      operation: operation ? operation[1] : "unknown",
      filters: filterColumns(statement),
      serviceRole: Boolean(receiver && adminNames.has(receiver)) || /admin|service/i.test(receiver || ""),
      ...(receiver ? { client: receiver } : {}),
    });
  }
  for (const { match, line } of matchesWithLines(source, /\.rpc\(\s*["'`]([\w]+)["'`]/g, lineOf)) {
    calls.push({ file, line, library: "supabase", function: match[1], operation: "rpc" });
  }
  // supabase.storage.from("bucket")
  for (const { match, line } of matchesWithLines(source, /\.storage\s*\.from\(\s*["'`]([\w.-]+)["'`]/g, lineOf)) {
    calls.push({ file, line, library: "supabase-storage", bucket: match[1], operation: "storage" });
  }
  // .storage.from() also matched the table pattern above: drop that duplicate.
  return calls.filter((call, index) => !(call.library === "supabase" && call.table && calls.some((other, j) => j !== index && other.library === "supabase-storage" && other.line === call.line && other.bucket === call.table)));
}

function prismaCalls(file, source, lineOf) {
  return matchesWithLines(source, /\b(?:prisma|db)\.([a-z][\w]*)\.(findUnique|findUniqueOrThrow|findFirst|findMany|create|createMany|update|updateMany|upsert|delete|deleteMany|count|aggregate)\(/g, lineOf)
    .map(({ match, line }) => {
      const statement = statementFrom(source, match.index);
      return { file, line, library: "prisma", model: match[1], operation: match[2], whereFields: [...new Set([...(statement.match(/where\s*:\s*\{([^}]*)\}/)?.[1] || "").matchAll(/([\w]+)\s*[:,}]/g)].map((m) => m[1]))], passesBody: /data\s*:\s*(req\.body|body|await\s+req\w*\.json\(\)|\{\s*\.\.\.)/.test(statement) };
    })
    .concat(matchesWithLines(source, /\bprisma\.\$(queryRawUnsafe|executeRawUnsafe|queryRaw|executeRaw)\b/g, lineOf).map(({ match, line }) => ({ file, line, library: "prisma", operation: match[1] })));
}

function drizzleCalls(file, source, lineOf) {
  return matchesWithLines(source, /\bdb\s*\.(select|insert|update|delete)\(\s*([\w$]+)?/g, lineOf).map(({ match, line }) => {
    const statement = statementFrom(source, match.index);
    const table = match[1] === "select" ? statement.match(/\.from\(\s*([\w$]+)/)?.[1] : match[2];
    return { file, line, library: "drizzle", operation: match[1], ...(table ? { table } : {}), passesBody: /\.(values|set)\(\s*(req\.body|body|\{\s*\.\.\.)/.test(statement) };
  });
}

function mongooseCalls(file, source, lineOf) {
  return matchesWithLines(source, /\b([A-Z][\w$]*)\.(find|findOne|findById|findByIdAndUpdate|findOneAndUpdate|findByIdAndDelete|findOneAndDelete|create|updateOne|updateMany|deleteOne|deleteMany|insertMany)\(/g, lineOf)
    .map(({ match, line }) => {
      const statement = statementFrom(source, match.index);
      return { file, line, library: "mongoose", model: match[1], operation: match[2], passesBody: /\(\s*[^,]*?,?\s*(req\.body|body)\s*[,)]/.test(statement) || /\(\s*req\.body\s*\)/.test(statement) };
    });
}

function sqlCalls(file, source, lineOf) {
  return matchesWithLines(source, /\b([\w$]+)\.query\(\s*([`"'])([^`"']{0,300})/g, lineOf).map(({ match, line }) => {
    const sql = match[3];
    const operation = (sql.trim().match(/^(select|insert|update|delete|with)\b/i)?.[1] || "unknown").toLowerCase();
    const table = sql.match(/\b(?:from|into|update)\s+([\w."]+)/i)?.[1]?.replace(/"/g, "");
    // Template literal with ${...} inside the SQL text: string-built query.
    return { file, line, library: "sql", client: match[1], operation, ...(table ? { table } : {}), interpolated: match[2] === "`" && sql.includes("${") };
  });
}

function sqlalchemyCalls(file, source, lineOf) {
  return matchesWithLines(source, /\b(session|db)\.(query|get|execute|add|delete|merge|scalars?)\(\s*([\w.]+)?/g, lineOf).map(({ match, line }) => ({
    file, line, library: "sqlalchemy", operation: match[2], ...(match[3] ? { model: match[3] } : {}),
    interpolated: /f["'][^"']*\b(select|update|delete|insert)\b/i.test(lineText(source, line, 400)),
  }));
}

function firestoreCalls(file, source, lineOf) {
  const calls = [];
  for (const { match, line } of matchesWithLines(source, /\b(collection|doc)\(\s*[\w$]+\s*,\s*["'`]([\w-]+)["'`]/g, lineOf)) {
    calls.push({ file, line, library: "firestore", collection: match[2], operation: match[1] });
  }
  for (const { match, line } of matchesWithLines(source, /\.collection\(\s*["'`]([\w-]+)["'`]\s*\)/g, lineOf)) {
    calls.push({ file, line, library: "firestore", collection: match[1], operation: "collection" });
  }
  return calls;
}

/**
 * Database calls in code files.
 * @param {{path: string, side: string}[]} classified
 */
export function collectDatabaseCalls(classified, packages, librariesByRoot, readSource, supabaseRoots = new Set()) {
  const fileSet = new Set(classified.map((file) => file.path));
  const calls = [];
  for (const { path: file, side } of classified) {
    if (["database", "build", "test"].includes(side)) continue;
    const source = readSource(file);
    if (source === null) continue;
    const pkg = packageForFile(packages, file);
    const libraries = librariesByRoot.get(pkg.root) || { orm: [] };
    const lineOf = lineFinder(source);
    const found = [];
    // The client is often imported (db, admin): trust the stack, not the name.
    if (/\.(from|rpc)\(\s*["'`]/.test(source) && (supabaseRoots.has(pkg.root) || /supabase/i.test(source))) {
      found.push(...supabaseCalls(file, source, serviceRoleNames(file, source, pkg, fileSet, readSource), lineOf));
    }
    if (libraries.orm.includes("Prisma")) found.push(...prismaCalls(file, source, lineOf));
    if (libraries.orm.includes("Drizzle")) found.push(...drizzleCalls(file, source, lineOf));
    if (libraries.orm.includes("Mongoose")) found.push(...mongooseCalls(file, source, lineOf));
    if (libraries.orm.includes("pg") || libraries.orm.includes("postgres.js") || /\b(mysql2?|sqlite3?|better-sqlite3)\b/.test(source)) found.push(...sqlCalls(file, source, lineOf));
    if (file.endsWith(".py") && (libraries.orm.includes("SQLAlchemy") || libraries.orm.includes("SQLModel"))) found.push(...sqlalchemyCalls(file, source, lineOf));
    if (/firebase\/firestore|firebase-admin|google\.cloud\.firestore/.test(source)) found.push(...firestoreCalls(file, source, lineOf));
    for (const call of found) calls.push({ ...call, side });
  }
  return calls.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line));
}

// --- SQL schema ----------------------------------------------------------------

const IDENTIFIER = String.raw`(?:"?([\w]+)"?\.)?"?([\w]+)"?`;
const NOT_COLUMNS = new Set(["constraint", "primary", "foreign", "unique", "check", "exclude", "like"]);

function splitStatements(sql) {
  const statements = [];
  let start = 0;
  let inString = false;
  let dollarTag = null;
  for (let i = 0; i < sql.length; i += 1) {
    if (dollarTag) {
      if (sql.startsWith(dollarTag, i)) {
        i += dollarTag.length - 1;
        dollarTag = null;
      }
      continue;
    }
    const char = sql[i];
    if (inString) {
      if (char === "'") inString = false;
      continue;
    }
    if (char === "-" && sql[i + 1] === "-") {
      const end = sql.indexOf("\n", i);
      i = end === -1 ? sql.length : end;
      continue;
    }
    if (char === "'") inString = true;
    else if (char === "$") {
      const tag = sql.slice(i).match(/^\$[\w]*\$/);
      if (tag) {
        dollarTag = tag[0];
        i += tag[0].length - 1;
      }
    } else if (char === ";") {
      statements.push({ text: sql.slice(start, i), index: start });
      start = i + 1;
    }
  }
  if (sql.slice(start).trim()) statements.push({ text: sql.slice(start), index: start });
  return statements;
}

function balancedAfter(text, keywordPattern) {
  const match = text.match(keywordPattern);
  if (!match) return null;
  let depth = 0;
  const begin = match.index + match[0].length;
  for (let i = begin; i < text.length; i += 1) {
    if (text[i] === "(") depth += 1;
    else if (text[i] === ")") {
      depth -= 1;
      if (depth === 0) return text.slice(begin + 1, i).replace(/\s+/g, " ").trim();
    }
  }
  return null;
}

/** Tables, RLS, policies and storage buckets from SQL files. */
export function parseSqlSchema(files, readSource) {
  const tables = new Map();
  const policies = [];
  const buckets = [];
  const tableKey = (schema, name) => `${(schema || "public").toLowerCase()}.${name.toLowerCase()}`;
  const table = (schema, name) => {
    const key = tableKey(schema, name);
    if (!tables.has(key)) tables.set(key, { schema: (schema || "public").toLowerCase(), name: name.toLowerCase(), file: null, line: null, columns: [], rls: false, rlsLine: null, policies: [] });
    return tables.get(key);
  };

  for (const file of files) {
    const sql = readSource(file);
    if (sql === null) continue;
    const lineOf = lineFinder(sql);
    for (const statement of splitStatements(sql)) {
      const trimmedOffset = statement.text.search(/\S/);
      if (trimmedOffset === -1) continue;
      // Skip leading comment lines so the line points at the statement itself.
      let offset = trimmedOffset;
      const body = statement.text.slice(offset);
      const commentSkip = body.match(/^(\s*--[^\n]*\n)+\s*/);
      if (commentSkip) offset += commentSkip[0].length;
      const text = statement.text.slice(offset);
      const line = lineOf(statement.index + offset);

      let match = text.match(new RegExp(String.raw`^create\s+table\s+(?:if\s+not\s+exists\s+)?${IDENTIFIER}\s*\(([\s\S]*)\)`, "i"));
      if (match) {
        const entry = table(match[1], match[2]);
        entry.file = file;
        entry.line = line;
        // RLS only matters where the database is reachable with a public key (Supabase).
        entry.supabase = /(^|\/)supabase\//.test(file);
        entry.columns = match[3].split(/,\s*\n|\n/).map((part) => part.trim().match(/^"?([\w]+)"?\s+\w/)?.[1]).filter((name) => name && !NOT_COLUMNS.has(name.toLowerCase()));
        continue;
      }
      match = text.match(new RegExp(String.raw`^alter\s+table\s+(?:if\s+exists\s+)?(?:only\s+)?${IDENTIFIER}\s+(enable|disable|force)\s+row\s+level\s+security`, "i"));
      if (match) {
        const entry = table(match[1], match[2]);
        entry.rls = match[3].toLowerCase() !== "disable";
        entry.rlsLine = line;
        entry.rlsFile = file;
        continue;
      }
      match = text.match(new RegExp(String.raw`^create\s+policy\s+("[^"]+"|[\w]+)\s+on\s+${IDENTIFIER}([\s\S]*)$`, "i"));
      if (match) {
        const rest = match[4];
        const policy = {
          name: match[1].replace(/"/g, ""),
          table: `${(match[2] || "public").toLowerCase()}.${match[3].toLowerCase()}`,
          command: (rest.match(/\bfor\s+(all|select|insert|update|delete)\b/i)?.[1] || "all").toLowerCase(),
          roles: (rest.match(/\bto\s+([\w,\s]+?)(?=\s+(using|with)\b|$)/i)?.[1] || "public").split(",").map((role) => role.trim().toLowerCase()),
          using: balancedAfter(rest, /\busing\s*(?=\()/i),
          withCheck: balancedAfter(rest, /\bwith\s+check\s*(?=\()/i),
          file,
          line,
        };
        policy.alwaysTrue = [policy.using, policy.withCheck].some((expr) => expr !== null && /^\(?\s*true\s*\)?$/i.test(expr));
        policies.push(policy);
        continue;
      }
      if (/^insert\s+into\s+storage\.buckets/i.test(text)) {
        buckets.push({ file, line, text: lineText(text, 1, 200), public: /\btrue\b/i.test(text) && /\bpublic\b/i.test(text) });
      } else if (/^update\s+storage\.buckets\s+set\s+public\s*=\s*true/i.test(text)) {
        buckets.push({ file, line, text: lineText(text, 1, 200), public: true });
      }
    }
  }

  for (const policy of policies) {
    const [schema, name] = policy.table.split(".");
    table(schema, name).policies.push(policy);
  }
  const list = [...tables.values()].filter((entry) => entry.file || entry.rlsLine || entry.policies.length);
  return { tables: list.sort((a, b) => (a.name < b.name ? -1 : 1)), buckets };
}

// --- Firebase rules ----------------------------------------------------------

export function parseFirebaseRules(files, readSource) {
  const findings = [];
  for (const file of files) {
    const source = readSource(file);
    if (source === null) continue;
    source.split(/\r?\n/).forEach((text, index) => {
      const line = index + 1;
      if (/allow\s+[\w,\s]+:\s*if\s+true\s*;?/.test(text) || /allow\s+[\w,\s]+\s*;/.test(text)) {
        findings.push({ file, line, kind: "open", text: text.trim() });
      } else if (/request\.time\s*<\s*timestamp\.date\(/.test(text)) {
        findings.push({ file, line, kind: "test-mode-expiry", text: text.trim() });
      } else if (/["']\.(read|write)["']\s*:\s*(true|["']true["'])/.test(text)) {
        findings.push({ file, line, kind: "open", text: text.trim() });
      } else if (/request\.auth\s*!=\s*null|request\.auth\.uid/.test(text)) {
        findings.push({ file, line, kind: "auth-check", text: text.trim() });
      }
    });
  }
  return findings;
}
