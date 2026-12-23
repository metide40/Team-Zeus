# EchoMap Jimma — Client Frontend

Public-facing web client for **EchoMap Jimma**, a community problem-reporting and cultural heritage discovery platform for Jimma City.

Built with **React**, **TypeScript**, and **Vite** inside the `Team-Zeus` monorepo (`frontend/`).

---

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
    │       └── pinService.ts    # Category, status, and search filtering
    ├── hooks/                   # Custom React hooks
    ├── i18n/                    # Localization setup
    ├── pages/                   # Route pages (Phase 2)
    ├── services/
    │   ├── apiClient.ts         # HTTP client wrapper
    │   ├── apiTypes.ts          # Shared { data, meta } API response types
    │   └── mockData.ts          # Local mock pins & heritage sites
    ├── styles/                  # Shared styles
    ├── App.tsx                  # Phase 1 shell wired to mock services
    ├── App.css
    ├── index.css
    └── main.tsx
    ```

---

## Getting Started

1. **Install dependencies:**
   ```bash
   cd frontend
   npm install
   ```

2. **Configure environment variables:**
   Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```

3. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open the local URL shown in your terminal (usually `http://localhost:5173`).

---

## Available Scripts

| Command | Description |
| :--- | :--- |
| `npm run dev` | Start the Vite development server |
| `npm run typecheck` | Run TypeScript type checking |
| `npm run lint` | Run ESLint checks |
| `npm run build` | Build the production bundle |
| `npm run preview` | Preview the production build locally |

---

## API Contract (`{ data, meta }`)

Services in `src/services/` and `src/features/*` are structured to match the backend's `{ data, meta }` response format:

* **`pinService.ts`:** Fetches community pins with support for `category`, `status`, and `search` filters.
* **`heritageService.ts`:** Fetches cultural heritage sites for the discovery section.
* **Data source:** Phase 1 runs against `mockData.ts` (`Data source: mock` in the UI subtitle) until backend endpoints are connected.

---

## Roadmap

* **Phase 1 (Complete):** Project structure, `.env.example`, `{ data, meta }` API layer, `pinService`, `heritageService`, and filtered `App.tsx` shell.
* **Phase 2 (Next):** Routing, interactive map integration, pin submission flow, and live backend API connection.

---

## Contributor

* **Adil Abde** (`adilabdee123-droid`) — Client Frontend, Team-Zeus