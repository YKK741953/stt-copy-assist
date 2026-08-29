# STT Copy Assist Guidance

## Runtime model

- This is a local-first Next.js dictation and copy assistant backed by an OpenAI-compatible STT service.
- Keep STT credentials in the server-side proxy; never expose them to browser code, committed environment files, or rendered diagnostics.
- The production app binds to `127.0.0.1:3005` and is published through Tailscale Serve to provide the secure origin required for microphone capture.
- Transcript blocks are session-memory only. Do not add persistent or shared transcript storage without an explicit design decision.

## Development and verification

- Use `npm run dev` for local work and `npm run build` before production changes.
- Verify `GET /healthz/`, the `POST /api/` proxy path, microphone permission behavior over HTTPS, and copy-one/copy-all behavior.
- Preserve the public-safe documentation boundary: do not commit private hostnames, credentials, LAN topology, recorded audio, or transcripts.
- Keep the upstream MIT notice intact.
