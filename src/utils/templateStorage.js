/**
 * Template storage utility for saving, retrieving, and managing custom user templates in localStorage.
 */

const STORAGE_KEY = 'ideogram_custom_templates_v1';

export const TEMPLATE_CATEGORIES = [
  'All',
  'Poster',
  'Thumbnail',
  'Product',
  'Social',
  'Banner',
  'Other',
];

/**
 * Normalizes element bounding box to [ymin, xmin, ymax, xmax] in 0–1000 scale.
 */
export function normalizeBbox1000(bbox, CW, CH) {
  if (!bbox) return null;
  const xmin = Math.round(Math.max(0, Math.min(1000, (bbox.x / CW) * 1000)));
  const ymin = Math.round(Math.max(0, Math.min(1000, (bbox.y / CH) * 1000)));
  const xmax = Math.round(Math.max(0, Math.min(1000, ((bbox.x + bbox.w) / CW) * 1000)));
  const ymax = Math.round(Math.max(0, Math.min(1000, ((bbox.y + bbox.h) / CH) * 1000)));
  return [ymin, xmin, ymax, xmax];
}

/**
 * Loads all custom templates from localStorage.
 */
export function getCustomTemplates() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (e) {
    console.error('Failed to load custom templates from localStorage:', e);
    return [];
  }
}

/**
 * Saves a new custom template or updates an existing one.
 */
export function saveCustomTemplate(template) {
  try {
    const current = getCustomTemplates();
    const existingIndex = current.findIndex(t => t.id === template.id);
    let updated;
    if (existingIndex >= 0) {
      updated = [...current];
      updated[existingIndex] = { ...template, updatedAt: new Date().toISOString() };
    } else {
      updated = [
        {
          ...template,
          id: template.id || `user-tpl-${Date.now()}`,
          createdAt: new Date().toISOString(),
        },
        ...current,
      ];
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    return true;
  } catch (e) {
    console.error('Failed to save custom template:', e);
    return false;
  }
}

/**
 * Deletes a custom template by ID.
 */
export function deleteCustomTemplate(id) {
  try {
    const current = getCustomTemplates();
    const filtered = current.filter(t => t.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
    return true;
  } catch (e) {
    console.error('Failed to delete custom template:', e);
    return false;
  }
}

/**
 * Exports all custom templates as a downloadable JSON file.
 */
export function exportTemplatesJSON() {
  const templates = getCustomTemplates();
  const dataStr = 'data:text/json;charset=utf-8,' + encodeURIComponent(JSON.stringify(templates, null, 2));
  const downloadAnchor = document.createElement('a');
  downloadAnchor.setAttribute('href', dataStr);
  downloadAnchor.setAttribute('download', `ideogram-custom-templates-${new Date().toISOString().slice(0, 10)}.json`);
  document.body.appendChild(downloadAnchor);
  downloadAnchor.click();
  downloadAnchor.remove();
}

/**
 * Imports templates from a parsed JSON array and merges them.
 */
export function importTemplatesJSON(importedArray) {
  if (!Array.isArray(importedArray)) return 0;
  const current = getCustomTemplates();
  const currentIds = new Set(current.map(t => t.id));
  let addedCount = 0;

  const validImported = importedArray.filter(item => {
    return item && typeof item === 'object' && item.name && Array.isArray(item.elements);
  });

  const merged = [...current];
  for (const item of validImported) {
    if (!currentIds.has(item.id)) {
      merged.push({
        ...item,
        id: item.id || `imported-tpl-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      });
      addedCount++;
    }
  }

  localStorage.setItem(STORAGE_KEY, JSON.stringify(merged));
  return addedCount;
}
