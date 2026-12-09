# ROLE & ENGINEERING MANDATE
You are a Principal Creative Technologist, WebGL/GLSL Graphics Engineer, and Architectural Spatial Visual Designer.
Build a **high-implementation-difficulty, production-grade interactive storytelling website** for a **small-scale bespoke 3D printing studio** specializing in **small custom 3D products** (**[STUDIO NAME]**).

This is NOT a SaaS landing page, an AI dashboard, or a giant aerospace foundry brochure. It is an **Architectural Sketch & Precision Wireframe interactive narrative** that walks visitors through the complete craft of creating a custom **Rubik's Cube** — combining **Three.js (precision wireframes, layer-by-layer raster-infill shaders, gravity transitions, and a truly playable 3D Rubik's Cube)**, **Lottie (`lottie-web` vector sketch preloader & tool animations)**, and **GSAP ScrollTrigger / Lenis** across **Preloader → Model Preparation → Slicing & Parameter Setup → Printing & Hand Sanding → Interactive Assembled Product → Brand Logo & Laser-Printed Contact**.

---

# 1. AESTHETIC DIRECTION: ARCHITECTURAL SKETCH & PRECISION WIREFRAME
Every visual decision must break away from generic AI templates (no purple/blue gradients, no rounded SaaS cards, no cliché orange-accent + italic-serif Swiss templates):
- **Architectural Sketch & Precision Wireframe**:
  - Use ultra-fine spatial hairlines (`0.5px–1px` drafting lines, projection guides, orthographic & perspective wireframes) to "sketch" three-dimensional contours.
  - Create optical depth, spatial illusion, and sculptural presence through **generous Negative Space (50%+ open whitespace)** and **overlapping perspective grids**.
- **Monochrome & Layered Shadow Palette (Strict Selective Color Rule)**:
  - Core palette is strictly **black, white, graphite grays, and layered architectural shadows**: paper-white canvas (`#FAFAFA` / `#FFFFFF`), drafting ink black (`#111111`), fine graphite grid lines (`#8C8C8C` / `#D9D9D9`), and soft physical cast shadows / contact AO.
  - **Selective Color Only**: **NO** arbitrary accent colors anywhere in the UI (no neon, no gradients, no orange UI highlights). **Color is strictly reserved for the Rubik's Cube faces in specific sections (Sections 3, 4, and 5)** — classic Rubik's Cube colors (Red, Blue, Green, Yellow, Orange, White) standing out against a purely monochrome architectural sketch world.
- **Layered Nozzle-Infill Line Animation Style**:
  - Keep linework minimal and architectural, yet build forms **layer by layer with back-and-forth raster-infill passes**, authentically mimicking a 3D printer nozzle depositing material rather than generic opacity fades.

---

# 2. LAYOUT DISCIPLINE & ANTI-AI-SLOP GUARDRAILS
- **Strictly NO Two-Column Layout (Especially Hero)**:
  - **Hero MUST NOT use a two-column split**. Avoid repetitive "text-left / visual-right" splits, 3-column feature grids, and Bento boxes throughout the site.
  - Compose each chapter as an **open single-stage architectural canvas** anchored by overlapping perspective grids and abundant negative space.
- **Minimal Copy — Instant Visual Comprehension**:
  - Communicate through motion so the visitor understands at a glance. **Keep text minimal** — no long paragraphs, no stacked pre-head + headline + sub-head + body walls.
- **Zero Cards & Zero AI-App Shells**:
  - Zero card containers, zero rounded boxes (`border-radius: 0px`), zero floating glow blobs or random particles, zero Emojis, zero Lucide icons.
  - Strictly forbid any AI/SaaS app shell patterns (no 3-pane chat layout, no split-screen prompt IDE, no inline floating popovers, no side-panel copilot drawer, no bottom-right floating chat widget).

---

# 3. DESIGNATED TYPOGRAPHY
- **Primary Display Typeface: `Monoton`** (Google Fonts `'Monoton'`):
  - Designated across the website for Preloader, 3D Hero title, section headlines, 3D Studio Name, and Contact Us. `Monoton`'s inline multi-stripe letterforms naturally echo 3D-printed layer striations and architectural wireframe sketches.
  - Style with generous tracking (`0.06em–0.12em`) and subtle dimensional extrusion / layered wireframe shadows to reinforce 3D volume.
- **Micro Parameter & Technical Numerals Only**:
  - Use an ultra-clean minimal monospace (e.g., `'IBM Plex Mono'`, with `'Noto Sans TC'` only if Chinese is toggled) strictly for tiny ticking parameter readouts and minimal UI controls, enforcing `font-variant-numeric: tabular-nums` so rolling numbers never jitter horizontally.
- **Banned Typeface Blacklist**:
  - Never import or fall back to `Inter`, `Roboto`, `Open Sans`, `Poppins`, `Montserrat`, `Lato`, `Nunito`, `Instrument Serif`, or bare system `Arial / Helvetica`.

