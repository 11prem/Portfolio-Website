# Portfolio "One field, six minds" Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build Prem B's new portfolio in `/web`: one scroll-driven GPU particle field that morphs through eight chapters, with real in-browser semantic search, an opt-in mic VAD demo, real app footage and a Remotion showreel.

**Architecture:** Vite + React 19 SPA. A fixed full-viewport R3F canvas renders one `THREE.Points` field whose shader blends between precomputed chapter shapes (`Float32Array` targets) by scroll progress. DOM chapters scroll over it (Lenis + GSAP ScrollTrigger feed a tiny progress store); Motion drives DOM micro-motion and the project panel. All copy lives in one typed content file. Search runs transformers.js in a Web Worker over a corpus embedded and UMAP-projected at build time. Video is produced by a separate Remotion project in `/reel` and a Playwright capture of UOMi's real web build.

**Tech Stack:** vite 8.4.0, react/react-dom 19.3.1, @vitejs/plugin-react 6.3.0, typescript 5.x (latest 5.x, not 7.x), three 0.187.0, @react-three/fiber 9.8.2, @react-three/drei 10.7.9, gsap 3.15.1, lenis 1.3.29, motion 14.14.0, @huggingface/transformers 4.3.2, umap-js 1.4.0, @fontsource-variable/host-grotesk 5.3.0, @fontsource-variable/jetbrains-mono 5.3.0, vitest 5.1.2, @testing-library/react 16.3.3, jsdom 31.0.1, @playwright/test 1.65.1, remotion + @remotion/cli 4.0.547. Pin exact versions in package.json.

**Spec:** `docs/superpowers/specs/2026-11-28-portfolio-redesign-design.md` — executors read it in full before their task.

## Global Constraints

- All work on branch `redesign-2026`; never commit to `main`. Old `/frontend` is not modified or deleted.
- Anti-goals in spec §2 are hard failures: no purple/blue gradients, gradient text, glass card grids, aurora blobs, orbs, emoji/sparkle icons, 3-equal-card grids, side-stripe cards, fake browser/phone chrome, cursor-follower dot, typewriter, italic headings; no space/starfield look (no twinkle, no bokeh/DOF); no stock shadcn/21st.dev/motion-primitives components as-is.
- Photos are never distorted, warped, displaced or particle-ised. Only crop, scale, mask reveal, opacity.
- No invented metrics/testimonials/transcripts; anything illustrative is visibly labelled "illustrative".
- NDA (spec §6): builders never open the private work log; client-work copy comes only from `content.ts` as written by the orchestrator. Industry naming allowed, client names never.
- Colours only via CSS custom properties / shader uniforms from `web/src/styles/tokens.css` / `web/src/field/palette.ts`. Base ≈ `oklch(14% 0.01 50)`, ink ≈ `oklch(94% 0.012 80)`. No `#000`/`#fff`.
- Fonts: Host Grotesk (display/body) + JetBrains Mono (metadata) only, self-hosted via @fontsource-variable.
- Easing: entrances `cubic-bezier(0.16,1,0.3,1)`; chapter transitions ~1.2 s expo-in-out; text reveals 0.6 s line-mask.
- `prefers-reduced-motion: reduce` → no scroll-scrub, no field motion (static stills), fades ≤150 ms. No-WebGL → same static path.
- Video: always `muted playsinline loop`, poster, lazy, paused off-screen; nothing autoplays with sound.
- Budgets: initial JS ≤ 350 KB gz; transformers.js + video lazy; CLS < 0.05; Lighthouse a11y ≥ 95; no horizontal scroll at 320–1440 px.
- Points: desktop 250 000, mobile (≤ 768 px or `hardwareConcurrency ≤ 4`) 60 000; drop to 60 000 if median frame time > 22 ms over 2 s.
- Every task that changes visuals is verified in a real browser at 1440×900 and 375×812 before it is marked done.

## Review Focus

