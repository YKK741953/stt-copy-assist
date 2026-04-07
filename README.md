# STT Copy Assist

`stt-copy-assist` is a compact speech-to-text web app for dictation and copy-paste workflows. It is designed for a browser on the local network, a self-hosted STT backend, and a lightweight Next.js middle layer that keeps API credentials out of the browser.

This project started from [`supershaneski/openai-whisper-api`](https://github.com/supershaneski/openai-whisper-api). The original sample provided the recording and transcription baseline. This repository changes the app into a local-first STT copy assistant with a different backend contract, a different UI focus, and a different operational target.

## What It Does

- records microphone audio in the browser
- sends audio to a server-side proxy endpoint in this app
- forwards transcription requests to a local or self-hosted OpenAI-compatible STT backend
- shows transcript blocks that can be copied individually or all at once
- keeps transcript data in memory only for the current browser session

## What It Does Not Do

- user accounts or shared history
- browser-side persistent transcript storage
- text-to-speech playback
- cloud-only deployment assumptions

## Runtime Model

The intended steady-state setup is:

1. `next build`
2. `next start` on `127.0.0.1:3005`
3. `tailscale serve` publishes that local port as HTTPS
4. browsers access the Tailscale HTTPS URL and use the microphone there

This keeps the Next.js app private on loopback while still giving browsers a secure origin for `getUserMedia()`.

## Configuration

Create `.env.local`:

```bash
STT_API_URL=http://127.0.0.1:18121/v1/audio/transcriptions
STT_MODEL=stt-ja-fast
STT_API_KEY=
STT_API_TIMEOUT_MS=60000
```

`STT_API_URL` is required. `STT_MODEL` defaults to `stt-ja-fast` if omitted.

## Local Development

```bash
npm install
npm run dev
```

Open `http://127.0.0.1:3005`.

## Production Operation

Build once, then run the production server:

```bash
npm install
npm run build
npm run start
```

The production server binds to `127.0.0.1:3005` by design. That is the expected target for reverse proxies and `tailscale serve`.

### Tailscale Serve Example

```bash
tailscale serve --bg --https=3005 http://127.0.0.1:3005
tailscale serve status
```

After that, open the HTTPS URL shown by `tailscale serve status`, typically a MagicDNS host on port `3005`.

### Health Check

The app exposes:

- `GET /healthz/`
- `POST /api/`

`/healthz/` is suitable for a simple local liveness check.

### systemd Example

An example service unit is included in [docs/systemd/stt-copy-assist.service](/home/ksmhome2025/Projects/stt-copy-assist/docs/systemd/stt-copy-assist.service). Adjust paths, user, and environment file to match your host.

## Operations Notes

- Browser microphone capture requires a secure origin such as `https://<tailnet-host>:3005/` or `http://localhost`.
- The app is intentionally documented at a public-safe level. Private hostnames, auth topology, and LAN details are not embedded in this repository.
- The included `LICENSE` preserves the upstream MIT notice required for derivative work.
