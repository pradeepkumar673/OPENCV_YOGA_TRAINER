# UI Reference Map — PC Specs Project → AI Yoga Therapy Coach

> **Reference Source Inspected (Read-Only):** `E:\projects\PC_Spec_project\PC_SPECS_PROJECT`  
> **Rule:** Transfer only presentation, design tokens, layout rhythm, animation timing, and interaction patterns. Replace **all** gaming copy, hardware specs, benchmarks, and business logic with yoga wellness equivalents. Never modify the reference project.

---

## 1. Audited Reference Architecture & Stack (`E:\projects\PC_Spec_project\PC_SPECS_PROJECT`)

- **Monorepo Layout:** `client/` (React 19 + Vite 6 + Tailwind CSS v4 `@tailwindcss/vite`, React Router v7, Zustand, React Hook Form + Zod, Recharts, Lucide React, `motion`), `server/` (Express 5 + Prisma 6 + Zod), `e2e/` (Playwright).
- **Theme Identity:** "Botanical Forest Sanctuary + Aged Parchment + Cherry Blossom + Manga/Sakuga Micro-FX".
- **Fonts Observed (`client/index.html` & `client/src/styles/index.css`):**
  - Display: `'Chakra Petch', 'Space Grotesk', 'Noto Sans Tamil', sans-serif` (`--font-display`)
  - Body / UI Sans: `'Space Grotesk', 'Noto Sans Tamil', system-ui, -apple-system, sans-serif` (`--font-sans`)
  - Anime / Editorial accents: `'Kaushan Script'` (`--font-anime-script`), `'Syne'` (`--font-manga-outline`)
  - Numeric / Tabular: `'JetBrains Mono', ui-monospace, SFMono-Regular, monospace` (`--font-numeric` with `font-variant-numeric: tabular-nums lining-nums`)
  - Tamil script: `'Noto Sans Tamil'` (`--font-tamil`) with `Intl.Segmenter('ta', { granularity: 'grapheme' })` helper in `client/src/theme/tamilCopy.js` so vowel signs never detach.

---

## 2. Exact Design Tokens Observed (`client/src/styles/index.css` & `client/src/theme/tokens.js`)

| Token Name             | Hex / Value | Reference Role                                 | Yoga Coach Equivalent Role                                           |
| :--------------------- | :---------- | :--------------------------------------------- | :------------------------------------------------------------------- |
| `--color-dark-forest`  | `#14231B`   | Primary night-canopy canvas & hero surface     | Primary Sanctuary canvas, hero, camera backdrop & footer             |
| `--color-deep-forest`  | `#203B2B`   | Elevated forest panels & botanical depth       | Elevated therapy cards, active nav pill & session containers         |
| `--color-forest-green` | `#294C36`   | Interactive woodland highlight & active badges | Optimal posture ("green") highlights & primary active controls       |
| `--color-moss-green`   | `#718A5D`   | Organic sage telemetry & verified metrics      | Calm progress badges, secondary muscle cues & verified provenance    |
| `--color-parchment`    | `#F1E8D2`   | Editorial daylight sections & archive panels   | Editorial daylight sections, intake wizard & pose library grid       |
| `--color-aged-paper`   | `#E5D7B9`   | Nested parchment containers & table rules      | Nested assessment cards, sticky header base & PDF report preview     |
| `--color-warm-ivory`   | `#FAF6EC`   | Crisp text on forest & clean cards             | Primary text on dark forest & light parchment cards                  |
| `--color-ink-black`    | `#211F1B`   | Editorial ink typography on parchment          | High-contrast text & comic/editorial borders on parchment            |
| `--color-antique-gold` | `#AA8950`   | Gilded borders, hairline rules & brass accents | Caution/amber posture accents, gilded borders & timer rings          |
| `--color-vermilion`    | `#A94C36`   | Warnings, thermal load & destructive states    | Safety gate blocks, pain spikes, red-flag alerts & stop actions      |
| `--color-blossom-pink` | `#E9A6B7`   | Cherry blossom clusters & focal floral accents | Focus-visible ring (`2.5px`), breath-cue accents & active highlights |
| `--color-soft-petal`   | `#F4C8D2`   | Falling petals & delicate blossom highlights   | Soft restorative highlights & subtle ambient motion                  |

