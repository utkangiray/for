/**
 * Forex Signal Engine — Main Entry Point
 *
 * Starts the Fastify API server and the background data ingestor.
 */
const config = require("./config");
const { startIngestor } = require("./services/ingestor");

async function main() {
  console.log("=== Forex Signal Engine ===");
  console.log(`Pairs : ${config.currencyPairs.join(", ")}`);
  console.log(`Poll  : every ${config.pollIntervalSec}s`);
  console.log(`API   : http://${config.server.host}:${config.server.port}`);
  console.log("===========================\n");

  // Start background data ingestion
  startIngestor();

  // Start API server
  const { buildServer } = require("./api/server");
  const server = buildServer();
  await server.listen({ port: config.server.port, host: config.server.host });
}

main().catch((err) => {
  console.error("Fatal:", err);
  process.exit(1);
});
