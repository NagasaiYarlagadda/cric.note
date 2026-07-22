import { useState } from 'react'
import { loadSettings, saveSettings } from '../lib/storage.js'

export default function SettingsModal({ onClose }) {
  const existing = loadSettings()
  const [summaryLength, setSummaryLength] = useState(existing.summaryLength || 3)
  const [saved, setSaved] = useState(false)

  function handleSave() {
    saveSettings({ ...existing, summaryLength: Number(summaryLength) })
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
          <span>Summary length: {summaryLength} sentence{summaryLength > 1 ? 's' : ''}</span>
          <input
            type="range"
            min="1"
            max="8"
            value={summaryLength}
            onChange={(e) => setSummaryLength(e.target.value)}
          />
          <small>How many sentences the ✦ Summarize action keeps.</small>
        </label>

        <div className="field">
          <span>AI</span>
          <small>
            cric.note's AI runs 100% on your device — no account, no API key, and
            no internet required. Your notes never leave this device.
          </small>
        </div>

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
