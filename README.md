<p align="center">
  <img src="public/edvoskill-logo.svg" alt="EdvoSkill logo" width="72" height="72" />
</p>

<h1 align="center">EdvoSkill</h1>

<p align="center">An AI-enabled learning platform for learners, instructors, and institutions.</p>

EdvoSkill is an AI-enabled learning platform prototype by Velnix Solutions. It brings course discovery, personalized study tools, instructor workflows, and platform administration into one web app.

## What's inside

- **Learner experience:** course discovery and details, a learning workspace, notes, assessments, assignments, progress, live classrooms, certificates, notifications, and profile settings.
- **Instructor tools:** course and assessment building, student and assignment management, evaluation, analytics, and live-class management.
- **Administration:** dashboards for users, institutions, programs, payments, support, system settings, analytics, and audit logs.
- **AI learning assistant:** server-side Gemini integration with optional course context.
- **Design references:** standalone screen prototypes and screenshots in [`design/`](design/).

## Tech stack

- React 19 and TypeScript
- Vite 8
- Tailwind CSS 4
- Express 4
- Google Gemini via `@google/genai`

## Get started

Use a recent Node.js LTS release and npm.

```sh
npm ci
```

Create a `.env` file in the project root:

```dotenv
PORT=3000
SESSION_SECRET=replace-with-a-long-random-secret
GEMINI_API_KEY=your-gemini-api-key
```

`GEMINI_API_KEY` is needed for the AI assistant; the rest of the app can run without it. Keep real credentials in `.env` or your deployment secret store, never in source control. The server generates an ephemeral session secret when `SESSION_SECRET` is omitted; configure a stable secret for deployments.

Start the app in development mode:

```sh
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). The Express server serves the API and Vite development middleware together.

## Useful commands

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run lint` | Run the TypeScript check (`tsc --noEmit`) |
| `npm run build` | Create the production frontend build in `dist/` |
| `npm run preview` | Preview the Vite build |
| `npm start` | Start `server.ts` |

For production, build the frontend, set `NODE_ENV=production`, and start the server. For example, in PowerShell:

```powershell
npm run build
$env:NODE_ENV = "production"
npm start
```

The server uses `PORT` when set and otherwise listens on port `3000`.

## CI/CD

GitHub Actions runs the data tests, TypeScript check, and production build for pull requests targeting `main` and pushes to `main`. The workflow is in [`.github/workflows/ci.yml`](.github/workflows/ci.yml).

Continuous deployment is handled by the Vercel Git integration. Confirm the repository is connected in Vercel and that `main` is set as the production branch; pull requests receive preview deployments and pushes to `main` trigger production deployments. To prevent unverified changes reaching production, protect `main` in GitHub and require the CI check before merging.

Set `GEMINI_API_KEY` and `SESSION_SECRET` in Vercel's environment variables rather than committing secrets. The Express server currently serves the Vite build with `express.static(dist)`; Vercel's [Express deployment guide](https://vercel.com/docs/frameworks/backend/express) notes that static assets should be served from `public/`, so verify the production deployment serves both the app and its assets correctly.

## Project layout

```text
src/
  App.tsx                 Client-side routes and application state
  components/             Learner, instructor, admin, and shared UI
  data/                   Feature data, helpers, and focused tests
  types/                  Shared TypeScript types
server.ts                 Express API and production server
design/
  UI -UX/                 Screen-by-screen HTML design references
  Screenshoot/            Design screenshots
```

## API overview

The Express API includes health and authentication endpoints, learner dashboard and course actions, learning notes and submissions, instructor workflows, admin operations, and the AI assistant at `/api/ai-assistant/chat`. Most API routes are grouped under `/api/auth`, `/api/dashboard`, `/api/courses`, `/api/learn`, `/api/instructor`, and `/api/admin`.

## Prototype limitations

Application records are currently held in server memory rather than a persistent database, so they reset when the server restarts. Email verification and password-reset flows also need a production email provider. Add persistent storage, operational email delivery, and deployment-specific security controls before using this prototype with real users or data.

## Project documentation

1. **Project Initiation & Planning**
2. [Requirement Analyses](https://app.notion.com/p/2-Requirement-Analyses-42d38280296480fd8024f523bd4178f7?pvs=21)
3. [03. System Design & Architecture](https://app.notion.com/p/03-System-Design-Architecture-42e38280296480d3be88e67c2a72c14d?pvs=21)
4. [04. Development & Implementation](https://app.notion.com/p/04-Development-Implementation-42e38280296480d581e9da5d564dc32f?pvs=21)
5. [05. Testing & Quality Assurance (QA)](https://app.notion.com/p/05-Testing-Quality-Assurance-QA-42e38280296480769187f3a8b57a5877?pvs=21)
6. [06. Deployment & Release](https://app.notion.com/p/06-Deployment-Release-42e382802964805fae72f05ade0cf0b9?pvs=21)
7. [07. Training & Documentation Plan](https://app.notion.com/p/07-Training-Documentation-Plan-42e38280296480f986faecc504eb68a0?pvs=21)
8. [08. Maintenance & Support Plan](https://app.notion.com/p/08-Maintenance-Support-Plan-42e38280296480db90aed1d1f52ec16d?pvs=21)
9. [09. Project Closure & Handover Plan](https://app.notion.com/p/09-Project-Closure-Handover-Plan-42e382802964809b9042d095a9d43ea9?pvs=21)
