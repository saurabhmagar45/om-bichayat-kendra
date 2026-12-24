import React, { useState, useMemo } from 'react';
import {
  CalendarCheck,
  Users,
  ShoppingBag,
  TrendingUp,
  Search,
  RefreshCw,
  Mail,
  Phone,
  Pencil,
  Check,
  X,
  Trash2,
  Eye,
  EyeOff
} from 'lucide-react';
import { useWedding } from '../context/WeddingContext';

export function AdminDashboardPage() {
  const {
    addToast,
    bookings,
    inquiries,
    services,
    rentalItems,
    cateringPackages,
    galleryItems,
    updateBookingStatus,
    updateBookingAmount,
    deleteBooking,
    atlasConnected,
    isLoadingContent,
    refreshFromAtlas
  } = useWedding();
  const [adminTab, setAdminTab] = useState('bookings');
  const [searchBooking, setSearchBooking] = useState('');
  const [statusFilter, setStatusFilter] = useState('All');
  const [expandedBookingId, setExpandedBookingId] = useState(null);
  const [editingAmountId, setEditingAmountId] = useState(null);
  const [customAmountInput, setCustomAmountInput] = useState('');
  const [savingAmountId, setSavingAmountId] = useState(null);

  // Normalize strictly live Atlas bookings (no static/mock rows)
  const bookingsList = useMemo(
    () =>
      bookings.map((b) => ({
        ...b,
        customer: b.customer || b.customerName || 'Guest',
        city: b.city || b.venue || '-',
        guests: Number(b.guests ?? b.guestCount ?? 0),
        total: Number(b.total ?? b.estimatedTotal ?? 0)
      })),
    [bookings]
  );

  // Derive unique customers strictly from live Atlas bookings
  const customersList = useMemo(() => {
    const map = new Map();
    bookingsList.forEach((b) => {
      const key = (b.phone || b.customer || b.id).toLowerCase();
      if (!map.has(key)) {
        map.set(key, {
          name: b.customer,
          phone: b.phone || '-',
          city: b.city || '-',
          event: b.eventType || '-',
          spent: b.total,
          date: b.eventDate || '-'
        });
      } else {
        map.get(key).spent += b.total;
      }
    });
    return Array.from(map.values());
  }, [bookingsList]);

  const totalStockUnits = useMemo(
    () => rentalItems.reduce((sum, i) => sum + (Number(i.stock ?? i.availableQty) || 0), 0),
    [rentalItems]
  );

  const totalPipeline = useMemo(
    () => bookingsList.reduce((sum, b) => sum + b.total, 0),
    [bookingsList]
  );

  // Status changer for bookings (persists to MongoDB Atlas)
  const handleUpdateStatus = (id, newStatus) => {
    updateBookingStatus(id, newStatus);
  };

  const handleDeleteBooking = async (booking) => {
    const ok = window.confirm(
      `Delete booking ${booking.id} for "${booking.customer}"? This cannot be undone.`
    );
    if (!ok) return;
    await deleteBooking(booking.id);
    if (editingAmountId === booking.id) cancelEditAmount();
  };
  const startEditAmount = (booking) => {
    setEditingAmountId(booking.id);
    setCustomAmountInput(String(booking.total ?? 0));
  };

  const cancelEditAmount = () => {
    setEditingAmountId(null);
    setCustomAmountInput('');
  };

  const handleSaveAmount = async (id) => {
    const parsed = Number(customAmountInput);
    if (customAmountInput.trim() === '' || !Number.isFinite(parsed) || parsed < 0) {
      addToast('Enter a valid non-negative amount (₹).', 'error');
      return;
    }
    setSavingAmountId(id);
    try {
      await updateBookingAmount(id, parsed);
      cancelEditAmount();
    } catch (err) {
      addToast(err?.message || 'Failed to update amount in Atlas.', 'error');
    } finally {
      setSavingAmountId(null);
    }
  };

  const filteredBookings = bookingsList.filter((b) => {
    const matchesStatus = statusFilter === 'All' || b.status === statusFilter;
    const q = searchBooking.toLowerCase();
    const matchesSearch =
      !q ||
      (b.customer || '').toLowerCase().includes(q) ||
      (b.phone || '').toLowerCase().includes(q) ||
      (b.email || '').toLowerCase().includes(q) ||
      (b.id || '').toLowerCase().includes(q) ||
      (b.eventType || '').toLowerCase().includes(q) ||
      (b.city || '').toLowerCase().includes(q) ||
      (b.status || '').toLowerCase().includes(q);
    return matchesStatus && matchesSearch;
  });

  const statusCounts = useMemo(() => {
    const counts = { All: bookingsList.length, Pending: 0, Confirmed: 0, Completed: 0, Cancelled: 0 };
    bookingsList.forEach((b) => {
      if (counts[b.status] !== undefined) counts[b.status] += 1;
    });
    return counts;
  }, [bookingsList]);

  const tabs = [
    { id: 'bookings', label: 'Manage Bookings', count: bookingsList.length },
    { id: 'inquiries', label: 'Inquiries', count: inquiries.length },
    { id: 'services', label: 'Manage Services', count: services.length },
    { id: 'utensils', label: 'Live Inventory', count: rentalItems.length },
    { id: 'catering', label: 'Manage Catering', count: cateringPackages.length },
    { id: 'gallery', label: 'Manage Gallery', count: galleryItems.length },
    { id: 'customers', label: 'Customers', count: customersList.length }
  ];

  return (
    <div className="py-10 px-4 sm:px-6 lg:px-8 max-w-7xl mx-auto font-sans">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4 mb-8">
        <div>
          <div className="flex items-center gap-2">
            <span
              className={`w-2.5 h-2.5 rounded-full ${
                atlasConnected ? 'bg-emerald-500 animate-pulse' : 'bg-amber-500'
              }`}
            />
            <span className="text-[10px] font-bold uppercase tracking-widest text-[#C6A15B]">
              ओम बिछायत केंद्र • LIVE ATLAS OPERATIONS
            </span>
          </div>
          <h2 className="font-royal text-2xl sm:text-3xl font-bold text-[#701F35] mt-1">
            बिछायत व लग्नकार्य व्यवस्थापन (Admin Portal)
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span
            className={`px-3 py-1.5 rounded-xl border font-semibold ${
              atlasConnected
                ? 'bg-emerald-50 border-emerald-300 text-emerald-800'
                : 'bg-amber-50 border-amber-300 text-amber-800'
            }`}
          >
            {atlasConnected ? '● Atlas Connected' : '○ Atlas Disconnected'}
          </span>
          <button
            onClick={async () => {
              await refreshFromAtlas();
              addToast('Refreshed live data from MongoDB Atlas', 'info');
            }}
            disabled={isLoadingContent}
            className="px-4 py-1.5 rounded-xl bg-[#701F35] text-[#FAF7F2] font-semibold hover:bg-[#8C2743] transition-colors cursor-pointer inline-flex items-center gap-1.5 disabled:opacity-60"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isLoadingContent ? 'animate-spin' : ''}`} />
            <span>Refresh Atlas</span>
          </button>
        </div>
      </div>

      {/* 4 Live Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-8">
        <div className="luxury-card rounded-2xl p-5 bg-white space-y-2">
          <div className="flex items-center justify-between text-[#574F4A]">
            <span className="text-xs font-semibold">Live Bookings</span>
            <CalendarCheck className="w-4 h-4 text-[#C6A15B]" />
          </div>
          <div className="text-2xl font-black text-[#701F35]">{bookingsList.length}</div>
          <div className="text-[11px] text-[#574F4A]">
            From `shop_management.bookings`
          </div>
        </div>

        <div className="luxury-card rounded-2xl p-5 bg-white space-y-2">
          <div className="flex items-center justify-between text-[#574F4A]">
            <span className="text-xs font-semibold">Active Inquiries</span>
            <Mail className="w-4 h-4 text-[#C6A15B]" />
          </div>
          <div className="text-2xl font-black text-[#701F35]">{inquiries.length}</div>
          <div className="text-[11px] text-[#574F4A]">
            {customersList.length} unique booking customers
          </div>
        </div>

        <div className="luxury-card rounded-2xl p-5 bg-white space-y-2">
          <div className="flex items-center justify-between text-[#574F4A]">
            <span className="text-xs font-semibold">Rental Inventory Units</span>
            <ShoppingBag className="w-4 h-4 text-[#C6A15B]" />
          </div>
          <div className="text-2xl font-black text-[#701F35]">
            {totalStockUnits.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-emerald-700 font-semibold">
            {rentalItems.length} live SKUs from Atlas
          </div>
        </div>

        <div className="luxury-card rounded-2xl p-5 bg-white space-y-2">
          <div className="flex items-center justify-between text-[#574F4A]">
            <span className="text-xs font-semibold">Booking Pipeline Value</span>
            <TrendingUp className="w-4 h-4 text-[#C6A15B]" />
          </div>
          <div className="text-2xl font-black text-[#701F35]">
            ₹{totalPipeline.toLocaleString('en-IN')}
          </div>
          <div className="text-[11px] text-[#574F4A]">
            Sum of recorded live bookings
          </div>
        </div>
      </div>

      {/* Admin Sub-Tabs Navigation */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 mb-6 border-b border-[#C6A15B]/25 scrollbar-none">
        {tabs.map((tab) => {
          const isActive = adminTab === tab.id;
          return (
            <button
              key={tab.id}
              onClick={() => setAdminTab(tab.id)}
              className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                isActive
                  ? 'bg-[#701F35] text-[#FAF7F2] shadow-sm'
                  : 'bg-white text-[#282321] border border-[#C6A15B]/25 hover:border-[#701F35]'
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`text-[10px] px-1.5 py-0.2 rounded-full font-bold ${
                  isActive ? 'bg-[#C6A15B] text-[#701F35]' : 'bg-[#701F35]/15 text-[#701F35]'
                }`}
              >
                {tab.count}
              </span>
            </button>
          );
        })}
      </div>

      {/* Tab 1: MANAGE BOOKINGS */}
      {adminTab === 'bookings' && (
        <div className="bg-white p-6 rounded-3xl border border-[#C6A15B]/30 space-y-4 shadow-sm">
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <h3 className="font-royal text-lg font-bold text-[#701F35]">
              All Live Atlas Bookings ({filteredBookings.length} of {bookingsList.length})
            </h3>
            <div className="relative w-full sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#574F4A] absolute left-3 top-2.5" />
              <input
                type="text"
                value={searchBooking}
                onChange={(e) => setSearchBooking(e.target.value)}
                placeholder="Search ID, name, phone, event, city..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-[#C6A15B]/30 bg-[#FAF7F2] text-xs text-[#282321] focus:outline-none focus:border-[#701F35]"
              />
            </div>
          </div>

          {/* Status Filter Pills */}
          <div className="flex items-center gap-2 flex-wrap">
            {['All', 'Confirmed', 'Pending', 'Completed', 'Cancelled'].map((st) => (
              <button
                key={st}
                type="button"
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 rounded-full text-[11px] font-semibold cursor-pointer transition-colors ${
                  statusFilter === st
                    ? 'bg-[#701F35] text-[#FAF7F2]'
                    : 'bg-[#FAF7F2] text-[#282321] border border-[#C6A15B]/30 hover:border-[#701F35]'
                }`}
              >
                {st} ({statusCounts[st] ?? 0})
              </button>
            ))}
          </div>

          {filteredBookings.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#574F4A] bg-[#FAF7F2] rounded-2xl border border-[#C6A15B]/20">
              No bookings in Atlas yet. New submissions from the Booking Page or Rental Cart will appear here live.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#C6A15B]/30 bg-[#FAF7F2]">
                    <th className="py-3 px-4 font-bold text-[#701F35]">Booking ID</th>
                    <th className="py-3 px-4 font-bold text-[#701F35]">Customer</th>
                    <th className="py-3 px-4 font-bold text-[#701F35]">Event Type</th>
                    <th className="py-3 px-4 font-bold text-[#701F35]">City / Venue</th>
                    <th className="py-3 px-4 font-bold text-[#701F35]">Event Date</th>
                    <th className="py-3 px-4 font-bold text-[#701F35]">Guests</th>
                    <th className="py-3 px-4 font-bold text-[#701F35]">Total</th>
                    <th className="py-3 px-4 font-bold text-[#701F35]">Status</th>
                    <th className="py-3 px-4 font-bold text-[#701F35] text-right">Quick Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C6A15B]/20">
                  {filteredBookings.map((b) => {
                    const isExpanded = expandedBookingId === b.id;
                    return (
                      <React.Fragment key={b.id}>
                        <tr className="hover:bg-[#FAF7F2]/50">
                          <td className="py-3 px-4 font-mono font-bold text-[#701F35] whitespace-nowrap">{b.id}</td>
                          <td className="py-3 px-4">
                            <strong className="block text-[#282321]">{b.customer}</strong>
                            <a href={`tel:${b.phone}`} className="text-[10px] text-[#574F4A] hover:text-[#701F35]">{b.phone}</a>
                            {b.email && <span className="block text-[10px] text-[#574F4A]">{b.email}</span>}
                          </td>
                          <td className="py-3 px-4 font-medium text-[#282321]">
                            <div>{b.eventType}</div>
                            {b.packageSelected && (
                              <span className="block text-[10px] text-[#574F4A]">{b.packageSelected}</span>
                            )}
                          </td>
                          <td className="py-3 px-4 text-[#574F4A]">{b.city}</td>
                          <td className="py-3 px-4 text-[#574F4A] whitespace-nowrap">
                            <div>{b.eventDate || '-'}</div>
                            {b.bookingTime && <span className="block text-[10px]">{b.bookingTime}</span>}
                          </td>
                          <td className="py-3 px-4 text-[#574F4A]">{b.guests}</td>
                          <td className="py-3 px-4 font-bold text-[#282321]">
                            {editingAmountId === b.id ? (
                              <div className="flex items-center gap-1.5">
                                <span className="text-[#701F35] text-xs">₹</span>
                                <input
                                  type="number"
                                  min="0"
                                  step="any"
                                  autoFocus
                                  value={customAmountInput}
                                  onChange={(e) => setCustomAmountInput(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') handleSaveAmount(b.id);
                                    if (e.key === 'Escape') cancelEditAmount();
                                  }}
                                  disabled={savingAmountId === b.id}
                                  placeholder="Amount"
                                  className="w-28 px-2 py-1 rounded-lg border border-[#701F35] bg-[#FAF7F2] text-xs font-bold text-[#282321] focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleSaveAmount(b.id)}
                                  disabled={savingAmountId === b.id}
                                  title="Save custom amount"
                                  className="p-1 rounded bg-emerald-700 text-white hover:bg-emerald-800 cursor-pointer disabled:opacity-50"
                                >
                                  <Check className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  type="button"
                                  onClick={cancelEditAmount}
                                  disabled={savingAmountId === b.id}
                                  title="Cancel"
                                  className="p-1 rounded bg-stone-200 text-[#282321] hover:bg-stone-300 cursor-pointer"
                                >
                                  <X className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            ) : (
                              <div className="flex items-center gap-2 whitespace-nowrap">
                                <span>₹{b.total.toLocaleString('en-IN')}</span>
                                <button
                                  type="button"
                                  onClick={() => startEditAmount(b)}
                                  title="Set custom amount"
                                  className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded border border-[#C6A15B]/40 text-[10px] font-semibold text-[#701F35] hover:bg-[#FAF7F2] cursor-pointer"
                                >
                                  <Pencil className="w-2.5 h-2.5" />
                                  <span>Edit</span>
                                </button>
                              </div>
                            )}
                          </td>
                          <td className="py-3 px-4">
                            <span
                              className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                                b.status === 'Confirmed'
                                  ? 'bg-emerald-100 text-emerald-800'
                                  : b.status === 'Completed'
                                  ? 'bg-blue-100 text-blue-800'
                                  : b.status === 'Cancelled'
                                  ? 'bg-rose-100 text-rose-800'
                                  : 'bg-amber-100 text-amber-800'
                              }`}
                            >
                              {b.status}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right">
                            <div className="flex items-center justify-end gap-1.5">
                              <button
                                type="button"
                                onClick={() => setExpandedBookingId(isExpanded ? null : b.id)}
                                title={isExpanded ? 'Hide full details' : 'View full details'}
                                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-[#C6A15B]/40 text-[#701F35] bg-[#FAF7F2] text-[10px] font-semibold hover:bg-[#C6A15B]/15 cursor-pointer"
                              >
                                {isExpanded ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                                <span>{isExpanded ? 'Hide' : 'Details'}</span>
                              </button>
                              {b.status !== 'Confirmed' && (
                                <button
                                  onClick={() => handleUpdateStatus(b.id, 'Confirmed')}
                                  className="px-2 py-1 rounded bg-emerald-700 text-white text-[10px] font-semibold hover:bg-emerald-800 cursor-pointer"
                                >
                                  Approve
                                </button>
                              )}
                              {b.status !== 'Completed' && (
                                <button
                                  onClick={() => handleUpdateStatus(b.id, 'Completed')}
                                  className="px-2 py-1 rounded bg-[#701F35] text-white text-[10px] font-semibold hover:bg-[#8C2743] cursor-pointer"
                                >
                                  Complete
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => handleDeleteBooking(b)}
                                title="Delete booking"
                                className="inline-flex items-center gap-1 px-2 py-1 rounded border border-rose-300 text-rose-700 bg-rose-50 text-[10px] font-semibold hover:bg-rose-100 cursor-pointer"
                              >
                                <Trash2 className="w-3 h-3" />
                                <span>Delete</span>
                              </button>
                            </div>
                          </td>
                        </tr>
                        {isExpanded && (
                          <tr className="bg-[#FAF7F2]/80">
                            <td colSpan={9} className="px-5 py-4 text-xs">
                              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                                <div>
                                  <span className="block text-[10px] uppercase font-bold text-[#C6A15B]">Customer Contact</span>
                                  <strong className="text-[#282321]">{b.customer}</strong>
                                  <div className="text-[#574F4A]">Phone: {b.phone || '-'}</div>
                                  <div className="text-[#574F4A]">Email: {b.email || '-'}</div>
                                </div>
                                <div>
                                  <span className="block text-[10px] uppercase font-bold text-[#C6A15B]">Event &amp; Venue</span>
                                  <div className="text-[#282321] font-semibold">{b.eventType}</div>
                                  <div className="text-[#574F4A]">Date: {b.eventDate || '-'} {b.bookingTime ? `• ${b.bookingTime}` : ''}</div>
                                  <div className="text-[#574F4A]">Venue: {b.venue || b.city || '-'}</div>
                                  <div className="text-[#574F4A]">Guests: {b.guests}</div>
                                </div>
                                <div>
                                  <span className="block text-[10px] uppercase font-bold text-[#C6A15B]">Payment Summary</span>
                                  <div className="text-[#282321]">Total: <strong>₹{b.total.toLocaleString('en-IN')}</strong></div>
                                  <div className="text-[#574F4A]">Advance / Paid: ₹{Number(b.advancePaid ?? b.paidAmount ?? 0).toLocaleString('en-IN')}</div>
                                  <div className="text-[#701F35] font-semibold">Balance Due: ₹{Number(b.balanceDue ?? Math.max(0, b.total - Number(b.advancePaid ?? b.paidAmount ?? 0))).toLocaleString('en-IN')}</div>
                                  {b.budget && <div className="text-[#574F4A]">Budget: {b.budget}</div>}
                                </div>
                                <div>
                                  <span className="block text-[10px] uppercase font-bold text-[#C6A15B]">Meta &amp; Notes</span>
                                  <div className="text-[#574F4A]">Package: {b.packageSelected || '-'}</div>
                                  <div className="text-[#574F4A]">Source: {b.source || '-'}</div>
                                  <div className="text-[#574F4A]">Created: {b.createdDate || '-'}</div>
                                  {b.notes && <div className="text-[#282321] mt-1">Notes: {b.notes}</div>}
                                </div>
                              </div>
                              {Array.isArray(b.services) && b.services.length > 0 && (
                                <div className="mt-3 pt-2 border-t border-[#C6A15B]/20 flex flex-wrap items-center gap-1.5">
                                  <span className="text-[10px] uppercase font-bold text-[#C6A15B] mr-1">Services:</span>
                                  {b.services.map((srv, i) => (
                                    <span key={i} className="px-2 py-0.5 rounded-full bg-white border border-[#C6A15B]/30 text-[10px] font-medium text-[#282321]">
                                      {srv}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 2: INQUIRIES */}
      {adminTab === 'inquiries' && (
        <div className="bg-white p-6 rounded-3xl border border-[#C6A15B]/30 space-y-4 shadow-sm">
          <h3 className="font-royal text-lg font-bold text-[#701F35]">
            Live Contact Inquiries ({inquiries.length})
          </h3>
          {inquiries.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#574F4A] bg-[#FAF7F2] rounded-2xl border border-[#C6A15B]/20">
              No inquiries received yet. Submissions from the Contact Page are stored directly in `shop_management.inquiries`.
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {inquiries.map((inq) => (
                <div
                  key={inq.id}
                  className="p-4 rounded-xl border border-[#C6A15B]/25 bg-[#FAF7F2] space-y-2"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h4 className="text-sm font-bold text-[#701F35]">{inq.name}</h4>
                      <span className="text-[11px] text-[#574F4A]">{inq.city || 'Maharashtra'} • {inq.eventType || 'General'}</span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800">
                      {inq.status || 'New'}
                    </span>
                  </div>
                  {inq.message && (
                    <p className="text-xs text-[#282321] leading-relaxed">{inq.message}</p>
                  )}
                  <div className="pt-2 border-t border-[#C6A15B]/20 flex flex-wrap gap-4 text-[11px] text-[#574F4A]">
                    <a href={`tel:${inq.phone}`} className="inline-flex items-center gap-1 hover:text-[#701F35]">
                      <Phone className="w-3 h-3 text-[#C6A15B]" /> {inq.phone}
                    </a>
                    <a href={`mailto:${inq.email}`} className="inline-flex items-center gap-1 hover:text-[#701F35]">
                      <Mail className="w-3 h-3 text-[#C6A15B]" /> {inq.email}
                    </a>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 3: MANAGE SERVICES */}
      {adminTab === 'services' && (
        <div className="bg-white p-6 rounded-3xl border border-[#C6A15B]/30 space-y-4 shadow-sm">
          <h3 className="font-royal text-lg font-bold text-[#701F35]">
            Active Services Catalog ({services.length})
          </h3>
          {services.length === 0 ? (
            <p className="text-xs text-[#574F4A]">No services found in Atlas.</p>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {services.map((s) => (
                <div
                  key={s.id}
                  className="p-4 rounded-xl border border-[#C6A15B]/25 flex items-center justify-between gap-3 bg-[#FAF7F2]"
                >
                  <div className="flex items-center gap-3">
                    <img
                      src={s.image}
                      alt={s.title}
                      className="w-14 h-14 rounded-lg object-cover border border-[#C6A15B]/30"
                    />
                    <div>
                      <span className="text-[10px] font-bold uppercase text-[#C6A15B]">{s.category}</span>
                      <h4 className="text-xs font-bold text-[#282321]">{s.title}</h4>
                    </div>
                  </div>
                  <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-bold">
                    Live
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 4: LIVE INVENTORY */}
      {adminTab === 'utensils' && (
        <div className="bg-white p-6 rounded-3xl border border-[#C6A15B]/30 space-y-4 shadow-sm">
          <h3 className="font-royal text-lg font-bold text-[#701F35]">
            Live Atlas Inventory (`shop_management.items` — {rentalItems.length})
          </h3>
          {rentalItems.length === 0 ? (
            <p className="text-xs text-[#574F4A]">No inventory items found in Atlas.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#C6A15B]/30 bg-[#FAF7F2]">
                    <th className="py-3 px-4 font-bold text-[#701F35]">Item Name</th>
                    <th className="py-3 px-4 font-bold text-[#701F35]">Category</th>
                    <th className="py-3 px-4 font-bold text-[#701F35]">Price / Day</th>
                    <th className="py-3 px-4 font-bold text-[#701F35]">Available Stock</th>
                    <th className="py-3 px-4 font-bold text-[#701F35]">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C6A15B]/20">
                  {rentalItems.map((r) => (
                    <tr key={r.id}>
                      <td className="py-3 px-4 font-semibold text-[#282321]">{r.name}</td>
                      <td className="py-3 px-4 text-[#574F4A]">{r.category}</td>
                      <td className="py-3 px-4 font-bold text-[#701F35]">
                        {r.price > 0 ? `₹${r.price}` : 'Quote on Call'}
                      </td>
                      <td className="py-3 px-4 font-medium text-[#282321]">
                        {r.stock ?? r.availableQty ?? 0} Units
                      </td>
                      <td className="py-3 px-4">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            (r.stock ?? r.availableQty ?? 0) > 0
                              ? 'bg-emerald-100 text-emerald-800'
                              : 'bg-rose-100 text-rose-800'
                          }`}
                        >
                          {(r.stock ?? r.availableQty ?? 0) > 0 ? 'In Stock' : 'Out of Stock'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* Tab 5: MANAGE CATERING */}
      {adminTab === 'catering' && (
        <div className="bg-white p-6 rounded-3xl border border-[#C6A15B]/30 space-y-4 shadow-sm">
          <h3 className="font-royal text-lg font-bold text-[#701F35]">
            Catering Packages from Atlas ({cateringPackages.length})
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {cateringPackages.map((c) => (
              <div
                key={c.id}
                className="p-4 rounded-xl border border-[#C6A15B]/25 bg-[#FAF7F2] flex items-center justify-between"
              >
                <div>
                  <span className="text-[10px] uppercase font-bold text-[#C6A15B]">{c.cuisine}</span>
                  <h4 className="text-sm font-bold text-[#282321]">{c.title}</h4>
                  <span className="text-xs font-bold text-[#701F35]">₹{c.pricePerPerson} / plate</span>
                  <span className="text-[10px] text-[#574F4A] block">Min Guests: {c.minGuests}</span>
                </div>
                <span className="px-2 py-0.5 rounded-full text-[10px] bg-emerald-100 text-emerald-800 font-bold">
                  Live
                </span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 6: MANAGE GALLERY */}
      {adminTab === 'gallery' && (
        <div className="bg-white p-6 rounded-3xl border border-[#C6A15B]/30 space-y-4 shadow-sm">
          <h3 className="font-royal text-lg font-bold text-[#701F35]">
            Decor Showcase Portfolio from Atlas ({galleryItems.length})
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {galleryItems.map((g) => (
              <div key={g.id} className="rounded-xl overflow-hidden border border-[#C6A15B]/30 space-y-1.5 p-2 bg-[#FAF7F2]">
                <div className="h-28 rounded-lg overflow-hidden bg-stone-900">
                  <img src={g.image} alt={g.title} className="w-full h-full object-cover" />
                </div>
                <span className="text-[9px] uppercase font-bold text-[#C6A15B] block">{g.category}</span>
                <h5 className="text-xs font-bold text-[#282321] truncate">{g.title}</h5>
                <span className="text-[10px] text-[#574F4A] block truncate">{g.location}</span>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 7: CUSTOMERS */}
      {adminTab === 'customers' && (
        <div className="bg-white p-6 rounded-3xl border border-[#C6A15B]/30 space-y-4 shadow-sm">
          <h3 className="font-royal text-lg font-bold text-[#701F35]">
            Live Booking Customers ({customersList.length})
          </h3>
          {customersList.length === 0 ? (
            <div className="p-10 text-center text-xs text-[#574F4A] bg-[#FAF7F2] rounded-2xl border border-[#C6A15B]/20">
              No customers yet. Customer rows are automatically derived from live Atlas bookings.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="border-b border-[#C6A15B]/30 bg-[#FAF7F2]">
                    <th className="py-3 px-4 font-bold text-[#701F35]">Customer Name</th>
                    <th className="py-3 px-4 font-bold text-[#701F35]">Phone</th>
                    <th className="py-3 px-4 font-bold text-[#701F35]">City / Venue</th>
                    <th className="py-3 px-4 font-bold text-[#701F35]">Event Type</th>
                    <th className="py-3 px-4 font-bold text-[#701F35]">Event Date</th>
                    <th className="py-3 px-4 font-bold text-[#701F35]">Total Value</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#C6A15B]/20">
                  {customersList.map((c, idx) => (
                    <tr key={idx}>
                      <td className="py-3 px-4 font-bold text-[#282321]">{c.name}</td>
                      <td className="py-3 px-4 text-[#574F4A]">{c.phone}</td>
                      <td className="py-3 px-4 text-[#574F4A]">{c.city}</td>
                      <td className="py-3 px-4 text-[#574F4A]">{c.event}</td>
                      <td className="py-3 px-4 text-[#574F4A]">{c.date}</td>
                      <td className="py-3 px-4 font-bold text-[#701F35]">
                        ₹{Number(c.spent || 0).toLocaleString('en-IN')}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
