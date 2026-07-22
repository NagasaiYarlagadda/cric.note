import { useEffect, useMemo, useState } from 'react'
import { loadNotes, saveNotes, uid } from './lib/storage.js'
import Sidebar from './components/Sidebar.jsx'
import Editor from './components/Editor.jsx'
import SettingsModal from './components/SettingsModal.jsx'
import AskModal from './components/AskModal.jsx'

function newNote() {
  const now = Date.now()
  return {
    id: uid(),
    title: '',
    body: '',
    tags: [],
    createdAt: now,
    updatedAt: now,
  }
}

export default function App() {
  const [notes, setNotes] = useState(() => loadNotes())
  const [activeId, setActiveId] = useState(() => {
    const first = loadNotes()[0]
    return first ? first.id : null
  })
  const [query, setQuery] = useState('')
  const [showSettings, setShowSettings] = useState(false)
  const [showAsk, setShowAsk] = useState(false)
  const [mobileNav, setMobileNav] = useState(true) // on phones, show list first

  useEffect(() => {
    saveNotes(notes)
  }, [notes])

  const activeNote = useMemo(
    () => notes.find((n) => n.id === activeId) || null,
    [notes, activeId],
  )

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    const sorted = [...notes].sort((a, b) => b.updatedAt - a.updatedAt)
    if (!q) return sorted
    return sorted.filter(
      (n) =>
        n.title.toLowerCase().includes(q) ||
        n.body.toLowerCase().includes(q) ||
        n.tags.some((t) => t.toLowerCase().includes(q)),
    )
  }, [notes, query])

  function handleCreate() {
    const n = newNote()
    setNotes((prev) => [n, ...prev])
    setActiveId(n.id)
    setMobileNav(false)
  }

  function handleUpdate(patch) {
    setNotes((prev) =>
      prev.map((n) =>
        n.id === activeId ? { ...n, ...patch, updatedAt: Date.now() } : n,
      ),
    )
  }

  function handleDelete(id) {
    setNotes((prev) => prev.filter((n) => n.id !== id))
    if (id === activeId) {
      const remaining = notes.filter((n) => n.id !== id)
      setActiveId(remaining[0]?.id ?? null)
    }
  }

  function handleSelect(id) {
    setActiveId(id)
    setMobileNav(false)
  }

  return (
    <div className="app">
      <Sidebar
        notes={filtered}
        activeId={activeId}
        query={query}
        onQuery={setQuery}
        onSelect={handleSelect}
        onCreate={handleCreate}
        onDelete={handleDelete}
        onOpenSettings={() => setShowSettings(true)}
        onOpenAsk={() => setShowAsk(true)}
        className={mobileNav ? 'show-mobile' : ''}
      />

      <main className={`editor-pane ${mobileNav ? '' : 'show-mobile'}`}>
        {activeNote ? (
          <Editor
            key={activeNote.id}
            note={activeNote}
            onUpdate={handleUpdate}
            onBack={() => setMobileNav(true)}
          />
        ) : (
          <div className="empty">
            <h1>cric.note</h1>
            <p>Your AI notepad. Create a note to get started.</p>
            <button className="primary" onClick={handleCreate}>
              + New note
            </button>
          </div>
        )}
      </main>

      {showSettings && <SettingsModal onClose={() => setShowSettings(false)} />}
      {showAsk && (
        <AskModal notes={notes} onClose={() => setShowAsk(false)} />
      )}
    </div>
  )
}
