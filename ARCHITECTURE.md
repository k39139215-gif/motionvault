# MotionVault Architecture & Technical Specification

> **Version:** 0.1.6  
> **Status:** Showcase & System Architecture Specification  
> **Platform:** Chrome Extension Manifest V3 (MV3)  
> **Target Runtimes:** Modern Chromium (v120+), React 19, Next.js (App Router compatible)

---

## 1. System Overview

**MotionVault** is a Chrome Extension Manifest V3 tool designed to inspect, sample, extract, and export live web animations, CSS keyframe sequences, SVG motions, and interactive hover/click micro-transitions directly from any live website into production-ready React components with zero runtime dependencies.

```mermaid
flowchart TD
    subgraph Browser Context [Web Page & DOM Context]
        PageDOM[Live Target Element] -->|User Selection| PickerHUD[Shadow DOM Popover HUD]
        PickerHUD -->|Draggable & Docked| UserAction[Interaction Trigger: Hover / Click / Loop]
        UserAction -->|50ms Interval Sampling| SampleEngine[Micro-Frame Computed Style Sampler]
        PageDOM -->|Recursive Rules Walk| StyleEngine[CSS Rules & @keyframes Resolver]
    end

    subgraph MV3 Extension Core [Service Worker & Storage]
        SampleEngine -->|Chrome Runtime IPC| BackgroundWorker[Service Worker: background.ts]
        StyleEngine -->|Serialized CSS & SVG| BackgroundWorker
        BackgroundWorker -->|Zod Validated Contract| LocalVault[(Chrome Storage Vault)]
    end

    subgraph Preview & Export Pipeline [Sandboxed Output]
        LocalVault -->|Sandboxed CSP Frame| LocalViewer[Local Library & Sandboxed Preview]
        LocalVault -->|In-Browser Bundler| ZipPackager[Zero-Dependency ZIP Generator]
        ZipPackager --> ReactComponent[SavedMotion.jsx: Shadow DOM Wrapped]
        ZipPackager --> StandaloneHTML[index.html + styles.css]
        ZipPackager --> MotionSchema[capture.json]
    end
```

---

## 2. Core Architectural Pillars

### 2.1 Non-Invasive Shadow DOM In-Page HUD
- Injected via `chrome.scripting.executeScript` into the active tab.
- Rendered completely within an isolated **Shadow Root** (`attachShadow({ mode: 'open' })`) with CSS resets to prevent target page CSS bleeding.
- Draggable and dockable interface (`panel-movement.ts`) with bounding-box collision detection.
- Element highlighting using CSS outline overlays calculated from `getBoundingClientRect()`.

### 2.2 Micro-Frame Transition Sampling
For complex micro-interactions (e.g., hover cards, tooltips, animated hamburger menus, and multi-state buttons), static CSS rule extraction is insufficient because JavaScript or pseudo-class mutations drive intermediate styles.
- **Sample Rate:** Passive polling every 50ms during active interaction cycles.
- **Phase Detection:**
  1. *Resting Baseline:* Initial state prior to user trigger.
  2. *Active Transition (Enter/Activate):* Bounded window (up to 5000ms) capturing property diffs (`transform`, `opacity`, `filter`, `clip-path`, `color`).
  3. *Dismissal (Leave/Release):* Capturing reverse timing curves and cleanup transitions.
- **Related Overlay Discovery:** Automatically resolves floating portals, popups, and dropdowns matching ARIA descriptors (`aria-controls`, `aria-expanded`, `aria-haspopup`) within a 64px spatial radius.

### 2.3 Style & Keyframe Resolution Engine
- Recursively traverses `document.styleSheets` with cross-origin handling.
- Resolves inherited CSS custom properties (`var(--...)`) directly into compute-safe declarations.
- Extracts `@keyframes` rules referenced by active `animation-name` properties.
- Strips harmful or tracking scripts, preserving pure visual fidelity.

### 2.4 Sandboxed Replay & CSS Shadow Root Isolation
When exporting animations to React or Next.js, component CSS frequently collides with global styles (e.g., Tailwind preflights).
- **Shadow DOM Encapsulation:** Exported components (`SavedMotion.jsx`) mount a local Shadow Root, isolating captured styles completely from surrounding page stylesheets.
- **CSP Sandboxing:** Preview pages enforce strict Content Security Policies (`default-src 'none'; script-src 'self' 'unsafe-inline'; style-src 'unsafe-inline'; img-src data:`).

---

## 3. Data Contract Specification

All captured motions conform to the strict Zod validation schema defined in `src/core/motion-schema.ts`:

```typescript
export const motionSchema = z.object({
  version: z.literal('motionvault-motion-1'),
  name: z.string().max(160),
  source: z.string().max(4096),
  capturedAt: z.string(),
  intent: z.enum(['hover', 'click', 'loop']).optional(),
  html: z.string().max(1_000_000),
  css: z.string().max(10_000_000),
  width: z.number().min(1).max(10000),
  height: z.number().min(1).max(10000),
  stats: z.object({
    nodes: z.number(),
    rules: z.number(),
    keyframes: z.number(),
    hoverRules: z.number(),
    inaccessibleSheets: z.number(),
  }),
  animations: z.array(z.object({
    target: z.string(),
    keyframes: z.array(z.record(z.string(), z.any())),
    timing: z.object({
      duration: z.number(),
      delay: z.number(),
      iterations: z.union([z.number(), z.literal('Infinity')]),
      easing: z.string(),
    }),
  })),
});
```

---

## 4. Export Artifacts

Upon triggering export, the in-memory pure TypeScript ZIP compiler generates:
1. `SavedMotion.jsx`: Next.js / React 19 component featuring Shadow DOM encapsulation and reduced-motion media query support (`prefers-reduced-motion`).
2. `markup.html`: Clean, sanitized HTML structure of the captured node hierarchy.
3. `styles.css`: Isolated stylesheet including scoped classes, variables, and keyframe definitions.
4. `index.html`: Standalone self-contained preview page for zero-install inspection.
5. `capture.json`: Raw inspection metadata, timing tracks, and fidelity audit reports.

---

## 5. Security & Privacy Guarantees

- **Zero Exfiltration:** All captures remain local in `chrome.storage.local`.
- **Sensitive Input Protection:** All `<input type="password">`, hidden tokens, and private session attributes are automatically purged during DOM cloning.
- **Script Sanitization:** `<script>` tags, inline `onload`/`onclick` attributes, and external network fetchers are eliminated.
