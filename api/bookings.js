import { ObjectId } from 'mongodb';
import { getDatabase, readJsonBody, setCorsHeaders } from './_lib/mongodb.js';

const ALLOWED_STATUSES = new Set(['Pending', 'Confirmed', 'Completed', 'Cancelled']);

function normalizeBookingDoc(doc) {
  const bookingId = doc.bookingCode || doc.id || (doc._id ? String(doc._id) : '');
  const eventDate = doc.eventDate || doc.bookingDate || '';
  const createdDate =
    doc.createdDate ||
    (doc.createdAt instanceof Date
      ? doc.createdAt.toISOString().split('T')[0]
      : typeof doc.createdAt === 'string'
        ? doc.createdAt.split('T')[0]
        : '');

  return {
    _id: doc._id ? String(doc._id) : undefined,
    id: bookingId,
    bookingCode: doc.bookingCode || bookingId,
    customerName: doc.customerName || doc.customer || '',
    customer: doc.customer || doc.customerName || '',
    phone: doc.phone || '',
    email: doc.email || '',
    eventType: doc.eventType || 'Wedding Event',
    eventDate,
    bookingDate: doc.bookingDate || eventDate,
    bookingTime: doc.bookingTime || '10:00',
    venue: doc.venue || doc.city || '',
    city: doc.city || doc.venue || '',
    guestCount: Number(doc.guestCount ?? doc.guests ?? 0),
    guests: Number(doc.guests ?? doc.guestCount ?? 0),
    budget: doc.budget || '',
    packageSelected: doc.packageSelected || 'Custom Bespoke Selection',
    services: Array.isArray(doc.services) ? doc.services : [],
    notes: doc.notes || '',
    estimatedTotal: Number(doc.estimatedTotal ?? doc.total ?? 0),
    total: Number(doc.total ?? doc.estimatedTotal ?? 0),
    advancePaid: Number(doc.advancePaid ?? doc.paidAmount ?? 0),
    paidAmount: Number(doc.paidAmount ?? doc.advancePaid ?? 0),
    balanceDue: Number(
      doc.balanceDue ??
        Math.max(
          0,
          Number(doc.total ?? doc.estimatedTotal ?? 0) - Number(doc.advancePaid ?? doc.paidAmount ?? 0)
        )
    ),
    status: doc.status || 'Confirmed',
    source: doc.source || 'shop-management',
    createdDate,
    createdAt: doc.createdAt || null
  };
}

