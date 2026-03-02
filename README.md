# AI Radiology Assistant

A web app that generates draft ultrasound radiology reports using AI. Supports both Claude (Anthropic) and GPT-4o (OpenAI) as AI providers.

Built with Next.js, TypeScript, Tailwind CSS, and SQLite.

## Features

- **AI Report Generation** — Generate complete ultrasound reports from clinical findings using Claude or OpenAI
- **Streaming Output** — Watch the report generate in real-time
- **Reference Library** — 1,600+ past reports used as style and terminology reference
- **Report Editing** — Edit, refine with AI, and finalize generated reports
- **Patient Management** — Track patients and their report history
- **Print/Export** — Print-ready formatted reports

## Setup

### 1. Install dependencies

```bash
npm install
```

### 2. Configure API keys

Copy `.env.local` and add your API keys:

```
ANTHROPIC_API_KEY=sk-ant-...
OPENAI_API_KEY=sk-...
```

At least one provider must be configured.

### 3. Set up the database

```bash
npm run db:generate
npm run db:migrate
```

### 4. Ingest past reports (optional)

Place `.doc` files in `attached assets/ultrasound past reports/`, then run:

```bash
npm run ingest
```

This parses and categorizes all past reports into the database for use as AI reference context.

### 5. Run the dev server

```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000).

## Project Structure

```
src/
  app/                    # Next.js App Router pages and API routes
    api/
      ai/generate/        # POST — Generate report (streaming)
      ai/refine/          # POST — Refine existing report
      ai/providers/       # GET — Check provider availability
      patients/           # CRUD
      doctors/            # CRUD
      reports/            # CRUD
      reference-reports/  # Query past reports
    report/new/           # Multi-step report generation form
    report/[id]/          # View/edit/print report
    patients/             # Patient list
    settings/             # AI provider configuration
  lib/
    db/                   # Drizzle ORM schema and connection
    ai/                   # AI provider abstraction
      providers/          # Claude and OpenAI adapters
      prompts/            # System prompt construction
      report-pipeline.ts  # Report generation orchestrator
      reference-retriever.ts
  components/             # React components (shadcn/ui)
scripts/
  ingest-past-reports.ts  # Parse .doc files into database
  migrate.ts              # Run database migrations
data/
  radiology.db            # SQLite database (generated)
  style-guides/           # Per-category style guide JSON files
```

## API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/ai/generate` | Generate draft report (streaming) |
| POST | `/api/ai/refine` | Refine existing report with instructions |
| GET | `/api/ai/providers` | Check available AI providers |
| GET/POST | `/api/patients` | List / create patients |
| GET/PUT/DELETE | `/api/patients/:id` | Patient CRUD |
| GET/POST | `/api/doctors` | List / create doctors |
| GET/POST | `/api/reports` | List / create reports |
| GET/PUT | `/api/reports/:id` | Get / update report |
| GET | `/api/reference-reports` | Query past reports by category |

## Database Schema

- **patients** — Patient demographics (name, age, sex, referred by)
- **doctors** — Reporting doctor profiles (name, designation)
- **reports** — Generated reports (clinical input, AI output, final edited version)
- **reference_reports** — Parsed past reports (categorized, observations/opinion split)
- **ai_generation_log** — Audit trail of AI generations (provider, tokens, latency)

## Tech Stack

- **Framework**: Next.js 16 (App Router)
- **Language**: TypeScript
- **Styling**: Tailwind CSS + shadcn/ui
- **Database**: SQLite via Drizzle ORM
- **AI**: Anthropic Claude API + OpenAI API
- **Doc Parsing**: mammoth + macOS textutil
