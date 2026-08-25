# TickDone - Modern FastAPI + Vite Todo Web Application

A full-stack responsive Todo web application built with **FastAPI**, **Pydantic v2**, **SQLAlchemy 2.0**, **Alembic**, and **Vite (TypeScript & Tailwind CSS)**.

## 🚀 Features

- ✅ **Add Todos**: Create new todos with optional deadlines & notes
- 📅 **Deadline Management**: Set and track due dates for your todos
- 🔄 **Status Toggle**: Mark todos as complete or incomplete instantly
- 🗑️ **Delete with Confirmation**: Safely remove todos with an interactive confirmation dialog
- 🔍 **Filtering & Search**: View All, Active, Completed, or Overdue todos, plus keyword searching
- ⚠️ **Overdue Detection**: Automatically calculate and highlight overdue todos
- 📱 **Responsive Design**: Works seamlessly on desktop and mobile devices
- ⚡ **Fast Performance**: Built with Vite for instant hot module reloading and fast builds

---

## 🛠️ Project Structure

```
TickDone-Python/
├── backend/
│   ├── app/
│   │   ├── __init__.py
│   │   ├── main.py          # FastAPI application routes
│   │   ├── config.py        # Settings (Pydantic BaseSettings)
│   │   ├── database.py      # SQLAlchemy 2.0 session & engine
│   │   ├── models.py        # SQLAlchemy Todo model
│   │   ├── schemas.py       # Pydantic v2 request/response schemas
│   │   └── crud.py          # Database operations & business logic
│   ├── alembic/             # Alembic database migrations
│   │   ├── env.py
│   │   └── versions/
│   ├── tests/               # Backend pytest integration test suite
│   ├── alembic.ini
│   └── requirements.txt
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.ts       # API proxy settings
│   └── src/
│       ├── main.ts          # Main application logic
│       ├── style.css        # Responsive glassmorphism UI styles
│       ├── api.ts           # REST API client
│       └── types.ts         # TypeScript interfaces
└── README.md
```

---

## 💻 Getting Started

### Prerequisites
- Python 3.10+
- Node.js v18+

### 1. Setup & Run Backend

```bash
cd backend

# Create virtual environment
python -m venv .venv
.\.venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Run Alembic migrations
alembic upgrade head

# Start FastAPI server
uvicorn app.main:app --reload --port 8000
```

- **Swagger API Docs**: [http://127.0.0.1:8000/docs](http://127.0.0.1:8000/docs)
- **Health Check**: [http://127.0.0.1:8000/api/health](http://127.0.0.1:8000/api/health)

### 2. Setup & Run Frontend

Open a new terminal window:

```bash
cd frontend

# Install dependencies
npm install

# Start Vite dev server
npm run dev
```

- **Web Application**: [http://localhost:5173](http://localhost:5173)

---

## 🧪 Running Backend Tests

```bash
cd backend
.\.venv\Scripts\python -m pytest tests/
```


