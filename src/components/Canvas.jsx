import { useRef, useState, useEffect, useCallback } from 'react';
import { useStore, ASPECT_RATIOS } from '../store';
import { loadSettings } from '../ai';

const MIN_SIZE = 8;
const HS = 5;
const HANDLES = ['nw','n','ne','e','se','s','sw','w'];
const SNAP = 20; // grid snap in canvas units

const trimImageName = (name, max = 15) => {
  if (!name) return '';
  return name.length > max ? `${name.slice(0, max)}...` : name;
};

function getHandlePos({ x, y, w, h }, pos) {
  const cx = x + w / 2, cy = y + h / 2;
  switch (pos) {
    case 'nw': return [x,     y    ];
    case 'n':  return [cx,    y    ];
    case 'ne': return [x + w, y    ];
    case 'e':  return [x + w, cy   ];
    case 'se': return [x + w, y + h];
    case 's':  return [cx,    y + h];
    case 'sw': return [x,     y + h];
    case 'w':  return [x,     cy   ];
    default:   return [cx,    cy   ];
  }
}

function resizeBbox(orig, handle, dx, dy) {
  let { x, y, w, h } = orig;
  if (handle.includes('n')) { y += dy; h -= dy; }
  if (handle.includes('s')) { h += dy; }
  if (handle.includes('w')) { x += dx; w -= dx; }
  if (handle.includes('e')) { w += dx; }
  if (w < 0) { x += w; w = -w; }
  if (h < 0) { y += h; h = -h; }
  return { x, y, w: Math.max(MIN_SIZE, w), h: Math.max(MIN_SIZE, h) };
}

const FONT_FAMILIES = {
  sans: "'Inter', system-ui, -apple-system, BlinkMacSystemFont, sans-serif",
  serif: "'Georgia', 'Playfair Display', 'Times New Roman', serif",
  mono: "'JetBrains Mono', Consolas, Monaco, monospace",
  display: "'Impact', 'Arial Black', sans-serif",
  script: "'Brush Script MT', 'Caveat', cursive",
};

const FONT_WEIGHTS = {
  regular: 400,
  bold: 700,
  black: 900,
};

function snapVal(v) { return Math.round(v / SNAP) * SNAP; }

