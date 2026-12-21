import { getDatabase, setCorsHeaders } from './_lib/mongodb.js';

function cleanDoc(doc) {
  const { _id, ...rest } = doc;
  return {
    ...rest,
    id: rest.id || String(_id),
    _id: String(_id)
  };
}

function mapRentalItem(item) {
  return {
    id: String(item._id),
    _id: String(item._id),
    name: item.name || '',
    category: item.category || 'General',
    price: Number(item.price ?? 0),
    stock: Number(item.stock ?? 0),
    availableQty: Number(item.stock ?? 0),
    minOrder: 1,
    inStock: Number(item.stock ?? 0) > 0,
    updatedAt: item.updatedAt || null
  };
}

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

    const [
      services,
      gallery,
      cateringPackages,
      cateringChefs,
      weddingPackages,
      testimonials,
      items,
      settings
    ] = await Promise.all([
      db.collection('services').find({}).sort({ order: 1, _id: 1 }).toArray(),
      db.collection('gallery').find({}).sort({ order: 1, _id: 1 }).toArray(),
      db.collection('catering_packages').find({}).sort({ order: 1, _id: 1 }).toArray(),
      db.collection('catering_chefs').find({}).sort({ order: 1, _id: 1 }).toArray(),
      db.collection('wedding_packages').find({}).sort({ order: 1, _id: 1 }).toArray(),
      db.collection('testimonials').find({}).sort({ order: 1, _id: 1 }).toArray(),
      db.collection('items').find({}).sort({ category: 1, name: 1 }).toArray(),
      db.collection('settings').findOne({ _id: 'shop_settings' })
    ]);

    const rentalItems = items.map(mapRentalItem);
    const rentalCategories = [
      'All Items',
      ...Array.from(new Set(rentalItems.map((i) => i.category).filter(Boolean))).sort()
    ];

    return res.status(200).json({
      ok: true,
      services: services.map(cleanDoc),
      gallery: gallery.map(cleanDoc),
      cateringPackages: cateringPackages.map(cleanDoc),
      cateringChefs: cateringChefs.map(cleanDoc),
      weddingPackages: weddingPackages.map(cleanDoc),
      testimonials: testimonials.map(cleanDoc),
      rentalItems,
      rentalCategories,
      settings: settings
        ? {
            websiteLabel: settings.websiteLabel || '',
            websiteUrl: settings.websiteUrl || ''
          }
        : null
    });
  } catch (err) {
    console.error('[api/content] Error:', err.message);
    return res.status(500).json({
      ok: false,
      error: 'Database error while fetching site content from Atlas.'
    });
  }
}
