# Your Tutor

An AI-powered writing coach for high school ESL students. Uses a Socratic approach — it guides students to improve their own writing instead of rewriting for them.

## Features

- **Essay Assessment** — scored against a real 9th–12th grade Common Core ELA rubric
- **Essay Outline Assessment** — dedicated rubric for planning documents
- **Grade Level Calibration** — select Grade 9–12; standards tighten at each level
- **Socratic Feedback** — quotes the exact problem phrase, explains why, teaches the rule
- **Multiple AI Models** — Claude Sonnet (default) or Gemini 2.0 Flash
- **Sticky Input Panel** — essay stays visible while scrolling through results

## Rubrics

### English Essay (100 pts)
| Category | Points |
|---|---|
| Argument & Thesis | 20 |
| Organization | 20 |
| Development & Evidence | 25 |
| Language & Style | 20 |
| Conventions | 15 |

### Essay Outline (100 pts)
| Category | Points |
|---|---|
| Thesis & Central Claim | 25 |
| Structure & Format | 25 |
| Supporting Points & Evidence Plan | 25 |
| Completeness & Balance | 25 |

## Setup

```bash
# 1. Clone the repo
git clone git@github.com:mathfool/alextutor.git
cd alextutor

# 2. Install dependencies
npm install

# 3. Configure environment
cp .env.example .env
# Edit .env and fill in your API key(s)

# 4. Start the server
npm start
# → http://localhost:3000
```

## Environment Variables

```
ANTHROPIC_API_KEY=   # Required for Claude (get at console.anthropic.com)
GEMINI_API_KEY=      # Optional for Gemini (get at aistudio.google.com)
CLAUDE_MODEL=        # Optional override, default: claude-sonnet-4-5
PORT=                # Optional, default: 3000
```

## Tech Stack

- **Backend** — Node.js, Express
- **AI** — Anthropic Claude SDK, Google Generative AI SDK
- **Frontend** — Vanilla JS, HTML, CSS (no framework)
