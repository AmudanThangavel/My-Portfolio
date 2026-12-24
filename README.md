# Amudan Thangavel — Personal Portfolio

Interactive 3D portfolio built with **React**, **TypeScript**, **Vite**, **Three.js / React Three Fiber**, **Framer Motion**, and **GSAP**. Configured to deploy as a static site on **GitHub Pages** for free.

## Highlights

- **Interactive 3D Data-Security Lattice**: Custom procedural WebGL vault geometry (geodesic outer shell, dodecahedral cage, inner core, orbital policy rings, and instanced node beacons) with drag-to-orbit inertia, pointer parallax, and an *Inspect Layers* exploded view.
- **Scroll-Choreographed Depth**: Smooth scroll-linked camera transitions and subtle layer expansion driven by GSAP `ScrollTrigger`.
- **Adaptive Dark / Light Theme**: Deep Obsidian Slate dark mode and Architectural Paper light mode with live 3D material & lighting interpolation and persisted preference.
- **Accessible & Resilient**: `prefers-reduced-motion` support, automatic CSS geometric fallback when WebGL is unavailable, WCAG-conscious contrast, keyboard-accessible mobile drawer, and zero external HDRI dependencies.
- **Zero-Cost GitHub Pages Hosting**: Uses a relative Vite base (`./`) so the same build works on both project subpaths (`https://amudanthangavel.github.io/My-Portfolio/`) and custom domains (`https://amudan.in/`).

## Local Development

```bash
npm install
npm run dev
```

## Production Build

```bash
npm run typecheck
npm run build
npm run preview
```

## Deploy to GitHub Pages (Preview Before Moving Domain)

1. Push the `redesign/3d-portfolio` branch to GitHub.
2. In your repository go to **Settings → Pages**.
3. Under **Build and deployment**, set **Source** to **GitHub Actions**.
4. The included [`.github/workflows/deploy-pages.yml`](.github/workflows/deploy-pages.yml) workflow builds and publishes `./dist` automatically on pushes to `redesign/3d-portfolio` and `main`.
5. When you're ready to move `amudan.in` to this site, merge into `main`, add your `CNAME` file (`public/CNAME` containing `amudan.in`), and switch the custom domain in GitHub Pages settings.

## Updating Content & Portrait

- All profile copy, roles, projects, and social links live in [`src/data/portfolio.ts`](src/data/portfolio.ts).
- Replace `public/images/amudan.jpg` and `public/images/amudan.webp` anytime to update your portrait.
