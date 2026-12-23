# EchoMap Jimma — Admin Dashboard

Admin and moderator web dashboard for EchoMap Jimma (`http://localhost:5174`).

## Setup & Commands
Run commands from the **repository root** (`Team-Zeus/`):

- `npm install`
- `npm run dev:dashboard`
- `npm run typecheck --workspace=dashboard`
- `npm run build --workspace=dashboard`

## Environment Variables
Copy `dashboard/.env.example` to `dashboard/.env` and set:
- `VITE_API_BASE_URL` (default: `http://localhost:5000/api/v1`)

## Current Progress
- **Phase 1 (`feat/dashboard-shell`):** Responsive Sidebar + Topbar shell, provisional TypeScript types, API client helper (`src/api/client.ts`), centralized categories (`src/config/categories.ts`), and sample data (`src/data/mockDashboard.ts`).
- **Pending:** Live API integration (waiting for backend endpoints).