1. **Visitor declines or has no microphone** → mic chapter shows the looped demo signal, a clear "Mic blocked — showing a demo signal" note, and no console error. (Task 8 test `vad-ui.test.tsx: "denied permission falls back to demo"`.)
2. **Search model fails to download (offline / blocked CDN / slow)** → keyword fallback answers within 100 ms and the UI says "Keyword search (model unavailable)". (Task 7 test `search.test.ts: "falls back to keyword when worker errors"`.)
3. **Fast scroll / jump via nav link / deep link `#project=uomi`** → field ends in the correct chapter shape and the panel opens; no stuck intermediate blend. (Task 3 test `progress.test.ts: "jump to any scroll position yields exact chapter blend"`; Task 6 e2e `deep link opens panel`.)
4. **Low-end GPU / WebGL context lost** → degrade to 60k points, and on `webglcontextlost` swap to static stills without a blank screen. (Task 2 test `field-degrade.test.ts`; Task 12 e2e `context loss shows stills`.)
5. **Long words / 320 px width / 200% zoom** → giant wordmark and headings wrap or scale without horizontal scroll. (Task 14 e2e `no horizontal scroll at 320, 375, 768, 1440 and at 200% zoom`.)

---

## File Structure

```
web/
  index.html                      shell, meta, preload fonts
  package.json, vite.config.ts, tsconfig.json, vitest.config.ts, playwright.config.ts
  .gitignore                      includes nda-blocklist.local.txt
  public/
    resume/Prem_B_Resume.pdf      copied from frontend/public
    img/                          photos + project screenshots (processed)
    video/                        reel + footage outputs
    stills/                       per-chapter field stills (reduced-motion/no-WebGL)
    llms.txt, content.md, og.jpg
  scripts/
    process-images.mjs            resize/encode photos & screenshots (no face edits)
    build-corpus.mjs              passages -> embeddings -> UMAP 3D -> src/search/corpus.json
    capture-stills.mjs            Playwright: screenshot each chapter field state
    check-budget.mjs              fail build if initial JS > 350 KB gz
  src/
    main.tsx, App.tsx
    content.ts                    ALL copy + data (typed)
    content.types.ts
    styles/tokens.css, base.css
    state/progress.ts             scroll -> chapter blend store
    scroll/useSmoothScroll.ts     Lenis + GSAP ticker + ScrollTrigger
    field/
      shapes/*.ts                 pure shape generators
      palette.ts, degrade.ts, chapterShapes.ts
      FieldCanvas.tsx             R3F canvas, degrade logic, context-loss handling
      FieldPoints.tsx             Points + ShaderMaterial
      field.vert.glsl, field.frag.glsl
      useCursor.ts
    chrome/Nav.tsx, ChapterRail.tsx, Loader.tsx, Clock.tsx
    chapters/Intro.tsx, Agents.tsx, MeetAssist.tsx, Search.tsx, Uomi.tsx,
             Migration.tsx, Earlier.tsx, About.tsx, Contact.tsx
    panel/ProjectPanel.tsx, usePanelRoute.ts
    search/corpus.json, search.worker.ts, search.ts, keyword.ts
    mic/vad.ts, useMic.ts, MicDemo.tsx
    video/LoopVideo.tsx, ReelModal.tsx, VideoScreen.tsx
    motion/Reveal.tsx             line-mask text reveal (Motion)
    a11y/useReducedMotion.ts, Static.tsx
  tests/ (vitest unit) and e2e/ (playwright)
reel/                             Remotion project (Task 10)
capture/uomi-capture.spec.ts      Playwright capture of UOMi web build (Task 9)
```

---

### Task 1: Scaffold `/web`, tokens, fonts, test harness

**Files:** Create `web/` config files, `src/main.tsx`, `src/App.tsx`, `src/styles/tokens.css`, `src/styles/base.css`, `tests/smoke.test.tsx`, `e2e/smoke.spec.ts`. Modify root `.gitignore` (add `web/node_modules`, `web/dist`, `reel/node_modules`, `reel/out`, `**/nda-blocklist.local.txt`).

**Interfaces — Produces:**
- CSS custom properties in `tokens.css`: `--c-base`, `--c-base-2`, `--c-ink`, `--c-ink-dim`, `--c-rule`, `--c-accent` (re-set per chapter via `[data-chapter]`), `--c-focus`; `--f-display`, `--f-mono`; `--ease-out: cubic-bezier(0.16,1,0.3,1)`, `--ease-in-out: cubic-bezier(0.87,0,0.13,1)`; `--dur-micro 120ms`, `--dur-short 220ms`, `--dur-long 600ms`, `--dur-chapter 1200ms`; spacing `--s-1…--s-10` on a 4 px base; type scale `--t-mono 0.75rem` … `--t-wordmark clamp(4rem, 19vw, 22rem)`.
- Per-chapter accents (OKLCH L C H): intro `94% 0.012 80`, agents `78% 0.16 65`, meetassist `80% 0.17 150`, search `82% 0.11 210`, uomi `90% 0.03 75`, migration `64% 0.15 40`, earlier `70% 0.01 60`, about `70% 0.01 60`, contact `64% 0.15 40`.

