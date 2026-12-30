/**
 * Break Chinese poetry lines after mid-sentence punctuation (，、；) while
 * greedily packing short consecutive clauses (e.g. "青箬笠，绿蓑衣，") onto
 * one line when their combined length fits comfortably (<= 9 chars).
 */
export function formatPoemLines(text: string | number, maxCharsPerLine = 9): string {
  const raw = String(text).trim();
  const segments = raw.match(/[^，、；]+[，、；]?/g);
  if (!segments || segments.length <= 1) return raw;

  const lines: string[] = [];
  let current = "";
  for (const seg of segments) {
    if (!current) {
      current = seg;
    } else if (current.length + seg.length <= maxCharsPerLine) {
      current += seg;
    } else {
      lines.push(current);
      current = seg;
    }
  }
  if (current) lines.push(current);
  return lines.join("\n");
}
