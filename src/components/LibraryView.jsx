import { useState, useRef } from 'react';
import { useStore, ASPECT_RATIOS } from '../store';
import {
  getCustomTemplates,
  deleteCustomTemplate,
  exportTemplatesJSON,
  importTemplatesJSON,
  TEMPLATE_CATEGORIES,
} from '../utils/templateStorage';
import TemplateThumbnail from './TemplateThumbnail';
import SaveTemplateModal from './SaveTemplateModal';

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

export default function LibraryView({ onLoadTemplate }) {
  const { state, dispatch } = useStore();
  const [customTemplates, setCustomTemplates] = useState(() => getCustomTemplates());
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [isSaveModalOpen, setIsSaveModalOpen] = useState(false);
  const [toastMessage, setToastMessage] = useState(null);
  const fileInputRef = useRef(null);

  const showToast = (msg) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2200);
  };

  const reload = () => {
    setCustomTemplates(getCustomTemplates());
  };

  const loadTemplate = (tpl) => {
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

    if (onLoadTemplate) onLoadTemplate();
  };

  const handleDelete = (id, name, e) => {
    e.stopPropagation();
    if (window.confirm(`Delete "${name}" from your library?`)) {
      deleteCustomTemplate(id);
      reload();
      showToast(`Deleted "${name}"`);
    }
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const parsed = JSON.parse(ev.target.result);
        const count = importTemplatesJSON(parsed);
        reload();
        showToast(`Imported ${count} template${count === 1 ? '' : 's'}`);
      } catch {
        alert('Invalid template backup JSON file');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  const filtered = customTemplates.filter((tpl) => {
    const matchesCategory =
      selectedCategory === 'All' || tpl.category === selectedCategory;
    const matchesSearch =
      !searchQuery.trim() ||
      tpl.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (tpl.desc && tpl.desc.toLowerCase().includes(searchQuery.toLowerCase()));
    return matchesCategory && matchesSearch;
  });

  return (
    <div className="library-page-view">
      <div className="library-page-inner">
        {/* Page Top Banner */}
        <div className="library-page-header">
          <div className="library-page-title-wrap">
            <h1 className="library-page-title">My Template Library</h1>
            <p className="library-page-subtitle">
              Your saved custom compositions, layouts, and style descriptions stored locally on your machine.
            </p>
          </div>

          <div className="library-page-header-actions">
            <button
              type="button"
              className="btn btn-primary library-save-btn"
              onClick={() => setIsSaveModalOpen(true)}
              disabled={state.elements.length === 0}
              title={
                state.elements.length === 0
                  ? 'Canvas is empty. Draw or load elements to save a template.'
                  : 'Save the current canvas composition as a template'
              }
            >
              + Save Current Canvas
            </button>

            <button
              type="button"
              className="btn btn-ghost library-action-btn"
              onClick={exportTemplatesJSON}
              disabled={customTemplates.length === 0}
              title="Export all custom templates to a JSON backup file"
            >
              ↓ Export Backup
            </button>

            <button
              type="button"
              className="btn btn-ghost library-action-btn"
              onClick={() => fileInputRef.current?.click()}
              title="Import templates from a JSON backup file"
            >
              ↑ Import Backup
            </button>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json"
              style={{ display: 'none' }}
              onChange={handleImportFile}
            />
          </div>
        </div>

        {/* Filter Toolbar */}
        <div className="library-toolbar">
          <div className="preset-categories">
            {TEMPLATE_CATEGORIES.map((cat) => (
              <button
                key={cat}
                type="button"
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
              placeholder="Search templates by name or description..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
            />
            {searchQuery && (
              <button
                type="button"
                className="preset-search-clear"
                onClick={() => setSearchQuery('')}
              >
                ✕
              </button>
            )}
          </div>
        </div>

        {/* Grid or Empty State */}
        {filtered.length > 0 ? (
          <div className="library-grid">
            {filtered.map((tpl) => (
              <div
                key={tpl.id}
                className="library-card"
                onClick={() => loadTemplate(tpl)}
              >
                {/* SVG Thumbnail Container */}
                <div className="library-card-preview">
                  <TemplateThumbnail
                    elements={tpl.elements}
                    ratio={tpl.ratio}
                    globalPalette={tpl.global?.globalPalette}
                  />
                </div>

                <div className="library-card-body">
                  <div className="library-card-header">
                    <span className="library-card-name" title={tpl.name}>
                      {tpl.name}
                    </span>
                    <button
                      type="button"
                      className="library-card-delete-btn"
                      title="Delete template"
                      onClick={(e) => handleDelete(tpl.id, tpl.name, e)}
                    >
                      🗑
                    </button>
                  </div>

                  <div className="template-badges-row">
                    <span className="template-badge-ratio">{tpl.ratio}</span>
                    {tpl.category && (
                      <span className="template-badge-cat">{tpl.category}</span>
                    )}
                    <span className="template-badge-elems">
                      {tpl.elements?.length || 0} boxes
                    </span>
                  </div>

                  <p className="library-card-desc">{tpl.desc}</p>

                  <div className="library-card-footer">
                    <button
                      type="button"
                      className="library-btn-load"
                      onClick={(e) => {
                        e.stopPropagation();
                        loadTemplate(tpl);
                      }}
                    >
                      Load into Canvas →
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="library-empty-view">
            <div className="empty-library-icon">📁</div>
            <h2 className="empty-library-title">
              {customTemplates.length === 0
                ? 'Your library is currently empty'
                : 'No templates match the selected filter'}
            </h2>
            <p className="empty-library-desc">
              {customTemplates.length === 0
                ? 'Build any composition on the canvas, then save it here to reuse your favorite bounding box layouts anytime with one click.'
                : 'Try selecting a different category or clearing the search box.'}
            </p>

            <div className="library-empty-actions">
              {state.elements.length > 0 && customTemplates.length === 0 ? (
                <button
                  type="button"
                  className="btn btn-primary"
                  onClick={() => setIsSaveModalOpen(true)}
                >
                  Save Current Canvas as First Template
                </button>
              ) : (
                <button
                  type="button"
                  className="btn btn-secondary"
                  onClick={() => {
                    if (onLoadTemplate) onLoadTemplate();
                  }}
                >
                  Return to Canvas Editor
                </button>
              )}
            </div>
          </div>
        )}
      </div>

      {/* Save Template Dialog */}
      {isSaveModalOpen && (
        <SaveTemplateModal
          isOpen={isSaveModalOpen}
          onClose={() => setIsSaveModalOpen(false)}
          onSaveSuccess={() => {
            reload();
            showToast('Template saved to library!');
          }}
        />
      )}

      {/* Toast Notification */}
      {toastMessage && (
        <div className="palette-copied-toast">
          {toastMessage}
        </div>
      )}
    </div>
  );
}
