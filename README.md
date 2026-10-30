# MotionVault

<p align="center">
  <strong>Chrome Extension (Manifest V3) for inspecting, recording, and exporting live website animations into production-ready React 19 components with zero runtime dependencies.</strong>
</p>

---

## Key Capabilities

- **In-Page Component Motion HUD:** Draggable, dockable Shadow DOM inspection panel that lets you select any button, navbar trigger, card, or modal without CSS bleed.
- **Observed Micro-Interaction Sampling:** High-frequency (50ms) computed style polling that captures complex hover states, tooltips, click toggles, and dropdown portals that plain CSS analyzers miss.
- **Shadow DOM React Exporter:** Generates `SavedMotion.jsx` wrapped in a client-side Shadow Root (`attachShadow({ mode: 'open' })`), ensuring extracted styles never conflict with your app's Tailwind preflight or CSS modules.
- **Zero-Dependency In-Browser ZIP Compiler:** Implements a pure TypeScript in-memory ZIP writer (`motionZip`), generating ready-to-use component archives directly inside the browser.
- **Reduced Motion Built-In:** All exported React components automatically query and respect `prefers-reduced-motion: reduce`.

---

## System Architecture

```mermaid
flowchart LR
    A[Target DOM Element] --> B[MotionVault Shadow HUD]
    B --> C{Interaction Mode}
    C -->|Static / CSS| D[CSS Rule & Keyframe Resolver]
    C -->|Hover / Tooltip| E[50ms Computed State Sampler]
    C -->|Click / Toggle| F[Toggle Phase Recorder]
    D & E & F --> G[Zod Motion Contract]
    G --> H[(Chrome Local Storage Vault)]
    H --> I[React 19 Component .jsx]
    H --> J[Standalone HTML / CSS]
    H --> K[Full Capture Audit JSON]
```

For the complete technical deep dive, see [ARCHITECTURE.md](./ARCHITECTURE.md).

---

## Component Usage (React & Next.js)

The exported component is drop-in ready for modern React 19 and Next.js App Router applications:

```jsx
"use client";
import React from 'react';
import SavedMotion from './SavedMotion';

export function NavigationHero() {
  return (
    <header className="flex items-center justify-between p-6">
      <div className="logo font-bold">Brand</div>
      
      {/* MotionVault Encapsulated Component */}
      <SavedMotion 
        className="cursor-pointer"
        onClick={() => console.log('Interactive action triggered')}
      />
    </header>
  );
}
```

---

## Directory Structure

```text
├── ARCHITECTURE.md          # Complete technical specification and data flows
├── ANIMATION-OPTIONS.md     # Animation matrix and sampling capabilities
├── LICENSE                  # Strict Proprietary & Confidential Showcase License
├── manifest.json            # Manifest V3 configuration with CSP sandbox
├── package.json             # Build configuration and type declarations
├── popup.html / popup.css   # Clean extension popup interface
├── library.html             # Local vault viewer and export dashboard
├── preview.html             # Sandboxed iframe preview environment
└── src/
    ├── background.ts        # Service worker coordinator & message dispatcher
    ├── content/
    │   ├── picker.ts        # In-page element selection HUD
    │   ├── panel-movement.ts# Draggable floating window math
    │   └── hover-recorder.ts# Multi-phase pointer recording engine
    ├── core/
    │   ├── motion-schema.ts # Zod data contract & TypeScript types
    │   ├── motion-export.ts # React & HTML serialization engine + ZIP builder
    │   ├── motion-assets.ts # Inline asset & font-face resolver
    │   └── motion-safety.ts # DOM sanitization & credential purger
    └── library/             # React-based local inspection UI
```

---

## Showcase Edition Notice

> **Note:** This repository is an architectural showcase and design portfolio piece. Proprietary runtime sampling engines and reverse-engineered heuristics are stubbed in accordance with the [LICENSE](./LICENSE). Direct execution or cloning for commercial use is prohibited without prior written authorization.

---

## Author & Copyright

**Created by Kartik**  
Copyright (c) 2026 Kartik. All Rights Reserved.
