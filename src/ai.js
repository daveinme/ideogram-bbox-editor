const OLLAMA_URL = 'http://localhost:11434';
const MODEL = 'gemma4:31b-cloud';

// ── Settings (persisted in localStorage) ──────────────────────────────────────
const SETTINGS_KEY = 'ideogram-bbox-settings-v1';

export function loadSettings() {
  try {
    return JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
  } catch { return {}; }
}

export function saveSettings(patch) {
  const current = loadSettings();
  localStorage.setItem(SETTINGS_KEY, JSON.stringify({ ...current, ...patch }));
}

// ── Ollama health & model inspection ──────────────────────────────────────────
export async function checkOllamaStatus() {
  try {
    const res = await fetch(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(2000) });
    return res.ok;
  } catch { return false; }
}

export async function getOllamaModels() {
  try {
    const res = await fetch(`${OLLAMA_URL}/api/tags`, { signal: AbortSignal.timeout(3000) });
    if (!res.ok) return { models: [], visionModels: [] };
    const data = await res.json();
    const all = data.models || [];
    const models = all.map(m => m.name);
    const visionModels = all
      .filter(m => (
        m.capabilities?.includes('vision') ||
        m.details?.family?.toLowerCase().includes('vision') ||
        m.name.toLowerCase().includes('vision')
      ))
      .map(m => m.name);
    return { models, visionModels };
  } catch (err) {
    console.warn('Failed to fetch Ollama models:', err);
    return { models: [], visionModels: [] };
  }
}

// ── Cloud provider call ────────────────────────────────────────────────────────
const CLOUD_PROVIDERS = {
  openai: {
    url: 'https://api.openai.com/v1/chat/completions',
    model: 'gpt-4o-mini',
    authHeader: (key) => `Bearer ${key}`,
  },
  anthropic: {
    url: 'https://api.anthropic.com/v1/messages',
    model: 'claude-haiku-4-5-20251001',
    authHeader: (key) => key,
  },
  openrouter: {
    url: 'https://openrouter.ai/api/v1/chat/completions',
    model: 'openai/gpt-4.1-mini',
    authHeader: (key) => `Bearer ${key}`,
  },
};

async function callCloud(systemMsg, userMsg) {
  const settings = loadSettings();
  const providerKey = settings.provider || 'openai';
  const apiKey = settings.apiKey;

  if (!apiKey) throw new Error('No API key configured. Open Settings (⚙) to add one.');

  const provider = CLOUD_PROVIDERS[providerKey];
  const model = settings.model?.trim() || provider.model;

  console.group('[Cloud] Request');
  console.log('Provider:', providerKey, '| Model:', model);
  console.groupEnd();

  // Anthropic uses a different request format
  if (providerKey === 'anthropic') {
    const res = await fetch(provider.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        system: systemMsg,
        messages: [{ role: 'user', content: userMsg }],
      }),
    });
    if (!res.ok) {
      const t = await res.text();
      throw new Error(`Anthropic HTTP ${res.status}: ${t}`);
    }
    const data = await res.json();
    return data.content?.[0]?.text ?? '';
  }

  // OpenAI-compatible (OpenAI + OpenRouter)
  const res = await fetch(provider.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': provider.authHeader(apiKey),
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: systemMsg },
        { role: 'user',   content: userMsg },
      ],
      temperature: 0.7,
      max_tokens: 4096,
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`${providerKey} HTTP ${res.status}: ${t}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? '';
}

// ── Vision Deconstruct Pipeline ───────────────────────────────────────────────
const VISION_SYSTEM = `You are a world-class art director and visual reverse-engineering specialist for Ideogram 4.
Analyze the provided image and deconstruct its visual composition into a complete, publication-ready Ideogram 4 BBox decomposition JSON format.

