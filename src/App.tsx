import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  EyeOff,
  FileText,
  MousePointerClick,
  Pin,
  Shield,
  ShieldOff,
  Video,
  X,
  Minus,
} from 'lucide-react';
import { ScriptItem, WindowStatus } from './types';
import { useWhisper } from './lib/useWhisper';
import { TeleprompterView } from './components/TeleprompterView';
import { ScriptLibrary } from './components/ScriptLibrary';
import { RecorderView } from './components/RecorderView';
import { SmoothSlider } from './components/SmoothSlider';

type TabMode = 'prompter' | 'scripts' | 'recorder';

const NotchWaveformLogo: React.FC = () => (
  <svg width="24" height="16" viewBox="0 0 24 16" fill="none" aria-hidden="true">
    <rect x="0.75" y="0.75" width="22.5" height="14.5" rx="6" fill="#0B0C14" stroke="#E879F9" strokeOpacity="0.65" strokeWidth="1.2" />
    <rect x="5" y="5" width="2.4" height="6" rx="1.2" fill="url(#notchBarGrad)" />
    <rect x="9" y="2.6" width="2.4" height="10.8" rx="1.2" fill="url(#notchBarGrad)" />
    <rect x="13" y="3.8" width="2.4" height="8.4" rx="1.2" fill="url(#notchBarGrad)" />
    <rect x="17" y="5.6" width="2.4" height="4.8" rx="1.2" fill="url(#notchBarGrad)" />
    <defs>
      <linearGradient id="notchBarGrad" x1="0" y1="2" x2="0" y2="14" gradientUnits="userSpaceOnUse">
        <stop stopColor="#FFFFFF" />
        <stop offset="1" stopColor="#A78BFA" />
      </linearGradient>
    </defs>
  </svg>
);

