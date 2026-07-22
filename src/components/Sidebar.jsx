function preview(body) {
  const text = body.replace(/\s+/g, ' ').trim()
  return text.length > 80 ? text.slice(0, 80) + '…' : text || 'Empty note'
}

function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000)
  if (s < 60) return 'just now'
  const m = Math.floor(s / 60)
  if (m < 60) return `${m}m ago`
  const h = Math.floor(m / 60)
  if (h < 24) return `${h}h ago`
  const d = Math.floor(h / 24)
  return `${d}d ago`
}

export default function Sidebar({
  notes,
  activeId,
  query,
  onQuery,
  onSelect,
  onCreate,
  onDelete,
  onOpenSettings,
  onOpenAsk,
  className = '',
}) {
  return (
    <aside className={`sidebar ${className}`}>
      <header className="sidebar-head">
        <div className="brand">
          cric<span className="dot">.</span>note
        </div>
        <div className="head-actions">
          <button title="Ask AI about your notes" onClick={onOpenAsk}>
            ✦
          </button>
          <button title="Settings" onClick={onOpenSettings}>
            ⚙
          </button>
        </div>
      </header>

      <div className="search-row">
        <input
          type="search"
          placeholder="Search notes…"
          value={query}
          onChange={(e) => onQuery(e.target.value)}
        />
        <button className="primary new-btn" onClick={onCreate} title="New note">
          +
        </button>
      </div>

      <ul className="note-list">
        {notes.length === 0 && (
          <li className="note-empty">No notes yet.</li>
        )}
        {notes.map((n) => (
          <li
            key={n.id}
            className={`note-item ${n.id === activeId ? 'active' : ''}`}
            onClick={() => onSelect(n.id)}
          >
            <div className="note-item-main">
              <div className="note-item-title">{n.title || 'Untitled'}</div>
              <div className="note-item-preview">{preview(n.body)}</div>
              <div className="note-item-meta">
                <span>{timeAgo(n.updatedAt)}</span>
                {n.tags.slice(0, 3).map((t) => (
                  <span key={t} className="tag">
                    #{t}
                  </span>
                ))}
              </div>
            </div>
            <button
              className="del-btn"
              title="Delete note"
              onClick={(e) => {
                e.stopPropagation()
                if (confirm('Delete this note?')) onDelete(n.id)
              }}
            >
              ×
            </button>
          </li>
        ))}
      </ul>
    </aside>
  )
}
