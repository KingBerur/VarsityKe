# VarsityKe — Campus Communities Handover Report

A complete, responsive campus communities experience built as a **self-contained module** on top of the existing VarsityKe design system. All data is fictional Kenyan university data; there is no Supabase, no external API, and no new npm dependency.

---

## 1. Routes

| Route | Purpose |
|-------|---------|
| `/communities` | Community discovery (categories, search, filter, grid of cards) |
| `/communities/create` | Community creation interface |
| `/communities/[id]` | Community profile (cover, rules, feed, announcements, members preview, info) |
| `/communities/[id]/members` | Member directory, admin/moderator badges, admin controls, join-request panel |

> The global app shell (AppShell / BottomNav / root layout) was **not** modified, per the restrictions. The experience is reachable directly at `/communities` (and via any `Link` you choose to add later).

Seed ids you can open directly for demos:
- `/communities/uon-students` — institution community (you are a member)
- `/communities/cs-students-ke` — course community (you are a member)
- `/communities/student-entrepreneurs` — interest community (not joined)
- `/communities/strathmore-business` — **restricted** institution community (request-to-join flow)
- `/communities/student-life-hacks` — interest community where **you are the admin** (admin controls, blocked-member presentation)
- `/communities/open-mic-entertainment` — restricted interest community

---

## 2. File structure (all new files)

```
lib/communities/
  types.ts        Community, CommunityMember, CommunityPost, categories, filters,
                  cover presets, report reasons, labels
  data.ts         INITIAL_COMMUNITIES (12 fictional communities, fixed time anchor)
  store.tsx       CommunitiesProvider + useCommunities (state, actions, persistence)

components/communities/
  icons.tsx            Community-specific icons (Users, Shield, Star, Globe, Lock,
                       Check, Flag, Block, Trash, Plus, Megaphone)
  CommunityCover.tsx   Renders a gradient preset OR an uploaded image cover
  CommunityCard.tsx    Discovery card (cover, name, desc, category, members, join, view)
  CommunityDiscovery.tsx  Hero, search, category chips, results grid, empty state
  CommunityProfile.tsx    Full community page
  CommunityMembers.tsx    Member directory + admin controls + join request
  CommunityCreate.tsx     Creation form
  ReportDialog.tsx        Reusable report sheet (community + member)

app/communities/
  layout.tsx               Wraps children in CommunitiesProvider
  page.tsx                 Discovery
  create/page.tsx          Creation
  [id]/page.tsx            Profile (async params)
  [id]/members/page.tsx    Members (async params)

app/communities.css        All community styles (self-contained, token-based)
```

No existing files were edited. Freebuff's messaging components, Cline's files, and the global shell are untouched.

---

## 3. Data model

```ts
Community {
  id, name, description,
  category: CommunityCategory,      // institution | course | technology | ...
  type: CommunityType,              // institution | course | interest
  institution?, course?,            // association where applicable
  cover,                            // preset id ("aurora") or data:/http image
  memberCount, visibility,          // public | restricted
  rules: string[],
  members: CommunityMember[],       // { studentId, role: admin|moderator|member }
  posts: CommunityPost[],           // community feed
  announcements: CommunityPost[],   // pinned
  joined, requested,                // membership + pending request
  blockedMembers: string[]          // admin-blocked student ids
}
```

- `memberCount` is the headline number; `members` is the directory subset.
- `CommunityPost` supports `liked`, `likes`, `comments`, `pinned`.
- Members reference existing `Student` ids (`stu-1` … `stu-12`) from `lib/data.ts`; the current user is `stu-1` (Wanjiru Kamau, UoN, Computer Science).

---

## 4. Requirements → implementation map

### 1. Community discovery
`CommunityDiscovery.tsx` — hero heading, live search, horizontally scrollable category chips:
**All · My Institution · My Course · Technology · Entrepreneurship · Business · Science · Sports · Creative Arts · Entertainment · Student Life.**
- “My Institution” filters `type === "institution"` matching the current user’s institution.
- “My Course” filters `type === "course"` matching the current user’s course.
- Other chips filter by `category`.

### 2. Community cards
`CommunityCard.tsx` — cover image, name, description (2-line clamp), category + institution/course, member count, **Join** button, **View** action.

### 3. Community types
Three conceptual types shown as a badge on every card/profile: **Institution** (e.g. *University of Nairobi Students*), **Course** (e.g. *Computer Science Students Kenya*), **Interest** (e.g. *Kenyan Student Entrepreneurs*).

