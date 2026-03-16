/**
 * Database Setup Script (native PostgreSQL + TimescaleDB)
 *
 * Replaces docker-compose for local dev. Creates the forex_engine database
 * and enables the TimescaleDB extension.
 *
 * Usage: npm run db:setup
 */
require("dotenv").config();
const { Client } = require("pg");

async function setup() {
  const dbName = process.env.DB_NAME || "forex_engine";

  // Connect to default 'postgres' database first to create our DB
  const adminClient = new Client({
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD,
    database: "postgres",
  });

  try {
    await adminClient.connect();
    console.log("[SETUP] Connected to PostgreSQL.");

    // Create database if it doesn't exist
    const { rows } = await adminClient.query(
      "SELECT 1 FROM pg_database WHERE datname = $1",
      [dbName]
    );

    if (rows.length === 0) {
      await adminClient.query(`CREATE DATABASE "${dbName}"`);
      console.log(`[SETUP] Created database: ${dbName}`);
    } else {
      console.log(`[SETUP] Database "${dbName}" already exists.`);
    }
  } finally {
    await adminClient.end();
  }

  // Now connect to the forex_engine database to enable TimescaleDB
  const appClient = new Client({
    host: process.env.DB_HOST || "localhost",
    port: parseInt(process.env.DB_PORT, 10) || 5432,
    user: process.env.DB_USER || "postgres",
    password: process.env.DB_PASSWORD,
    database: dbName,
  });

  try {
    await appClient.connect();

    await appClient.query("CREATE EXTENSION IF NOT EXISTS timescaledb CASCADE");
    console.log("[SETUP] TimescaleDB extension enabled.");

    console.log("[SETUP] Done! Run 'npm run migrate' next.");
  } catch (err) {
    if (err.message.includes("timescaledb")) {
      console.error(
        "[SETUP] ERROR: TimescaleDB extension not found.\n" +
          "  Install it from: https://docs.timescale.com/self-hosted/latest/install/installation-windows/\n" +
          "  Then re-run: npm run db:setup"
      );
    } else {
      throw err;
    }
  } finally {
    await appClient.end();
  }
}

setup().catch((err) => {
  console.error("[SETUP] Fatal:", err.message);
  process.exit(1);
});
