import { useState, useRef, useMemo, useEffect } from 'react';
import { useStore, ASPECT_RATIOS } from '../store';

// Tokenize JSON for VS Code Dark+ / Light+ syntax highlighting
function highlightVSCodeJSON(json) {
  if (!json) return '';
  const escaped = json
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');

  return escaped.replace(
    /("(?:\\.|[^"\\])*")(\s*:)?|(\/\/.*|\/\*[\s\S]*?\*\/)|(-?\b\d+(?:\.\d+)?(?:[eE][+-]?\d+)?\b)|(\b(?:true|false|null)\b)|([{}])|([[\]])|([:,])/g,
    (match, str, colon, comment, num, kw, brace, bracket, punct) => {
      if (comment) return `<span class="vsc-comment">${comment}</span>`;
      if (str && colon) return `<span class="vsc-key">${str}</span><span class="vsc-punct">${colon}</span>`;
      if (str) return `<span class="vsc-string">${str}</span>`;
      if (num != null) return `<span class="vsc-number">${num}</span>`;
      if (kw) return `<span class="vsc-keyword">${kw}</span>`;
      if (brace) return `<span class="vsc-brace">${brace}</span>`;
      if (bracket) return `<span class="vsc-bracket">${bracket}</span>`;
      if (punct) return `<span class="vsc-punct">${punct}</span>`;
      return match;
    }
  );
}

// Cleans markdown code fences (```json ... ```) if copied from chat models
function cleanJSONText(raw) {
  let text = raw.trim();
  if (text.startsWith('```')) {
    text = text.replace(/^```[a-zA-Z]*\s*\n?/, '').replace(/\n?```\s*$/, '');
  }
  return text.trim();
}

function loadFromJSON(data, aspectRatio) {
  const { w: CW, h: CH } = ASPECT_RATIOS[aspectRatio] || ASPECT_RATIOS['1:1'];
  const gPatch = {
    high_level_description: data.high_level_description || '',
    background: data.compositional_deconstruction?.background || data.background || '',
    aesthetics: data.style_description?.aesthetics || '',
    lighting:   data.style_description?.lighting   || '',
    medium:     data.style_description?.medium     || '',
    photo:      data.style_description?.photo      || '',
    art_style:  data.style_description?.art_style  || '',
    globalPalette: data.style_description?.color_palette || [],
    styleMode: data.style_description?.art_style ? 'art_style' : 'photo',
  };
  const rawElements = data.compositional_deconstruction?.elements || data.elements || [];
  const elements = rawElements.map((el, i) => {
    let bbox = null;
    if (el.bbox?.length === 4) {
      // Ideogram spec: [y_min, x_min, y_max, x_max]
      const [y1, x1, y2, x2] = el.bbox;
      bbox = {
        x: (x1 / 1000) * CW,
        y: (y1 / 1000) * CH,
        w: Math.max(8, ((x2 - x1) / 1000) * CW),
        h: Math.max(8, ((y2 - y1) / 1000) * CH),
      };
    }
    return {
      id: i + 1,
      type: el.type || 'obj',
      desc: el.desc || '',
      text: el.text || '',
      bbox,
      palette: el.color_palette || [],
    };
  });
  return { gPatch, elements };
}

const SAMPLE_IDEOGRAM_JSON = `{
  "high_level_description": "A cinematic commercial shot of a luxury perfume bottle on wet dark slate stone.",
  "style_description": {
    "aesthetics": "high-end luxury, cinematic, sleek, photorealistic",
    "lighting": "dramatic rim lighting, soft blue glow, focused spotlight",
    "medium": "photograph",
    "photo": "50mm prime lens, f/2.8, shallow depth of field, sharp studio focus",
    "color_palette": [
      "#0F172A",
      "#38BDF8",
      "#E2E8F0",
      "#F59E0B"
    ]
  },
  "compositional_deconstruction": {
    "background": "Dark moody slate surface with subtle water droplets and soft gradient light reflections.",
    "elements": [
      {
        "type": "obj",
        "bbox": [
          140,
          260,
          720,
          740
        ],
        "desc": "Geometric glass perfume bottle with amber golden liquid inside and a matte black cap",
        "color_palette": [
          "#F59E0B",
          "#0F172A"
        ]
      },
      {
        "type": "text",
        "bbox": [
          780,
          80,
          890,
          920
        ],
        "text": "ÉLIXIR NOIR",
        "desc": "Elegant minimalist embossed white serif typography with wide letter-spacing",
        "color_palette": [
          "#E2E8F0"
        ]
      }
    ]
  }
}`;

