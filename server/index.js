import app from './app.js';
import { config } from './config/env.js';
import { getDatabase, closeDatabase } from './config/database.js';

// Ensure DB is initialized before server starts
try {
  getDatabase();
  console.log('🌿 [Database] SQLite initialized and schema verified successfully.');
} catch (err) {
  console.error('❌ [Database] Failed to initialize SQLite database:', err);
  process.exit(1);
}

const server = app.listen(config.port, () => {
  console.log(`
╔═══════════════════════════════════════════════════════════╗
║  🌿 NECTAR SMART FINANCE — BACKEND API SERVER RUNNING   ║
╠═══════════════════════════════════════════════════════════╣
║  • Port:        ${String(config.port).padEnd(41)} ║
║  • Environment: ${config.nodeEnv.padEnd(41)} ║
║  • Health:      http://localhost:${config.port}/api/health${' '.repeat(Math.max(0, 19 - String(config.port).length))} ║
║  • API Base:    http://localhost:${config.port}/api       ${' '.repeat(Math.max(0, 19 - String(config.port).length))} ║
╚═══════════════════════════════════════════════════════════╝
  `);
});

// Graceful Shutdown
function handleShutdown(signal) {
  console.log(`\n🛑 Received ${signal}. Gracefully shutting down Nectar backend...`);
  server.close(() => {
    closeDatabase();
    console.log('🌿 Database connection closed. Server exited cleanly.');
    process.exit(0);
  });
}

process.on('SIGTERM', () => handleShutdown('SIGTERM'));
process.on('SIGINT', () => handleShutdown('SIGINT'));

export default server;
