// Small text helpers shared by the detectors.

/** Returns a function that maps a character index to its 1-based line. */
export function lineFinder(source) {
  const starts = [0];
  for (let i = 0; i < source.length; i += 1) if (source.charCodeAt(i) === 10) starts.push(i + 1);
  return (index) => {
    let low = 0;
    let high = starts.length - 1;
    while (low < high) {
      const middle = (low + high + 1) >> 1;
      if (starts[middle] <= index) low = middle;
      else high = middle - 1;
    }
    return low + 1;
  };
}

/** Every match of a global regex, with its line. */
export function matchesWithLines(source, pattern, lineOf = lineFinder(source)) {
  const found = [];
  for (const match of source.matchAll(pattern)) found.push({ match, line: lineOf(match.index) });
  return found;
}

/** The trimmed text of one line, cut to `max` characters (evidence snippets). */
export function lineText(source, line, max = 160) {
  const text = (source.split(/\r?\n/)[line - 1] || "").trim();
  return text.length > max ? `${text.slice(0, max - 1)}…` : text;
}

/**
 * Masks a secret for the report: never more than the first 4 characters.
 * Short values are fully hidden.
 */
export function maskSecret(value) {
  if (typeof value !== "string" || value.length < 12) return "****";
  return `${value.slice(0, 4)}****`;
}

/** Lines (1-based) whose text matches a non-global regex. */
export function linesMatching(source, pattern) {
  const lines = [];
  source.split(/\r?\n/).forEach((text, index) => {
    if (pattern.test(text)) lines.push(index + 1);
  });
  return lines;
}
