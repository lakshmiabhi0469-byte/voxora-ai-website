# Backend

The live backend for VOXORA AI (Esha assistant) runs as a Cloudflare Worker:

- Worker URL: https://voxora-ai-backend.lakshmiabhi0469.workers.dev/
- The frontend calls this Worker for AI chat responses.

## Secrets

The Gemini API key is stored only in the Cloudflare Worker's secrets (environment variables in the Cloudflare dashboard). It must never be committed to this repository or placed in frontend code.

## Reference code

`esha-worker-reference.js` in this folder is a reference copy of the earlier serverless function logic. It reads the API key from an environment variable and contains no secret values. The live Worker is managed in Cloudflare, not deployed from this repo.
