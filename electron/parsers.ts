import * as fs from 'fs/promises';
import * as path from 'path';
import { PDFParse } from 'pdf-parse';
import mammoth from 'mammoth';

// word-extractor has no bundled TypeScript types
// eslint-disable-next-line @typescript-eslint/no-require-imports
const WordExtractor = require('word-extractor');

export interface ParsedDocument {
  title: string;
  content: string;
  sourceName: string;
}

const SUPPORTED_EXTENSIONS = new Set(['.txt', '.md', '.pdf', '.doc', '.docx']);

export function isSupportedExtension(filePath: string): boolean {
  return SUPPORTED_EXTENSIONS.has(path.extname(filePath).toLowerCase());
}

function normalizeText(raw: string): string {
  return raw
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function parsePdf(filePath: string): Promise<string> {
  const data = await fs.readFile(filePath);
  const parser = new PDFParse({ data });
  try {
    const result = await parser.getText();
    return result.text ?? '';
  } finally {
    await parser.destroy();
  }
}

async function parseWordDoc(filePath: string, ext: string): Promise<string> {
  if (ext === '.docx') {
    try {
      const result = await mammoth.extractRawText({ path: filePath });
      if (result.value.trim()) {
        return result.value;
      }
    } catch {
      // Fall through to word-extractor if mammoth fails on an unusual docx
    }
  }
  const extractor = new WordExtractor();
  const doc = await extractor.extract(filePath);
  return doc.getBody() ?? '';
}

export async function parseDocumentFile(filePath: string): Promise<ParsedDocument> {
  const ext = path.extname(filePath).toLowerCase();
  if (!SUPPORTED_EXTENSIONS.has(ext)) {
    throw new Error(`Unsupported file type "${ext}". Use PDF, DOC, DOCX, TXT, or MD.`);
  }

  let rawText = '';
  if (ext === '.txt' || ext === '.md') {
    rawText = await fs.readFile(filePath, 'utf-8');
  } else if (ext === '.pdf') {
    rawText = await parsePdf(filePath);
  } else {
    rawText = await parseWordDoc(filePath, ext);
  }

  const content = normalizeText(rawText);
  if (!content) {
    throw new Error(`No readable text found in ${path.basename(filePath)}.`);
  }

  const sourceName = path.basename(filePath);
  const title = path.basename(filePath, ext);
  return { title, content, sourceName };
}
