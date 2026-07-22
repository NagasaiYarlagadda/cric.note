// OpenAI integration for cric.note.
//
// The app calls the OpenAI Chat Completions API directly from the browser
// using a key you store locally in Settings. This keeps the app 100%
// static (no backend to run or pay for).
//
// SECURITY NOTE: a browser-side key is visible to anyone with access to this
// device/browser. That is fine for a personal app on your own devices. If you
// ever deploy this publicly, move these calls behind a small proxy so the key
// stays server-side.

const OPENAI_URL = 'https://api.openai.com/v1/chat/completions'

function getConfig() {
  try {
    const s = JSON.parse(localStorage.getItem('cricnote.settings.v1') || '{}')
    return {
      apiKey: s.openaiApiKey || '',
      model: s.openaiModel || 'gpt-4o-mini',
    }
  } catch {
    return { apiKey: '', model: 'gpt-4o-mini' }
  }
}

export function hasApiKey() {
  return Boolean(getConfig().apiKey)
}

async function chat(messages, { temperature = 0.5 } = {}) {
  const { apiKey, model } = getConfig()
  if (!apiKey) {
    throw new Error('No OpenAI API key set. Open Settings (⚙) and paste your key.')
  }

  const res = await fetch(OPENAI_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${apiKey}`,
    },
    body: JSON.stringify({ model, messages, temperature }),
  })

  if (!res.ok) {
    let detail = ''
    try {
      const err = await res.json()
      detail = err?.error?.message || ''
    } catch {
      /* ignore */
    }
    if (res.status === 401) {
      throw new Error('OpenAI rejected the API key (401). Check it in Settings.')
    }
    throw new Error(`OpenAI request failed (${res.status}). ${detail}`.trim())
  }

  const data = await res.json()
  return data.choices?.[0]?.message?.content?.trim() || ''
}

// --- Feature helpers ---------------------------------------------------------

export function summarize(text) {
  return chat(
    [
      {
        role: 'system',
        content:
          'You summarize notes. Reply with a tight summary in 2-4 sentences. No preamble.',
      },
      { role: 'user', content: text },
    ],
    { temperature: 0.3 },
  )
}

export function improve(text) {
  return chat(
    [
      {
        role: 'system',
        content:
          'You are an editor. Rewrite the user text to fix grammar and improve clarity and flow while preserving meaning and voice. Return ONLY the rewritten text, no commentary.',
      },
      { role: 'user', content: text },
    ],
    { temperature: 0.4 },
  )
}

export async function autoTitleAndTags(text) {
  const raw = await chat(
    [
      {
        role: 'system',
        content:
          'Given a note, produce a concise title (max 6 words) and 1-4 lowercase single-word tags. Respond as strict JSON: {"title": string, "tags": string[]}. No markdown, no extra text.',
      },
      { role: 'user', content: text.slice(0, 4000) },
    ],
    { temperature: 0.2 },
  )
  try {
    const cleaned = raw.replace(/^```json\s*|\s*```$/g, '').trim()
    const parsed = JSON.parse(cleaned)
    return {
      title: String(parsed.title || '').slice(0, 80),
      tags: Array.isArray(parsed.tags)
        ? parsed.tags.map((t) => String(t).toLowerCase().trim()).filter(Boolean).slice(0, 4)
        : [],
    }
  } catch {
    return { title: '', tags: [] }
  }
}

// Q&A grounded in the provided notes.
export function askAboutNotes(question, notesContext) {
  return chat(
    [
      {
        role: 'system',
        content:
          'You answer questions using ONLY the provided notes as context. If the answer is not in the notes, say so plainly. Be concise.',
      },
      {
        role: 'user',
        content: `My notes:\n\n${notesContext}\n\n---\nQuestion: ${question}`,
      },
    ],
    { temperature: 0.3 },
  )
}
