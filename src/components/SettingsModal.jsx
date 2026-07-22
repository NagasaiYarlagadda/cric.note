import { useState } from 'react'
import { loadSettings, saveSettings } from '../lib/storage.js'

const MODELS = ['gpt-4o-mini', 'gpt-4o', 'gpt-4.1-mini', 'gpt-4.1']

export default function SettingsModal({ onClose }) {
  const existing = loadSettings()
  const [apiKey, setApiKey] = useState(existing.openaiApiKey || '')
  const [model, setModel] = useState(existing.openaiModel || 'gpt-4o-mini')
  const [saved, setSaved] = useState(false)

  function handleSave() {
    saveSettings({ ...existing, openaiApiKey: apiKey.trim(), openaiModel: model })
    setSaved(true)
    setTimeout(onClose, 500)
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>Settings</h2>
          <button onClick={onClose}>×</button>
        </div>

        <label className="field">
          <span>OpenAI API key</span>
          <input
            type="password"
            placeholder="sk-…"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            autoComplete="off"
          />
          <small>
            Stored only on this device (localStorage). Get one at
            platform.openai.com/api-keys.
          </small>
        </label>

        <label className="field">
          <span>Model</span>
          <select value={model} onChange={(e) => setModel(e.target.value)}>
            {MODELS.map((m) => (
              <option key={m} value={m}>
                {m}
              </option>
            ))}
          </select>
        </label>

        <div className="modal-actions">
          <button onClick={onClose}>Cancel</button>
          <button className="primary" onClick={handleSave}>
            {saved ? 'Saved ✓' : 'Save'}
          </button>
        </div>
      </div>
    </div>
  )
}
