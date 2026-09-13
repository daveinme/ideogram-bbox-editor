/**
 * High-quality sample inspiration designs with vector SVG visual representations
 * and complete Ideogram 4 BBox reverse-engineered decompositions.
 */

// 1. Cyberpunk 2099 Vertical Poster (9:16)
const CYBERPUNK_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 540 960" width="540" height="960">
  <defs>
    <linearGradient id="bgGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#070714"/>
      <stop offset="60%" stop-color="#120c24"/>
      <stop offset="100%" stop-color="#2a0845"/>
    </linearGradient>
    <linearGradient id="neonCyan" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#00f0ff"/>
      <stop offset="100%" stop-color="#7000ff"/>
    </linearGradient>
    <linearGradient id="neonPink" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#ff007f"/>
      <stop offset="100%" stop-color="#ff5500"/>
    </linearGradient>
    <filter id="glow" x="-20%" y="-20%" width="140%" height="140%">
      <feGaussianBlur stdDeviation="6" result="blur"/>
      <feComposite in="SourceGraphic" in2="blur" operator="over"/>
    </filter>
  </defs>

  <!-- Background Cyber City -->
  <rect width="540" height="960" fill="url(#bgGrad)"/>
  
  <!-- Perspective rain lines & grid -->
  <g opacity="0.15" stroke="#00f0ff" stroke-width="1">
    <line x1="0" y1="650" x2="540" y2="650"/>
    <line x1="0" y1="720" x2="540" y2="720"/>
    <line x1="0" y1="800" x2="540" y2="800"/>
    <line x1="0" y1="900" x2="540" y2="900"/>
    <line x1="270" y1="550" x2="0" y2="960"/>
    <line x1="270" y1="550" x2="540" y2="960"/>
    <line x1="270" y1="550" x2="180" y2="960"/>
    <line x1="270" y1="550" x2="360" y2="960"/>
  </g>

  <!-- Skyscrapers silhouette -->
  <rect x="40" y="240" width="80" height="420" fill="#0d091f" opacity="0.8"/>
  <rect x="420" y="280" width="80" height="380" fill="#0d091f" opacity="0.8"/>
  <rect x="130" y="320" width="60" height="300" fill="#140f2b" opacity="0.7"/>
  <rect x="350" y="300" width="60" height="320" fill="#140f2b" opacity="0.7"/>

  <!-- Vertical Neon Hologram Signs -->
  <text x="65" y="340" fill="#ff007f" font-family="sans-serif" font-weight="900" font-size="22" filter="url(#glow)">電</text>
  <text x="65" y="375" fill="#ff007f" font-family="sans-serif" font-weight="900" font-size="22" filter="url(#glow)">脳</text>
  <text x="65" y="410" fill="#ff007f" font-family="sans-serif" font-weight="900" font-size="22" filter="url(#glow)">都</text>
  <text x="65" y="445" fill="#ff007f" font-family="sans-serif" font-weight="900" font-size="22" filter="url(#glow)">市</text>

  <!-- Central Cyber Operative Silhouette with Neon Rim Lighting -->
  <path d="M 270 380 Q 230 400 220 480 Q 210 560 190 620 L 170 780 L 370 780 L 350 620 Q 330 560 320 480 Q 310 400 270 380 Z" fill="#18112e" stroke="#ff007f" stroke-width="2"/>
  <circle cx="270" cy="350" r="45" fill="#1c1438" stroke="#00f0ff" stroke-width="2"/>
  <!-- Glowing cyber goggles -->
  <rect x="245" y="340" width="50" height="12" rx="4" fill="#00f0ff" filter="url(#glow)"/>

  <!-- Main Headline Title -->
  <text x="270" y="140" text-anchor="middle" fill="#00f0ff" font-family="Impact, sans-serif" font-size="52" letter-spacing="4" filter="url(#glow)">NEO TOKYO</text>
  
  <!-- Subtitle -->
  <text x="270" y="195" text-anchor="middle" fill="#ff007f" font-family="'Inter', sans-serif" font-weight="700" font-size="18" letter-spacing="8" filter="url(#glow)">SYNAPSE 2099</text>

  <!-- Billing line at bottom -->
  <rect x="60" y="850" width="420" height="35" rx="4" fill="#110e21" stroke="#332d4d"/>
  <text x="270" y="873" text-anchor="middle" fill="#9ca3af" font-family="'Inter', monospace" font-size="13" letter-spacing="3">IN THEATERS DECEMBER 2099</text>
</svg>
`)}`;