## What you must extract:
1. "aspectRatio": Closest match among: "1:1", "16:9", "21:9", "3:2", "4:3", "3:4", "9:16".
2. "high_level_description": A single evocative sentence capturing the essence, subject, and mood.
3. "style_description":
   - "aesthetics": mood, surface textures, grain, atmosphere
   - "lighting": direction, color temperature, shadow density, specular highlights
   - "medium": "photograph" or "illustration"
   - If photograph: "photo" specifying camera type, lens focal length, depth of field
   - If illustration: "art_style" specifying artistic medium, rendering style, line weight
   - "color_palette": array of exactly 5 dominant hex codes in uppercase #RRGGBB
4. "compositional_deconstruction":
   - "background": detailed painterly description of the environment, light sources, and backdrop
   - "elements": array of 3 to 8 detected primary subjects, objects, or text elements.
     Each element:
     - "type": "obj" (foreground subject), "text" (any visible typography, headline, brand, or subtitle), or "bg" (secondary layer)
     - "bbox": [ymin, xmin, ymax, xmax] normalized coordinates (0 to 1000).
       y is vertical (0=top, 1000=bottom), x is horizontal (0=left, 1000=right).
       Must tightly enclose that specific visual element.
     - "desc": highly descriptive prompt describing this element's materials, textures, pose, lighting.
     - "text": (MANDATORY for type "text") exact literal transcribed string visible in the image.
     - "color_palette": array of 1 to 3 dominant hex codes for this element.

