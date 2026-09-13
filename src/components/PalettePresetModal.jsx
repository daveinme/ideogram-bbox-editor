import { useState, useEffect, useRef } from 'react';
import {
  CURATED_PALETTES,
  PALETTE_CATEGORIES,
  generateHarmonies,
} from '../utils/colorUtils';

export default function PalettePresetModal({
  isOpen,
  onClose,
  currentColors = [],
  onApply,
  onAppend,
  max = 5,
  title = 'Color Palettes & Harmonies',
}) {
  const [activeTab, setActiveTab] = useState('presets'); // 'presets' | 'harmonies'
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [seedColor, setSeedColor] = useState(
    currentColors[0] || '#EA580C'
  );
  const [copiedHex, setCopiedHex] = useState(null);
  const seedPickerRef = useRef(null);

  // Handle ESC key
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const copyHex = (hex, e) => {
    e?.stopPropagation();
    navigator.clipboard?.writeText(hex);
    setCopiedHex(hex);
    setTimeout(() => setCopiedHex(null), 1400);
  };

  const handleEyedropper = async () => {
    if ('EyeDropper' in window) {
      try {
        const dropper = new window.EyeDropper();
        const res = await dropper.open();
        if (res?.sRGBHex) {
          setSeedColor(res.sRGBHex.toUpperCase());
        }
      } catch {
        // User cancelled eyedropper
      }
    } else if (seedPickerRef.current) {
      seedPickerRef.current.click();
    }
  };

  const filteredPalettes = CURATED_PALETTES.filter((p) => {
    const matchesCategory =
      selectedCategory === 'All' || p.category === selectedCategory;
    const matchesSearch =
      !searchQuery.trim() ||
      p.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.description.toLowerCase().includes(searchQuery.toLowerCase()) ||
      p.category.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const harmonies = generateHarmonies(seedColor);

  return (
    <div className="preset-modal-backdrop" onClick={onClose}>
      <div
        className="preset-modal-content"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        {/* Header */}
        <div className="preset-modal-header">
          <div className="preset-modal-title-wrap">
            <span className="preset-modal-title">{title}</span>
            <span className="preset-modal-badge">Max {max} colors</span>
          </div>

          {/* Navigation Tabs */}
          <div className="preset-modal-tabs">
            <button
              className={`preset-tab-btn ${activeTab === 'presets' ? 'active' : ''}`}
              onClick={() => setActiveTab('presets')}
            >
              🎨 Curated Presets
            </button>
            <button
              className={`preset-tab-btn ${activeTab === 'harmonies' ? 'active' : ''}`}
              onClick={() => setActiveTab('harmonies')}
            >
              ⚯ Harmonies Generator
            </button>
          </div>

          <button
            className="preset-modal-close"
            onClick={onClose}
            title="Close (Esc)"
          >
            ✕
          </button>
        </div>

        {/* Tab 1: Curated Presets */}
        {activeTab === 'presets' && (
          <div className="preset-modal-body">
            {/* Filter toolbar */}
            <div className="preset-filters-bar">
              <div className="preset-categories">
                {PALETTE_CATEGORIES.map((cat) => (
                  <button
                    key={cat}
                    className={`preset-cat-pill ${selectedCategory === cat ? 'active' : ''}`}
                    onClick={() => setSelectedCategory(cat)}
                  >
                    {cat}
                  </button>
                ))}
              </div>
              <div className="preset-search-wrap">
                <input
                  type="text"
                  className="preset-search-input"
                  placeholder="Search palettes (e.g. cinema, cyber, dark)..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                {searchQuery && (
                  <button
                    className="preset-search-clear"
                    onClick={() => setSearchQuery('')}
                  >
                    ✕
                  </button>
                )}
              </div>
            </div>

            {/* Palettes Grid */}
            <div className="preset-grid">
              {filteredPalettes.map((palette) => (
                <div key={palette.id} className="preset-card">
                  {/* Color bar strip */}
                  <div className="preset-colorbar">
                    {palette.colors.map((c, i) => (
                      <div
                        key={i}
                        className="preset-color-slice"
                        style={{ backgroundColor: c }}
                        title={`${c} (click to copy)`}
                        onClick={(e) => copyHex(c, e)}
                      >
                        <span className="preset-slice-hex">{c}</span>
                      </div>
                    ))}
                  </div>

                  <div className="preset-card-details">
                    <div className="preset-card-top">
                      <span className="preset-card-name">{palette.name}</span>
                      <span className="preset-card-cat">{palette.category}</span>
                    </div>
                    <p className="preset-card-desc">{palette.description}</p>

                    <div className="preset-card-actions">
                      <button
                        className="preset-btn-apply"
                        title={`Replace current palette with this ${palette.colors.length}-color scheme`}
                        onClick={() => {
                          onApply(palette.colors.slice(0, max));
                          onClose();
                        }}
                      >
                        Apply Palette
                      </button>
                      {onAppend && currentColors.length < max && (
                        <button
                          className="preset-btn-append"
                          title="Append non-duplicate colors up to max limit"
                          onClick={() => {
                            const newColors = [...currentColors];
                            for (const hex of palette.colors) {
                              if (!newColors.includes(hex) && newColors.length < max) {
                                newColors.push(hex);
                              }
                            }
                            onAppend(newColors);
                            onClose();
                          }}
                        >
                          + Append
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Tab 2: Harmonies Generator */}
        {activeTab === 'harmonies' && (
          <div className="preset-modal-body harmonies-body">
            {/* Seed color selector bar */}
            <div className="harmony-seed-bar">
              <span className="harmony-seed-label">Base Seed Color:</span>
              <div className="harmony-seed-input-wrap">
                <div
                  className="harmony-seed-swatch"
                  style={{ backgroundColor: seedColor }}
                  onClick={() => seedPickerRef.current?.click()}
                  title="Click to change base color"
                />
                <input
                  ref={seedPickerRef}
                  type="color"
                  value={seedColor}
                  onChange={(e) => setSeedColor(e.target.value.toUpperCase())}
                  style={{ position: 'absolute', opacity: 0, width: 0, height: 0, pointerEvents: 'none' }}
                />
                <input
                  type="text"
                  className="harmony-seed-hex"
                  value={seedColor}
                  maxLength={7}
                  onChange={(e) => {
                    const val = e.target.value.toUpperCase();
                    setSeedColor(val);
                  }}
                  placeholder="#RRGGBB"
                />
              </div>

              {'EyeDropper' in window && (
                <button
                  className="harmony-seed-tool-btn"
                  onClick={handleEyedropper}
                  title="Sample color from screen"
                >
                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M14 2l4 4L7 17l-4 1 1-4L14 2z" />
                    <path d="M3 22l3-3" />
                  </svg>
                  <span>Sample</span>
                </button>
              )}

              {/* Quick swatches from current palette */}
              {currentColors.length > 0 && (
                <div className="harmony-current-swatches">
                  <span className="harmony-current-label">From current:</span>
                  {currentColors.map((c, i) => (
                    <button
                      key={i}
                      className={`harmony-swatch-chip ${seedColor === c ? 'active' : ''}`}
                      style={{ backgroundColor: c }}
                      title={`Use ${c} as seed`}
                      onClick={() => setSeedColor(c)}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* Harmonies list */}
            <div className="harmony-list">
              {Object.entries(harmonies).map(([key, harmony]) => (
                <div key={key} className="harmony-card">
                  <div className="harmony-card-info">
                    <div className="harmony-card-title">{harmony.name}</div>
                    <div className="harmony-card-desc">{harmony.description}</div>
                  </div>

                  {/* Harmony Swatches */}
                  <div className="harmony-swatches-strip">
                    {harmony.colors.map((c, i) => (
                      <div
                        key={i}
                        className="harmony-color-slice"
                        style={{ backgroundColor: c }}
                        title={`${c} (click to copy)`}
                        onClick={(e) => copyHex(c, e)}
                      >
                        <span className="harmony-slice-hex">{c}</span>
                      </div>
                    ))}
                  </div>

                  <div className="harmony-card-actions">
                    <button
                      className="preset-btn-apply"
                      onClick={() => {
                        onApply(harmony.colors.slice(0, max));
                        onClose();
                      }}
                    >
                      Apply Harmony
                    </button>
                    {onAppend && currentColors.length < max && (
                      <button
                        className="preset-btn-append"
                        onClick={() => {
                          const newColors = [...currentColors];
                          for (const hex of harmony.colors) {
                            if (!newColors.includes(hex) && newColors.length < max) {
                              newColors.push(hex);
                            }
                          }
                          onAppend(newColors);
                          onClose();
                        }}
                      >
                        + Append
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Floating Copied Toast */}
        {copiedHex && (
          <div className="palette-copied-toast">
            Copied {copiedHex} to clipboard
          </div>
        )}
      </div>
    </div>
  );
}
