import { getDatabase, setCorsHeaders } from './_lib/mongodb.js';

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
    const category = typeof req.query?.category === 'string' ? req.query.category.trim() : '';
    const filter = category && category !== 'All' ? { category } : {};

    const [items, settings] = await Promise.all([
      db.collection('items').find(filter).sort({ category: 1, name: 1 }).limit(500).toArray(),
      db.collection('settings').findOne({ _id: 'shop_settings' })
    ]);

    return res.status(200).json({
      ok: true,
      items: items.map((item) => ({
        id: String(item._id),
        name: item.name,
        category: item.category,
        price: Number(item.price ?? 0),
        stock: Number(item.stock ?? 0),
        image: item.image || '',
        updatedAt: item.updatedAt || null
      })),
      totalItems: items.length,
      settings: settings
        ? {
            websiteLabel: settings.websiteLabel || '',
            websiteUrl: settings.websiteUrl || ''
          }
        : null
    });
  } catch (err) {
    console.error('[api/catalog] Error:', err.message);
    return res.status(500).json({
      ok: false,
      error: 'Database error while fetching catalog items.'
    });
  }
}