### 4. Community profile
`CommunityProfile.tsx` — cover, name, type/category, member count, visibility, description, **rules**, **join/leave/request**, **pinned announcements**, **community feed** (with composer when joined), **member preview** (avatars + View all), and **community information** (type, category, institution/course, visibility, members, your status).

### 5. Community creation
`CommunityCreate.tsx` — name, description, category (drives type), institution association (institution/course categories), course field, **cover preview** (6 gradient presets + image upload with preview), **visibility** (public/restricted), **rules** (add/remove), Create button → navigates to the new community.

### 6. Community members
`CommunityMembers.tsx` — member directory with search, **Admin** (shield) and **Moderator** (star) badges, profile links, and a **join-request panel** for restricted communities (Request → “Requested” pending state).

### 7. Community interactions (local simulations)
Joining, leaving, requesting to join, searching communities, filtering by category, creating communities, viewing community posts (feed + like), viewing member lists — all persisted to `localStorage`.

### 8. Safety & moderation
- **Community reporting** (profile → ⋯ menu → Report community).
- **Member reporting** (member row → Report).
- **Admin controls** (admins/mods): block member, unblock member, remove member, pin/unpin announcements.
- **Community rules** displayed on the profile and editable at creation.
- **Blocked-member presentation**: blocked members are badged “Blocked” in the directory and listed in a “Blocked members” panel with Unblock.
- **Clear membership & visibility info** in the Community information block and join-request panel.

### 9. Design & technical rules
- Uses only existing design tokens (`--primary`, `--surface`, `--border`, `--fill-gradient`, `--aurora-gradient`, `--warning`, `--error`, `--mint`, radii, fonts). No new brand colours.
- React + TypeScript, matching existing conventions (`"use client"`, `cn`, `Avatar`, `useStore`).
- Realistic fictional Kenyan data (UoN, KU, Strathmore, JKUAT, Moi, Egerton, USIU, TUK; Nairobi/Chiromo/Juja/Ruiru references).
- No Supabase / external APIs / new dependencies.

---

## 5. State, persistence & actions

`useCommunities()` exposes:

| Action | Behaviour |
|--------|-----------|
| `joinCommunity(id)` | Sets `joined`, +1 member, adds current user as member |
| `leaveCommunity(id)` | Clears `joined`, −1 member, removes current user |
| `requestJoin(id)` | Sets `requested` (restricted groups) |
| `createCommunity(input)` | Creates a community with current user as **admin**, returns new id |
| `addPost(id, body)` | Adds a feed post (joined members) |
| `toggleLikePost(id, postId)` | Like/unlike a post or announcement |
| `togglePinPost(id, postId)` | Pin/unpin a post as an announcement (admins/mods) |
| `reportCommunity` / `reportMember` | Toasts a confirmation (prototype) |
| `blockMember` / `unblockMember` / `removeMember` | Admin moderation |
| `myRole(id)` / `isBlockedMember(id, sid)` | Role + block lookups |

Persistence: `localStorage` key **`varsityke.communities.v1`** (saved after hydration). “Reset demo data” in Settings clears the shared store but not this key — clear it manually if you want a fresh community state.

---

## 6. Design system notes
- Cards, sheets, chips, badges, covers and lists reuse `.vk-btn`, `.vk-chip`-style pills, `.vk-input`, `.vk-empty`, `.vk-avatar`, radii and gradients.
- Covers use the existing `--aurora-gradient` / `--fill-gradient` plus palette-derived gradients (no new tokens).
- Fully responsive: single column on phones, 2-column card grid ≥ 460px, sheet modals bottom-aligned within the 470px shell.

---

## 7. Verification performed
- `npx tsc -p tsconfig.module.json --noEmit` → **passes**.
- Dev server (isolated `NEXT_DIST_DIR=.next-dev`, port 3100) compiles all community routes with **no errors**:
  - `/communities` 200, `/communities/create` 200, `/communities/uon-students` 200,
    `/communities/uon-students/members` 200, `/communities/student-life-hacks` 200,
    `/communities/strathmore-business` 200.

---

## 8. How to run
```
npm run dev
# then open http://localhost:3000/communities
```
(Typecheck: `npm run typecheck`.)

---

## 9. Known limitations / extension points
- Reports and moderation are frontend simulations (toast confirmations); wire to a backend when available.
- Member directory shows a subset of each community’s roster; `memberCount` is the full figure.
- No push notifications; join requests do not notify admins (prototype).
- To add a navigation entry, add a `<Link href="/communities">` in the shell or any view — intentionally not done to respect the “do not modify the global shell” restriction.
- Cover uploads are stored as data URLs in `localStorage` (20 MB cap, downscaled to 1280px).