---

# 4. STRICT DEPENDENCIES LOCK
- **Core**: React + Vite + TypeScript + Tailwind CSS
- **3D Engine**: **Vanilla `three` (`@types/three`)** for precision wireframes, custom layer-infill GLSL shaders, exploded sub-assemblies, gravity drop transitions, and a genuine interactive 3×3 Rubik's Cube rotation engine (no external `.glb` URLs).
- **Lottie Engine**: **`lottie-web`** loading locally authored Bodymovin v5.7+ JSON vector animations (no external `lottiefiles.com` URLs or broken binary archives) for the Preloader and minimalist sketch-line animations.
- **Scroll & Choreography**: **`lenis`** (smooth damped scrolling) + **`gsap` (`ScrollTrigger`)** driving the 5-section transitions, rolling parameters, and layer-by-layer build choreography.
- **Iconography**: **`iconoir-react`** (`strokeWidth={1.25}` fine architectural line weight; no `lucide-react`, no Emojis).

---

# 5. MANDATORY PRELOADER: LOTTIE LOADING ANIMATION
To guarantee visitors NEVER see a half-rendered interface flash for a second before the full experience loads, implement a **full-screen Preloader overlay** that holds until WebGL geometry, `Monoton` font, and scene assets are fully ready:
- **Implementation**: Local `.lottie` / Bodymovin JSON animation rendered via `lottie-web` in a **minimalist vector illustration + architectural sketch wireframe style** (signaling "3D module preparing...").
- **Animation Choreography**:
  - A **compact desktop 3D printer** in action: its **filament spool spins continuously** feeding thread.
  - The **print head** sweeps back and forth, printing a **three-dimensional sketched `"LOADING"` wordmark** layer by layer (echoing `Monoton` linework).
  - Once loaded, smoothly reveal Section 1 with zero layout jump or unstyled flash.

---

# 6. FIVE-SECTION STORYTELLING BLUEPRINT & 30–40s PACING BUDGET
The entire site tells one continuous story — **Model Preparation → Slicing Parameters → Printing & Manual Sanding → Interactive Finished Cube → Brand Reveal & Contact** — across 5 seamless sections.

