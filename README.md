# cric.note

An AI-powered notepad that runs everywhere — **iPhone, Android, laptop, and MacBook** — as an installable Progressive Web App (PWA). Built with React + Vite. **The AI runs 100% on your device** — no account, no API key, and no internet connection required. Your notes never leave the device.

## Features

- 📝 Fast, distraction-free notepad with instant search
- 🔒 Local-first — notes are stored on-device and work fully offline
- 📲 Installable on any device (Add to Home Screen / Install app)
- ✦ Built-in **offline AI** (pure on-device text intelligence, no network):
  - **Summarize** — extractive summary (adjustable length in Settings)
  - **Improve** — fix grammar, spacing & capitalization
  - **Auto title & tags** — keyword extraction names and tags your note
  - **Ask about your notes** — retrieval-based Q&A over your note content

## How the offline AI works

There is no external AI service. The engine in [src/lib/ai.js](src/lib/ai.js) uses
classic, dependency-free NLP that runs instantly in the browser:

- **Summarize** — splits text into sentences and scores each by the frequency of
  its meaningful (stopword-filtered) words, keeping the top-ranked ones in reading order.
- **Improve** — deterministic cleanup: collapses whitespace, fixes punctuation
  spacing, capitalizes sentences and standalone "i", ensures terminal punctuation.
- **Auto title & tags** — ranks content words by frequency for tags; derives a
  title from the opening sentence or top keywords.
- **Ask about your notes** — TF-IDF-style scoring of every sentence in your notes
  against the question, quoting the best matches and naming their source note.

Because it's all local text processing, it works on any device including iPhone
Safari, with zero cost and full privacy.

## Getting started

```bash
npm install
npm run dev        # local dev server — open the printed URL
```

### Production build

```bash
npm run build      # outputs to dist/
npm run preview -- --host   # preview the built app (test from your phone on the LAN)
```

## Install on your devices

The app is a PWA, so it installs like a native app:

- **iPhone / iPad (Safari):** Share → *Add to Home Screen*
- **Android (Chrome):** menu → *Install app* / *Add to Home Screen*
- **Mac / laptop (Chrome/Edge):** the install icon in the address bar, or menu → *Install cric.note*

## Deploy (so it's reachable on your phone)

Any static host works — the build is a static `dist/` folder:

- **Vercel:** `npx vercel` (or import the GitHub repo)
- **Netlify:** drag-and-drop `dist/`, or connect the repo
- **GitHub Pages:** publish `dist/`

## Tech

- React 18 + Vite 5
- `vite-plugin-pwa` (service worker, offline caching, web manifest)
- No backend, no API keys — 100% static and offline-capable
