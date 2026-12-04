# Polaris

**Polaris — Your future. Your direction.**

An AI-powered Career OS initially designed for Class 10 students in India.

## Project Structure

```
polaris/
├── .env.example        # Reference environment variables (no secrets)
├── .gitignore          # Git ignore rules for dependencies, build artifacts, and .env files
├── package.json        # Root development scripts (concurrently, build, typecheck)
├── backend/            # Node.js + Express + TypeScript API server
│   ├── .env.example
│   ├── package.json
│   ├── tsconfig.json
│   └── src/
│       ├── config/env.ts
│       ├── routes/
│       │   ├── health.routes.ts
│       │   └── index.ts
│       ├── app.ts
│       └── server.ts
└── frontend/           # React + TypeScript + Vite web application
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── tsconfig.json
    ├── tsconfig.app.json
    ├── tsconfig.node.json
    ├── vite.config.ts
    └── src/
        ├── styles/global.css
        ├── App.css
        ├── App.tsx
        └── main.tsx
```

## Getting Started

### 1. Configure Environment Variables

Copy the example environment files:

```bash
cp backend/.env.example backend/.env
cp frontend/.env.example frontend/.env
```

### 2. Install Dependencies

Install root tooling and package dependencies from the repository root:

```bash
npm install
npm --prefix backend install
npm --prefix frontend install
```

### 3. Run Both Servers Together (Recommended)

Start both the backend (`http://localhost:5000`) and frontend (`http://localhost:5173`) simultaneously from the repository root:

```bash
npm run dev
```

- Backend health check: `http://localhost:5000/api/health`
- Frontend app: `http://localhost:5173` (proxies `/api` requests to the backend)

### 4. Root-Level Scripts

From the repository root, you can also run:

```bash
npm run typecheck          # Type-check both backend and frontend
npm run build              # Build both backend and frontend
npm run dev:backend        # Start only the backend dev server
npm run dev:frontend       # Start only the frontend dev server
npm run typecheck:backend  # Type-check only the backend
npm run typecheck:frontend # Type-check only the frontend
npm run build:backend      # Build only the backend
npm run build:frontend     # Build only the frontend
```
