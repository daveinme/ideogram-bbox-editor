import { useState, useCallback } from 'react';
import { useStore, buildJSON } from '../store';
import ImportModal from './ImportModal';

// Minimal JSON syntax highlighter — returns HTML string
function highlight(json) {
  return json
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(
      /("(?:[^"\\]|\\.)*")(\s*:)?|(\b\d+\.?\d*\b)|(true|false|null)|([{}[\],])/g,
      (match, str, colon, num, kw, punct) => {
        if (str && colon)  return `<span class="json-key">${str}</span><span class="json-punct">:</span>`;
        if (str)           return `<span class="json-str">${str}</span>`;
        if (num != null)   return `<span class="json-num">${num}</span>`;
        if (kw)            return `<span class="json-${kw === 'null' ? 'null' : 'bool'}">${kw}</span>`;
        if (punct)         return `<span class="json-punct">${punct}</span>`;
        return match;
      }
    );
}

export default function JsonPanel() {
  const { state } = useStore();
  const [compact, setCompact] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showImportModal, setShowImportModal] = useState(false);

  const caption = buildJSON(state);
  const jsonStr = compact
    ? JSON.stringify(caption, null, 0)
      .replace(/,/g, ', ')
    : JSON.stringify(caption, null, 2);

  const copy = useCallback(async () => {
    // For Ideogram: compact with no spaces around separators
    const forModel = JSON.stringify(caption, null, compact ? 0 : 2);
    await navigator.clipboard.writeText(forModel);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  }, [caption, compact]);

  const exportFile = () => {
    const blob = new Blob([JSON.stringify(caption, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = 'ideogram-caption.json'; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="json-panel">
        <div className="json-panel-header">
          <span className="json-panel-title">JSON Output</span>
          <div
            className={`json-compact-toggle${compact ? ' active' : ''}`}
            onClick={() => setCompact(c => !c)}
            title="Toggle compact format"
          >
            {compact ? '{ }' : '{ … }'}
          </div>
        </div>

        <div
          className="json-output"
          dangerouslySetInnerHTML={{ __html: highlight(jsonStr) }}
        />

        <div style={{ display: 'flex', gap: 6, padding: '8px 10px', borderTop: '1px solid var(--border-subtle)', flexShrink: 0 }}>
          <button
            className="btn btn-ghost"
            style={{ flex: 1, justifyContent: 'center', fontSize: 11 }}
            onClick={() => setShowImportModal(true)}
            title="Import JSON prompt"
          >
            ↑ Import
          </button>
          <button
            className="btn btn-ghost"
            style={{ flex: 1, justifyContent: 'center', fontSize: 11 }}
            onClick={exportFile}
            title="Download .json"
          >
            ↓ Export
          </button>
          <button
            className={`btn ${copied ? 'btn-success-flash' : 'btn-accent'}`}
            style={{ flex: 1, justifyContent: 'center', fontSize: 11 }}
            onClick={copy}
            title="Copy JSON to clipboard"
          >
            {copied ? '✓ Copied' : 'Copy'}
          </button>
        </div>
      </div>

      {showImportModal && (
        <ImportModal
          isOpen={showImportModal}
          onClose={() => setShowImportModal(false)}
        />
      )}
    </>
  );
}