export default function ImportModal({ isOpen, onClose }) {
  const { state, dispatch } = useStore();
  const [code, setCode] = useState('');
  const [error, setError] = useState(null);

  const textareaRef = useRef(null);
  const preRef = useRef(null);
  const gutterRef = useRef(null);
  const fileInputRef = useRef(null);

  // Focus editor when opened
  useEffect(() => {
    if (isOpen) {
      setTimeout(() => {
        textareaRef.current?.focus();
      }, 50);
    }
  }, [isOpen]);

  // Synchronize scroll across gutter, pre code view, and textarea
  const handleScroll = (e) => {
    const { scrollTop, scrollLeft } = e.target;
    if (preRef.current) {
      preRef.current.scrollTop = scrollTop;
      preRef.current.scrollLeft = scrollLeft;
    }
    if (gutterRef.current) {
      gutterRef.current.scrollTop = scrollTop;
    }
  };

  // Keyboard handlers: Tab indentation, Cmd+Enter / Ctrl+Enter import, Escape to exit
  const handleKeyDown = (e) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const textarea = textareaRef.current;
      if (!textarea) return;
      const start = textarea.selectionStart;
      const end = textarea.selectionEnd;
      const val = textarea.value;

      if (e.shiftKey) {
        // Unindent current line
        const lineStart = val.lastIndexOf('\n', start - 1) + 1;
        if (val.slice(lineStart, lineStart + 2) === '  ') {
          const nextVal = val.slice(0, lineStart) + val.slice(lineStart + 2);
          setCode(nextVal);
          requestAnimationFrame(() => {
            textarea.selectionStart = Math.max(lineStart, start - 2);
            textarea.selectionEnd = Math.max(lineStart, end - 2);
          });
        }
      } else {
        // Indent 2 spaces
        const nextVal = val.substring(0, start) + '  ' + val.substring(end);
        setCode(nextVal);
        requestAnimationFrame(() => {
          textarea.selectionStart = textarea.selectionEnd = start + 2;
        });
      }
      return;
    }

    if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') {
      e.preventDefault();
      handleImport();
      return;
    }

    if (e.key === 'Escape') {
      e.preventDefault();
      onClose();
    }
  };

  // Parse validation
  const validation = useMemo(() => {
    const trimmed = code.trim();
    if (!trimmed) {
      return { status: 'empty', msg: 'Paste or type JSON prompt to begin' };
    }
    try {
      const cleaned = cleanJSONText(code);
      const parsed = JSON.parse(cleaned);
      if (!parsed || typeof parsed !== 'object' || Array.isArray(parsed)) {
        return { status: 'invalid', msg: 'JSON must be an object { ... }' };
      }

      const elements = parsed.compositional_deconstruction?.elements || parsed.elements || [];
      const hasCD = !!parsed.compositional_deconstruction;
      const paletteCount = parsed.style_description?.color_palette?.length || 0;

      return {
        status: 'valid',
        data: parsed,
        elementsCount: elements.length,
        hasCD,
        paletteCount,
        ratio: parsed.aspect_ratio || parsed.aspectRatio,
        msg: `Valid Ideogram JSON • ${elements.length} element${elements.length === 1 ? '' : 's'}` +
          (paletteCount ? ` • ${paletteCount} colors` : '') +
          (!hasCD && elements.length > 0 ? ' (auto-detecting elements)' : ''),
      };
    } catch (err) {
      return { status: 'invalid', msg: err.message };
    }
  }, [code]);

  // Pretty format action (indents 2 spaces)
  const handleFormat = () => {
    if (!code.trim()) return;
    try {
      const cleaned = cleanJSONText(code);
      const parsed = JSON.parse(cleaned);
      const formatted = JSON.stringify(parsed, null, 2);
      setCode(formatted);
      setError(null);
    } catch (err) {
      setError(`Cannot format invalid JSON: ${err.message}`);
    }
  };

  // Compact / minify action
  const handleMinify = () => {
    if (!code.trim()) return;
    try {
      const cleaned = cleanJSONText(code);
      const parsed = JSON.parse(cleaned);
      const minified = JSON.stringify(parsed);
      setCode(minified);
      setError(null);
    } catch (err) {
      setError(`Cannot minify invalid JSON: ${err.message}`);
    }
  };

  // Load sample prompt
  const handleLoadSample = () => {
    setCode(SAMPLE_IDEOGRAM_JSON);
    setError(null);
  };

  // Clear editor
  const handleClear = () => {
    setCode('');
    setError(null);
    textareaRef.current?.focus();
  };

  // Upload file fallback
  const handleFileUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const text = ev.target.result;
        const parsed = JSON.parse(cleanJSONText(text));
        setCode(JSON.stringify(parsed, null, 2));
        setError(null);
      } catch (err) {
        setError(`Failed reading JSON file: ${err.message}`);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Import to store and canvas
  const handleImport = () => {
    if (validation.status !== 'valid' || !validation.data) return;
    try {
      const data = validation.data;
      const targetRatio = (validation.ratio && ASPECT_RATIOS[validation.ratio])
        ? validation.ratio
        : state.aspectRatio;

      const { gPatch, elements } = loadFromJSON(data, targetRatio);

      dispatch({
        type: 'LOAD_STATE',
        state: {
          ...state,
          aspectRatio: targetRatio,
          elements,
          selectedId: null,
          nextId: elements.length + 1,
          global: { ...state.global, ...gPatch },
          mode: 'select',
        },
      });
      onClose();
    } catch (err) {
      setError(`Import failed: ${err.message}`);
    }
  };

  if (!isOpen) return null;

  const lines = code ? code.split('\n') : [''];
  const highlighted = highlightVSCodeJSON(code);

  return (
    <div
      className="modal-backdrop"
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="modal import-modal">
        {/* Header */}
        <div className="modal-header">
          <div>
            <div className="modal-title">Import JSON Prompt</div>
            <div className="modal-subtitle">
              Paste your Ideogram prompt JSON below or upload a file. Auto-highlights with VS Code colors.
            </div>
          </div>
          <button
            className="btn btn-ghost btn-icon"
            onClick={onClose}
            title="Close (Esc)"
          >
            ✕
          </button>
        </div>

        {/* Modal Toolbar */}
        <div className="import-modal-toolbar">
          <div className="import-modal-toolbar-actions">
            <button
              className="btn btn-ghost import-toolbar-btn"
              onClick={handleFormat}
              disabled={!code.trim()}
              title="Pretty format JSON with 2 spaces"
            >
              <FormatIcon /> Format JSON
            </button>
            <button
              className="btn btn-ghost import-toolbar-btn"
              onClick={handleMinify}
              disabled={!code.trim()}
              title="Minify JSON"
            >
              Compact
            </button>
            <button
              className="btn btn-ghost import-toolbar-btn"
              onClick={() => fileInputRef.current?.click()}
              title="Select a .json file from disk"
            >
              <UploadIcon /> Upload File
            </button>
            <button
              className="btn btn-ghost import-toolbar-btn"
              onClick={handleLoadSample}
              title="Fill editor with a sample Ideogram prompt"
            >
              Sample Prompt
            </button>
            {code && (
              <button
                className="btn btn-ghost import-toolbar-btn"
                onClick={handleClear}
                title="Clear editor"
              >
                Clear
              </button>
            )}
            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              style={{ display: 'none' }}
              onChange={handleFileUpload}
            />
          </div>

          {/* Validation status badge */}
          <div className={`import-status-pill status-${validation.status}`}>
            {validation.status === 'valid' && <span className="status-dot dot-valid" />}
            {validation.status === 'invalid' && <span className="status-dot dot-invalid" />}
            {validation.status === 'empty' && <span className="status-dot dot-empty" />}
            <span className="status-text">{validation.msg}</span>
          </div>
        </div>

        {/* VS Code Editor */}
        <div className="modal-body import-modal-body">
          <div className="vsc-editor-wrapper">
            {/* Top Editor Tab Bar */}
            <div className="vsc-tab-bar">
              <div className="vsc-tab active">
                <JsonFileIcon />
                <span>prompt.json</span>
              </div>
              <div className="vsc-editor-stats">
                <span>{lines.length} {lines.length === 1 ? 'line' : 'lines'}</span>
                <span>•</span>
                <span>{code.length} chars</span>
              </div>
            </div>

            {/* Code & Gutter Area */}
            <div className="vsc-editor-body">
              {/* Line Numbers Gutter */}
              <div className="vsc-gutter" ref={gutterRef} aria-hidden="true">
                {lines.map((_, i) => (
                  <div key={i} className="vsc-line-number">
                    {i + 1}
                  </div>
                ))}
              </div>

              {/* Code Surface */}
              <div className="vsc-code-surface">
                {/* Syntax Highlighted HTML Layer */}
                <pre className="vsc-pre" ref={preRef} aria-hidden="true">
                  <code
                    dangerouslySetInnerHTML={{
                      __html: (highlighted ? highlighted : '<span class="vsc-placeholder">// Paste or type your Ideogram JSON prompt here...</span>') +
                        (code.endsWith('\n') ? ' ' : ''),
                    }}
                  />
                </pre>

                {/* Interactive Transparent Textarea */}
                <textarea
                  ref={textareaRef}
                  className="vsc-textarea"
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    if (error) setError(null);
                  }}
                  onScroll={handleScroll}
                  onKeyDown={handleKeyDown}
                  spellCheck={false}
                  autoCapitalize="off"
                  autoComplete="off"
                  autoCorrect="off"
                  placeholder=""
                />
              </div>
            </div>
          </div>

          {/* Error Banner */}
          {error && (
            <div className="import-error-banner">
              <span className="import-error-icon">⚠</span>
              <span className="import-error-msg">{error}</span>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="import-modal-footer">
          <div className="import-footer-hints">
            <span>Tip: Press <strong>⌘ + Enter</strong> to import immediately</span>
          </div>
          <div className="import-footer-actions">
            <button className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
            <button
              className="btn btn-accent"
              disabled={validation.status !== 'valid'}
              onClick={handleImport}
              title={validation.status !== 'valid' ? 'Enter valid JSON to import' : 'Apply prompt to canvas'}
            >
              Import to Canvas
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ── Icons ── */
function FormatIcon() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M2.5 4h11M2.5 8h7M2.5 12h9" />
    </svg>
  );
}

function UploadIcon() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M8 10V2M5 5l3-3 3 3" />
      <path d="M2 11v2a1 1 0 0 0 1 1h10a1 1 0 0 0 1-1v-2" />
    </svg>
  );
}

function JsonFileIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round" style={{ color: '#f59e0b' }}>
      <path d="M9 1H4a1 1 0 0 0-1 1v12a1 1 0 0 0 1 1h8a1 1 0 0 0 1-1V5L9 1z" />
      <path d="M9 1v4h4" />
      <path d="M6 9a1 1 0 0 1 1-1h.5a1 1 0 0 1 1 1v1a1 1 0 0 1-1 1H7" strokeWidth="1.2" />
    </svg>
  );
}
