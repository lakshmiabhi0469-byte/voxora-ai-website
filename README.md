# VOXORA AI — Final Website

Premium 3D agency website for **VOXORA AI** with **Esha**, the AI receptionist. Charcoal + warm off-white + orange accent.

## Live sites

- Cloudflare Pages: https://voxora-ai-1g3.pages.dev/
- GitHub Pages: https://lakshmiabhi0469-byte.github.io/voxora-ai-website/
- Backend (Cloudflare Worker): https://voxora-ai-backend.lakshmiabhi0469.workers.dev/

## Repository structure

```
frontend/      Final website: index.html, style.css, script.js (Cloudflare Pages root directory)
backend/       Backend notes and Esha Worker reference code (no secrets)
screenshots/   Website screenshots go here
results/       Live links and feature checklist
docs/          GitHub Pages copy of frontend (GitHub Pages serves from /docs — keep in sync with frontend)
README.md      This file
```

## Sections

01 Home · 02 Services · 03 Let's Talk (Esha voice + chat, one panel) · 04 Our Work · 05 About · 06 Enquiry · 07 Contact

## Features

- Esha voice input + spoken replies (free browser speech; best in Chrome, typing works on iPhone)
- Language selector: English, Hindi, Kannada, Telugu, Tamil (recognition, voice and replies)
- Chat via Cloudflare Worker backend, with built-in fallback replies
- Test-Esha-in-30-seconds guide + example customer conversation
- Enquiry summary with budget/timeline to WhatsApp or email

## Hosting

- Cloudflare Pages deploys from the `frontend/` folder of this repo (root directory `/frontend`).
- GitHub Pages serves from the `docs/` folder, which is a copy of `frontend/` — update both when the design changes.
- The Gemini API key stays in Cloudflare Worker secrets only. Never commit it to this repo.
