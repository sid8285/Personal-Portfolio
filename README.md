# Siddhant Srivastava — Portfolio

Personal portfolio site: experience, projects, skills, and a contact form.

## Stack

- [Vite](https://vitejs.dev/) + React 18 + TypeScript
- Tailwind CSS with a few [shadcn/ui](https://ui.shadcn.com/) components (`src/components/ui`)
- [EmailJS](https://www.emailjs.com/) for the contact form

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

## Layout

```
src/
  data/portfolio.ts          # all content
  pages/Index.tsx            # single-page layout
  components/portfolio/      # page sections (Hero, About, Experience, Projects, Contact, ...)
  components/ui/             # shared UI primitives
```
