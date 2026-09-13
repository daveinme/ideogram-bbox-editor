import { useState, useEffect } from 'react';
import { useStore, ASPECT_RATIOS } from '../store';
import { saveCustomTemplate, normalizeBbox1000, TEMPLATE_CATEGORIES } from '../utils/templateStorage';
import TemplateThumbnail from './TemplateThumbnail';

export default function SaveTemplateModal({ isOpen, onClose, onSaveSuccess }) {
  const { state } = useStore();
  const { elements, aspectRatio, global } = state;
  const { w: CW, h: CH } = ASPECT_RATIOS[aspectRatio];

  const [name, setName] = useState('');
  const [category, setCategory] = useState('Poster');
  const [desc, setDesc] = useState(global?.high_level_description || '');
  const [saved, setSaved] = useState(false);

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

  // Prepare normalized elements for preview and storage
  const normalizedElements = elements.map((el) => ({
    type: el.type,
    desc: el.desc || '',
    text: el.text || '',
    bboxN: el.bbox ? normalizeBbox1000(el.bbox, CW, CH) : null,
    palette: el.palette || [],
  }));

  const handleSave = (e) => {
    e.preventDefault();
    const finalName = name.trim() || 'Untitled Layout';

    const newTemplate = {
      id: `custom-tpl-${Date.now()}`,
      name: finalName,
      desc: desc.trim() || `${elements.length} elements · ${category} layout`,
      category,
      ratio: aspectRatio,
      global: {
        high_level_description: global?.high_level_description || '',
        aesthetics: global?.aesthetics || '',
        lighting: global?.lighting || '',
        medium: global?.medium || '',
        styleMode: global?.styleMode || 'photo',
        photo: global?.photo || '',
        art_style: global?.art_style || '',
        globalPalette: global?.globalPalette || [],
        background: global?.background || '',
      },
      elements: normalizedElements,
    };

    const ok = saveCustomTemplate(newTemplate);
    if (ok) {
      setSaved(true);
      setTimeout(() => {
        if (onSaveSuccess) onSaveSuccess();
        onClose();
      }, 700);
    }
  };

  return (
    <div className="save-modal-backdrop" onClick={onClose}>
      <div
        className="save-modal-content"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-modal="true"
      >
        <div className="save-modal-header">
          <div className="save-modal-title-wrap">
            <span className="save-modal-title">Save as Custom Template</span>
            <span className="save-modal-badge">{aspectRatio} · {elements.length} elements</span>
          </div>
          <button className="save-modal-close" onClick={onClose} title="Close (Esc)">
            ✕
          </button>
        </div>

        <form onSubmit={handleSave} className="save-modal-body">
          <div className="save-modal-columns">
            {/* Left Column: Preview */}
            <div className="save-modal-preview-col">
              <div className="save-preview-title">Layout Preview</div>
              <div className="save-preview-box">
                <TemplateThumbnail
                  elements={normalizedElements}
                  ratio={aspectRatio}
                  globalPalette={global?.globalPalette}
                />
              </div>
              <div className="save-preview-stats">
                <span>Ratio: {aspectRatio}</span>
                <span>Elements: {elements.length}</span>
              </div>
            </div>

            {/* Right Column: Form Inputs */}
            <div className="save-modal-form-col">
              <div className="save-field-group">
                <label className="save-field-label">
                  Template Name <span className="save-required">*</span>
                </label>
                <input
                  type="text"
                  className="save-input"
                  placeholder="e.g. Cyberpunk Poster, YouTube Tech Thumb..."
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  autoFocus
                  required
                />
              </div>

              <div className="save-field-group">
                <label className="save-field-label">Category</label>
                <div className="save-cat-options">
                  {TEMPLATE_CATEGORIES.filter(c => c !== 'All').map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      className={`save-cat-btn ${category === cat ? 'active' : ''}`}
                      onClick={() => setCategory(cat)}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              <div className="save-field-group">
                <label className="save-field-label">Description (optional)</label>
                <textarea
                  className="save-textarea"
                  placeholder="Briefly describe this layout's composition or intended use..."
                  value={desc}
                  onChange={(e) => setDesc(e.target.value)}
                  rows={3}
                />
              </div>
            </div>
          </div>

          <div className="save-modal-footer">
            <button
              type="button"
              className="save-btn-cancel"
              onClick={onClose}
            >
              Cancel
            </button>
            <button
              type="submit"
              className={`save-btn-submit ${saved ? 'saved' : ''}`}
              disabled={!name.trim() || saved}
            >
              {saved ? '✓ Saved to Library!' : 'Save Template'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
