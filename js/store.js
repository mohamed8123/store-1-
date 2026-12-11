/* ==========================================================================
   WAFRA (وَفْرة) — Reactive Store, Verified Auth Gate, Admin & POS Logic
   ========================================================================== */

window.Wafra = window.Wafra || {};

window.Wafra.Store = (function () {
  const STORAGE_KEY = 'wafra_store_v3';
  const ADMIN_EMAILS = ['m91570001@gmail.com', 'm91570001@gmail'];

  const defaultState = {
    theme: 'light',
    lang: 'ar',
    fontScale: 1,
    cart: [],
    coupon: null,
    wishlist: [],
    shippingMethod: 'standard',
    user: null, // Verified Firebase user: { uid, name, email, emailVerified, provider }
    pendingVerification: null, // Unverified email/password user waiting for inbox click
    authReady: false,
    addresses: [],
    orders: []
  };

  let state = loadPrefsOnly();
  const listeners = new Set();

  function FB() {
    return window.Wafra.Firebase || null;
  }

  function loadPrefsOnly() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return structuredClone(defaultState);
      const parsed = JSON.parse(raw);
      return {
        ...structuredClone(defaultState),
        theme: parsed.theme || 'light',
        lang: parsed.lang || 'ar',
        fontScale: parsed.fontScale || 1,
        cart: Array.isArray(parsed.cart) ? parsed.cart : []
      };
    } catch {
      return structuredClone(defaultState);
    }
  }

  function saveState() {
    try {
      localStorage.setItem(
        STORAGE_KEY,
        JSON.stringify({
          theme: state.theme,
          lang: state.lang,
          fontScale: state.fontScale,
          cart: state.cart
        })
      );
    } catch {}
    listeners.forEach((fn) => fn(state));
  }

  function subscribe(fn) {
    listeners.add(fn);
    return () => listeners.delete(fn);
  }

  function getState() { return state; }

  function isVerifiedUser() {
    return Boolean(state.user && state.user.emailVerified);
  }

  function isAdmin() {
    if (!isVerifiedUser()) return false;
    return ADMIN_EMAILS.includes((state.user.email || '').trim().toLowerCase());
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
  function addToCart(productId, qty = 1, variantIdx = 0) {
    const p = window.Wafra.Data.getProductById(productId);
    if (!p || !p.inStock) return;
    const existing = state.cart.find((i) => i.productId === productId && i.variantIdx === variantIdx);
    if (existing) existing.qty += qty;
    else state.cart.push({ productId, qty, variantIdx });

    if (FB()) FB().trackEvent('add_to_cart', { item_id: productId, value: p.price * qty, currency: 'SAR' });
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
    if (!match || match.active === false) return false;
    state.coupon = { code: normalized, type: match.type, value: Number(match.value) };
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
      return sum + (p ? Number(p.price) * item.qty : 0);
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

  function toggleWishlist(productId) {
    const idx = state.wishlist.indexOf(productId);
    let saved = false;
    if (idx >= 0) state.wishlist.splice(idx, 1);
    else { state.wishlist.push(productId); saved = true; }
    saveState();
    if (FB() && isVerifiedUser()) {
      FB().saveUserProfile(state.user.uid, { wishlist: state.wishlist }).catch(() => {});
    }
    return saved;
  }

  /* ---------- Firebase Auth & Live Data Synchronization ---------- */
  async function onFirebaseAuthChange(fbUser) {
    state.authReady = true;

    if (!fbUser) {
      state.user = null;
      state.pendingVerification = null;
      state.addresses = [];
      state.orders = [];
      state.wishlist = [];
      if (FB()) FB().stopCatalogListeners();
      window.Wafra.Data.setProducts([]);
      window.Wafra.Data.setPromoCodes({});
      saveState();
      return;
    }

    if (!fbUser.emailVerified) {
      state.user = null;
      state.pendingVerification = {
        uid: fbUser.uid,
        email: fbUser.email,
        name: fbUser.displayName || fbUser.email
      };
      if (FB()) FB().stopCatalogListeners();
      saveState();
      return;
    }

    state.pendingVerification = null;
    state.user = {
      uid: fbUser.uid,
      name: fbUser.displayName || (fbUser.email ? fbUser.email.split('@')[0] : 'User'),
      email: (fbUser.email || '').toLowerCase(),
      emailVerified: true
    };
    saveState();

    // Start real-time listeners for Products & Coupons
    if (FB()) {
      FB().startCatalogListeners(
        (list) => {
          window.Wafra.Data.setProducts(list);
          listeners.forEach((fn) => fn(state));
        },
        (map) => {
          window.Wafra.Data.setPromoCodes(map);
          listeners.forEach((fn) => fn(state));
        }
      );

      try {
        const profile = await FB().loadUserProfile(fbUser.uid);
        if (profile) {
          state.addresses = Array.isArray(profile.addresses) ? profile.addresses : [];
          state.wishlist = Array.isArray(profile.wishlist) ? profile.wishlist : [];
        }
        state.orders = await FB().fetchUserOrders(fbUser.uid);
        saveState();
      } catch {}
    }
  }

  async function signInGoogle() {
    const user = await FB().signInWithGoogle();
    await onFirebaseAuthChange(user);
    return user;
  }

  async function signInEmail(email, password) {
    const user = await FB().signInWithEmail(email, password);
    await onFirebaseAuthChange(user);
    return user;
  }

  async function signUpEmail(name, email, password) {
    const user = await FB().signUpWithEmail(name, email, password);
    await onFirebaseAuthChange(user);
    return user;
  }

  async function checkVerification() {
    const user = await FB().refreshVerificationStatus();
    await onFirebaseAuthChange(user);
    return Boolean(user && user.emailVerified);
  }

  async function resendVerification() {
    await FB().resendVerification();
  }

  async function logout() {
    if (FB()) {
      try { await FB().logoutUser(); } catch {}
    }
    state.user = null;
    state.pendingVerification = null;
    saveState();
  }

  function addAddress(addr) {
    const id = 'addr-' + Date.now();
    state.addresses.unshift({ id, ...addr });
    saveState();
    if (FB() && isVerifiedUser()) {
      FB().saveUserProfile(state.user.uid, { addresses: state.addresses }).catch(() => {});
    }
  }

  async function placeOrder({ address, shipping, payment }) {
    const totals = computeTotals();
    const Data = window.Wafra.Data;
    const newOrder = {
      id: 'WF-' + Math.floor(100000 + Math.random() * 900000),
      date: new Date().toISOString().slice(0, 16).replace('T', ' '),
      channel: 'online',
      subtotal: Number(totals.subtotal.toFixed(2)),
      discount: Number(totals.discount.toFixed(2)),
      couponCode: state.coupon ? state.coupon.code : null,
      vat: Number(totals.vat.toFixed(2)),
      shippingCost: Number(totals.shipping.toFixed(2)),
      total: Number(totals.total.toFixed(2)),
      payment,
      shipping,
      stage: 1,
      addressSummary: `${address.city} — ${address.district}`,
      customerName: address.fullName,
      customerPhone: address.phone,
      items: state.cart.map((c) => {
        const p = Data.getProductById(c.productId);
        return {
          productId: c.productId,
          name: p ? window.Wafra.I18n.pick(p.name) : c.productId,
          qty: c.qty,
          price: p ? Number(p.price) : 0
        };
      })
    };

    const docId = await FB().createOrder(newOrder);
    newOrder.firestoreId = docId;
    state.orders.unshift(newOrder);
    clearCart();
    return newOrder;
  }

  /* ---------- Image Compression Utility for Admin Uploads ---------- */
  function compressImageFile(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => {
        const img = new Image();
        img.onload = () => {
          const maxDim = 640;
          let { width, height } = img;
          if (width > maxDim || height > maxDim) {
            const ratio = Math.min(maxDim / width, maxDim / height);
            width = Math.round(width * ratio);
            height = Math.round(height * ratio);
          }
          const canvas = document.createElement('canvas');
          canvas.width = width;
          canvas.height = height;
          const ctx = canvas.getContext('2d');
          ctx.drawImage(img, 0, 0, width, height);
          resolve(canvas.toDataURL('image/jpeg', 0.78));
        };
        img.onerror = reject;
        img.src = reader.result;
      };
      reader.onerror = reject;
      reader.readAsDataURL(file);
    });
  }

  return {
    getState,
    subscribe,
    isVerifiedUser,
    isAdmin,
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
    signInGoogle,
    signInEmail,
    signUpEmail,
    checkVerification,
    resendVerification,
    logout,
    addAddress,
    placeOrder,
    compressImageFile
  };
})();
