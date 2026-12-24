import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { atlasApi } from '../services/atlasApi';

const WeddingContext = createContext();

export function WeddingProvider({ children }) {
  // Live MongoDB Atlas Catalog & Content State (zero static mock arrays)
  const [services, setServices] = useState([]);
  const [galleryItems, setGalleryItems] = useState([]);
  const [cateringPackages, setCateringPackages] = useState([]);
  const [cateringChefs, setCateringChefs] = useState([]);
  const [weddingPackages, setWeddingPackages] = useState([]);
  const [testimonials, setTestimonials] = useState([]);
  const [rentalItems, setRentalItems] = useState([]);
  const [rentalCategories, setRentalCategories] = useState(['All Items']);
  const [shopSettings, setShopSettings] = useState(null);

  // Live Operational State (Atlas-backed)
  const [bookings, setBookings] = useState([]);
  const [inquiries, setInquiries] = useState([]);
  const [atlasConnected, setAtlasConnected] = useState(false);
  const [isLoadingContent, setIsLoadingContent] = useState(true);
  const [contentError, setContentError] = useState(null);

  // User-session Cart & Wishlist (empty by default — no prefilled static items)
  const [rentalCart, setRentalCart] = useState(() => {
    try {
      const saved = localStorage.getItem('ombichayat_rental_cart');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  const [isCartDrawerOpen, setIsCartDrawerOpen] = useState(false);

  const [wishlist, setWishlist] = useState(() => {
    try {
      const saved = localStorage.getItem('ombichayat_wishlist');
      return saved ? JSON.parse(saved) : [];
    } catch {
      return [];
    }
  });

  // Modals
  const [activeLightboxImage, setActiveLightboxImage] = useState(null);
  const [activeMenuPackage, setActiveMenuPackage] = useState(null);
  const [activeServiceDetail, setActiveServiceDetail] = useState(null);
  const [isBookingModalOpen, setIsBookingModalOpen] = useState(false);
  const [prefilledBookingPackage, setPrefilledBookingPackage] = useState(null);

  // Toasts
  const [toasts, setToasts] = useState([]);

  const addToast = useCallback((message, type = 'success') => {
    const id = Date.now() + Math.random().toString(36).substring(2, 6);
    setToasts((prev) => [...prev, { id, message, type }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4000);
  }, []);

  const removeToast = (id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  // Load ALL site data, inventory, bookings, and inquiries live from MongoDB Atlas
  const refreshFromAtlas = useCallback(async () => {
    setIsLoadingContent(true);
    setContentError(null);
    try {
      const [contentRes, bookingsRes, inquiriesRes] = await Promise.all([
        atlasApi.getContent(),
        atlasApi.getBookings(),
        atlasApi.getInquiries()
      ]);

      setServices(Array.isArray(contentRes?.services) ? contentRes.services : []);
      setGalleryItems(Array.isArray(contentRes?.gallery) ? contentRes.gallery : []);
      setCateringPackages(Array.isArray(contentRes?.cateringPackages) ? contentRes.cateringPackages : []);
      setCateringChefs(Array.isArray(contentRes?.cateringChefs) ? contentRes.cateringChefs : []);
      setWeddingPackages(Array.isArray(contentRes?.weddingPackages) ? contentRes.weddingPackages : []);
      setTestimonials(Array.isArray(contentRes?.testimonials) ? contentRes.testimonials : []);
      setRentalItems(Array.isArray(contentRes?.rentalItems) ? contentRes.rentalItems : []);
      setRentalCategories(
        Array.isArray(contentRes?.rentalCategories) && contentRes.rentalCategories.length > 0
          ? contentRes.rentalCategories
          : ['All Items']
      );
      setShopSettings(contentRes?.settings || null);
      setBookings(Array.isArray(bookingsRes?.bookings) ? bookingsRes.bookings : []);
      setInquiries(Array.isArray(inquiriesRes?.inquiries) ? inquiriesRes.inquiries : []);
      setAtlasConnected(true);
    } catch (err) {
      setAtlasConnected(false);
      setContentError(err?.message || 'Unable to load live data from MongoDB Atlas.');
    } finally {
      setIsLoadingContent(false);
    }
  }, []);

  useEffect(() => {
    refreshFromAtlas();
  }, [refreshFromAtlas]);

  // Persist user's active cart & wishlist in browser storage
  useEffect(() => {
    try {
      localStorage.setItem('ombichayat_rental_cart', JSON.stringify(rentalCart));
    } catch {}
  }, [rentalCart]);

  useEffect(() => {
    try {
      localStorage.setItem('ombichayat_wishlist', JSON.stringify(wishlist));
    } catch {}
  }, [wishlist]);

  // Cart operations
  const addToRentalCart = (product, qty = 1) => {
    const effectiveQty = Math.max(qty, product.minOrder || 1);
    setRentalCart((prev) => {
      const existingIndex = prev.findIndex((item) => item.id === product.id);
      if (existingIndex > -1) {
        const updated = [...prev];
        updated[existingIndex] = {
          ...updated[existingIndex],
          quantity: updated[existingIndex].quantity + effectiveQty
        };
        return updated;
      }
      return [...prev, { ...product, quantity: effectiveQty }];
    });
    addToast(`Added "${(product.name || '').slice(0, 32)}..." to Rental Cart`, 'success');
  };

  const updateRentalCartQty = (productId, newQty) => {
    if (newQty <= 0) {
      removeFromRentalCart(productId);
      return;
    }
    setRentalCart((prev) =>
      prev.map((item) => (item.id === productId ? { ...item, quantity: newQty } : item))
    );
  };

  const removeFromRentalCart = (productId) => {
    setRentalCart((prev) => prev.filter((item) => item.id !== productId));
    addToast('Item removed from Rental Cart', 'info');
  };

  const clearRentalCart = () => {
    setRentalCart([]);
    addToast('Rental cart cleared', 'info');
  };

  const cartTotalItems = rentalCart.reduce((sum, item) => sum + item.quantity, 0);
  const cartSubtotal = rentalCart.reduce((sum, item) => sum + (Number(item.price) || 0) * item.quantity, 0);
  const cartDeposit = Math.round(cartSubtotal * 0.25);
  const cartGrandTotal = cartSubtotal + cartDeposit;

  // Wishlist operations
  const toggleWishlist = (item) => {
    const itemId = typeof item === 'string' ? item : item.id;
    const title = typeof item === 'object' ? item.name || item.title || 'Item' : 'Item';

    setWishlist((prev) => {
      const exists = prev.includes(itemId);
      if (exists) {
        addToast(`Removed "${title.slice(0, 24)}..." from Wishlist`, 'info');
        return prev.filter((id) => id !== itemId);
      }
      addToast(`Saved "${title.slice(0, 24)}..." to Wishlist`, 'success');
      return [...prev, itemId];
    });
  };

  const isWishlisted = (id) => wishlist.includes(id);

  // Booking operations (saves strictly to MongoDB Atlas)
  const submitBooking = async (bookingData) => {
    const newId = `BK-${Math.floor(1000 + Math.random() * 9000)}`;
    const payload = {
      id: newId,
      ...bookingData,
      status: 'Confirmed',
      createdDate: new Date().toISOString().split('T')[0],
      paidAmount: Number(bookingData.paidAmount ?? 0)
    };

    try {
      const res = await atlasApi.createBooking(payload);
      const savedBooking = res?.booking || payload;
      setAtlasConnected(true);
      setBookings((prev) => [savedBooking, ...prev]);

      try {
        confetti({
          particleCount: 120,
          spread: 80,
          origin: { y: 0.6 },
          colors: ['#701F35', '#C6A15B', '#DFBF7E', '#FFFDF9']
        });
      } catch {}

      addToast(`🎉 Booking request ${savedBooking.id} saved to Atlas!`, 'success');
      return savedBooking;
    } catch (err) {
      addToast(err?.message || 'Unable to save booking to Atlas. Please check connection.', 'error');
      throw err;
    }
  };

  const updateBookingStatus = async (id, status) => {
    try {
      await atlasApi.updateBookingStatus(id, status);
      setAtlasConnected(true);
      setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
      addToast(`Booking ${id} status updated to "${status}"`, 'success');
    } catch (err) {
      addToast(err?.message || 'Failed to update booking status in Atlas.', 'error');
    }
  };

  const updateBookingAmount = async (id, amount) => {
    const res = await atlasApi.updateBookingAmount(id, amount);
    const updatedTotal = Number(res?.total ?? amount);
    setAtlasConnected(true);
    setBookings((prev) =>
      prev.map((b) =>
        b.id === id
          ? {
              ...b,
              total: updatedTotal,
              estimatedTotal: updatedTotal,
              balanceDue: res?.balanceDue ?? b.balanceDue
            }
          : b
      )
    );
    addToast(`Booking ${id} amount updated to ₹${updatedTotal.toLocaleString('en-IN')}`, 'success');
    return res;
  };

  const deleteBooking = async (id) => {
    try {
      await atlasApi.deleteBooking(id);
      setAtlasConnected(true);
      setBookings((prev) => prev.filter((b) => b.id !== id && b._id !== id));
      addToast(`Booking ${id} deleted from Atlas`, 'success');
    } catch (err) {
      addToast(err?.message || 'Failed to delete booking from Atlas.', 'error');
    }
  };

  const submitInquiry = async (inquiryData) => {
    const res = await atlasApi.createInquiry(inquiryData);
    if (res?.inquiry) {
      setInquiries((prev) => [res.inquiry, ...prev]);
    }
    setAtlasConnected(true);
    return res?.inquiry;
  };

  const openBookingModalWithPackage = (pkg) => {
    setPrefilledBookingPackage(pkg);
    setIsBookingModalOpen(true);
  };

  return (
    <WeddingContext.Provider
      value={{
        // Live Atlas data
        services,
        galleryItems,
        cateringPackages,
        cateringChefs,
        weddingPackages,
        testimonials,
        rentalItems,
        rentalCategories,
        atlasItems: rentalItems,
        shopSettings,
        bookings,
        inquiries,
        atlasConnected,
        isLoadingContent,
        contentError,
        refreshFromAtlas,

        // Cart
        rentalCart,
        addToRentalCart,
        updateRentalCartQty,
        removeFromRentalCart,
        clearRentalCart,
        isCartDrawerOpen,
        setIsCartDrawerOpen,
        cartTotalItems,
        cartSubtotal,
        cartDeposit,
        cartGrandTotal,

        // Wishlist
        wishlist,
        toggleWishlist,
        isWishlisted,

        // Actions
        submitBooking,
        updateBookingStatus,
        updateBookingAmount,
        deleteBooking,
        submitInquiry,

        // Modals
        activeLightboxImage,
        setActiveLightboxImage,
        activeMenuPackage,
        setActiveMenuPackage,
        activeServiceDetail,
        setActiveServiceDetail,
        isBookingModalOpen,
        setIsBookingModalOpen,
        prefilledBookingPackage,
        openBookingModalWithPackage,

        // Toasts
        toasts,
        addToast,
        removeToast
      }}
    >
      {children}
    </WeddingContext.Provider>
  );
}

export function useWedding() {
  const context = useContext(WeddingContext);
  if (!context) {
    throw new Error('useWedding must be used within a WeddingProvider');
  }
  return context;
}
