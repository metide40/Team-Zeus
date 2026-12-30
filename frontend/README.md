# EchoMap Jimma — Client Frontend

Public-facing web client for **EchoMap Jimma**, a community problem-reporting and cultural heritage discovery platform for Jimma City.

Built with React, TypeScript, and Vite inside the **Team-Zeus** monorepo (`frontend/`).

## Project Structure (Phase 1)

```text
frontend/
├── .env.example                 # Environment variable template
├── index.html
├── package.json
├── vite.config.ts
└── src/
    ├── app/                     # App-level configuration and routing (Phase 2)
    ├── assets/                  # Static assets
    ├── components/              # Shared UI components
    ├── features/
    │   ├── heritage/
    │   │   └── heritageService.ts
    │   └── pins/
    │       └── pinService.ts    # Category, status, verification, and q search filtering
    ├── hooks/                   # Custom React hooks
    ├── i18n/                    # Localization setup
    ├── pages/                   # Route pages (Phase 2)
    ├── services/
    │   ├── apiClient.ts         # HTTP client wrapper (default port 5000)
    │   ├── apiTypes.ts          # Shared { data, meta } API response types
    │   └── mockData.ts          # Local mock pins & heritage sites
    ├── styles/                  # Shared styles
    ├── App.tsx                  # Phase 1 shell wired to mock services
    ├── App.css                  # WCAG AA contrast-aligned styles
    ├── index.css
    └── main.tsx
```

## Getting Started

1. **Branch from `Staging`:**
   ```bash
   git checkout Staging
   git pull origin Staging
   git checkout -b your-feature-branch
   ```

2. **Install dependencies at the repository root** (run this at the root after every pull):
   ```bash
   npm install
   ```

3. **Configure environment variables:** Copy `frontend/.env.example` to `frontend/.env`:
   ```bash
   cp frontend/.env.example frontend/.env
   ```

4. **Run the development server:**
   ```bash
   npm run dev --workspace=frontend
   ```
   Open the local URL shown in your terminal (usually `http://localhost:5173`).

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run typecheck` | Run TypeScript type checking across workspaces (from repo root) |
| `npm run build` | Build production bundles across workspaces (from repo root) |
| `npm run dev --workspace=frontend` | Start the Vite development server |
| `npm run lint --workspace=frontend` | Run ESLint checks for the frontend |
| `npm run preview --workspace=frontend` | Preview the production build locally |

## API Contract (`{ data, meta }`)

Services in `src/services/` and `src/features/*` align with the backend API contract (`http://localhost:5000/api/v1`):

- **`pinService.ts`**: Fetches community pins (`/pins`) with query parameters for `category`, `administrativeStatus`, `communityVerificationState`, and `q`.
- **`heritageService.ts`**: Fetches cultural heritage sites from `/heritage/places`.
- **Status separation**: `administrativeStatus` (`OPEN`, `IN_PROGRESS`, `RESOLVED`, `ARCHIVED`) and `communityVerificationState` (`UNCONFIRMED`, `COMMUNITY_CONFIRMED`) are kept separate so community verification never implies official administrative status.
- **Categories**: Mock categories are provisional (`PinCategoryCode` string DTO) pending backend `pin_categories` seed finalization (Q-12).
- **Pagination**: `ApiMeta` uses cursor-based pagination (`cursor`, `limit`, `total`, `source`).
- **Data source**: Phase 1 runs against `mockData.ts` (`Data source: mock`) when `VITE_USE_MOCK_API=true`.

## Roadmap

- **Phase 1 (Complete):** Project structure, `.env.example`, `{ data, meta }` API layer, `pinService`, `heritageService`, and filtered `App.tsx` shell.
- **Phase 2 (Next):** Routing, interactive map integration, pin submission flow, and live backend API connection.

## Contributor

- **Adil Abde** (`adilabdee123-droid`) — Client Frontend, Team-Zeus
