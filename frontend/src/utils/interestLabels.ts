const TRAILING_STOP_WORDS = new Set([
  "a",
  "an",
  "the",
  "and",
  "or",
  "with",
  "to",
  "for",
  "of",
  "in",
  "on",
  "at",
  "by",
  "into",
  "from",
  "that",
  "which",
  "who",
  "how",
  "why",
  "as",
  "feel",
  "about",
  "use",
]);

const FILLER_WORDS = new Set([
  "very",
  "really",
  "quite",
  "just",
  "actually",
  "basically",
  "different",
  "various",
  "specific",
  "everyday",
  "simple",
  "small",
  "new",
  "raw",
  "own",
  "closely",
  "effectively",
  "directly",
  "personally",
  "genuinely",
  "feel",
  "daily",
]);

function trimTrailingStopWords(words: string[]): string[] {
  const next = [...words];
  while (next.length > 2) {
    const last = next[next.length - 1]
      .toLowerCase()
      .replace(/[,.;:!?]+$/, "");
    if (TRAILING_STOP_WORDS.has(last) || (last === "people" && next.length > 3)) {
      next.pop();
    } else {
      break;
    }
  }
  return next;
}

function cleanPunctuation(text: string): string {
  return text.replace(/[,.;:!?]+$/g, "").trim();
}

/**
 * Produces a concise, readable 2–5 word display label for constellation nodes
 * without ellipsis truncation. The full original string remains preserved in
 * state and is sent to the backend/Gemini unchanged.
 */
export function condenseInterestLabel(rawText: string): string {
  const normalized = rawText.trim().replace(/\s+/g, " ");
  if (!normalized) return "";

  const initialWords = normalized.split(" ");
  if (initialWords.length <= 5 && normalized.length <= 44) {
    return cleanPunctuation(normalized);
  }

  let candidate = normalized
    .replace(/\s*\([^)]*\)/g, "")
    .split(/\s+[—–:]\s+/)[0]
    .trim();

  // Prefer the leading complete thought before coordinating or purpose clauses
  const splitMarkers = [
    " & ",
    " or ",
    ", ",
    " to ",
    " that ",
    " so ",
    " while ",
    " for ",
    " with ",
    " across ",
  ];

  for (const marker of splitMarkers) {
    const wordsNow = candidate.split(" ");
    if (wordsNow.length <= 5 && candidate.length <= 44) break;
    const idx = candidate.toLowerCase().indexOf(marker);
    if (idx > 0) {
      const left = candidate.slice(0, idx).trim();
      const leftWords = left.split(" ").filter(Boolean);
      if (leftWords.length >= 3 && leftWords.length <= 5 && left.length <= 44) {
        candidate = left;
        break;
      }
    }
  }

  // Drop low-signal filler modifiers if still longer than 5 words
  let words = candidate.split(" ").filter(Boolean);
  if (words.length > 5 || candidate.length > 44) {
    const compacted = words.filter(
      (w, idx) => idx === 0 || !FILLER_WORDS.has(w.toLowerCase())
    );
    if (compacted.length >= 2) {
      words = compacted;
    }
  }

  if (words.length > 5) {
    words = words.slice(0, 5);
  }

  words = trimTrailingStopWords(words);

  let result = cleanPunctuation(words.join(" "));
  if (result.length > 44 && words.length > 3) {
    words = trimTrailingStopWords(words.slice(0, words.length - 1));
    result = cleanPunctuation(words.join(" "));
  }

  return result || cleanPunctuation(initialWords.slice(0, 4).join(" "));
}

/**
 * Produces a concise display label for career destination stars without
 * ellipsis truncation. Short/medium names remain unchanged; longer compound
 * names keep their primary core phrase, while the full name is shown on hover
 * and in the revealed detail section.
 */
export function condenseCareerLabel(rawName: string): string {
  const normalized = rawName.trim().replace(/\s+/g, " ");
  if (!normalized) return "";

  const words = normalized.split(" ");
  if (words.length <= 4 && normalized.length <= 34) {
    return cleanPunctuation(normalized);
  }

  let candidate = normalized
    .replace(/\s*\([^)]*\)/g, "")
    .split(/\s+[—–:]\s+/)[0]
    .trim();

  const ampIdx = candidate.indexOf(" & ");
  if (ampIdx > 0) {
    const left = candidate.slice(0, ampIdx).trim();
    const leftWords = left.split(" ").filter(Boolean);
    if (leftWords.length >= 2 && leftWords.length <= 4 && left.length <= 34) {
      return cleanPunctuation(left);
    }
  }

  let candidateWords = candidate.split(" ").filter(Boolean);
  if (candidateWords.length > 4 || candidate.length > 34) {
    const compacted = candidateWords.filter(
      (w, idx) => idx === 0 || !FILLER_WORDS.has(w.toLowerCase())
    );
    if (compacted.length >= 2) {
      candidateWords = compacted;
    }
  }

  if (candidateWords.length > 4) {
    candidateWords = candidateWords.slice(0, 4);
  }
  candidateWords = trimTrailingStopWords(candidateWords);

  let result = cleanPunctuation(candidateWords.join(" "));
  if (result.length > 34 && candidateWords.length > 2) {
    candidateWords = trimTrailingStopWords(
      candidateWords.slice(0, candidateWords.length - 1)
    );
    result = cleanPunctuation(candidateWords.join(" "));
  }

  return result || cleanPunctuation(words.slice(0, 3).join(" "));
}

