# Notebound

**Notebound** is a personal, single-user, topic-wise notes application with no login required.
Notes are organized as **Chapter -> Topics -> Sections**, where each section holds a header, note text, optional syntax-highlighted code (`Python`, `JSX`, `PHP`, `SQL`), and an optional example.

## Project Structure

```text
notebound-app/
├── README.md
├── backend/    # FastAPI, SQLAlchemy 2.0, Pydantic v2, Alembic, SQLite, pytest
└── frontend/   # React, TypeScript, Vite, React Router, TanStack Query, PrismJS, Vitest
```

## Prerequisites

- Python **3.11+**
- Node.js **18+** and npm

---

## Backend Setup & Run

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\activate
pip install -e ".[dev]"

# Optional: copy .env.example to .env to customize DATABASE_URL or CORS_ORIGINS
Copy-Item .env.example .env

# Run Alembic migrations
alembic upgrade head

# Seed sample chapters, topics, and sections (idempotent)
python -m app.seed

# Start the API server
uvicorn app.main:app --reload --port 8000
```

API docs will be available at `http://127.0.0.1:8000/docs` and health check at `http://127.0.0.1:8000/api/health`.

### Backend Tests

```powershell
cd backend
.\.venv\Scripts\pytest -v
```

### Environment Variables (`backend/.env`)

| Variable | Default | Description |
| --- | --- | --- |
| `DATABASE_URL` | `sqlite:///./notebound.db` | SQLAlchemy database connection URL |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Comma-separated allowed origins |

---

## Frontend Setup & Run

```powershell
cd frontend
npm install

# Optional: copy .env.example to .env to customize VITE_API_URL
Copy-Item .env.example .env

# Start Vite dev server
npm run dev
```

Open `http://localhost:5173` in your browser.

### Frontend Tests & Build

```powershell
cd frontend
npm test
npm run build
```

### Environment Variables (`frontend/.env`)

| Variable | Default | Description |
| --- | --- | --- |
| `VITE_API_URL` | `http://127.0.0.1:8000/api/v1` | Base URL for the Notebound API |

---

## Key Features

- Create, rename, reorder, and delete chapters, topics, and sections with confirmation dialogs before every delete.
- Library view with **Chapters** (numbered flat colour cards) and **All topics** list mode.
- Live search across chapter names, topic names, section headers, note text, code snippets, and examples with highlighted match snippets.
- Reader screen with a searchable chapter/topic sidebar, colour-matched header banner, numbered sections, syntax highlighting, and one-click copy buttons.
- Editor screen with chapter selector, add/remove/reorder sections, per-section **Code** and **Example** toggles, and unsaved-changes warning.
- Responsive desktop & mobile layout with keyboard focus indicators and ARIA labels.