- [ ] **Step 1:** `git switch -c redesign-2026`; scaffold `web` with Vite react-ts template; pin exact versions; add vitest/jsdom/testing-library/playwright; `npx playwright install chromium`.
- [ ] **Step 2: Failing tests.** `tests/smoke.test.tsx`: renders `<App/>`, `getByRole('heading',{level:1})` has text `Prem B`. `e2e/smoke.spec.ts`: at 375 and 1440, `document.documentElement.scrollWidth <= innerWidth`.
- [ ] **Step 3:** `npx vitest run` → FAIL.
- [ ] **Step 4:** Implement tokens/base CSS (`html,body{overflow-x:clip;background:var(--c-base);color:var(--c-ink)}`, fonts via @fontsource-variable), App with placeholder `<h1>Prem B</h1>`.
- [ ] **Step 5:** vitest PASS; playwright smoke PASS; `npm run build` OK.
- [ ] **Step 6:** Commit `chore(web): scaffold vite app, tokens, fonts, test harness`.

### Task 2: Field engine — shapes + shader + canvas

**Files:** Create `src/field/shapes/{noise,wordmark,graph,waveform,cloud,screen,lattice,horizon,grid}.ts`, `src/field/{palette,degrade}.ts`, `src/field/{FieldPoints,FieldCanvas}.tsx`, `src/field/field.{vert,frag}.glsl`, `src/field/useCursor.ts`; tests `tests/field/shapes.test.ts`, `tests/field/field-degrade.test.ts`.

**Interfaces — Produces:**
- `type Shape = Float32Array` (length `n*3`; box x∈[-8,8], y∈[-4.5,4.5], z∈[-3,3]).
- `noiseShape(n, seed?)`, `wordmarkShape(n, lines: string[], fontFamily: string, sampler?: (lines)=>[number,number][])`, `graphShape(n, nodes:{id,x,y}[], edges:[string,string][])` (~35% of points on node discs, rest on edges), `waveformShape(n, samples: Float32Array)`, `cloudShape(n, anchors:[x,y,z][])` (first `anchors.length` points exactly at scaled anchors), `screenShape(n, w, h, radius)`, `latticeShape(n, cols, rows)`, `horizonShape(n)`, `gridShape(n, spacing)` — all `: Shape`.
- `chooseCount({width:number; cores:number}): number`; `shouldDegrade(frameTimesMs:number[]): boolean` (median > 22).
- `palette: Record<ChapterId, [r,g,b]>` (linear RGB of Task 1 accents).
- `<FieldCanvas count onDegrade onContextLost />` reads `useProgress()` (Task 3) and `useCursor()`.
- Uniforms: `uFrom`,`uTo` (RGB32F DataTexture, side `ceil(sqrt(n))`), `uMix`, `uTime`, `uCursor` vec3, `uCursorRadius`, `uAccent` vec3, `uPixelRatio`, `uHits[8]` + `uHitScores[8]` (Task 7). Blend `mix(from,to,smoothstep(0,1,uMix))` plus curl-noise weighted by `sin(PI*uMix)`; cursor repulsion with distance falloff. Points crisp, ≤ 2.2 px, no additive glow, no size-attenuation bokeh.

- [ ] **Step 1: Failing tests:** each generator with `n=10_000` → length 30 000, all finite, inside box; `cloudShape` first 3 points equal scaled anchors (±1e-6); `graphShape` ≥ 30% of points within 0.4 of a node; `chooseCount({width:375,cores:8})===60000`, `chooseCount({width:1440,cores:8})===250000`, `chooseCount({width:1440,cores:4})===60000`; `shouldDegrade(Array(24).fill(30))===true`, `shouldDegrade(Array(24).fill(16))===false`.
- [ ] **Step 2:** FAIL. **Step 3:** implement (R3F `<Canvas dpr={[1,2]} gl={{antialias:false,powerPreference:'high-performance'}}>`, pause when `document.hidden`, `webglcontextlost` → `onContextLost`). **Step 4:** PASS.
- [ ] **Step 5:** Browser check with dev-only `?debug=field` slider: crisp data points (not stars), cursor push visible, ~60 fps desktop.
- [ ] **Step 6:** Commit `feat(field): shape generators, morph shader, adaptive canvas`.

