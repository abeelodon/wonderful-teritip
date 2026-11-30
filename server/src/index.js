const app = require('./app');
const config = require('./config');

const server = app.listen(config.port, config.host, () => {
  const displayHost = config.host === '0.0.0.0' ? 'localhost' : config.host;
  console.log('');
  if (config.isProduction) {
    console.warn('  Mode produksi: pastikan HTTPS aktif, TRUST_PROXY benar, dan session store persisten.');
  }
  console.log('  Wonderful Teritip — server lokal');
  console.log(`  Website : http://${displayHost}:${config.port}/`);
  console.log(`  Admin   : http://${displayHost}:${config.port}/admin/`);
  console.log(`  API     : http://${displayHost}:${config.port}/api/health`);
  console.log(`  Bind    : ${config.host}:${config.port}`);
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
