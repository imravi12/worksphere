# WorkSphere — Multi-Tenant Project & Team Management SaaS

[![CI](https://github.com/imravi12/worksphere/actions/workflows/ci.yml/badge.svg)](https://github.com/imravi12/worksphere/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](./LICENSE)

WorkSphere is a full-stack, multi-tenant workspace, project, and task management platform built with **TypeScript, React, Express, and MongoDB**. It separates team workspaces with role-based access control, optimistic/cached data fetching via TanStack Query, and security-hardened authentication.

**Live Application:** [https://worksphere-rosy.vercel.app](https://worksphere-rosy.vercel.app)

> **Instant Demo Access:** On the login screen, click **Demo Manager** or **Demo Employee** for one-click access to pre-seeded workspaces, projects, tasks, and RBAC role views (no manual registration required).

![WorkSphere Dashboard Preview](./docs/preview.png)

---

## Key Features

- **Multi-Tenant Workspaces:** Create and switch between isolated team workspaces with member management and role-based access control.
- **Project & Task Workflows:** Create projects, manage tasks with status and priority tracking, filter/sort items, and inspect project progress.
- **Activity Audit Log:** Track workspace, project, and task events through a dedicated `/api/activities` feed.
- **Production Security Hardening:**
  - Dual-token JWT authentication (`access` + `refresh` tokens) with `cookie-parser`
  - Custom CSRF middleware protection (`csrfMiddleware`), `helmet` security headers, strict `CORS` allowlist, and `express-rate-limit`
  - Request schema validation with **Zod** and centralized error handling
- **Responsive Dashboard UI:** Built with React 19, TypeScript, Tailwind CSS v4, Lucide icons, and TanStack React Query.

---

## Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, TypeScript, Vite, Tailwind CSS v4, React Router, TanStack Query, Axios, Lucide React |
| **Backend** | Node.js, Express 5, TypeScript, MongoDB, Mongoose, Zod, JWT, bcryptjs, Helmet, Morgan |
| **Tooling & CI** | ESLint 10, `tsc`, GitHub Actions, Vercel (Frontend) & Render (Backend) |

---

## Project Structure

```text
worksphere/
├── .github/workflows/ci.yml
├── backend/
│   ├── src/
│   │   ├── config/
│   │   ├── controllers/
│   │   ├── middleware/        # Auth, CSRF, 404, centralized error handler
│   │   ├── models/
│   │   ├── routes/
│   │   ├── app.ts
│   │   └── server.ts
│   ├── .env.example
│   └── package.json
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   ├── context/
│   │   ├── pages/
│   │   ├── services/
│   │   └── types/
│   ├── .env.example
│   └── package.json
└── LICENSE
```

---

## API Overview

| Prefix | Purpose |
|---|---|
| `GET /api/health` | Service health check |
| `/api/auth` | Registration, login, logout, token refresh, current user |
| `/api/workspaces` | Workspace creation, switching, members, and RBAC updates |
| `/api/projects` | Project CRUD scoped to active workspace |
| `/api/tasks` | Task CRUD, assignments, statuses, and filtering |
| `/api/activities` | Workspace activity timeline |

---

## Local Setup

### 1. Clone the repository

```bash
git clone https://github.com/imravi12/worksphere.git
cd worksphere
```

### 2. Configure & run the Backend

```bash
cd backend
npm install
```

Create `backend/.env` using `backend/.env.example`:

```env
NODE_ENV=development
PORT=5000
CLIENT_URL=http://localhost:5173
MONGODB_URI=your_mongodb_connection_string
JWT_ACCESS_SECRET=your_access_secret
JWT_REFRESH_SECRET=your_different_refresh_secret
```

```bash
npm run dev
```

### 3. Configure & run the Frontend

```bash
cd ../frontend
npm install
```

Create `frontend/.env` using `frontend/.env.example`:

```env
VITE_API_URL=http://localhost:5000/api
```

```bash
npm run dev
```

---

## Verification Scripts

```bash
# Backend unit tests, type-check & compile
cd backend && npm test && npm run build

# Frontend lint & production bundle
cd ../frontend && npm run lint && npm run build
```

---

## Author

**Ravikant Kumar** — Full-Stack MERN & TypeScript Developer
- Portfolio: [https://ravikantkumar-portfolio.vercel.app](https://ravikantkumar-portfolio.vercel.app)
- GitHub: [https://github.com/imravi12](https://github.com/imravi12)
- LinkedIn: [https://linkedin.com/in/Ravi1201](https://linkedin.com/in/Ravi1201)