export default function Canvas({ snapEnabled, magicLoading, onOpenVision }) {
  const { state, dispatch } = useStore();
  const { elements, selectedId, mode, aspectRatio, refImage } = state;
  const { w: CW, h: CH } = ASPECT_RATIOS[aspectRatio];

  const svgRef = useRef(null);
  const [drawing, setDrawing]   = useState(null);
  const [dragging, setDragging] = useState(null);
  const [resizing, setResizing] = useState(null);
  const [tooltip, setTooltip]   = useState(null);
  const [zoom, setZoom]         = useState(1);
  const [zoomVisible, setZoomVisible] = useState(false);
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const zoomTimer = useRef(null);

  // Show zoom indicator briefly
  const showZoom = useCallback(() => {
    setZoomVisible(true);
    clearTimeout(zoomTimer.current);
    zoomTimer.current = setTimeout(() => setZoomVisible(false), 1200);
  }, []);

  // Ctrl+scroll zoom
  useEffect(() => {
    const onWheel = (e) => {
      if (!e.ctrlKey && !e.metaKey) return;
      e.preventDefault();
      setZoom(z => Math.min(3, Math.max(0.3, z - e.deltaY * 0.001)));
      showZoom();
    };
    window.addEventListener('wheel', onWheel, { passive: false });
    return () => window.removeEventListener('wheel', onWheel);
  }, [showZoom]);

  // Drag & drop reference image
  const onDragOver = useCallback((e) => {
    e.preventDefault();
    if (e.dataTransfer.types && Array.from(e.dataTransfer.types).includes('Files')) {
      setIsDraggingOver(true);
    }
  }, []);

  const onDragLeave = useCallback((e) => {
    if (e.currentTarget.contains(e.relatedTarget)) return;
    setIsDraggingOver(false);
  }, []);

  const onDrop = useCallback((e) => {
    e.preventDefault();
    setIsDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file && file.type.startsWith('image/')) {
      const reader = new FileReader();
      reader.onload = (ev) => {
        dispatch({
          type: 'SET_REF_IMAGE',
          image: {
            url: ev.target.result,
            name: file.name,
            opacity: 0.4,
            visible: true,
            fit: 'cover',
          },
        });
      };
      reader.readAsDataURL(file);
    }
  }, [dispatch]);

  // Clipboard paste reference image
  useEffect(() => {
    const onPaste = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === 'INPUT' || tag === 'TEXTAREA') return;
      const items = e.clipboardData?.items;
      if (!items) return;
      for (const item of items) {
        if (item.type.startsWith('image/')) {
          e.preventDefault();
          const file = item.getAsFile();
          if (file) {
            const reader = new FileReader();
            reader.onload = (ev) => {
              dispatch({
                type: 'SET_REF_IMAGE',
                image: {
                  url: ev.target.result,
                  name: 'Pasted image',
                  opacity: 0.4,
                  visible: true,
                  fit: 'cover',
                },
              });
            };
            reader.readAsDataURL(file);
          }
          break;
        }
      }
    };
    window.addEventListener('paste', onPaste);
    return () => window.removeEventListener('paste', onPaste);
  }, [dispatch]);

  const toSVG = useCallback((clientX, clientY) => {
    const svg = svgRef.current;
    if (!svg) return { x: 0, y: 0 };
    const rect = svg.getBoundingClientRect();
    const sx = CW / rect.width;
    const sy = CH / rect.height;
    return {
      x: Math.max(0, Math.min(CW, (clientX - rect.left) * sx)),
      y: Math.max(0, Math.min(CH, (clientY - rect.top)  * sy)),
    };
  }, [CW, CH]);

  const getPoint = useCallback((e) => {
    const src = e.touches ? e.touches[0] : e;
    let p = toSVG(src.clientX, src.clientY);
    if (snapEnabled) { p.x = snapVal(p.x); p.y = snapVal(p.y); }
    return p;
  }, [toSVG, snapEnabled]);

  const onBgDown = useCallback((e) => {
    if (mode !== 'draw') { dispatch({ type: 'SELECT', id: null }); return; }
    e.preventDefault();
    const p = getPoint(e);
    setDrawing({ x0: p.x, y0: p.y, x1: p.x, y1: p.y });
  }, [mode, dispatch, getPoint]);

  const onElemDown = useCallback((e, id) => {
    if (mode !== 'select') return;
    e.preventDefault(); e.stopPropagation();
    dispatch({ type: 'SELECT', id });
    const p = getPoint(e);
    const el = elements.find(el => el.id === id);
    setDragging({ id, ox: p.x - el.bbox.x, oy: p.y - el.bbox.y, startBbox: el.bbox });
  }, [mode, elements, dispatch, getPoint]);

  const onHandleDown = useCallback((e, id, handle) => {
    e.preventDefault(); e.stopPropagation();
    const p = getPoint(e);
    const el = elements.find(el => el.id === id);
    setResizing({ id, handle, startBbox: el.bbox, ox: p.x, oy: p.y });
  }, [elements, getPoint]);

  const onMove = useCallback((e) => {
    const p = getPoint(e);
    if (drawing) {
      setDrawing(d => ({ ...d, x1: p.x, y1: p.y }));
      const x = Math.min(drawing.x0, p.x), y = Math.min(drawing.y0, p.y);
      const w = Math.abs(p.x - drawing.x0),  h = Math.abs(p.y - drawing.y0);
      const yn  = Math.round((y / CH) * 1000),    xn  = Math.round((x / CW) * 1000);
      const yn2 = Math.round(((y+h) / CH) * 1000), xn2 = Math.round(((x+w) / CW) * 1000);
      setTooltip({ x: p.x, y: p.y, text: `[${yn}, ${xn}, ${yn2}, ${xn2}]` });
    }
    if (dragging) {
      const newX = Math.max(0, Math.min(CW - dragging.startBbox.w, p.x - dragging.ox));
      const newY = Math.max(0, Math.min(CH - dragging.startBbox.h, p.y - dragging.oy));
      dispatch({ type: 'UPDATE_ELEMENT', id: dragging.id, patch: { bbox: { ...dragging.startBbox, x: newX, y: newY } } });
    }
    if (resizing) {
      const dx = p.x - resizing.ox, dy = p.y - resizing.oy;
      dispatch({ type: 'UPDATE_ELEMENT', id: resizing.id, patch: { bbox: resizeBbox(resizing.startBbox, resizing.handle, dx, dy) } });
    }
  }, [drawing, dragging, resizing, dispatch, getPoint, CW, CH]);

  const onUp = useCallback(() => {
    if (drawing) {
      const x = Math.min(drawing.x0, drawing.x1), y = Math.min(drawing.y0, drawing.y1);
      const w = Math.abs(drawing.x1 - drawing.x0), h = Math.abs(drawing.y1 - drawing.y0);
      if (w >= MIN_SIZE && h >= MIN_SIZE) dispatch({ type: 'ADD_ELEMENT', bbox: { x, y, w, h } });
    }
    setDrawing(null); setDragging(null); setResizing(null); setTooltip(null);
  }, [drawing, dispatch]);

  useEffect(() => {
    const opts = { passive: false };
    window.addEventListener('mousemove', onMove);
    window.addEventListener('mouseup',   onUp);
    window.addEventListener('touchmove', onMove, opts);
    window.addEventListener('touchend',  onUp);
    return () => {
      window.removeEventListener('mousemove', onMove);
      window.removeEventListener('mouseup',   onUp);
      window.removeEventListener('touchmove', onMove);
      window.removeEventListener('touchend',  onUp);
    };
  }, [onMove, onUp]);

  // Snap grid lines
  const gridLines = [];
  if (snapEnabled) {
    for (let x = SNAP; x < CW; x += SNAP)
      gridLines.push(<line key={`v${x}`} className="snap-grid-line" x1={x} y1={0} x2={x} y2={CH} />);
    for (let y = SNAP; y < CH; y += SNAP)
      gridLines.push(<line key={`h${y}`} className="snap-grid-line" x1={0} y1={y} x2={CW} y2={y} />);
  }

  // Draw preview
  let drawPreview = null;
  if (drawing) {
    const x = Math.min(drawing.x0, drawing.x1), y = Math.min(drawing.y0, drawing.y1);
    drawPreview = (
      <rect
        className="draw-preview"
        x={x} y={y}
        width={Math.abs(drawing.x1 - drawing.x0)}
        height={Math.abs(drawing.y1 - drawing.y0)}
      />
    );
  }

  // Canvas display dimensions — maintain aspect ratio, fit in container
  const displayW = CW;
  const displayH = CH;

  return (
    <div
      className="canvas-area"
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      onDrop={onDrop}
    >
      {/* Floating reference image toolbar */}
      {refImage && refImage.url && (
        <div className="ref-image-bar">
          <div className="ref-image-info" title={refImage.name || 'Reference Image'}>
            <ImageIcon />
            <span className="ref-image-name">{trimImageName(refImage.name, 15) || 'Reference'}</span>
          </div>

          <div className="ref-image-sep" />

          {/* Visibility Toggle */}
          <button
            className={`btn btn-ghost btn-icon ref-bar-btn${refImage.visible ? ' active' : ''}`}
            onClick={() => dispatch({ type: 'UPDATE_REF_IMAGE', patch: { visible: !refImage.visible } })}
            title={refImage.visible ? 'Hide reference image' : 'Show reference image'}
          >
            {refImage.visible ? <EyeIcon /> : <EyeOffIcon />}
          </button>

          {/* Opacity Slider */}
          <div className="ref-slider-wrap" title={`Opacity: ${Math.round((refImage.opacity ?? 0.4) * 100)}%`}>
            <span className="ref-slider-label">{Math.round((refImage.opacity ?? 0.4) * 100)}%</span>
            <input
              type="range"
              min="10"
              max="100"
              step="5"
              value={Math.round((refImage.opacity ?? 0.4) * 100)}
              onChange={(e) => dispatch({ type: 'UPDATE_REF_IMAGE', patch: { opacity: Number(e.target.value) / 100 } })}
              className="ref-slider"
            />
          </div>

          {/* Fit Mode Toggle */}
          <button
            className="btn btn-ghost ref-fit-btn"
            onClick={() => {
              const nextFit = refImage.fit === 'cover' ? 'contain' : refImage.fit === 'contain' ? 'fill' : 'cover';
              dispatch({ type: 'UPDATE_REF_IMAGE', patch: { fit: nextFit } });
            }}
            title={`Fit mode: ${refImage.fit || 'cover'} (click to toggle Cover/Contain/Fill)`}
          >
            {refImage.fit === 'contain' ? 'Contain' : refImage.fit === 'fill' ? 'Fill' : 'Cover'}
          </button>

          {onOpenVision && (
            <button
              className="btn btn-ghost ref-fit-btn"
              onClick={onOpenVision}
              title="Reverse-engineer this image into bounding boxes with AI Vision"
              style={{ color: '#f59e0b', fontWeight: 600, display: 'flex', alignItems: 'center', gap: 4 }}
            >
              <span>✨</span>
              <span>Auto-Deconstruct</span>
            </button>
          )}

          <div className="ref-image-sep" />

          {/* Remove Image */}
          <button
            className="btn btn-ghost btn-icon ref-bar-btn ref-remove-btn"
            onClick={() => dispatch({ type: 'CLEAR_REF_IMAGE' })}
            title="Remove reference image"
          >
            ✕
          </button>
        </div>
      )}

      {/* Drag & drop overlay */}
      {isDraggingOver && (
        <div className="canvas-drop-overlay">
          <div className="canvas-drop-box">
            <ImageIcon size={32} />
            <div className="canvas-drop-title">Drop reference image</div>
            <div className="canvas-drop-subtitle">Background will be set at 40% opacity for tracing</div>
          </div>
        </div>
      )}

      <div className="canvas-zoom-wrap" style={{ transform: `scale(${zoom})` }}>
        <div className={`canvas-wrapper mode-${mode}`} style={{ width: displayW, height: displayH }}>
          <svg
            ref={svgRef}
            width={displayW}
            height={displayH}
            viewBox={`0 0 ${CW} ${CH}`}
            style={{ display: 'block', background: '#ffffff' }}
            onMouseDown={onBgDown}
            onTouchStart={onBgDown}
          >
            {/* Reference image background overlay */}
            {refImage && refImage.visible && refImage.url && (
              <image
                href={refImage.url}
                x={0}
                y={0}
                width={CW}
                height={CH}
                preserveAspectRatio={
                  refImage.fit === 'contain'
                    ? 'xMidYMid meet'
                    : refImage.fit === 'fill'
                    ? 'none'
                    : 'xMidYMid slice'
                }
                opacity={refImage.opacity ?? 0.4}
                style={{ pointerEvents: 'none', userSelect: 'none' }}
              />
            )}

            {gridLines}

            {elements.map((el, idx) => {
              if (!el.bbox) return null;
              const { id, type, bbox } = el;
              const { x, y, w, h } = bbox;
              const isSel = selectedId === id;
              const typeClass = `type-${type}`;

              // Live Typography Preview for type="text"
              const isText = type === 'text';
              let textPreview = null;
              if (isText) {
                const rawText = el.text || '';
                const isPlaceholder = !rawText.trim();
                const transform = el.textTransform || 'uppercase';
                const displayText = isPlaceholder ? '[Text]' : (transform === 'uppercase' ? rawText.toUpperCase() : rawText);
                const family = FONT_FAMILIES[el.fontFamily] || FONT_FAMILIES.sans;
                const weight = FONT_WEIGHTS[el.fontWeight] || (isPlaceholder ? 400 : 700);
                const align = el.textAlign || 'center';
                const textAnchor = align === 'left' ? 'start' : align === 'right' ? 'end' : 'middle';
                const textX = align === 'left' ? x + 12 : align === 'right' ? x + w - 12 : x + w / 2;
                const textY = y + h / 2 + (h > 40 ? 3 : 0);

                // Auto font-size calculation based on bbox dimensions and text length
                const len = Math.max(1, displayText.length);
                const widthFactor = el.fontFamily === 'mono' ? 0.62 : el.fontFamily === 'display' ? 0.48 : 0.55;
                const maxByW = Math.max(9, (w - 24) / (len * widthFactor));
                const maxByH = Math.max(9, (h - (h > 36 ? 12 : 4)) * 0.65);
                const fontSize = isPlaceholder ? 11 : Math.round(Math.min(maxByW, maxByH, 72));

                const color = el.palette?.[0] || '#f59e0b';

                textPreview = (
                  <g key={`text-${id}`} clipPath={`url(#clip-text-${id})`}>
                    <clipPath id={`clip-text-${id}`}>
                      <rect x={x + 2} y={y + 2} width={Math.max(1, w - 4)} height={Math.max(1, h - 4)} />
                    </clipPath>
                    <text
                      x={textX}
                      y={textY}
                      textAnchor={textAnchor}
                      dominantBaseline="central"
                      fill={color}
                      fontFamily={family}
                      fontWeight={weight}
                      fontSize={fontSize}
                      letterSpacing={el.fontFamily === 'mono' ? '0px' : transform === 'uppercase' ? '1px' : '0px'}
                      opacity={isPlaceholder ? 0.5 : 0.95}
                      fontStyle={isPlaceholder ? 'italic' : 'normal'}
                      style={{ pointerEvents: 'none', userSelect: 'none' }}
                      className="canvas-live-text"
                    >
                      {displayText}
                    </text>
                  </g>
                );
              }

              return (
                <g key={id}>
                  <rect
                    className={`bbox-rect ${typeClass}${isSel ? ' selected' : ''}`}
                    x={x} y={y} width={w} height={h}
                    onMouseDown={(e) => onElemDown(e, id)}
                    onTouchStart={(e) => onElemDown(e, id)}
                  />

                  {/* Live Typography Preview */}
                  {textPreview}

                  {/* Index badge */}
                  <rect
                    className={`elem-index-bg ${typeClass}`}
                    x={x + 4} y={y + 4}
                    width={16} height={14}
                    rx={3}
                  />
                  <text
                    className={`elem-index-text ${typeClass}`}
                    x={x + 12} y={y + 14}
                    textAnchor="middle"
                  >
                    {idx + 1}
                  </text>

                  {/* Resize handles on selection */}
                  {isSel && HANDLES.map(handle => {
                    const [hx, hy] = getHandlePos({ x, y, w, h }, handle);
                    return (
                      <rect
                        key={handle}
                        className={`resize-handle ${handle}`}
                        x={hx - HS} y={hy - HS}
                        width={HS * 2} height={HS * 2}
                        rx={2}
                        onMouseDown={(e) => onHandleDown(e, id, handle)}
                        onTouchStart={(e) => onHandleDown(e, id, handle)}
                      />
                    );
                  })}
                </g>
              );
            })}

            {drawPreview}
          </svg>

          {/* Bbox tooltip */}
          {tooltip && (
            <div
              className="bbox-tooltip"
              style={{
                left: Math.min(tooltip.x + 12, CW - 180),
                top:  Math.max(tooltip.y - 32, 4),
              }}
            >
              {tooltip.text}
            </div>
          )}

          {/* Magic prompt overlay */}
          {magicLoading && (
            <div className="canvas-magic-overlay">
              <div className="magic-spinner" />
              <div className="magic-label">Expanding prompt…</div>
              <div className="magic-sublabel">{loadSettings().ollamaModel || 'gemma4:31b-cloud'} via Ollama</div>
            </div>
          )}
        </div>
      </div>

      {/* Zoom indicator */}
      <div className={`zoom-indicator${zoomVisible ? ' visible' : ''}`}>
        <button
          className="btn btn-ghost"
          style={{ padding: '1px 6px', fontSize: 11 }}
          onClick={() => { setZoom(z => Math.max(0.3, z - 0.1)); showZoom(); }}
        >−</button>
        {Math.round(zoom * 100)}%
        <button
          className="btn btn-ghost"
          style={{ padding: '1px 6px', fontSize: 11 }}
          onClick={() => { setZoom(z => Math.min(3, z + 0.1)); showZoom(); }}
        >+</button>
        <button
          className="btn btn-ghost"
          style={{ padding: '1px 6px', fontSize: 11 }}
          onClick={() => { setZoom(1); showZoom(); }}
        >reset</button>
      </div>
    </div>
  );
}

/* ── Icons ── */
function ImageIcon({ size = 14 }) {
  return (
    <svg viewBox="0 0 16 16" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <rect x="2" y="2" width="12" height="12" rx="2" />
      <circle cx="5.5" cy="5.5" r="1.2" />
      <path d="M14 10l-3.5-3.5L3 14" />
    </svg>
  );
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z" />
      <circle cx="8" cy="8" r="2" />
    </svg>
  );
}

function EyeOffIcon() {
  return (
    <svg viewBox="0 0 16 16" width="13" height="13" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13 6.5C13.6 7.1 14 7.6 14 8s-2.5 5-6 5a6 6 0 0 1-2.5-.6M3 9.5C2.4 8.9 2 8.4 2 8s2.5-5 6-5c.9 0 1.8.2 2.5.6" />
      <line x1="2" y1="2" x2="14" y2="14" />
    </svg>
  );
}
