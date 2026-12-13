// Calls to AI models (flaws 3 and 11): provider, side, and whether the file
// gives the model tools that act. Tools plus untrusted text is what turns a
// prompt injection into real damage.
import { readNamedImports, resolveImport } from "./classify.mjs";
import { packageForFile } from "./detect.mjs";
import { lineFinder, matchesWithLines } from "./text.mjs";

const PROVIDER_URLS = {
  OpenAI: /api\.openai\.com/,
  Anthropic: /api\.anthropic\.com/,
  Gemini: /generativelanguage\.googleapis\.com/,
  OpenRouter: /openrouter\.ai\/api/,
  Groq: /api\.groq\.com/,
  Mistral: /api\.mistral\.ai/,
  DeepSeek: /api\.deepseek\.com/,
  "Together AI": /api\.together\.xyz/,
};

const PROVIDER_IMPORTS = {
  OpenAI: /from\s+["']openai["']|require\(\s*["']openai["']\)|^\s*(from\s+openai\s+import|import\s+openai)\b|@ai-sdk\/openai/m,
  Anthropic: /from\s+["']@anthropic-ai\/sdk["']|require\(\s*["']@anthropic-ai\/sdk["']\)|^\s*(from\s+anthropic\s+import|import\s+anthropic)\b|@ai-sdk\/anthropic/m,
  Gemini: /@google\/generative-ai|@google\/genai|google\.generativeai|from\s+google\s+import\s+genai|@ai-sdk\/google/,
  "Vercel AI SDK": /from\s+["']ai["']/,
  LangChain: /@langchain\/|from\s+["']langchain|^\s*from\s+langchain/m,
};

const CALL_PATTERN = /\b(chat\.completions\.create|responses\.create|completions\.create|messages\.create|messages\.stream|generateText|streamText|generateObject|streamObject|generateContent|generateContentStream|invoke)\s*\(/g;
const TOOLS_PATTERN = /\btools\s*[:=]|\btool\(\s*\{|\bfunctions\s*:|\bfunction_call\b|\btool_choice\b|\bbind_tools\(|\bmaxSteps\b|\bstopWhen\b/;

function providersImportedIn(source) {
  const providers = new Set();
  for (const [name, pattern] of Object.entries(PROVIDER_IMPORTS)) if (pattern.test(source)) providers.add(name);
  return providers;
}

export function collectAiCalls(classified, readSource, packages = []) {
  const fileSet = new Set(classified.map((file) => file.path));
  const calls = [];
  for (const { path: file, side } of classified) {
    if (["database", "build", "test"].includes(side)) continue;
    const source = readSource(file);
    if (source === null) continue;
    const providers = providersImportedIn(source);
    // The client is often created in one file (lib/openai.ts) and used in another:
    // the file that calls it inherits the provider of the file it imports from.
    if (packages.length && CALL_PATTERN.test(source)) {
      const pkg = packageForFile(packages, file);
      for (const entry of readNamedImports(source)) {
        const target = resolveImport(entry.specifier, file, pkg, fileSet);
        const targetSource = target ? readSource(target) : null;
        if (targetSource) providersImportedIn(targetSource).forEach((name) => providers.add(name));
      }
    }
    CALL_PATTERN.lastIndex = 0;
    const lineOf = lineFinder(source);
    const urlHits = [];
    for (const [name, pattern] of Object.entries(PROVIDER_URLS)) {
      for (const { line } of matchesWithLines(source, new RegExp(pattern.source, "g"), lineOf)) {
        providers.add(name);
        urlHits.push({ provider: name, line, kind: "http" });
      }
    }
    if (providers.size === 0) continue;
    const sdkHits = matchesWithLines(source, CALL_PATTERN, lineOf).map(({ match, line }) => ({ line, kind: "sdk", call: match[1] }));
    const hits = [...urlHits, ...sdkHits].sort((a, b) => a.line - b.line);
    calls.push({
      file,
      side,
      providers: [...providers].sort(),
      calls: hits,
      hasTools: TOOLS_PATTERN.test(source),
    });
  }
  return calls;
}
