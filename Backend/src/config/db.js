const { PrismaClient } = require('@prisma/client');

let isConnected = false;

function getPrisma() {
  if (!process.env.MYSQL_URL) {
    return null;
  }
  if (!globalThis.__dgPrisma) {
    globalThis.__dgPrisma = new PrismaClient({
      log: process.env.NODE_ENV === 'development' ? ['warn', 'error'] : ['error']
    });
  }
  return globalThis.__dgPrisma;
}

const connectDB = async () => {
  if (!process.env.MYSQL_URL) {
    console.warn('[DataGalactic DB] MYSQL_URL is not set. Running with hybrid in-memory storage.');
    isConnected = false;
    return;
  }

  try {
    const prisma = getPrisma();
    await prisma.$connect();
    await prisma.$queryRaw`SELECT 1`;
    isConnected = true;

    const parsed = new URL(process.env.MYSQL_URL);
    const dbName = parsed.pathname.replace(/^\//, '') || 'defaultdb';
    console.log(`[DataGalactic DB] Prisma + MySQL Connected successfully! (Host: ${parsed.hostname}, DB: ${dbName})`);
  } catch (error) {
    console.warn(`[DataGalactic DB] Prisma MySQL connection failed (${error.message}). Running with hybrid in-memory storage.`);
    isConnected = false;
  }
};

const closeDB = async () => {
  if (globalThis.__dgPrisma) {
    await globalThis.__dgPrisma.$disconnect();
    isConnected = false;
  }
};

const getStatus = () => isConnected;

module.exports = { connectDB, closeDB, getStatus, getPrisma };
