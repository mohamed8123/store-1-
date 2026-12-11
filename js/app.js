/* ==========================================================================
   WAFRA (وَفْرة) — Router, Mandatory Auth Gate, Admin POS & Event Controller
   ========================================================================== */

window.Wafra = window.Wafra || {};

window.Wafra.App = (function () {
  const I18n = () => window.Wafra.I18n;
  const Data = () => window.Wafra.Data;
  const Store = () => window.Wafra.Store;
  const UI = () => window.Wafra.UI;

  const viewState = {
    route: 'home',
    productId: null,
    gate: { mode: 'signin', error: '', loading: false },
    filters: { cat: 'all', maxPrice: 5000, minRating: 0, inStockOnly: false, search: '', sort: 'featured', mobileOpen: false },
    pdp: { variantIdx: 0, qty: 1 },
    checkout: { step: 1, address: null, payment: 'card', completedOrder: null },
    account: { tab: 'orders' },
    admin: {
      tab: 'overview',
      orders: [],
      users: [],
      editingProductId: null,
      uploadedImageData: '',
      posCart: [],
      posSearch: '',
      posCoupon: ''
    }
  };

  let remainingSeconds = 4 * 3600 + 30 * 60;

  function getCountdownStrings() {
    return {
      hrs: String(Math.floor(remainingSeconds / 3600)).padStart(2, '0'),
      min: String(Math.floor((remainingSeconds % 3600) / 60)).padStart(2, '0'),
      sec: String(remainingSeconds % 60).padStart(2, '0')
    };
  }

  function startCountdownTimer() {
    setInterval(() => {
      remainingSeconds = remainingSeconds > 0 ? remainingSeconds - 1 : 6 * 3600;
      const cd = getCountdownStrings();
      const hEl = document.getElementById('cd-hrs');
      const mEl = document.getElementById('cd-min');
      const sEl = document.getElementById('cd-sec');
      if (hEl) hEl.textContent = cd.hrs;
      if (mEl) mEl.textContent = cd.min;
      if (sEl) sEl.textContent = cd.sec;
    }, 1000);
  }

  function formatAuthError(err) {
    const code = (err && err.code) || '';
    const isAr = I18n().getLang() === 'ar';
    if (code.includes('invalid-credential') || code.includes('wrong-password') || code.includes('user-not-found')) {
      return isAr ? 'البريد الإلكتروني أو كلمة المرور غير صحيحة.' : 'Invalid email or password.';
    }
    if (code.includes('email-already-in-use')) {
      return isAr ? 'هذا البريد الإلكتروني مسجل مسبقاً. اختر تسجيل الدخول.' : 'Email already registered. Please sign in.';
    }
    if (code.includes('popup-closed-by-user')) {
      return isAr ? 'تم إغلاق نافذة Google قبل إكمال الدخول.' : 'Google popup closed before sign-in.';
    }
    if (code.includes('operation-not-allowed')) {
      return isAr
        ? 'يجب تفعيل Email/Password و Google Sign-In من Firebase Console -> Authentication.'
        : 'Enable Email/Password and Google Sign-In in Firebase Console -> Authentication.';
    }
    if (code.includes('unauthorized-domain')) {
      return isAr
        ? 'شغّل الموقع عبر http://localhost أو أضف الدومين في Firebase Auth Authorized Domains.'
        : 'Run on http://localhost or add this domain to Firebase Auth Authorized Domains.';
    }
    return (err && err.message) || 'Auth Error';
  }

  function syncPreferencesUI() {
    const state = Store().getState();
    document.documentElement.setAttribute('data-theme', state.theme);
    document.documentElement.style.setProperty('--font-scale', String(state.fontScale));
    I18n().setLang(state.lang);

    const themeIcon = document.getElementById('theme-icon');
    if (themeIcon) themeIcon.textContent = state.theme === 'dark' ? '☀️' : '🌙';

    const scaleLabel = document.getElementById('font-scale-label');
    if (scaleLabel) scaleLabel.textContent = `${Math.round(state.fontScale * 100)}%`;

    const userLabel = document.getElementById('header-user-label');
    if (userLabel) userLabel.textContent = state.user ? state.user.name.split(' ')[0] : I18n().t('account');

    const adminBtn = document.getElementById('nav-admin-btn');
    if (adminBtn) adminBtn.hidden = !Store().isAdmin();
  }

  async function loadAdminData() {
    if (!Store().isAdmin() || !window.Wafra.Firebase) return;
    try {
      const [orders, users] = await Promise.all([
        window.Wafra.Firebase.adminFetchAllOrders(),
        window.Wafra.Firebase.adminFetchAllUsers()
      ]);
      viewState.admin.orders = orders;
      viewState.admin.users = users;
      if (viewState.route === 'admin') renderCurrentView();
    } catch {
      UI().toast('تأكد من تحديث Firestore Rules في Firebase Console');
    }
  }

  function renderCurrentView() {
    const gateRoot = document.getElementById('auth-gate-root');
    const appShell = document.getElementById('app-shell');

    if (!Store().isVerifiedUser()) {
      if (appShell) appShell.hidden = true;
      if (gateRoot) {
        gateRoot.hidden = false;
        gateRoot.innerHTML = UI().renderAuthGate(viewState.gate);
      }
      return;
    }

    if (gateRoot) { gateRoot.hidden = true; gateRoot.innerHTML = ''; }
    if (appShell) appShell.hidden = false;

    const main = document.getElementById('main-content');
    if (!main) return;

    if (viewState.route === 'home') main.innerHTML = UI().renderHome(getCountdownStrings());
    else if (viewState.route === 'catalog') main.innerHTML = UI().renderCatalog(viewState.filters);
    else if (viewState.route === 'product') main.innerHTML = UI().renderProductDetail(viewState.productId, viewState.pdp);
    else if (viewState.route === 'cart') main.innerHTML = UI().renderCartPage();
    else if (viewState.route === 'checkout') main.innerHTML = UI().renderCheckout(viewState.checkout);
    else if (viewState.route === 'account') main.innerHTML = UI().renderAccount(viewState.account);
    else if (viewState.route === 'admin') main.innerHTML = UI().renderAdminDashboard(viewState.admin);

    UI().renderCartDrawer();
  }

  function navigate(route, opts = {}) {
    viewState.route = route;
    if (opts.cat !== undefined) viewState.filters.cat = opts.cat;
    if (opts.search !== undefined) viewState.filters.search = opts.search;
    if (opts.productId) {
      viewState.productId = opts.productId;
      viewState.pdp = { variantIdx: 0, qty: 1 };
    }
    if (route === 'checkout' && !opts.keepCompleted) {
      viewState.checkout.completedOrder = null;
      viewState.checkout.step = 1;
    }
    if (route === 'admin') loadAdminData();

    const hash = route === 'product' ? `#product/${viewState.productId}` : `#${route}`;
    if (window.location.hash !== hash) history.replaceState(null, '', hash);
    renderCurrentView();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  function openCartDrawer() {
    document.getElementById('cart-backdrop').hidden = false;
    const d = document.getElementById('cart-drawer');
    d.classList.add('is-open');
    d.setAttribute('aria-hidden', 'false');
  }

  function closeCartDrawer() {
    document.getElementById('cart-backdrop').hidden = true;
    const d = document.getElementById('cart-drawer');
    d.classList.remove('is-open');
    d.setAttribute('aria-hidden', 'true');
  }

  function openModal(title, htmlBody) {
    document.getElementById('policy-modal-title').textContent = title;
    document.getElementById('policy-modal-body').innerHTML = htmlBody;
    document.getElementById('policy-modal').hidden = false;
  }

  function closeModal() {
    document.getElementById('policy-modal').hidden = true;
  }

  function showPosReceipt(order) {
    const html = `
      <div id="printable-receipt" style="font-size:0.92rem">
        <div style="text-align:center;border-bottom:1px dashed var(--border-strong);padding-bottom:0.75rem;margin-bottom:0.75rem">
          <strong style="font-size:1.15rem">متجر وَفْرة | WAFRA</strong>
          <div>فاتورة كاشير #${UI().escapeHtml(order.id)}</div>
          <small>${UI().escapeHtml(order.date)}</small>
        </div>
        ${(order.items || []).map((i) => `<div style="display:flex;justify-content:space-between;margin-bottom:0.35rem"><span>${UI().escapeHtml(i.name)} × ${i.qty}</span><strong>${UI().formatPrice(i.price * i.qty)}</strong></div>`).join('')}
        <div style="border-top:1px dashed var(--border-strong);padding-top:0.6rem;margin-top:0.6rem">
          <div style="display:flex;justify-content:space-between"><span>الضريبة (15%)</span><span>${UI().formatPrice(order.vat)}</span></div>
          <div style="display:flex;justify-content:space-between;font-weight:800;font-size:1.05rem;margin-top:0.3rem"><span>الإجمالي</span><span>${UI().formatPrice(order.total)}</span></div>
        </div>
        <button type="button" class="btn btn-primary" style="width:100%;margin-top:1rem" onclick="window.print()">طباعة الفاتورة</button>
      </div>
    `;
    openModal('إيصال الكاشير (POS)', html);
  }

  function handleSearchInput(val) {
    const dropdown = document.getElementById('search-dropdown');
    const q = val.trim().toLowerCase();
    if (!q) { dropdown.hidden = true; return; }
    const matches = Data().products.filter((p) => `${I18n().pick(p.name)} ${p.name?.en || ''}`.toLowerCase().includes(q)).slice(0, 5);
    if (!matches.length) {
      dropdown.innerHTML = `<div style="padding:0.8rem;color:var(--text-muted)">${I18n().t('searchEmpty')}</div>`;
      dropdown.hidden = false;
      return;
    }
    dropdown.innerHTML = matches.map((p) => `
      <button type="button" class="search-suggestion" data-action="open-product" data-id="${p.id}">
        <div class="search-suggestion__info">
          <div class="search-suggestion__thumb">${Data().renderProductVisual(p)}</div>
          <div><div class="search-suggestion__title">${UI().escapeHtml(I18n().pick(p.name))}</div></div>
        </div>
        <span class="search-suggestion__price">${UI().formatPrice(p.price)}</span>
      </button>
    `).join('');
    dropdown.hidden = false;
  }

  function bindEvents() {
    document.getElementById('theme-toggle').addEventListener('click', () => {
      Store().setTheme(Store().getState().theme === 'dark' ? 'light' : 'dark');
      syncPreferencesUI();
    });
    document.getElementById('lang-toggle').addEventListener('click', () => {
      Store().setLang(Store().getState().lang === 'ar' ? 'en' : 'ar');
      syncPreferencesUI();
      renderCurrentView();
    });
    document.getElementById('font-inc').addEventListener('click', () => { Store().setFontScale(Store().getState().fontScale + 0.08); syncPreferencesUI(); });
    document.getElementById('font-dec').addEventListener('click', () => { Store().setFontScale(Store().getState().fontScale - 0.08); syncPreferencesUI(); });
    document.getElementById('mobile-menu-toggle').addEventListener('click', () => document.getElementById('dept-nav').classList.toggle('is-open'));
    document.getElementById('cart-drawer-trigger').addEventListener('click', openCartDrawer);
    document.getElementById('close-cart-drawer').addEventListener('click', closeCartDrawer);
    document.getElementById('cart-backdrop').addEventListener('click', closeCartDrawer);
    document.getElementById('close-policy-modal').addEventListener('click', closeModal);
    document.getElementById('policy-modal').addEventListener('click', (e) => { if (e.target.id === 'policy-modal') closeModal(); });

    const searchInput = document.getElementById('global-search-input');
    searchInput.addEventListener('input', (e) => handleSearchInput(e.target.value));
    document.getElementById('search-form').addEventListener('submit', (e) => {
      e.preventDefault();
      document.getElementById('search-dropdown').hidden = true;
      navigate('catalog', { cat: 'all', search: searchInput.value.trim() });
    });

    document.addEventListener('click', async (e) => {
      if (!e.target.closest('#search-wrapper')) document.getElementById('search-dropdown').hidden = true;

      const policyBtn = e.target.closest('[data-policy]');
      if (policyBtn) {
        const pol = Data().policies[policyBtn.dataset.policy];
        if (pol) openModal(I18n().pick(pol.title), `<p>${UI().escapeHtml(I18n().pick(pol.body))}</p>`);
        return;
      }

      const routeEl = e.target.closest('[data-route]');
      if (routeEl) {
        if (routeEl.dataset.action === 'close-drawer') closeCartDrawer();
        e.preventDefault();
        navigate(routeEl.dataset.route, { cat: routeEl.dataset.cat, search: '' });
        document.getElementById('dept-nav').classList.remove('is-open');
        return;
      }

      const actEl = e.target.closest('[data-action]');
      if (!actEl) return;
      const action = actEl.dataset.action;

      /* Auth Gate Actions */
      if (action === 'gate-mode') {
        viewState.gate.mode = actEl.dataset.mode;
        viewState.gate.error = '';
        renderCurrentView();
      } else if (action === 'google-login') {
        viewState.gate.loading = true;
        viewState.gate.error = '';
        renderCurrentView();
        try {
          await Store().signInGoogle();
          viewState.gate.loading = false;
          if (Store().isAdmin()) loadAdminData();
          renderCurrentView();
        } catch (err) {
          viewState.gate.loading = false;
          viewState.gate.error = formatAuthError(err);
          renderCurrentView();
        }
      } else if (action === 'check-verify') {
        const ok = await Store().checkVerification();
        if (!ok) viewState.gate.error = I18n().t('verifyStillPending');
        else if (Store().isAdmin()) loadAdminData();
        renderCurrentView();
      } else if (action === 'resend-verify') {
        try {
          await Store().resendVerification();
          UI().toast(I18n().t('verifySentToast'));
        } catch (err) {
          viewState.gate.error = formatAuthError(err);
          renderCurrentView();
        }
      } else if (action === 'logout') {
        await Store().logout();
        viewState.route = 'home';
        syncPreferencesUI();
        renderCurrentView();

      /* Storefront Actions */
      } else if (action === 'open-product') {
        document.getElementById('search-dropdown').hidden = true;
        navigate('product', { productId: actEl.dataset.id });
      } else if (action === 'quick-add') {
        Store().addToCart(actEl.dataset.id, 1, 0);
        UI().toast(I18n().t('addedToCart'));
        openCartDrawer();
      } else if (action === 'toggle-wishlist') {
        const saved = Store().toggleWishlist(actEl.dataset.id);
        UI().toast(saved ? I18n().t('savedWishlist') : I18n().t('removedWishlist'));
        renderCurrentView();
      } else if (action === 'cart-qty') {
        Store().updateCartQty(Number(actEl.dataset.idx), Number(actEl.dataset.delta));
        renderCurrentView();
      } else if (action === 'cart-remove') {
        Store().removeCartItem(Number(actEl.dataset.idx));
        renderCurrentView();
      } else if (action === 'pdp-variant') {
        viewState.pdp.variantIdx = Number(actEl.dataset.idx);
        renderCurrentView();
      } else if (action === 'pdp-qty') {
        viewState.pdp.qty = Math.max(1, viewState.pdp.qty + Number(actEl.dataset.delta));
        renderCurrentView();
      } else if (action === 'pdp-add-cart') {
        Store().addToCart(actEl.dataset.id, viewState.pdp.qty, viewState.pdp.variantIdx);
        UI().toast(I18n().t('addedToCart'));
        openCartDrawer();
      } else if (action === 'reset-filters') {
        viewState.filters = { cat: 'all', maxPrice: 5000, minRating: 0, inStockOnly: false, search: '', sort: 'featured', mobileOpen: false };
        renderCurrentView();
      } else if (action === 'toggle-mobile-filters') {
        viewState.filters.mobileOpen = !viewState.filters.mobileOpen;
        renderCurrentView();
      } else if (action === 'co-prev') {
        viewState.checkout.step = Math.max(1, viewState.checkout.step - 1);
        renderCurrentView();
      } else if (action === 'co-next') {
        viewState.checkout.step = Math.min(3, viewState.checkout.step + 1);
        renderCurrentView();
      } else if (action === 'acc-tab') {
        viewState.account.tab = actEl.dataset.tab;
        renderCurrentView();

      /* Admin Dashboard & Mini POS Actions */
      } else if (action === 'admin-tab') {
        viewState.admin.tab = actEl.dataset.tab;
        if (['overview', 'orders', 'customers'].includes(viewState.admin.tab)) loadAdminData();
        renderCurrentView();
      } else if (action === 'admin-refresh') {
        await loadAdminData();
        UI().toast('تم تحديث بيانات لوحة الإدارة');
      } else if (action === 'admin-edit-prod') {
        viewState.admin.editingProductId = actEl.dataset.id;
        viewState.admin.uploadedImageData = '';
        renderCurrentView();
      } else if (action === 'admin-cancel-edit') {
        viewState.admin.editingProductId = null;
        viewState.admin.uploadedImageData = '';
        renderCurrentView();
      } else if (action === 'admin-del-prod') {
        await window.Wafra.Firebase.adminDeleteProduct(actEl.dataset.id);
        UI().toast('تم حذف المنتج');
      } else if (action === 'admin-toggle-coupon') {
        const nextActive = actEl.dataset.active !== 'true';
        await window.Wafra.Firebase.adminSaveCoupon(actEl.dataset.code, { active: nextActive });
        UI().toast('تم تحديث حالة الكود');
      } else if (action === 'admin-del-coupon') {
        await window.Wafra.Firebase.adminDeleteCoupon(actEl.dataset.code);
        UI().toast('تم حذف كود الخصم');
      } else if (action === 'pos-add') {
        const ex = viewState.admin.posCart.find((i) => i.productId === actEl.dataset.id);
        if (ex) ex.qty += 1;
        else viewState.admin.posCart.push({ productId: actEl.dataset.id, qty: 1 });
        renderCurrentView();
      } else if (action === 'pos-qty') {
        const item = viewState.admin.posCart[Number(actEl.dataset.idx)];
        if (item) {
          item.qty += Number(actEl.dataset.delta);
          if (item.qty <= 0) viewState.admin.posCart.splice(Number(actEl.dataset.idx), 1);
        }
        renderCurrentView();
      }
    });

    document.addEventListener('change', async (e) => {
      const target = e.target;
      if (target.name === 'filter-cat') { viewState.filters.cat = target.value; renderCurrentView(); }
      else if (target.id === 'filter-instock') { viewState.filters.inStockOnly = target.checked; renderCurrentView(); }
      else if (target.id === 'filter-max-price') { viewState.filters.maxPrice = Number(target.value); renderCurrentView(); }
      else if (target.id === 'catalog-sort') { viewState.filters.sort = target.value; renderCurrentView(); }
      else if (target.name === 'cart-ship' || target.name === 'co-ship') { Store().setShippingMethod(target.value); renderCurrentView(); }
      else if (target.name === 'co-pay') { viewState.checkout.payment = target.value; renderCurrentView(); }
      else if (target.dataset.action === 'admin-order-stage') {
        await window.Wafra.Firebase.adminUpdateOrderStage(target.dataset.fid, target.value);
        UI().toast('تم تحديث حالة الطلب في Firestore');
        loadAdminData();
      } else if (target.id === 'admin-prod-image-file' && target.files && target.files[0]) {
        viewState.admin.uploadedImageData = await Store().compressImageFile(target.files[0]);
        UI().toast('تم تجهيز الصورة للرفع');
      }
    });

    document.addEventListener('input', (e) => {
      if (e.target.id === 'filter-max-price') {
        const lbl = document.getElementById('price-range-val');
        if (lbl) lbl.textContent = UI().formatPrice(e.target.value);
      } else if (e.target.id === 'pos-search-input') {
        viewState.admin.posSearch = e.target.value;
        renderCurrentView();
        const el = document.getElementById('pos-search-input');
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      } else if (e.target.id === 'pos-coupon-input') {
        viewState.admin.posCoupon = e.target.value.trim().toUpperCase();
        renderCurrentView();
        const el = document.getElementById('pos-coupon-input');
        if (el) { el.focus(); el.setSelectionRange(el.value.length, el.value.length); }
      }
    });

    document.addEventListener('submit', async (e) => {
      const form = e.target;
      if (form.id === 'gate-auth-form') {
        e.preventDefault();
        const fd = new FormData(form);
        const email = String(fd.get('email') || '').trim();
        const password = String(fd.get('password') || '');
        const name = String(fd.get('name') || '').trim();

        viewState.gate.loading = true;
        viewState.gate.error = '';
        renderCurrentView();

        try {
          if (viewState.gate.mode === 'signup') {
            await Store().signUpEmail(name, email, password);
            UI().toast(I18n().t('verifySentToast'));
          } else {
            await Store().signInEmail(email, password);
          }
          viewState.gate.loading = false;
          if (Store().isAdmin()) loadAdminData();
          renderCurrentView();
        } catch (err) {
          viewState.gate.loading = false;
          viewState.gate.error = formatAuthError(err);
          renderCurrentView();
        }
      } else if (form.classList.contains('coupon-form')) {
        e.preventDefault();
        const ok = Store().applyCoupon(form.querySelector('.coupon-input').value);
        UI().toast(ok ? I18n().t('couponApplied') : I18n().t('couponInvalid'));
        renderCurrentView();
      } else if (form.id === 'checkout-step1-form') {
        e.preventDefault();
        viewState.checkout.address = Object.fromEntries(new FormData(form).entries());
        viewState.checkout.step = 2;
        renderCurrentView();
      } else if (form.id === 'checkout-step3-form') {
        e.preventDefault();
        const addr = viewState.checkout.address || Store().getState().addresses[0];
        const order = await Store().placeOrder({
          address: addr,
          shipping: Store().getState().shippingMethod,
          payment: viewState.checkout.payment
        });
        viewState.checkout.completedOrder = order;
        renderCurrentView();
      } else if (form.id === 'add-address-form') {
        e.preventDefault();
        Store().addAddress(Object.fromEntries(new FormData(form).entries()));
        renderCurrentView();
      } else if (form.id === 'admin-product-form') {
        e.preventDefault();
        const fd = new FormData(form);
        const variantsRaw = String(fd.get('variants') || 'قياسي').split(',').map((s) => s.trim()).filter(Boolean);
        const oldP = Number(fd.get('oldPrice') || 0);
        const editing = viewState.admin.editingProductId ? Data().getProductById(viewState.admin.editingProductId) : null;
        const imgUrl = viewState.admin.uploadedImageData || String(fd.get('imageUrl') || '').trim() || (editing ? editing.imageUrl : '');

        const payload = {
          name: { ar: String(fd.get('nameAr')).trim(), en: String(fd.get('nameEn') || fd.get('nameAr')).trim() },
          category: String(fd.get('category')),
          price: Number(fd.get('price')),
          oldPrice: oldP > Number(fd.get('price')) ? oldP : null,
          variants: variantsRaw.map((v) => ({ ar: v, en: v })),
          desc: { ar: String(fd.get('desc') || '').trim(), en: String(fd.get('desc') || '').trim() },
          imageUrl: imgUrl || '',
          isFlashDeal: form.querySelector('[name="isFlashDeal"]').checked,
          inStock: form.querySelector('[name="inStock"]').checked,
          rating: 5
        };

        await window.Wafra.Firebase.adminSaveProduct(viewState.admin.editingProductId, payload);
        viewState.admin.editingProductId = null;
        viewState.admin.uploadedImageData = '';
        UI().toast('تم حفظ المنتج في المتجر بنجاح');
        renderCurrentView();
      } else if (form.id === 'admin-coupon-form') {
        e.preventDefault();
        const fd = new FormData(form);
        await window.Wafra.Firebase.adminSaveCoupon(String(fd.get('code')), {
          type: String(fd.get('type')),
          value: Number(fd.get('value')),
          active: true
        });
        form.reset();
        UI().toast('تمت إضافة كود الخصم');
      } else if (form.id === 'pos-checkout-form') {
        e.preventDefault();
        const fd = new FormData(form);
        const items = viewState.admin.posCart.map((c) => {
          const p = Data().getProductById(c.productId);
          return { productId: c.productId, name: p ? I18n().pick(p.name) : c.productId, qty: c.qty, price: p ? Number(p.price) : 0 };
        });
        const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
        const cp = viewState.admin.posCoupon && Data().promoCodes[viewState.admin.posCoupon];
        const discount = cp && cp.active !== false
          ? (cp.type === 'percent' ? (subtotal * Number(cp.value)) / 100 : Math.min(subtotal, Number(cp.value)))
          : 0;
        const afterDisc = Math.max(0, subtotal - discount);
        const vat = afterDisc * 0.15;
        const total = Number((afterDisc + vat).toFixed(2));

        const posOrder = {
          id: 'POS-' + Math.floor(100000 + Math.random() * 900000),
          date: new Date().toISOString().slice(0, 16).replace('T', ' '),
          channel: 'pos',
          customerName: String(fd.get('customerName') || '').trim() || 'عميل كاشير مباشر',
          userEmail: Store().getState().user.email,
          payment: String(fd.get('payment') || 'cash'),
          stage: 4,
          addressSummary: 'نقطة بيع مباشرة (POS)',
          subtotal,
          discount,
          vat: Number(vat.toFixed(2)),
          total,
          items
        };

        await window.Wafra.Firebase.createOrder(posOrder);
        viewState.admin.posCart = [];
        viewState.admin.posCoupon = '';
        await loadAdminData();
        renderCurrentView();
        showPosReceipt(posOrder);
      }
    });

    Store().subscribe(() => {
      syncPreferencesUI();
      if (!Store().isVerifiedUser()) {
        renderCurrentView();
        return;
      }
      if (document.getElementById('app-shell').hidden) {
        if (Store().isAdmin()) loadAdminData();
        renderCurrentView();
      } else {
        UI().renderCartDrawer();
        if (['home', 'catalog', 'account', 'admin'].includes(viewState.route)) renderCurrentView();
      }
    });
  }

  function init() {
    syncPreferencesUI();
    bindEvents();
    const raw = window.location.hash.replace('#', '');
    if (['catalog', 'cart', 'checkout', 'account', 'admin'].includes(raw)) viewState.route = raw;
    renderCurrentView();
    startCountdownTimer();
  }

  return { init, navigate };
})();

document.addEventListener('DOMContentLoaded', window.Wafra.App.init);
