# The Odyssey — a cinematic 3D portfolio

Scroll to sail. A procedural trireme crosses a real-time ocean through dawn, a starlit night, a storm and a chain of islands — each chapter of the voyage is a part of the portfolio.

- **Live:** https://sumanth00100.github.io/portfolio/
- **Stack:** Vite · Three.js (custom GLSL ocean/sky/post-processing) · GSAP · Lenis. No audio or model files — everything is generated in code.

## Edit your content
All text, projects, skills and links live in [`src/content.js`](src/content.js). Anything marked `(placeholder)` is sample copy.

## Run locally
```bash
npm install
npm run dev      # http://localhost:5173/portfolio/
npm run build    # production build in dist/
```

## Deploy
Pushing to `main` builds and publishes to GitHub Pages via `.github/workflows/deploy.yml`.