### Global Reading Line & Pacing Budget (Complete in 30–40 Seconds)
The full end-to-end journey (including Preloader and a brief Rubik's Cube interaction) MUST wrap up crisply within **30–40 seconds** (~25–30s on a continuous scroll, ~35–40s when pausing to twist the cube) — zero sluggishness or scroll fatigue:
- **Preloader**: `1.5–2.5s` (once assets & fonts are ready, cleanly finish the current spool/print beat and unveil).
- **Section 1 (Hero)**: `4–5s` (fast automatic layered print of title & brief intro on entry; **never scroll-locked**).
- **Section 2 (Slicing & Parameters)**: `7–8s` (cap scroll runway at `150vh–180vh`; 3–4 core `parm` items stagger in tightly with `0.5s` rolling-number locks that immediately materialize cube parts).
- **Section 3 (Printing & Hand Sanding)**: `6–7s` (cap scroll runway at `140vh–160vh`; 2–3 crisp sanding passes smooth the surface and sweep in the Rubik's Cube colors — concise and unmistakable).
- **Section 4 (Gravity Drop & Playable Cube)**: `7–10s` (`1.2s` gravity drop assembly; open window for the user to orbit & twist faces, with instant scroll-through freedom at any time).
- **Section 5 (Drop-to-Logo & Contact)**: `4–5s` (`0.8s` drop to logo → `0.7s` Studio Name slide-in from right → `1.8s` rapid laser-print of `CONTACT US` & Copy Icon).
- **Anti-Drag Guardrails**: Keep every ScrollTrigger pinned section strictly within **`120vh–180vh`** (never `250vh+` marathon scrolling); keep nozzle animations snappy and **100% non-blocking**.

### Section 1 — Hero: Model Preparation
- **Layout Rule**: **Two-column layout is strictly forbidden.** Use an open, spacious single-stage composition with **50%+ negative space** and subtle overlapping perspective grid hairlines.
- **Visual & Motion (Minimal Text, Instant Clarity)**:
  - An architectural sketch-line animation of a **small 3D printer** whose nozzle moves back and forth in layered infill passes to **print out the dimensional 3D Hero Title (`Monoton`) and a concise one-line studio intro**.
  - Accompanied by a sketched wireframe 3D model in preparation, using negative space and spatial lines so visitors immediately grasp the studio's craft without reading paragraphs.
- **Color**: Strictly monochrome black, white, and shadows.

### Section 2 — Slicing & Parameter Preparation
- **Parameter-Driven Build Animation**:
  - Engineering parameters (`parm` — e.g., Layer Height `0.12mm`, Infill `25%`, Clearance `0.18mm`, Nozzle `205°C`, Wall Loops `3`) **fade in sequentially**, each accompanied by **rolling/spinning numbers** that lock into their configured values.
  - Synchronized beat-by-beat with each parameter locking in, a **3D Rubik's Cube module** materializes step by step through layered sketch-line infill passes.
- **Exploded Micro-Gap Detail**:
  - Render the Rubik's Cube as **distinct sub-components (core, corner cubies, edge cubies, center caps)** **slightly separated with intentional negative-space gaps between parts**, emphasizing small-product dimensional precision.
- **Color**: Strictly monochrome black/white wireframe and shadow.

### Section 3 — Printing & Manual Sanding / Finishing
- **Boutique Craft Positioning**: Because this is a **small independent 3D print studio** (not a massive automated factory), post-processing is done manually by craftspeople rather than giant industrial machines.
- **Visual & Motion**:
  - Illustrate representative Rubik's Cube components transitioning from raw layered print into **manual sanding/polishing** (not every single piece needs to be printed individually, but the **meaning of hand-sanding and surface refinement must be unmistakable**).
  - **No human hands depicted**: show only **handheld finishing tools** (precision sanding block/strip, fine needle file, deburring/polishing stick) rendered in minimalist architectural sketch lines working rhythmically across the printed faces as coarse layer ridges smooth out.
- **Selective Color Emergence**:
  - As components are printed and sanded smooth, the **authentic Rubik's Cube colors** (Red, Blue, Green, Yellow, Orange, White) appear on the faces — the first and only color introduced into the monochrome sketch space.

### Section 4 — Gravity Drop & Interactive 3D Rubik's Cube Showcase
- **Transition Animation**:
  - The finished, colored components from Section 3 **drop downward** with crisp physical gravity and snap cleanly together into a complete, precision **3×3 Rubik's Cube** casting a grounded architectural shadow.
- **Interactive Product Spotlight**:
  - Highlight the finished product with a **genuinely playable 3D Rubik's Cube**: visitors can **click and drag with the mouse** to orbit freely AND **twist/rotate individual cube faces up, down, left, and right** just like a real physical Rubik's Cube.
  - Surround with generous negative space and ultra-fine overlapping perspective grids so the colored finished product commands 100% attention.

### Section 5 — Finale: Drop-to-Logo Brand Reveal & Laser-Printed Contact
- **Transition & Brand Lockup**:
  - The completed Rubik's Cube from Section 4 **drops downward** and settles into place as the **studio's 3D Logo mark**.
  - Simultaneously, the **3D Studio Name** previously printed in Section 1 (Hero, in `Monoton`) **slides in smoothly from the right**, pairing with the Rubik's Cube logo in full three-dimensional depth.
- **Laser-Printed Contact Action**:
  - A fine **laser / nozzle-line printing animation** then sketches and extrudes **`CONTACT US`** (`Monoton`), the studio contact email, and a dimensional wireframe **Copy Button Icon** (with real clipboard copy and crisp line-art confirmation feedback).
- **Strict Color Rule**:
  - Maintain full 3D depth, monochrome black/white sketch aesthetics, and subtle shadows across the entire section — **ONLY the Rubik's Cube logo carries color**.

---

# 7. PRE-OUTPUT SELF-AUDIT CHECKLIST
- [ ] Full-screen **Lottie Preloader** implemented (small 3D printer with spinning filament spool + print head layer-printing a 3D sketched `"LOADING"` wordmark) preventing any half-loaded UI flash.
- [ ] Strict **Architectural Sketch & Precision Wireframe** aesthetic: ultra-fine hairlines, overlapping perspective grids, 50%+ negative space, monochrome black/white/shadow theme, with **color strictly confined to the Rubik's Cube in Sections 3, 4, and 5**.
- [ ] Designated display font **`Monoton`** loaded and applied consistently; zero banned fonts (`Inter`, `Roboto`, `Poppins`, `Instrument Serif`, etc.).
- [ ] **Hero strictly avoids two-column layout**; minimal copy throughout; animations are immediately self-explanatory with layered back-and-forth nozzle-infill line motion.
- [ ] Seamless 5-section arc: Hero small 3D printer prints 3D title & brief intro → Section 2 fading `parm` + rolling numbers build exploded micro-gapped Rubik's Cube components → Section 3 tool-only manual sanding (no human hands) + Rubik's Cube color reveal → Section 4 gravity-drop assembly into a **mouse-draggable, fully twistable 3D Rubik's Cube** → Section 5 cube drops to become the colored 3D logo + Hero 3D studio name slides in from right + laser-printed 3D `CONTACT US` & Copy icon.
- [ ] Zero AI-slop tropes (no gradients, no card boxes, no Emojis, no Lucide icons, no AI-app shells).
- [ ] Entire reading line completes smoothly within **30–40 seconds** (all pinned ScrollTrigger sections capped at `120vh–180vh`, snappy non-blocking motion, zero dead waiting).
