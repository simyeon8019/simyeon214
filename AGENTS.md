## Streamline Landing – Codebase Overview and Agent Guide

This document summarizes the project’s folder structure, how the application starts, and how state is managed. It’s written to help agents and contributors quickly orient and make safe changes.

### Folder Structure (high-level)

- `app/`
  - `layout.tsx`: Global HTML shell and providers. Loads global CSS, fonts, and wraps pages in `Suspense` with `@vercel/analytics`.
  - `page.tsx`: Home page composition; renders header, hero, sections, footer.
  - `globals.css`: Global styles (Next.js app dir).
- `components/`
  - Page sections: `yeodam-header.tsx`, `yeodam-hero.tsx`, `problem-section.tsx`, `solution-section.tsx`, `scenario-section.tsx`, `core-value-section.tsx`, `waiting-list-section.tsx`, `yeodam-footer.tsx`, `footer.tsx`, `header.tsx`, `hero.tsx`, `features.tsx`, `pricing.tsx`, `testimonials.tsx`, `final-cta.tsx`.
  - Theming: `theme-provider.tsx` (wraps `next-themes` provider).
  - UI primitives: `components/ui/*` (Radix + shadcn-style components such as `button.tsx`, `input.tsx`, `toast.tsx`, `toaster.tsx`, etc.).
- `hooks/`
  - `use-toast.ts`: Lightweight toast store with reducer and in-memory subscription.
  - `use-mobile.ts`: `useIsMobile` hook using `matchMedia`.
- `lib/`
  - `utils.ts`: `cn` utility (Tailwind merge + clsx).
- `public/`: Static assets (images, placeholders).
- `styles/`: Additional global styles (legacy or extra CSS).
- Root configs: `package.json`, `next.config.mjs`, `postcss.config.mjs`, `tsconfig.json`, `components.json`, `pnpm-lock.yaml`.

### Application Start (Next.js app router)

- Entry is `app/page.tsx`, wrapped by `app/layout.tsx`.
  - `layout.tsx` sets fonts (Geist + Mono via `next/font`), imports `./globals.css`, and renders a `Suspense` boundary with `Analytics`.
  - `page.tsx` composes the landing sections: `YeodamHeader`, `YeodamHero`, `ProblemSection`, `SolutionSection`, `ScenarioSection`, `CoreValueSection`, `WaitingListSection`, and `YeodamFooter`.
- Dev server: `pnpm dev` (or `pnpm dev -- -p 3001`).
- Prod: `pnpm build` → `pnpm start`.
- `next.config.mjs` is permissive for DX (ignores type and ESLint errors during build; images unoptimized for simplicity).

### State Management

- Local UI state only; no global store.
  - `hooks/use-toast.ts` implements a minimal toast event store:
    - `reducer(state, action)` handles `ADD_TOAST`, `UPDATE_TOAST`, `DISMISS_TOAST`, `REMOVE_TOAST`.
    - In-memory `listeners` and `memoryState`; `useToast()` subscribes to updates.
    - `toast({...})` helper to spawn/update/dismiss toasts; `TOAST_LIMIT` is 1.
    - `components/ui/toaster.tsx` reads `const { toasts } = useToast()` and renders `ToastProvider` + mapped `Toast` components.
  - `hooks/use-mobile.ts` exposes `useIsMobile()` using `window.matchMedia` and sets a boolean based on a breakpoint.
  - Section components (e.g., `waiting-list-section.tsx`) use `useState` for form fields and loading/submitted flags. No server interaction yet (simulated delay only).

### Rendering Model

- Many components are marked `'use client'` because they handle DOM APIs (scroll, window, state).
- Styling via Tailwind classes; `lib/utils.ts` provides `cn` for conditional class merging.
- UI built atop Radix primitives and custom components under `components/ui`.

### Key Integration Points for Agents

- Add global providers in `app/layout.tsx`. If you introduce new context providers, wrap `children` here.
- Theme support lives in `components/theme-provider.tsx`. If you need theme toggling or default theme, configure props on this provider.
- Toasts: import `toast` or `useToast` from `hooks/use-toast`. Ensure `Toaster` is mounted (typically once near the root). If not present on a page, place `<Toaster />` in a layout or page-level component.
- Mobile detection: use `useIsMobile()` when a component needs responsive logic beyond CSS.

### Development Notes

- Node version: align with Next 15/React 19 (use a recent LTS). Peer warnings may appear (e.g., `vaul` expects React <=18), but dev server runs.
- When adding images, Next Image optimization is disabled (`images.unoptimized: true`), so static `img` or `next/image` both work without external loaders.
- Keep components as client components if they access `window`, `document`, or React state/hooks that require the client.

### Common Tasks

- Add a new section: create a file under `components/` and render it in `app/page.tsx` in the proper order.
- Add a toast: `import { toast } from '@/hooks/use-toast'` then `toast({ title: 'Saved', description: 'Your changes are live.' })`.
- Detect mobile: `const isMobile = useIsMobile()` and branch UI/behavior.

### Run Commands

- Dev: `pnpm dev` (or `pnpm dev -- -p 3001`)
- Build: `pnpm build`
- Start: `pnpm start`

---

This document is intentionally concise and operational so agents can execute changes with minimal ramp‑up.
