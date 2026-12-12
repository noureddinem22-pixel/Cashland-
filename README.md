# DAHKA Chatbot

Next.js assistant for French and Algerian Darija. The app proxies chat requests to the
existing Cloudflare Worker that owns the AI model and rate limiting.

## Application

- Next.js App Router source: `app/`
- Chat API: `app/api/chat/route.js`
- Health endpoint: `app/api/health/route.js`
- Shared upstream configuration: `lib/config.js`
- Tests: `tests/` (Node's built-in test runner)

The application calls the existing Cloudflare Worker for AI responses. Keep provider
credentials in server-side secret storage; never commit secrets.

## Requirements

- Node.js 20 or newer (see `.nvmrc`)
- npm

## Local development

```bash
npm ci
npm run dev
```

The app runs on http://localhost:3000.

## Environment variables

| Variable            | Required | Purpose                                              |
| ------------------- | -------- | ---------------------------------------------------- |
| `DAHKA_WORKER_URL`  | No       | Overrides the upstream Cloudflare Worker base URL.   |

When unset, the production worker URL in `lib/config.js` is used. Copy `.env.example`
to `.env.local` to override it locally.

## Scripts

| Script          | Description                                  |
| --------------- | -------------------------------------------- |
| `npm run dev`   | Start the development server.                |
| `npm run build` | Create a production build.                   |
| `npm start`     | Serve the production build.                  |
| `npm test`      | Run the unit tests.                          |
| `npm run check` | Run tests and a production build together.   |

## API behavior

`POST /api/chat`

- Accepts `{ "messages": [{ "role": "user" | "assistant", "content": string }] }`.
- Limits: 1 to 20 messages, 4000 characters per message, 32 KB request body.
- Only the last 8 messages are forwarded, truncated to 1100 characters.
- Same-origin requests only; non-JSON content types are rejected.
- Error responses carry a stable `code` and a `requestId` for correlation.

`GET /api/health`

- Probes the worker and reports `ready` (chat can work) and `status`
  (`ok`, `degraded`, `unavailable`).

## Tests and CI

`npm test` runs the route tests with mocked upstream `fetch` calls. The GitHub Actions
workflow installs with `npm ci`, runs the tests, builds the app, and runs live worker
smoke tests on pushes to `main` (not on pull requests, so upstream outages do not block
reviews).

## Deployment

The linked Vercel project builds from the repository root. Pull requests create preview
deployments. Production changes require a separate reviewed merge.

## Security notes

- The worker URL and all credentials stay server-side.
- Security headers (CSP, frame denial, nosniff, referrer policy) are set in
  `next.config.mjs`.
- The site is marked `noindex` and `robots.txt` disallows all crawling.
- The chat API rejects cross-origin browser requests and non-JSON bodies.
