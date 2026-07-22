import { useState } from 'react'
import { summarize, improve, autoTitleAndTags, hasApiKey } from '../lib/ai.js'

export default function Editor({ note, onUpdate, onBack }) {
  const [busy, setBusy] = useState('')
  const [error, setError] = useState('')
  const [summary, setSummary] = useState('')

  async function run(label, fn) {
    setError('')
    setBusy(label)
    try {
      await fn()
    } catch (e) {
      setError(e.message || String(e))
    } finally {
      setBusy('')
    }
  }

  function guard() {
    if (!hasApiKey()) {
      setError('No OpenAI API key set. Open Settings (⚙) and paste your key.')
      return false
    }
    if (!note.body.trim()) {
      setError('Write something first.')
      return false
    }
    return true
  }

  const onSummarize = () =>
    guard() &&
    run('summarize', async () => {
      setSummary(await summarize(note.body))
    })

  const onImprove = () =>
    guard() &&
    run('improve', async () => {
      const rewritten = await improve(note.body)
      if (rewritten) onUpdate({ body: rewritten })
    })

  const onAutoTag = () =>
    guard() &&
    run('autotag', async () => {
      const { title, tags } = await autoTitleAndTags(note.body)
      const patch = {}
      if (title) patch.title = title
      if (tags.length) patch.tags = tags
      if (Object.keys(patch).length) onUpdate(patch)
    })

  return (
    <div className="editor">
      <div className="editor-toolbar">
        <button className="back-btn" onClick={onBack} title="Back to list">
          ‹
        </button>
        <input
          className="title-input"
          placeholder="Title"
          value={note.title}
          onChange={(e) => onUpdate({ title: e.target.value })}
        />
      </div>

      <div className="ai-bar">
        <button disabled={!!busy} onClick={onSummarize}>
          {busy === 'summarize' ? '…' : '✦ Summarize'}
        </button>
        <button disabled={!!busy} onClick={onImprove}>
          {busy === 'improve' ? '…' : '✦ Improve'}
        </button>
        <button disabled={!!busy} onClick={onAutoTag}>
          {busy === 'autotag' ? '…' : '✦ Auto title & tags'}
        </button>
      </div>

      {error && <div className="error-banner">{error}</div>}

      {summary && (
        <div className="summary-box">
          <div className="summary-head">
            <strong>Summary</strong>
            <button onClick={() => setSummary('')}>×</button>
          </div>
          <p>{summary}</p>
        </div>
      )}

      {note.tags.length > 0 && (
        <div className="tag-row">
          {note.tags.map((t) => (
            <span key={t} className="tag">
              #{t}
            </span>
          ))}
        </div>
      )}

      <textarea
        className="body-input"
        placeholder="Start writing…"
        value={note.body}
        onChange={(e) => onUpdate({ body: e.target.value })}
      />
    </div>
  )
}
