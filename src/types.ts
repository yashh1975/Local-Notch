export interface ScriptItem {
  id: string;
  title: string;
  content: string;
  sourceName?: string;
  updatedAt: number;
}

export interface ParsedDocument {
  title: string;
  content: string;
  sourceName: string;
}

export interface CaptureSourceInfo {
  id: string;
  name: string;
  thumbnailDataUrl: string;
}

export interface WindowStatus {
  contentProtected: boolean;
  skipTaskbar: boolean;
  clickThrough: boolean;
  alwaysOnTop: boolean;
}

export interface NotchApi {
  getWindowStatus: () => Promise<WindowStatus>;
  setContentProtection: (enabled: boolean) => Promise<WindowStatus>;
  setSkipTaskbar: (enabled: boolean) => Promise<WindowStatus>;
  setClickThrough: (enabled: boolean) => Promise<WindowStatus>;
  snapTopCenter: () => Promise<void>;
  resizePreset: (width: number, height: number) => Promise<void>;
  hideWindow: () => Promise<void>;
  closeApp: () => Promise<void>;
  loadScripts: () => Promise<ScriptItem[]>;
  saveScripts: (scripts: ScriptItem[]) => Promise<void>;
  openDocumentDialog: () => Promise<ParsedDocument | null>;
  parseDocumentPath: (filePath: string) => Promise<ParsedDocument>;
  getCaptureSources: () => Promise<CaptureSourceInfo[]>;
  saveRecording: (buffer: ArrayBuffer, suggestedName: string) => Promise<string | null>;
  onShortcut: (cb: (action: 'toggle-play' | 'toggle-click-through' | 'toggle-skip-taskbar') => void) => () => void;
}

declare global {
  interface Window {
    notchApi: NotchApi;
  }
}
