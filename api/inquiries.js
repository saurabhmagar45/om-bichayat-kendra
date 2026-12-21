import { getDatabase, readJsonBody, setCorsHeaders } from './_lib/mongodb.js';

export default async function handler(req, res) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  try {
    const db = await getDatabase();
    const collection = db.collection('inquiries');

    if (req.method === 'GET') {
      const docs = await collection
        .find({})
        .sort({ createdAt: -1 })
        .limit(100)
        .toArray();

      return res.status(200).json({
        ok: true,
        inquiries: docs.map((d) => ({
          id: String(d._id),
          name: d.name,
          phone: d.phone,
          email: d.email,
          city: d.city,
          eventType: d.eventType,
          message: d.message,
          status: d.status || 'New',
          createdAt: d.createdAt
        }))
      });
    }

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      const phone = String(body.phone || '').trim();
      const email = String(body.email || '').trim();

      if (!name || !phone || !email) {
        return res.status(400).json({
          ok: false,
          error: 'name, phone, and email are required.'
        });
      }

      const now = new Date();
      const doc = {
        name,
        phone,
        email,
        city: String(body.city || '').trim(),
        eventType: String(body.eventType || '').trim(),
        message: String(body.message || '').trim(),
        status: 'New',
        source: 'om-bichayat-website',
        createdAt: now,
        updatedAt: now
      };

      const result = await collection.insertOne(doc);
      return res.status(201).json({
        ok: true,
        inquiry: {
          id: String(result.insertedId),
          ...doc
        }
      });
    }

    return res.status(405).json({ ok: false, error: 'Method not allowed' });
  } catch (err) {
    if (err instanceof SyntaxError) {
      return res.status(400).json({ ok: false, error: 'Invalid JSON request body.' });
    }
    if (!process.env.MONGODB_URI) {
      return res.status(503).json({
        ok: false,
        code: 'MISSING_MONGODB_URI',
        error:
          'Server database is not configured yet (missing MONGODB_URI in Vercel Environment Variables). Please call or WhatsApp 9881392562.'
      });
    }
    console.error('[api/inquiries] Error:', err.message);
    return res.status(500).json({
      ok: false,
      error:
        'Could not connect to MongoDB Atlas. Check MONGODB_URI credentials and Network Access List (allow 0.0.0.0/0 for Vercel).'
    });
  }
}
