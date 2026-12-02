# VAEL Open-Source Stack

This document records the open-source projects used by VAEL, the role each project has, and the rules for adding future dependencies.

## Current application stack

| Project | Repository / documentation | Current role in VAEL |
|---|---|---|
| React | https://github.com/facebook/react | UI and application state |
| React DOM | https://github.com/facebook/react | Browser rendering |
| Three.js | https://github.com/mrdoob/three.js | WebGL renderer, materials, geometry, lighting and camera math |
| React Three Fiber | https://github.com/pmndrs/react-three-fiber | React renderer for the 3D scene |
| Drei | https://github.com/pmndrs/drei | Three.js helpers; currently used for 3D text |
| Vite | https://github.com/vitejs/vite | Development server and production bundling |
| TypeScript | https://github.com/microsoft/TypeScript | Static type checking |
| web-vitals | https://github.com/GoogleChrome/web-vitals | Browser performance metric collection |
| Playwright | https://github.com/microsoft/playwright | Browser-based desktop/mobile regression tests in GitHub Actions |

The main 3D architecture is already implemented with Three.js + React Three Fiber. Do not add a second 3D engine.

## Design and 3D asset sources

These are approved sources to use when new assets are actually needed. Download only assets whose license permits the intended use, and keep attribution/license notes with each asset when required.

| Source | Link | Intended use |
|---|---|---|
| Poly Haven | https://polyhaven.com/ | CC0 HDRIs, materials and environment textures |
| ambientCG | https://ambientcg.com/ | CC0 PBR materials such as concrete, stone, metal and fabric |
| Blender | https://www.blender.org/ | Create and optimize original architectural/product models |
| Khronos glTF | https://www.khronos.org/gltf/ | Standard format for optimized 3D assets |
| glTF Transform | https://github.com/donmccurdy/glTF-Transform | Offline compression/optimization of glTF assets before shipping |

Do not fetch large textures or models at runtime from random third-party URLs. Store approved, optimized assets in the repository or a deliberate asset host.

## Quality and performance tools

| Project | Link | Intended use |
|---|---|---|
| Playwright | https://github.com/microsoft/playwright | Interaction, console errors, viewport and screenshot checks |
| Lighthouse | https://github.com/GoogleChrome/lighthouse | Separate deployed-site performance/accessibility audits |
| GitHub Actions | https://github.com/features/actions | Automated build and test workflow |

Playwright checks do not judge whether the architecture looks luxurious. Visual review of captured screenshots is still required.

## Dependency policy

1. Prefer the existing React + Three.js + React Three Fiber stack.
2. Add a dependency only when a concrete feature cannot be implemented cleanly with the current stack.
3. Avoid duplicate animation, UI, physics or 3D frameworks.
4. Keep expensive post-processing, real-time physics and high-resolution assets out of the initial mobile path unless measured tests justify them.
5. Optimize textures and models before adding them: resize textures, use compressed formats where supported, reduce geometry, and lazy-load interior-only assets.
6. Verify license, maintenance status, bundle impact and mobile performance before adoption.
7. Do not change the storefront or interior design as part of dependency maintenance.

## Installed packages that need a later usage audit

The current package manifest includes `@react-three/cannon`, `cannon-es`, `@react-three/postprocessing`, `postprocessing` and `react-joystick-component`. They were not seen in the application imports reviewed for this stack map. They are not approved as required runtime dependencies until a full usage audit confirms they are needed. Do not remove them in this documentation-only change.

## Current scope

This file documents the stack and approved asset sources only. It does not add runtime dependencies, download external assets, change the 3D scene, or merge the quality-control branch into `main`.