### Task 3: Scroll → chapter progress

**Files:** Create `src/state/progress.ts`, `src/scroll/useSmoothScroll.ts`; test `tests/state/progress.test.ts`.

**Interfaces — Produces:**
- `type ChapterId = 'intro'|'agents'|'meetassist'|'search'|'uomi'|'migration'|'earlier'|'about'|'contact'`
- `type ChapterBounds = {id: ChapterId; start: number; end: number}[]`
- `blendAt(bounds, scrollY, viewportH): {from: ChapterId; to: ChapterId; mix: number; active: ChapterId}` — morph over the last 35% of each chapter's span, mix clamped 0..1, pure.
- `setBounds(b)`, `useProgress()` (rAF-coalesced subscription).
- `useSmoothScroll(): {scrollTo(target: string|number): void}` — Lenis `lerp:0.1`, GSAP ticker drives `lenis.raf`, `ScrollTrigger.update` on scroll; native scroll under reduced motion.

- [ ] **Step 1: Failing tests:** at a chapter start `mix===0 && from===to===active`; 82.5% through `agents` → `from:'agents', to:'meetassist', |mix-0.5|<0.01`; `"jump to any scroll position yields exact chapter blend"` (200 random scrollY; result equals fresh call); beyond end → `from===to==='contact'`.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** Commit `feat(scroll): chapter blend model and smooth scroll`.

### Task 4: Content model + NDA guard

**Files:** Create `src/content.types.ts`, `src/content.ts` (orchestrator writes all copy), `tests/content.test.ts`, `web/nda-blocklist.local.txt` (git-ignored, never committed).

**Interfaces — Produces:**
- `Project = {id:'agents'|'meetassist'|'resolve'|'uomi'|'migration'|'aarcs'|'robotarm'; title; kicker; summary; story; built:string[]; stack:string[]; links?:{label;href}[]; video?:{webm;mp4;poster;label}; images?:{src;alt}[]; nda?:boolean}`
- `Role = {org; title; start:'YYYY-MM'; end:'YYYY-MM'|'present'; summary}`; `Passage = {id; text; target: Project['id']|'about'|'earlier'}`
- `content = {person:{name:'Prem B'; title:'AI Engineer'; positioning; location:'Chennai, India'; email:'prem112004@gmail.com'; links:{github; linkedin}; resume:'/resume/Prem_B_Resume.pdf'}; roles: Role[]; projects: Project[]; publication; education; skills: Record<string,string[]>; languages: string[]; passages: Passage[]}`

- [ ] **Step 1: Failing tests:** `person.title==='AI Engineer'`; `roles[0]` = `{org:'HCLTech', title:'AI Engineer', start:'2026-03', end:'present'}`; projects have non-empty summary/story/stack; links start `https://`; `nda:true` projects have no links/video; `60 ≤ passages.length ≤ 120`, each 2–4 sentences, targets resolve; NDA: if `nda-blocklist.local.txt` exists, no term (case-insensitive) in `JSON.stringify(content)` — else skip with a warning; no emoji code points.
- [ ] **Step 2:** FAIL. **Step 3:** orchestrator writes `content.ts` per spec §5 and §10b. **Step 4:** PASS.
- [ ] **Step 5:** Commit `feat(content): typed content model and NDA guard` (verify blocklist is not staged).

### Task 5: Chrome — loader, nav, chapter rail, clock, reveal

**Files:** Create `src/chrome/{Loader,Nav,ChapterRail,Clock}.tsx`, `src/motion/Reveal.tsx`; tests `tests/chrome/*.test.tsx`.

**Interfaces — Produces:**
- `<Loader progress onDone />` — counter `000`→`100` from real progress (fonts ready, field textures built, intro poster loaded); clip-path wipe exit.
- `<Nav />` — wordmark left; Work (`#agents`), About (`#about`), Résumé (`/resume/Prem_B_Resume.pdf`, new tab), Email (`mailto:`); single line ≥ 320 px (hide "Work" < 360 px).
- `<ChapterRail active />` — names on desktop, thin bar on mobile; `aria-current="step"`; click → `scrollTo('#id')`.
- `<Clock tz="Asia/Kolkata" />` → `HH:MM IST`.
- `<Reveal as lines>` — line-mask reveal in view, once; final state immediately under reduced motion.

