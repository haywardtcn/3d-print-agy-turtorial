# STRATA — 3D Print Craft Studio Interactive Showcase

An interactive architectural-sketch & precision-wireframe web experience built for **STRATA**, a boutique 3D printing studio specializing in custom small 3D products.

This repository also serves as a practical **prompt-engineering tutorial** demonstrating how to escape generic "AI-generated website" tropes using a disciplined 1-shot specification prompt followed by a targeted visual-refinement pass.

---

## How It Works

### 1. Visual Direction & Design System
- **Architectural Sketch & Precision Wireframe**: Ultra-fine drafting lines (`0.5px–1px`), generous negative space (`50%+`), and a **mathematically unified 3D perspective stage grid** where the vertical back-wall grid and horizontal floor grid align line-for-line along the horizon seam.
- **Monochrome + Selective Color**: Sections 1–3 remain strictly monochrome (paper white `#FAFAFA`, drafting ink `#111111`, graphite `#404040` / `#8A8A8A`, and grounded contact shadows). Full Rubik's Cube colors are held back until **Section 4 (Assembled)** and carried into the stylized **Section 5 Logo** as the sole color focal point.
- **Typography**: Designated display font **`Monoton`** (chosen because its parallel multi-stripe letterforms echo 3D-printed layer lines), paired with **`IBM Plex Mono`** (`tabular-nums`) and **`Noto Sans TC`** for high-contrast (`≥ 4.5:1`) bilingual (`繁 / EN`) parameter readouts and UI controls.

### 2. Five-Section Storytelling Flow (30–40s Reading Line)
1. **Preloader (`src/components/Preloader.tsx`, `src/data/preloaderLottie.ts`)**
   - Full-screen local Bodymovin/Lottie vector animation rendered via `lottie-web`.
   - A desktop 3D printer spins its filament spool with a dynamically connected filament line feeding into the moving print head while layer-printing a 3D `"LOADING"` wordmark. Once fonts and WebGL assets are ready, playback accelerates smoothly to complete the wordmark before unveiling the Hero.
2. **Section 1 — Hero: Model Preparation (`src/three/HeroPrinterGroup.ts`, `src/three/StrataWordmark3D.ts`)**
   - Open single-stage composition (no two-column split). The wireframe desktop printer frame recedes in lighter graphite lines while the bold `#111111` 3D **`STRATA`** wordmark is printed layer by layer on the build plate.
3. **Section 2 — Slicing & Parameter Setup (`src/three/RubiksCubeAssembly.ts`, `src/components/RollingParamRow.tsx`)**
   - Pinned inside a `100vh` sticky stage (`overflow-x: clip` on `html`/`body` ensures `position: sticky` works cleanly). Five engineering parameters (`80 µm` layer height, wall loops, gyroid infill, nozzle temperature, 27 sub-parts) fade in with rolling-number locks while an exploded, micro-gapped Rubik's Cube builds up on a framed print bed.
4. **Section 3 — Manual Refining (`src/three/SandingToolsGroup.ts`)**
   - Zooms into representative printed cubies resting on a ruled workbench mat. Tool-only animation (sanding block and needle file — no human hands) glides tangentially along the outer surfaces with zero mesh penetration, communicating boutique hand-finishing while surface roughness refines (`Ra` in exact `µm` casing).
5. **Section 4 — Assembled Interactive Rubik's Cube (`src/three/RubiksCubeAssembly.ts`, `src/three/StageController.ts`)**
   - Finished components drop into place and reveal full Rubik's Cube colors for the first time. Users can click and drag cube faces to twist individual layers up, down, left, and right, drag whitespace to orbit, or use the **Scramble** and **Reset** controls.
6. **Section 5 — Stylized Logo & Laser-Printed Contact (`src/App.tsx`, `src/three/StageController.ts`)**
   - The cube transitions into a concentric-stripe colored 3D logo harmonized with `Monoton`, paired with the sliding 3D `STRATA` wordmark, laser-printed `CONTACT US`, and a click-to-copy email button — anchored flush at the bottom of the page with zero dead overscroll.

