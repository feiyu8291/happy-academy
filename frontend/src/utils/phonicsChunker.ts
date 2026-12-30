const MULTI_GRAPHS = [
  "tion", "sion", "igh", "tch", "dge",
  "sh", "ch", "th", "ph", "wh", "ck", "ng", "qu",
  "ee", "ea", "oo", "oa", "ai", "ay", "oi", "oy", "ou", "ow", "au", "aw",
  "ar", "er", "ir", "or", "ur",
  "bl", "cl", "fl", "gl", "pl", "sl",
  "br", "cr", "dr", "fr", "gr", "pr", "tr",
  "st", "sp", "sk", "sm", "sn", "sw",
  "pp", "tt", "ll", "ss", "ff", "zz",
];

const R_CONTROLLED = new Set(["ar", "er", "ir", "or", "ur"]);
const ENDING_SOFT_E = new Set(["ge", "ce", "se", "ve", "le"]);
const VOWELS = new Set(["a", "e", "i", "o", "u"]);
const VOWEL_WITH_Y = new Set(["a", "e", "i", "o", "u", "y"]);

/**
 * High-frequency irregular or tricky phonics words where pure greedy matching fails.
 */
const SPECIAL_PHONICS_CHUNKS: Record<string, string[]> = {
  orange: ["o", "r", "a", "n", "ge"],
  apple: ["a", "pp", "le"],
  water: ["w", "a", "t", "er"],
  banana: ["b", "a", "n", "a", "n", "a"],
  animal: ["a", "n", "i", "m", "al"],
  purple: ["p", "ur", "p", "le"],
  circle: ["c", "ir", "c", "le"],
  pencil: ["p", "e", "n", "c", "i", "l"],
  rabbit: ["r", "a", "bb", "i", "t"],
  carrot: ["c", "a", "rr", "o", "t"],
  monkey: ["m", "o", "n", "k", "ey"],
  tiger: ["t", "i", "g", "er"],
  father: ["f", "a", "th", "er"],
  mother: ["m", "o", "th", "er"],
  brother: ["b", "r", "o", "th", "er"],
  sister: ["s", "i", "s", "t", "er"],
};

function preserveCase(raw: string, template: string[]): string[] {
  let offset = 0;
  return template.map((part) => {
    const slice = raw.slice(offset, offset + part.length);
    offset += part.length;
    return slice.length === part.length ? slice : part;
  });
}

/**
 * Split an English word into phonics grapheme chunks
 * (e.g. "orange" -> ["o", "r", "a", "n", "ge"], "sheep" -> ["sh", "ee", "p"], "cat" -> ["c", "at"]).
 */
export function splitWordToPhonicsChunks(word: string): string[] {
  const raw = word.trim();
  if (raw.length <= 2) return raw.split("");

  const lower = raw.toLowerCase();
  const special = SPECIAL_PHONICS_CHUNKS[lower];
  if (special) {
    return preserveCase(raw, special);
  }

  const tokens: string[] = [];
  let i = 0;

  while (i < raw.length) {
    // 1. Protect word-ending soft/silent-e digraphs (ge, ce, se, ve, le)
    //    so e.g. "...nge" becomes "...n + ge" instead of "...ng + e".
    if (i + 2 === raw.length && ENDING_SOFT_E.has(lower.slice(i, i + 2))) {
      tokens.push(raw.slice(i, i + 2));
      i += 2;
      continue;
    }

    // 2. Match multi-letter graphemes with context guards
    let matched = "";
    for (const g of MULTI_GRAPHS) {
      if (!lower.startsWith(g, i)) continue;
      // Avoid merging "ng" when it steals the "g" from a trailing "nge" (e.g. strange -> s-t-r-a-n-ge)
      if (g === "ng" && i + 3 === raw.length && lower[i + 2] === "e") continue;
      // Avoid merging r-controlled vowels (ar/er/ir/or/ur) when followed immediately by another vowel
      if (R_CONTROLLED.has(g) && VOWEL_WITH_Y.has(lower[i + g.length] || "")) continue;
      matched = raw.slice(i, i + g.length);
      break;
    }
    if (matched) {
      tokens.push(matched);
      i += matched.length;
      continue;
    }

    // 3. Group short vowel + single trailing consonant at word end (e.g. c + at, d + og, p + ig)
    const ch = lower[i];
    const next = lower[i + 1];
    if (
      VOWELS.has(ch) &&
      next &&
      !VOWELS.has(next) &&
      i + 2 === raw.length &&
      !MULTI_GRAPHS.some((g) => lower.startsWith(g, i + 1))
    ) {
      tokens.push(raw.slice(i, i + 2));
      i += 2;
      continue;
    }

    tokens.push(raw[i]);
    i += 1;
  }

  return tokens;
}
