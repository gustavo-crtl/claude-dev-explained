// Environment variable names: where each one is read, whether its prefix makes
// it public, and whether the name suggests a secret. Values are never read:
// real .env files are only listed, and only example files are parsed.
const ENV_FILE = /^\.env(\..+)?$|\.env$/;
const EXAMPLE_ENV_FILE = /(example|sample|template|dist|defaults)/i;

const SECRET_NAME = /(SECRET|SERVICE_ROLE|PRIVATE|API_?KEY|_KEY$|^KEY$|ACCESS_?KEY|TOKEN|PASSWORD|PASSWD|CREDENTIAL|DATABASE_URL|DB_URL|CONNECTION_STRING|MONGO(DB)?_URI|POSTGRES(QL)?_URL)/i;

// Names that look like secrets but are public by design (the risk, when there
// is one, lives in the database rules: flaw 14, not flaw 3).
const PUBLIC_BY_DESIGN = [
  { pattern: /ANON_KEY$/i, note: "Supabase anon key is public by design; protection comes from RLS" },
  { pattern: /PUBLISHABLE_KEY$/i, note: "publishable keys (Stripe, Supabase, Clerk) are meant for the browser" },
  { pattern: /FIREBASE_API_KEY$/i, note: "Firebase web config is public by design; protection comes from security rules" },
  { pattern: /RECAPTCHA_SITE_KEY$|TURNSTILE_SITE_KEY$|SITE_KEY$/i, note: "captcha site keys are public" },
];

const REFERENCE_PATTERNS = [
  /\bprocess\.env\.([A-Za-z_][A-Za-z0-9_]*)/g,
  /\bprocess\.env\[\s*["'`]([A-Za-z_][A-Za-z0-9_]*)["'`]\s*\]/g,
  /\bimport\.meta\.env\.([A-Za-z_][A-Za-z0-9_]*)/g,
  /\bDeno\.env\.get\(\s*["'`]([A-Za-z_][A-Za-z0-9_]*)["'`]\s*\)/g,
  /\bos\.environ\[\s*["']([A-Za-z_][A-Za-z0-9_]*)["']\s*\]/g,
  /\bos\.environ\.get\(\s*["']([A-Za-z_][A-Za-z0-9_]*)["']/g,
  /\bos\.getenv\(\s*["']([A-Za-z_][A-Za-z0-9_]*)["']/g,
];

// const { A, B: renamed } = process.env
const DESTRUCTURING = /\{([^{}]+)\}\s*=\s*(?:process\.env|import\.meta\.env)\b/g;

// Vite and Astro built-ins, not user configuration.
const BUILT_IN = new Set(["MODE", "DEV", "PROD", "SSR", "BASE_URL", "SITE", "NODE_ENV"]);

export function isEnvFile(path) {
  return ENV_FILE.test(path.slice(path.lastIndexOf("/") + 1));
}

export function isExampleEnvFile(path) {
  return isEnvFile(path) && EXAMPLE_ENV_FILE.test(path.slice(path.lastIndexOf("/") + 1));
}

function lineAt(source, index) {
  let line = 1;
  for (let i = 0; i < index; i += 1) if (source.charCodeAt(i) === 10) line += 1;
  return line;
}

/** Every env var read in a source file, with its line. */
export function findEnvReferences(source) {
  const found = [];
  for (const pattern of REFERENCE_PATTERNS) {
    for (const match of source.matchAll(pattern)) {
      found.push({ name: match[1], line: lineAt(source, match.index) });
    }
  }
  for (const match of source.matchAll(DESTRUCTURING)) {
    const line = lineAt(source, match.index);
    for (const part of match[1].split(",")) {
      const name = part.split(":")[0].split("=")[0].trim();
      if (/^[A-Za-z_][A-Za-z0-9_]*$/.test(name)) found.push({ name, line });
    }
  }
  return found.filter((ref) => !BUILT_IN.has(ref.name));
}

/** Variable names declared in an example env file (values ignored). */
export function readExampleEnvNames(source) {
  const names = [];
  for (const rawLine of source.split(/\r?\n/)) {
    const match = rawLine.match(/^\s*(?:export\s+)?([A-Za-z_][A-Za-z0-9_]*)\s*=/);
    if (match) names.push(match[1]);
  }
  return names;
}

export function describeEnvName(name, publicPrefixes) {
  const isPublic = publicPrefixes.some((prefix) => name.startsWith(prefix));
  const publicByDesign = PUBLIC_BY_DESIGN.find((rule) => rule.pattern.test(name));
  const secretLike = !publicByDesign && SECRET_NAME.test(name);
  return {
    public: isPublic,
    secretLike,
    ...(publicByDesign ? { publicByDesign: publicByDesign.note } : {}),
    // The main input for flaw 3: a secret-looking name with a browser prefix.
    publicSecretName: isPublic && secretLike,
  };
}

/**
 * @param {string[]} files all walked files
 * @param {Map<string, {side: string}>} sideOf classification by path
 * @param {(file: string) => string | null} readSource
 * @param {string[]} publicPrefixes
 */
export function collectEnv(files, sideOf, readSource, publicPrefixes) {
  const variables = new Map();
  const variable = (name) => {
    if (!variables.has(name)) variables.set(name, { name, ...describeEnvName(name, publicPrefixes), references: [], declaredIn: [] });
    return variables.get(name);
  };

  for (const [file, info] of sideOf) {
    if (info.side === "database") continue;
    const source = readSource(file);
    if (source === null) continue;
    for (const ref of findEnvReferences(source)) {
      variable(ref.name).references.push({ file, line: ref.line, side: info.side });
    }
  }

  const envFiles = [];
  for (const file of files.filter(isEnvFile)) {
    const example = isExampleEnvFile(file);
    envFiles.push({ path: file, example });
    if (!example) continue; // real env files hold values: never opened
    const source = readSource(file);
    if (source === null) continue;
    for (const name of readExampleEnvNames(source)) variable(name).declaredIn.push(file);
  }

  const list = [...variables.values()].sort((a, b) => (a.name < b.name ? -1 : 1));
  for (const item of list) {
    item.references.sort((a, b) => (a.file < b.file ? -1 : a.file > b.file ? 1 : a.line - b.line));
    item.readInClientCode = item.references.some((ref) => ref.side === "client" || ref.side === "both");
  }
  return { variables: list, files: envFiles };
}
