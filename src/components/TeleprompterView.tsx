import React, { useEffect, useMemo, useRef } from 'react';
import { Pause, Play, RotateCcw } from 'lucide-react';
import { ScriptToken, tokenizeScript } from '../lib/wordAligner';
import { SmoothSlider } from './SmoothSlider';

interface TeleprompterViewProps {
  scriptText: string;
  cursorIndex: number;
  onCursorChange: (index: number) => void;
  isPlaying: boolean;
  onTogglePlay: () => void;
  wpm: number;
  onWpmChange: (wpm: number) => void;
  fontSize: number;
  onFontSizeChange: (size: number) => void;
}

export const TeleprompterView: React.FC<TeleprompterViewProps> = ({
  scriptText,
  cursorIndex,
  onCursorChange,
  isPlaying,
  onTogglePlay,
  wpm,
  onWpmChange,
  fontSize,
  onFontSizeChange,
}) => {
  const activeWordRef = useRef<HTMLSpanElement | null>(null);
  const tokens = useMemo(() => tokenizeScript(scriptText), [scriptText]);

  const paragraphs = useMemo(() => {
    const groups: ScriptToken[][] = [];
    for (const token of tokens) {
      if (!groups[token.paragraphIndex]) groups[token.paragraphIndex] = [];
      groups[token.paragraphIndex].push(token);
    }
    return groups;
  }, [tokens]);

  useEffect(() => {
    activeWordRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
  }, [cursorIndex]);

  useEffect(() => {
    if (!isPlaying || tokens.length === 0) return;
    const intervalMs = Math.max(80, Math.round(60000 / Math.max(40, wpm)));
    const timer = window.setInterval(() => {
      onCursorChange(Math.min(tokens.length - 1, cursorIndex + 1));
    }, intervalMs);
    return () => window.clearInterval(timer);
  }, [isPlaying, wpm, cursorIndex, tokens.length, onCursorChange]);

  const progressPct = tokens.length > 0 ? Math.round(((cursorIndex + 1) / tokens.length) * 100) : 0;

  return (
    <div className="teleprompter-root">
      <div className="prompter-controls">
        <button
          className={`btn-pill ${isPlaying ? 'active-blue' : ''}`}
          onClick={onTogglePlay}
          title="Play/Pause auto-scroll (Ctrl+Shift+Space)"
        >
          {isPlaying ? <Pause size={14} /> : <Play size={14} />}
          <span>{isPlaying ? 'Pause' : 'Scroll'}</span>
        </button>

        <button className="btn-icon" onClick={() => onCursorChange(0)} title="Restart script">
          <RotateCcw size={14} />
        </button>

        <SmoothSlider
          label="Aa"
          value={fontSize}
          min={14}
          max={48}
          step={1}
          unit="px"
          title="Adjust font size (scroll wheel or +/-)"
          onChange={onFontSizeChange}
        />

        <SmoothSlider
          label="Speed"
          value={wpm}
          min={60}
          max={280}
          step={5}
          unit=" wpm"
          title="Adjust auto-scroll speed (scroll wheel or +/-)"
          onChange={onWpmChange}
        />

        <span className="progress-chip">{progressPct}%</span>
      </div>

      <div className="prompter-viewport" style={{ fontSize: `${fontSize}px` }}>
        {paragraphs.length === 0 ? (
          <p className="empty-hint">No script loaded. Open Scripts to write or import PDF, DOC, DOCX, or TXT.</p>
        ) : (
          paragraphs.map((para, pIdx) => (
            <p key={pIdx} className="prompter-paragraph">
              {para.map((tok) => {
                const stateClass =
                  tok.index < cursorIndex
                    ? 'word-spoken'
                    : tok.index === cursorIndex
                      ? 'word-current'
                      : 'word-upcoming';
                return (
                  <span
                    key={tok.index}
                    ref={tok.index === cursorIndex ? activeWordRef : undefined}
                    className={`word-token ${stateClass}`}
                    onClick={() => onCursorChange(tok.index)}
                  >
                    {tok.raw}{' '}
                  </span>
                );
              })}
            </p>
          ))
        )}
      </div>
    </div>
  );
};
