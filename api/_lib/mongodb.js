import { MongoClient } from 'mongodb';

const DEFAULT_DB_NAME = 'shop_management';

// Connection pool configuration tailored for Vercel Serverless Functions
// connected to MongoDB Atlas M0 Free Tier ("shop-cluster", AP_SOUTH_1 Mumbai, MongoDB 8.0).
// - maxPoolSize: 5     -> Each warm serverless instance maintains its own pool; keeping it small
//                         avoids exhausting Atlas M0's shared connection cap across bursty invocations.
// - minPoolSize: 0     -> Prevents idle serverless instances from holding open unused connections.
// - maxIdleTimeMS: 15000 -> Releases idle sockets quickly (15s) between low/intermittent requests.
// - connectTimeoutMS: 10000 -> Covers cold-start TLS + DNS SRV handshake to ap-south-1.
// - socketTimeoutMS: 20000  -> Fails slow/stalled queries within Vercel serverless execution limits.
// - serverSelectionTimeoutMS: 5000 -> Fails fast if Atlas is unreachable or IP Access List blocks Vercel.
const MONGO_CLIENT_OPTIONS = {
  maxPoolSize: 5,
  minPoolSize: 0,
  maxIdleTimeMS: 15000,
  connectTimeoutMS: 10000,
  socketTimeoutMS: 20000,
  serverSelectionTimeoutMS: 5000
};

function getMongoUri() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error(
      'Missing MONGODB_URI environment variable. Configure it in Vercel Project Settings -> Environment Variables (or .env.local for local dev).'
    );
  }
  return uri;
}

export function getDbName() {
  return process.env.MONGODB_DB_NAME || DEFAULT_DB_NAME;
}

/**
 * Reuse a single MongoClient promise across warm serverless invocations
 * to prevent connection churn and pool exhaustion.
 */
function getClientPromise() {
  const uri = getMongoUri();

  if (!globalThis._omBichayatMongoClientPromise) {
    const client = new MongoClient(uri, MONGO_CLIENT_OPTIONS);
    globalThis._omBichayatMongoClientPromise = client.connect().catch((err) => {
      // Clear cached rejection so subsequent invocations can retry cleanly.
      globalThis._omBichayatMongoClientPromise = undefined;
      throw err;
    });
  }

  return globalThis._omBichayatMongoClientPromise;
}

export async function getDatabase() {
  const client = await getClientPromise();
  return client.db(getDbName());
}

export function setCorsHeaders(res) {
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PATCH, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
}

export async function readJsonBody(req) {
  if (req.body && typeof req.body === 'object') {
    return req.body;
  }
  if (typeof req.body === 'string' && req.body.trim()) {
    return JSON.parse(req.body);
  }
  const chunks = [];
  for await (const chunk of req) {
    chunks.push(typeof chunk === 'string' ? Buffer.from(chunk) : chunk);
  }
  const raw = Buffer.concat(chunks).toString('utf8').trim();
  return raw ? JSON.parse(raw) : {};
}