// 2. Luxury Fragrance Square Product (1:1)
const LUXURY_PERFUME_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <defs>
    <radialGradient id="luxBg" cx="50%" cy="40%" r="60%">
      <stop offset="0%" stop-color="#222429"/>
      <stop offset="60%" stop-color="#0e1013"/>
      <stop offset="100%" stop-color="#050608"/>
    </radialGradient>
    <linearGradient id="goldGrad" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#fceda2"/>
      <stop offset="50%" stop-color="#d4af37"/>
      <stop offset="100%" stop-color="#aa7c11"/>
    </linearGradient>
    <linearGradient id="bottleGrad" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0%" stop-color="#1c1f26"/>
      <stop offset="25%" stop-color="#3b4252"/>
      <stop offset="70%" stop-color="#1a1d24"/>
      <stop offset="100%" stop-color="#0a0c10"/>
    </linearGradient>
  </defs>

  <!-- Studio Background -->
  <rect width="600" height="600" fill="url(#luxBg)"/>
  
  <!-- Subtle Softbox Spotlight -->
  <ellipse cx="300" cy="320" rx="220" ry="180" fill="#3b4252" opacity="0.18"/>

  <!-- Marble Podium Base -->
  <polygon points="120,470 480,470 520,530 80,530" fill="#14171d" stroke="#2c3240" stroke-width="1.5"/>
  <line x1="120" y1="470" x2="480" y2="470" stroke="url(#goldGrad)" stroke-width="2"/>

  <!-- Perfume Flacon Body -->
  <rect x="230" y="240" width="140" height="190" rx="8" fill="url(#bottleGrad)" stroke="#4c566a" stroke-width="1.5"/>
  <!-- Gold Cap -->
  <rect x="265" y="180" width="70" height="55" rx="3" fill="url(#goldGrad)" stroke="#fff" stroke-width="0.5"/>
  <rect x="280" y="235" width="40" height="5" fill="#d4af37"/>

  <!-- Bottle Label Emboss -->
  <rect x="250" y="300" width="100" height="65" rx="2" fill="#0c0e12" stroke="url(#goldGrad)" stroke-width="1"/>
  <text x="300" y="330" text-anchor="middle" fill="url(#goldGrad)" font-family="'Playfair Display', serif" font-weight="700" font-size="13" letter-spacing="2">ÉCLAT</text>
  <text x="300" y="348" text-anchor="middle" fill="#d4af37" font-family="'Inter', sans-serif" font-size="8" letter-spacing="3">PARIS</text>

  <!-- Top Headline Title -->
  <text x="300" y="90" text-anchor="middle" fill="url(#goldGrad)" font-family="'Playfair Display', Georgia, serif" font-size="34" letter-spacing="4" font-weight="600">ÉCLAT NOIR</text>
  <text x="300" y="125" text-anchor="middle" fill="#9ca3af" font-family="'Inter', sans-serif" font-size="12" letter-spacing="6">EAU DE PARFUM</text>
</svg>
`)}`;

