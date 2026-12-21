# EchoMap Jimma

EchoMap Jimma is a full-stack community mapping platform designed to help residents explore their city, report local issues, share community updates, and participate in improving their surroundings.

## Project Structure

This repository uses an npm workspaces monorepo containing three applications.

```text
Team-Zeus/
├── backend/       # Express.js + TypeScript API
├── frontend/      # Resident-facing React application
├── dashboard/     # Administration dashboard
├── ducs/          # Project documentation
├── .gitignore
├── README.md
├── package.json
└── package-lock.json
```

### Applications

| Application | Technology | Development URL |
|---|---|---|
| Backend | Node.js, Express, TypeScript | http://localhost:5000 |
| Frontend | React, Vite, TypeScript | http://localhost:5173 |
| Dashboard | React, Vite, TypeScript | http://localhost:5174 |

## Prerequisites

Install the following before starting:

- Node.js (compatible with the project's Vite version)
- npm with workspace support
- Git

## Getting Started

### 1. Clone the repository

```bash
git clone https://github.com/metide40/Team-Zeus.git
cd Team-Zeus
```

### 2. Install dependencies

Install all dependencies once from the repository root:

```bash
npm install
```

> **Important:** This repository uses npm workspaces. Do not run `npm install` separately inside `backend/`, `frontend/`, or `dashboard/`.

The root `package-lock.json` is the single source of truth for dependency installation.

### 3. Configure environment variables

Create your local backend environment file:

```bash
cp backend/.env.example backend/.env
```

Update the values in `backend/.env` according to your local environment.

> Never commit `.env` files or real credentials.

### 4. Start all applications

From the repository root:

```bash
npm run dev
```

This starts the backend, resident frontend, and admin dashboard concurrently.

Open the applications:

- Resident frontend: http://localhost:5173
- Admin dashboard: http://localhost:5174
- Backend health endpoint: http://localhost:5000/api/v1/health

## Database Setup

EchoMap Jimma uses PostgreSQL with PostGIS for relational and geospatial data storage.

### Requirements

- PostgreSQL 18
- PostGIS 3.7.0 or a compatible version
- PostGIS Topology extension

### Local Database Configuration

| Setting | Value |
|---|---|
| Host | `localhost` |
| Port | `5432` |
| Database | `echomap` |
| Database owner | `echomap_user` |
| Encoding | `UTF8` |
| PostgreSQL | `18` |
| PostGIS | `3.7.0` |
| PostGIS Topology | `3.7.0` |

### Create the Database and Role

Open the PostgreSQL administrative shell:

```bash
sudo -u postgres psql
```

Create the dedicated application role:

```sql
CREATE ROLE echomap_user WITH LOGIN;
```

Set its password securely:

```sql
\password echomap_user
```

Create the application database:

```sql
CREATE DATABASE echomap OWNER echomap_user;
```

Exit PostgreSQL:

```sql
\q
```

### Enable PostGIS Extensions

Connect to the EchoMap database:

```bash
sudo -u postgres psql -d echomap
```

Enable the extensions:

```sql
CREATE EXTENSION IF NOT EXISTS postgis;
CREATE EXTENSION IF NOT EXISTS postgis_topology;
```

Verify the installation:

```sql
SELECT PostGIS_Full_Version();
\dx
```

### Backend Environment Variables

Configure the database settings in `backend/.env`:

```env
DATABASE_URL=postgresql://echomap_user:your_local_database_password@localhost:5432/echomap
```

Use the variable names expected by the backend configuration. Never commit actual credentials or `.env` files to Git.

### Verify Database Connectivity

Test the application user's connection:

```bash
psql -h localhost -U echomap_user -d echomap
```

Run:

```sql
SELECT current_database(), current_user;
```

Expected result:

- Database: `echomap`
- User: `echomap_user`

### Security Notes

- Use `echomap_user` for application database connections.
- Do not use the PostgreSQL `postgres` superuser in the application.
- Keep credentials in environment variables.
- Never commit local `.env` files or database passwords.
- PostGIS extensions must be enabled separately in every database that requires spatial functionality.

## Development Commands

All commands below should be executed from the repository root unless specified otherwise.

| Command | Description |
|---|---|
| `npm run dev` | Start all applications |
| `npm run dev:backend` | Start backend only |
| `npm run dev:frontend` | Start frontend only |
| `npm run dev:dashboard` | Start dashboard only |
| `npm run typecheck` | Type-check all workspaces |
| `npm run build` | Build all workspaces |

### Application-specific commands

Run individual workspace scripts using npm:

```bash
npm run typecheck --workspace=backend
npm run build --workspace=backend

npm run typecheck --workspace=frontend
npm run build --workspace=frontend

npm run typecheck --workspace=dashboard
npm run build --workspace=dashboard
```

## Backend API

The backend is the central API and business-logic layer shared by the resident frontend and administration dashboard.

### Health Check

Current health endpoint:

```http
GET /api/v1/health
```

Example response:

```json
{
  "success": true,
  "message": "EchoMap Jimma API is running",
  "timestamp": "<ISO 8601 timestamp>"
}
```

API routes use the `/api/v1` prefix.

## Architecture and Documentation

Project documentation is maintained in the `ducs/` directory.

| Document | Description |
|---|---|
| [Documentation Index](ducs/README.md) | Overview of project documentation |
| [Product Requirements](ducs/PRD.md) | Product goals and requirements |
| [System Architecture](ducs/SYSTEM_ARCHITECTURE.md) | Application architecture and technical decisions |
| [API Contract](ducs/API_CONTRACT.md) | API structure and interface expectations |
| [Implementation Plan](ducs/IMPLEMENTATION_PLAN.md) | Development roadmap and milestones |
| [Team Assignments](ducs/TEAM_ASSIGNMENTS.md) | Team responsibilities |
| [Git Workflow](ducs/GIT_WORKFLOW.md) | Branching and collaboration guidelines |
| [Decisions and Open Questions](ducs/DECISIONS_AND_OPEN_QUESTIONS.md) | Architecture decisions and pending questions |

## Contribution Workflow

1. Start from the latest `main` branch.
2. Create a descriptive feature or fix branch.
3. Implement your changes following the project conventions.
4. Run the relevant type checks and production builds.
5. Commit your changes with a clear conventional commit message.
6. Push your branch and open a Pull Request.
7. Request review before merging.

Refer to [Git Workflow](ducs/GIT_WORKFLOW.md) for the team's collaboration standards.

## Development Principles

- Maintain clear separation between frontend, dashboard, and backend responsibilities.
- Keep the backend as the single source of truth for business logic and data access.
- Enforce authentication and authorization on the backend.
- Use TypeScript consistently across all applications.
- Keep dependencies managed through root npm workspaces.
- Document significant architectural decisions.
- Never commit credentials, secrets, or local environment files.

---

**EchoMap Jimma — Building a more connected community.**
