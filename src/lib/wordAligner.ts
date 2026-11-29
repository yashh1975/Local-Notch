export interface ScriptToken {
  raw: string;
  normalized: string;
  index: number;
  paragraphIndex: number;
}

export function normalizeWord(word: string): string {
  return word
    .toLowerCase()
    .replace(/[\u2018\u2019']/g, '')
    .replace(/[^a-z0-9]/g, '');
}

export function tokenizeScript(text: string): ScriptToken[] {
  const paragraphs = text.split(/\n+/);
  const tokens: ScriptToken[] = [];
  let index = 0;

  paragraphs.forEach((paragraph, paragraphIndex) => {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    for (const raw of words) {
      const normalized = normalizeWord(raw);
      tokens.push({ raw, normalized, index, paragraphIndex });
      index += 1;
    }
  });

  return tokens;
}

function editDistance(a: string, b: string): number {
  if (a === b) return 0;
  if (Math.abs(a.length - b.length) > 2) return 3;

  const dp = Array.from({ length: a.length + 1 }, (_, i) => i);
  for (let j = 1; j <= b.length; j++) {
    let prev = dp[0];
    dp[0] = j;
    for (let i = 1; i <= a.length; i++) {
      const temp = dp[i];
      dp[i] = a[i - 1] === b[j - 1] ? prev : 1 + Math.min(prev, dp[i], dp[i - 1]);
      prev = temp;
    }
  }
  return dp[a.length];
}

function isTokenMatch(spoken: string, target: string): boolean {
  if (!spoken || !target) return false;
  if (spoken === target) return true;
  if (spoken.length >= 4 && target.length >= 4) {
    return editDistance(spoken, target) <= 1;
  }
  return false;
}

export function advanceWordCursor(
  tokens: ScriptToken[],
  currentIndex: number,
  transcript: string,
): number {
  if (tokens.length === 0) return 0;

  const spokenWords = transcript
    .split(/\s+/)
    .map(normalizeWord)
    .filter(Boolean);

  if (spokenWords.length === 0) return currentIndex;

  const tailWords = spokenWords.slice(-6);
  const windowStart = Math.max(0, currentIndex - 2);
  const windowEnd = Math.min(tokens.length - 1, currentIndex + 40);

  let bestIndex = currentIndex;
  let bestScore = 0;

  for (let idx = windowStart; idx <= windowEnd; idx++) {
    let score = 0;
    for (let offset = 0; offset < tailWords.length; offset++) {
      const scriptIdx = idx - (tailWords.length - 1 - offset);
      if (scriptIdx >= 0 && scriptIdx < tokens.length) {
        if (isTokenMatch(tailWords[offset], tokens[scriptIdx].normalized)) {
          score += 1;
        }
      }
    }

    if (score > bestScore && (score >= 2 || (tailWords.length === 1 && score === 1))) {
      bestScore = score;
      bestIndex = idx;
    }
  }

  if (bestIndex === currentIndex && tailWords.length > 0) {
    const lastSpoken = tailWords[tailWords.length - 1];
    if (lastSpoken.length >= 4) {
      const nearEnd = Math.min(tokens.length - 1, currentIndex + 15);
      for (let idx = currentIndex; idx <= nearEnd; idx++) {
        if (isTokenMatch(lastSpoken, tokens[idx].normalized)) {
          return Math.min(tokens.length - 1, idx + 1);
        }
      }
    }
  }

  return bestIndex > currentIndex ? Math.min(tokens.length - 1, bestIndex + 1) : bestIndex;
}