// 3. Solaris Sci-Fi Odyssey Cinematic Still (16:9)
const SCI_FI_ODYSSEY_SVG = `data:image/svg+xml;utf8,${encodeURIComponent(`
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 720 405" width="720" height="405">
  <defs>
    <linearGradient id="skyGrad" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0%" stop-color="#060913"/>
      <stop offset="60%" stop-color="#161b2e"/>
      <stop offset="100%" stop-color="#2d1d28"/>
    </linearGradient>
    <radialGradient id="gasGiant" cx="40%" cy="40%" r="50%">
      <stop offset="0%" stop-color="#ffb76b"/>
      <stop offset="50%" stop-color="#e05a47"/>
      <stop offset="85%" stop-color="#692233"/>
      <stop offset="100%" stop-color="#1c0b14"/>
    </radialGradient>
  </defs>

  <!-- Space / Deep Sky -->
  <rect width="720" height="405" fill="url(#skyGrad)"/>

  <!-- Distant Stars -->
  <circle cx="100" cy="60" r="1.5" fill="#fff" opacity="0.8"/>
  <circle cx="220" cy="40" r="1.2" fill="#fff" opacity="0.6"/>
  <circle cx="340" cy="85" r="1" fill="#ffb76b" opacity="0.7"/>
  <circle cx="640" cy="50" r="1.5" fill="#fff" opacity="0.9"/>
  <circle cx="580" cy="110" r="1.2" fill="#fff" opacity="0.5"/>

  <!-- Colossal Ringed Gas Giant Planet -->
  <circle cx="540" cy="170" r="110" fill="url(#gasGiant)"/>
  <!-- Planet Rings -->
  <ellipse cx="540" cy="170" rx="190" ry="24" fill="none" stroke="#f3b664" stroke-width="4" opacity="0.65" transform="rotate(-15 540 170)"/>
  <ellipse cx="540" cy="170" rx="210" ry="28" fill="none" stroke="#e05a47" stroke-width="2" opacity="0.4" transform="rotate(-15 540 170)"/>

  <!-- Craggy Lunar Horizon Surface -->
  <path d="M 0 320 Q 180 290 320 315 T 720 295 L 720 405 L 0 405 Z" fill="#141724"/>
  <path d="M 0 345 Q 240 330 460 350 T 720 335 L 720 405 L 0 405 Z" fill="#0d0f17"/>

  <!-- Solitary Astronaut on Ridge -->
  <circle cx="210" cy="275" r="9" fill="#e2e8f0"/>
  <path d="M 203 285 L 217 285 L 219 318 L 201 318 Z" fill="#cbd5e1"/>
  <!-- Gold visor glint -->
  <ellipse cx="213" cy="275" rx="3.5" ry="3" fill="#f59e0b"/>

  <!-- Cinematic Movie Title Headline -->
  <text x="90" y="85" fill="#ffffff" font-family="'Cinzel', 'Times New Roman', serif" font-size="36" letter-spacing="8" font-weight="700">SOLARIS</text>
  <text x="92" y="118" fill="#f3b664" font-family="'Inter', sans-serif" font-size="11" letter-spacing="6" font-weight="600">MANKIND'S FINAL DAWN</text>
</svg>
`)}`;

