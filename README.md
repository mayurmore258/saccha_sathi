# SacchaSathi — Evidence-Gated Agentic Placement Intelligence Platform

A **100% standalone, offline frontend prototype**. Every student record, research benchmark,
question-bank item, fairness ratio, SHA-256 audit block and state transition is hardcoded in
`frontend/src/data/mockData.ts`. There is no backend, no API call, no telemetry and no auth
provider — open the app and every button, slider, quiz, viva, simulator and export works.

---

## 1. Run it

```bash
cd frontend
npm install
npm run dev          # http://127.0.0.1:5173
```

Production check:

```bash
cd frontend
npm run build        # tsc --noEmit && vite build
npm run preview      # http://127.0.0.1:4173
```

Requires Node 18+. The only state that survives a reload is the light/dark theme
(`localStorage`); everything else is intentionally in-memory so each demo run starts from the
seeded pitch-deck numbers.

---

## 2. The four demo flows

Use the **Quick Demo Switcher** in the top bar (Student · T&P Officer · Recruiter · DPDP <18) or
the sidebar. Every one of the 14 screens is reachable in one or two clicks — there are no
placeholder pages.

### A. Student — Rahul Deshmukh (3rd Year AI & DS, CGPA 8.42, Live KT 0, Dead KT 1)

1. **Skill Graph Profile** (`/student/skills`)
   - Six skills with the five-state lifecycle. Python 92% Verified, SQL 78% Verified,
     React 50% Evidence-linked, Docker 25% Observed, FastAPI 15% Observed,
     System Design 0% Claimed.
   - Press each of the six **SHC presets** — the engine computes 0%, 15%, 25%, 50%, 92% and 58%
     from the formula, not from a lookup table.
   - Move the authorship / viva / doubt / months sliders and watch the gauge, channels and
     `P · T · D` readout recompute live.
   - Scroll to the adaptive half-life chart (h = 6m vs h = 18m, Verified gate at 70%).
   - **1-click dynamic resume**: preview and download a `.md` built only from skills with
     evidence.
2. **Evidence & Viva** (`/student/evidence`)
   - Read-only GitHub attribution table (2 of 14 commits authored, AST verdict, 0% AI-detector
     penalty).
   - Lab/certificate proofs with hashes.
   - **Live 2-minute mutation viva** (FastAPI or React). Answer 2 of 3 mutations correctly and
     the skill jumps **FastAPI 15% → 88%** or **React 50% → 82%**, a W3C VC draft appears, and
     the graph, resume and recruiter record update immediately.
3. **Mock Drive Arena** (`/student/drive`) — aptitude, a real in-browser coding sandbox
   (`new Function`, 4 hidden tests, reference solution available), and a keyword-rubric
   interview. Completing all three unlocks the drive report.
4. **Learning Path** (`/student/learning`) — target-company fit cards plus four
   proof-generating mini tasks. Finishing one links an artefact and recomputes SHC.
5. **Drives & Privacy** (`/student/privacy`) — versioned pass/fail reasons against rule v1.4,
   a 1-click appeal that lands in the audit ledger, DPDP purpose-level revocations, and a
   data-portability download.

### B. T&P Officer — Dr. Anjali Mehta (DJSCE)

1. **Cohort Analytics** (`/tpo/cohort`) — KPI cards (75% placement, 70% verified coverage,
   1:4 shortlist-to-offer), branch × skill heatmap, live JD gap alerts, before/after workshop
   table (−35 pp SQL and Docker), 6-month at-risk forecast.
