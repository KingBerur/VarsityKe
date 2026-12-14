# VarsityKe — Student Discovery & Profile Module — Handover

Owner: Student Discovery & Profile Developer (Kilo)
Scope: Assignment A (Discover), B (Profile), C (Profile Editing). Frontend only, no backend.

## Design system (authoritative)
`app/globals.css` now encodes the **official VarsityKe brand colour system** and typography.
- Dark mode is default (`<html data-theme="dark">`); light mode via `[data-theme="light"]` and the nav theme toggle (persisted in `localStorage` key `varsityke.theme`).
- Primary actions: Electric Indigo (`--brand`). Success/online: Mint (`--mint`). Lavender (`--lavender`) used sparingly. No random gradients — cover gradients use brand palette only.
- Fonts: Plus Jakarta Sans (headings/names) + Inter (body/buttons), loaded in `app/layout.tsx`.

## Files created (this module)
- `app/layout.tsx` — root layout, fonts, theme bootstrap, StoreProvider, SiteNav, ToastHost.
- `app/globals.css` — design tokens + base + primitives (buttons, inputs, pills, alerts).
- `app/components.css` — component styles (nav, cards, filters, profile, edit, modal, toasts).
- `app/page.tsx` — Discover route.
- `app/profile/[username]/page.tsx` — Profile route (`/profile/me` = signed-in user).
- `app/profile/[username]/edit/page.tsx` — Edit profile route.
- `components/SiteNav.tsx` — global top navigation + theme toggle + current-user avatar.
- `components/discover/DiscoverLanding.tsx` — hero, search, results, suggested, other-institution sections.
- `components/discover/FilterPanel.tsx` — institution/course/year/interest filters.
- `components/discover/StudentCard.tsx` — student card.
- `components/profile/ProfileView.tsx` — premium profile (cover, avatar, meta, bio, interests, posts, stats, actions).
- `components/profile/EditProfileForm.tsx` — edit form (photos, username, name, bio, institution, course, year, interests).
- `components/profile/MessageModal.tsx`, `components/profile/ShareModal.tsx`.
- `components/ui/Avatar.tsx`, `components/ui/ConnectButton.tsx`, `components/ui/Modal.tsx`, `components/ui/ToastHost.tsx`.
- `lib/types.ts`, `lib/data.ts` (mock data + `postsFor`), `lib/store.tsx` (context store), `lib/utils.ts`.
- `public/icon.svg`, `next.config.mjs`, `tsconfig.json`, `tsconfig.module.json`, `.gitignore`, `package.json`.

## Files modified
- None belonging to Freebuff. `app/register.tsx`, `app/welcome.tsx`, `app/forgot.tsx`, `app/chat.tsx`, `app/onboarding.tsx` are Freebuff's and were left untouched.

## Exported components
- Discover: `DiscoverLanding`, `StudentCard`, `FilterPanel` (+ `FilterState`, `emptyFilters`).
- Profile: `ProfileView`, `EditProfileForm`, `MessageModal`, `ShareModal`.
- UI: `Avatar`, `ConnectButton`, `Modal`, `ToastHost`, `SiteNav`.
- Store: `StoreProvider`, `useStore`.

## Dependencies introduced
- `next@15.5.29` (patched; 15.1.6 had a security advisory), `react@19`, `react-dom@19`, `typescript@5.7.3`, `@types/*`.
- Runtime CDNs (no npm): Google Fonts (Inter, Plus Jakarta Sans), Font Awesome 6.7.2, DiceBear avatars.
- No new UI/CSS libraries. Plain CSS with tokens.

## Store API (integration contract for other modules)
`useStore()` exposes: `students`, `currentUser`, `currentUserId`, `connections`, `toasts`,
`getStudent`, `toPublic`, `getConnectionStatus`, `toggleConnect`, `updateCurrentUser`,
`login(userId)`, `logout()`, `pushToast`, `dismissToast`.
- `login`/`logout` added so Freebuff's auth screens integrate (`welcome.tsx` calls `login("stu-1")`).
- `cn()` in `lib/utils.ts` accepts clsx-style objects/arrays (Freebuff's `cn("btn", {"btn-disabled": x})` works).
- State persists to `localStorage` key `varsityke.state.v1`.

## Integration requirements / notes
- Full `next build` is currently blocked by Freebuff's in-progress files (`register.tsx`, `forgot.tsx`, `chat.tsx`, `onboarding.tsx` have syntax/type errors). This module is verified independently.
- Verification used: `npx tsc -p tsconfig.module.json --noEmit` (exit 0) and dev-server route smoke tests (all 200).
- To run: `npm run dev`, then visit `/`, `/profile/me`, `/profile/me/edit`, `/profile/<username>`.
- If a shared route/nav is finalized later, `components/SiteNav.tsx` is the single place to reconcile global navigation.