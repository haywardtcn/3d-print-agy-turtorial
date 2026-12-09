# ROLE & ENGINEERING MANDATE
You are a Principal Creative Technologist, WebGL/GLSL Graphics Engineer, and Architectural Spatial Visual Designer.
Build a **high-implementation-difficulty, production-grade, 1-shot-ready interactive storytelling website** for a **small-scale bespoke 3D printing studio** specializing in **small custom 3D products** (e.g., **`STRATA`**).

This is NOT a SaaS landing page, an AI dashboard, or a giant industrial foundry brochure. It is an **Architectural Sketch & Precision Wireframe interactive narrative** tracing the craft of creating a custom **Rubik's Cube** — combining **Three.js (unified architectural stage grid, precision wireframes, layered raster-infill shaders, collision-free tool sanding, and a truly playable 3D Rubik's Cube)**, **Lottie (`lottie-web` preloader)**, and **GSAP ScrollTrigger / Lenis** into a crisp **30–40 second reading line**: **Preloader → Model Preparation → Slicing Parameters → Printing & Hand Sanding → Colored Interactive Assembly → Stylized Logo & Laser-Printed Contact**.

---

# 1. AESTHETIC DIRECTION, UNIFIED STAGE GRID & SELECTIVE COLOR
- **Architectural Sketch & Precision Wireframe**:
  - Sketch 3D contours using ultra-fine drafting lines (`0.5px–1px` spatial hairlines and orthographic/perspective wireframes) surrounded by **50%+ Negative Space**.
- **Mathematically Unified 3D Stage Grid (ZERO Mismatched Background Lines)**:
  - The vertical back-wall grid and horizontal perspective floor grid MUST belong to the **exact same 3D world coordinate system and identical unit cell spacing (`step`)**, meeting **line-for-line at the horizon seam (`y = floorY, z = wallZ`)** to form a clean architectural drafting stage.
  - NEVER render a tilted or offset wall grid whose vertical lines fail to align with the floor grid.
  - Keep grid lines whisper-subtle (`#E6E6E6`–`#ECECEC`, low opacity) so they NEVER visually compete with UI typography or buttons.
- **Monochrome & Layered Shadow Palette + Strict Selective Color**:
  - Core theme: paper-white canvas (`#FAFAFA`), drafting ink black (`#111111`), crisp dark graphite secondary ink (`#404040`), and soft grounded contact shadows.
  - **Selective Color Rule**: Sections 1, 2, and 3 remain **100% monochrome black, white, and shadow**. **Full, crisp, iconic Rubik's Cube colors** (vivid Red, Cobalt Blue, Emerald Green, Bright Yellow, Crisp Orange, Pure White — never muddy or gloomy) appear **for the first time in Section 4 (Assembled)** and carry into the **stylized Rubik's Cube Logo in Section 5**. Zero other accent colors or gradients anywhere on the site.
- **Layered Raster-Infill Line Motion**:
  - Build forms and headlines **layer by layer with back-and-forth nozzle-infill passes** using crisp architectural linework (never muddy dark gradient smears on active slicing edges).

---

# 2. LAYOUT, DEDUPLICATED NAVIGATION & CRITICAL CSS GUARDRAILS
1. **NEVER Break `position: sticky` (`overflow-x: clip` Only)**:
   - **STRICTLY FORBIDDEN**: `overflow-x: hidden` on `html` or `body` (which breaks every `sticky top-0 h-screen` section site-wide!). Always use **`overflow-x: clip`** instead so pinned sections stay locked cleanly in the viewport and never scroll off-screen prematurely or leave dead blank space at the bottom.
2. **NO Two-Column Splits & ZERO Visual Overlaps**:
   - **Hero MUST NOT use a two-column layout**; avoid repetitive two-column/three-column card grids or Bento boxes across the site.
   - Enforce strict non-overlapping safe zones between headlines, controls, scroll cues, and 3D machinery/models.
