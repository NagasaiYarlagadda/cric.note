# cric.note

An AI-powered notepad that runs everywhere — **iPhone, Android, laptop, and MacBook** — as an installable Progressive Web App (PWA). Built with React + Vite. Your notes stay on your device (localStorage); only text you explicitly send to the AI leaves the app.

## Features

- 📝 Fast, distraction-free notepad with instant search
- 🔒 Local-first — notes are stored on-device and work fully offline
- 📲 Installable on any device (Add to Home Screen / Install app)
- ✦ AI features powered by OpenAI:
  - **Summarize** a note in one click
  - **Improve** — fix grammar & rewrite for clarity
  - **Auto title & tags** — AI names and tags your note
  - **Ask about your notes** — Q&A grounded in your note content

## Getting started

```bash
npm install
npm run dev        # local dev server
```

Then open the printed URL. To add your OpenAI key, click the ⚙ (Settings) icon and paste a key from https://platform.openai.com/api-keys. The key is stored only in your browser's localStorage.

### Production build

```bash
npm run build      # outputs to dist/
npm run preview     # preview the built app (use --host to test from your phone)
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

## Security note

This app calls OpenAI directly from the browser using your locally-stored key. That's fine for personal use on your own devices. If you deploy it publicly for others, move the OpenAI calls behind a small server-side proxy so the key is never exposed.

## Tech

- React 18 + Vite 5
- `vite-plugin-pwa` (service worker, offline caching, web manifest)
- No backend — 100% static
