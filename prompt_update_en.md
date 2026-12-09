# Targeted Refinement Prompt (Post-1-Shot Polish)

Apply the following 5 targeted visual and narrative refinements on top of the existing codebase. **Preserve everything that already works well** (including the unified architectural stage grid alignment, connected Preloader filament + accelerated completion, working `overflow-x: clip` sticky sections, exact `µm` unit casing, zero bottom overscroll on Section 5, and zero console errors):

### 1. Header Visual Cohesion (`src/components/Header.tsx`)
- **Top-left brand mark**: Replace the plain small sans/mono `STRATA` text with a lightweight **`Monoton`** wordmark paired with a minimal `1px` architectural wireframe cube icon so it harmonizes with the site's multi-stripe drafting identity.
- **Top-right language toggle (`繁 / EN`)**: Remove the heavy solid-black filled rectangular box; replace it with a minimalist hairline text toggle (`1px solid #111111` underline on the active language) matching the light wireframe aesthetic.

### 2. Hero Figure-Ground Hierarchy & Sub-heading Placement (`src/three/HeroPrinterGroup.ts`, `src/three/StrataWordmark3D.ts`, `src/App.tsx`)
- **Establish clear line-weight contrast**: Dial back the 3D printer gantry, spool, and build plate lines to lighter architectural graphite (`#8A8A8A`–`#9A9A9A`), while keeping the layer-printed **`STRATA` 3D wordmark in bold `#111111` ink** so the studio name immediately commands visual focus (also refine stroke intersections on `S / R / A` for cleaner legibility).
- **Tighten scale & sub-heading position**: Scale the Hero 3D printer to roughly **80%–85%** and shift it slightly upward so the concise sub-heading sits comfortably right beneath the printer baseplate with balanced whitespace, rather than being pushed down to the bottom viewport edge.

### 3. Emphasize "Printing & Finishing a Cube" Over "Showing a Cube" (`src/three/RubiksCubeAssembly.ts`, `src/three/SandingToolsGroup.ts`, `src/three/StageController.ts`)
- **Section 2 (Slicing) — Active Print-Process Cues**: Do not leave the exploded Rubik's Cube simply floating in empty space. Ground the assembly over a minimal wireframe print bed with build-volume corner reference lines, and add a crisp **horizontal active Z-slice plane / nozzle toolpath contour** tracing each layer as the cubies materialize bottom-to-top in sync with the `PARM` locks.
- **Section 3 (Refining) — Zoom Into Representative Printed Parts**: Instead of showing the entire giant 27-piece cube (which makes the sanding tools look tiny), **zoom in on 1–3 representative printed cubies** (e.g., a corner piece and an edge piece) resting on a ruled workbench mat. Scale up the fine sanding block and needle file proportionally with exact surface-normal offset (zero mesh penetration) so the scene unmistakably communicates boutique manual hand-finishing.

### 4. Section 5 Logo-to-Wordmark Spacing (`src/three/StageController.ts`, `src/three/StrataWordmark3D.ts`)
- Keep the stylized concentric-stripe colored Rubik's Cube Logo, and **increase the horizontal gap between the tilted cube logo and `STRATA`** so the cube's bottom-right corner never overlaps the left edge of the `S`.

### 5. Monochrome Focus States (`src/index.css`, `src/components/LeftNavRail.tsx`)
- Override the browser's default blue focus ring (e.g., when clicking left-rail items like `— 02 SLICING`) with a clean monochrome architectural `:focus-visible` style (`1px solid #111111`, `outline-offset: 2px`).

After applying these updates, run `npm run build` to verify zero TypeScript/Vite errors while maintaining the 30–40s reading-line pacing and 0 console errors.
