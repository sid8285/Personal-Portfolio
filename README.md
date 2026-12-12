# Siddhant Srivastava — Portfolio

Personal portfolio site: experience, projects, skills, and a contact form.

- `/` is a 3D gallery (in progress): drive a rover through themed rooms. See
  [docs/3d-gallery-plan.md](docs/3d-gallery-plan.md).
- `/classic` is the classic single-page site. Devices without WebGL2, touch-only devices,
  low-power devices and visitors who prefer reduced motion are sent here automatically.

## Stack

- [Vite](https://vitejs.dev/) + React 18 + TypeScript
- Tailwind CSS with a few [shadcn/ui](https://ui.shadcn.com/) components (`src/components/ui`)
- [EmailJS](https://www.emailjs.com/) for the contact form
- three.js via [React Three Fiber](https://r3f.docs.pmnd.rs/) + drei, Rapier physics, zustand, howler (3D gallery)

## Getting started

```bash
npm install
npm run dev      # http://localhost:8080
npm run build    # production build into dist/
npm run preview  # serve the production build locally
```

### Contact form

The contact form needs EmailJS credentials in `.env.local` (gitignored):

```
VITE_EMAILJS_SERVICE_ID=...
VITE_EMAILJS_TEMPLATE_ID=...
VITE_EMAILJS_PUBLIC_KEY=...
```

## Editing content

All resume content — profile, quick facts, skills, experience, and projects — lives in
[`src/data/portfolio.ts`](src/data/portfolio.ts). Update it there; the page sections read from it.

Static assets (resume PDF, headshot, project screenshots) live in `public/`.

## Hosting note

Both `/` and `/classic` are client-side routes, so the host must serve `index.html` for unknown
paths (a single-page-app fallback). `npm run dev` and `npm run preview` already do this.

## Layout

```
src/
  data/portfolio.ts          # all content
  pages/Gallery.tsx          # / : title screen + 3D world (lazy-loaded)
  pages/Classic.tsx          # /classic : single-page layout
  gallery/                   # 3D gallery: world, HUD, device check
  components/portfolio/      # classic page sections (Hero, About, Experience, Projects, Contact, ...)
  components/ui/             # shared UI primitives
```