2. **Approvals & Ledger** (`/tpo/audit`) — approve/reject the human-in-the-loop queue (each
   decision appends a block), then **Simulate DB tamper** (edits block #3) and
   **Verify ledger integrity** to watch the sequential hash wave flag it in crimson.
   *Restore* rebuilds the signed chain.
3. **Fairness Simulator** (`/tpo/fairness`) — drag CGPA from 7.5 to 7.0: College tier moves
   **0.78 (REVIEW) → 0.86 (OK)** and the eligible verified pool grows by **+28**. Publish a new
   rule version to write it to the ledger.
4. **Drive Orchestrator** (`/tpo/orchestrator`) — January-2027 calendar with a real clash on
   14 Jan and auto-resolve; bulk mailer with a `Company | DD Mmm YYYY | HH:MM | Venue` parser;
   shared mock-drive question bank.
5. **NAAC / NIRF Export** (`/tpo/naac`) — Criterion 5.2.1 + NIRF GO packet, hash-anchored to the
   audit chain, with instant CSV download and print layout.

### C. Recruiter — FinEdge Systems

1. **Verified Talent Search** (`/recruiter/search`) — filter by skill, minimum SHC and branch.
   Switch tenant scope to **VPPCOE & VA** and the result set is exactly **0 records** with the
   isolation reason (cross-tenant test). Candidate cards carry plain-language reason codes.
2. **Shortlist & Offer Tracker** (`/recruiter/pipeline`) — submit a JD to get a verified match
   count, inspect the full **W3C Verifiable Credential JSON**, move candidates through
   Applied → Shortlisted → Interview → Offer, and release an offer (which applies the
   single-offer lock).

### D. DPDP <18 gate — Aarav Kulkarni (age 17, DOB 2009-05-14)

`/onboarding` walks the five-step consent wizard. With the under-18 persona selected:

- behavioural tracking is force-locked (Rule 10),
- the wizard refuses to submit until a **guardian OTP** is verified,
- a parental consent token is minted and hashed into the ledger,
- finish to see the consent receipt.

Switch the age gate off on step 4 to see the adult flow (Rahul, 20) with no guardian token.

---

## 3. What is actually computed

`frontend/src/data/mockData.ts` exports a deterministic engine:

```
c_k  = q_k · A_k · 2^(−Δ_t / h_s)
P    = 1 − Π_ch [ 1 − min(cap_ch, 1 − Π_k(1 − c_k)) ]
SHC  = [ 1 − (1 − P)(1 − T) ] · (1 − D)
```

- `q` artefact quality, `A` authorship/authenticity, `h_s` adaptive half-life,
  `T` viva score, `D` doubt penalty.
- Channel caps: certificates 0.25, code/tests 0.65, labs 0.60.
- States: Claimed 0% · Observed 1–39% · Evidence-linked 40–69% · Verified ≥ 70% (W3C VC).
- A dependency-free **real SHA-256** implementation builds and verifies the six-block audit
  chain (checked against Node's `crypto` during development).
- Fairness: group selection rates are recomputed from a documented sensitivity model and the
  four-fifths ratio is `min rate / max rate` with a 0.80 pass line.

Research anchors included in-app: India Skills Report 2026 (32.92% / 56.35% / 79.00%),
Pan et al. ICSE-SEET 2024 (0% AI-detector penalty), Settles & Meeder ACL 2016 (half-life decay),
DPDP Act 2023 + Rules 2025 Rule 10, W3C VC Data Model 2.0, ESCO taxonomy.

---

## 4. Design system

- **Tactile neumorphism only.** Light `#ECEAF6`, dark `#1E202C`, dual-light shadows
  (`.neu-out`, `.neu-in`, `.neu-sm`, `.neu-btn`) and flat solid accents.
- **Zero gradients, zero blur, zero glassmorphism** anywhere in CSS, Tailwind, SVG or Recharts.
- Framer Motion throughout: 0.97 button depress with inset shadow, `layoutId` sliding nav pill,
  spring-animated radial gauge with count-up, staggered card cascade, route transitions and the
  sequential ledger verification wave.
- Semantic accents: Indigo `#4F46E5`, Emerald `#10B981`, Cobalt `#3B82F6`, Amber `#F59E0B`,
  Crimson `#EF4444`, Slate `#8E8AA8`.

---

## 5. Repository layout

```
.
├── .gitignore                # OS, IDE, env secrets, node_modules, dist, future Python
├── README.md
└── frontend/
    ├── .gitignore
    ├── index.html            # applies the persisted theme before first paint
    ├── package.json / package-lock.json
    ├── tailwind.config.js / postcss.config.js / tsconfig.json / vite.config.ts
    ├── public/favicon.svg
    └── src/
        ├── main.tsx / App.tsx / index.css
        ├── context/          # ThemeContext, AppStateContext (all cross-screen state)
        ├── types/sacchasathi.ts
        ├── data/mockData.ts  # every record, benchmark, formula, hash and question
        ├── components/ui/    # NeuCard, NeuButton, NeuToggle, NeuSlider,
        │                     # ShcRadialGauge, SkillStateBadge
        ├── components/layout/# AppShell, SidebarNav
        └── pages/            # auth (2), student (5), tpo (5), recruiter (2)
```

Reset any time with **Reset demo data** in the sidebar footer.
