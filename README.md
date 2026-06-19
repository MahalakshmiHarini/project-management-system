# ProjectFlow — Project Management System

A full-stack web application to manage projects and tasks, built with React, Node.js/Express, Prisma, and PostgreSQL.

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | React 18 + Vite, React Query, React Hook Form + Zod, Tailwind CSS |
| Backend | Node.js + Express, Prisma ORM |
| Database | MySQL 8.0 |
| Auth | JWT + bcrypt |
| Bonus | Docker, Pagination, Rate Limiting, Audit Logs |

---

## Prerequisites

- **Node.js** v18+
- **PostgreSQL** (local install or Docker)
- **npm** or **yarn**

---

## Option A — Run Locally (Recommended for VS Code)

### 1. Clone and install

```bash
git clone <your-repo-url>
cd project-management

# Install backend deps
cd backend && npm install

# Install frontend deps
cd ../frontend && npm install
```

### 2. Set up environment variables

**Backend:**
```bash
cd backend
cp .env.example .env
```

Edit `.env`:
```env
DATABASE_URL="mysql://root:YOUR_PASSWORD@localhost:3306/project_management_db"
JWT_SECRET="any-long-random-string-here"
JWT_EXPIRES_IN="7d"
PORT=5000
NODE_ENV=development
FRONTEND_URL="http://localhost:5173"
```

**Frontend:**
```bash
cd frontend
cp .env.example .env
```

Edit `.env`:
```env
VITE_API_URL=http://localhost:5000/api
```

### 3. Set up the database

Make sure PostgreSQL is running, then:

```bash
cd backend

# Push schema to database
npx prisma db push

# (Optional) Seed demo data
npm run db:seed
```

### 4. Start both servers

Open **two terminals** in VS Code:

**Terminal 1 — Backend:**
```bash
cd backend
npm run dev
# Runs on http://localhost:5000
```

**Terminal 2 — Frontend:**
```bash
cd frontend
npm run dev
# Runs on http://localhost:5173
```

### 5. Open the app

Navigate to **http://localhost:5173**

Demo credentials (if seeded):
- Email: `demo@example.com`
- Password: `password123`

---

## Option B — Run with Docker

```bash
# From the root directory
docker-compose up --build
```

App will be available at **http://localhost:5173**

---

## Project Structure

```
project-management/
├── backend/
│   ├── prisma/
│   │   ├── schema.prisma       # Database schema (ER diagram)
│   │   └── seed.js             # Demo data seeder
│   ├── src/
│   │   ├── controllers/        # Business logic
│   │   │   ├── auth.controller.js
│   │   │   ├── projects.controller.js
│   │   │   ├── tasks.controller.js
│   │   │   └── dashboard.controller.js
│   │   ├── middleware/
│   │   │   ├── auth.js         # JWT authentication
│   │   │   ├── validate.js     # Request validation
│   │   │   └── errorHandler.js
│   │   ├── routes/             # Route definitions
│   │   ├── utils/              # Logger, response helpers
│   │   └── index.js            # App entry point
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── ui/             # Reusable UI components
│   │   │   └── layout/         # Sidebar, Layout
│   │   ├── context/
│   │   │   └── AuthContext.jsx # Auth state
│   │   ├── hooks/
│   │   │   └── useApi.js       # React Query hooks
│   │   ├── lib/
│   │   │   └── api.js          # Axios client
│   │   └── pages/              # Login, Register, Dashboard, Projects, Tasks
│   └── package.json
└── docker-compose.yml
```

---

## Database Schema

```
users
  id (PK)  fullName  email (unique)  password (hashed)  createdAt  updatedAt

projects
  id (PK)  name  description  status  startDate  endDate  createdAt  updatedAt
  userId (FK → users.id)

tasks
  id (PK)  name  description  priority  status  dueDate  createdAt  updatedAt
  projectId (FK → projects.id)
  userId (FK → users.id)
```

---

## API Documentation

### Base URL: `http://localhost:5000/api`

All protected routes require: `Authorization: Bearer <token>`

### Authentication

| Method | Endpoint | Auth | Description |
|---|---|---|---|
| POST | `/auth/register` | ❌ | Register new user |
| POST | `/auth/login` | ❌ | Login |
| POST | `/auth/logout` | ✅ | Logout |
| GET | `/auth/me` | ✅ | Get current user |

**Register body:**
```json
{ "fullName": "Jane Smith", "email": "jane@example.com", "password": "password123" }
```

**Login body:**
```json
{ "email": "jane@example.com", "password": "password123" }
```

---

### Projects

| Method | Endpoint | Description |
|---|---|---|
| GET | `/projects` | List all projects (paginated) |
| GET | `/projects/:id` | Get project with tasks |
| POST | `/projects` | Create project |
| PUT | `/projects/:id` | Update project |
| DELETE | `/projects/:id` | Delete project |

**Query params for GET /projects:**
- `search` — filter by name
- `status` — `NOT_STARTED` / `IN_PROGRESS` / `COMPLETED`
- `page`, `limit` — pagination
- `sortBy`, `sortOrder` — sorting

**Project body:**
```json
{
  "name": "Website Redesign",
  "description": "Optional description",
  "status": "NOT_STARTED",
  "startDate": "2024-01-01",
  "endDate": "2024-03-31"
}
```

---

### Tasks

| Method | Endpoint | Description |
|---|---|---|
| GET | `/tasks` | List all tasks (paginated) |
| GET | `/tasks/:id` | Get single task |
| POST | `/tasks` | Create task |
| PUT | `/tasks/:id` | Update task |
| DELETE | `/tasks/:id` | Delete task |

**Query params for GET /tasks:**
- `search` — filter by name
- `status` — `PENDING` / `IN_PROGRESS` / `COMPLETED`
- `priority` — `LOW` / `MEDIUM` / `HIGH`
- `projectId` — filter by project
- `page`, `limit`, `sortBy`, `sortOrder`

**Task body:**
```json
{
  "name": "Design mockups",
  "description": "Optional",
  "priority": "HIGH",
  "status": "PENDING",
  "dueDate": "2024-02-01",
  "projectId": "clx..."
}
```

---

### Dashboard

| Method | Endpoint | Description |
|---|---|---|
| GET | `/dashboard` | Get stats + recent items |

---

## Security Measures

- Passwords hashed with **bcrypt** (12 rounds)
- **JWT** authentication on all protected routes
- Every query is **scoped to the authenticated user** — users cannot access other users' data
- **Rate limiting** on auth endpoints (10 requests / 15 min per IP)
- Input validation on all endpoints via **express-validator**
- Protection against SQL injection via **Prisma ORM** (parameterized queries)
- **Helmet.js** for security headers
- Sensitive fields (password hash) never returned in API responses

---

## Implemented Bonus Features

- ✅ Docker support (`docker-compose.yml`)
- ✅ Pagination on all list endpoints
- ✅ Sorting on all list endpoints
- ✅ Audit logs (`createdAt`, `updatedAt` on all models)
- ✅ Rate limiting on auth routes

---

## Useful Commands

```bash
# View database in browser UI
cd backend && npx prisma studio

# Reset database
cd backend && npx prisma migrate reset

# Re-seed demo data
cd backend && npm run db:seed
```