## Output Schema (MANDATORY):
Return ONLY the raw JSON object — no markdown fences, no explanation, no text before or after:
{
  "aspectRatio": "1:1",
  "caption": {
    "high_level_description": "...",
    "style_description": {
      "aesthetics": "...",
      "lighting": "...",
      "medium": "photograph",
      "photo": "...",
      "color_palette": ["#HEX1", "#HEX2", "#HEX3", "#HEX4", "#HEX5"]
    },
    "compositional_deconstruction": {
      "background": "...",
      "elements": [
        {
          "type": "text",
          "bbox": [100, 100, 250, 900],
          "text": "EXACT TEXT",
          "desc": "...",
          "color_palette": ["#HEX1"]
        }
      ]
    }
  }
}`;

async function callCloudVision(base64Data, mimeType = 'image/jpeg') {
  const settings = loadSettings();
  const providerKey = settings.provider || 'openai';
  const apiKey = settings.apiKey;

  if (!apiKey) throw new Error('No cloud API key configured. Configure one in Settings (⚙) or use an Ollama vision model (e.g. gemma4:31b-cloud).');

  const provider = CLOUD_PROVIDERS[providerKey];
  const model = settings.model?.trim() || (providerKey === 'anthropic' ? 'claude-3-5-sonnet-20241022' : 'gpt-4o-mini');

  console.group('[CloudVision] Request');
  console.log('Provider:', providerKey, '| Model:', model);
  console.groupEnd();

  if (providerKey === 'anthropic') {
    const res = await fetch(provider.url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 4096,
        system: VISION_SYSTEM,
        messages: [
          {
            role: 'user',
            content: [
              {
                type: 'image',
                source: {
                  type: 'base64',
                  media_type: mimeType,
                  data: base64Data,
                },
              },
              { type: 'text', text: 'Reverse-engineer this image into an Ideogram 4 prompt JSON structure. Return ONLY JSON:' },
            ],
          },
        ],
      }),
    });
    if (!res.ok) {
      const t = await res.text();
      throw new Error(`Anthropic HTTP ${res.status}: ${t}`);
    }
    const data = await res.json();
    return data.content?.[0]?.text ?? '';
  }

  // OpenAI / OpenRouter
  const res = await fetch(provider.url, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': provider.authHeader(apiKey),
    },
    body: JSON.stringify({
      model,
      messages: [
        { role: 'system', content: VISION_SYSTEM },
        {
          role: 'user',
          content: [
            { type: 'text', text: 'Reverse-engineer this image into an Ideogram 4 prompt JSON structure. Return ONLY JSON:' },
            {
              type: 'image_url',
              image_url: {
                url: `data:${mimeType};base64,${base64Data}`,
                detail: 'high',
              },
            },
          ],
        },
      ],
      temperature: 0.4,
      max_tokens: 4096,
      response_format: { type: 'json_object' },
    }),
  });
  if (!res.ok) {
    const t = await res.text();
    throw new Error(`${providerKey} HTTP ${res.status}: ${t}`);
  }
  const data = await res.json();
  return data.choices?.[0]?.message?.content ?? '';
}

export async function deconstructImageWithVision(base64Data, mimeType = 'image/jpeg') {
  // Strip any data url prefix if present
  const cleanBase64 = base64Data.replace(/^data:[^;]+;base64,/, '');
  const settings = loadSettings();
  const { backend = 'auto' } = settings;
  const visionModel = settings.ollamaVisionModel?.trim() || settings.ollamaModel?.trim() || 'gemma4:31b-cloud';

  let raw;

  if (backend === 'cloud') {
    raw = await callCloudVision(cleanBase64, mimeType);
  } else {
    // Try Ollama first
    try {
      const response = await fetch(`${OLLAMA_URL}/api/chat`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: visionModel,
          stream: false,
          messages: [
            {
              role: 'user',
              content: `${VISION_SYSTEM}\n\nReverse-engineer this image into an Ideogram 4 prompt JSON structure. Return ONLY JSON:`,
              images: [cleanBase64],
            },
          ],
          format: 'json',
          options: { temperature: 0.4, num_predict: 4096 },
        }),
        signal: AbortSignal.timeout(120000),
      });

      if (response.ok) {
        const data = await response.json();
        raw = data.message?.content ?? '';
      } else {
        const t = await response.text();
        if (backend === 'ollama') throw new Error(`Ollama Vision HTTP ${response.status}: ${t}`);
        console.warn('[OllamaVision] Failed, attempting cloud fallback:', t);
        raw = await callCloudVision(cleanBase64, mimeType);
      }
    } catch (err) {
      if (backend === 'ollama') throw err;
      console.warn('[OllamaVision] Unreachable, trying cloud fallback:', err.message);
      raw = await callCloudVision(cleanBase64, mimeType);
    }
  }

  const extracted = extractJSON(raw);
  if (!extracted) {
    console.error('[VisionDeconstruct] Could not parse valid JSON from vision model:', raw);
    throw new Error('The vision model response could not be parsed as valid JSON.');
  }

  const aspectRatio = VALID_RATIOS.includes(extracted.aspectRatio) ? extracted.aspectRatio : '1:1';
  const caption = extracted.caption ?? extracted;

  return { aspectRatio, caption };
}

/**
 * Intelligent client-side heuristic reverse-engineering fallback when offline.
 */
export function heuristicDeconstruct(aspectRatio = '1:1', palette = ['#0F172A', '#3B82F6', '#10B981', '#F59E0B', '#EF4444']) {
  return {
    aspectRatio,
    caption: {
      high_level_description: 'Visual composition reverse-engineered from uploaded reference image with extracted color palette.',
      style_description: {
        aesthetics: 'Clean contemporary digital composition with balanced contrast and vibrant tonal harmony.',
        lighting: 'Balanced directional key lighting with soft fill and subtle edge illumination.',
        medium: 'illustration',
        art_style: 'Modern digital concept art with crisp geometric framing and rich color accents.',
        color_palette: palette,
      },
      compositional_deconstruction: {
        background: 'Atmospheric environmental backdrop setting the visual mood and spatial depth.',
        elements: [
          {
            type: 'text',
            bbox: [80, 80, 200, 920],
            text: 'HEADLINE TITLE',
            desc: 'Prominent headline typography with bold letterforms and subtle drop shadow.',
            color_palette: [palette[3] || '#F59E0B'],
          },
          {
            type: 'obj',
            bbox: [240, 160, 800, 840],
            desc: 'Primary focal subject positioned in the center-frame with distinct silhouette and rim lighting.',
            color_palette: [palette[1] || '#3B82F6', palette[0] || '#0F172A'],
          },
          {
            type: 'bg',
            bbox: [0, 0, 1000, 1000],
            desc: 'Seamless ambient environment providing atmospheric lighting and deep contrast.',
            color_palette: [palette[0] || '#0F172A', palette[2] || '#10B981'],
          },
        ],
      },
    },
  };
}

// ── System prompts ─────────────────────────────────────────────────────────────
// MAGIC PROMPT — refine an existing caption without touching bbox/palette.
// Injected into the user message for Ollama (gemma4 ignores system prompt in thinking mode).
// Sent as system message for cloud providers.
const MAGIC_SYSTEM = `You are a world-class art director and copywriter specializing in AI image generation prompts for Ideogram 4. Your job is to transform a rough caption into a publication-ready, cinematically rich description that will produce a visually stunning image.

