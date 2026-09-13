/**
 * Color utility functions for conversions, harmonies, and curated palettes.
 */

// --- Conversions ---

export function hexToRgb(hex) {
  let c = hex.replace(/^#/, '');
  if (c.length === 3) {
    c = c.split('').map(x => x + x).join('');
  }
  if (c.length !== 6) return { r: 0, g: 0, b: 0 };
  const num = parseInt(c, 16);
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex(r, g, b) {
  const clamp = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const toHex = (v) => clamp(v).toString(16).padStart(2, '0');
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`.toUpperCase();
}

/**
 * Extracts dominant 5-color palette from an HTMLImageElement using canvas sampling.
 */
export function extractPaletteFromImage(img) {
  try {
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const size = 64;
    canvas.width = size;
    canvas.height = size;
    ctx.drawImage(img, 0, 0, size, size);
    const data = ctx.getImageData(0, 0, size, size).data;

    const colorMap = new Map();
    for (let i = 0; i < data.length; i += 16) {
      const r = Math.round(data[i] / 32) * 32;
      const g = Math.round(data[i + 1] / 32) * 32;
      const b = Math.round(data[i + 2] / 32) * 32;
      const hex = rgbToHex(Math.min(255, r), Math.min(255, g), Math.min(255, b));
      colorMap.set(hex, (colorMap.get(hex) || 0) + 1);
    }
    const sorted = [...colorMap.entries()].sort((a, b) => b[1] - a[1]);
    const top5 = sorted.slice(0, 5).map(e => e[0]);
    const defaults = ['#0F172A', '#3B82F6', '#10B981', '#F59E0B', '#EF4444'];
    for (const d of defaults) {
      if (!top5.includes(d) && top5.length < 5) top5.push(d);
    }
    return top5;
  } catch (err) {
    console.warn('Palette extraction failed, using defaults:', err);
    return ['#0F172A', '#3B82F6', '#10B981', '#F59E0B', '#EF4444'];
  }
}

export function rgbToHsl(r, g, b) {
  r /= 255;
  g /= 255;
  b /= 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  let h = 0;
  let s = 0;
  const l = (max + min) / 2;

  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    switch (max) {
      case r: h = ((g - b) / d + (g < b ? 6 : 0)) / 6; break;
      case g: h = ((b - r) / d + 2) / 6; break;
      case b: h = ((r - g) / d + 4) / 6; break;
      default: break;
    }
  }

  return {
    h: Math.round(h * 360),
    s: Math.round(s * 100),
    l: Math.round(l * 100),
  };
}

export function hslToRgb(h, s, l) {
  h = ((h % 360) + 360) % 360;
  s = Math.max(0, Math.min(100, s)) / 100;
  l = Math.max(0, Math.min(100, l)) / 100;

  if (s === 0) {
    const val = Math.round(l * 255);
    return { r: val, g: val, b: val };
  }

  const hue2rgb = (p, q, t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };

  const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
  const p = 2 * l - q;
  const r = hue2rgb(p, q, (h / 360) + (1 / 3));
  const g = hue2rgb(p, q, h / 360);
  const b = hue2rgb(p, q, (h / 360) - (1 / 3));

  return {
    r: Math.round(r * 255),
    g: Math.round(g * 255),
    b: Math.round(b * 255),
  };
}

export function hexToHsl(hex) {
  const { r, g, b } = hexToRgb(hex);
  return rgbToHsl(r, g, b);
}

export function hslToHex(h, s, l) {
  const { r, g, b } = hslToRgb(h, s, l);
  return rgbToHex(r, g, b);
}

// --- Color Harmonies Generator ---

export function generateHarmonies(seedHex) {
  const baseHsl = hexToHsl(seedHex || '#F59E0B');
  const { h, s, l } = baseHsl;

  return {
    complementary: {
      name: 'Complementary',
      description: 'Opposite hues creating dramatic contrast and punch',
      colors: [
        seedHex.toUpperCase(),
        hslToHex(h, Math.max(20, s - 25), Math.min(85, l + 20)),
        hslToHex(h + 180, s, l),
        hslToHex(h + 180, Math.min(100, s + 15), Math.max(20, l - 15)),
        hslToHex(h + 180, Math.max(20, s - 30), Math.min(92, l + 28)),
      ],
    },
    analogous: {
      name: 'Analogous',
      description: 'Neighboring hues on the color wheel for seamless visual flow',
      colors: [
        hslToHex(h - 40, s, l),
        hslToHex(h - 20, s, Math.min(80, l + 8)),
        seedHex.toUpperCase(),
        hslToHex(h + 20, s, Math.min(80, l + 8)),
        hslToHex(h + 40, s, l),
      ],
    },
    triadic: {
      name: 'Triadic',
      description: 'Three evenly-spaced hues providing vibrant balanced variety',
      colors: [
        seedHex.toUpperCase(),
        hslToHex(h + 120, s, l),
        hslToHex(h + 240, s, l),
        hslToHex(h + 120, Math.max(20, s - 20), Math.min(85, l + 22)),
        hslToHex(h + 240, Math.min(100, s + 10), Math.max(25, l - 15)),
      ],
    },
    monochromatic: {
      name: 'Monochromatic',
      description: 'Subtle variations in lightness and saturation across a single hue',
      colors: [
        hslToHex(h, Math.min(100, s + 10), 20),
        hslToHex(h, s, 38),
        seedHex.toUpperCase(),
        hslToHex(h, Math.max(15, s - 10), 72),
        hslToHex(h, Math.max(10, s - 30), 90),
      ],
    },
    splitComplementary: {
      name: 'Split Complementary',
      description: 'High contrast with less visual tension than direct complementary',
      colors: [
        seedHex.toUpperCase(),
        hslToHex(h + 150, s, l),
        hslToHex(h + 210, s, l),
        hslToHex(h + 150, Math.max(20, s - 25), Math.min(85, l + 25)),
        hslToHex(h, Math.min(100, s + 15), Math.max(20, l - 18)),
      ],
    },
  };
}

// --- Curated Palettes Library ---

export const PALETTE_CATEGORIES = [
  'All',
  'Cinematic',
  'Cyberpunk',
  'Warm & Retro',
  'Soft & Pastel',
  'Dark & Luxury',
  'Nature & Earth',
];

export const CURATED_PALETTES = [
  {
    id: 'film-noir',
    name: 'Film Noir & Silver',
    category: 'Cinematic',
    description: 'High dynamic range black, deep charcoal, and silver gelatin tones.',
    colors: ['#0A0A0A', '#262626', '#525252', '#A3A3A3', '#F5F5F5'],
  },
  {
    id: 'warm-cinema',
    name: '35mm Warm Cinema',
    category: 'Cinematic',
    description: 'Nostalgic golden-amber shadows and warm incandescent highlights.',
    colors: ['#1F130B', '#4D2600', '#9E4712', '#E2843A', '#F7D69E'],
  },
  {
    id: 'golden-hour',
    name: 'Golden Hour Dusk',
    category: 'Cinematic',
    description: 'Rich sunset burnt-orange, radiant gold, and warm amber twilight.',
    colors: ['#2E1000', '#7C2D12', '#EA580C', '#FBBF24', '#FEF3C7'],
  },
  {
    id: 'cyberpunk-neon',
    name: 'Cyberpunk 2077',
    category: 'Cyberpunk',
    description: 'Midnight abyss with electric cyan, hyper-magenta, and deep cobalt.',
    colors: ['#0D0221', '#0F084B', '#26408B', '#00F0FF', '#FF007F'],
  },
  {
    id: 'retro-synthwave',
    name: '80s Synthwave Outrun',
    category: 'Cyberpunk',
    description: 'Deep violet grid, hot neon pink, and radiant neon turquoise.',
    colors: ['#18052B', '#3E065F', '#8E05C2', '#FF007F', '#00F0FF'],
  },
  {
    id: 'nordic-frost',
    name: 'Nordic Frostbite',
    category: 'Cyberpunk',
    description: 'Sub-zero navy, icy glacial cyan, and crisp polar aquamarine.',
    colors: ['#0B132B', '#1C2541', '#3A506B', '#5BC0BE', '#6FFFE9'],
  },
  {
    id: 'terracotta-earth',
    name: 'Terracotta & Clay',
    category: 'Warm & Retro',
    description: 'Baked earthenware, rust ochre, toasted sand, and warm desert stone.',
    colors: ['#3B2219', '#703B27', '#B85D38', '#D88A63', '#F2D3B8'],
  },
  {
    id: 'pop-art-retro',
    name: 'Bauhaus & Pop Art',
    category: 'Warm & Retro',
    description: 'Primary power contrast: jet black, pure white, cadmium red, and cobalt.',
    colors: ['#1A1A1A', '#FFFFFF', '#FF3300', '#FFD700', '#004FFF'],
  },
  {
    id: 'pastel-dream',
    name: 'Pastel Dreamscape',
    category: 'Soft & Pastel',
    description: 'Whimsical candy clouds, soft blush peach, and gentle mint breeze.',
    colors: ['#FFE5EC', '#FFC2D1', '#FFB3C6', '#B9FBC0', '#9BF6FF'],
  },
  {
    id: 'lavender-mist',
    name: 'Lavender Mist',
    category: 'Soft & Pastel',
    description: 'Serene lilac, dusty wisteria, morning fog, and delicate periwinkle.',
    colors: ['#2E294E', '#54478C', '#8377D1', '#C5BAFF', '#F4F0FF'],
  },
  {
    id: 'midnight-luxury',
    name: 'Midnight & Burnished Gold',
    category: 'Dark & Luxury',
    description: 'Obsidian black, deep titanium, regal brass, and champagne foil.',
    colors: ['#0D0D0D', '#1A1A1A', '#A37E2C', '#D4AF37', '#F3E5AB'],
  },
  {
    id: 'royal-emerald',
    name: 'Emerald & Velvet',
    category: 'Dark & Luxury',
    description: 'Imperial deep emerald, jade shadows, antique bronze, and ivory.',
    colors: ['#081C15', '#1B4332', '#2D6A4F', '#D8B168', '#F3E9D2'],
  },
  {
    id: 'botanical-moss',
    name: 'Botanical Forest & Moss',
    category: 'Nature & Earth',
    description: 'Lush evergreen canopy, damp moss, eucalyptus, and lichen mist.',
    colors: ['#061E14', '#134E3F', '#2D8A68', '#7BC4A4', '#D1E8E0'],
  },
  {
    id: 'ocean-trench',
    name: 'Abyssal Ocean & Coral',
    category: 'Nature & Earth',
    description: 'Midnight oceanic trench, bioluminescent teal, and vibrant living coral.',
    colors: ['#021024', '#052659', '#5483B3', '#7DA0CA', '#FF6B6B'],
  },
];
