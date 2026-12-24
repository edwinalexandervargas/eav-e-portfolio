# Edwin Alexander Vargas · Frontend Developer Portfolio

Personal portfolio: featured projects, skills, background and contact.

🔗 [Live site](https://edwinvargas.dev/)

## Built with

- [Astro](https://astro.build) with React islands: the page ships as static HTML, and React loads only for the interactive pieces that need it
- React + TypeScript for islands ([Border Beam](https://libraries.dev/beam) on the contact form)
- Tailwind CSS v4 (Vite plugin), with design tokens in `src/styles/global.css`
- A small vanilla JS module (`src/scripts/main.js`): theme toggle, mobile menu, scroll reveal, contact form
- Contact form handled by a Vercel function (`api/contact.js`) that sends email through Resend. Needs `RESEND_API_KEY` in Vercel
- Self-hosted Geist and Inter variable fonts; WebP/AVIF images
- Tech logos from [Devicon](https://devicon.dev) (MIT)

## Features

- Dark mode by default with a light toggle (saved in localStorage, follows the system setting)
- Responsive from 360px up; keyboard-accessible with a skip link and visible focus rings
- 3D rotating ring of tech logos in Skills (CSS only; pauses on hover or with a button, becomes a static grid with reduced motion)
- Respects `prefers-reduced-motion`
- Open Graph and Twitter share cards

## Develop

```bash
npm install
npm run dev       # local dev server at http://localhost:4321
npm run build     # static build into dist/
npm run preview   # serve the built site
npm run test:e2e  # contact form tests in a real browser (first run: npx playwright install chromium)
```

Sections live in `src/components/`, the page shell (head, meta, theme script) in `src/layouts/Layout.astro`, and static files (images, fonts, resume) in `public/Assets/`.

Vercel runs `npm run build` and serves `dist/`.
