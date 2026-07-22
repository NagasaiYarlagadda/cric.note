import { useState } from 'react'
import { askAboutNotes } from '../lib/ai.js'

export default function AskModal({ notes, onClose }) {
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const [error, setError] = useState('')

  function handleAsk() {
    setError('')
    setAnswer('')
    if (!question.trim()) return
    if (notes.length === 0) {
      setError('You have no notes yet.')
      return
    }
    setAnswer(askAboutNotes(question.trim(), notes))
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
          <small className="hint">Searches your notes on-device · ⌘/Ctrl + Enter</small>
          <button className="primary" onClick={handleAsk}>
            Ask
          </button>
        </div>

        {error && <div className="error-banner">{error}</div>}
        {answer && <div className="answer-box">{answer}</div>}
      </div>
    </div>
  )
}
