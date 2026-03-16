# AI Shop Manager (MERN)

This repository contains a scaffold for a Liquor Shop Inventory & POS system (MERN). It includes:

- Backend: Express, MongoDB, JWT auth, upload-excel parser (SheetJS + optional OpenAI), cron low-stock email, seed script.
- Frontend: React + Vite, Tailwind, React Router, Recharts, basic pages scaffolding.

Getting started:

1. Backend
   - cd backend
   - cp .env.example .env and edit values (MONGODB_URI, JWT_SECRET, OPENAI_API_KEY optionally, SMTP_...)
   - npm install
   - For MongoDB (original flow): run `npm run seed` to seed Mongo, and `npm run dev` to start the server.
   - For lightweight SQLite dev (no Mongo required): run `node src/seed/seed_sql.js` to seed SQLite and then `npm run dev`.

2. Frontend
   - cd frontend
   - npm install
   - npm run dev

Notes & assumptions:
- The full 150 IMFL product list was not provided; the seed script will generate 150 sample products. Replace `backend/src/seed/products.json` with your full list if available.
- OpenAI usage requires setting OPENAI_API_KEY. If not set, the server uses a simple fallback parser.
- The project is scaffolded to be extended: prediction (TF.js), POS UI, and detailed features are left as TODOs but key plumbing is included.

Next steps I can implement on request:
- Complete POS UI with cart sync and payment simulation.
- Implement sales prediction endpoint using TF.js with example model training.
- Add unit/integration tests and GitHub Actions.
- Replace sample product seed with your pasted IMFL list.

