# DAHKA Chatbot

Source repository for the DAHKA assistant in French and Algerian Darija.

## Application

- Next.js App Router source: `app/`
- Package manifest: `package.json`
- Chat API: `app/api/chat/route.js`
- Health endpoint: `app/api/health/route.js`

The application calls the existing Cloudflare Worker for AI responses. Keep provider credentials in server-side secret storage; never commit secrets.

## Deployment

The linked Vercel project builds from the repository root. Pull requests create preview deployments. Production changes require a separate reviewed merge.
