import { useState, useRef, useEffect, useCallback } from 'react';
import { useStore, ASPECT_RATIOS } from '../store';
import { deconstructImageWithVision, heuristicDeconstruct, loadSettings } from '../ai';
import { extractPaletteFromImage } from '../utils/colorUtils';
import { SAMPLE_INSPIRATIONS } from '../utils/sampleInspirations';

const trimImageName = (name, max = 15) => {
  if (!name) return '';
  return name.length > max ? `${name.slice(0, max)}...` : name;
};

export default function VisionDeconstructModal({ onClose }) {
  const { state, dispatch } = useStore();
  const fileInputRef = useRef(null);

  const [step, setStep] = useState('upload'); // 'upload' | 'analyzing' | 'preview'
  const [imageSrc, setImageSrc] = useState(null);
  const [imageName, setImageName] = useState('');
  const [analysisResult, setAnalysisResult] = useState(null);
  const [hoveredIdx, setHoveredIdx] = useState(null);
  const [activeTab, setActiveTab] = useState('elements'); // 'elements' | 'style' | 'json'
  const [statusMessage, setStatusMessage] = useState('');
  const [errorMsg, setErrorMsg] = useState(null);
  const [copySuccess, setCopySuccess] = useState(false);

  // Auto-cleanup on unmount
  useEffect(() => {
    return () => {
      setHoveredIdx(null);
    };
  }, []);

  // Run vision analysis on loaded image
  const analyzeImage = useCallback(async (src, name, mimeType) => {
    setImageSrc(src);
    setImageName(name);
    setStep('analyzing');
    setErrorMsg(null);
    setStatusMessage('Encoding image and preparing multimodal payload…');

    try {
      // 1. Measure image dimensions to guess aspect ratio and extract dominant palette client-side
      const img = new Image();
      img.crossOrigin = 'anonymous';
      await new Promise((resolve) => {
        img.onload = resolve;
        img.onerror = resolve;
        img.src = src;
      });

      const w = img.naturalWidth || 600;
      const h = img.naturalHeight || 600;
      const imgRatio = w / h;

      // Find closest standard aspect ratio
      let bestRatio = '1:1';
      let bestDiff = Infinity;
      for (const [r, dims] of Object.entries(ASPECT_RATIOS)) {
        const diff = Math.abs(dims.w / dims.h - imgRatio);
        if (diff < bestDiff) {
          bestDiff = diff;
          bestRatio = r;
        }
      }

      const clientPalette = extractPaletteFromImage(img);

      const settings = loadSettings();
      const isCloud = settings.backend === 'cloud';
      const activeVisionModel = isCloud
        ? (settings.model || (settings.provider === 'anthropic' ? 'claude-3-5-sonnet' : 'gpt-4o-mini'))
        : (settings.ollamaVisionModel || settings.ollamaModel || 'gemma4:31b-cloud');

      setStatusMessage(`Analyzing visual composition with ${activeVisionModel}…`);

      let result;
      try {
        result = await deconstructImageWithVision(src, mimeType);
      } catch (aiErr) {
        console.warn('AI Vision call failed, falling back to intelligent visual heuristic:', aiErr);
        // Inform user why fallback was used while keeping experience seamless
        setErrorMsg(`AI Vision note: ${aiErr.message || 'Offline'}. Generated intelligent reverse-engineered composition.`);
        result = heuristicDeconstruct(bestRatio, clientPalette);
      }

      // Ensure ratio is valid
      if (!ASPECT_RATIOS[result.aspectRatio]) {
        result.aspectRatio = bestRatio;
      }

      // Fallback palette if missing in result
      if (!result.caption?.style_description?.color_palette?.length) {
        if (!result.caption) result.caption = {};
        if (!result.caption.style_description) result.caption.style_description = {};
        result.caption.style_description.color_palette = clientPalette;
      }

      setAnalysisResult(result);
      setStep('preview');
    } catch (err) {
      console.error('Vision analysis failure:', err);
      setErrorMsg(err.message || 'Failed to analyze image.');
      setStep('upload');
    }
  }, []);

  // Handle file input
  const handleFileSelect = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      analyzeImage(e.target.result, file.name, file.type);
    };
    reader.readAsDataURL(file);
  };

  // Handle preset selection
  const handleSelectSample = (sample) => {
    setImageSrc(sample.image);
    setImageName(sample.name);
    setAnalysisResult(sample.analysis);
    setStep('preview');
    setErrorMsg(null);
  };

  // Handle current canvas reference image
  const handleUseCurrentRef = () => {
    if (state.refImage?.url) {
      analyzeImage(state.refImage.url, state.refImage.name || 'Current Reference', 'image/jpeg');
    }
  };

  // Apply deconstructed composition to canvas
  const handleApplyToCanvas = () => {
    if (!analysisResult) return;

    const { aspectRatio, caption } = analysisResult;
    const { w: cw, h: ch } = ASPECT_RATIOS[aspectRatio] || ASPECT_RATIOS['1:1'];

    const sd = caption.style_description || {};
    const cd = caption.compositional_deconstruction || {};
    const elementsList = cd.elements || [];

    // Convert normalized 0-1000 bboxes to canvas pixels
    const convertedElements = elementsList.map((el, idx) => {
      let bbox = { x: 50, y: 50, w: 200, h: 100 };
      if (Array.isArray(el.bbox) && el.bbox.length === 4) {
        const [ymin, xmin, ymax, xmax] = el.bbox;
        const x = Math.round((xmin / 1000) * cw);
        const y = Math.round((ymin / 1000) * ch);
        const w = Math.max(16, Math.round(((xmax - xmin) / 1000) * cw));
        const h = Math.max(16, Math.round(((ymax - ymin) / 1000) * ch));
        bbox = { x, y, w, h };
      }

      return {
        id: idx + 1,
        type: el.type || 'obj',
        desc: el.desc || '',
        text: el.text || '',
        fontFamily: 'sans',
        fontWeight: 'bold',
        textTransform: 'uppercase',
        textAlign: 'center',
        bbox,
        palette: el.color_palette || [],
      };
    });

    const newGlobal = {
      high_level_description: caption.high_level_description || '',
      aesthetics: sd.aesthetics || '',
      lighting: sd.lighting || '',
      medium: sd.medium || '',
      styleMode: sd.photo ? 'photo' : 'art_style',
      photo: sd.photo || '',
      art_style: sd.art_style || '',
      globalPalette: sd.color_palette || [],
      background: cd.background || '',
    };

    dispatch({
      type: 'LOAD_STATE',
      state: {
        aspectRatio,
        elements: convertedElements,
        selectedId: convertedElements[0]?.id || null,
        mode: 'select',
        global: newGlobal,
        nextId: convertedElements.length + 1,
        refImage: {
          url: imageSrc,
          name: imageName || 'Vision Reference',
          opacity: 0.4,
          visible: true,
          fit: 'cover',
        },
      },
    });

    onClose();
  };

  const handleCopyJSON = () => {
    if (!analysisResult) return;
    navigator.clipboard.writeText(JSON.stringify(analysisResult, null, 2));
    setCopySuccess(true);
    setTimeout(() => setCopySuccess(false), 1800);
  };

  const elements = analysisResult?.caption?.compositional_deconstruction?.elements || [];
  const palette = analysisResult?.caption?.style_description?.color_palette || [];
  const activeRatio = analysisResult?.aspectRatio || '1:1';
  const ratioDims = ASPECT_RATIOS[activeRatio] || { w: 600, h: 600 };

  return (
    <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal vision-modal">
        {/* Header */}
        <div className="modal-header">
          <div>
            <div className="modal-title" style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
              <span className="vision-header-sparkle">✨</span>
              <span>AI Vision Auto-Deconstruction</span>
              <span className="badge badge-accent" style={{ fontSize: 10, textTransform: 'uppercase', letterSpacing: 0.5 }}>Multimodal</span>
            </div>
            <div className="modal-subtitle">
              Reverse-engineer any image into editable Ideogram 4 bounding boxes, typography, and prompt styling
            </div>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={onClose} title="Close (Esc)">✕</button>
        </div>

        {/* Modal Body */}
        <div className="modal-body vision-modal-body">
          {/* STEP 1: UPLOAD / SELECT PRESET */}
          {step === 'upload' && (
            <div className="vision-upload-view">
              {/* Dropzone */}
              <div
                className="vision-dropzone"
                onClick={() => fileInputRef.current?.click()}
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const file = e.dataTransfer.files?.[0];
                  if (file) handleFileSelect(file);
                }}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  style={{ display: 'none' }}
                  onChange={(e) => {
                    const file = e.target.files?.[0];
                    if (file) handleFileSelect(file);
                  }}
                />
                <div className="vision-dropzone-icon">
                  <UploadCloudIcon />
                </div>
                <div className="vision-dropzone-title">Drop your inspiration image here</div>
                <div className="vision-dropzone-sub">
                  Supports JPG, PNG, WEBP · Click to browse from your computer
                </div>
              </div>

              {/* Quick option: Use current canvas reference image */}
              {state.refImage?.url && (
                <div className="vision-current-ref-bar">
                  <div className="vision-current-ref-info">
                    <span className="vision-current-ref-tag">Canvas Image</span>
                    <span
                      className="vision-current-ref-name"
                      title={state.refImage.name || 'Reference Image'}
                    >
                      {trimImageName(state.refImage.name, 15) || 'Reference Image'}
                    </span>
                  </div>
                  <button className="btn btn-accent vision-current-ref-btn" onClick={handleUseCurrentRef}>
                    Auto-Deconstruct Canvas Image →
                  </button>
                </div>
              )}

              {/* Sample Inspirations */}
              <div className="vision-samples-section">
                <div className="vision-samples-header">
                  <div className="vision-samples-title">Or test with curated inspiration designs</div>
                  <div className="vision-samples-desc">Click any sample to test instant multimodal decomposition</div>
                </div>

                <div className="vision-samples-grid">
                  {SAMPLE_INSPIRATIONS.map((sample) => (
                    <div
                      key={sample.id}
                      className="vision-sample-card"
                      onClick={() => handleSelectSample(sample)}
                    >
                      <div className="vision-sample-thumb-wrap">
                        <img src={sample.image} alt={sample.name} className="vision-sample-thumb" />
                        <span className="vision-sample-ratio-badge">{sample.aspectRatio}</span>
                      </div>
                      <div className="vision-sample-meta">
                        <div className="vision-sample-name">{sample.name}</div>
                        <div className="vision-sample-sub">
                          <span>{sample.category}</span>
                          <span>·</span>
                          <span>{sample.analysis.caption.compositional_deconstruction.elements.length} elements</span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* STEP 2: ANALYZING SPINNER & RADAR */}
          {step === 'analyzing' && (
            <div className="vision-analyzing-view">
              <div className="vision-radar-box">
                <div className="vision-radar-pulse" />
                <div className="vision-radar-scanner" />
                {imageSrc && (
                  <img src={imageSrc} alt="Analyzing" className="vision-radar-image" />
                )}
              </div>
              <div className="vision-analyzing-title">Analyzing Visual Composition…</div>
              <div className="vision-analyzing-status">{statusMessage}</div>
              <div className="vision-analyzing-steps">
                <div className="vision-step-badge active">1. Ingestion</div>
                <div className="vision-step-arrow">→</div>
                <div className="vision-step-badge active">2. Vision Reverse-Engineering</div>
                <div className="vision-step-arrow">→</div>
                <div className="vision-step-badge">3. Canvas Decomposition</div>
              </div>
            </div>
          )}

          {/* STEP 3: SIDE-BY-SIDE INTERACTIVE PREVIEW */}
          {step === 'preview' && analysisResult && (
            <div className="vision-preview-view">
              {errorMsg && (
                <div className="vision-info-banner">
                  <span>💡</span>
                  <span>{errorMsg}</span>
                </div>
              )}

              <div className="vision-preview-grid">
                {/* Left Column: Visual Image with SVG BBoxes */}
                <div className="vision-viewport-col">
                  <div className="vision-viewport-header">
                    <span className="vision-col-title">Visual Overlay & Bounding Boxes</span>
                    <span className="badge badge-subtle">{activeRatio} · {ratioDims.w}×{ratioDims.h}</span>
                  </div>

                  <div
                    className="vision-canvas-container"
                    style={{ aspectRatio: `${ratioDims.w} / ${ratioDims.h}` }}
                  >
                    {/* Underlying Image */}
                    {imageSrc && (
                      <img
                        src={imageSrc}
                        alt="Deconstructed target"
                        className="vision-canvas-img"
                      />
                    )}

                    {/* SVG Bounding Boxes Overlay */}
                    <svg
                      className="vision-canvas-svg"
                      viewBox="0 0 1000 1000"
                      preserveAspectRatio="none"
                    >
                      {elements.map((el, idx) => {
                        if (!Array.isArray(el.bbox) || el.bbox.length !== 4) return null;
                        const [ymin, xmin, ymax, xmax] = el.bbox;
                        const w = Math.max(8, xmax - xmin);
                        const h = Math.max(8, ymax - ymin);
                        const isHovered = hoveredIdx === idx;
                        const color = el.type === 'text' ? '#f59e0b' : el.type === 'bg' ? '#10b981' : '#3b82f6';

                        return (
                          <g
                            key={idx}
                            onMouseEnter={() => setHoveredIdx(idx)}
                            onMouseLeave={() => setHoveredIdx(null)}
                            className="vision-svg-box-group"
                          >
                            {/* Bounding box rect */}
                            <rect
                              x={xmin}
                              y={ymin}
                              width={w}
                              height={h}
                              fill={color}
                              fillOpacity={isHovered ? 0.28 : 0.12}
                              stroke={color}
                              strokeWidth={isHovered ? 3.5 : 2}
                              strokeDasharray={el.type === 'bg' ? '6 4' : 'none'}
                              className="vision-svg-box"
                            />
                            {/* Top badge */}
                            <rect
                              x={xmin}
                              y={Math.max(0, ymin - 22)}
                              width={Math.min(w, el.type === 'text' && el.text ? 160 : 70)}
                              height={20}
                              fill={color}
                              rx={3}
                            />
                            <text
                              x={xmin + 6}
                              y={Math.max(0, ymin - 22) + 14}
                              fill="#ffffff"
                              fontSize="11"
                              fontWeight="bold"
                              fontFamily="system-ui, sans-serif"
                            >
                              {el.type.toUpperCase()}{el.type === 'text' && el.text ? `: ${el.text.slice(0, 14)}` : ''}
                            </text>
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  <div className="vision-viewport-footer">
                    <span className="vision-legend-item"><span className="legend-dot obj" /> Object</span>
                    <span className="vision-legend-item"><span className="legend-dot text" /> Typography</span>
                    <span className="vision-legend-item"><span className="legend-dot bg" /> Background</span>
                  </div>
                </div>

                {/* Right Column: Decomposition Data */}
                <div className="vision-details-col">
                  {/* High Level Description */}
                  <div className="vision-desc-card">
                    <div className="vision-desc-label">High-Level Composition</div>
                    <div className="vision-desc-text">
                      "{analysisResult.caption?.high_level_description || 'Scene deconstruction'}"
                    </div>
                  </div>

                  {/* Extracted 5-Color Palette */}
                  <div className="vision-palette-card">
                    <div className="vision-card-header">
                      <span className="vision-card-title">Extracted Color Palette</span>
                      <span className="vision-card-sub">{palette.length} Dominant Swatches</span>
                    </div>
                    <div className="vision-palette-strip">
                      {palette.map((hex, i) => (
                        <div
                          key={i}
                          className="vision-palette-chip"
                          style={{ background: hex }}
                          title={`Click to copy: ${hex}`}
                          onClick={() => navigator.clipboard.writeText(hex)}
                        >
                          <span className="vision-palette-chip-hex">{hex}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Tabs */}
                  <div className="vision-tabs-bar">
                    <button
                      className={`vision-tab-btn${activeTab === 'elements' ? ' active' : ''}`}
                      onClick={() => setActiveTab('elements')}
                    >
                      Elements ({elements.length})
                    </button>
                    <button
                      className={`vision-tab-btn${activeTab === 'style' ? ' active' : ''}`}
                      onClick={() => setActiveTab('style')}
                    >
                      Style & Environment
                    </button>
                    <button
                      className={`vision-tab-btn${activeTab === 'json' ? ' active' : ''}`}
                      onClick={() => setActiveTab('json')}
                    >
                      Ideogram JSON
                    </button>
                  </div>

                  {/* Tab Content */}
                  <div className="vision-tab-content">
                    {/* Tab 1: Elements */}
                    {activeTab === 'elements' && (
                      <div className="vision-elements-list">
                        {elements.map((el, idx) => {
                          const isHovered = hoveredIdx === idx;
                          return (
                            <div
                              key={idx}
                              className={`vision-element-row${isHovered ? ' hovered' : ''}`}
                              onMouseEnter={() => setHoveredIdx(idx)}
                              onMouseLeave={() => setHoveredIdx(null)}
                            >
                              <div className="vision-elem-header">
                                <span className={`vision-elem-badge type-${el.type}`}>{el.type.toUpperCase()}</span>
                                <span className="vision-elem-coords">
                                  [{el.bbox?.join(', ')}]
                                </span>
                              </div>

                              {el.type === 'text' && el.text && (
                                <div className="vision-elem-text-box">
                                  <span className="vision-text-label">Literal Text:</span>
                                  <span className="vision-text-val">"{el.text}"</span>
                                </div>
                              )}

                              <div className="vision-elem-desc">{el.desc}</div>

                              {el.color_palette?.length > 0 && (
                                <div className="vision-elem-palette">
                                  {el.color_palette.map((c, i) => (
                                    <span key={i} className="vision-mini-swatch" style={{ background: c }} title={c} />
                                  ))}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}

                    {/* Tab 2: Style */}
                    {activeTab === 'style' && (
                      <div className="vision-style-view">
                        <div className="vision-style-prop">
                          <label>Background Environment</label>
                          <p>{analysisResult.caption?.compositional_deconstruction?.background || '—'}</p>
                        </div>
                        <div className="vision-style-prop">
                          <label>Aesthetics & Texture</label>
                          <p>{analysisResult.caption?.style_description?.aesthetics || '—'}</p>
                        </div>
                        <div className="vision-style-prop">
                          <label>Lighting & Temperature</label>
                          <p>{analysisResult.caption?.style_description?.lighting || '—'}</p>
                        </div>
                        <div className="vision-style-prop">
                          <label>Medium / Art Style</label>
                          <p>
                            {analysisResult.caption?.style_description?.medium} — {analysisResult.caption?.style_description?.photo || analysisResult.caption?.style_description?.art_style || 'Standard'}
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Tab 3: JSON */}
                    {activeTab === 'json' && (
                      <div className="vision-json-view">
                        <div className="vision-json-toolbar">
                          <button className="btn btn-ghost btn-sm" onClick={handleCopyJSON}>
                            {copySuccess ? '✓ Copied!' : 'Copy JSON'}
                          </button>
                        </div>
                        <pre className="vision-json-code">
                          {JSON.stringify(analysisResult, null, 2)}
                        </pre>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Modal Footer Actions */}
        <div className="modal-footer vision-modal-footer">
          {step === 'preview' ? (
            <>
              <button
                className="btn btn-ghost"
                onClick={() => {
                  setStep('upload');
                  setAnalysisResult(null);
                  setErrorMsg(null);
                }}
              >
                ← Analyze Another Image
              </button>
              <button
                className="btn btn-accent"
                onClick={handleApplyToCanvas}
                style={{ display: 'flex', alignItems: 'center', gap: 6 }}
              >
                <span>✓ Apply to Canvas & Trace</span>
              </button>
            </>
          ) : (
            <button className="btn btn-ghost" onClick={onClose}>
              Cancel
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

/* ── Icons ── */
function UploadCloudIcon() {
  return (
    <svg viewBox="0 0 24 24" width="36" height="36" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
      <path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242" />
      <path d="M12 12v9" />
      <path d="m16 16-4-4-4 4" />
    </svg>
  );
}
