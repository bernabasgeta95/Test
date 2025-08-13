# YT Downloader Clone (Frontend + Backend)

A simple, fast clone-style app with a React + Vite + Tailwind frontend and a Node.js + Express backend using `ytdl-core` to fetch YouTube info and stream downloads.

## Prerequisites
- Node.js 18+

## Setup

### Backend
```bash
cd backend
npm install
npm run dev
```
API runs on http://localhost:8080

### Frontend
```bash
cd frontend
npm install
npm run dev
```
Frontend runs on http://localhost:5173 and proxies `/api` to backend.

## Build frontend
```bash
cd frontend
npm run build
npm run preview
```

## Notes
- This demo supports YouTube URLs via `ytdl-core`.
- For production, add caching, persistence, and stricter rate limits.