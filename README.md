# Mohamed Esam Ellakany — Interactive 3D Portfolio (`MY JOURNEY`)

An interactive 3D open-world portfolio built with **Three.js**, **Vite**, **Tailwind CSS v4**, **GSAP**, and **Motion** — designed so visitors and recruiters can explore my education, training, projects, certificates, and achievements in one immersive experience.

## ✨ Highlights
- **3D Open-World Career Path** with 8 chronological milestones:
  1. **01 University** — BHI Computer Engineering (GPA 3.27/4) & **Shoryan (BloodBank, A+)**
  2. **02 Route Academy** — Full-Stack Diploma, **Talabat REST API** & 15+ web labs
  3. **03 Orange Digital Center** — Branded 3D hub & Software Engineering Internship
  4. **04 Army Service** — National Military Service Completed
  5. **05 ITI** — Exceptional 11-Month Diploma (Ranked **#1**) & **GreenMind (AI + RAG)**
  6. **06 Certificates** — Interactive branching tree viewer synced from Google Drive (10 platforms, 16 certificates)
  7. **07 Achievements** — Rank #1 ITI, honored by Minister Raafat Hindi & Dr. Heba Saleh, Top BHI graduate
  8. **08 What's Next?** — Contact via **WhatsApp & Email**, **Show CV**, and **Download CV**
- **Deep Focus Coding Mode** — Sit on the desk chair to trigger an over-the-shoulder camera, live `Typing` animation, warm architect desk lamp, live `.NET 11` code typing popup, 3D floating thought bubbles (`.NET 11`, `C#`, `Angular`, `AI`, `System Design`), and calm background Quran recitation (Sheikh Al-Minshawi) with Surah picker & volume control.
- **Day / Night / Winter Atmosphere** — Realistic golden-orange sun, soft volumetric clouds, wind-swaying lush trees, manicured garden lawn, wet puddle reflections, falling autumn leaves, snow & frost mode, and 360° distant scenery.
- **Apple Liquid Glass UI & Mini-Map** — Optical refraction nav & docks, clickable Mini-Map, filterable Projects showcase (`All`, `Full-Stack .NET`, `AI / RAG`, `Frontend / Web`), and full SEO + Open Graph + JSON-LD Person schema.

## 🚀 Local Development
```bash
npm install
npm run dev
```

## 🔄 Syncing CV & Certificates from Google Drive
```bash
npm run sync:cv      # Pulls newest CV PDF from Drive folder
npm run sync:certs   # Incremental sync for new platform folders & certificates
```

## 📦 Build & Deploy (Vercel / Netlify / GitHub Pages)
```bash
npm run build
npm run preview
```
- **Vercel / Netlify**: Connect the repository directly (`Build command: npm run build`, `Output directory: dist`). `prebuild` runs `sync:certs` safely in optional mode — it skips automatically when `gdrive` CLI is not installed in CI/cloud environments.
- Update the canonical URL inside `public/sitemap.xml` and `public/robots.txt` after deploying to your final domain.
