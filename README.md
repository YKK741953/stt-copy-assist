stt-copy-assist
====

`stt-copy-assist` is a lightweight speech-to-text web app for quick copy-and-paste workflows.

This project is based on [`supershaneski/openai-whisper-api`](https://github.com/supershaneski/openai-whisper-api). The original project provided the recording and transcription foundation this app was built on. This repository significantly modifies that base for a local STT-oriented copy-assist workflow. Credit for the original recording/transcription sample structure belongs to the upstream author.

## Features

- browser-based microphone capture
- server-side proxying to a local or self-hosted STT backend
- transcript display as copyable blocks
- full-transcript copy and session clear actions
- no browser-side transcript persistence

## Scope

This repository currently focuses on:

- mobile and desktop browser use
- local or self-hosted STT backends
- quick dictation-to-clipboard workflows

This repository does not currently include:

- TTS playback
- long-term transcript storage
- deployment instructions for a private production network

## Configuration

Create an `.env.local` file with:

```bash
STT_API_URL=http://127.0.0.1:18121/v1/audio/transcriptions
STT_MODEL=stt-ja-fast
STT_API_KEY=
STT_API_TIMEOUT_MS=60000
```

Only `STT_API_URL` is required. `STT_MODEL` defaults to `stt-ja-fast` if omitted.

## Development

```bash
npm install
npm run dev
```

Open `http://localhost:3005`.

## Notes

- Browser microphone capture usually requires `localhost` or HTTPS.
- This repository is intentionally documented at a high level so private runtime details are not published.
- The included `LICENSE` preserves the upstream MIT license notice required for derivative work.
