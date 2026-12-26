# VOXORA AI — Final Website

Premium 3D agency website for **VOXORA AI** with **Esha**, the AI receptionist.
Charcoal + warm off-white + orange accent. No interior backgrounds, no AI-lady photo, no gold.

## Sections
01 Home · 02 Services · 03 Let's Talk (Esha voice + chat, one panel) · 04 Our Work · 05 About · 06 Enquiry · 07 Contact

## Features
- Esha voice input + spoken replies (free browser speech; best in Chrome, typing works on iPhone)
- Language selector: English, हिन्दी, ಕನ್ನಡ, తెలుగు, தமிழ் (recognition, voice and replies)
- Chat via existing Cloudflare Worker backend, with built-in fallback replies
- Test-Esha-in-30-seconds guide + example customer conversation
- Enquiry summary with budget/timeline → WhatsApp or email

## Files
- `index.html` — page structure
- `style.css` — premium 3D glass design
- `script.js` — Esha voice/chat, languages, enquiry

## Run locally
Open `index.html`, or serve the folder:
```bash
python3 -m http.server 8000
```
Then visit http://localhost:8000

## Hosting (free)
- GitHub Pages: publish this folder (or copy files to `docs/` / `new-design/`)
- Cloudflare Pages: root directory = this folder, no build command, output `/`
