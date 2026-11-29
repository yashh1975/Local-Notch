import React, { useState } from 'react';
import { FileUp, Plus, Trash2, Check } from 'lucide-react';
import { ScriptItem } from '../types';

interface ScriptLibraryProps {
  scripts: ScriptItem[];
  activeId: string;
  onSelect: (id: string) => void;
  onSaveAll: (scripts: ScriptItem[]) => void;
  onUseInPrompter: () => void;
}

export const ScriptLibrary: React.FC<ScriptLibraryProps> = ({
  scripts,
  activeId,
  onSelect,
  onSaveAll,
  onUseInPrompter,
}) => {
  const [importError, setImportError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const activeScript = scripts.find((s) => s.id === activeId) ?? scripts[0];

  const handleImportDialog = async () => {
    setImportError(null);
    try {
      const parsed = await window.notchApi.openDocumentDialog();
      if (!parsed) return;
      const newItem: ScriptItem = {
        id: `script-${Date.now()}`,
        title: parsed.title,
        content: parsed.content,
        sourceName: parsed.sourceName,
        updatedAt: Date.now(),
      };
      const updated = [newItem, ...scripts];
      onSaveAll(updated);
      onSelect(newItem.id);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleDrop = async (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
    setImportError(null);
    const file = e.dataTransfer.files?.[0] as (File & { path?: string }) | undefined;
    if (!file?.path) return;
    try {
      const parsed = await window.notchApi.parseDocumentPath(file.path);
      const newItem: ScriptItem = {
        id: `script-${Date.now()}`,
        title: parsed.title,
        content: parsed.content,
        sourceName: parsed.sourceName,
        updatedAt: Date.now(),
      };
      const updated = [newItem, ...scripts];
      onSaveAll(updated);
      onSelect(newItem.id);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : String(err));
    }
  };

  const handleCreateNew = () => {
    const newItem: ScriptItem = {
      id: `script-${Date.now()}`,
      title: 'Untitled Script',
      content: '',
      updatedAt: Date.now(),
    };
    onSaveAll([newItem, ...scripts]);
    onSelect(newItem.id);
  };

  const handleUpdateActive = (patch: Partial<ScriptItem>) => {
    if (!activeScript) return;
    const updated = scripts.map((s) =>
      s.id === activeScript.id ? { ...s, ...patch, updatedAt: Date.now() } : s,
    );
    onSaveAll(updated);
  };

  const handleDelete = (id: string) => {
    if (scripts.length <= 1) return;
    const remaining = scripts.filter((s) => s.id !== id);
    onSaveAll(remaining);
    if (activeId === id && remaining[0]) {
      onSelect(remaining[0].id);
    }
  };

  const wordCount = activeScript?.content.trim()
    ? activeScript.content.trim().split(/\s+/).length
    : 0;
  const estMinutes = Math.max(1, Math.round(wordCount / 135));

  return (
    <div
      className={`studio-grid ${isDragging ? 'drag-highlight' : ''}`}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDragging(true);
      }}
      onDragLeave={() => setIsDragging(false)}
      onDrop={handleDrop}
    >
      <aside className="studio-sidebar">
        <div className="sidebar-actions">
          <button className="btn-pill active-blue" onClick={handleImportDialog}>
            <FileUp size={14} />
            <span>Import PDF/DOC/TXT</span>
          </button>
          <button className="btn-icon" onClick={handleCreateNew} title="New blank script">
            <Plus size={14} />
          </button>
        </div>

        {importError && <div className="error-banner">{importError}</div>}

        <div className="script-list">
          {scripts.map((s) => (
            <div
              key={s.id}
              className={`script-list-item ${s.id === activeScript?.id ? 'selected' : ''}`}
              onClick={() => onSelect(s.id)}
            >
              <div className="script-item-meta">
                <strong>{s.title || 'Untitled'}</strong>
                {s.sourceName && <small>{s.sourceName}</small>}
              </div>
              {scripts.length > 1 && (
                <button
                  className="btn-icon danger"
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDelete(s.id);
                  }}
                  title="Delete script"
                >
                  <Trash2 size={12} />
                </button>
              )}
            </div>
          ))}
        </div>
      </aside>

      {activeScript && (
        <section className="studio-editor">
          <div className="editor-header">
            <input
              className="title-input"
              value={activeScript.title}
              onChange={(e) => handleUpdateActive({ title: e.target.value })}
              placeholder="Script title…"
            />
            <span className="meta-badge">
              {wordCount} words · ~{estMinutes} min
            </span>
            <button className="btn-pill active-green" onClick={onUseInPrompter}>
              <Check size={14} />
              <span>Present</span>
            </button>
          </div>
          <textarea
            className="script-textarea"
            value={activeScript.content}
            onChange={(e) => handleUpdateActive({ content: e.target.value })}
            placeholder="Paste your script here, or drop a .pdf, .doc, .docx, .txt, or .md file anywhere in this panel…"
          />
        </section>
      )}
    </div>
  );
};