export default async function handler(req, res) {
  setCorsHeaders(res);

  if (req.method === 'OPTIONS') {
    return res.status(204).end();
  }

  try {
    const db = await getDatabase();
    const collection = db.collection('bookings');

    if (req.method === 'GET') {
      const status = typeof req.query?.status === 'string' ? req.query.status.trim() : '';
      const filter = status && ALLOWED_STATUSES.has(status) ? { status } : {};

      const docs = await collection
        .find(filter)
        .sort({ createdAt: -1, _id: -1 })
        .toArray();

      return res.status(200).json({
        ok: true,
        totalCount: docs.length,
        bookings: docs.map(normalizeBookingDoc)
      });
    }

    if (req.method === 'POST') {
      const body = await readJsonBody(req);
      const customerName = String(body.customerName || body.customer || '').trim();
      const phone = String(body.phone || '').trim();

      if (!customerName || !phone) {
        return res.status(400).json({
          ok: false,
          error: 'customerName and phone are required.'
        });
      }

      const now = new Date();
      const bookingCode =
        typeof body.id === 'string' && body.id.trim()
          ? body.id.trim()
          : `BK-${Math.floor(1000 + Math.random() * 9000)}`;
      const eventDate = String(body.eventDate || body.bookingDate || '').trim();
      const venue = String(body.venue || body.city || '').trim();
      const guestCount = Number(body.guestCount ?? body.guests ?? 0) || 0;
      const estimatedTotal = Number(body.estimatedTotal ?? body.total ?? 0) || 0;
      const status = ALLOWED_STATUSES.has(body.status) ? body.status : 'Confirmed';

      const doc = {
        bookingCode,
        id: bookingCode,
        customerName,
        customer: customerName,
        phone,
        email: String(body.email || '').trim(),
        eventType: String(body.eventType || 'Wedding Event').trim(),
        eventDate,
        // Compatible with shop_management.bookings compound index { bookingDate: 1, bookingTime: 1 }
        bookingDate: eventDate || now.toISOString().split('T')[0],
        bookingTime: String(body.bookingTime || '10:00').trim(),
        venue,
        city: venue,
        guestCount,
        guests: guestCount,
        budget: String(body.budget || '').trim(),
        packageSelected: String(body.packageSelected || 'Custom Bespoke Selection').trim(),
        services: Array.isArray(body.services)
          ? body.services.map((s) => String(s).trim()).filter(Boolean)
          : [],
        notes: String(body.notes || '').trim(),
        estimatedTotal,
        total: estimatedTotal,
        paidAmount: Number(body.paidAmount ?? 25000) || 0,
        status,
        source: 'om-bichayat-website',
        createdDate: now.toISOString().split('T')[0],
        createdAt: now,
        updatedAt: now
      };

      const result = await collection.insertOne(doc);
      return res.status(201).json({
        ok: true,
        booking: normalizeBookingDoc({ ...doc, _id: result.insertedId })
      });
    }

    if (req.method === 'PATCH') {
      const body = await readJsonBody(req);
      const id = String(body.id || '').trim();
      const hasStatus = body.status !== undefined && body.status !== '';
      const hasAmount = body.total !== undefined || body.estimatedTotal !== undefined;

      if (!id || (!hasStatus && !hasAmount)) {
        return res.status(400).json({
          ok: false,
          error: 'Valid id and at least one of status or total/estimatedTotal are required.'
        });
      }

      const updates = { updatedAt: new Date() };
      const responsePayload = { ok: true, id };

      if (hasStatus) {
        const status = String(body.status || '').trim();
        if (!ALLOWED_STATUSES.has(status)) {
          return res.status(400).json({
            ok: false,
            error: 'Status must be one of: Pending, Confirmed, Completed, Cancelled.'
          });
        }
        updates.status = status;
        responsePayload.status = status;
      }

      const orFilters = [{ bookingCode: id }, { id }];
      if (ObjectId.isValid(id)) {
        orFilters.push({ _id: new ObjectId(id) });
      }

      if (hasAmount) {
        const rawAmount = body.total !== undefined ? body.total : body.estimatedTotal;
        const amount = Number(rawAmount);
        if (!Number.isFinite(amount) || amount < 0) {
          return res.status(400).json({
            ok: false,
            error: 'Custom amount must be a valid non-negative number.'
          });
        }
        const existingDoc = await collection.findOne({ $or: orFilters });
        if (!existingDoc) {
          return res.status(404).json({ ok: false, error: 'Booking not found.' });
        }
        const rounded = Math.round((amount + Number.EPSILON) * 100) / 100;
        const advancePaid = Number(existingDoc.advancePaid ?? 0) || 0;
        updates.total = rounded;
        updates.estimatedTotal = rounded;
        updates.balanceDue = Math.max(0, Math.round((rounded - advancePaid + Number.EPSILON) * 100) / 100);
        responsePayload.total = rounded;
        responsePayload.estimatedTotal = rounded;
        responsePayload.balanceDue = updates.balanceDue;
      }

      const result = await collection.updateOne(
        { $or: orFilters },
        { $set: updates }
      );

      if (result.matchedCount === 0) {
        return res.status(404).json({ ok: false, error: 'Booking not found.' });
      }

      return res.status(200).json(responsePayload);
    }

    if (req.method === 'DELETE') {
      let id = typeof req.query?.id === 'string' ? req.query.id.trim() : '';
      if (!id) {
        const body = await readJsonBody(req).catch(() => ({}));
        id = String(body?.id || '').trim();
      }

      if (!id) {
        return res.status(400).json({ ok: false, error: 'Booking id is required.' });
      }

      const orFilters = [{ bookingCode: id }, { id }];
      if (ObjectId.isValid(id)) {
        orFilters.push({ _id: new ObjectId(id) });
      }

      const result = await collection.deleteOne({ $or: orFilters });
      if (result.deletedCount === 0) {
        return res.status(404).json({ ok: false, error: 'Booking not found.' });
      }

      return res.status(200).json({ ok: true, id });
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
    console.error('[api/bookings] Error:', err.message);
    return res.status(500).json({
      ok: false,
      error:
        'Could not connect to MongoDB Atlas. Check MONGODB_URI credentials and Network Access List (allow 0.0.0.0/0 for Vercel).'
    });
  }
}