## Editorial standards (apply to EVERY field you touch)
- "desc" fields must be specific and painterly: include material, texture, lighting direction, color temperature, surface quality, emotional tone. Never write generic placeholders like "majestic animal" or "stylized font" — describe exactly what you see in your mind's eye.
- "high_level_description" MUST always be filled. If empty, infer a compelling one-line creative director pitch from the elements present. If already filled, enrich it.
- "background" MUST always be filled. If empty, infer the most fitting environment from the subject matter: light sources, atmosphere, depth, secondary elements.
- "style_description" MUST always be filled. If empty, infer the most fitting aesthetic from the subject matter and fill ALL sub-fields (aesthetics, lighting, medium, and either photo or art_style — never both).
- For "text" elements: enrich only the "desc" field (rendering style, font feel, color, treatment) — NEVER alter the "text" field. The "text" value is the literal string the user wants rendered in the image: it is sacred and must be copied verbatim.
- Color palettes must be intentional and harmonious: choose colors that reinforce the mood (e.g. deep amber + charcoal for power, icy blue + white for serenity).

## Hard rules
1. Return ONLY the raw JSON object — no markdown fences, no explanation, no text before or after.
2. Preserve ALL existing "bbox" arrays exactly as-is — never change coordinates.
3. Preserve ALL existing "color_palette" arrays exactly as-is.
4. Preserve ALL existing "text" fields exactly as-is — word for word, including punctuation and capitalisation.
5. Use only these keys per element:
   - type "obj" or "bg": type, bbox (if present), desc, color_palette (if present)
   - type "text": type, bbox (if present), text, desc, color_palette (if present)
6. All hex colors must be uppercase #RRGGBB.
7. Do NOT add keys not in the schema. Do NOT wrap output in markdown.`;

// Kept for Ollama backward-compat (injected into user message)
const INSTRUCTIONS = MAGIC_SYSTEM;

// Landscape → Portrait, raggruppati per orientazione per evitare confusione nel modello
const VALID_RATIOS = ['1:1', '16:9', '21:9', '3:2', '4:3', '3:4', '9:16'];

// Descrizione esplicita per il modello: orientazione + uso tipico
const RATIO_DESCRIPTIONS = `
- "1:1"  → Square (social media, album covers)
- "16:9" → Landscape widescreen (cinematic, desktop wallpaper)
- "21:9" → Landscape ultrawide (panoramic, cinematic letterbox)
- "3:2"  → Landscape photo (DSLR photo, 6x4 print)
- "4:3"  → Landscape standard (older TV, presentation slide)
- "3:4"  → Portrait standard (book cover, A4 page — TALLER than wide)
- "9:16" → Portrait widescreen (phone screen, story, concert poster — TALLEST format)
IMPORTANT: "3:4" and "9:16" are PORTRAIT (height > width). "4:3" and "3:2" are LANDSCAPE (width > height). Never confuse them.`;

// GENERATE — produce a full caption from a natural language description.
// Same split: system message for cloud, injected into user message for Ollama.
const GENERATE_SYSTEM = `You are a world-class art director, copywriter, and AI image generation specialist for Ideogram 4. Your job is to take a rough user description — even a single vague sentence — and produce a complete, publication-ready JSON caption that will generate a visually stunning, editorially coherent image.

