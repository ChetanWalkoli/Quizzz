const path = require('path');
const mongoose = require('mongoose');

process.env.MONGOMS_DOWNLOAD_DIR = path.resolve(__dirname, '../node_modules/.cache/mongodb-memory-server');
const { MongoMemoryServer } = require('mongodb-memory-server');

process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'test-e2e-jwt-secret-isolated-only';
process.env.JWT_EXPIRE = '1d';
process.env.API_PROVIDER = 'openai';
process.env.OPENAI_API_KEY = 'sk-test-placeholder-never-used';
process.env.FRONTEND_URL = 'http://localhost:3000';

const app = require('../src/server');

let mongoServer;
let httpServer;

async function start() {
  mongoServer = await MongoMemoryServer.create();
  const uri = mongoServer.getUri();
  await mongoose.connect(uri);

  const PORT = process.env.PORT || 5000;
  httpServer = app.listen(PORT, () => {
    console.log(`[E2E-SERVER] Express + MongoMemoryServer listening on port ${PORT}`);
  });
}

async function shutdown() {
  if (httpServer) {
    await new Promise((resolve) => httpServer.close(resolve));
  }
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
  if (mongoServer) {
    await mongoServer.stop();
  }
  process.exit(0);
}

process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);

start().catch((err) => {
  console.error('[E2E-SERVER] Failed to start:', err);
  process.exit(1);
});
