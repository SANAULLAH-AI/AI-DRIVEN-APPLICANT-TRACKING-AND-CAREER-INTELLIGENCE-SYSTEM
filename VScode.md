# AuraATS — VS Code Local Setup & Cloud Deployment Guide (Vercel / Render / Railway)

Yeh guide aapko **VS Code** mein local run karne (Windows / macOS / Linux) aur **Vercel** (ya kisi bhi Node.js hosting jaise Render, Railway, Cloud Run) par deploy karne ka mukammal tareeqa batati hai.

---

## Part 1: Run Easily in VS Code (Windows / macOS / Linux)

### 1. System Prerequisites
- **Node.js**: `v20.x` LTS or `v22.x` (`node -v`, `npm -v`)
- **Python 3.10+** *(Optional)*: Sirf Python Research Lab (`pipeline/cli_runner.py`) aur `npm run download:models` ke liye zaroori hai. Agar Python install na ho tab bhi pura web app, parsing, matching aur MongoDB 100% Node.js par chalta hai.

### 2. Install & Configure
Project folder ko VS Code mein open karein aur Integrated Terminal mein run karein:

```bash
npm install
```

Environment variables ke liye `.env.example` ko `.env` mein copy karein (agar `.env` na ho tab bhi `.env.example` se valid `MONGODB_URI` fallback available hai):

```bash
# macOS / Linux
cp .env.example .env

# Windows PowerShell
Copy-Item .env.example .env
```

### 3. Start App in VS Code (2 Easy Ways)
- **Option A (F5 One-Click Debug/Run):** VS Code mein **`F5`** dabayein aur **"AuraATS: Dev Server (npm run dev)"** select karein.
- **Option B (Terminal):**
  ```bash
  npm run dev
  ```
Browser mein open karein: `http://localhost:3000`

### 4. Production Test in VS Code
```bash
npm run build
npm run start
```
*(Port 3000 par built `dist/` frontend + compiled `dist/server.cjs` backend ek sath run hoga — Windows par alag se `NODE_ENV` set karne ki zaroorat nahi.)*

---

## Part 2: Deploy to Vercel (Full-Stack React + Express API)

Repo mein **`vercel.json`** aur **`api/index.ts`** pehle se configured hain:
- Frontend Vite SPA **`dist/`** mein build hota hai (`npm run build:client`)
- Tamam **`/api/*`** requests automatic **`api/index.ts`** Serverless Express handler par route hoti hain
- Har cold start par MongoDB Atlas automatic connect aur hydrate hota hai

### Vercel Setup Steps:
1. Project ko GitHub/GitLab/Bitbucket par push karein (ya Vercel CLI use karein: `npx vercel`).
2. **Vercel Dashboard → Add New Project → Import Repo**.
3. **Framework Preset:** `Vite` *(ya `Other` — `vercel.json` khud build & rewrites handle karta hai)*.
4. **Environment Variables** (Vercel Project Settings → Environment Variables mein add karein):
   - `MONGODB_URI` — Aapka MongoDB Atlas connection string
   - `JWT_SECRET` — Koi strong random secret string
   - `GEMINI_API_KEY` — *(Optional)* Neural AI fallback ke liye
   - `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET` — *(Optional)* Avatar & document uploads ke liye
5. **Deploy** par click karein — frontend aur `/api/*` backend dono ek hi Vercel URL par live ho jayenge.

> **Important Note about MongoDB Atlas Network Access:**
> Vercel serverless IPs dynamic hoti hain, isliye MongoDB Atlas mein **Network Access → Add IP Address → Allow Access from Anywhere (`0.0.0.0/0`)** enabled hona chahiye taake Vercel functions Atlas se connect ho sakein.

---

## Useful Commands Reference

| Task | Command | Works On |
| :--- | :--- | :--- |
| **Start Dev Server** | `npm run dev` | Windows / macOS / Linux |
| **Watch Dev Server** | `npm run dev:vscode` | Windows / macOS / Linux |
| **TypeScript Check** | `npm run lint` | Windows / macOS / Linux |
| **Build Client + Server** | `npm run build` | Windows / macOS / Linux / Cloud Run / Render |
| **Build Client Only** | `npm run build:client` | Vercel |
| **Start Production Server** | `npm run start` | Windows / macOS / Linux / Render / Railway |
| **Download ONNX Models** | `npm run download:models` | Windows / macOS / Linux |
| **Verify ONNX Models** | `npm run verify:models` | Windows / macOS / Linux |