### Surfaces, Borders & Radii

- **Radii:** `--radius-sm: 4px`, `--radius-md: 8px`, `--radius-lg: 14px`
- **Shadows:** `--shadow-forest: 0 18px 42px -16px rgba(10, 18, 13, 0.72)`, `--shadow-parchment: 0 14px 34px -14px rgba(33, 31, 27, 0.24)`
- **Surface utilities:** `.forest-surface`, `.ink-wash-surface`, `.parchment-surface`, `.parchment-card` (`border: 2px solid #211F1B; box-shadow: 5px 6px 0 rgba(170, 137, 80, 0.55)`), `.rpg-panel-border` / `.codex-panel-border`, `.manga-halftone`, `.manga-speedlines`.
- **Accessibility:** Global `:focus-visible` outline (`2.5px solid #E9A6B7`, `outline-offset: 2px`) and `@media (prefers-reduced-motion: reduce)` CSS reset plus `usePrefersReducedMotion()` hook.

---

## 3. Component & Interaction Mapping (Step 03 Target)

| Reference Component / Pattern                                                                  | Observed Implementation                                                                                                                                                             | Yoga Therapy Coach Equivalent                                                                                                                                                                  |
| :--------------------------------------------------------------------------------------------- | :---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `PageShell` (`layout/PageShell.jsx`)                                                           | `flex min-h-screen flex-col bg-[#14231B] text-[#FAF6EC]` wrapping `Navbar`, `main#main-content`, `Footer`                                                                           | `PageShell` with skip-to-content link, sticky/transparent-over-hero Sanctuary `Navbar`, and `Footer`                                                                                           |
| `Navbar` (`layout/Navbar.jsx`)                                                                 | `.nav-torn-paper` parchment header with SVG `TornPaperEdge`, `HeaderSakugaItem` speech-bubble tooltips, quick search, intro replay button, account button, responsive mobile drawer | Sanctuary `Navbar` with Yoga navigation (`Home`, `Pose Library`, `Assessment`, `Session`, `Progress`, `Report`), language toggle (`EN/தமிழ்`), replay intro button, and Account link            |
| `ToriiShrineIntro` (`fx/ToriiShrineIntro.jsx` & `toriiIntroContext.js`)                        | 4-act canvas/artwork intro (`SHRINE_INTRO_CONFIG`), sessionStorage gating (`*_intro_done`), `?intro=1` replay, `prefers-reduced-motion` skip, backend readiness listener            | **Sanctuary Gate Intro** using original yoga/lotus/breath artwork & bilingual Tamil/English welcome (`வணக்கம்` / `WELCOME`) with Skip & reduced-motion support                                   |
| `AnimePageTransitionProvider` (`fx/AnimePageTransition.jsx`)                                   | Intercepts route transitions with `idle → covering → holding → revealing` stages; bypassed in tests & `prefers-reduced-motion`                                                      | Smooth Sanctuary petal/ink page transition wrapper, disabled under `prefers-reduced-motion` & automated tests                                                                                  |
| `HomePage` (`pages/HomePage.jsx`)                                                              | Asymmetric Dark Forest hero (`hero-forest-sanctuary.svg`), left mist mask, `BotanicalHeroBranches`, `MoonlitPetals`, `TamilAsciiRain`, search bar + cards below                     | Yoga Sanctuary hero with assessment/session CTA, quick pose search, live safety disclosure, and featured gentle poses                                                                          |
| `HardwareCard` / `GameCard` (`components/ui/HardwareCard.jsx`)                                 | Light/dark editorial cards with monospace badge, `dl` spec rows, provenance badge, action footer                                                                                    | **`PoseCard`** & **`PlanPoseRow`**: Sanskrit + English/Tamil name, difficulty/review badge, target muscles, duration, condition suitability tags                                               |
| `Button` (`components/ui/Button.jsx`)                                                          | Variants: `primary`, `secondary`, `outline`, `outline-light`, `text`, `destructive`; loading spinner; `SakugaFX` press/click feedback                                               | Same editorial `Button` variants & sizes (`sm`/`md`/`lg`), adapted with safe reduced-motion fallbacks                                                                                          |
| `RPGStatPanel` / `FantasyChart` (`components/ui/`)                                             | Gilded panel border & Recharts integration using `--chart-1..5`                                                                                                                     | **`WellnessStatPanel`** & **`TrendChart`** for pain trends, form scores, and consistency streaks                                                                                               |
| `Footer` (`layout/Footer.jsx`)                                                                 | Deep forest `#14231B`, botanical branches, interactive grass, links, disclosure, MIT-licensed `sakuga-vfx` / `SlideToDetonate`                                                      | Deep forest `Footer` with botanical branches, clear **Non-Diagnostic Wellness Prototype** disclosure, privacy/safety links, and Tamil/English links (gaming/commander/detonation copy removed) |
| `Toast`, `Dialog`, `Skeleton`, `EmptyState`, `ErrorState`, `Alert`, `Badge`, `Tabs`, `Tooltip` | Accessible Tailwind + Lucide primitives                                                                                                                                             | Rebuilt cleanly in TypeScript (`frontend/src/components/ui/`) with WCAG keyboard & ARIA support                                                                                                |

