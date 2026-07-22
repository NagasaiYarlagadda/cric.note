// Local-first persistence for cric.note.
// Notes live in localStorage so the app works fully offline and syncs
// nothing to a server — your notes never leave the device (except text you
// explicitly send to the AI).

const NOTES_KEY = 'cricnote.notes.v1'
const SETTINGS_KEY = 'cricnote.settings.v1'

export function loadNotes() {
  try {
    const raw = localStorage.getItem(NOTES_KEY)
    if (!raw) return []
    const notes = JSON.parse(raw)
    return Array.isArray(notes) ? notes : []
  } catch {
    return []
  }
}

export function saveNotes(notes) {
  localStorage.setItem(NOTES_KEY, JSON.stringify(notes))
}

export function loadSettings() {
  try {
    const raw = localStorage.getItem(SETTINGS_KEY)
    return raw ? JSON.parse(raw) : {}
  } catch {
    return {}
  }
}

export function saveSettings(settings) {
  localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings))
}

// Small, dependency-free unique id.
export function uid() {
  return (
    Date.now().toString(36) +
    Math.random().toString(36).slice(2, 8)
  )
}
