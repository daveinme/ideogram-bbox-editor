import { useEffect } from 'react';
import { useStore, ASPECT_RATIOS } from '../store';

// Each template: a full state-compatible description + SVG preview layout
const TEMPLATES = [
  {
    id: 'char-portrait',
    name: 'Character Portrait',
    desc: 'Full-body character, text overlay, background scene',
    ratio: '9:16',
    global: {
      high_level_description: 'A dark fantasy character portrait of an armored warrior standing amidst ancient ruins under moonlight.',
      aesthetics: 'cinematic, dark fantasy, dramatic',
      lighting: 'rim lighting, dramatic side shadows, moonlight',
      medium: 'illustration',
      art_style: 'detailed digital painting, concept art, hyper-detailed',
      globalPalette: ['#1A1A2E', '#16213E', '#0F3460', '#E94560', '#F5F5F5'],
      background: 'A tempestuous night sky with crumbling gothic stone ruins and distant lightning.',
    },
    elements: [
      {
        type: 'obj',
        desc: 'A tall warrior in ornate silver plate armor holding a glowing broadsword, standing firm',
        bboxN: [30, 20, 875, 620],
      },
      {
        type: 'text',
        text: 'THE LAST GUARDIAN',
        desc: 'Bold, weathered serif title text in off-white across the bottom, slightly worn texture',
        bboxN: [792, 10, 907, 990],
      },
    ],
    preview: (
      <svg viewBox="0 0 90 160">
        <rect width="90" height="160" fill="#0d1117" />
        <rect x="18" y="5" width="56" height="135" rx="3" fill="none" stroke="#0066ff" strokeWidth="1.5" strokeDasharray="3,2" />
        <rect x="1" y="127" width="88" height="18" rx="2" fill="none" stroke="#d97706" strokeWidth="1.5" />
        <text x="45" y="139" textAnchor="middle" fill="#d97706" fontSize="7" fontFamily="JetBrains Mono, monospace">text</text>
        <text x="45" y="75" textAnchor="middle" fill="#0066ff" fontSize="7" fontFamily="JetBrains Mono, monospace">obj</text>
      </svg>
    ),
  },
  {
    id: 'product-shot',
    name: 'Product Shot',
    desc: 'Clean product photography with text label',
    ratio: '1:1',
    global: {
      high_level_description: 'A high-end studio commercial product photograph of a luxury perfume bottle on polished black marble.',
      aesthetics: 'luxury commercial, clean, minimalist, photorealistic',
      lighting: 'soft diffused overhead softbox, sharp specular highlights, rim glow',
      medium: 'photograph',
      photo: '50mm macro, f/4, crisp focus, studio strobe, clean reflections',
      globalPalette: ['#FFFFFF', '#F0F0F0', '#C8A96E', '#2D2D2D', '#E8E0D5'],
      background: 'Polished black marble surface with sharp specular reflections and a smooth dark gradient background.',
    },
    elements: [
      {
        type: 'bg',
        desc: 'Polished dark surface with clean reflection of the perfume bottle',
        bboxN: [473, 5, 995, 995],
      },
      {
        type: 'obj',
        desc: 'Geometric crystal perfume bottle with gold atomizer cap and amber liquid',
        bboxN: [89, 267, 856, 733],
      },
      {
        type: 'text',
        text: 'ÉLIXIR',
        desc: 'Subtle embossed gold serif brand name centered near bottom',
        bboxN: [867, 300, 944, 700],
      },
    ],
    preview: (
      <svg viewBox="0 0 120 120">
        <rect width="120" height="120" fill="#0d1117" />
        <rect x="6" y="57" width="108" height="63" rx="2" fill="none" stroke="#059669" strokeWidth="1.5" strokeDasharray="3,2" />
        <rect x="32" y="11" width="56" height="92" rx="3" fill="none" stroke="#0066ff" strokeWidth="1.5" />
        <rect x="36" y="104" width="48" height="9" rx="2" fill="none" stroke="#d97706" strokeWidth="1.5" />
        <text x="60" y="93" textAnchor="middle" fill="#059669" fontSize="7" fontFamily="JetBrains Mono, monospace">bg</text>
      </svg>
    ),
  },
  {
    id: 'epic-landscape',
    name: 'Epic Landscape',
    desc: 'Wide cinematic scene with atmospheric elements',
    ratio: '16:9',
    global: {
      high_level_description: 'A cinematic panoramic landscape of snowcapped mountain peaks towering over an alpine glacial lake at sunrise.',
      aesthetics: 'majestic, atmospheric, cinematic landscape, photorealistic',
      lighting: 'golden hour, alpine glow, warm pink and amber light on peaks, cool shadows',
      medium: 'photograph',
      photo: 'wide-angle 24mm, f/8, hyperfocal focus, sharp across frame, polariser filter',
      globalPalette: ['#FF6B35', '#2B2D42', '#8D99AE', '#EDF2F4', '#EF233C'],
      background: 'Sky transitioning from deep indigo to warm golden peach at the horizon, with light cirrus clouds catching pink light.',
    },
    elements: [
      {
        type: 'bg',
        desc: 'Snow-capped mountain range stretching across the horizon, illuminated by sunrise',
        bboxN: [89, 5, 622, 995],
      },
      {
        type: 'obj',
        desc: 'A lone wooden cabin with smoke rising from chimney on a green grassy hill',
        bboxN: [533, 133, 844, 400],
      },
      {
        type: 'obj',
        desc: 'A calm glacial lake mirroring the mountains in foreground',
        bboxN: [578, 467, 956, 933],
      },
    ],
    preview: (
      <svg viewBox="0 0 160 90">
        <rect width="160" height="90" fill="#0d1117" />
        <rect x="8" y="8" width="144" height="48" rx="2" fill="none" stroke="#059669" strokeWidth="1.5" strokeDasharray="3,2" />
        <rect x="21" y="48" width="43" height="28" rx="2" fill="none" stroke="#0066ff" strokeWidth="1.5" />
        <rect x="75" y="52" width="75" height="34" rx="2" fill="none" stroke="#0066ff" strokeWidth="1.5" />
        <text x="80" y="32" textAnchor="middle" fill="#059669" fontSize="7" fontFamily="JetBrains Mono, monospace">bg</text>
      </svg>
    ),
  },
  {
    id: 'typo-poster',
    name: 'Typography Poster',
    desc: 'Bold typographic composition with layout precision',
    ratio: '4:3',
    global: {
      high_level_description: 'A bold modernist typographic poster for a jazz music festival, using strong geometric letterforms and a restricted color palette.',
      aesthetics: 'Swiss style, modernist graphic design, bold geometric typography, high contrast',
      lighting: 'flat studio graphic lighting, no ambient shadows',
      medium: 'illustration',
      art_style: 'vector graphic design, Swiss International Typographic Style, screen printed texture',
      globalPalette: ['#1A1A1A', '#FFFFFF', '#FF3300', '#FFD700', '#004FFF'],
      background: 'Off-white textured paper ground with faint halftone dot pattern.',
    },
    elements: [
      {
        type: 'text',
        text: 'NEW YORK JAZZ',
        desc: 'Massive heavy sans-serif uppercase title, tightly kerned',
        bboxN: [67, 67, 267, 933],
      },
      {
        type: 'text',
        text: 'FESTIVAL 2025',
        desc: 'Medium condensed sans-serif subtitle in bold contrast',
        bboxN: [289, 67, 444, 933],
      },
      {
        type: 'obj',
        desc: 'Abstract geometric silhouette of a saxophone player constructed from bold primary color shapes',
        bboxN: [467, 67, 889, 533],
      },
      {
        type: 'text',
        text: 'BLUE NOTE · VILLAGE VANGUARD · BIRDLAND',
        desc: 'Small monospaced venue listing in dark grey across the bottom right',
        bboxN: [778, 567, 889, 933],
      },
    ],
    preview: (
      <svg viewBox="0 0 133 100">
        <rect width="133" height="100" fill="#0d1117" />
        <rect x="9" y="7" width="115" height="20" rx="2" fill="none" stroke="#d97706" strokeWidth="1.5" />
        <rect x="9" y="29" width="115" height="15" rx="2" fill="none" stroke="#d97706" strokeWidth="1.5" />
        <rect x="9" y="47" width="62" height="42" rx="2" fill="none" stroke="#0066ff" strokeWidth="1.5" />
        <rect x="75" y="78" width="49" height="11" rx="2" fill="none" stroke="#d97706" strokeWidth="1.5" />
        <text x="66" y="20" textAnchor="middle" fill="#d97706" fontSize="7" fontFamily="JetBrains Mono, monospace">HEADLINE</text>
      </svg>
    ),
  },
  {
    id: 'event-poster',
    name: 'Event Poster',
    desc: 'Concert / festival poster with date, lineup, and visual identity',
    ratio: '9:16',
    global: {
      high_level_description: 'An atmospheric concert poster for a midnight synthwave festival, featuring a glowing retro-futuristic grid landscape and neon typography.',
      aesthetics: '80s synthwave, cyberpunk neon, retrowave, dramatic concert visual',
      lighting: 'vibrant magenta and cyan neon glow, deep dark purple ambient shadow',
      medium: 'illustration',
      art_style: 'contemporary concert poster design, bold typography, grungy texture overlays, limited color palette',
      globalPalette: ['#08020F', '#A855F7', '#F59E0B', '#F0E8FF', '#1A0030'],
      background: 'Deep void sky with a massive wireframe neon grid sun sinking over low polygonal mountains.',
    },
    elements: [
      {
        type: 'bg',
        desc: 'Neon wireframe mountain range against a giant glowing synthwave sun',
        bboxN: [25, 20, 600, 980],
      },
      {
        type: 'text',
        text: 'NEON HORIZON',
        desc: 'Stylised chrome and neon gradient display font with sharp bevel edges',
        bboxN: [610, 40, 740, 960],
      },
      {
        type: 'text',
        text: 'OCTOBER 31 · MIDNIGHT CITY ARENA',
        desc: 'Clean geometric tracking uppercase date and location text in crisp cyan',
        bboxN: [750, 80, 830, 920],
      },
      {
        type: 'text',
        text: 'FEATURING THE MIDNIGHT · GUNSHIP · FM-84',
        desc: 'Artist lineup text block centered with dot separators',
        bboxN: [840, 60, 930, 940],
      },
    ],
    preview: (
      <svg viewBox="0 0 90 160">
        <rect width="90" height="160" fill="#0d1117" />
        <rect x="2" y="4" width="86" height="92" rx="2" fill="none" stroke="#059669" strokeWidth="1.5" strokeDasharray="3,2" />
        <rect x="4" y="98" width="82" height="20" rx="2" fill="none" stroke="#d97706" strokeWidth="1.5" />
        <rect x="7" y="120" width="76" height="13" rx="2" fill="none" stroke="#d97706" strokeWidth="1.5" />
        <rect x="5" y="134" width="80" height="14" rx="2" fill="none" stroke="#d97706" strokeWidth="1.5" />
        <text x="45" y="50" textAnchor="middle" fill="#059669" fontSize="7" fontFamily="JetBrains Mono, monospace">bg art</text>
        <text x="45" y="111" textAnchor="middle" fill="#d97706" fontSize="7" fontFamily="JetBrains Mono, monospace">HEADLINE</text>
      </svg>
    ),
  },
  {
    id: 'infographic',
    name: 'Infographic',
    desc: 'Data visualization layout with title, sections and icons',
    ratio: '4:3',
    global: {
      high_level_description: 'A clean modern editorial infographic panel explaining renewable energy technologies with icons, statistics, and structured section cards.',
      aesthetics: 'editorial illustration, clean infographic, Swiss corporate design, high legibility',
      lighting: 'soft diffused graphic lighting, crisp white ground',
      medium: 'illustration',
      art_style: 'vector infographic, modern isometric elements, refined data viz aesthetic',
      globalPalette: ['#080F1A', '#10B981', '#6366F1', '#F0FDF4', '#94A3B8'],
      background: 'Very light grey-blue minimalist background with subtle geometric grid lines.',
    },
    elements: [
      {
        type: 'text',
        text: 'FUTURE OF ENERGY',
        desc: 'Bold modern sans-serif headline in dark slate with an emerald accent dot',
        bboxN: [40, 50, 180, 950],
      },
      {
        type: 'obj',
        desc: 'Isometric 3D wind turbine illustration with clean data callout lines',
        bboxN: [220, 50, 750, 330],
      },
      {
        type: 'obj',
        desc: 'Isometric solar panel array with glowing light reflection vectors',
        bboxN: [220, 360, 750, 640],
      },
      {
        type: 'obj',
        desc: 'Isometric modern battery energy storage facility illustration',
        bboxN: [220, 670, 750, 950],
      },
      {
        type: 'text',
        text: 'GLOBAL RENEWABLE ADOPTION REPORT 2025',
        desc: 'Small monospaced footer with report metadata and source citation',
        bboxN: [800, 50, 920, 950],
      },
    ],
    preview: (
      <svg viewBox="0 0 133 100">
        <rect width="133" height="100" fill="#0d1117" />
        <rect x="7" y="4" width="119" height="14" rx="2" fill="none" stroke="#d97706" strokeWidth="1.5" />
        <rect x="7" y="22" width="37" height="53" rx="2" fill="none" stroke="#0066ff" strokeWidth="1.5" />
        <rect x="48" y="22" width="37" height="53" rx="2" fill="none" stroke="#0066ff" strokeWidth="1.5" />
        <rect x="89" y="22" width="37" height="53" rx="2" fill="none" stroke="#0066ff" strokeWidth="1.5" />
        <rect x="7" y="80" width="119" height="12" rx="2" fill="none" stroke="#d97706" strokeWidth="1.5" />
        <text x="25" y="52" textAnchor="middle" fill="#0066ff" fontSize="7" fontFamily="JetBrains Mono, monospace">01</text>
        <text x="66" y="52" textAnchor="middle" fill="#0066ff" fontSize="7" fontFamily="JetBrains Mono, monospace">02</text>
        <text x="107" y="52" textAnchor="middle" fill="#0066ff" fontSize="7" fontFamily="JetBrains Mono, monospace">03</text>
        <text x="66" y="13" textAnchor="middle" fill="#d97706" fontSize="6" fontFamily="JetBrains Mono, monospace">TITLE</text>
      </svg>
    ),
  },
  {
    id: 'interior-scene',
    name: 'Interior Scene',
    desc: 'Architectural interior with furniture and lighting',
    ratio: '16:9',
    global: {
      high_level_description: 'An architectural photograph of a warm minimalist Scandinavian living room with floor-to-ceiling windows overlooking a pine forest.',
      aesthetics: 'architectural digest, Scandinavian modern, warm minimalism, serene',
      lighting: 'soft natural morning light streaming through sheer curtains, gentle shadows',
      medium: 'photograph',
      photo: '35mm tilt-shift, f/5.6, architectural photography, warm color temperature',
      globalPalette: ['#F5E6D3', '#D4B896', '#8B6F5E', '#4A3728', '#E8DDD0'],
      background: 'White oak paneled wall and large floor-to-ceiling glass window showing misty pine trees outside.',
    },
    elements: [
      {
        type: 'bg',
        desc: 'Floor-to-ceiling glass wall revealing misty pine forest and morning fog',
        bboxN: [44, 400, 800, 960],
      },
      {
        type: 'obj',
        desc: 'Low-profile beige bouclé sectional sofa with linen throw pillows',
        bboxN: [444, 40, 889, 580],
      },
      {
        type: 'obj',
        desc: 'Minimalist travertine marble coffee table with design art books and a ceramic vase',
        bboxN: [644, 240, 889, 520],
      },
      {
        type: 'obj',
        desc: 'Sculptural paper floor lamp casting warm incandescent glow in the corner',
        bboxN: [222, 40, 844, 200],
      },
    ],
    preview: (
      <svg viewBox="0 0 160 90">
        <rect width="160" height="90" fill="#0d1117" />
        <rect x="64" y="4" width="90" height="68" rx="2" fill="none" stroke="#059669" strokeWidth="1.5" strokeDasharray="3,2" />
        <rect x="6" y="40" width="86" height="40" rx="2" fill="none" stroke="#0066ff" strokeWidth="1.5" />
        <rect x="38" y="58" width="45" height="22" rx="2" fill="none" stroke="#0066ff" strokeWidth="1.5" />
        <rect x="6" y="20" width="26" height="56" rx="2" fill="none" stroke="#0066ff" strokeWidth="1.5" />
      </svg>
    ),
  },
];

