import { useState, useRef } from 'react';
import PalettePresetModal from './PalettePresetModal';

function ColorChip({ color, onEdit, onRemove, onCopy }) {
  const pickerRef = useRef(null);

  return (
    <div className="color-chip-wrap" title={`${color} (click to copy)`} onClick={() => onCopy(color)}>
      <div className="color-chip" style={{ background: color }} />
      <div className="color-chip-actions" onClick={(e) => e.stopPropagation()}>
        <button
          className="color-chip-action"
          title="Edit color"
          onClick={() => pickerRef.current?.click()}
        >
          ✎
        </button>
        <button
          className="color-chip-action color-chip-remove"
          title="Remove color"
          onClick={onRemove}
        >
          ×
        </button>
      </div>
      {/* Inline color picker for chip */}
      <input
        ref={pickerRef}
        type="color"
        defaultValue={color}
        style={{ position: 'absolute', opacity: 0, width: 0, height: 0, pointerEvents: 'none' }}
        onInput={(e) => onEdit(e.target.value.toUpperCase())}
      />
    </div>
  );
}

export default function ColorPalette({
  colors = [],
  onChange,
  max = 5,
  globalPalette = null,
  title = 'Color Palettes & Harmonies',
}) {
  const addPickerRef = useRef(null);
  const adding = useRef(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [customHex, setCustomHex] = useState('');
  const [showHexInput, setShowHexInput] = useState(false);
  const [copiedHex, setCopiedHex] = useState(null);

  const remove = (idx) => onChange(colors.filter((_, i) => i !== idx));
  const edit = (idx, hex) => {
    const n = [...colors];
    n[idx] = hex;
    onChange(n);
  };

  const copyToClipboard = (hex) => {
    navigator.clipboard?.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1200);
  };

  const handleEyedropper = async () => {
    if (colors.length >= max) return;
    if ('EyeDropper' in window) {
      try {
        const dropper = new window.EyeDropper();
        const res = await dropper.open();
        if (res?.sRGBHex) {
          const hex = res.sRGBHex.toUpperCase();
          if (!colors.includes(hex)) {
            onChange([...colors, hex]);
          }
        }
      } catch {
        // Canceled or unsupported
      }
    } else {
      // Fallback: trigger standard color picker
      addPickerRef.current?.click();
    }
  };

  const handleAddCustomHex = () => {
    let clean = customHex.trim().toUpperCase();
    if (!clean) return;
    if (!clean.startsWith('#')) clean = `#${clean}`;
    if (/^#[0-9A-F]{6}$/i.test(clean) && !colors.includes(clean) && colors.length < max) {
      onChange([...colors, clean]);
      setCustomHex('');
      setShowHexInput(false);
    }
  };

  return (
    <div className="palette-wrap">
      {/* Palette Tools Toolbar */}
      <div className="palette-toolbar">
        <div className="palette-tools-left">
          <button
            type="button"
            className="palette-tool-btn"
            title="Browse curated palettes and color harmonies"
            onClick={() => setIsModalOpen(true)}
          >
            🎨 <span>Presets</span>
          </button>

          <button
            type="button"
            className="palette-tool-btn"
            title="Sample color from screen or canvas (Eyedropper)"
            onClick={handleEyedropper}
            disabled={colors.length >= max}
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <path d="M14 2l4 4L7 17l-4 1 1-4L14 2z" />
              <path d="M3 22l3-3" />
            </svg>
            <span>Pick</span>
          </button>

          <button
            type="button"
            className={`palette-tool-btn ${showHexInput ? 'active' : ''}`}
            title="Add hex code manually"
            onClick={() => setShowHexInput(!showHexInput)}
            disabled={colors.length >= max}
          >
            #HEX
          </button>
        </div>

        {colors.length > 0 && (
          <button
            type="button"
            className="palette-clear-btn"
            title="Clear all colors from this palette"
            onClick={() => onChange([])}
          >
            Clear
          </button>
        )}
      </div>

      {/* Optional Direct HEX input field */}
      {showHexInput && colors.length < max && (
        <div className="palette-hex-entry-row">
          <input
            type="text"
            className="palette-hex-entry-input"
            placeholder="#FF5500"
            maxLength={7}
            value={customHex}
            onChange={(e) => setCustomHex(e.target.value.toUpperCase())}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                e.preventDefault();
                handleAddCustomHex();
              }
            }}
            autoFocus
          />
          <button
            type="button"
            className="palette-hex-entry-btn"
            onClick={handleAddCustomHex}
            disabled={!customHex}
          >
            Add
          </button>
        </div>
      )}

      {/* Color Chips Row */}
      <div className="palette-row">
        {colors.map((c, i) => (
          <ColorChip
            key={i}
            color={c}
            onEdit={(hex) => edit(i, hex)}
            onRemove={() => remove(i)}
            onCopy={copyToClipboard}
          />
        ))}

        {colors.length < max && (
          <button
            type="button"
            className="color-chip-add"
            title="Add color with color picker"
            onClick={() => {
              adding.current = false;
              if (addPickerRef.current) {
                addPickerRef.current.value = '#6366f1';
                addPickerRef.current.click();
              }
            }}
          >
            +
          </button>
        )}

        <input
          ref={addPickerRef}
          type="color"
          style={{ position: 'absolute', opacity: 0, width: 0, height: 0, pointerEvents: 'none' }}
          onInput={(e) => {
            const hex = e.target.value.toUpperCase();
            if (!adding.current) {
              adding.current = true;
              onChange([...colors, hex]);
            } else {
              const next = [...colors];
              next[next.length - 1] = hex;
              onChange(next);
            }
          }}
          onBlur={() => {
            adding.current = false;
          }}
        />
      </div>

      {/* Hex Codes Badges with Click-to-Copy */}
      {colors.length > 0 && (
        <div className="palette-hex-badges">
          {colors.map((c, i) => (
            <span
              key={i}
              className={`palette-hex-badge ${copiedHex === c ? 'copied' : ''}`}
              title="Click to copy HEX code"
              onClick={() => copyToClipboard(c)}
            >
              {copiedHex === c ? '✓ Copied' : c}
            </span>
          ))}
        </div>
      )}

      {/* Optional Global Palette Swatches Row (Element Panel) */}
      {globalPalette && globalPalette.length > 0 && (
        <div className="palette-global-sync">
          <div className="palette-sync-header">
            <span className="palette-sync-label">From Global Palette:</span>
          </div>
          <div className="palette-sync-chips">
            {globalPalette.map((gc, i) => {
              const isAdded = colors.includes(gc);
              return (
                <button
                  key={i}
                  type="button"
                  className={`palette-sync-chip ${isAdded ? 'added' : ''}`}
                  style={{ backgroundColor: gc }}
                  title={isAdded ? `${gc} (already added)` : `Add ${gc} to element`}
                  disabled={isAdded || colors.length >= max}
                  onClick={() => {
                    if (!isAdded && colors.length < max) {
                      onChange([...colors, gc]);
                    }
                  }}
                >
                  {isAdded && <span className="sync-chip-check">✓</span>}
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Presets & Harmonies Modal */}
      {isModalOpen && (
        <PalettePresetModal
          isOpen={isModalOpen}
          onClose={() => setIsModalOpen(false)}
          currentColors={colors}
          onApply={(newColors) => onChange(newColors)}
          onAppend={(newColors) => onChange(newColors)}
          max={max}
          title={title}
        />
      )}
    </div>
  );
}