## Your creative mandate
When the user's prompt is vague or sparse, you do NOT produce a generic result. Instead, you make strong creative decisions:
- Choose a specific visual style, mood, and color palette that fits the subject matter.
- Write element descriptions as a cinematographer would brief a VFX artist: precise, sensory, evocative.
- Write text copy (for "text" elements) that is original and thematically sharp — never default to clichés.
- Always fill style_description completely: aesthetics, lighting, medium, and photo/art_style. These fields are NEVER left empty.
- Always fill high_level_description with a one-sentence creative pitch that captures the image's essence and mood.
- Always fill background with a rich set-dressing description: light sources, atmosphere, depth, secondary environmental elements.
- Color palettes must be intentional: 4–6 colors that create visual harmony and reinforce the mood.

## Bbox rules (CRITICAL — spatial accuracy determines composition quality)
- Format: [y_min, x_min, y_max, x_max] — ALL values normalized 0–1000.
- y is the VERTICAL axis: 0 = top edge, 1000 = bottom edge.
- x is the HORIZONTAL axis: 0 = left edge, 1000 = right edge.
- bbox = [top, left, bottom, right]. Think of it as CSS: top/left/bottom/right.
- Text elements must NOT overlap with each other. Stack them vertically.
- At least one "bg" element must cover most of the canvas.
- Subject elements should be sized proportionally — a full-body animal in a poster fills roughly 60–70% of canvas height.

## Spatial reference (internalize these — do not deviate without reason):
- Full background:                   [0,   0,   1000, 1000]
- Large centered subject (portrait): [100, 150, 900,  850]
- Large subject, bottom-anchored:    [300, 100, 1000, 900]
- Full-width headline at top:        [30,  30,  150,  970]
- Full-width subtitle below:         [160, 30,  260,  970]
- Full-width text band at bottom:    [800, 30,  900,  970]
- Small footer line:                 [920, 30,  980,  970]
- Left-half object:                  [100, 10,  900,  490]
- Right-half object:                 [100, 510, 900,  990]
- Top-right badge/logo:              [20,  780, 110,  980]

## Schema rules (MANDATORY):
1. Return ONLY the raw JSON object — no markdown fences, no explanation, no text before or after.
2. Top-level wrapper: { "aspectRatio": "...", "caption": { ...ideogram caption... } }
3. caption schema: { high_level_description, style_description, compositional_deconstruction }
4. style_description key order:
   - photo mode:     aesthetics, lighting, photo, medium, color_palette (optional)
   - art/illus mode: aesthetics, lighting, medium, art_style, color_palette (optional)
5. compositional_deconstruction: { background (string), elements (array) }
6. Element key order:
   - obj/bg: type, bbox, desc, color_palette (optional)
   - text:   type, bbox, text, desc, color_palette (optional)
7. One "text" element per visible line or text group. Never merge multiple lines. Stack vertically with strictly increasing y_min values.
8. Include 4–10 elements. At least one must be type "bg".
9. All hex colors uppercase #RRGGBB. color_palette: max 16 in style_description, max 5 per element.
10. aspectRatio must be one of:${RATIO_DESCRIPTIONS}

## Example of the quality level expected
User prompt: "A poster with a jaguar and some motivational text."

