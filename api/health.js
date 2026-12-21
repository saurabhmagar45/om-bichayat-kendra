import { getDatabase, getDbName, setCorsHeaders } from './_lib/mongodb.js';

export default async function handler(req, res) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  if (req.method !== 'GET') {
    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  }

  try {
    const db = await getDatabase();
    await db.command({ ping: 1 });

    const collections = await db.listCollections({}, { nameOnly: true }).toArray();

    return res.status(200).json({
      ok: true,
      database: getDbName(),
      collections: collections.map((c) => c.name).sort(),
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    console.error('[api/health] Atlas connection failed:', err.message);
    return res.status(503).json({
      ok: false,
      error: process.env.MONGODB_URI
        ? 'Unable to reach MongoDB Atlas cluster. Check Network Access List and database credentials.'
        : 'MONGODB_URI is not configured in environment variables.'
    });
  }
}