---

## Architecture & Project Structure

```text
.
├── prompt_en.md            # 1-shot base specification prompt (English)
├── prompt_zh.md            # 1-shot base specification prompt (Traditional Chinese)
├── prompt_update_en.md     # Targeted 5-point post-1-shot polish prompt (English)
├── prompt_update_zh.md     # Targeted 5-point post-1-shot polish prompt (Traditional Chinese)
├── index.html              # Monoton / IBM Plex Mono / Noto Sans TC fonts & inline SVG favicon
├── src/
│   ├── App.tsx             # 5-section layout, bilingual state, scroll choreography, copy action
│   ├── index.css           # Tailwind base, overflow-x: clip, monochrome :focus-visible
│   ├── components/
│   │   ├── Header.tsx          # Minimal top bar (wireframe cube + Monoton STRATA, hairline 繁 / EN)
│   │   ├── LeftNavRail.tsx     # Single-source 01–05 index (active shows title, inactive on hover)
│   │   ├── Preloader.tsx       # Full-screen Lottie preloader with accelerated completion
│   │   └── RollingParamRow.tsx # Tabular-nums rolling parameter readout
│   ├── data/
│   │   ├── copy.ts             # Traditional Chinese & English copy dictionary
│   │   └── preloaderLottie.ts  # Locally authored Bodymovin v5.7+ JSON animation
│   └── three/
│       ├── StageController.ts      # Unified WebGL renderer, camera choreography & ScrollTrigger sync
│       ├── UnifiedStageGrid.ts     # Horizon-aligned vertical wall + perspective floor grid
│       ├── HeroPrinterGroup.ts     # Wireframe desktop 3D printer & animated nozzle
│       ├── StrataWordmark3D.ts     # Multi-stripe 3D extruded STRATA wordmark
│       ├── RubiksCubeAssembly.ts   # Exploded slicing, gravity assembly & playable 3×3 Rubik's Cube
│       └── SandingToolsGroup.ts    # Surface-offset sanding block & needle file on ruled workbench
└── package.json
```

---

## Prompt Engineering Workflow (Tutorial Guide)

This project was produced using a **two-stage prompt workflow** included in the repository:

1. **Stage 1 — Hardened 1-Shot Generation** ([`prompt_en.md`](./prompt_en.md) / [`prompt_zh.md`](./prompt_zh.md))
   - Defines the exact visual language (Architectural Sketch & Precision Wireframe), typography (`Monoton`), selective color timing, 30–40s pacing budget, and explicit engineering guardrails (e.g., `overflow-x: clip` instead of `overflow-x: hidden`, unified stage grid alignment, WCAG AA contrast, exact `µm` unit casing, and single-source navigation numbering).
2. **Stage 2 — Targeted Visual Refinement** ([`prompt_update_en.md`](./prompt_update_en.md) / [`prompt_update_zh.md`](./prompt_update_zh.md))
   - After inspecting the live 1-shot build in a browser, a concise 5-point refinement prompt upgrades header cohesion, Hero figure-ground contrast, print-process storytelling in Sections 2–3, Section 5 logo spacing, and monochrome focus rings without breaking working functionality.

---

## Tech Stack

- **Framework**: React 18 + Vite 6 + TypeScript + Tailwind CSS
- **3D Engine**: Vanilla `three` (no external `.glb` assets)
- **Vector Preloader**: `lottie-web` (local Bodymovin JSON)
- **Scroll & Motion**: `lenis` + `gsap` (`ScrollTrigger`)
- **Icons**: `iconoir-react`

---

## Getting Started

```bash
# Install dependencies
npm install

# Start the local development server
npm run dev

# Type-check and build for production
npm run build

# Preview the production build locally
npm run preview
```
