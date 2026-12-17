# Hearth — Real-Time Team Chat App

A Slack-style real-time team chat web application built with **React + Vite + TypeScript + Tailwind CSS** (frontend) and **FastAPI + WebSockets + PostgreSQL** (backend).

## Project Structure

```text
.
├── backend/                   # Python + FastAPI + SQLAlchemy + WebSockets
│   ├── app/
│   │   ├── models/            # 6 SQLAlchemy ORM tables
│   │   ├── routes/            # REST API & WebSocket endpoints
│   │   ├── services/          # Business logic & room manager
│   │   ├── utils/             # Config, DB session, logging
│   │   └── main.py            # FastAPI app entry point
│   ├── tests/                 # pytest test suite
│   ├── seed.py                # Demo data seeder
│   ├── requirements.txt
│   └── .env.example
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

## Running the Backend Locally

1. Start PostgreSQL (via Docker Compose or your local PostgreSQL installation):

```bash
docker compose up -d
```

2. Create a virtual environment, install dependencies, and copy `.env.example`:

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

3. Start the FastAPI server:

```powershell
uvicorn app.main:app --reload --port 8000
```

4. Run the test suite:

```powershell
pytest
```

## Environment Variables

Copy `frontend/.env.example` to `frontend/.env` when connecting to the FastAPI backend:

```bash
VITE_API_BASE_URL=http://localhost:8000/api
```
