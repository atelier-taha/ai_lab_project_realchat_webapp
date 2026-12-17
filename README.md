# Hearth — Real-Time Team Chat App

A Slack-style real-time team chat web application built with **React + Vite + TypeScript + Tailwind CSS** (frontend) and **FastAPI + WebSockets + PostgreSQL** (backend).

## Project Structure

```text
.
├── frontend/                  # React + Vite + TypeScript + Tailwind CSS
│   └── src/
│       ├── api/               # Service layer for FastAPI & WebSockets
│       ├── components/
│       │   ├── chat/          # Header, message feed, bubbles, composer, typing indicator
│       │   ├── details/       # Collapsible channel details & members panel
│       │   ├── layout/        # App shell, mobile backdrop, demo controls
│       │   ├── sidebar/       # Channel list, teammates list, footer & theme toggle
│       │   └── ui/            # Reusable primitives (Button, Input, Avatar, Modal, Badge, Icons)
│       ├── hooks/             # useChat, useTheme, useResponsiveLayout
│       ├── mocks/             # Initial mock data (replaced by live API in backend phase)
│       ├── pages/             # Full screens (ChatPage)
│       ├── styles/            # Design tokens, animations, global CSS
│       └── types/             # TypeScript interfaces
├── design.html                # Original UI design reference
└── Real-time chat app project guide.md
```

## Running the Frontend Locally

```bash
cd frontend
npm install
npm run dev
```

Then open `http://localhost:5173` in your browser.

### Production Build

```bash
cd frontend
npm run build
```

## Environment Variables

Copy `frontend/.env.example` to `frontend/.env` when connecting to the FastAPI backend:

```bash
VITE_API_BASE_URL=http://localhost:8000/api
```
