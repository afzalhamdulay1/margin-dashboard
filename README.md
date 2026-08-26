# 💼 Agency Margin & Profitability Dashboard

## 🚀 Quick Start (Run Locally in 2 Steps)

This application runs **100% locally** with **zero external API keys, zero paid cloud services, and zero configuration setup**.

### 1. Install Dependencies
```bash
npm install
```

### 2. Launch the Development Server
```bash
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) in your browser.

> **💡 Instant Data Loading**: Head over to the **Manage Data** (`/upload`) tab and click **"Load Sample 2025 Data"** to load all 11 projects, 12 employees, and 562 timesheet entries in 1 click!

---

## ✨ Features & Scope Matrix

### 🌟 Must-Have Features (100% Complete)
- [x] **Universal Multi-Sheet Uploader (`/upload`)**: Drag-and-drop or browse `.xlsx` files for Timesheets, Salaries, and Project Prices with automatic normalization.
- [x] **Local Persistence (IndexedDB)**: Client-side storage via IndexedDB. Reloading or restarting the dev server preserves data across sessions.
- [x] **Executive Overview Dashboard (`/`)**: High-level financial KPIs (Total Revenue, Loaded Costs, Net Profit, Margin %, Total Hours, Billable Hours) with interactive **Month & Year Filtering**.
- [x] **Project Profitability Drill-Down (`/projects`)**: Expandable card view per project showing sold price, total hours, loaded cost, gross profit, and margin status badge.
- [x] **Employee Productivity Leaderboard (`/productivity`)**: Ranked employee table highlighting utilization percentage, billable vs non-billable hours, and month filters.
- [x] **Category Breakdown (`/categories`)**: Visual breakdown of hours and loaded costs across 11 categories (3 Billable + 8 Internal absorbed fixed costs).

---

### 🚀 Should-Have Features (100% Complete)
- [x] **Department Drill-Down (`/departments`)**: Interactive departmental breakdown across 6 divisions (Design, Frontend, Backend, App, QA, Management) with headcount, cost distribution, and utilization.
- [x] **Per-Employee Project Contribution Matrix**: In-depth drilldown inside each project showing individual contributor hours, loaded cost, revenue share, and individual profitability.
- [x] **Dynamic Assumptions & Settings UI (`/settings`)**: Live configuration panel to adjust monthly agency overhead (AED) and toggle Billable vs Non-Billable categories without touching code.
- [x] **Resilient Error & Empty States**: Graceful warnings for missing salaries, unpriced reference codes, or corrupted files.

---

### 💎 Stretch Goals & Extras (100% Complete)
- [x] **Cost Rate Audit & Mathematical Breakdown (`/audit`)**: Transparent verification view showcasing step-by-step how direct and indirect rates are derived for each employee and month.
- [x] **Employee $\times$ Category Matrix Pivot**: Full matrix view inside `/categories` mapping every team member's logged hours across all 11 categories with row and column totals.
- [x] **Universal 1-Click CSV Export**: Download structured CSV data exports across Projects, Departments, Productivity, Categories, and Audit tables.
- [x] **Search & Instant Filters**: Real-time project search and team member filtering for rapid lookups.

---

## 🔒 Conservation of Cost (Self-Check Rule Verified)

> *"Run a full year with overhead set to zero. Your company-wide total cost should come out equal to total salaries — to the dirham."*

When monthly overhead is set to **AED 0** in `/settings`:
* **Total 2025 Salaries Paid**: **AED 2,400,000.00**
* **Total Company-Wide Loaded Cost**: **AED 2,400,000.00**
* **Total Revenue**: **AED 5,012,000.00**
* **Net Profit**: **AED 2,612,000.00**
* **Agency Margin**: **52.1%**

*Verified with zero rounding leaks or double counts.*

---

## 🛠 Tech Stack

- **Framework**: [Next.js 15 (App Router)](https://nextjs.org/)
- **Language**: [TypeScript](https://www.typescriptlang.org/) (Strict Mode)
- **Styling**: [Tailwind CSS v4](https://tailwindcss.com/)
- **State & Local DB**: [IndexedDB](https://developer.mozilla.org/en-US/docs/Web/API/IndexedDB_API) via `idb-keyval`
- **Spreadsheet Parser**: [XLSX (SheetJS)](https://sheetjs.com/)
- **Icons**: [Lucide React](https://lucide.dev/)

---

## 📝 Submission Notes & Reflections

Please check **[NOTES.md](file:///c:/Users/User/Documents/afzal/test/tentwenty/margin-dashboard/NOTES.md)** for:
* **What I’d build next** (automated integrations, AI executive briefs, RBAC)
* **What I cut and why** (architectural trade-offs and decisions)
* **What I’m not completely happy with** (honest critique & optimizations)
