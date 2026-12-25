# Loan EMI Management and Forecasting App

Modern full-featured multi-loan EMI platform built with Next.js App Router, TypeScript, Tailwind, Zustand, and Recharts.

## Implemented Capabilities

- Multi-loan creation and management
- Real-time reducing-balance EMI calculations
- Full amortization schedule generation
- Timeline detection for paid, pending, next, and overdue EMIs
- Part-payment/prepayment simulator with:
  - Reduce EMI mode
  - Reduce tenure mode
- Foreclosure calculator with charge and savings impact
- Interest-rate comparison and strategy simulation
- Advanced analytics dashboard with charts and forecasts
- Notification center for reminder intelligence
- Export to PDF and Excel
- Theme toggle (light/dark)
- Offline-ready foundations via service worker and local persistence

## Tech Stack

- Frontend: Next.js 16, React 19, TypeScript
- Styling: Tailwind CSS v4
- State Management: Zustand
- Forms + Validation: React Hook Form + Zod
- Charts: Recharts
- Reports: jsPDF, xlsx
- Utilities: date-fns, lucide-react, next-themes

## Project Structure

- src/app: route pages
- src/components: shell, charts, loan feature components
- src/lib: financial engine and utilities
- src/store: global loan state and persistence
- src/types: domain types
- public/sw.js and public/manifest.json: PWA/offline baseline

## Run Locally

1. Install dependencies

	npm install

2. Start development server

	npm run dev

3. Build production bundle

	npm run build

4. Start production server

	npm run start

## Notes

- Data is persisted in browser storage.
- Financial calculations include floating-rate support, EMI holidays, late fees, and part-payment penalties.
- This setup is ready for backend integration (NestJS + PostgreSQL or MongoDB) for banking-grade server-side persistence and automation.
