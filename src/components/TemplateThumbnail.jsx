import { ASPECT_RATIOS } from '../store';

export default function TemplateThumbnail({
  elements = [],
  ratio = '1:1',
  globalPalette = [],
}) {
  const aspectConfig = ASPECT_RATIOS[ratio] || { w: 600, h: 600 };
  const CW = aspectConfig.w;
  const CH = aspectConfig.h;

  return (
    <div className="template-svg-container" style={{ aspectRatio: `${CW} / ${CH}` }}>
      <svg
        viewBox={`0 0 ${CW} ${CH}`}
        className="template-thumbnail-svg"
        preserveAspectRatio="xMidYMid meet"
      >
        {/* Dark Blueprint Canvas Background */}
        <rect width={CW} height={CH} fill="#0b0f19" />

        {/* Subtle grid pattern */}
        <defs>
          <pattern id="thumb-grid" width="20" height="20" patternUnits="userSpaceOnUse">
            <path d="M 20 0 L 0 0 0 20" fill="none" stroke="rgba(255,255,255,0.04)" strokeWidth="0.5" />
          </pattern>
        </defs>
        <rect width={CW} height={CH} fill="url(#thumb-grid)" />

        {/* Render elements */}
        {elements.map((el, i) => {
          if (!el.bboxN) return null;
          const [ymin, xmin, ymax, xmax] = el.bboxN;
          const x = (xmin / 1000) * CW;
          const y = (ymin / 1000) * CH;
          const w = Math.max(4, ((xmax - xmin) / 1000) * CW);
          const h = Math.max(4, ((ymax - ymin) / 1000) * CH);

          const isText = el.type === 'text';
          const isBg = el.type === 'bg';

          const fillColor = isText
            ? 'rgba(217, 119, 6, 0.22)'
            : isBg
            ? 'rgba(5, 150, 105, 0.18)'
            : 'rgba(0, 102, 255, 0.2)';

          const strokeColor = isText
            ? '#d97706'
            : isBg
            ? '#059669'
            : '#0066ff';

          return (
            <g key={i}>
              <rect
                x={x}
                y={y}
                width={w}
                height={h}
                fill={fillColor}
                stroke={strokeColor}
                strokeWidth={Math.max(1, Math.min(2, CW / 300))}
                strokeDasharray={isText ? 'none' : '3, 2'}
                rx={Math.min(4, Math.min(w, h) / 4)}
              />

              {/* Mini Label */}
              {w > 20 && h > 14 && (
                <text
                  x={x + w / 2}
                  y={y + h / 2 + 3}
                  textAnchor="middle"
                  fill={strokeColor}
                  fontSize={Math.max(8, Math.min(14, h * 0.45))}
                  fontFamily="JetBrains Mono, monospace"
                  fontWeight="600"
                  style={{ pointerEvents: 'none' }}
                >
                  {isText ? (el.text ? el.text.slice(0, 10) : 'TEXT') : el.type.toUpperCase()}
                </text>
              )}
            </g>
          );
        })}

        {/* Optional Global Palette Bar along the bottom */}
        {globalPalette && globalPalette.length > 0 && (
          <g transform={`translate(0, ${CH - 6})`}>
            {globalPalette.slice(0, 10).map((color, idx) => {
              const sliceWidth = CW / Math.min(globalPalette.length, 10);
              return (
                <rect
                  key={idx}
                  x={idx * sliceWidth}
                  y={0}
                  width={sliceWidth}
                  height={6}
                  fill={color}
                />
              );
            })}
          </g>
        )}
      </svg>
    </div>
  );
}
