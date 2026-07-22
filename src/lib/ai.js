// cric.note offline AI engine.
//
// 100% on-device. No API key, no network calls, no model download — every
// function below is pure text processing, so it works fully offline on any
// device (including iPhone Safari, where in-browser LLMs / WebGPU are
// unreliable). These are classic NLP techniques: extractive summarization,
// keyword extraction, heuristic text cleanup, and TF-IDF-style retrieval.

const STOPWORDS = new Set(
  (
    'a about above after again against all am an and any are arent as at be because been ' +
    'before being below between both but by cant cannot could couldnt did didnt do does ' +
    'doesnt doing dont down during each few for from further had hadnt has hasnt have havent ' +
    'having he her here hers herself him himself his how i id ill im ive if in into is isnt it ' +
    'its itself lets me more most mustnt my myself no nor not of off on once only or other ought ' +
    'our ours ourselves out over own same shant she should shouldnt so some such than that the ' +
    'their theirs them themselves then there these they this those through to too under until up ' +
    'very was wasnt we were werent what when where which while who whom why with wont would ' +
    'wouldnt you your yours yourself yourselves will just also get got like one'
  ).split(' '),
)

function getSummaryLength() {
  try {
    const s = JSON.parse(localStorage.getItem('cricnote.settings.v1') || '{}')
    const n = Number(s.summaryLength)
    return Number.isFinite(n) && n >= 1 && n <= 8 ? n : 3
  } catch {
    return 3
  }
}

// Split text into sentences (kept with their trailing punctuation).
function splitSentences(text) {
  return (text.match(/[^.!?\n]+[.!?]*/g) || [])
    .map((s) => s.trim())
    .filter((s) => s.length > 0)
}

function words(text) {
  return (text.toLowerCase().match(/[a-z0-9']+/g) || []).map((w) =>
    w.replace(/'/g, ''),
  )
}

function contentWords(text) {
  return words(text).filter((w) => w.length > 2 && !STOPWORDS.has(w))
}

function frequencies(tokens) {
  const freq = new Map()
  for (const t of tokens) freq.set(t, (freq.get(t) || 0) + 1)
  return freq
}

// --- Summarize: score sentences by summed frequency of their content words ---
export function summarize(text) {
  const sentences = splitSentences(text)
  const want = getSummaryLength()
  if (sentences.length <= want) return text.trim()

  const freq = frequencies(contentWords(text))
  const max = Math.max(1, ...freq.values())

  const scored = sentences.map((sentence, index) => {
    const cw = contentWords(sentence)
    if (cw.length === 0) return { index, score: 0 }
    let score = 0
    for (const w of cw) score += (freq.get(w) || 0) / max
    // normalize by length so long sentences don't always win, with a mild
    // bonus for the opening sentence (often a topic sentence)
    score = score / Math.sqrt(cw.length)
    if (index === 0) score *= 1.15
    return { index, score }
  })

  const top = scored
    .sort((a, b) => b.score - a.score)
    .slice(0, want)
    .sort((a, b) => a.index - b.index) // restore reading order
    .map((s) => sentences[s.index])

  return top.join(' ')
}

// --- Improve: deterministic grammar / spacing / capitalization cleanup ------
export function improve(text) {
  let t = text.replace(/\r\n/g, '\n')

  // collapse runs of spaces/tabs (preserve newlines)
  t = t.replace(/[ \t]+/g, ' ')
  // no space before , . ! ? ; : and exactly one after
  t = t.replace(/\s+([,.!?;:])/g, '$1')
  t = t.replace(/([,;:])(?=[^\s])/g, '$1 ')
  t = t.replace(/([.!?])(?=[A-Za-z])/g, '$1 ')
  // standalone "i" -> "I"
  t = t.replace(/\bi\b/g, 'I')
  t = t.replace(/\bi'(m|ll|ve|d)\b/g, "I'$1")
  // trim trailing spaces on each line
  t = t
    .split('\n')
    .map((line) => line.replace(/[ \t]+$/g, ''))
    .join('\n')

  // capitalize the first letter of each sentence
  t = t.replace(/(^|[.!?]\s+|\n\s*)([a-z])/g, (_, pre, ch) => pre + ch.toUpperCase())

  t = t.trim()
  // ensure the text ends with terminal punctuation
  if (t && !/[.!?]$/.test(t)) t += '.'
  return t
}

// --- Auto title & tags: keyword extraction ----------------------------------
export function autoTitleAndTags(text) {
  const freq = frequencies(contentWords(text))
  const ranked = [...freq.entries()].sort((a, b) => b[1] - a[1]).map(([w]) => w)
  const tags = ranked.slice(0, 4)

  // Title: prefer the first sentence trimmed to ~6 words; fall back to keywords.
  const firstSentence = splitSentences(text)[0] || ''
  let title = firstSentence.split(/\s+/).slice(0, 6).join(' ').replace(/[.!?,;:]+$/, '')
  if (!title) {
    title = ranked
      .slice(0, 3)
      .map((w) => w[0].toUpperCase() + w.slice(1))
      .join(' ')
  } else {
    title = title[0].toUpperCase() + title.slice(1)
  }

  return { title: title.slice(0, 80), tags }
}

// --- Ask your notes: TF-IDF-style retrieval over note sentences -------------
// `notes` is the array of note objects. Returns a plain-text answer that
// quotes the most relevant sentences and names their source notes.
export function askAboutNotes(question, notes) {
  const qWords = new Set(contentWords(question))
  if (qWords.size === 0) {
    return "Ask a more specific question and I'll search your notes for it."
  }

  // Build the candidate sentence pool with document frequencies for IDF.
  const docs = notes.map((n) => ({
    title: n.title || 'Untitled',
    sentences: splitSentences(n.body),
  }))

  const N = notes.length || 1
  const df = new Map() // how many notes contain each query word
  for (const w of qWords) {
    let count = 0
    for (const n of notes) {
      if (contentWords(n.body).includes(w)) count++
    }
    df.set(w, count)
  }
  const idf = (w) => Math.log((N + 1) / ((df.get(w) || 0) + 1)) + 1

  const candidates = []
  for (const doc of docs) {
    for (const sentence of doc.sentences) {
      const sw = contentWords(sentence)
      if (sw.length === 0) continue
      const swSet = new Set(sw)
      let score = 0
      for (const w of qWords) if (swSet.has(w)) score += idf(w)
      if (score > 0) {
        candidates.push({ score: score / Math.sqrt(sw.length), sentence, title: doc.title })
      }
    }
  }

  if (candidates.length === 0) {
    return "I couldn't find anything in your notes about that."
  }

  const top = candidates.sort((a, b) => b.score - a.score).slice(0, 4)
  const lines = top.map((c) => `• ${c.sentence}  — from “${c.title}”`)
  return `Here's what your notes say:\n\n${lines.join('\n\n')}`
}
