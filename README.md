# Virtual Grandchild AI — Netlify voice demo

## Project structure

- `site/index.html` — browser interface and microphone capture
- `netlify/functions/voice.mjs` — secure server-side Sarvam API calls
- `netlify.toml` — Netlify build and Functions configuration

## Before deploying

1. An adult/parent or guardian should review the API provider's account terms and pricing, create/manage the Sarvam API account if appropriate, and keep the API key private.
2. In Netlify, add an environment variable:
   - Key: `SARVAM_API_KEY`
   - Value: your Sarvam subscription key
   - Make it available to Functions, then redeploy.
3. Connect this repository to Netlify using **Add new site → Import an existing project**. Do not use a static-only drag-and-drop deploy; Netlify Functions must be deployed too.
4. Build settings:
   - Base directory: leave blank
   - Build command: leave blank
   - Publish directory: `site`
   - Functions directory: `netlify/functions` (also set in `netlify.toml`)
5. Deploy. Open the generated `*.netlify.app` URL over HTTPS and allow microphone access.

## How the voice demo works

- User presses Start once to grant microphone access (browsers require a user gesture).
- After that, the page detects speech and records short utterances.
- Each utterance is sent to Saaras v4 Speech-to-Text (REST; up to 30 seconds per clip).
- Before the conversation begins, the wake word “Beta” / “बेटा” is required.
- Replies use Sarvam Chat Completions and Bulbul v4 Flash Hindi speech.
- “Main so raha/rahi hoon” or “main bahar ja raha/rahi hoon” ends the session.

This is a turn-based voice prototype, not a continuous low-latency streaming voice agent. Network/API response delay is expected. The microphone is not recorded or stored by this website, but audio is sent to Sarvam for transcription; review that provider's privacy and retention terms before using real personal conversations.

## Security and costs

- Never place `SARVAM_API_KEY` in `index.html`, GitHub source, or any public client-side file.
- Public demo visitors can trigger API usage. Keep the demo private/unlisted while testing, monitor API usage, and disable/revoke the key if unexpected usage occurs.
- API use may be billable and credits/rate limits depend on the provider account. Check current pricing before enabling a public demo.
- This is a hackathon prototype, not a medical service. It must not give medicine dosage or diagnosis advice.
