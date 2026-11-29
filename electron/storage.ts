import { app } from 'electron';
import * as fs from 'fs/promises';
import * as path from 'path';

export interface ScriptItem {
  id: string;
  title: string;
  content: string;
  sourceName?: string;
  updatedAt: number;
}

const DEFAULT_SCRIPT: ScriptItem = {
  id: 'welcome-script',
  title: 'Quick Intro Script',
  content:
    'Welcome to Notch Local. Your teleprompter stays right beside your webcam while remaining hidden from screen sharing and recordings.\n\nClick the microphone icon to follow your voice locally using Whisper, or use auto-scroll at your preferred pace. You can drag this window anywhere on your screen, or snap it back to the top center.',
  updatedAt: Date.now(),
};

function getScriptsFilePath(): string {
  return path.join(app.getPath('userData'), 'scripts.json');
}

export async function loadScripts(): Promise<ScriptItem[]> {
  const filePath = getScriptsFilePath();
  try {
    const raw = await fs.readFile(filePath, 'utf-8');
    const parsed = JSON.parse(raw) as ScriptItem[];
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : [DEFAULT_SCRIPT];
  } catch {
    await saveScripts([DEFAULT_SCRIPT]);
    return [DEFAULT_SCRIPT];
  }
}

export async function saveScripts(scripts: ScriptItem[]): Promise<void> {
  const filePath = getScriptsFilePath();
  await fs.mkdir(path.dirname(filePath), { recursive: true });
  await fs.writeFile(filePath, JSON.stringify(scripts, null, 2), 'utf-8');
}
