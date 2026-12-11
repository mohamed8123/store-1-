/* ==========================================================================
   WAFRA (وَفْرة) — UI Renderers: Auth Gate, Storefront & Exclusive Admin/POS
   ========================================================================== */

window.Wafra = window.Wafra || {};

window.Wafra.UI = (function () {
  const I18n = () => window.Wafra.I18n;
  const Data = () => window.Wafra.Data;
  const Store = () => window.Wafra.Store;

  function formatPrice(val) {
    return `${Number(val || 0).toFixed(2).replace(/\.00$/, '')} ${I18n().t('currency')}`;
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function toast(message) {
    const region = document.getElementById('toast-region');
    if (!region) return;
    const el = document.createElement('div');
    el.className = 'toast-item';
    el.textContent = message;
    region.appendChild(el);
    setTimeout(() => el.remove(), 3200);
  }

  /* ---------- 0. Mandatory Auth Gate ---------- */
  function renderAuthGate(gateState) {
    const t = I18n().t;
    const state = Store().getState();
    const pending = state.pendingVerification;

    if (!state.authReady) {
      return `
        <div class="auth-gate" style="display:grid;place-items:center">
          <div class="auth-card" style="text-align:center">
            <strong>وَفْرة | WAFRA</strong>
            <p style="color:var(--text-muted);margin:0.5rem 0 0">جاري التحقق من الجلسة...</p>
          </div>
        </div>
      `;
    }

    return `
      <div class="auth-gate">
        <div class="auth-gate__brand">
          <div>
            <div class="brand-logo">
              <span class="brand-logo__mark" style="background:rgba(255,255,255,0.18)">
                <svg width="24" height="24" viewBox="0 0 28 28" fill="none">
                  <path d="M7 10.5h14l-1.3 9.5a2 2 0 0 1-2 1.7H10.3a2 2 0 0 1-2-1.7L7 10.5Z" stroke="currentColor" stroke-width="2" stroke-linejoin="round"/>
                  <path d="M10.5 10.5V8.5a3.5 3.5 0 0 1 7 0v2" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>
                </svg>
              </span>
              <span class="brand-logo__text">
                <strong style="color:#fff">${t('brandName')}</strong>
                <small style="color:rgba(255,255,255,0.8)">${t('brandTag')}</small>
              </span>
            </div>
            <h1>${t('gateHeadline')}</h1>
            <p>${t('gateSub')}</p>
          </div>

          <div class="auth-features">
            <div class="auth-feature-item"><strong>✓ ${t('gateFeat1Title')}</strong><span>${t('gateFeat1Desc')}</span></div>
            <div class="auth-feature-item"><strong>☁ ${t('gateFeat2Title')}</strong><span>${t('gateFeat2Desc')}</span></div>
            <div class="auth-feature-item"><strong>⚡ ${t('gateFeat3Title')}</strong><span>${t('gateFeat3Desc')}</span></div>
            <div class="auth-feature-item"><strong>📦 ${t('gateFeat4Title')}</strong><span>${t('gateFeat4Desc')}</span></div>
          </div>
        </div>

        <div class="auth-gate__panel">
          <div class="auth-card">
            ${pending ? `
              <div style="text-align:center">
                <div style="width:58px;height:58px;border-radius:50%;background:var(--accent-amber-soft);color:var(--accent-amber);display:grid;place-items:center;font-size:1.5rem;margin:0 auto 1rem">✉</div>
                <h2 style="margin:0 0 0.5rem">${t('verifyTitle')}</h2>
                <p style="color:var(--text-secondary);font-size:0.92rem;margin:0 0 0.75rem">${t('verifyDesc')}</p>
                <div class="alert-info" style="margin-bottom:1rem">${escapeHtml(pending.email)}</div>
                ${gateState.error ? `<div class="alert-error" style="margin-bottom:0.85rem">${escapeHtml(gateState.error)}</div>` : ''}
                <div style="display:grid;gap:0.65rem">
                  <button type="button" class="btn btn-primary" data-action="check-verify">${t('verifyRefreshBtn')}</button>
                  <button type="button" class="btn btn-outline btn-sm" data-action="resend-verify">${t('verifyResendBtn')}</button>
                  <button type="button" class="btn btn-ghost btn-sm" data-action="logout">${t('signOut')}</button>
                </div>
              </div>
            ` : `
              <h2 style="margin:0 0 0.35rem;font-size:1.35rem">${gateState.mode === 'signup' ? t('signUp') : t('signIn')}</h2>
              <p style="margin:0 0 1.2rem;color:var(--text-muted);font-size:0.88rem">${t('gateSub')}</p>

              <button type="button" class="google-btn" data-action="google-login" ${gateState.loading ? 'disabled' : ''}>
                <svg width="20" height="20" viewBox="0 0 24 24"><path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.3-1.65 3.8-5.5 3.8-3.3 0-6-2.7-6-6s2.7-6 6-6c1.9 0 3.15.8 3.87 1.5l2.64-2.54C16.82 3.3 14.62 2.4 12 2.4 6.7 2.4 2.4 6.7 2.4 12s4.3 9.6 9.6 9.6c5.54 0 9.2-3.9 9.2-9.4 0-.63-.07-1.1-.15-1.58H12z"/></svg>
                <span>${t('gateGoogleBtn')}</span>
              </button>

              <div class="auth-or"><span>${t('gateOr')}</span></div>

              <div style="display:flex;gap:0.5rem;margin-bottom:1rem">
                <button type="button" class="btn btn-sm ${gateState.mode !== 'signup' ? 'btn-primary' : 'btn-ghost'}" style="flex:1" data-action="gate-mode" data-mode="signin">${t('signIn')}</button>
                <button type="button" class="btn btn-sm ${gateState.mode === 'signup' ? 'btn-primary' : 'btn-ghost'}" style="flex:1" data-action="gate-mode" data-mode="signup">${t('signUp')}</button>
              </div>

              ${gateState.error ? `<div class="alert-error" style="margin-bottom:0.85rem">${escapeHtml(gateState.error)}</div>` : ''}

              <form id="gate-auth-form" style="display:flex;flex-direction:column;gap:0.85rem">
                ${gateState.mode === 'signup' ? `
                  <div class="form-field">
                    <label>${t('fullName')}</label>
                    <input required name="name" class="text-input" placeholder="الاسم الكامل" />
                  </div>
                ` : ''}
                <div class="form-field">
                  <label>${t('email')}</label>
                  <input required type="email" name="email" class="text-input" placeholder="name@gmail.com" />
                </div>
                <div class="form-field">
                  <label>${t('password')}</label>
                  <input required type="password" name="password" minlength="6" class="text-input" placeholder="••••••••" />
                </div>
                <button type="submit" class="btn btn-primary" ${gateState.loading ? 'disabled' : ''}>
                  ${gateState.loading ? '...' : (gateState.mode === 'signup' ? t('signUp') : t('signIn'))}
                </button>
              </form>
            `}
          </div>
        </div>
      </div>
    `;
  }

  /* ---------- Product Card ---------- */
  function renderProductCard(product) {
    const t = I18n().t;
    const pick = I18n().pick;
    const state = Store().getState();
    const isSaved = state.wishlist.includes(product.id);
    const cat = Data().categories.find((c) => c.id === product.category);
    const hasOffer = product.oldPrice && Number(product.oldPrice) > Number(product.price);

    let badgeHtml = '';
    if (!product.inStock) {
      badgeHtml = `<span class="badge-chip badge-chip--stock-out">${t('outOfStock')}</span>`;
    } else if (hasOffer) {
      const pct = Math.round(((product.oldPrice - product.price) / product.oldPrice) * 100);
      badgeHtml = `<span class="badge-chip badge-chip--sale">-${pct}%</span>`;
    } else {
      badgeHtml = `<span class="badge-chip badge-chip--new">${t('newLabel')}</span>`;
    }

    return `
      <article class="product-card" data-product-id="${product.id}">
        <div class="product-card__media" data-action="open-product" data-id="${product.id}">
          <div class="product-card__badges">${badgeHtml}</div>
          <button type="button" class="wishlist-btn ${isSaved ? 'is-saved' : ''}" data-action="toggle-wishlist" data-id="${product.id}" aria-label="${t('saveWishlist')}">${isSaved ? '♥' : '♡'}</button>
          ${Data().renderProductVisual(product)}
        </div>
        <div class="product-card__body">
          <div class="product-card__meta">
            <span>${cat ? pick(cat.name) : ''}</span>
            <span class="product-card__rating">★ ${product.rating || 5}</span>
          </div>
          <h3 class="product-card__title" data-action="open-product" data-id="${product.id}">${escapeHtml(pick(product.name))}</h3>
          <div class="product-card__footer">
            <div class="price-stack">
              <span class="price-current">${formatPrice(product.price)}</span>
              ${hasOffer ? `<span class="price-old">${formatPrice(product.oldPrice)}</span>` : ''}
            </div>
            <button type="button" class="btn btn-primary btn-sm" data-action="quick-add" data-id="${product.id}" ${product.inStock ? '' : 'disabled style="opacity:0.5"'}>
              ${product.inStock ? t('addToCart') : t('outOfStock')}
            </button>
          </div>
        </div>
      </article>
    `;
  }

  /* ---------- 1. Landing Page ---------- */
  function renderHome(countdown) {
    const t = I18n().t;
    const pick = I18n().pick;
    const products = Data().products;
    const flashDeals = products.filter((p) => p.isFlashDeal || (p.oldPrice && Number(p.oldPrice) > Number(p.price))).slice(0, 4);
    const isAdminUser = Store().isAdmin();

    return `
      <section class="hero-section">
        <div class="container hero-grid">
          <div class="hero-primary">
            <div><span class="hero-pill">✦ ${t('heroPill')}</span></div>
            <div>
              <h1 class="hero-title">${t('heroTitle')}</h1>
              <p class="hero-desc">${t('heroDesc')}</p>
            </div>
            <div class="hero-actions">
              <a href="#catalog" class="btn hero-btn-light" data-route="catalog" data-cat="all">${t('heroCtaPrimary')}</a>
              ${isAdminUser
                ? `<a href="#admin" class="btn hero-btn-ghost" data-route="admin">⚡ ${t('adminPanelBtn')}</a>`
                : `<a href="#deals-section" class="btn hero-btn-ghost">${t('heroCtaDeals')}</a>`
              }
            </div>
          </div>

          <div class="hero-pillars">
            <a href="#catalog?cat=kitchen" class="pillar-card pillar-card--amber" data-route="catalog" data-cat="kitchen">
              <div>
                <span class="pillar-card__tag">${t('pillarKitchenTag')}</span>
                <h2>${t('pillarKitchenTitle')}</h2>
                <p>${t('pillarKitchenDesc')}</p>
                <strong style="color:var(--accent-amber);font-size:0.86rem">${t('exploreNow')}</strong>
              </div>
              <div class="pillar-card__art">${Data().getCategoryArtSvg('pan')}</div>
            </a>

            <a href="#catalog?cat=electronics" class="pillar-card pillar-card--tech" data-route="catalog" data-cat="electronics">
              <div>
                <span class="pillar-card__tag">${t('pillarTechTag')}</span>
                <h2>${t('pillarTechTitle')}</h2>
                <p>${t('pillarTechDesc')}</p>
                <strong style="color:var(--accent-tech);font-size:0.86rem">${t('exploreNow')}</strong>
              </div>
              <div class="pillar-card__art">${Data().getCategoryArtSvg('headphones')}</div>
            </a>
          </div>
        </div>
      </section>

      <section class="section-block">
        <div class="container">
          <div class="section-head">
            <div>
              <h2 class="section-head__title">${t('catsTitle')}</h2>
              <p class="section-head__sub">${t('catsSub')}</p>
            </div>
          </div>
          <div class="categories-grid">
            ${Data().categories.map((cat) => `
              <a href="#catalog?cat=${cat.id}" class="cat-card" data-route="catalog" data-cat="${cat.id}">
                <div class="cat-card__visual">${Data().getCategoryArtSvg(cat.art)}</div>
                <span class="cat-card__name">${pick(cat.name)}</span>
                <span class="cat-card__count">${Data().getCategoryCount(cat.id)} ${t('productCountUnit')}</span>
              </a>
            `).join('')}
          </div>
        </div>
      </section>

      ${flashDeals.length ? `
        <section class="section-block" id="deals-section">
          <div class="container">
            <div class="deals-banner">
              <div class="deals-banner__top">
                <div>
                  <span class="deals-badge">⏱ ${t('dealsBadge')}</span>
                  <h2 class="section-head__title">${t('dealsTitle')}</h2>
                  <p class="section-head__sub">${t('dealsSub')}</p>
                </div>
                <div class="countdown-box">
                  <div class="countdown-unit"><strong id="cd-hrs">${countdown.hrs}</strong><span>${t('hrs')}</span></div>
                  <div class="countdown-unit"><strong id="cd-min">${countdown.min}</strong><span>${t('min')}</span></div>
                  <div class="countdown-unit"><strong id="cd-sec">${countdown.sec}</strong><span>${t('sec')}</span></div>
                </div>
              </div>
              <div class="products-grid">${flashDeals.map(renderProductCard).join('')}</div>
            </div>
          </div>
        </section>
      ` : ''}

      <section class="section-block" id="latest-section">
        <div class="container">
          <div class="section-head">
            <div>
              <h2 class="section-head__title">${t('bestSellersTitle')}</h2>
              <p class="section-head__sub">${t('bestSellersSub')}</p>
            </div>
            <a href="#catalog" class="btn btn-outline btn-sm" data-route="catalog" data-cat="all">${t('viewAll')}</a>
          </div>
          ${products.length
            ? `<div class="products-grid">${products.slice(0, 8).map(renderProductCard).join('')}</div>`
            : `<div class="empty-store-box">
                <h3 style="margin:0;font-size:1.25rem">${t('emptyStoreTitle')}</h3>
                <p style="margin:0;color:var(--text-secondary);max-width:48ch">${isAdminUser ? t('emptyStoreAdminDesc') : t('emptyStoreUserDesc')}</p>
                ${isAdminUser ? `<a href="#admin" class="btn btn-primary" data-route="admin">⚡ ${t('openAdminAdd')}</a>` : ''}
              </div>`
          }
        </div>
      </section>

      <section class="section-block">
        <div class="container">
          <div class="section-head">
            <div>
              <h2 class="section-head__title">${t('reviewsTitle')}</h2>
              <p class="section-head__sub">${t('reviewsSub')}</p>
            </div>
          </div>
          <div class="reviews-grid">
            ${Data().reviews.map((rev) => `
              <article class="review-card">
                <div class="review-card__stars">${'★'.repeat(rev.rating)}</div>
                <p class="review-card__text">"${escapeHtml(pick(rev.text))}"</p>
                <div class="review-card__author">
                  <div>
                    <strong>${escapeHtml(pick(rev.name))}</strong>
                    <div style="color:var(--text-muted);font-size:0.78rem">${escapeHtml(pick(rev.product))}</div>
                  </div>
                  <span class="review-verified">✓ ${t('verifiedBuyer')}</span>
                </div>
              </article>
            `).join('')}
          </div>
        </div>
      </section>
    `;
  }

  /* ---------- 2. Catalog ---------- */
  function renderCatalog(filters) {
    const t = I18n().t;
    const pick = I18n().pick;
    const all = Data().products;

    const filtered = all.filter((p) => {
      if (filters.cat !== 'all' && p.category !== filters.cat) return false;
      if (Number(p.price) > filters.maxPrice) return false;
      if ((p.rating || 5) < filters.minRating) return false;
      if (filters.inStockOnly && !p.inStock) return false;
      if (filters.search) {
        const q = filters.search.toLowerCase();
        const text = `${pick(p.name)} ${p.name?.en || ''} ${p.name?.ar || ''} ${pick(p.desc)}`.toLowerCase();
        if (!text.includes(q)) return false;
      }
      return true;
    });

    filtered.sort((a, b) => {
      if (filters.sort === 'price-asc') return Number(a.price) - Number(b.price);
      if (filters.sort === 'price-desc') return Number(b.price) - Number(a.price);
      if (filters.sort === 'rating') return (b.rating || 5) - (a.rating || 5);
      return (b.createdAtMs || 0) - (a.createdAtMs || 0);
    });

    return `
      <div class="container catalog-layout">
        <aside class="filters-panel ${filters.mobileOpen ? 'is-open' : ''}">
          <div style="display:flex;justify-content:space-between;align-items:center">
            <h2 style="margin:0;font-size:1.02rem">${t('filtersTitle')}</h2>
            <button type="button" class="link-btn" style="font-size:0.82rem;color:var(--accent-amber);font-weight:700" data-action="reset-filters">${t('clearFilters')}</button>
          </div>
          <div class="filter-group">
            <h3>${t('filterCategory')}</h3>
            <div class="filter-list">
              <label class="filter-check"><input type="radio" name="filter-cat" value="all" ${filters.cat === 'all' ? 'checked' : ''} /><span>${t('navAll')}</span></label>
              ${Data().categories.map((c) => `
                <label class="filter-check"><input type="radio" name="filter-cat" value="${c.id}" ${filters.cat === c.id ? 'checked' : ''} /><span>${pick(c.name)} (${Data().getCategoryCount(c.id)})</span></label>
              `).join('')}
            </div>
          </div>
          <div class="filter-group">
            <h3>${t('filterPrice')}: <strong id="price-range-val">${formatPrice(filters.maxPrice)}</strong></h3>
            <input type="range" id="filter-max-price" min="50" max="5000" step="50" value="${filters.maxPrice}" style="width:100%;accent-color:var(--brand-primary)" />
          </div>
          <div class="filter-group">
            <h3>${t('filterAvailability')}</h3>
            <label class="filter-check"><input type="checkbox" id="filter-instock" ${filters.inStockOnly ? 'checked' : ''} /><span>${t('inStockOnly')}</span></label>
          </div>
        </aside>

        <div>
          <div class="catalog-toolbar">
            <div style="display:flex;align-items:center;gap:0.75rem;flex-wrap:wrap">
              <button type="button" class="btn btn-outline btn-sm mobile-filter-trigger" data-action="toggle-mobile-filters">${t('toggleFilters')}</button>
              <strong>${t('catalogTitle')}</strong>
              <span style="color:var(--text-muted);font-size:0.86rem">(${filtered.length} ${t('resultsCount')})</span>
            </div>
            <div style="display:flex;align-items:center;gap:0.5rem">
              <label for="catalog-sort" style="font-size:0.85rem;color:var(--text-muted)">${t('sortBy')}:</label>
              <select id="catalog-sort" class="select-input">
                <option value="featured" ${filters.sort === 'featured' ? 'selected' : ''}>${t('sortFeatured')}</option>
                <option value="price-asc" ${filters.sort === 'price-asc' ? 'selected' : ''}>${t('sortPriceAsc')}</option>
                <option value="price-desc" ${filters.sort === 'price-desc' ? 'selected' : ''}>${t('sortPriceDesc')}</option>
                <option value="rating" ${filters.sort === 'rating' ? 'selected' : ''}>${t('sortRating')}</option>
              </select>
            </div>
          </div>

          ${filtered.length
            ? `<div class="products-grid" style="grid-template-columns:repeat(auto-fill,minmax(230px,1fr))">${filtered.map(renderProductCard).join('')}</div>`
            : `<div class="empty-store-box">
                <p style="margin:0;color:var(--text-secondary)">${t('noResults')}</p>
                ${Store().isAdmin() && !all.length ? `<a href="#admin" class="btn btn-primary" data-route="admin">⚡ ${t('openAdminAdd')}</a>` : `<button type="button" class="btn btn-outline" data-action="reset-filters">${t('clearFilters')}</button>`}
              </div>`
          }
        </div>
      </div>
    `;
  }

  /* ---------- 3. Product Details ---------- */
  function renderProductDetail(productId, uiState) {
    const t = I18n().t;
    const pick = I18n().pick;
    const p = Data().getProductById(productId);
    if (!p) {
      return `<div class="container" style="padding-block:3rem"><div class="empty-store-box"><p>${t('noResults')}</p><a href="#catalog" class="btn btn-primary" data-route="catalog" data-cat="all">${t('browseStore')}</a></div></div>`;
    }
    const cat = Data().categories.find((c) => c.id === p.category);
    const variants = Array.isArray(p.variants) && p.variants.length ? p.variants : [{ ar: 'قياسي', en: 'Standard' }];
    const activeVariantIdx = uiState.variantIdx || 0;
    const qty = uiState.qty || 1;
    const isSaved = Store().getState().wishlist.includes(p.id);
    const hasOffer = p.oldPrice && Number(p.oldPrice) > Number(p.price);

    return `
      <div class="container" style="padding-block:1.75rem">
        <nav class="breadcrumbs">
          <a href="#home" data-route="home">${t('navHome')}</a><span>/</span>
          <a href="#catalog?cat=${p.category}" data-route="catalog" data-cat="${p.category}">${cat ? pick(cat.name) : ''}</a><span>/</span>
          <span style="color:var(--text-primary);font-weight:600">${escapeHtml(pick(p.name))}</span>
        </nav>

        <div class="pdp-grid">
          <div class="pdp-gallery">
            <div class="pdp-main-visual">${Data().renderProductVisual(p)}</div>
          </div>

          <div class="pdp-info">
            <div style="display:flex;justify-content:space-between;align-items:center">
              <span class="badge-chip ${p.inStock ? 'badge-chip--new' : 'badge-chip--stock-out'}">${p.inStock ? t('inStock') : t('outOfStock')}</span>
              <span class="product-card__rating">★ ${p.rating || 5}</span>
            </div>
            <h1 class="pdp-title">${escapeHtml(pick(p.name))}</h1>
            <div style="display:flex;align-items:baseline;gap:0.85rem">
              <span class="pdp-price">${formatPrice(p.price)}</span>
              ${hasOffer ? `<span class="price-old" style="font-size:1rem">${formatPrice(p.oldPrice)}</span>` : ''}
            </div>
            <p style="margin:0;color:var(--text-secondary)">${escapeHtml(pick(p.desc))}</p>

            <div>
              <div style="font-size:0.85rem;font-weight:700;margin-bottom:0.45rem">${t('pdpVariant')}:</div>
              <div class="variant-row">
                ${variants.map((v, idx) => `
                  <button type="button" class="variant-btn ${activeVariantIdx === idx ? 'is-active' : ''}" data-action="pdp-variant" data-idx="${idx}">${escapeHtml(pick(v))}</button>
                `).join('')}
              </div>
            </div>

            <div style="display:flex;align-items:center;gap:0.85rem;flex-wrap:wrap">
              <div class="qty-stepper"><button type="button" data-action="pdp-qty" data-delta="-1">−</button><span>${qty}</span><button type="button" data-action="pdp-qty" data-delta="1">+</button></div>
              <button type="button" class="btn btn-primary" style="flex:1" data-action="pdp-add-cart" data-id="${p.id}" ${p.inStock ? '' : 'disabled'}>${p.inStock ? t('addToCart') : t('outOfStock')}</button>
              <button type="button" class="btn btn-outline" data-action="toggle-wishlist" data-id="${p.id}">${isSaved ? '♥ ' + t('savedWishlist') : '♡ ' + t('saveWishlist')}</button>
            </div>
          </div>
        </div>
      </div>
    `;
  }

  /* ---------- 4. Cart & Checkout ---------- */
  function renderCartItemsHtml() {
    const t = I18n().t;
    const pick = I18n().pick;
    const state = Store().getState();
    if (!state.cart.length) {
      return `<div style="text-align:center;padding:2rem"><p style="color:var(--text-secondary)">${t('cartEmpty')}</p><a href="#catalog" class="btn btn-primary" data-route="catalog" data-cat="all" data-action="close-drawer">${t('browseStore')}</a></div>`;
    }
    return state.cart.map((item, idx) => {
      const p = Data().getProductById(item.productId);
      if (!p) return '';
      return `
        <div class="cart-item">
          <div class="cart-item__thumb">${Data().renderProductVisual(p)}</div>
          <div style="min-width:0">
            <div style="font-weight:700;font-size:0.9rem;white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${escapeHtml(pick(p.name))}</div>
            <div style="font-weight:700;color:var(--brand-primary);font-size:0.86rem;margin-top:0.2rem">${formatPrice(p.price * item.qty)}</div>
          </div>
          <div style="display:flex;flex-direction:column;align-items:flex-end;gap:0.35rem">
            <div class="qty-stepper"><button type="button" data-action="cart-qty" data-idx="${idx}" data-delta="-1">−</button><span>${item.qty}</span><button type="button" data-action="cart-qty" data-idx="${idx}" data-delta="1">+</button></div>
            <button type="button" class="link-btn" style="font-size:0.75rem;color:var(--danger)" data-action="cart-remove" data-idx="${idx}">✕</button>
          </div>
        </div>
      `;
    }).join('');
  }

  function renderSummaryBlock(includeCoupon = true) {
    const t = I18n().t;
    const state = Store().getState();
    const totals = Store().computeTotals();
    return `
      ${includeCoupon ? `
        <form class="coupon-form" style="display:flex;gap:0.5rem;margin-bottom:0.9rem">
          <input type="text" class="text-input coupon-input" style="flex:1" placeholder="${t('couponPlaceholder')}" value="${state.coupon ? state.coupon.code : ''}" />
          <button type="submit" class="btn btn-ghost btn-sm">${t('applyCoupon')}</button>
        </form>
      ` : ''}
      <div class="summary-line"><span>${t('subtotal')}</span><span>${formatPrice(totals.subtotal)}</span></div>
      ${totals.discount > 0 ? `<div class="summary-line" style="color:var(--success)"><span>${t('discount')} (${state.coupon.code})</span><span>−${formatPrice(totals.discount)}</span></div>` : ''}
      <div class="summary-line"><span>${t('vat')}</span><span>${formatPrice(totals.vat)}</span></div>
      <div class="summary-line"><span>${t('shipping')}</span><span>${totals.shipping === 0 && totals.subtotal > 0 ? t('freeShipping') : formatPrice(totals.shipping)}</span></div>
      <div class="summary-line summary-line--total"><span>${t('total')}</span><span style="color:var(--brand-primary)">${formatPrice(totals.total)}</span></div>
    `;
  }

  function renderCartDrawer() {
    const t = I18n().t;
    const body = document.getElementById('cart-drawer-body');
    const footer = document.getElementById('cart-drawer-footer');
    const badge = document.getElementById('header-cart-count');
    const totals = Store().computeTotals();
    if (badge) badge.textContent = String(totals.count);
    if (body) body.innerHTML = renderCartItemsHtml();
    if (footer) {
      footer.innerHTML = Store().getState().cart.length
        ? `${renderSummaryBlock(true)}<div style="display:grid;gap:0.5rem;margin-top:0.85rem"><a href="#checkout" class="btn btn-primary" data-route="checkout" data-action="close-drawer">${t('proceedCheckout')}</a><a href="#cart" class="btn btn-outline btn-sm" data-route="cart" data-action="close-drawer">${t('viewFullCart')}</a></div>`
        : '';
    }
  }

  function renderCartPage() {
    const t = I18n().t;
    const state = Store().getState();
    return `
      <div class="container">
        <h1 style="margin:1.75rem 0 0.25rem;font-size:1.6rem">${t('cartTitle')}</h1>
        <div class="two-col-layout">
          <div class="surface-card" style="display:flex;flex-direction:column;gap:0.85rem">${renderCartItemsHtml()}</div>
          <div class="surface-card">
            ${state.cart.length ? `
              <div style="margin-bottom:1rem">
                <strong style="display:block;margin-bottom:0.5rem;font-size:0.9rem">${t('stepShipping')}</strong>
                <label class="choice-card ${state.shippingMethod === 'standard' ? 'is-selected' : ''}" style="margin-bottom:0.5rem"><input type="radio" name="cart-ship" value="standard" ${state.shippingMethod === 'standard' ? 'checked' : ''} /><span>${t('shippingStd')}</span></label>
                <label class="choice-card ${state.shippingMethod === 'express' ? 'is-selected' : ''}"><input type="radio" name="cart-ship" value="express" ${state.shippingMethod === 'express' ? 'checked' : ''} /><span>${t('shippingExp')} (+29 ${t('currency')})</span></label>
              </div>
              ${renderSummaryBlock(true)}
              <a href="#checkout" class="btn btn-primary" style="width:100%;margin-top:1rem" data-route="checkout">${t('proceedCheckout')}</a>
            ` : `<p style="margin:0;color:var(--text-muted)">${t('cartEmpty')}</p>`}
          </div>
        </div>
      </div>
    `;
  }

  function renderCheckout(checkoutState) {
    const t = I18n().t;
    const state = Store().getState();

    if (checkoutState.completedOrder) {
      return `
        <div class="container" style="padding-block:3rem;max-width:620px">
          <div class="surface-card" style="text-align:center;padding:2.5rem 1.5rem">
            <div style="width:62px;height:62px;border-radius:50%;background:var(--success-soft);color:var(--success);display:grid;place-items:center;font-size:1.7rem;margin:0 auto 1rem">✓</div>
            <h1 style="margin:0 0 0.5rem">${t('orderSuccessTitle')}</h1>
            <p style="color:var(--text-secondary);margin:0 0 1.25rem">${t('orderNumber')} <strong>${checkoutState.completedOrder.id}</strong> — ${t('orderSuccessDesc')}</p>
            <div style="display:flex;gap:0.75rem;justify-content:center;flex-wrap:wrap">
              <a href="#account" class="btn btn-primary" data-route="account">${t('trackOrderBtn')}</a>
              <a href="#home" class="btn btn-outline" data-route="home">${t('continueShopping')}</a>
            </div>
          </div>
        </div>
      `;
    }

    if (!state.cart.length) {
      return `<div class="container" style="padding-block:3rem"><div class="surface-card" style="text-align:center"><p>${t('cartEmpty')}</p><a href="#catalog" class="btn btn-primary" data-route="catalog" data-cat="all">${t('browseStore')}</a></div></div>`;
    }

    const defAddr = state.addresses[0] || { fullName: state.user?.name || '', phone: '', city: '', district: '' };
    const addr = checkoutState.address || { ...defAddr };

    return `
      <div class="container">
        <h1 style="margin:1.75rem 0 1rem;font-size:1.6rem">${t('checkoutTitle')}</h1>
        <div class="stepper-bar">
          <div class="step-pill ${checkoutState.step === 1 ? 'is-active' : checkoutState.step > 1 ? 'is-done' : ''}">${t('stepAddress')}</div>
          <div class="step-pill ${checkoutState.step === 2 ? 'is-active' : checkoutState.step > 2 ? 'is-done' : ''}">${t('stepShipping')}</div>
          <div class="step-pill ${checkoutState.step === 3 ? 'is-active' : ''}">${t('stepPayment')}</div>
        </div>

        <div class="two-col-layout">
          <div class="surface-card">
            ${checkoutState.step === 1 ? `
              <form id="checkout-step1-form" class="form-grid">
                <div class="form-field"><label>${t('fullName')}</label><input required name="fullName" class="text-input" value="${escapeHtml(addr.fullName)}" /></div>
                <div class="form-field"><label>${t('phone')}</label><input required name="phone" class="text-input" value="${escapeHtml(addr.phone)}" /></div>
                <div class="form-field"><label>${t('city')}</label><input required name="city" class="text-input" value="${escapeHtml(addr.city)}" /></div>
                <div class="form-field"><label>${t('district')}</label><input required name="district" class="text-input" value="${escapeHtml(addr.district)}" /></div>
                <div class="form-field form-field--full"><button type="submit" class="btn btn-primary">${t('stepShipping')} →</button></div>
              </form>
            ` : ''}

            ${checkoutState.step === 2 ? `
              <div style="display:flex;flex-direction:column;gap:0.75rem">
                <label class="choice-card ${state.shippingMethod === 'standard' ? 'is-selected' : ''}"><input type="radio" name="co-ship" value="standard" ${state.shippingMethod === 'standard' ? 'checked' : ''} /><div><strong>${t('shippingStd')}</strong></div></label>
                <label class="choice-card ${state.shippingMethod === 'express' ? 'is-selected' : ''}"><input type="radio" name="co-ship" value="express" ${state.shippingMethod === 'express' ? 'checked' : ''} /><div><strong>${t('shippingExp')} (+29 ${t('currency')})</strong></div></label>
                <div style="display:flex;gap:0.6rem"><button type="button" class="btn btn-outline" data-action="co-prev">←</button><button type="button" class="btn btn-primary" style="flex:1" data-action="co-next">${t('stepPayment')} →</button></div>
              </div>
            ` : ''}

            ${checkoutState.step === 3 ? `
              <form id="checkout-step3-form" style="display:flex;flex-direction:column;gap:0.75rem">
                <label class="choice-card ${checkoutState.payment === 'cod' ? 'is-selected' : ''}"><input type="radio" name="co-pay" value="cod" ${checkoutState.payment === 'cod' ? 'checked' : ''} /><strong>${t('payCod')}</strong></label>
                <label class="choice-card ${checkoutState.payment === 'card' ? 'is-selected' : ''}"><input type="radio" name="co-pay" value="card" ${checkoutState.payment === 'card' ? 'checked' : ''} /><strong>${t('payCard')}</strong></label>
                <label class="choice-card ${checkoutState.payment === 'wallet' ? 'is-selected' : ''}"><input type="radio" name="co-pay" value="wallet" ${checkoutState.payment === 'wallet' ? 'checked' : ''} /><strong>${t('payWallet')}</strong></label>
                <div style="display:flex;gap:0.6rem"><button type="button" class="btn btn-outline" data-action="co-prev">←</button><button type="submit" class="btn btn-amber" style="flex:1">${t('placeOrder')}</button></div>
              </form>
            ` : ''}
          </div>
          <div class="surface-card">
            <h3 style="margin:0 0 0.85rem">${t('cartTitle')} (${Store().computeTotals().count})</h3>
            ${renderSummaryBlock(false)}
          </div>
        </div>
      </div>
    `;
  }

  /* ---------- 5. Customer Account ---------- */
  function renderAccount(accountState) {
    const t = I18n().t;
    const state = Store().getState();
    const activeTab = accountState.tab || 'orders';
    const stages = [t('statusConfirmed'), t('statusPreparing'), t('statusShipping'), t('statusDelivered')];
    const wishlistProducts = Data().products.filter((p) => state.wishlist.includes(p.id));

    return `
      <div class="container" style="padding-block:2rem">
        <div class="surface-card" style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:1rem;margin-bottom:1.25rem">
          <div>
            <h1 style="margin:0;font-size:1.4rem">${escapeHtml(state.user.name)}</h1>
            <span style="color:var(--text-muted);font-size:0.88rem">${escapeHtml(state.user.email)} ✓</span>
          </div>
          <div style="display:flex;gap:0.5rem">
            ${Store().isAdmin() ? `<a href="#admin" class="btn btn-tech btn-sm" data-route="admin">⚡ ${t('adminPanelBtn')}</a>` : ''}
            <button type="button" class="btn btn-outline btn-sm" data-action="logout">${t('signOut')}</button>
          </div>
        </div>

        <div class="account-tabs">
          <button type="button" class="btn ${activeTab === 'orders' ? 'btn-primary' : 'btn-ghost'}" data-action="acc-tab" data-tab="orders">${t('tabOrders')} (${state.orders.length})</button>
          <button type="button" class="btn ${activeTab === 'addresses' ? 'btn-primary' : 'btn-ghost'}" data-action="acc-tab" data-tab="addresses">${t('tabAddresses')} (${state.addresses.length})</button>
          <button type="button" class="btn ${activeTab === 'wishlist' ? 'btn-primary' : 'btn-ghost'}" data-action="acc-tab" data-tab="wishlist">${t('tabWishlist')} (${wishlistProducts.length})</button>
        </div>

        ${activeTab === 'orders' ? `
          <div style="display:flex;flex-direction:column;gap:1rem">
            ${state.orders.length ? state.orders.map((ord) => `
              <div class="surface-card">
                <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:0.5rem">
                  <strong>${t('orderNumber')} ${ord.id}</strong>
                  <span style="color:var(--text-muted);font-size:0.86rem">${ord.date || ''} • ${escapeHtml(ord.addressSummary || '')}</span>
                  <strong style="color:var(--brand-primary)">${formatPrice(ord.total)}</strong>
                </div>
                <div class="order-timeline">
                  ${stages.map((label, idx) => `<div class="timeline-step ${idx + 1 <= (ord.stage || 1) ? 'is-reached' : ''}">${label}</div>`).join('')}
                </div>
              </div>
            `).join('') : `<div class="surface-card"><p style="margin:0;color:var(--text-muted)">لا توجد طلبات مسجلة حتى الآن.</p></div>`}
          </div>
        ` : ''}

        ${activeTab === 'addresses' ? `
          <div class="two-col-layout" style="padding-block:0">
            <div style="display:flex;flex-direction:column;gap:0.85rem">
              ${state.addresses.map((a) => `
                <div class="surface-card"><strong>${escapeHtml(a.fullName)} — ${escapeHtml(a.city)}</strong><div style="color:var(--text-secondary);font-size:0.9rem">${escapeHtml(a.district)} • ${escapeHtml(a.phone)}</div></div>
              `).join('')}
            </div>
            <form id="add-address-form" class="surface-card" style="display:flex;flex-direction:column;gap:0.75rem">
              <h3 style="margin:0">${t('addAddress')}</h3>
              <input required name="fullName" class="text-input" placeholder="${t('fullName')}" />
              <input required name="phone" class="text-input" placeholder="${t('phone')}" />
              <input required name="city" class="text-input" placeholder="${t('city')}" />
              <input required name="district" class="text-input" placeholder="${t('district')}" />
              <button type="submit" class="btn btn-primary">${t('addAddress')}</button>
            </form>
          </div>
        ` : ''}

        ${activeTab === 'wishlist' ? `
          ${wishlistProducts.length ? `<div class="products-grid">${wishlistProducts.map(renderProductCard).join('')}</div>` : `<div class="surface-card"><p style="margin:0;color:var(--text-muted)">المفضلة فارغة.</p></div>`}
        ` : ''}
      </div>
    `;
  }

  /* ---------- 6. EXCLUSIVE ADMIN DASHBOARD & MINI POS (m91570001@gmail.com ONLY) ---------- */
  function renderAdminDashboard(adminState) {
    if (!Store().isAdmin()) {
      return `
        <div class="container" style="padding-block:3rem;max-width:520px">
          <div class="surface-card" style="text-align:center">
            <h2 style="color:var(--danger);margin-top:0">صلاحية غير مصرح بها</h2>
            <p style="color:var(--text-secondary)">لوحة التحكم مخصصة لحساب الإدارة فقط (m91570001@gmail.com).</p>
            <a href="#home" class="btn btn-primary" data-route="home">العودة للمتجر</a>
          </div>
        </div>
      `;
    }

    const tab = adminState.tab || 'overview';
    const allOrders = adminState.orders || [];
    const allUsers = adminState.users || [];
    const products = Data().products;
    const coupons = Object.values(Data().promoCodes || {});

    const totalRevenue = allOrders.reduce((s, o) => s + Number(o.total || 0), 0);
    const posRevenue = allOrders.filter((o) => o.channel === 'pos').reduce((s, o) => s + Number(o.total || 0), 0);

    // Compute POS Cart totals
    const posSubtotal = adminState.posCart.reduce((s, item) => {
      const p = Data().getProductById(item.productId);
      return s + (p ? Number(p.price) * item.qty : 0);
    }, 0);
    let posDiscount = 0;
    if (adminState.posCoupon && Data().promoCodes[adminState.posCoupon]) {
      const cp = Data().promoCodes[adminState.posCoupon];
      if (cp.active !== false) {
        posDiscount = cp.type === 'percent' ? (posSubtotal * Number(cp.value)) / 100 : Math.min(posSubtotal, Number(cp.value));
      }
    }
    const posAfterDisc = Math.max(0, posSubtotal - posDiscount);
    const posVat = posAfterDisc * 0.15;
    const posTotal = posAfterDisc + posVat;

    const editingProduct = adminState.editingProductId ? Data().getProductById(adminState.editingProductId) : null;

    return `
      <div class="container admin-shell">
        <aside class="admin-sidebar">
          <div style="padding:0.5rem 0.65rem 0.85rem;border-bottom:1px solid var(--border-subtle);margin-bottom:0.35rem">
            <strong style="display:block;font-size:1rem">لوحة تحكم الإدارة</strong>
            <small style="color:var(--brand-primary);font-weight:700">${escapeHtml(Store().getState().user.email)}</small>
          </div>
          <button type="button" class="admin-nav-btn ${tab === 'overview' ? 'is-active' : ''}" data-action="admin-tab" data-tab="overview"><span>📊 المبيعات والملخص</span></button>
          <button type="button" class="admin-nav-btn ${tab === 'orders' ? 'is-active' : ''}" data-action="admin-tab" data-tab="orders"><span>📦 طلبات العملاء</span><span>${allOrders.length}</span></button>
          <button type="button" class="admin-nav-btn ${tab === 'pos' ? 'is-active' : ''}" data-action="admin-tab" data-tab="pos"><span>🧾 نظام الكاشير POS</span></button>
          <button type="button" class="admin-nav-btn ${tab === 'products' ? 'is-active' : ''}" data-action="admin-tab" data-tab="products"><span>🛍 المنتجات والعروض</span><span>${products.length}</span></button>
          <button type="button" class="admin-nav-btn ${tab === 'coupons' ? 'is-active' : ''}" data-action="admin-tab" data-tab="coupons"><span>🏷 أكواد الخصم</span><span>${coupons.length}</span></button>
          <button type="button" class="admin-nav-btn ${tab === 'customers' ? 'is-active' : ''}" data-action="admin-tab" data-tab="customers"><span>👥 الإيميلات والمشتريات</span><span>${allUsers.length}</span></button>
          <button type="button" class="btn btn-outline btn-sm" style="margin-top:0.65rem" data-action="admin-refresh">↻ تحديث البيانات</button>
        </aside>

        <div>
          ${tab === 'overview' ? `
            <div class="kpi-grid">
              <div class="kpi-card"><div class="kpi-card__label">إجمالي المبيعات</div><div class="kpi-card__val">${formatPrice(totalRevenue)}</div></div>
              <div class="kpi-card"><div class="kpi-card__label">إجمالي الطلبات</div><div class="kpi-card__val">${allOrders.length}</div></div>
              <div class="kpi-card"><div class="kpi-card__label">مبيعات الكاشير POS</div><div class="kpi-card__val">${formatPrice(posRevenue)}</div></div>
              <div class="kpi-card"><div class="kpi-card__label">الإيميلات المسجلة</div><div class="kpi-card__val">${allUsers.length}</div></div>
            </div>

            <div class="surface-card">
              <h2 style="margin:0 0 1rem;font-size:1.15rem">آخر الطلبات والمبيعات</h2>
              ${allOrders.length ? `
                <div class="data-table-wrap">
                  <table class="data-table">
                    <thead><tr><th>رقم الطلب</th><th>العميل / الإيميل</th><th>القناة</th><th>المشتريات</th><th>التاريخ</th><th>الإجمالي</th></tr></thead>
                    <tbody>
                      ${allOrders.slice(0, 10).map((o) => `
                        <tr>
                          <td><strong>${escapeHtml(o.id)}</strong></td>
                          <td>${escapeHtml(o.customerName || o.userName || '-')}<br><small style="color:var(--text-muted)">${escapeHtml(o.userEmail || '')}</small></td>
                          <td><span class="badge-chip ${o.channel === 'pos' ? 'badge-chip--sale' : 'badge-chip--new'}">${o.channel === 'pos' ? 'كاشير POS' : 'أونلاين'}</span></td>
                          <td>${(o.items || []).map((i) => `${escapeHtml(i.name || i.productId)} ×${i.qty}`).join('، ')}</td>
                          <td>${escapeHtml(o.date || '')}</td>
                          <td><strong>${formatPrice(o.total)}</strong></td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              ` : `<p style="color:var(--text-muted);margin:0">لا توجد مبيعات مسجلة بعد.</p>`}
            </div>
          ` : ''}

          ${tab === 'orders' ? `
            <div class="surface-card">
              <h2 style="margin:0 0 1rem;font-size:1.2rem">جميع طلبات العملاء (${allOrders.length})</h2>
              ${allOrders.length ? `
                <div class="data-table-wrap">
                  <table class="data-table">
                    <thead><tr><th>الطلب</th><th>العميل والعنوان</th><th>المنتجات</th><th>الدفع</th><th>الإجمالي</th><th>الحالة</th></tr></thead>
                    <tbody>
                      ${allOrders.map((o) => `
                        <tr>
                          <td><strong>${escapeHtml(o.id)}</strong><br><small style="color:var(--text-muted)">${escapeHtml(o.date || '')}</small></td>
                          <td><strong>${escapeHtml(o.customerName || o.userName || '')}</strong><br><small>${escapeHtml(o.userEmail || '')}</small><br><small style="color:var(--text-muted)">${escapeHtml(o.addressSummary || '')}</small></td>
                          <td>${(o.items || []).map((i) => `<div>${escapeHtml(i.name || i.productId)} × ${i.qty}</div>`).join('')}</td>
                          <td>${escapeHtml(o.payment || '')} (${o.channel === 'pos' ? 'POS' : 'Web'})</td>
                          <td><strong>${formatPrice(o.total)}</strong></td>
                          <td>
                            <select class="select-input" data-action="admin-order-stage" data-fid="${o.firestoreId}">
                              <option value="1" ${Number(o.stage) === 1 ? 'selected' : ''}>تم التأكيد</option>
                              <option value="2" ${Number(o.stage) === 2 ? 'selected' : ''}>قيد التجهيز</option>
                              <option value="3" ${Number(o.stage) === 3 ? 'selected' : ''}>في الطريق</option>
                              <option value="4" ${Number(o.stage) === 4 ? 'selected' : ''}>تم التوصيل</option>
                            </select>
                          </td>
                        </tr>
                      `).join('')}
                    </tbody>
                  </table>
                </div>
              ` : `<p style="color:var(--text-muted);margin:0">لا توجد طلبات حتى الآن.</p>`}
            </div>
          ` : ''}

          ${tab === 'pos' ? `
            <div class="pos-grid">
              <div class="surface-card">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:0.75rem;margin-bottom:1rem;flex-wrap:wrap">
                  <h2 style="margin:0;font-size:1.15rem">نظام الكاشير السريع (POS)</h2>
                  <input type="search" id="pos-search-input" class="text-input" style="max-width:240px" placeholder="ابحث عن منتج للكاشير..." value="${escapeHtml(adminState.posSearch || '')}" />
                </div>
                ${products.length ? `
                  <div class="pos-products">
                    ${products.filter((p) => {
                      const q = (adminState.posSearch || '').toLowerCase();
                      return !q || `${I18n().pick(p.name)} ${p.category}`.toLowerCase().includes(q);
                    }).map((p) => `
                      <button type="button" class="pos-tile" data-action="pos-add" data-id="${p.id}" ${p.inStock ? '' : 'disabled style="opacity:0.45"'}>
                        <div class="pos-tile__img">${Data().renderProductVisual(p)}</div>
                        <strong style="font-size:0.86rem;line-height:1.25">${escapeHtml(I18n().pick(p.name))}</strong>
                        <span style="color:var(--brand-primary);font-weight:800">${formatPrice(p.price)}</span>
                      </button>
                    `).join('')}
                  </div>
                ` : `<p style="color:var(--text-muted)">أضف منتجات أولاً من تبويب "المنتجات والعروض" لتظهر في شاشة الكاشير.</p>`}
              </div>

              <form id="pos-checkout-form" class="surface-card" style="display:flex;flex-direction:column;gap:0.85rem">
                <h3 style="margin:0">فاتورة البيع المباشر</h3>
                ${adminState.posCart.length ? adminState.posCart.map((item, idx) => {
                  const p = Data().getProductById(item.productId);
                  if (!p) return '';
                  return `
                    <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;padding-bottom:0.5rem;border-bottom:1px solid var(--border-subtle)">
                      <div style="min-width:0"><strong style="font-size:0.88rem">${escapeHtml(I18n().pick(p.name))}</strong><div style="font-size:0.78rem;color:var(--text-muted)">${formatPrice(p.price)}</div></div>
                      <div class="qty-stepper"><button type="button" data-action="pos-qty" data-idx="${idx}" data-delta="-1">−</button><span>${item.qty}</span><button type="button" data-action="pos-qty" data-idx="${idx}" data-delta="1">+</button></div>
                    </div>
                  `;
                }).join('') : `<p style="color:var(--text-muted);margin:0">اضغط على أي منتج لإضافته للفاتورة.</p>`}

                <div class="form-field"><label>اسم العميل (اختياري)</label><input name="customerName" class="text-input" placeholder="عميل كاشير مباشر" /></div>
                <div class="form-field"><label>كود خصم (اختياري)</label><input id="pos-coupon-input" class="text-input" placeholder="أدخل الكود" value="${escapeHtml(adminState.posCoupon || '')}" /></div>
                <div class="form-field">
                  <label>طريقة الدفع</label>
                  <select name="payment" class="select-input">
                    <option value="cash">نقدي (Cash)</option>
                    <option value="card">شبكة / مدى (Card)</option>
                  </select>
                </div>

                <div style="border-top:1px solid var(--border-subtle);padding-top:0.7rem">
                  <div class="summary-line"><span>المجموع</span><span>${formatPrice(posSubtotal)}</span></div>
                  ${posDiscount > 0 ? `<div class="summary-line" style="color:var(--success)"><span>الخصم</span><span>−${formatPrice(posDiscount)}</span></div>` : ''}
                  <div class="summary-line"><span>الضريبة 15%</span><span>${formatPrice(posVat)}</span></div>
                  <div class="summary-line summary-line--total"><span>الإجمالي</span><span>${formatPrice(posTotal)}</span></div>
                </div>

                <button type="submit" class="btn btn-primary" ${adminState.posCart.length ? '' : 'disabled'}>إتمام البيع وإصدار الفاتورة</button>
              </form>
            </div>
          ` : ''}

          ${tab === 'products' ? `
            <div style="display:flex;flex-direction:column;gap:1.25rem">
              <form id="admin-product-form" class="surface-card">
                <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:1rem">
                  <h2 style="margin:0;font-size:1.15rem">${editingProduct ? 'تعديل المنتج' : 'إضافة منتج جديد للمتجر'}</h2>
                  ${editingProduct ? `<button type="button" class="btn btn-ghost btn-sm" data-action="admin-cancel-edit">إلغاء التعديل</button>` : ''}
                </div>
                <div class="form-grid">
                  <div class="form-field"><label>اسم المنتج (بالعربية)</label><input required name="nameAr" class="text-input" value="${escapeHtml(editingProduct ? editingProduct.name?.ar : '')}" placeholder="مثال: زيت زيتون بكر 1 لتر" /></div>
                  <div class="form-field"><label>اسم المنتج (بالإنجليزية - اختياري)</label><input name="nameEn" class="text-input" value="${escapeHtml(editingProduct ? editingProduct.name?.en : '')}" placeholder="Extra Virgin Olive Oil" /></div>
                  <div class="form-field">
                    <label>القسم</label>
                    <select name="category" class="select-input">
                      ${Data().categories.map((c) => `<option value="${c.id}" ${editingProduct && editingProduct.category === c.id ? 'selected' : ''}>${c.name.ar}</option>`).join('')}
                    </select>
                  </div>
                  <div class="form-field"><label>السعر الحالي (ر.س)</label><input required type="number" step="0.01" min="0" name="price" class="text-input" value="${editingProduct ? editingProduct.price : ''}" /></div>
                  <div class="form-field"><label>السعر قبل العرض (اختياري لإضافة خصم)</label><input type="number" step="0.01" min="0" name="oldPrice" class="text-input" value="${editingProduct && editingProduct.oldPrice ? editingProduct.oldPrice : ''}" placeholder="اتركه فارغاً بدون عرض" /></div>
                  <div class="form-field"><label>الخيارات / المقاسات (مفصولة بفاصلة)</label><input name="variants" class="text-input" value="${escapeHtml(editingProduct && editingProduct.variants ? editingProduct.variants.map((v) => v.ar || v).join(', ') : 'قياسي')}" /></div>
                  <div class="form-field form-field--full"><label>الوصف</label><textarea name="desc" rows="2" class="text-input">${escapeHtml(editingProduct ? (editingProduct.desc?.ar || '') : '')}</textarea></div>
                  <div class="form-field"><label>رابط صورة المنتج (اختياري)</label><input name="imageUrl" class="text-input" value="${escapeHtml(editingProduct ? (editingProduct.imageUrl || '') : '')}" placeholder="https://..." /></div>
                  <div class="form-field"><label>أو ارفع صورة من جهازك</label><input type="file" id="admin-prod-image-file" accept="image/*" class="text-input" /></div>
                  <div class="form-field"><label class="filter-check"><input type="checkbox" name="isFlashDeal" ${editingProduct && editingProduct.isFlashDeal ? 'checked' : ''} /><span>تفعيل ضمن عروض اليوم (Flash Deal)</span></label></div>
                  <div class="form-field"><label class="filter-check"><input type="checkbox" name="inStock" ${!editingProduct || editingProduct.inStock ? 'checked' : ''} /><span>متوفر في المخزون</span></label></div>
                  <div class="form-field form-field--full"><button type="submit" class="btn btn-primary">${editingProduct ? 'حفظ التعديلات' : '+ إضافة المنتج إلى Firestore'}</button></div>
                </div>
              </form>

              <div class="surface-card">
                <h3 style="margin:0 0 1rem">المنتجات الحالية في المتجر (${products.length})</h3>
                ${products.length ? `
                  <div class="data-table-wrap">
                    <table class="data-table">
                      <thead><tr><th>المنتج</th><th>القسم</th><th>السعر / العرض</th><th>التوفر</th><th>إجراءات</th></tr></thead>
                      <tbody>
                        ${products.map((p) => `
                          <tr>
                            <td><strong>${escapeHtml(I18n().pick(p.name))}</strong></td>
                            <td>${escapeHtml(p.category)}</td>
                            <td><strong>${formatPrice(p.price)}</strong> ${p.oldPrice ? `<span class="price-old">${formatPrice(p.oldPrice)}</span>` : ''} ${p.isFlashDeal ? '<span class="badge-chip badge-chip--sale">عرض</span>' : ''}</td>
                            <td>${p.inStock ? 'متوفر' : 'نفد'}</td>
                            <td style="display:flex;gap:0.4rem;flex-wrap:wrap">
                              <button type="button" class="btn btn-ghost btn-sm" data-action="admin-edit-prod" data-id="${p.id}">تعديل / عرض</button>
                              <button type="button" class="btn btn-danger btn-sm" data-action="admin-del-prod" data-id="${p.id}">حذف</button>
                            </td>
                          </tr>
                        `).join('')}
                      </tbody>
                    </table>
                  </div>
                ` : `<p style="color:var(--text-muted);margin:0">لا توجد منتجات حالياً. أضف أول منتج من النموذج أعلاه.</p>`}
              </div>
            </div>
          ` : ''}

          ${tab === 'coupons' ? `
            <div class="two-col-layout" style="padding-block:0">
              <form id="admin-coupon-form" class="surface-card" style="display:flex;flex-direction:column;gap:0.85rem">
                <h2 style="margin:0;font-size:1.15rem">إنشاء كود خصم جديد</h2>
                <div class="form-field"><label>كود الخصم (بالإنجليزية)</label><input required name="code" class="text-input" placeholder="مثال: WAFRA20" /></div>
                <div class="form-field">
                  <label>نوع الخصم</label>
                  <select name="type" class="select-input">
                    <option value="percent">نسبة مئوية (%)</option>
                    <option value="fixed">مبلغ ثابت (ر.س)</option>
                  </select>
                </div>
                <div class="form-field"><label>قيمة الخصم</label><input required type="number" min="1" name="value" class="text-input" placeholder="15" /></div>
                <button type="submit" class="btn btn-primary">حفظ الكود</button>
              </form>

              <div class="surface-card">
                <h3 style="margin:0 0 1rem">أكواد الخصم الحالية (${coupons.length})</h3>
                ${coupons.length ? coupons.map((c) => `
                  <div style="display:flex;justify-content:space-between;align-items:center;padding:0.7rem 0;border-bottom:1px solid var(--border-subtle)">
                    <div>
                      <strong>${escapeHtml(c.code || c.id)}</strong>
                      <div style="font-size:0.82rem;color:var(--text-muted)">${c.type === 'percent' ? `${c.value}%` : formatPrice(c.value)} • ${c.active === false ? 'متوقف' : 'مفعل'}</div>
                    </div>
                    <div style="display:flex;gap:0.4rem">
                      <button type="button" class="btn btn-ghost btn-sm" data-action="admin-toggle-coupon" data-code="${c.id}" data-active="${c.active !== false}">${c.active === false ? 'تفعيل' : 'إيقاف'}</button>
                      <button type="button" class="btn btn-danger btn-sm" data-action="admin-del-coupon" data-code="${c.id}">حذف</button>
                    </div>
                  </div>
                `).join('') : `<p style="color:var(--text-muted);margin:0">لا توجد أكواد خصم بعد.</p>`}
              </div>
            </div>
          ` : ''}

          ${tab === 'customers' ? `
            <div class="surface-card">
              <h2 style="margin:0 0 1rem;font-size:1.2rem">الإيميلات المسجلة ومشترياتهم وتوقيتها (${allUsers.length})</h2>
              ${allUsers.length ? `
                <div class="data-table-wrap">
                  <table class="data-table">
                    <thead><tr><th>الإيميل والاسم</th><th>طريقة الدخول</th><th>آخر دخول</th><th>ماذا اشترى ومتى</th></tr></thead>
                    <tbody>
                      ${allUsers.map((u) => {
                        const userOrders = allOrders.filter((o) => o.userId === u.uid || (o.userEmail && o.userEmail === u.email));
                        return `
                          <tr>
                            <td><strong>${escapeHtml(u.email)}</strong><br><small style="color:var(--text-muted)">${escapeHtml(u.name || '')}</small></td>
                            <td>${escapeHtml(u.provider || 'email')}</td>
                            <td><small>${escapeHtml((u.lastLoginAt || '').slice(0, 16).replace('T', ' '))}</small></td>
                            <td>
                              ${userOrders.length ? userOrders.map((ord) => `
                                <div style="margin-bottom:0.45rem;padding-bottom:0.35rem;border-bottom:1px dashed var(--border-subtle)">
                                  <strong>${escapeHtml(ord.date || '')}</strong> (${formatPrice(ord.total)}):
                                  <span>${(ord.items || []).map((i) => `${escapeHtml(i.name || i.productId)} ×${i.qty}`).join('، ')}</span>
                                </div>
                              `).join('') : `<span style="color:var(--text-muted)">لم يشترِ بعد</span>`}
                            </td>
                          </tr>
                        `;
                      }).join('')}
                    </tbody>
                  </table>
                </div>
              ` : `<p style="color:var(--text-muted);margin:0">لا يوجد مستخدمون مسجلون بعد.</p>`}
            </div>
          ` : ''}
        </div>
      </div>
    `;
  }

  return {
    toast,
    renderAuthGate,
    renderHome,
    renderCatalog,
    renderProductDetail,
    renderCartDrawer,
    renderCartPage,
    renderCheckout,
    renderAccount,
    renderAdminDashboard,
    formatPrice,
    escapeHtml
  };
})();