export const App: React.FC = () => {
  const [tab, setTab] = useState<TabMode>('prompter');
  const [scripts, setScripts] = useState<ScriptItem[]>([]);
  const [activeScriptId, setActiveScriptId] = useState<string>('');
  const [cursorIndex, setCursorIndex] = useState(0);

  const [isPlaying, setIsPlaying] = useState(false);
  const [wpm, setWpm] = useState(140);
  const [fontSize, setFontSize] = useState(24);
  const [opacityPct, setOpacityPct] = useState(72);

  const [winStatus, setWinStatus] = useState<WindowStatus>({
    contentProtected: true,
    skipTaskbar: false,
    clickThrough: false,
    alwaysOnTop: true,
  });

  const whisper = useWhisper();

  const activeScript = useMemo(
    () => scripts.find((s) => s.id === activeScriptId) ?? scripts[0],
    [scripts, activeScriptId],
  );

  useEffect(() => {
    window.notchApi.getWindowStatus().then(setWinStatus);
    window.notchApi.loadScripts().then((loaded) => {
      setScripts(loaded);
      if (loaded[0]) setActiveScriptId(loaded[0].id);
    });
  }, []);

  useEffect(() => {
    return window.notchApi.onShortcut((action) => {
      if (action === 'toggle-play') {
        setIsPlaying((prev) => !prev);
      } else if (action === 'toggle-click-through' || action === 'toggle-skip-taskbar') {
        window.notchApi.getWindowStatus().then(setWinStatus);
      }
    });
  }, []);

  const handleSaveScripts = useCallback((updated: ScriptItem[]) => {
    setScripts(updated);
    window.notchApi.saveScripts(updated);
  }, []);

  const switchTab = async (nextTab: TabMode) => {
    setTab(nextTab);
    if (nextTab === 'prompter') {
      await window.notchApi.resizePreset(740, 300);
    } else {
      await window.notchApi.resizePreset(840, 540);
    }
  };

  const alpha = opacityPct / 100;
  const isGlassy = opacityPct <= 15;

  return (
    <div
      className={`notch-shell ${isGlassy ? 'glass-mode' : ''}`}
      style={{
        backgroundColor: `rgba(12, 14, 22, ${alpha})`,
      }}
    >
      <header className="notch-bar">
        <div className="drag-handle" title="Drag to move anywhere on screen">
          <NotchWaveformLogo />
          <span className="brand-name">Local Notch</span>
        </div>

        <nav className="tab-group">
          <button
            className={`tab-btn ${tab === 'prompter' ? 'active' : ''}`}
            onClick={() => switchTab('prompter')}
          >
            Prompter
          </button>
          <button
            className={`tab-btn ${tab === 'scripts' ? 'active' : ''}`}
            onClick={() => switchTab('scripts')}
          >
            <FileText size={12} />
            <span>Scripts</span>
          </button>
          <button
            className={`tab-btn ${tab === 'recorder' ? 'active' : ''}`}
            onClick={() => switchTab('recorder')}
          >
            <Video size={12} />
            <span>Recorder</span>
          </button>
        </nav>

        <div className="window-actions">
          <button
            className={`shield-pill ${winStatus.contentProtected ? 'protected' : 'exposed'}`}
            onClick={() =>
              window.notchApi
                .setContentProtection(!winStatus.contentProtected)
                .then(setWinStatus)
            }
            title="Toggle Windows screen-capture exclusion (WDA_EXCLUDEFROMCAPTURE)"
          >
            {winStatus.contentProtected ? <Shield size={12} /> : <ShieldOff size={12} />}
            <span>{winStatus.contentProtected ? 'Hidden in Share' : 'Visible'}</span>
          </button>

          <button
            className={`btn-icon ${winStatus.clickThrough ? 'active-blue' : ''}`}
            onClick={() =>
              window.notchApi.setClickThrough(!winStatus.clickThrough).then(setWinStatus)
            }
            title="Click-through mode (Ctrl+Shift+M or Alt+Shift+M)"
          >
            <MousePointerClick size={13} />
          </button>

          <button
            className={`btn-icon ${winStatus.skipTaskbar ? 'active-blue' : ''}`}
            onClick={() =>
              window.notchApi.setSkipTaskbar(!winStatus.skipTaskbar).then(setWinStatus)
            }
            title="Hide from Windows Taskbar / Alt+Tab (Ctrl+Shift+Tab)"
          >
            <EyeOff size={13} />
          </button>

          <button
            className="btn-icon"
            onClick={() => window.notchApi.snapTopCenter()}
            title="Snap back to top-center"
          >
            <Pin size={13} />
          </button>

          <SmoothSlider
            label="Glass"
            value={opacityPct}
            min={0}
            max={100}
            step={2}
            unit="%"
            title="Adjust glass opacity (0% = pure frosted glass)"
            onChange={setOpacityPct}
          />

          <button
            className="btn-icon"
            onClick={() => window.notchApi.hideWindow()}
            title="Hide window (Ctrl+Shift+H to restore)"
          >
            <Minus size={13} />
          </button>

          <button
            className="btn-icon danger"
            onClick={() => window.notchApi.closeApp()}
            title="Quit Local Notch"
          >
            <X size={13} />
          </button>
        </div>
      </header>

      <main className="notch-content">
        {tab === 'prompter' && (
          <TeleprompterView
            scriptText={activeScript?.content ?? ''}
            cursorIndex={cursorIndex}
            onCursorChange={setCursorIndex}
            isPlaying={isPlaying}
            onTogglePlay={() => setIsPlaying((p) => !p)}
            wpm={wpm}
            onWpmChange={setWpm}
            fontSize={fontSize}
            onFontSizeChange={setFontSize}
          />
        )}

        {tab === 'scripts' && (
          <ScriptLibrary
            scripts={scripts}
            activeId={activeScriptId}
            onSelect={(id) => {
              setActiveScriptId(id);
              setCursorIndex(0);
            }}
            onSaveAll={handleSaveScripts}
            onUseInPrompter={() => switchTab('prompter')}
          />
        )}

        {tab === 'recorder' && (
          <RecorderView onTranscribeAudio={(audio, ts) => whisper.transcribe(audio, ts)} />
        )}
      </main>
    </div>
  );
};