function denormalizeElements(elements, CW, CH) {
  return elements.map((el, i) => {
    let bbox = null;
    if (el.bboxN) {
      const [yn, xn, yn2, xn2] = el.bboxN;
      bbox = {
        x: (xn / 1000) * CW,
        y: (yn / 1000) * CH,
        w: Math.max(8, ((xn2 - xn) / 1000) * CW),
        h: Math.max(8, ((yn2 - yn) / 1000) * CH),
      };
    }
    return {
      id: i + 1,
      type: el.type,
      desc: el.desc || '',
      text: el.text || '',
      bbox,
      palette: el.palette || [],
    };
  });
}

export default function TemplateGallery({ onClose, onOpenLibrary }) {
  const { state, dispatch } = useStore();

  // Handle ESC key
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const load = (tpl) => {
    const ratio = tpl.ratio || state.aspectRatio;
    const { w: CW, h: CH } = ASPECT_RATIOS[ratio];
    const elements = denormalizeElements(tpl.elements, CW, CH);

    if (
      state.elements.length > 0 &&
      !window.confirm(`Load "${tpl.name}"? This will replace the current canvas.`)
    ) {
      return;
    }

    dispatch({
      type: 'LOAD_STATE',
      state: {
        ...state,
        aspectRatio: ratio,
        elements,
        selectedId: null,
        nextId: elements.length + 1,
        mode: 'select',
        global: { ...state.global, ...tpl.global },
      },
    });
    onClose();
  };

  return (
    <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal template-gallery-modal">
        {/* Header */}
        <div className="modal-header template-gallery-header">
          <div>
            <div className="modal-title">Template Gallery</div>
            <div className="modal-subtitle">Start from a pre-built layout — all elements are editable after loading</div>
          </div>

          <div className="template-header-actions">
            {onOpenLibrary && (
              <button
                className="btn btn-ghost"
                onClick={() => {
                  onClose();
                  onOpenLibrary();
                }}
                title="Open your personal saved templates library"
              >
                📁 Open My Library →
              </button>
            )}
            <button
              className="btn btn-ghost btn-icon"
              onClick={onClose}
              title="Close (Esc)"
            >
              ✕
            </button>
          </div>
        </div>

        {/* Built-in Presets Grid */}
        <div className="modal-body">
          <div className="template-grid">
            {TEMPLATES.map((tpl) => (
              <div key={tpl.id} className="template-card" onClick={() => load(tpl)}>
                <div className="template-preview" style={{ background: '#080b14' }}>
                  {tpl.preview}
                </div>
                <div className="template-info">
                  <div className="template-name">{tpl.name}</div>
                  <div className="template-desc">{tpl.desc} · {tpl.ratio}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
