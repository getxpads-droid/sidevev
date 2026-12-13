# Sidevev — landing page preview

Static landing page (HTML/CSS/JS, Three.js r170 + GSAP ScrollTrigger 3.12.5 vendored in `vendor/`).

- `index.html`, `styles.css`, `main.js` — the page
- `assets/mockups/` — example website mockups (all businesses are fictional)
- Two independent motion systems: permanent orbital rotation + damped scroll-driven camera/orbit transforms
- `prefers-reduced-motion` → static composition; no WebGL → image fallback
- Intake form has no backend yet: submissions are stored only in the visitor's browser (localStorage)

Temporary preview, `noindex`. Not for production yet.
