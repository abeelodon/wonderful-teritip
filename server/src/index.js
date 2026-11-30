const app = require('./app');
const config = require('./config');

const server = app.listen(config.port, () => {
  console.log('');
  console.log('  Wonderful Teritip — server lokal');
  console.log(`  Website : http://localhost:${config.port}/`);
  console.log(`  Admin   : http://localhost:${config.port}/admin/`);
  console.log(`  API     : http://localhost:${config.port}/api/health`);
  console.log(`  Database: ${config.dbPath}`);
  console.log('');
});

server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`Port ${config.port} sudah dipakai. Hentikan proses lain atau ubah PORT di server/.env.`);
    process.exit(1);
  }
  throw err;
});

function shutdown(signal) {
  console.log(`\n[server] ${signal} diterima, menutup server...`);
  server.close(() => process.exit(0));
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));