export const SAMPLE_INSPIRATIONS = [
  {
    id: 'cyberpunk',
    name: 'Cyberpunk 2099 Poster',
    category: 'Poster',
    aspectRatio: '9:16',
    image: CYBERPUNK_SVG,
    analysis: {
      aspectRatio: '9:16',
      caption: {
        high_level_description: 'Cinematic vertical cyberpunk movie poster featuring a female cybernetic runner in reflective neon rain jacket beneath towering holographic billboards in Neo-Tokyo.',
        style_description: {
          aesthetics: 'Dark synthwave aesthetic with glossy wet reflections, atmospheric city mist, and vivid neon chromatic accents.',
          lighting: 'Harsh magenta and cyan neon rim lighting contrasting against deep obsidian shadows, cinematic lens bloom.',
          medium: 'illustration',
          art_style: 'Hyper-detailed futuristic digital concept art with anime-influenced realism and grain.',
          color_palette: ['#070714', '#FF007F', '#00F0FF', '#7000FF', '#F59E0B'],
        },
        compositional_deconstruction: {
          background: 'Dystopian Neo-Tokyo alleyway at midnight in torrential rain, towering skyscrapers covered in glowing holographic Japanese kanji advertisements, steam rising from wet asphalt reflecting neon glow.',
          elements: [
            {
              type: 'text',
              bbox: [80, 80, 190, 920],
              text: 'NEO TOKYO',
              desc: 'Heavy bold display typography in electric cyan with chrome bevel and faint glitch chromatic aberration.',
              color_palette: ['#00F0FF', '#7000FF'],
            },
            {
              type: 'text',
              bbox: [195, 140, 255, 860],
              text: 'SYNAPSE 2099',
              desc: 'Clean geometric sans-serif subtitle in neon magenta with wide tracking and glowing drop shadow.',
              color_palette: ['#FF007F'],
            },
            {
              type: 'obj',
              bbox: [320, 180, 820, 820],
              desc: 'Female cyberpunk operative in reflective armored cyber jacket, illuminated by pink and cyan neon rims with cybernetic visor glow.',
              color_palette: ['#FF007F', '#00F0FF', '#18112E'],
            },
            {
              type: 'bg',
              bbox: [220, 40, 680, 960],
              desc: 'Looming skyscraper silhouette facades with vertical neon signage and misty alleyway fog.',
              color_palette: ['#0D091F', '#2A0845'],
            },
            {
              type: 'text',
              bbox: [850, 100, 910, 900],
              text: 'IN THEATERS DECEMBER 2099',
              desc: 'Billing block credit line in muted slate gray monospace font inside a subtle dark container pill.',
              color_palette: ['#9CA3AF', '#110E21'],
            },
          ],
        },
      },
    },
  },
  {
    id: 'perfume',
    name: 'Éclat Noir Luxury Fragrance',
    category: 'Product',
    aspectRatio: '1:1',
    image: LUXURY_PERFUME_SVG,
    analysis: {
      aspectRatio: '1:1',
      caption: {
        high_level_description: 'High-end commercial studio product photography of an obsidian luxury fragrance bottle resting on a black marble pedestal with subtle gold reflections.',
        style_description: {
          aesthetics: 'Minimalist editorial luxury with immaculate surface reflections, restrained elegance, and tactile textures.',
          lighting: 'Dramatic chiaroscuro studio lighting, warm specular rim highlights delineating the dark flacon edges.',
          medium: 'photograph',
          photo: 'Commercial studio macro photography, Hasselblad H6D-100c, 120mm macro lens, f/8, diffused overhead softbox with black flags.',
          color_palette: ['#0E1013', '#D4AF37', '#FCEDA2', '#3B4252', '#FFFFFF'],
        },
        compositional_deconstruction: {
          background: 'Dark matte graphite studio environment with diffused circular warm spotlight gradient behind the product.',
          elements: [
            {
              type: 'text',
              bbox: [70, 100, 160, 900],
              text: 'ÉCLAT NOIR',
              desc: 'Refined high-contrast serif typography in polished warm gold leaf foil with subtle letterspacing.',
              color_palette: ['#D4AF37', '#FCEDA2'],
            },
            {
              type: 'text',
              bbox: [170, 250, 230, 750],
              text: 'EAU DE PARFUM',
              desc: 'Delicate tracked uppercase sans-serif text in champagne silver-gold.',
              color_palette: ['#9CA3AF'],
            },
            {
              type: 'obj',
              bbox: [280, 280, 760, 720],
              desc: 'Faceted obsidian black glass perfume bottle with heavy brushed brass magnetic cap and embossed gold brand seal.',
              color_palette: ['#1C1F26', '#D4AF37', '#3B4252'],
            },
            {
              type: 'obj',
              bbox: [750, 120, 920, 880],
              desc: 'Nero marquina black marble pedestal with razor gold trim edge and faint reflections.',
              color_palette: ['#14171D', '#D4AF37'],
            },
          ],
        },
      },
    },
  },
  {
    id: 'solaris',
    name: 'Solaris Sci-Fi Odyssey',
    category: 'Cinematic',
    aspectRatio: '16:9',
    image: SCI_FI_ODYSSEY_SVG,
    analysis: {
      aspectRatio: '16:9',
      caption: {
        high_level_description: 'Cinematic sci-fi widescreen scene of an astronaut standing on the precipice of a desolate red moon, gazing at a colossal ringed gas giant.',
        style_description: {
          aesthetics: '70mm anamorphic cinematic film still, cosmic awe, tactile spacesuit details, and celestial scale.',
          lighting: 'Golden hour starlight rim light grazing rocky terrain against deep indigo space, atmospheric haze.',
          medium: 'photograph',
          photo: '35mm anamorphic widescreen still, Panavision C-series lens, shallow depth of field, subtle warm grain.',
          color_palette: ['#060913', '#E05A47', '#F3B664', '#161B2E', '#FFFFFF'],
        },
        compositional_deconstruction: {
          background: 'Deep indigo space filled with subtle distant starfields and celestial haze.',
          elements: [
            {
              type: 'text',
              bbox: [90, 60, 220, 520],
              text: 'SOLARIS',
              desc: 'Iconic cinematic spaced serif title in pristine white with subtle orbital glow.',
              color_palette: ['#FFFFFF'],
            },
            {
              type: 'text',
              bbox: [230, 65, 290, 500],
              text: "MANKIND'S FINAL DAWN",
              desc: 'Minimalist modern tracking sans-serif subtitle in warm golden glow.',
              color_palette: ['#F3B664'],
            },
            {
              type: 'obj',
              bbox: [140, 580, 860, 980],
              desc: 'Colossal banded gas giant planet with glowing rings cutting across the sky.',
              color_palette: ['#E05A47', '#F3B664', '#692233'],
            },
            {
              type: 'obj',
              bbox: [620, 260, 820, 340],
              desc: 'Solitary explorer in high-tech white environmental EVA suit with reflective gold visor reflecting the gas giant.',
              color_palette: ['#E2E8F0', '#F59E0B'],
            },
            {
              type: 'bg',
              bbox: [680, 0, 1000, 1000],
              desc: 'Desolate craggy planetary regolith surface with deep impact ridges in shadow.',
              color_palette: ['#141724', '#0D0F17'],
            },
          ],
        },
      },
    },
  },
];
