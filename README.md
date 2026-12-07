# EdvoSkill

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
