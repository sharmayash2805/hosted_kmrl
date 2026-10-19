# KMRL RISE: Deployment Guide (Vercel Frontend + Render Backend)

This repository is fully configured for decoupled cloud hosting:
- **Frontend**: Hosted on **Vercel** (Vite + React single-page application).
- **Backend**: Hosted on **Render** (Express + TypeScript REST API with RBAC, JWT, and Genetic Algorithm engine).

---

## Architecture Overview

```
 [Browser User / OCC Operator]
        │
        ├─── Static Assets & HTML ───► [Vercel CDN / Edge]
        │                               (Build: vite build -> dist)
        │                               (Route Rewrites: vercel.json)
        │
        └─── Authenticated API Calls ─► [Render Web Service]
             (Bearer JWT / CORS)        (Start: tsx server.ts)
                                        (Health: /api/health)
```

---

## 1. Deploying the Backend on Render

### Option A: Using the Render Blueprint (Recommended, 1-Click)
1. Fork or push this repository to GitHub/GitLab.
2. Log in to [Render](https://dashboard.render.com/).
3. In the top navigation, click **New +** and select **Blueprint**.
4. Connect this repository. Render will automatically detect `render.yaml`.
5. Review the service details:
   - **Service Name**: `kmrl-rise-backend`
   - **Runtime**: `Node`
   - **Build Command**: `npm install`
   - **Start Command**: `npm run start:server`
   - **Health Check Path**: `/api/health`
6. Click **Apply**.
7. Once deployed, copy your Render service URL (e.g. `https://kmrl-rise-backend.onrender.com`).

### Option B: Manual Web Service Setup
1. In Render Dashboard, click **New +** -> **Web Service**.
2. Connect your repository.
3. Configure the settings:
   - **Environment**: `Node`
   - **Build Command**: `npm install --legacy-peer-deps` (or `npm install`)
   - **Start Command**: `npm run start:server`
4. Under **Advanced** -> **Environment Variables**, add:
   - `NODE_ENV`: `production`
   - `NODE_VERSION`: `22.14.0`
   - `CORS_ORIGIN`: `*` (or your Vercel URL once known, e.g. `https://kmrl-rise.vercel.app`)
   - `JWT_SECRET`: Click "Generate" or provide a secure 32+ character string
   - `PORT`: `10000` (Render default)
5. Under **Health Check Path**, enter: `/api/health`.
6. Click **Create Web Service**.

> **Note on Render Builds**:
> The repository includes `.npmrc` (`legacy-peer-deps=true`) and aligned `esbuild@^0.28.2` matching Vite 8 and TSX to prevent npm peer dependency conflicts (`ERESOLVE`). If re-deploying on an existing service that previously failed, click **Manual Deploy** → **Clear build cache & deploy**.

---

## 2. Deploying the Frontend on Vercel

1. Log in to [Vercel](https://vercel.com/dashboard).
2. Click **Add New...** -> **Project**.
3. Import your GitHub repository.
4. Vercel automatically detects the Vite framework using `vercel.json`:
   - **Framework Preset**: `Vite`
   - **Build Command**: `npm run build`
   - **Output Directory**: `dist`
5. Expand the **Environment Variables** section and add:
   - **Name**: `VITE_API_URL`
   - **Value**: Your Render backend URL (e.g., `https://kmrl-rise-backend.onrender.com` without trailing slash)
6. Click **Deploy**.
7. Vercel will build and deploy your site to a URL like `https://kmrl-rise.vercel.app`.

---

## 3. Post-Deployment Verification

### A. Test Backend Health (Render)
Run the following in your terminal:
```bash
curl -s https://<your-render-app>.onrender.com/api/health
```
Expected output:
```json
{
  "status": "ok",
  "service": "KMRL RISE Metro Operations Backend",
  "uptimeSeconds": 45,
  "version": "1.0.0",
  "fleetTotal": 25,
  "activeAlerts": 1
}
```

### B. Test CORS Preflight
```bash
curl -I -X OPTIONS https://<your-render-app>.onrender.com/api/trains \
  -H "Origin: https://<your-vercel-app>.vercel.app" \
  -H "Access-Control-Request-Method: GET"
```
Expected response headers:
- `HTTP/1.1 204 No Content`
- `Access-Control-Allow-Origin: https://<your-vercel-app>.vercel.app`
- `Access-Control-Allow-Methods: GET, POST, PUT, DELETE, PATCH, OPTIONS`

### C. Test Sign-In from Frontend
Open your Vercel URL in your browser:
1. Click **Switch User** or use the sample credentials:
   - **Admin**: `admin@kmrl.co.in` / `Admin@KMRL2026!`
   - **OCC Controller**: `controller@kmrl.co.in` / `OCC@KMRL2026!`
   - **Maintenance**: `maintenance@kmrl.co.in` / `Maint@KMRL2026!`
   - **Safety**: `safety@kmrl.co.in` / `Safety@KMRL2026!`
   - **Commercial**: `commercial@kmrl.co.in` / `Comm@KMRL2026!`
2. Verify that fleet KPIs, schedule optimizer runs, and maintenance job cards load and sync live with the Render backend.

---

## 4. Render Free Tier Notice

On Render's Free instance type:
- If a web service receives no inbound traffic for 15 minutes, Render spins down the container into sleep mode.
- When a new request arrives from the Vercel frontend, the first request may take ~30-50 seconds while the container boots up.
- The `apiClient` in this repository includes fallback cache resilience and timeout tolerance to ensure the user interface remains responsive during cold starts.
