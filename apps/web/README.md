# System Design Simulator — Frontend Web App

Next.js 15 web application for interactive system design diagramming, canvas architecture editing, live queueing simulation playback, Recharts telemetry visualization, and multi-cloud cost analysis.

---

## Architecture Highlights

- **Next.js 15 (App Router, React 19)**
- **React Flow v12 (`@xyflow/react`)**: Interactive drag-and-drop canvas with 25 components, custom `TrafficEdge` live RPS & heat overlays, mini-map, and controls.
- **Recharts**: Time-series throughput/latency/queue charts synced to the playback clock and horizontal cost breakdown bar charts.
- **Clerk Authentication (`@clerk/nextjs`)**: Sign-in/up modals, user profile avatar, protected routes, and automated Bearer token sync.
- **Zustand State Management**: Undo/redo history, 2s debounced auto-save, preserved simulation settings, and Light/Dark/System theme sync.
- **Tailwind CSS v4 & Lucide Icons**: Clean engineering aesthetics with zero-flash theme initialization.

---

## Directory Structure

```
apps/web/
├── app/
│   ├── (auth)/             # Clerk sign-in and sign-up pages
│   ├── (dashboard)/        # Protected user dashboard routes
│   │   ├── projects/       # Project repository list & management
│   │   ├── templates/      # Blueprint catalog with miniature SVG previews
│   │   └── editor/[id]/    # Canvas architecture workspace
│   ├── globals.css         # Tailwind v4 theme tokens, animations & dot/grid backgrounds
│   ├── layout.tsx          # Root layout with ClerkProvider & theme script
│   └── page.tsx            # Landing page with Bento grid & hero
├── components/
│   ├── cost/               # Multi-cloud cost estimation modal (AWS, GCP, Azure)
│   ├── editor/             # Canvas, Toolbar, Palette, Inspector, Playback, History
│   │   ├── architecture-node.tsx        # Custom node with live latency/RPS/queue/error
│   │   ├── traffic-edge.tsx             # Custom edge with live RPS & heat color
│   │   ├── component-palette.tsx        # 25-component searchable drawer
│   │   ├── config-panel.tsx             # Node & edge routing weight inspector
│   │   ├── editor-canvas.tsx            # React Flow viewport & guide modal
│   │   ├── editor-toolbar.tsx           # Toolbar (save, validate, cost, history, JSON/YAML)
│   │   ├── simulation-config-modal.tsx  # Traffic pattern (constant/ramp/spike/burst) & seed
│   │   ├── simulation-history-modal.tsx # Past run replay & side-by-side comparison
│   │   ├── simulation-results-panel.tsx # Playback clock, Recharts graphs, bottlenecks, metrics
│   │   └── validation-modal.tsx         # Topology validation dialog
│   ├── layout/             # Header, Sidebar, Theme Initializer
│   └── ui/                 # Reusable UI primitives & Command Palette (Cmd/Ctrl+K)
├── features/
│   ├── architecture/       # 25 component definitions & JSON/YAML import-export helpers
│   └── auth/               # AuthGuard & AuthTokenSync components
├── hooks/                  # useAutoSave & useKeyboardShortcuts
├── lib/                    # API client & typed service wrappers
├── stores/                 # Zustand stores (editor, project, theme, toast)
└── __tests__/              # Vitest test suite (6 files, 15 tests)
```

---

## Environment Configuration

Create `.env.local` inside `apps/web/` (copy from `.env.example`):

```ini
NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
CLERK_SECRET_KEY=sk_test_...
NEXT_PUBLIC_CLERK_SIGN_IN_URL=/login
NEXT_PUBLIC_CLERK_SIGN_UP_URL=/register
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## Local Setup & Verification

```bash
npm install
npm run dev

# Tests, typecheck, lint & production build
npx vitest run
npm run typecheck
npm run lint
npm run build
```

Open [http://localhost:3000](http://localhost:3000) in your browser.
