# Atlasio CRM — AI-Powered Relationship Intelligence Platform

A Salesforce-grade CRM dashboard with integrated agentic AI (ARIA), built to demonstrate enterprise-level technology strategy and AI tooling skills.

> **Portfolio project** — Atlasio Capital Partners · Technology Strategy & Operations

![Dashboard Preview](https://img.shields.io/badge/Status-Live-brightgreen) ![AI](https://img.shields.io/badge/AI-Claude%20Sonnet%204-blue) ![Stack](https://img.shields.io/badge/Stack-Vanilla%20JS%20%2B%20Chart.js-orange)

---

## Live Demo

→ **[aarizery.github.io/crm-ai-dashboard](https://aarizery.github.io/crm-ai-dashboard)**

---

## Features

### Dashboard
- **5-metric KPI strip** — Pipeline value, health score, overdue contacts, active partners, live deals
- **Revenue trend chart** — Monthly pipeline revenue with Q4 forecast overlay (Chart.js)
- **Stage distribution donut** — Real-time deal value by pipeline stage
- **Pipeline funnel** — Animated conversion bars across Lead → Qualified → Active → Partner
- **Live activity feed** — Timestamped interaction log across all contacts

### Pipeline Kanban
- **Salesforce-style board** — 4-column kanban with health score rings per contact
- **Contact health scoring** — 0–100 score with animated circular progress ring
- **Overdue detection** — Red-border cards for contacts not touched in 14+ days
- **One-click detail panel** — Slide-in panel with full contact profile, timeline, and AI actions

### ARIA — AI Relationship Intelligence Assistant
- **Email drafter** — Claude generates personalised follow-up emails based on contact context (stage, last contact, notes, deal value)
- **Next action engine** — Returns structured JSON recommendation: action, urgency, type, rationale
- **Pipeline intelligence** — Analyses all 10 contacts and surfaces: top priority, risk alert, opportunity, Q4 forecast
- **Conversational AI** — Full chat interface with pipeline context, suggestion chips, typing indicators

### Follow-ups Manager
- Auto-detects overdue contacts (14+ days)
- One-click "Draft Email" per overdue contact
- Days-since-contact prominence with critical/warning colour coding

---

## Tech Stack

| Layer | Technology |
|---|---|
| Frontend | Vanilla HTML/CSS/JS — no framework |
| Charts | Chart.js 4.4 |
| AI | Anthropic Claude API (claude-sonnet-4-20250514) |
| Fonts | Outfit + JetBrains Mono (Google Fonts) |
| Data | JSON flat-file (10 realistic contacts) |
| Deployment | GitHub Pages |

---

## Setup

### Run Locally
```bash
git clone https://github.com/aarizery/crm-ai-dashboard
cd crm-ai-dashboard
# Open index.html in browser — no build step needed
```

### Enable GitHub Pages (Live URL)
Settings → Pages → Deploy from branch → main → / (root) → Save

### Connect AI
1. Get a free API key at [console.anthropic.com](https://console.anthropic.com)
2. Open the dashboard → add key in the modal or Settings
3. ARIA activates immediately — pipeline analysis loads automatically

---

## Project Structure

```
crm-ai-dashboard/
├── index.html          # Full dashboard UI (sidebar, topbar, all views, modals)
├── app.js              # CRM logic — KPIs, charts, kanban, contact panel, chat
├── ai.js               # Anthropic API integration — ARIA chat, email drafting, intel
├── styles.css          # Full design system — dark enterprise theme, animations
├── data/
│   └── contacts.json   # 10 realistic contacts across APAC, EMEA, Africa
└── README.md
```

---

## How the Agentic AI Works

ARIA uses a layered prompt architecture:

**1. Pipeline Intelligence (on load)**
All 10 contacts are summarised and sent to Claude with a structured prompt asking for `{topPriority, riskAlert, opportunity, forecast}` as JSON. Rendered in the intel bar.

**2. Email Drafter (per contact)**
Contact's full context object is embedded in a prompt instructing Claude to write as Aariz Ery, Founder of Atlasio Capital Partners. Output is a subject line + email body under 150 words.

**3. Next Action Engine (per contact)**
Returns `{action, urgency, type, rationale}` as JSON — rendered as a styled action card.

**4. ARIA Chat (conversational)**
Full conversation history is maintained client-side. System prompt includes a live pipeline summary. Suggestion chips surface common queries.

---

## What This Demonstrates for KPMG

This project directly maps to **Technology Strategy & Operations** competencies:

- **AI integration** — Real Anthropic API calls with structured prompt engineering, JSON parsing, and error handling
- **Operational automation** — Automated health scoring, overdue detection, and AI-generated outreach
- **Data visualisation** — Chart.js revenue trends, donut charts, animated funnel bars
- **Systems thinking** — Modular architecture separating AI layer, CRM logic, and UI layer
- **Enterprise UX** — Salesforce-grade interface with panel navigation, kanban, and modals

---

*Built by Aariz Ery — Founder & CEO, Atlasio Capital Partners*
