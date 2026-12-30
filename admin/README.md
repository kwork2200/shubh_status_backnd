# Shubh Status Admin

React + Vite + TypeScript admin panel for Shubh Status.

## Stack

- React 18 + Vite + TypeScript
- Tailwind CSS
- React Router
- TanStack Query
- axios
- recharts
- lucide-react

## Setup

```bash
npm install
cp .env.example .env
npm run dev
```

Set `VITE_API_URL` to the backend origin (default `http://localhost:5000`). The app calls `/api/admin` under that URL.

Default seeded super admin (from backend `.env`):

- email: `admin@shubhstatus.local`
- password: `change-me`

## Build

```bash
npm run build
npm run preview
```