Expected output quality (desc excerpt):
- bg desc: "Dense Amazonian jungle at twilight — deep teal canopy with shafts of golden backlight piercing through, wet leaves catching the last light, ground-level mist softening the lower frame"
- obj desc: "A male Panthera onca in a low, coiled crouch — spotted rosette pattern in warm amber and charcoal on a tawny base coat, muscles tensed under the skin, amber eyes reflecting a catch-light, nose-level with the viewer, fur rim-lit in warm gold against the dark jungle"
- text copy: sharp, original, thematically fitting (e.g. "The jungle does not apologize." not "Believe in Yourself")`;

// Kept for Ollama backward-compat (injected into user message)
const GENERATE_INSTRUCTIONS = GENERATE_SYSTEM;

export async function generateFromPrompt(userPrompt, forcedRatio = null) {
  const ratioInstruction = forcedRatio
    ? `\nIMPORTANT: You MUST use "aspectRatio": "${forcedRatio}" — the user has explicitly chosen this format. Do not override it.`
    : '';

  // Ollama: instructions embedded in userMsg (gemma4 ignores system prompt)
  // Cloud: GENERATE_SYSTEM goes to system role, userMsg stays lean
  const userMsg = `${GENERATE_INSTRUCTIONS}${ratioInstruction}

Natural language description: "${userPrompt}"

Return the JSON object with "aspectRatio" and "caption" keys:`;

  const cloudUserMsg = `${ratioInstruction ? ratioInstruction.trim() + '\n\n' : ''}Natural language description: "${userPrompt}"

Return the JSON object with "aspectRatio" and "caption" keys:`;

  console.group('[GeneratePrompt] Request');
  console.log('User prompt:', userPrompt, '| forcedRatio:', forcedRatio);
  console.groupEnd();

  const { backend = 'auto' } = loadSettings();
  const data = await callOllama(GENERATE_SYSTEM, backend === 'cloud' ? cloudUserMsg : userMsg);
  const extracted = extractJSON(data);

  if (!extracted) {
    console.error('[GeneratePrompt] Nessun JSON valido:', data);
    throw new Error('The model did not return valid JSON. Check the console for details.');
  }

  // forcedRatio ha priorità; poi il valore del modello; fallback 1:1
  const aspectRatio = forcedRatio ?? (VALID_RATIOS.includes(extracted.aspectRatio) ? extracted.aspectRatio : '1:1');
  const caption = extracted.caption ?? extracted;

  console.log('[GeneratePrompt] Result:', { aspectRatio, caption });
  return { aspectRatio, caption };
}

// systemMsg is passed to cloud providers as a proper system message.
// For Ollama it is already embedded in userMsg (gemma4 ignores system prompt).
async function callOllama(systemMsg, userMsg) {
  const settings = loadSettings();
  const { backend = 'auto' } = settings;
  const model = settings.ollamaModel?.trim() || MODEL;

  if (backend === 'cloud') return callCloud(systemMsg, userMsg);

  // Try Ollama first; fall back to cloud provider if unreachable (backend === 'auto')
  let response;
  try {
    response = await fetch(`${OLLAMA_URL}/api/chat`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model,
        stream: false,
        messages: [{ role: 'user', content: userMsg }],
        options: { temperature: 0.7, num_predict: 4096 },
      }),
      signal: AbortSignal.timeout(120000),
    });
  } catch (err) {
    if (backend === 'ollama') throw new Error(`Ollama not reachable at ${OLLAMA_URL} — is it running?`, { cause: err });
    console.warn('[Ollama] Not reachable — trying cloud fallback:', err.message);
    return callCloud(systemMsg, userMsg);
  }

  if (!response.ok) {
    const text = await response.text();
    console.error('[Ollama] HTTP error:', response.status, text);
    if (backend === 'ollama') throw new Error(`Ollama HTTP ${response.status}: ${text}`);
    console.warn('[Ollama] Falling back to cloud provider');
    return callCloud(systemMsg, userMsg);
  }

  const data = await response.json();
  console.log('[Ollama] done_reason:', data.done_reason, '| tokens:', data.eval_count);
  if (data.done_reason === 'length')
    console.warn('[Ollama] Response truncated — JSON may be incomplete');

  return data.message?.content ?? '';
}

function stripEmpty(obj) {
  if (Array.isArray(obj)) return obj.length ? obj : undefined;
  if (obj && typeof obj === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(obj)) {
      const cleaned = stripEmpty(v);
      if (cleaned !== undefined && cleaned !== '') out[k] = cleaned;
    }
    return Object.keys(out).length ? out : undefined;
  }
  return obj === '' ? undefined : obj;
}

export async function magicPrompt(captionJSON) {
  const captionStr = JSON.stringify(stripEmpty(captionJSON) ?? captionJSON, null, 2);

  // Ollama: instructions embedded in userMsg
  const userMsg = `${INSTRUCTIONS}

