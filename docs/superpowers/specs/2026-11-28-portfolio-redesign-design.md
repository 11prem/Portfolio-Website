# Portfolio redesign — "One field, six minds"

Date: 2026-11-28 · Owner: Prem B · Status: concept approved by Prem ("Yes, build it"); this document awaits his sign-off.

## 1. Intent and why

Prem's 2025 portfolio (CRA + shadcn + Vanta "net" background) reads as AI-generated and mispositions him as a data engineer. He is an **AI Engineer** (HCLTech, since Mar 2026) who builds multi-agent LLM systems, local speech AI and full-stack AI products. The new site must:

- prove serious AI-engineering depth to recruiters in under 30 seconds, and
- prove top-tier front-end / motion craft to design-engineer hiring managers,

at the polish level of **lusion.co** and the cinematic dark 3D scroll of **igloo.inc / activetheory.net** (Prem's chosen references). It must never look AI-made.

## 2. Goals, non-goals, anti-goals

**Goals**
- One cinematic, scroll-driven film: a single GPU particle field that morphs into the core idea of each project.
- Two genuinely interactive AI moments that are *real*, not mocked: in-browser semantic search over his work, and a live mic voice-segmentation demo (opt-in).
- Video as a first-class layer: a code-rendered showreel plus real footage of his apps.
- All real content, recruiter-scannable: name, title, current role, projects, links, résumé PDF reachable within one click from anywhere.

**Non-goals (v1)**
- Separate case-study pages / routing (project detail lives in an in-page panel; case pages can come later).
- A CMS, blog, analytics dashboard, i18n.
- Sound design (opt-in audio may come later; nothing autoplays).

**Anti-goals — the build fails if any of these ship**
- Any purple/blue gradient, gradient text, glassmorphism card grid, aurora blob, floating orb, sparkle/emoji icon, 3-equal-card feature grid, side-stripe card, fake browser/phone chrome, cursor-follower dot, typewriter or "Hi, I'm 👋" hero, italic headings.
- Stock shadcn / 21st.dev / motion-primitives components used as-is. They may be used as raw parts only and must be restyled to this system.
- Any distortion, warping, displacement or particle-isation of Prem's face or photos. Photos are shown as photos: crop, scale, mask reveal and opacity only.
- Space / orbit / satellite / rocket / starfield imagery. The particle field must read as *data*, never as stars (no twinkle, no depth-of-field "galaxy" look, no black-with-white-dots composition at rest).
- Invented metrics, testimonials, clients or transcripts. Illustrative content must be labelled "illustrative".
- Any client name, internal project or tool name, ticket or routine ID, colleague name, or client cost/KPI figure (NDA, see §6).
- 3D that the visitor cannot affect.

## 3. Audience moments (what success looks like)

- **Recruiter, 30 s, desktop:** sees "Prem B — AI Engineer", current role, and the first project chapter without scrolling more than once; finds "Résumé" and "Email" in the persistent nav.
- **Design-engineer lead, 3 min:** scrolls the whole film, plays with search and mic demo, opens one project panel, watches the reel. Leaves thinking "this person can ship WebGL and AI".
- **Phone, 60 s:** same story, lighter field (≤ 60k points), no jank, every chapter readable.
- **Reduced motion / no WebGL:** a complete, attractive static page: each chapter shows a still frame image of its field state plus full text.

## 4. The film — chapter by chapter

One persistent `<canvas>` (fixed, full viewport) behind DOM content. Scroll progress drives the field from one target shape to the next. Each chapter has one accent light; the base is near-black. Intensity builds toward the AI chapters, then resolves calm at contact.

| # | Chapter | Field becomes | Interaction | Accent |
|---|---|---|---|---|
| 0 | **Loader → Intro** | Noise that collapses into the giant wordmark **PREM B** with **AI ENGINEER** beneath | Real asset-progress counter (000→100), then reveal. Cursor pushes particles (spring back). | bone white |
| 1 | **Agents** — multi-agent code-generation pipeline | A directed graph of 5–6 agent nodes (input → generator → validator → reviewer → memory) with glowing tokens travelling the edges in a loop; failed validations bounce back to the generator | Hover/tap a node → its role appears; scroll speeds the token flow | ember amber |
| 2 | **MeetAssist** — local speech AI | A scrolling waveform / spectrogram ribbon; speech segments light up as VAD fires | **Opt-in mic** ("Try it — nothing leaves your browser"): live waveform + in-browser energy-based voice-activity segmentation of the visitor's voice. Labelled honestly: MeetAssist itself uses Silero VAD + whisper.cpp/IndicConformer. Without mic: a looped demo signal. | signal green |
| 3 | **Resolve AI** — RAG helpdesk agent | A 3D embedding cloud: one point per chunk of Prem's real project write-ups, positioned by UMAP of real embeddings | **Search box:** query embedded in-browser (transformers.js, quantised all-MiniLM-L6-v2, lazy-loaded on first focus with a visible loading state); top-k nearest chunks light up with cosine scores; clicking a result opens that project's panel. Keyword fallback if the model fails to load. | ice cyan |
| 4 | **UOMi** — shared-expense app | Particles assemble into a floating rounded screen plane that plays **real UOMi footage** as a video texture | Drag to tilt (rigid rotation only) | warm paper / UOMi's own palette |
| 5 | **Migration reasoning** — LLM-assisted data-migration tooling | Messy stream → a "reasoning gate" → clean lattice (deterministic → LLM reasoning → deterministic) | Cursor scatters the lattice; it self-repairs | terracotta |
| 6 | **Earlier work** | Field quiets to a sparse grid; DOM list carries AARCS + IEEE paper, Google Developers, ISRO ISTRAC, ISRO SDSC (RL robot arm) | Rows expand inline | muted |
| 7 | **Contact** | Field settles into a calm horizon line. Prem's photo `terracotta.jpg` appears as a normal photo (clip-path reveal), never particle-ised | Big email line, links, résumé | terracotta |

Between chapters: scroll-scrubbed transitions (field morph + a short camera move). The showreel (§7) sits after chapter 0 as a full-bleed muted autoplay loop with a "Watch with sound / full screen" control, and also inside each project panel as that project's clip.

**Project panel** (opened from any chapter): slides over the film; title, one-paragraph story, what Prem built, stack, real links (GitHub, release), that project's video clip/screenshots. Escape/close returns to the same scroll position.

**Persistent chrome:** wordmark top-left; top-right: Work · About · Résumé (PDF) · Email; a thin chapter progress indicator with chapter names (also keyboard-navigable). No hamburger on desktop.

## 5. Content (real only)

**Positioning line (draft, Prem may edit):** "AI engineer. I build multi-agent systems, local speech AI and the products around them."

**Current role:** AI Engineer, HCLTech — Mar 2026–present, Chennai (Prem's decision; use exactly this in hero, experience and JSON-LD). Résumé PDF currently says "Data Engineer Intern" — Prem will supply an updated PDF before launch; until then link the existing one.

**Chapters' copy sources**
- *Agents*: generic description only — "A multi-agent LLM pipeline that generates, validates and reviews legacy core-banking code for a global financial-services client: generator, validator and reviewer agents, a shared pattern memory, multi-dimension validation and repair loops. I also audited its token use and re-architected context retrieval." Any numbers (e.g. context-read reduction) appear **only** if Prem confirms they are publishable — placeholder until then.
- *MeetAssist*: from the public README (github.com/11prem/MeetAssist): local-first Windows recorder; mic + system audio; Tamil/English/Tanglish; IndicConformer + faster-whisper side by side with per-sentence routing; optional OpenAI-compatible LLM clean-up/summary/Q&A; portable, no admin rights. Screenshots: `assets/screenshot-transcript.png`, `assets/screenshot-summary.png`.
- *Resolve AI*: existing site content + github.com/11prem/Resolve-AI (RAG on Gemini 2.5 Flash, pgvector, JWT + RBAC, audit logging, safety-gated tools, Docker).
- *UOMi*: public README (github.com/11prem/UOMi): v0.2.0 test build; spaces; four split modes; accept/reject shares; confirmed settle-up; minor-unit money; React Native 0.88 + Expo SDK 58 + FastAPI/SQLAlchemy/Alembic; Android APK on Releases.
- *Migration reasoning*: generic — "Tools that map legacy data-migration specs to target models: deterministic rules first, an LLM reasoning step only for fields the rules can't resolve, confidence-gated so low-confidence answers go to a human, then deterministic validation."
- *Earlier work*: AARCS (Flutter/Firebase/Node/Maps; IEEE Feb 2025 paper "Adaptive Real Time Path Optimization for Traffic Signal Using AARCS"), Google Developers ML intern (Apr–May 2025), ISRO ISTRAC (Jan–Feb 2025; latency 5 s → 2 s, manual prep −60%), ISRO SDSC (Sep–Oct 2024; RL robot arm, 92% success, +15% precision). Education: B.Tech CSE 2022–2026, CGPA 8.84.
- Contact: prem112004@gmail.com · github.com/11prem · linkedin.com/in/premb2004. Phone number is **not** shown publicly (my call — spam risk; Prem can override).

Existing `AARCS.png` is an AI-generated illustration with garbled text — **do not use it**. AARCS gets a typographic treatment unless Prem supplies a real screenshot.

## 6. NDA rule (hard)

Prem's work log (`Downloads/Work_Documentation_Calendar.xlsx`) is a private source only. Builders never open it; the orchestrator writes all client-work copy. Never publish: client or bank names, healthcare client names, internal project/tool names, routine or ticket IDs, colleague names/emails, internal URLs/repos, cost or KPI figures. **Naming the industry is allowed** (Prem confirmed: "core banking", "global financial-services client" are OK). Gate: the orchestrator checks every client-work string in `content.ts` against this list, then Prem signs off the final copy before deploy.

## 7. Video layer

Genre decision (decided first, per the taste skill): **Systemic / data** primary, **ember-on-black** accent — the same visual language as the site so reel and site read as one thing.

1. **Showreel** (30–45 s, 16:9 1080p + 9:16 cut for social): rendered with Remotion. Built from the same particle/shape language, kinetic type, and real project footage/screenshots. Hard cuts on a fixed tempo grid (beat math per taste skill; no music in v1 → cut to an internal 120 BPM grid so a track can be added later). Exports: H.264 MP4 + VP9/AV1 WebM, target ≤ 8 MB for the site loop; poster frame JPG.
2. **Real app footage:**
   - UOMi: record the repo's approved HTML prototype (`prototype/`) running in a mobile viewport — real screens and flows (sign-in, space, add expense with split, settle up). If that fails, use the Expo web build; last resort, animated screenshots.
   - MeetAssist: animated treatment of the two real README screenshots (pan/zoom/mask only, labelled as screenshots), unless Prem later supplies a screen recording.
   - Resolve AI: existing `Resolve_AI.png` + any README images.
3. **Scroll-scrubbed transitions** are real-time WebGL, not video.

All video: `muted playsinline loop`, lazy-loaded below the fold, poster frames, paused when off-screen, never autoplay with sound.

## 8. Visual system

- **Base:** near-black tinted warm (≈ `oklch(14% 0.01 50)`), ink bone (≈ `oklch(94% 0.012 80)`). Never pure #000/#fff.
- **One accent per chapter** (table §4); accent ≤ ~5% of any viewport except deliberate full-bleed moments in the reel.
- **Type (2 families):** display **Host Grotesk** (Google Fonts, variable) — set huge, tight tracking (≈ −0.04em), line-height ≈ 0.85 for wordmarks; **JetBrains Mono** for metadata (10–12px uppercase, tracked, tabular nums). Self-hosted, subset, `font-display: swap`. (Builder may propose one alternative display face if Host Grotesk underperforms at display sizes — must not be Inter/Roboto/Poppins/Space Grotesk/Montserrat/Syne/Clash/Satoshi.)
- **Metadata as ornament:** chapter index, live IST clock, coordinates of the field state, build hash — real information only.
- **Motion language:** entrances `cubic-bezier(0.16,1,0.3,1)` (expo-out); chapter transitions ~1.2 s expo-in-out; text reveals by line mask, 0.6 s, small stagger; no bounce except deliberate physics in the field. One orchestrated load sequence.
- **Cursor:** native cursor kept; the field reacts to it. No custom cursor dot.

## 9. Technical decisions

- **New app** in `/web` (Vite + React 19 + TypeScript). The old `/frontend` is untouched until Prem approves deleting it; Vercel root directory is switched by Prem.
- **3D:** three.js via React Three Fiber + drei. The field is one `THREE.Points` with a custom shader; each chapter's target shape is precomputed into a position texture/attribute; scroll progress blends current→next with curl-noise in between. Desktop ≈ 250k points, mobile ≤ 60k, auto-degrade on low FPS. Render paused when tab hidden.
- **Scroll:** Lenis synced to GSAP ticker; GSAP ScrollTrigger for chapter progress. **Motion (framer-motion)** for DOM micro-interactions, panel transitions and text reveals.
- **AI in browser:** transformers.js (pinned) + quantised MiniLM, lazy-loaded, run in a Web Worker. Chunk embeddings + UMAP 3D coordinates precomputed at build time by a Node script from the content file and committed as JSON.
- **Mic demo:** `getUserMedia` only after an explicit click; WebAudio AnalyserNode; simple energy+hangover VAD; stops and releases the mic when leaving the chapter. Nothing recorded or sent.
- **Content:** single typed content file (`web/src/content.ts`) as the source of truth.
- **Video:** Remotion project in `/reel`; outputs copied to `web/public/video/`.
- **Budgets:** initial JS ≤ ~350 KB gz (three + app), transformers.js and video lazy; LCP ≤ 2.5 s on a mid laptop; 60 fps target desktop, ≥ 40 fps mid phone; CLS < 0.05; Lighthouse a11y ≥ 95.
- **Accessibility:** semantic DOM for all content (the canvas is decorative, `aria-hidden`); keyboard access to chapters, panel, search, mic toggle; visible focus; `prefers-reduced-motion` → static stills + fades; no-WebGL fallback; captions/labels on all video.
- **SEO/meta:** title, description, OG image (a still from the reel), JSON-LD Person, `llms.txt` + a plain Markdown mirror of the content (studio trend from research).
- **Hosting:** Vercel, static build.

## 10. Process

Opus orchestrates and owns the hero field, shaders and final design review. Sonnet subagents build components/chapters from the plan; Haiku handles asset processing (image resizing, frame extraction, content extraction). Every chapter is verified in the browser at 1440 and 375 px before it counts as done. Work happens on a branch, never on `main`.

## 10b. Decisions from the builder check

- **Release:** no deadline; launch only when everything (all chapters, reel, both demos) is done. Build order still de-risks: field engine + content + panel first, then chapters, then reel/footage in parallel, then demos, then polish.
- **Search corpus:** the orchestrator authors ~60–120 short passages (2–4 sentences) from `content.ts` covering projects, experience, skills, publication. These are the searchable nodes: rendered as larger, brighter points inside the field during chapter 3; the remaining particles stay ambient. Each passage links to a project id or a section anchor.
- **Panel:** one template with optional fields (links, video, screenshots, stack). NDA projects (Agents, Migration) show text + a field-state still instead of footage.
- **About & stack:** a compact section between Earlier work (6) and Contact (7): two-sentence bio, education, languages spoken, and the full skills list grouped (AI/LLM, speech, backend, data, frontend/mobile, tools) as plain text for recruiter keyword scans. Nav "About" scrolls here.
- **Reel placement:** not a full-viewport block between chapters. Intro carries a small "Play reel" control that opens it full-screen (with sound option); a full-bleed muted reel moment sits just before Contact. The 30-second recruiter path stays one scroll.
- **Photo:** `terracotta.jpg` = `frontend/public/my images/shared image (3).jpg`, resized only (no edits). Secondary: `shared image (4).jpg` (blazer). Never use the mirror selfies or `shared image (5).jpg`.

## 11. Left to the builder

Exact shader maths, chapter target-shape generation, easing fine-tuning, component structure, file layout inside `/web`, test strategy, Remotion scene breakdown — provided they honour every rule above.

## 12. Calls I made (Prem to check)

- Phone number hidden publicly.
- Display font Host Grotesk + JetBrains Mono.
- Per-chapter accent colours as in §4.
- Mic demo uses a simple in-browser VAD, honestly labelled, rather than shipping Silero to the browser.
- No case-study pages in v1.
- New code in `/web`, old `/frontend` kept until you approve removal.