---

## 4. Asset & Licensing Discipline

- **MIT-licensed code/patterns** (e.g., `sakuga-vfx` vendor scripts if adopted in Step 03) must retain their `LICENSE` file and attribution.
- **Personal / gaming brand assets** in the reference project (`commander-crest-logo.png`, `ToriiShrineArtwork.jsx` personal commander strings, `SocialPreviewDock` personal social links, `SlideToDetonate` comic blast) are **not** copied verbatim; Step 03 creates original yoga/botanical/Sanctuary SVG artwork (`frontend/src/assets/sanctuary/`) and yoga-domain copy.

---

## 5. Visual Regression & Screenshot Capture (Step 03 Baseline)

Run the Playwright visual suite to capture desktop (`1440×900`), tablet (`768×1024`), and mobile (`390×844`) views across the intro, landing page, design codex, and mobile drawer:

```bash
npm run test:e2e
```

Screenshots are written to `test-results/step03-screenshots/` (`01-intro-desktop.png`, `02-landing-desktop.png`, `03-codex-desktop.png`, `04-landing-tablet.png`, `05-mobile-drawer.png`).

---

## 6. Step 13 Reference Fidelity, Accessibility (WCAG 2.2 AA) & Offline UX Audit

- **Token & Surface Parity:** Preserved exact Botanical Forest (`#14231B`, `#203B2B`, `#294C36`), Parchment (`#F1E8D2`, `#FAF6EC`, `#E5D7B9`), Gold (`#AA8950`), Vermilion (`#A94C36`), and Blossom Focus (`#E9A6B7`) tokens across all 13 implemented routes (`Home`, `Pose Library`, `Assessment`, `Planner`, `Session`, `Dashboard`, `History`, `History/:id`, `Report`, `Settings`, `Onboarding`, `SignIn`, `Codex`) without any leftover gaming/commander/hardware copy.
- **Accessibility Controls & Documented Exceptions:**
  - **Keyboard & Focus:** Skip-to-main link first in Tab order; `Dialog` traps focus initialization cleanly without stealing focus on state re-render (`onCloseRef`), dismisses on `Escape`, and restores prior trigger focus.
  - **Screen-Reader & Motion Alternatives:** Interactive Muscle Anatomy SVG provides a **Text List View** (`prefers-reduced-motion` auto-default); Dashboard Recharts visualizations include explicit **View Table** toggles (`<thead>/<tbody>` tabular data).
  - **Known Exception:** Native OS Tamil TTS voice availability depends on browser/platform speech packs; when absent, spoken cues fall back transparently to visible English/Tamil on-screen captions without silent failure.
- **Mobile & Offline Resilience:** On mobile (`390×844`), `/session` uses `Camera Only` / `Muscle Map` / `Combined View` tabs while keeping safety-stop & session player controls continuously pinned above; `PageShell` surfaces browser offline transitions cleanly, and `CameraPoseStage` retains unsynced session completion drafts locally with one-click **Retry Server Sync**.
