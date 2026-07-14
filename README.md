# Notion Tasks Widget

A small embeddable app that puts Google Tasks (tick, add, delete, reorder, switch list)
inside a Notion page via an Embed block. React + Vite + TS + Tailwind frontend,
Vercel serverless functions as a backend proxy so you only ever log in to Google once.

## 1. Google Cloud setup

1. Go to [Google Cloud Console](https://console.cloud.google.com/) → create a project (or reuse one).
2. **APIs & Services → Library** → enable **Google Tasks API**.
3. **APIs & Services → OAuth consent screen**:
   - User type: External (fine even for personal use) → fill required fields.
   - Scopes: add `https://www.googleapis.com/auth/tasks`.
   - Test users: add your own Google account email (while the app is in "Testing" mode, only test users can authorize it — that's fine, it's just for you).
4. **APIs & Services → Credentials → Create Credentials → OAuth client ID**:
   - Application type: **Web application**.
   - Authorized redirect URI: `https://<your-vercel-domain>/api/auth/callback`
     (you'll know the domain after your first deploy — you can add this after step 3 below and redeploy).
   - Save the **Client ID** and **Client Secret**.

## 2. Deploy to Vercel

```bash
npm install
npx vercel
```

Follow the prompts to link/create a project. This gives you a `*.vercel.app` domain.

Then in the Vercel dashboard for this project:

1. **Storage → Marketplace Database Providers → Upstash → Redis** (Vercel's own "KV"
   product is deprecated in favor of this) → connect it to this project. This adds
   `KV_REST_API_URL` and `KV_REST_API_TOKEN` to your environment automatically.
2. **Settings → Environment Variables**, add:
   - `GOOGLE_CLIENT_ID`
   - `GOOGLE_CLIENT_SECRET`
   - `ACCESS_KEY` — make up a long random string (`openssl rand -hex 24`). This is the
     password that unlocks the widget in the browser.
3. Redeploy (`npx vercel --prod`) so the new env vars take effect.
4. Go back to Google Cloud Console and add `https://<your-domain>/api/auth/callback`
   as an authorized redirect URI on the OAuth client, if you hadn't already.

## 3. Connect your Google account (one-time)

Visit, in a normal browser tab (not inside Notion):

```
https://<your-domain>/api/auth/login?key=<ACCESS_KEY>
```

Sign in and grant access. You'll land on a confirmation page. This stores your refresh
token in Vercel KV — the widget never asks you to log in again unless you revoke access.

## 4. Embed it in Notion

1. Open your Notion page, type `/embed`, and paste `https://<your-domain>`.
2. Resize the embed block to whatever fits your layout (it's designed to look fine narrow).
3. First time you open it, it'll ask for the access key — enter the same `ACCESS_KEY`
   you set in step 2. It's stored in `localStorage` so you won't be asked again on that device.

## Local development

```bash
npm install
npx vercel dev        # runs the API routes on :3000
npm run dev            # in another terminal — runs Vite on :5173, proxying /api to :3000
```

You'll need a `.env` file locally (copy `.env.example`) with the same variables, plus
`npx vercel env pull` if you want to grab the KV credentials from your deployed project.

## Notes / things you might want to extend

- **Multiple lists**: the dropdown at the top switches between your Google task lists;
  the `+` button creates a new one.
- **Reorder**: hover a task to reveal ↑ / ↓ / ✕. Drag-and-drop (you've already got
  `dnd-kit` experience from the YouTube Playlist Manager project) would be a natural
  upgrade here — the `handleMove` function in `App.tsx` is where you'd wire it in,
  since it already computes the `previous` id Google's `move` endpoint needs.
- **Moving a task to a different list**: the `/api/task-move` route already supports
  a `destinationList` param — there's just no UI for it yet (e.g. a right-click menu
  or a small list picker per task).
- **Due dates / notes**: `Task` already has `notes` and `due` fields from the API;
  the UI just doesn't surface them yet.
- **Security**: this uses one shared `ACCESS_KEY` rather than real auth, since it's a
  single-user widget. Don't share the Notion page publicly with the embed visible,
  or anyone who can see the iframe could — no, actually they can't do anything without
  the key, since the key gate blocks all API calls, but treat the key like a password
  regardless.