- [ ] **Step 1: Failing tests:** Loader shows `042` at 0.42 and calls `onDone` at 1; rail sets `aria-current` and calls `scrollTo('#search')`; Résumé link has correct href, `target="_blank"`, `rel="noopener"`; Clock matches `/^\d{2}:\d{2} IST$/`; Reveal under reduced motion renders full text with no transform.
- [ ] **Step 2–4:** FAIL → implement → PASS; browser check 1440/375.
- [ ] **Step 5:** Commit `feat(chrome): loader, nav, chapter rail, clock, reveal`.

### Task 6: Chapters + project panel

**Files:** Create `src/chapters/*.tsx`, `src/field/chapterShapes.ts`, `src/panel/{ProjectPanel.tsx,usePanelRoute.ts}`; modify `src/App.tsx`; tests `tests/panel.test.tsx`, `e2e/chapters.spec.ts`.

**Interfaces:**
- Consumes: Tasks 2–5.
- `buildChapterShapes(n, content, corpus): Record<ChapterId, Shape>` — intro wordmark `['PREM B','AI ENGINEER']`; agents graph (nodes: input, generator, validator, reviewer, memory, output; edges incl. validator→generator retry); meetassist waveform; search cloud (corpus `pos`); uomi screen 9:19.5; migration lattice; earlier grid; about grid (sparser); contact horizon.
- Each chapter: `<section id data-chapter aria-labelledby>`; alternate bias-left/bias-right; no cards — typographic blocks + mono metadata rows; "Open project" → `open(id)`. DOM `<h1>` is "Prem B — AI Engineer"; the giant wordmark is the field.
- `usePanelRoute(): {openId; open(id); close()}` syncs `#project=<id>`, restores scroll on close.
- `<ProjectPanel id />` — Motion slide-over (desktop right, mobile bottom sheet), `role="dialog" aria-modal`, focus trap, Escape closes; optional fields only when present; NDA projects show `/stills/<id>.webp`.

- [ ] **Step 1: Failing tests:** `open('uomi')` shows heading "UOMi"; Escape closes and focus returns to trigger; load with `#project=meetassist` opens it; NDA panel has no links. E2E: section ids in order `intro, agents, meetassist, search, uomi, migration, earlier, about, contact`; `deep link opens panel`.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** Orchestrator screenshots every chapter at 1440 and 375 and approves layout.
- [ ] **Step 6:** Commit `feat(chapters): film chapters, shape mapping, project panel`.

### Task 7: Real semantic search

**Files:** Create `scripts/build-corpus.mjs`, `src/search/{search.ts,search.worker.ts,keyword.ts,corpus.json}`; modify `src/chapters/Search.tsx`; test `tests/search/search.test.ts`.

**Interfaces — Produces:**
- `build-corpus.mjs` (npm script `corpus`): embeds `content.passages` with `@huggingface/transformers` `feature-extraction`, model `Xenova/all-MiniLM-L6-v2`, `{pooling:'mean', normalize:true}`; `umap-js` `{nComponents:3, nNeighbors:8, minDist:0.3}` with seeded RNG → `corpus.json` `{model, dim:384, items:[{id,target,text,vec(4 dp),pos:[x,y,z]}]}` (< 400 KB).
- `cosine(a,b): number`; `topK(q, items, k): {id,score}[]` (desc); `keywordSearch(q, items, k)`.
- `createSearch(): {ready: Promise<'model'|'keyword'>; search(q, k=5): Promise<{mode:'model'|'keyword'; hits:{id,score}[]}>}` — worker loads quantised model (`dtype:'q8'`) on first focus; error or 15 s timeout → `'keyword'`.
- Hits light their anchors via `uHits/uHitScores`; UI shows mode label, loading state, score per hit; hit click → panel or anchor.

- [ ] **Step 1: Failing tests:** cosine identical = 1, orthogonal = 0; topK sorted length k; `keywordSearch('tamil speech')` top hit targets `meetassist`; `"falls back to keyword when worker errors"` → mode `keyword` within 100 ms.
- [ ] **Step 2–4:** FAIL → implement → PASS; run `npm run corpus`, commit `corpus.json`.
- [ ] **Step 5:** Browser: "offline speech recognition" → MeetAssist in top 3; "rag helpdesk" → Resolve AI top 1.
- [ ] **Step 6:** Commit `feat(search): in-browser semantic search over real corpus`.

### Task 8: Mic VAD demo