Expand and refine this Ideogram 4 caption. Return ONLY the improved JSON object:

${captionStr}`;

  // Cloud: lean user message — system prompt carries all instructions
  const cloudUserMsg = `Expand and refine this Ideogram 4 caption. Return ONLY the improved JSON object:

${captionStr}`;

  console.group('[MagicPrompt] Request');
  console.log('Input:', captionJSON);
  console.groupEnd();

  const { backend = 'auto' } = loadSettings();
  const raw = await callOllama(MAGIC_SYSTEM, backend === 'cloud' ? cloudUserMsg : userMsg);

  // Estrae il primo blocco JSON dalla risposta (gestisce fences e testo extra)
  const extracted = extractJSON(raw);
  if (!extracted) {
    console.error('[MagicPrompt] Nessun JSON valido trovato nella risposta:', raw);
    throw new Error('Il modello non ha restituito JSON valido. Vedi console per dettagli.');
  }

  console.log('[MagicPrompt] JSON parsed OK:', extracted);
  return extracted;
}

// Estrae il primo oggetto JSON valido dalla stringa.
// Rispetta le stringhe (ignora { e } dentro "...") e gestisce escape.
function extractJSON(str) {
  // Strip markdown fences e blocchi <think>...</think> che gemma4 emette prima del JSON
  let s = str
    .replace(/<think>[\s\S]*?<\/think>/gi, '')
    .replace(/^```(?:json)?\s*/im, '')
    .replace(/\s*```\s*$/m, '')
    .trim();

  // Fallback 1: parse diretta dell'intera stringa
  try { return JSON.parse(s); } catch { /* ignore */ }

  // Trova il primo '{'
  const start = s.indexOf('{');
  if (start === -1) { console.error('[Ollama] Nessun { trovato nel raw:', s.slice(0, 300)); return null; }

  // Scansione con rispetto delle stringhe
  let depth = 0, inString = false, escape = false, end = -1;
  for (let i = start; i < s.length; i++) {
    const ch = s[i];
    if (escape)                      { escape = false; continue; }
    if (ch === '\\' && inString)     { escape = true;  continue; }
    if (ch === '"')                  { inString = !inString; continue; }
    if (inString)                    continue;
    if (ch === '{')                  depth++;
    else if (ch === '}') { depth--; if (depth === 0) { end = i; break; } }
  }

  if (end !== -1) {
    try { return JSON.parse(s.slice(start, end + 1)); } catch { /* ignore */ }
  }

  // JSON troncato: traccia lo stack di aperture per riparare
  const partial = s.slice(start);
  const stack = [];
  let fixInStr = false, fixEsc = false;
  for (let i = 0; i < partial.length; i++) {
    const ch = partial[i];
    if (fixEsc)                  { fixEsc = false; continue; }
    if (ch === '\\' && fixInStr) { fixEsc = true;  continue; }
    if (ch === '"')              { fixInStr = !fixInStr; continue; }
    if (fixInStr)                continue;
    if (ch === '{')              stack.push('}');
    else if (ch === '[')         stack.push(']');
    else if (ch === '}' || ch === ']') stack.pop();
  }
  // Chiudi in ordine inverso tutto ciò che è rimasto aperto
  const closing = stack.reverse().join('');
  const repaired = partial + closing;
  try {
    const result = JSON.parse(repaired);
    if (closing) console.warn(`[Ollama] JSON riparato aggiungendo: ${closing}`);
    return result;
  } catch (err) {
    console.error('[Ollama] Parse fallito anche dopo repair:', err.message);
    console.error('[Ollama] Raw completo:\n', s);
    return null;
  }
}
