# System Design Simulator — Frontend Web App

Next.js 15 web application for interactive system design diagramming, canvas architecture editing, real-time queueing simulation playback, and cloud cost analysis.

---

## Architecture Highlights

- **Next.js 15 (App Router, React 19)**
- **React Flow v12 (`@xyflow/react`)**: Interactive drag-and-drop canvas with custom handles, mini-map, grid controls, and watermark branding.
- **Clerk Authentication (`@clerk/nextjs`)**: User sign-in/up modals, user profile avatar, protected routes, and automated bearer token synchronization with the backend.
- **Zustand State Management**: High-performance local store updates, debounced auto-saving (1.5s), and undo/redo stacks.
- **Tailwind CSS v4 & Lucide Icons**: Linear/Vercel engineering aesthetics with dual Light/Dark theme switch.
- **Interactive Simulation Playback**: Digital clock (`00:00.0s`), scrubbing slider, play/pause, step backward/forward (`-5s`/`+5s`), speed multiplier controls (`1x`, `2x`, `5x`, `10x`), and live canvas node telemetry animation.

---

## Directory Structure

```
apps/web/
├── app/
│   ├── (auth)/             # Clerk sign-in and sign-up pages
│   ├── (dashboard)/        # Protected user dashboard routes
│   │   ├── projects/       # Project repository list & management
│   │   ├── templates/      # Blueprint catalog gallery
│   │   └── editor/[id]/    # Canvas architecture workspace
│   ├── globals.css         # Tailwind v4 styles & dual-theme variables
│   ├── layout.tsx          # Root layout with ClerkProvider & theme script
│   └── page.tsx            # Landing page with Bento grid & hero
├── components/
│   ├── cost/               # Cloud cost estimation modal
│   ├── editor/             # Canvas, Toolbar, Palette, Inspector, Playback
│   │   ├── architecture-node.tsx      # Custom React Flow node with telemetry
│   │   ├── component-palette.tsx      # Left-hand 18-component drawer
│   │   ├── config-panel.tsx           # Right-hand component inspector
│   │   ├── editor-canvas.tsx          # React Flow viewport & controls
│   │   ├── editor-toolbar.tsx         # Top action bar (simulate, export, etc.)
│   │   ├── simulation-config-modal.tsx# Simulation traffic parameters modal
│   │   ├── simulation-results-panel.tsx # Digital clock & playback controller
│   │   └── validation-modal.tsx       # Topology validation dialog
│   ├── layout/             # Header, Sidebar, Theme Initializer
│   └── ui/                 # Reusable UI primitives (Buttons, Modals, Inputs)
├── features/
│   ├── architecture/       # 18 component definitions & configurations
│   └── auth/               # AuthGuard & AuthTokenSync components
├── stores/                 # Zustand global stores (editor, project, theme, toast)
└── __tests__/              # Vitest test suite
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

## Local Setup & Development

```bash
# 1. Install dependencies
npm install

# 2. Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Running Tests & Production Build

```bash
# Run unit & component tests
npm test -- --run

# Create optimized production build
npm run build

# Start production server
npm start
```
