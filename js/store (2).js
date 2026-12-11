/* ==========================================================================
   WAFRA (وَفْرة) — Reactive Store with Firebase Auth & Firestore Sync
   ========================================================================== */

window.Wafra = window.Wafra || {};

window.Wafra.Store = (function () {
  const STORAGE_KEY = 'wafra_store_v2';

  const defaultState = {
    theme: 'light',
    lang: 'ar',
    fontScale: 1,
    cart: [
      { productId: 'p1', qty: 1, variantIdx: 0, colorIdx: 0 },
      { productId: 'p11', qty: 1, variantIdx: 0, colorIdx: 0 }
    ],
    coupon: null,
    wishlist: ['p8', 'p4'],
    shippingMethod: 'standard',
    user: null, // { uid, name, email, isFirebase }
    addresses: [
      { id: 'addr-1', label: 'المنزل', fullName: 'أحمد العلي', phone: '0501234567', city: 'الرياض', district: 'حي الياسمين، شارع أنس بن مالك', isDefault: true }
    ],
    orders: [
      {
        id: 'WF-2026-4812',
        date: '2026-11-24',
        total: 438.15,
        payment: 'card',
        shipping: 'express',
        stage: 3,
        addressSummary: 'الرياض — حي الياسمين',
        items: [{ productId: 'p8', qty: 1, price: 379 }]
      }
    ]
  };

  let state = loadState();
  const listeners = new Set();

  function FB() {
    return window.Wafra.Firebase || null;
  }

  function loadState() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      return { ...structuredClone(defaultState), ...JSON.parse(raw) };
    } catch {
      return structuredClone(defaultState);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
    } catch {
      // Ignore storage restrictions
    }
    listeners.forEach((fn) => fn(state));
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function getState() {
    return state;
  }

  /* ---------- Preferences ---------- */
  function setTheme(theme) {
    state.theme = theme === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', state.theme);
    saveState();
  }

  function setLang(lang) {
    state.lang = lang === 'en' ? 'en' : 'ar';
    window.Wafra.I18n.setLang(state.lang);
    saveState();
  }

  function setFontScale(scale) {
    const clamped = Math.min(1.2, Math.max(0.85, Math.round(scale * 100) / 100));
    state.fontScale = clamped;
    document.documentElement.style.setProperty('--font-scale', String(clamped));
    saveState();
  }

  /* ---------- Cart & Totals ---------- */
  function addToCart(productId, qty = 1, variantIdx = 0, colorIdx = 0) {
    const existing = state.cart.find(
      (i) => i.productId === productId && i.variantIdx === variantIdx && i.colorIdx === colorIdx
    );
    if (existing) {
      existing.qty += qty;
    } else {
      state.cart.push({ productId, qty, variantIdx, colorIdx });
    }
    const p = window.Wafra.Data.getProductById(productId);
    if (FB() && p) {
      FB().trackEvent('add_to_cart', { item_id: productId, value: p.price * qty, currency: 'SAR' });
    }
    saveState();
  }

  function updateCartQty(index, delta) {
    const item = state.cart[index];
    if (!item) return;
    item.qty += delta;
    if (item.qty <= 0) state.cart.splice(index, 1);
    saveState();
  }

  function removeCartItem(index) {
    state.cart.splice(index, 1);
    saveState();
  }

  function clearCart() {
    state.cart = [];
    state.coupon = null;
    saveState();
  }

  function applyCoupon(code) {
    const normalized = String(code || '').trim().toUpperCase();
    const match = window.Wafra.Data.promoCodes[normalized];
    if (!match) return false;
    state.coupon = { code: normalized, ...match };
    saveState();
    return true;
  }

  function setShippingMethod(method) {
    state.shippingMethod = method === 'express' ? 'express' : 'standard';
    saveState();
  }

  function computeTotals() {
    const Data = window.Wafra.Data;
    const subtotal = state.cart.reduce((sum, item) => {
      const p = Data.getProductById(item.productId);
      return sum + (p ? p.price * item.qty : 0);
    }, 0);

    let discount = 0;
    if (state.coupon && subtotal > 0) {
      discount = state.coupon.type === 'percent'
        ? (subtotal * state.coupon.value) / 100
        : Math.min(subtotal, state.coupon.value);
    }

    const afterDiscount = Math.max(0, subtotal - discount);
    const vat = afterDiscount * 0.15;
    let shipping = 0;
    if (subtotal > 0) {
      shipping = state.shippingMethod === 'express' ? 29 : (afterDiscount >= 250 ? 0 : 18);
    }
    const total = afterDiscount + vat + shipping;
    const count = state.cart.reduce((sum, item) => sum + item.qty, 0);

    return { subtotal, discount, vat, shipping, total, count };
  }

  /* ---------- Wishlist (Synced to Firestore when signed in) ---------- */
  function toggleWishlist(productId) {
    const idx = state.wishlist.indexOf(productId);
    let saved = false;
    if (idx >= 0) {
      state.wishlist.splice(idx, 1);
    } else {
      state.wishlist.push(productId);
      saved = true;
    }
    saveState();
    if (FB() && state.user && state.user.isFirebase && state.user.uid) {
      FB().saveUserProfile(state.user.uid, { wishlist: state.wishlist }).catch(() => {});
    }
    return saved;
  }

  /* ---------- Firebase Auth & Firestore Synchronization ---------- */
  async function onFirebaseAuthChange(fbUser) {
    if (!fbUser) {
      if (state.user && state.user.isFirebase) {
        state.user = null;
        saveState();
      }
      return;
    }

    state.user = {
      uid: fbUser.uid,
      name: fbUser.displayName || fbUser.email.split('@')[0],
      email: fbUser.email,
      isFirebase: true
    };
    saveState();

    // Load user profile & orders from Cloud Firestore
    try {
      const profile = await FB().loadUserProfile(fbUser.uid);
      if (profile) {
        if (Array.isArray(profile.addresses) && profile.addresses.length) {
          state.addresses = profile.addresses;
        }
        if (Array.isArray(profile.wishlist) && profile.wishlist.length) {
          state.wishlist = profile.wishlist;
        }
      }
      const remoteOrders = await FB().fetchUserOrders(fbUser.uid);
      if (Array.isArray(remoteOrders) && remoteOrders.length) {
        state.orders = remoteOrders;
      }
      saveState();
    } catch {
      // Keep local data if Firestore rules or indexes are not configured yet
    }
  }

  async function firebaseSignIn(email, password) {
    if (!FB()) throw new Error('Firebase SDK not loaded');
    const user = await FB().signIn(email, password);
    await onFirebaseAuthChange(user);
    return user;
  }

  async function firebaseSignUp(name, email, password) {
    if (!FB()) throw new Error('Firebase SDK not loaded');
    const user = await FB().signUp(name, email, password);
    await onFirebaseAuthChange(user);
    return user;
  }

  function demoLogin(name, email) {
    state.user = { uid: 'local-demo', name: name || 'أحمد العلي', email: email || 'ahmad@wafra.store', isFirebase: false };
    saveState();
  }

  async function logout() {
    if (FB() && state.user && state.user.isFirebase) {
      try {
        await FB().logoutUser();
      } catch {
        // Ignore network errors on sign out
      }
    }
    state.user = null;
    saveState();
  }

  function addAddress(addr) {
    const id = 'addr-' + Date.now();
    if (addr.isDefault) state.addresses.forEach((a) => (a.isDefault = false));
    state.addresses.unshift({ id, ...addr });
    saveState();

    if (FB() && state.user && state.user.isFirebase && state.user.uid) {
      FB().saveUserProfile(state.user.uid, { addresses: state.addresses }).catch(() => {});
    }
  }

  async function placeOrder({ address, shipping, payment }) {
    const totals = computeTotals();
    const Data = window.Wafra.Data;
    const newOrder = {
      id: 'WF-2026-' + Math.floor(1000 + Math.random() * 9000),
      date: new Date().toISOString().slice(0, 10),
      total: Number(totals.total.toFixed(2)),
      payment,
      shipping,
      stage: 1,
      addressSummary: `${address.city} — ${address.district}`,
      items: state.cart.map((c) => {
        const p = Data.getProductById(c.productId);
        return { productId: c.productId, qty: c.qty, price: p ? p.price : 0 };
      })
    };

    let syncedToFirestore = false;
    if (FB()) {
      try {
        const docId = await FB().createOrder(newOrder);
        newOrder.firestoreId = docId;
        syncedToFirestore = true;
      } catch {
        syncedToFirestore = false;
      }
    }

    state.orders.unshift(newOrder);
    if (!state.user) {
      state.user = { uid: 'guest', name: address.fullName, email: 'guest@wafra.store', isFirebase: false };
    }
    clearCart();
    return { order: newOrder, syncedToFirestore };
  }

  async function syncRemoteCatalog() {
    if (!FB()) return;
    try {
      const remoteProducts = await FB().fetchRemoteProducts();
      if (remoteProducts && remoteProducts.length) {
        window.Wafra.Data.setProducts(remoteProducts);
        listeners.forEach((fn) => fn(state));
      }
    } catch {
      // Fallback gracefully to local catalog
    }
  }

  return {
    getState,
    subscribe,
    setTheme,
    setLang,
    setFontScale,
    addToCart,
    updateCartQty,
    removeCartItem,
    clearCart,
    applyCoupon,
    setShippingMethod,
    computeTotals,
    toggleWishlist,
    onFirebaseAuthChange,
    firebaseSignIn,
    firebaseSignUp,
    demoLogin,
    logout,
    addAddress,
    placeOrder,
    syncRemoteCatalog
  };
})();