**Files:** Create `src/mic/{vad.ts,useMic.ts,MicDemo.tsx}`; tests `tests/mic/vad.test.ts`, `tests/mic/vad-ui.test.tsx`.

**Interfaces — Produces:**
- `createVad({threshold=-45 /*dBFS*/, hangoverMs=300, minSpeechMs=120}?): {push(rmsDb:number, tMs:number): 'speech'|'silence'; segments(): {start,end}[]}`
- `useMic(): {state:'idle'|'asking'|'live'|'denied'|'unsupported'; start(); stop(); analyser}` — stop releases tracks + closes AudioContext; auto-stop on unmount and when chapter leaves viewport.
- `<MicDemo />` — button "Try it — nothing leaves your browser"; caption "Simple in-browser voice detection. MeetAssist itself uses Silero VAD with whisper.cpp / IndicConformer."; no mic → looped "demo signal"; samples update the waveform shape texture at ≤ 30 Hz.

- [ ] **Step 1: Failing tests:** -70 dBFS only → 0 segments; 500 ms at -20 dBFS → 1 segment ≈ 500 ms + hangover; 60 ms blip → 0 segments; `"denied permission falls back to demo"` (mock `NotAllowedError`) → state `denied`, text "Mic blocked — showing a demo signal", no throw; `stop()` calls `stop()` on every track.
- [ ] **Step 2–4:** FAIL → implement → PASS; orchestrator browser check with real mic and with denial.
- [ ] **Step 5:** Commit `feat(mic): opt-in in-browser VAD demo`.

### Task 9: Real footage and photography

**Files:** Create `capture/{uomi-capture.spec.ts,playwright.config.ts}`, `web/scripts/process-images.mjs`; outputs `web/public/video/uomi.{webm,mp4,jpg}`, `web/public/img/*`.

**Interfaces — Produces:**
- UOMi source cloned to the session scratchpad (never into this repo); `frontend/mobile`: `npm ci`, `npx expo start --web --port 8081`, demo mode.
- Capture: Chromium 390×844, DPR 2, `recordVideo`; flow Welcome → sign in `kabir.r` / `demo1234` (public demo credentials in the repo README) → Home → a space → add expense with split → settle up → notifications; 600–900 ms holds. ffmpeg → VP9 WebM + H.264 MP4, 30 fps, ≤ 3 MB each, + poster JPG.
- `process-images.mjs` (sharp): `frontend/public/my images/shared image (3).jpg` → `img/terracotta.{avif,webp,jpg}` @ 640/1080/1600 w; `shared image (4).jpg` → `img/blazer.*`; MeetAssist README screenshots + `frontend/public/images/Resolve_AI.png` → `img/*`. Resize/encode, EXIF-orient, strip metadata only — **no face edits**.
- Fallback if Expo web fails: Remotion pan of UOMi screenshots, labelled "screenshots".

- [ ] **Step 1:** Run capture; review frames — demo data only, no debug overlays.
- [ ] **Step 2:** Run `process-images`; verify outputs and sizes.
- [ ] **Step 3:** Commit `feat(assets): real UOMi footage and processed photography`.

### Task 10: Remotion showreel

**Files:** Create `reel/` (remotion 4.0.547): `src/Root.tsx`, `src/Reel.tsx`, `src/scenes/{Open,Agents,MeetAssist,Search,Uomi,Migration,Close}.tsx`, `src/lib/beat.ts`, `src/tokens.ts`.

**Interfaces — Produces:**
- `beat(n) → frame` with `FPS=30`, `BPM=120`; every cut on a beat.
- `Reel16x9` 1920×1080 and `Reel9x16` 1080×1920, 30–45 s. Same palette/fonts/particle language as the site; real assets only; kinetic type chapter titles; max one bloom transition per 8 beats.
- Outputs to `web/public/video/`: `reel-16x9.{mp4,webm}` (≤ 8 MB), `reel-9x16.mp4`, `reel-poster.jpg`.

- [ ] **Step 1:** Implement scenes; orchestrator reviews in Remotion Studio against spec §7 + anti-goals; iterate until it passes.
- [ ] **Step 2:** Render; verify duration (ffprobe) and size budget.
- [ ] **Step 3:** Commit `feat(reel): remotion showreel 16:9 and 9:16`.

### Task 11: Video components

**Files:** Create `src/video/{LoopVideo,ReelModal,VideoScreen}.tsx`; test `tests/video/loopvideo.test.tsx`.

