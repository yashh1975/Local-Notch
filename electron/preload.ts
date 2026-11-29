import { contextBridge, ipcRenderer } from 'electron';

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

const api = {
  getWindowStatus: (): Promise<WindowStatus> => ipcRenderer.invoke('window:get-status'),
  setContentProtection: (enabled: boolean): Promise<WindowStatus> =>
    ipcRenderer.invoke('window:set-content-protection', enabled),
  setSkipTaskbar: (enabled: boolean): Promise<WindowStatus> =>
    ipcRenderer.invoke('window:set-skip-taskbar', enabled),
  setClickThrough: (enabled: boolean): Promise<WindowStatus> =>
    ipcRenderer.invoke('window:set-click-through', enabled),
  snapTopCenter: (): Promise<void> => ipcRenderer.invoke('window:snap-top-center'),
  resizePreset: (width: number, height: number): Promise<void> =>
    ipcRenderer.invoke('window:resize-preset', width, height),
  hideWindow: (): Promise<void> => ipcRenderer.invoke('window:hide'),
  closeApp: (): Promise<void> => ipcRenderer.invoke('app:close'),

  loadScripts: (): Promise<ScriptItem[]> => ipcRenderer.invoke('scripts:load'),
  saveScripts: (scripts: ScriptItem[]): Promise<void> => ipcRenderer.invoke('scripts:save', scripts),

  openDocumentDialog: (): Promise<ParsedDocument | null> => ipcRenderer.invoke('doc:open-dialog'),
  parseDocumentPath: (filePath: string): Promise<ParsedDocument> =>
    ipcRenderer.invoke('doc:parse-path', filePath),

  getCaptureSources: (): Promise<CaptureSourceInfo[]> => ipcRenderer.invoke('recorder:get-sources'),
  saveRecording: (buffer: ArrayBuffer, suggestedName: string): Promise<string | null> =>
    ipcRenderer.invoke('recorder:save-file', buffer, suggestedName),

  onShortcut: (
    callback: (action: 'toggle-play' | 'toggle-click-through' | 'toggle-skip-taskbar') => void,
  ): (() => void) => {
    const handler = (
      _event: Electron.IpcRendererEvent,
      action: 'toggle-play' | 'toggle-click-through' | 'toggle-skip-taskbar',
    ) => {
      callback(action);
    };
    ipcRenderer.on('shortcut:action', handler);
    return () => ipcRenderer.removeListener('shortcut:action', handler);
  },
};

contextBridge.exposeInMainWorld('notchApi', api);
