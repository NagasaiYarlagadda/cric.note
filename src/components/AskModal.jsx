import { useState } from 'react'
import { askAboutNotes, hasApiKey } from '../lib/ai.js'

// Build a compact context string from all notes for grounding.
function buildContext(notes) {
  return notes
    .slice()
    .sort((a, b) => b.updatedAt - a.updatedAt)
    .slice(0, 50)
    .map((n) => `# ${n.title || 'Untitled'}\n${n.body}`)
    .join('\n\n---\n\n')
    .slice(0, 12000)
}

export default function AskModal({ notes, onClose }) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function handleAsk() {
    setError('')
    if (!hasApiKey()) {
      setError('No OpenAI API key set. Open Settings (⚙) and paste your key.')
      return
    }
    if (!question.trim()) return
    if (notes.length === 0) {
      setError('You have no notes yet.')
      return
    }
    setBusy(true)
    setAnswer('')
    try {
      const res = await askAboutNotes(question.trim(), buildContext(notes))
      setAnswer(res)
    } catch (e) {
      setError(e.message || String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal ask" onClick={(e) => e.stopPropagation()}>
        <div className="modal-head">
          <h2>✦ Ask about your notes</h2>
          <button onClick={onClose}>×</button>
        </div>

        <textarea
          className="ask-input"
          placeholder="e.g. What did I note about the project deadline?"
          value={question}
          onChange={(e) => setQuestion(e.target.value)}
          onKeyDown={(e) => {
            if ((e.metaKey || e.ctrlKey) && e.key === 'Enter') handleAsk()
          }}
        />

        <div className="modal-actions">
          <small className="hint">⌘/Ctrl + Enter to ask</small>
          <button className="primary" disabled={busy} onClick={handleAsk}>
            {busy ? 'Thinking…' : 'Ask'}
          </button>
        </div>

        {error && <div className="error-banner">{error}</div>}
        {answer && <div className="answer-box">{answer}</div>}
      </div>
    </div>
  )
}
