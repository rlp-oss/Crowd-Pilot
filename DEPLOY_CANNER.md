# Deploying CrowdPilot to Canner (canner.ca)

This repository is pre-configured for **Canner (`canner.ca`)** native Node.js hosting — no `Dockerfile` or `canner.toml` is required, and all external paid APIs (Gemini / Firebase) have been removed so your hosting bill stays predictable on your monthly Canner plan.

## What Is Already Configured

- **Dynamic Port Binding**: `server.ts` listens on `process.env.PORT` (defaulting to `3000` locally) on `0.0.0.0`.
- **Low-Memory Production Build**: `npm run build` compiles the React client (`vite build`) and bundles the Express + WebSocket server into `dist/server.mjs` via `esbuild`.
- **Production Start Command**: `npm start` runs `NODE_ENV=production node dist/server.mjs` without loading `tsx` or Vite dev middleware in production (saves ~100–250 MB RAM on entry-tier plans).
- **Reverse Proxy & WebSockets**: `trust proxy` is enabled, WebSocket heartbeat pings keep live DJ/guest connections alive behind Canner's TLS terminator, and the client automatically upgrades to `wss://` over HTTPS.
- **Health Checks & Graceful Shutdown**: `/api/health` and `/healthz` return HTTP `200`, and `SIGTERM`/`SIGINT` cleanly close active WebSocket sessions on redeploys.
- **Zero External API Costs**: Runs 100% self-contained on Node.js with IndexedDB client caching.

---

## Option 1: Deploy via GitHub (Recommended)

1. Push this repository to a GitHub repository in your account.
2. Log in to your **Canner (`canner.ca`)** dashboard and click **New Project** -> **Import from GitHub**.
3. Select this repository. Canner automatically detects **Node.js** from `package.json`:
   - **Build Command**: `npm run build`
   - **Start Command**: `npm start`
   - **Health Check Path** (if prompted): `/api/health`
4. Add your **Environment Variables** in the Canner project settings:
   - `NODE_ENV` = `production`
   - `APP_URL` = `https://your-project.canner.ca` (or your custom domain)
   - `JWT_SECRET` = *(generate a strong 32+ character random string)*
   - `STORAGE_ENCRYPTION_SECRET` = *(generate a different 32+ character random string)*
   - `DATA_DIR` = *(optional: path to mounted persistent storage if attached)*
5. Click **Deploy**. Every push to your main branch will automatically rebuild and deploy.

---

## Option 2: Deploy via Canner CLI

From your local machine inside the cloned repository:

```bash
npm install -g @canner-ca/cli
canner login
canner init
canner deploy --follow
```

Set your environment secrets in the Canner dashboard (or via CLI) before going live with real users.

---

## Tips for Your $12/mo Canner Plan

- **Memory Budget for Large Local Karaoke Libraries (`K:` Drive)**:
  - The folder scanner now streams batches of `2,000` tracks and paginates the Media Vault at `100` tracks per page so the browser won't crash.
  - Note that `mediaTracks` is stored in Node.js server memory; storing 250,000+ track objects in RAM uses roughly **150–250 MB**. If your current Canner plan has 512 MB RAM and you index the entire 257k library at once on the hosted server, consider either keeping an extra RAM block add-on enabled on Canner or indexing only your active show subsets when hosting remotely.
- **Always-On Mode**: Make sure CrowdPilot is assigned to one of your **Always-On** slots in Canner so live shows never sleep between sets.
- **Local Drive (`K:`) Access**: The browser's folder picker runs locally on the DJ laptop (reading filenames on `K:` and syncing the track index to your Canner app over HTTPS), so your guests can browse and request songs from their phones via your `canner.ca` URL.