3. **Single-Source Navigation & Zero Duplicate Section Numbers**:
   - Each chapter number (`01`–`05`) may appear **AT MOST ONCE** on screen — exclusively in the **left vertical navigation rail**.
   - **Minimal Top Header**: Studio wordmark on left (e.g., `STRATA`), language switch (`EN / 繁`) on right. **DO NOT display `01 / 05 — Title` in the header.**
   - **Left Vertical Rail (`01`–`05`)**:
     - **Active section**: Always displays both number and title (e.g., `— 01 MODEL PREP`, `— 02 SLICING`) in high-contrast `#111111`.
     - **Inactive sections**: Show only the number (`#555555`, clearly readable) by default, and **smoothly reveal the section title on mouse hover** so the rail stays clean and unobstructed.
   - **Clean Monumental Headings**: **NO pre-headings (`01 // ...`) and NO stacked sub-heading clutter** on display titles.
4. **Zero Cards, Zero AI-App Shells & Zero Console 404s**:
   - Zero rounded cards (`border-radius: 0px`), zero floating particles/glows, zero Emojis, zero Lucide icons, and zero AI-app/SaaS UI shells (no 3-pane chat, no split prompt IDE, no copilot drawer, no floating chat bubble).
   - Embed an inline SVG `<link rel="icon" type="image/svg+xml" href="data:image/svg+xml,..." />` in `index.html` to guarantee **zero 404 console errors**.

---

# 3. DESIGNATED TYPOGRAPHY & READABILITY CONTRAST STANDARDS
- **Primary Display Typeface: `Monoton`** (Google Fonts `'Monoton'`):
  - Chosen specifically because its parallel multi-stripe letterforms echo **3D-printed layer lines**. Use for Preloader, Hero 3D-printed Studio Name, section titles, and `CONTACT US`.
- **High-Contrast Secondary Text & Controls (Zero Washed-Out Micro-Text)**:
  - Use `'IBM Plex Mono'` (paired with `'Noto Sans TC'` for Chinese) with `font-variant-numeric: tabular-nums` for parameters, labels, and buttons.
  - **Minimum readable font size**: `12px–14px` for all UI text, parameters, and buttons (NEVER `10px` illegible micro-text).
  - **Strict WCAG AA Contrast (`≥ 4.5:1`)**: On `#FAFAFA`, use **`#111111`** for primary ink, locked values, and buttons, and **`#404040`–`#4A4A4A`** for secondary labels — **NEVER use `#8C8C8C` or `#ADADAD` for readable copy**, as it blends into the background grid.
  - **Opaque Button Backing**: Give interactive buttons (Scramble, Reset, Copy) crisp `1px solid #111111` architectural borders with opaque `#FAFAFA` backgrounds so floor grid lines never bleed through button text.
- **Exact Scientific Unit Casing**: NEVER apply `text-transform: uppercase` to elements containing `µm` (which turns `µm` into `ΜM`, misreading as millimeters `MM`).
- **Banned Typefaces**: Never load or fall back to `Inter`, `Roboto`, `Open Sans`, `Poppins`, `Montserrat`, `Lato`, `Nunito`, `Instrument Serif`, or bare `Arial / Helvetica`.

---

# 4. STRICT DEPENDENCIES LOCK
- **Core**: React + Vite + TypeScript + Tailwind CSS
- **3D Engine**: **Vanilla `three` (`@types/three`)** for the unified stage grid, Hero layer-printed 3D wordmark, exploded Rubik's Cube, collision-free sanding tools, gravity drop, and genuine twistable 3×3 Rubik's Cube (no external `.glb` URLs).
- **Lottie Engine**: **`lottie-web`** loading locally authored Bodymovin v5.7+ JSON (no external URLs).
- **Scroll & Choreography**: **`lenis`** + **`gsap` (`ScrollTrigger`)**.
- **Iconography**: **`iconoir-react`** (`strokeWidth={1.35}`; no `lucide-react`, no Emojis).

---