**Interfaces — Produces:**
- `<LoopVideo sources:{webm,mp4} poster label />` — `muted playsInline loop preload="none"`; plays while ≥ 25% visible, pauses otherwise / when hidden.
- `<ReelModal open onClose />` — full-screen dialog, native controls, sound only here, focus trap, Escape.
- `<VideoScreen src poster />` — R3F plane with `VideoTexture`, rounded-rect alpha mask, drag-tilt rigid rotation ±18°, springs back.

- [ ] **Step 1: Failing tests:** LoopVideo attributes present; `pause()` when not intersecting; ReelModal Escape closes and restores focus.
- [ ] **Step 2–4:** FAIL → implement → PASS; wire intro "Play reel", pre-Contact full-bleed loop, UOMi VideoScreen, panel videos.
- [ ] **Step 5:** Commit `feat(video): loop video, reel modal, video texture screen`.

### Task 12: Reduced motion & no-WebGL path

**Files:** Create `src/a11y/{useReducedMotion.ts,Static.tsx}`, `scripts/capture-stills.mjs`; outputs `public/stills/<chapter>.webp`; e2e `e2e/static.spec.ts`.

**Interfaces — Produces:** `useReducedMotion(): boolean`; `canWebGL(): boolean`; `<Static />` decorative still per chapter behind the same DOM; `capture-stills.mjs` renders `?still=<chapter>` (settled shape, no motion) at 1600×900 → webp.

- [ ] **Step 1: Failing e2e:** reduced motion → canvas absent, no animation > 150 ms; `context loss shows stills` (`WEBGL_lose_context`) → stills within 500 ms, text readable.
- [ ] **Step 2–4:** FAIL → implement → PASS; generate and commit stills.
- [ ] **Step 5:** Commit `feat(a11y): reduced-motion and no-webgl static film`.

### Task 13: SEO, meta, llms.txt, Markdown mirror

**Files:** Modify `index.html`; create `scripts/build-mirror.mjs` → `public/content.md`; `public/{llms.txt,robots.txt,sitemap.xml,og.jpg}`; test `tests/meta.test.ts`.

- [ ] **Step 1: Failing test:** `<title>Prem B — AI Engineer</title>`, meta description, OG image, JSON-LD `Person` with `jobTitle:'AI Engineer'`, `worksFor.name:'HCLTech'`, `sameAs` GitHub + LinkedIn; `content.md` contains every project title.
- [ ] **Step 2–4:** FAIL → implement → PASS.
- [ ] **Step 5:** Commit `feat(seo): meta, json-ld, llms.txt, markdown mirror`.

### Task 14: Performance, responsive, accessibility gate

**Files:** Create `scripts/check-budget.mjs`, `e2e/responsive.spec.ts`, `e2e/a11y.spec.ts` (`@axe-core/playwright`, pin current).

- [ ] **Step 1: Failing e2e:** `no horizontal scroll at 320, 375, 768, 1440 and at 200% zoom`; all interactive elements tabbable with visible focus; axe zero serious/critical; `check-budget` fails > 350 KB gz initial JS.
- [ ] **Step 2–4:** fix until PASS; Lighthouse desktop + mobile on `vite preview` (a11y ≥ 95, CLS < 0.05, LCP ≤ 2.5 s desktop); record numbers.
- [ ] **Step 5:** Commit `test: responsive, a11y and performance gates`.

### Task 15: Final design review, NDA review, sign-off

- [ ] **Step 1:** Orchestrator full review vs spec + Hallmark slop test + taste coherence (site ↔ reel); `impeccable-finish-reviewer` second opinion; fix material findings.
- [ ] **Step 2:** NDA: grep `dist/` and `content.ts` against the local blocklist → zero hits.
- [ ] **Step 3:** Add `vercel.json` (long cache for `/video`, `/img`, `/stills`, hashed assets). Prem switches the Vercel root to `web` himself.
- [ ] **Step 4:** Prem reviews the running site and signs off copy; commit/push/PR only when Prem asks.

## Execution order & parallelism

Sequential core: 1 → 2 ∥ 3 ∥ 4 → 5 → 6 → 7 ∥ 8 ∥ 11 → 12 → 13 → 14 → 15. Footage/reel track runs in parallel from the start: 9 → 10 (outputs consumed by 11). Shared-file rule: only one agent edits `App.tsx`, `content.ts` or `tokens.css` at a time.
