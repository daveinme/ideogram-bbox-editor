import { useState, useEffect } from 'react';
import { loadSettings, saveSettings, checkOllamaStatus, getOllamaModels } from '../ai';

const PROVIDERS = [
  { id: 'openai',     label: 'OpenAI',      model: 'gpt-4o-mini',          hint: 'Get a key at platform.openai.com' },
  { id: 'anthropic',  label: 'Anthropic',   model: 'claude-haiku-4-5',     hint: 'Get a key at console.anthropic.com' },
  { id: 'openrouter', label: 'OpenRouter',  model: 'openai/gpt-4.1-mini',  hint: 'Get a key at openrouter.ai — supports 300+ models' },
];

const BACKENDS = [
  { id: 'ollama', label: 'Ollama only',  desc: 'Always use local Ollama — error if offline' },
  { id: 'auto',   label: 'Auto',         desc: 'Ollama if running, cloud fallback otherwise' },
  { id: 'cloud',  label: 'Cloud only',   desc: 'Always use the cloud provider below' },
];

export default function SettingsModal({ onClose }) {
  const initial = loadSettings();
  const [backend, setBackend] = useState(initial.backend || 'auto');
  const [provider, setProvider] = useState(initial.provider || 'openai');
  const [model, setModel] = useState(initial.model || '');
  const [apiKey, setApiKey] = useState(initial.apiKey || '');
  const [showKey, setShowKey] = useState(false);
  const [saved, setSaved] = useState(false);

  // Ollama models state
  const [ollamaStatus, setOllamaStatus] = useState(null); // null=checking, true, false
  const [ollamaModels, setOllamaModels] = useState([]);
  const [ollamaVisionModels, setOllamaVisionModels] = useState([]);
  const [ollamaModel, setOllamaModel] = useState(initial.ollamaModel || 'gemma4:31b-cloud');
  const [ollamaVisionModel, setOllamaVisionModel] = useState(initial.ollamaVisionModel || 'gemma4:31b-cloud');
  const [customOllama, setCustomOllama] = useState(false);
  const [customOllamaVision, setCustomOllamaVision] = useState(false);

  const selectedProvider = PROVIDERS.find(p => p.id === provider);
  const selectedBackend = BACKENDS.find(b => b.id === backend);

  useEffect(() => {
    let active = true;
    checkOllamaStatus().then((online) => {
      if (!active) return;
      setOllamaStatus(online);
      if (online) {
        getOllamaModels().then(({ models, visionModels }) => {
          if (!active) return;
          setOllamaModels(models);
          setOllamaVisionModels(visionModels);
        });
      }
    });
    return () => { active = false; };
  }, []);

  // When switching provider, clear the custom model so the placeholder updates
  const handleProviderChange = (id) => {
    setProvider(id);
    setModel('');
  };

  const save = () => {
    saveSettings({
      backend,
      provider,
      model: model.trim(),
      apiKey: apiKey.trim(),
      ollamaModel: ollamaModel.trim(),
      ollamaVisionModel: ollamaVisionModel.trim(),
    });
    setSaved(true);
    setTimeout(() => setSaved(false), 1800);
  };

  return (
    <div className="modal-backdrop" onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="modal" style={{ maxWidth: 520 }}>
        <div className="modal-header">
          <div>
            <div className="modal-title">Settings</div>
            <div className="modal-subtitle">AI backends, local Ollama models & API keys</div>
          </div>
          <button className="btn btn-ghost btn-icon" onClick={onClose} title="Close (Esc)">✕</button>
        </div>

        <div className="modal-body" style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
          {/* Backend selector */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>AI backend</label>
            <div style={{ display: 'flex', gap: 6 }}>
              {BACKENDS.map(b => (
                <button
                  key={b.id}
                  className={`btn ${backend === b.id ? 'btn-accent' : 'btn-ghost'}`}
                  style={{ flex: 1, fontSize: 12 }}
                  onClick={() => setBackend(b.id)}
                >
                  {b.label}
                </button>
              ))}
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{selectedBackend.desc}</div>
          </div>

          {/* Ollama Section (shown when not cloud-only) */}
          {backend !== 'cloud' && (
            <div style={{ background: 'var(--bg-3)', borderRadius: 8, padding: '12px 14px', border: '1px solid var(--border)', display: 'flex', flexDirection: 'column', gap: 12 }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <span style={{ fontSize: 12, fontWeight: 700, color: 'var(--text-primary)' }}>Ollama Configuration</span>
                <span style={{ fontSize: 11, display: 'flex', alignItems: 'center', gap: 6, color: ollamaStatus ? 'var(--success, #10b981)' : 'var(--danger, #ef4444)' }}>
                  <span style={{ width: 6, height: 6, borderRadius: '50%', background: ollamaStatus ? '#10b981' : '#ef4444' }} />
                  {ollamaStatus === null ? 'Checking…' : ollamaStatus ? 'Online (localhost:11434)' : 'Offline'}
                </span>
              </div>

              {/* Ollama Text Model */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Text Generation Model (Magic Prompt & Generate)</label>
                  {ollamaModels.length > 0 && (
                    <button
                      className="btn btn-ghost"
                      style={{ padding: '0 4px', fontSize: 10, height: 20 }}
                      onClick={() => setCustomOllama(v => !v)}
                    >
                      {customOllama ? 'Pick from installed' : 'Custom name'}
                    </button>
                  )}
                </div>

                {customOllama || ollamaModels.length === 0 ? (
                  <input
                    type="text"
                    value={ollamaModel}
                    onChange={e => setOllamaModel(e.target.value)}
                    placeholder="gemma4:31b-cloud"
                    style={{
                      background: 'var(--bg-2)', border: '1px solid var(--border)',
                      borderRadius: 6, padding: '6px 10px', fontSize: 12,
                      color: 'var(--text-primary)', fontFamily: 'monospace',
                    }}
                  />
                ) : (
                  <select
                    value={ollamaModel}
                    onChange={e => setOllamaModel(e.target.value)}
                    style={{
                      background: 'var(--bg-2)', border: '1px solid var(--border)',
                      borderRadius: 6, padding: '6px 10px', fontSize: 12,
                      color: 'var(--text-primary)', fontFamily: 'monospace',
                    }}
                  >
                    {!ollamaModels.includes(ollamaModel) && (
                      <option value={ollamaModel}>{ollamaModel} (Active)</option>
                    )}
                    {ollamaModels.map(m => (
                      <option key={m} value={m}>{m}</option>
                    ))}
                  </select>
                )}
              </div>

              {/* Ollama Vision Model */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: 5 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <label style={{ fontSize: 11, color: 'var(--text-secondary)', fontWeight: 600 }}>Vision Model (AI Vision Auto-Deconstruction)</label>
                  {ollamaModels.length > 0 && (
                    <button
                      className="btn btn-ghost"
                      style={{ padding: '0 4px', fontSize: 10, height: 20 }}
                      onClick={() => setCustomOllamaVision(v => !v)}
                    >
                      {customOllamaVision ? 'Pick from installed' : 'Custom name'}
                    </button>
                  )}
                </div>

                {customOllamaVision || ollamaModels.length === 0 ? (
                  <input
                    type="text"
                    value={ollamaVisionModel}
                    onChange={e => setOllamaVisionModel(e.target.value)}
                    placeholder="gemma4:31b-cloud"
                    style={{
                      background: 'var(--bg-2)', border: '1px solid var(--border)',
                      borderRadius: 6, padding: '6px 10px', fontSize: 12,
                      color: 'var(--text-primary)', fontFamily: 'monospace',
                    }}
                  />
                ) : (
                  <select
                    value={ollamaVisionModel}
                    onChange={e => setOllamaVisionModel(e.target.value)}
                    style={{
                      background: 'var(--bg-2)', border: '1px solid var(--border)',
                      borderRadius: 6, padding: '6px 10px', fontSize: 12,
                      color: 'var(--text-primary)', fontFamily: 'monospace',
                    }}
                  >
                    {!ollamaModels.includes(ollamaVisionModel) && (
                      <option value={ollamaVisionModel}>{ollamaVisionModel} (Active)</option>
                    )}
                    {ollamaModels.map(m => {
                      const isVision = ollamaVisionModels.includes(m);
                      return (
                        <option key={m} value={m}>
                          {m} {isVision ? '👁️ [Vision]' : ''}
                        </option>
                      );
                    })}
                  </select>
                )}
                <div style={{ fontSize: 10, color: 'var(--text-muted)' }}>
                  Models tagged with <code>👁️ [Vision]</code> support image deconstruction.
                </div>
              </div>
            </div>
          )}

          {/* Provider + Model (shown when not ollama-only) */}
          {backend !== 'ollama' && (<>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>Cloud provider</label>
              <div style={{ display: 'flex', gap: 6 }}>
                {PROVIDERS.map(p => (
                  <button
                    key={p.id}
                    className={`btn ${provider === p.id ? 'btn-accent' : 'btn-ghost'}`}
                    style={{ flex: 1, fontSize: 12 }}
                    onClick={() => handleProviderChange(p.id)}
                  >
                    {p.label}
                  </button>
                ))}
              </div>
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>{selectedProvider.hint}</div>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
              <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>Cloud Model</label>
              <input
                type="text"
                value={model}
                onChange={e => setModel(e.target.value)}
                placeholder={selectedProvider.model}
                style={{
                  background: 'var(--bg-3)', border: '1px solid var(--border)',
                  borderRadius: 6, padding: '7px 10px', fontSize: 13,
                  color: 'var(--text-primary)', fontFamily: 'monospace',
                }}
                onKeyDown={e => e.key === 'Enter' && save()}
              />
              <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                Leave blank to use default ({selectedProvider.model}). For OpenRouter, use full model ID.
              </div>
            </div>
          </>)}

          {/* API key (shown when not ollama-only) */}
          {backend !== 'ollama' && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
            <label style={{ fontSize: 12, color: 'var(--text-secondary)', fontWeight: 600 }}>API Key</label>
            <div style={{ display: 'flex', gap: 6 }}>
              <input
                type={showKey ? 'text' : 'password'}
                value={apiKey}
                onChange={e => setApiKey(e.target.value)}
                placeholder="Paste your API key here…"
                style={{
                  flex: 1, background: 'var(--bg-3)', border: '1px solid var(--border)',
                  borderRadius: 6, padding: '7px 10px', fontSize: 13,
                  color: 'var(--text-primary)', fontFamily: 'monospace',
                }}
                onKeyDown={e => e.key === 'Enter' && save()}
              />
              <button className="btn btn-ghost btn-icon" onClick={() => setShowKey(v => !v)} title={showKey ? 'Hide key' : 'Show key'}>
                {showKey ? <EyeOffIcon /> : <EyeIcon />}
              </button>
            </div>
            <div style={{ fontSize: 11, color: 'var(--text-muted)' }}>
              Stored in browser localStorage only — never sent to any server other than the selected provider.
            </div>
          </div>
          )}

          {/* Save */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: 8 }}>
            <button className="btn btn-ghost" onClick={onClose}>Cancel</button>
            <button className={`btn ${saved ? 'btn-active' : 'btn-accent'}`} onClick={save}>
              {saved ? '✓ Saved' : 'Save'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function EyeIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M1 8s2.5-5 7-5 7 5 7 5-2.5 5-7 5-7-5-7-5z" />
      <circle cx="8" cy="8" r="2" />
    </svg>
  );
}
function EyeOffIcon() {
  return (
    <svg viewBox="0 0 16 16" width="14" height="14" fill="none" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
      <path d="M13 6.5C13.6 7.1 14 7.6 14 8s-2.5 5-6 5a6 6 0 0 1-2.5-.6M3 9.5C2.4 8.9 2 8.4 2 8s2.5-5 6-5c.9 0 1.8.2 2.5.6" />
      <line x1="2" y1="2" x2="14" y2="14" />
    </svg>
  );
}