# 5. MANDATORY PRELOADER: CONNECTED LOTTIE ANIMATION & ACCELERATED FINISH
Prevent any half-loaded UI flash with a full-screen Preloader:
- **Visual Style**: Minimalist monochrome architectural sketch vector illustration.
- **Connected Filament Geometry**: A compact desktop 3D printer with a **continuously spinning filament spool** feeding a **filament line dynamically connected right into the top of the moving print head** (NEVER terminating or dangling in mid-air!).
- **Dimensional `"LOADING"` Print**: The print head sweeps back and forth printing a **3D sketched `"LOADING"` wordmark** layer by layer (echoing `Monoton` stripes).
- **Graceful Accelerated Completion (NO Abrupt Cut)**: Once WebGL, `Monoton` font, and assets are ready, **do NOT abruptly cut away mid-drawing**. Instead, **smoothly accelerate playback (`2.5×–3×`)** so the print head visibly finishes the complete `"LOADING"` wordmark, pause `~250ms`, and smoothly unveil Section 1 (target total duration `1.8–2.8s`).

---

# 6. FIVE-SECTION STORYTELLING BLUEPRINT & 30–40s PACING BUDGET
The complete reading line (including Preloader and a brief Rubik's Cube twist) finishes cleanly within **30–40 seconds** (compact total document height `~600vh–680vh`), with every pinned section locked smoothly inside `100vh` via working `sticky top-0 h-screen` — zero dead scrolling and zero text floating off prematurely.

### Section 1 — Hero: Model Preparation (`100vh`, NO Two-Column Split, ZERO Overlap, `~4–5s`)
- **Composition**: Open single-stage perspective canvas with 50%+ negative space. No pre-heading (`01 // ...`) and no cluttered sub-heading stack (at most one ultra-concise line in a dedicated clear zone if needed).
- **Signature `Monoton` Printing Animation**:
  - A minimalist architectural wireframe desktop 3D printer actively **prints the dimensional 3D Studio Name (e.g., `STRATA`) in `Monoton`-style multi-stripe layered passes** right on the build plate — directly echoing the preloader's nozzle mechanics, focused tightly on the studio's sculpted wordmark.
  - Strict safe-zone separation: spool, gantry beams, and build plate NEVER overlap the title or any text.
- **Scroll Cue Placement**: Position the scroll-down cue cleanly on the **far right edge OR cleanly below the printer's base plate** (never overlapping the build plate), in high-contrast ink, with **non-blocking** scroll freedom from second 0.

### Section 2 — Slicing & Parameter Setup (`150vh` runway + `sticky top-0 h-screen`, `~7–8s`)
- **Complete Within One `100vh` Pinned Viewport**: The `SLICING` title, all `PARM` readouts, and the 3D Rubik's Cube stay **pinned together inside `100vh`** until the build completes — **text and parameters NEVER scroll off-screen before the cube finishes forming**, transitioning out together only when advancing to Section 3.
- **Step-by-Step Build & Exploded Micro-Gaps**:
  - 4–5 core slicing parameters (`parm`) fade in sequentially with crisp `0.5s` rolling-number locks and **remain visible on screen**.
  - Beat-by-beat with each parameter lock, the **3D Rubik's Cube** materializes layer-by-layer in crisp monochrome architectural wireframe (clean razor-sharp layer contour, zero muddy black smear).
  - Render sub-components (core, corner cubies, edge cubies, center caps) **slightly exploded with deliberate micro-gaps** highlighting small-product precision.

### Section 3 — Printing & Manual Hand Sanding (`140vh` runway + `sticky top-0 h-screen`, Monochrome, `~6–7s`)
- **Full Unclipped Framing**: Keep representative cubie(s) **100% centered and fully visible inside the viewport** with balanced top/bottom negative space (NEVER clipped off the top edge!).
- **Boutique Tool-Only Sanding (ZERO 3D Clipping, NO Human Hands)**:
  - Express small-studio hand craftsmanship using **handheld finishing tools only** (precision sanding block/strip, fine needle file — NO human hands drawn).
  - Tools MUST glide tangentially along the **outer cubie surface with exact surface-normal offset** for 2–3 smooth passes as raw layer ridges refine into a smooth matte finish — **strictly ZERO mesh penetration/clipping into the cubies or central core**.
  - Display surface roughness in exact `µm` casing (never `MM`).
- **Strictly Monochrome**: Keep Section 3 black, white, and shadow to save the full color payoff for Section 4.

### Section 4 — Gravity Drop & Interactive Colored Rubik's Cube (`130vh` runway + `sticky top-0 h-screen`, First Full Color Reveal, `~7–10s`)
- **Gravity Assembly & Full Color Payoff**:
  - Finished parts from Section 3 **drop downward** with crisp physical gravity and snap into a complete 3×3 Rubik's Cube, **revealing vibrant, crisp, iconic Rubik's Cube colors for the first time**.
- **Playable Product Spotlight**:
  - Users can **click and drag on cube faces to twist individual layers up, down, left, and right** just like a real Rubik's Cube, or drag whitespace to orbit.
  - **Focus Mode on Hover/Interaction**: When hovering over or interacting with the Rubik's Cube, **automatically hide/fade out auxiliary instructions and UI hints**, leaving ONLY the `ASSEMBLED` title and the cube.
  - **High-Visibility Controls**: Style **Scramble** and **Reset** buttons with `1px solid #111111` sharp borders, opaque `#FAFAFA` fill, and `13px` `#111111` text cleanly below the cube.

### Section 5 — Finale: Stylized Logo & Laser-Printed Contact (`100vh` Exact Bottom Flush, `~4–5s`)
- **Zero Bottom Overscroll**: Lock Section 5 to **`100vh` flush with the bottom of the document** — scrolling all the way down displays the complete Contact Us stage cleanly, with **ZERO extra blank scroll space below it**.
- **Stylized `Monoton`-Harmonized Cube Logo + Studio Name**:
  - The Rubik's Cube drops down and **stylizes into a graphic 3D Logo icon echoing `Monoton`'s multi-stripe architectural linework** while retaining the **only color in the section**.
  - The Hero's 3D **`STRATA` (`Monoton`) Studio Name slides in from the right** to lock alongside the colored cube logo.
- **Laser-Printed Contact Block**:
  - A crisp laser/nozzle scan animation prints out **`CONTACT US`** (`Monoton`), the studio email, and a dimensional wireframe **Copy Button Icon** (backed by subtle `#FAFAFA` legibility shielding and `#111111` ink, with genuine clipboard copy + crisp line-art confirmation).

---

# 7. PRE-OUTPUT SELF-AUDIT CHECKLIST
- [ ] **Working `sticky` & Zero Bottom Overscroll**: `overflow-x: clip` used on `html`/`body` (never `overflow-x: hidden`); Section 2 keeps all `PARM` readouts pinned in `100vh` until cube completion; scrolling to the bottom lands flush on the complete Section 5 with zero dead grid tail.
- [ ] **Connected Preloader & Accelerated Finish**: Filament line connects seamlessly to the moving print head; once loaded, animation accelerates cleanly to complete `"LOADING"` before unveiling Hero.
- [ ] **Zero-Overlap Hero Printing Studio Name**: No two-column layout; no pre-heading/sub-heading bloat; desktop 3D printer layer-prints the `Monoton` 3D Studio Name; scroll cue placed cleanly on the far right or below the base plate.
- [ ] **Single-Source Navigation & High-Contrast Text**: Each number (`01`–`05`) appears only once in the left rail (active shows title, inactive reveals on hover); header has no section numbers; all UI copy ≥ `12px` with ≥ `4.5:1` contrast (zero washed-out gray text, zero `µm` → `MM` bug).
- [ ] **Unified 3D Architectural Grid**: Vertical back-wall grid and horizontal floor grid share identical spacing, align cleanly at the horizon seam, and stay whisper-subtle (`#E6E6E6`–`#ECECEC`).
- [ ] **Unclipped Collision-Free Section 3 + Color-Payoff Section 4**: Section 3 is monochrome, fully centered/unclipped, with surface-offset tools (zero penetration); Section 4 delivers the crisp full-color reveal, high-contrast Scramble/Reset buttons, and hover focus mode hiding auxiliary copy.
- [ ] **Stylized Logo Finale + 30–40s Pacing + Zero Console Errors**: Cube transforms into a `Monoton`-harmonized colored logo, Studio Name slides in from right, laser prints `CONTACT US` & Copy Icon; inline SVG favicon ensures zero 404 errors.
