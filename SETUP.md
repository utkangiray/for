# Forex Signal Engine — Setup Guide

## Prerequisites

Install these on the target PC:

1. **Node.js 18+** — https://nodejs.org/
2. **PostgreSQL 16** — https://www.enterprisedb.com/downloads/postgres-postgresql-downloads
   - Remember the password you set for the `postgres` user
   - Keep default port `5432`
3. **TimescaleDB extension** — https://docs.timescale.com/self-hosted/latest/install/installation-windows/
   - Pick the installer matching your PostgreSQL 16 version

## Setup Steps

### 1. Copy the project folder
Copy the entire `for` folder to the new PC (excluding `node_modules`).

### 2. Install dependencies
```bash
cd for
npm install
cd client && npm install && cd ..
```

### 3. Configure environment
```bash
copy .env.example .env
```
Edit `.env` and set:
- `DB_PASSWORD` — the password you chose during PostgreSQL install
- `TWELVE_DATA_API_KEY` — get a free key at https://twelvedata.com

### 4. Initialize database + seed data
```bash
npm run setup
```
This creates the database, tables, and loads 500 historical candles.

### 5. Start the app
```bash
npm run dev
```
Opens:
- **API** at http://localhost:3000
- **Dashboard** at http://localhost:5173

## Available Commands

| Command | What it does |
|---|---|
| `npm run setup` | Create DB + tables + seed historical data |
| `npm run dev` | Start backend + React dashboard together |
| `npm run dev:api` | Start backend only |
| `npm run dev:ui` | Start React dashboard only |
| `npm run seed` | Re-seed historical candles |
| `npm run migrate` | Run DB migrations only |
| `npm run backtest` | Run backtesting script |
