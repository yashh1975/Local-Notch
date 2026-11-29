export interface ScriptToken {
  raw: string;
  index: number;
  paragraphIndex: number;
}

export function tokenizeScript(text: string): ScriptToken[] {
  const paragraphs = text.split(/\n+/);
  const tokens: ScriptToken[] = [];
  let index = 0;

  paragraphs.forEach((paragraph, paragraphIndex) => {
    const words = paragraph.trim().split(/\s+/).filter(Boolean);
    for (const raw of words) {
      tokens.push({ raw, index, paragraphIndex });
      index += 1;
    }
  });

  return tokens;
}
