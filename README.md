# Polaris

**Polaris — Your future. Your direction.**

An AI-powered Career OS initially designed for Class 10 students in India.

## Project Structure

```
polaris/
├── .env.example        # Reference environment variables (no secrets)
├── .gitignore          # Git ignore rules for dependencies, build artifacts, and .env files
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

### 2. Run the Backend

```bash
cd backend
npm install
npm run dev
```

Verify the health-check endpoint at `http://localhost:5000/api/health`.

### 3. Run the Frontend

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.
