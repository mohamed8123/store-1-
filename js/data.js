/* ==========================================================================
   WAFRA (وَفْرة) — Store Categories, Empty Dynamic Catalog & Category SVG Icons
   All products & promo codes come live from Firestore (managed by Admin).
   ========================================================================== */

window.Wafra = window.Wafra || {};

window.Wafra.Data = (function () {
  const categories = [
    { id: 'grocery', name: { ar: 'البقالة الطازجة', en: 'Fresh Grocery' }, art: 'produce' },
    { id: 'pantry', name: { ar: 'المؤونة والقهوة', en: 'Pantry & Coffee' }, art: 'olive' },
    { id: 'kitchen', name: { ar: 'أدوات المطبخ', en: 'Kitchenware' }, art: 'pan' },
    { id: 'home', name: { ar: 'التنظيم والمنزل', en: 'Home Storage' }, art: 'jars' },
    { id: 'appliances', name: { ar: 'الأجهزة المنزلية', en: 'Home Appliances' }, art: 'airfryer' },
    { id: 'electronics', name: { ar: 'الإلكترونيات', en: 'Electronics' }, art: 'headphones' }
  ];

  /* Starts completely empty — populated only from Firestore by Admin */
  let products = [];
  let promoCodes = {};

  const reviews = [
    {
      name: { ar: 'تجربة توصيل موثقة', en: 'Verified Delivery' },
      product: { ar: 'البقالة والأجهزة المنزلية', en: 'Grocery & Homeware' },
      rating: 5,
      text: {
        ar: 'تنظيم واضح للأقسام، تتبع مباشر لحالة الطلب، وسرعة في التجهيز.',
        en: 'Clear department layout, live order status updates, and fast fulfillment.'
      }
    },
    {
      name: { ar: 'حماية الحسابات', en: 'Verified Accounts' },
      product: { ar: 'دخول موثق بالبريد', en: 'Email & Google Auth' },
      rating: 5,
      text: {
        ar: 'حفظ تلقائي للمفضلة والعناوين وسجل الطلبات لكل حساب مسجل.',
        en: 'Automatic sync of wishlist, addresses, and full order history per verified account.'
      }
    },
    {
      name: { ar: 'عروض وكوبونات مباشرة', en: 'Live Offers & Coupons' },
      product: { ar: 'تحديثات فورية', en: 'Real-time Updates' },
      rating: 5,
      text: {
        ar: 'أسعار شفافة وضريبة محسوبة تلقائياً مع تطبيق فوري لأكواد الخصم.',
        en: 'Transparent VAT calculation and instant promo code validation at checkout.'
      }
    }
  ];

  const policies = {
    returns: {
      title: { ar: 'سياسة الاسترجاع والاستبدال', en: 'Return & Exchange Policy' },
      body: {
        ar: 'يمكنك إرجاع أو استبدال الأدوات المنزلية والإلكترونيات خلال 14 يوماً بحالتها الأصلية، وللبقالة الطازجة استبدال فوري خلال 24 ساعة.',
        en: 'Homeware and electronics may be returned within 14 days in original condition. Fresh groceries are covered by 24-hour instant replacement.'
      }
    },
    shipping: {
      title: { ar: 'سياسة الشحن والتوصيل', en: 'Shipping & Delivery Policy' },
      body: {
        ar: '• التوصيل القياسي (خلال 24 ساعة): 18 ر.س ومجاني فوق 250 ر.س.\n• التوصيل السريع (خلال ساعتين): 29 ر.س.',
        en: '• Standard Delivery (24h): 18 SAR, free over 250 SAR.\n• Express Delivery (2h): 29 SAR.'
      }
    },
    privacy: {
      title: { ar: 'سياسة الخصوصية وحماية البيانات', en: 'Privacy & Data Protection' },
      body: {
        ar: 'تُحفظ بيانات الدخول والطلبات بأمان عبر Firebase Authentication و Cloud Firestore ولا تُشارك مع أي طرف خارجي.',
        en: 'Account and order records are secured via Firebase Authentication and Cloud Firestore and never shared externally.'
      }
    }
  };

  function getCategoryArtSvg(type, accentHex = '#0E6B4E') {
    const svgs = {
      produce: `<svg viewBox="0 0 120 100" fill="none"><rect x="20" y="45" width="80" height="40" rx="8" fill="#D9A066" stroke="#8B5A2B" stroke-width="2.5"/><circle cx="44" cy="36" r="12" fill="#E53E3E"/><circle cx="66" cy="32" r="14" fill="#38A169"/><circle cx="84" cy="38" r="10" fill="#ECC94B"/></svg>`,
      olive: `<svg viewBox="0 0 120 100" fill="none"><rect x="50" y="14" width="20" height="10" rx="3" fill="#D95D18"/><path d="M52 24h16l6 16v42a6 6 0 0 1-6 6H52a6 6 0 0 1-6-6V40l6-16Z" fill="#1D5B42"/><rect x="49" y="48" width="22" height="24" rx="4" fill="#F4F6F5"/></svg>`,
      pan: `<svg viewBox="0 0 120 100" fill="none"><ellipse cx="52" cy="54" rx="32" ry="20" fill="${accentHex}"/><ellipse cx="52" cy="50" rx="26" ry="15" fill="#1F2937"/><rect x="82" y="48" width="26" height="9" rx="4" fill="#111827"/></svg>`,
      jars: `<svg viewBox="0 0 120 100" fill="none"><rect x="24" y="38" width="32" height="44" rx="6" fill="rgba(14,107,78,0.18)" stroke="#0E6B4E" stroke-width="2.5"/><rect x="22" y="32" width="36" height="8" rx="3" fill="#C69F68"/><rect x="64" y="28" width="34" height="54" rx="6" fill="rgba(14,107,78,0.22)" stroke="#0E6B4E" stroke-width="2.5"/><rect x="62" y="22" width="38" height="8" rx="3" fill="#C69F68"/></svg>`,
      airfryer: `<svg viewBox="0 0 120 100" fill="none"><rect x="34" y="16" width="52" height="68" rx="14" fill="#1F2937"/><rect x="42" y="24" width="36" height="12" rx="4" fill="#374151"/><rect x="40" y="46" width="40" height="30" rx="8" fill="#111827" stroke="#4B5563" stroke-width="2"/></svg>`,
      headphones: `<svg viewBox="0 0 120 100" fill="none"><path d="M30 56v-6a30 30 0 0 1 60 0v6" stroke="#1E3A5F" stroke-width="8" stroke-linecap="round"/><rect x="22" y="50" width="16" height="28" rx="7" fill="#1E3A5F"/><rect x="82" y="50" width="16" height="28" rx="7" fill="#1E3A5F"/></svg>`
    };
    return svgs[type] || svgs.produce;
  }

  function renderProductVisual(product) {
    if (product && product.imageUrl) {
      return `<img src="${product.imageUrl}" alt="${window.Wafra.I18n.pick(product.name)}" loading="lazy" />`;
    }
    const cat = categories.find((c) => c.id === (product && product.category));
    return getCategoryArtSvg(cat ? cat.art : 'produce');
  }

  function getCategoryCount(catId) {
    return products.filter((p) => p.category === catId).length;
  }

  function getProductById(id) {
    return products.find((p) => p.id === id) || null;
  }

  function setProducts(list) {
    products = Array.isArray(list) ? list : [];
  }

  function setPromoCodes(map) {
    promoCodes = map && typeof map === 'object' ? map : {};
  }

  return {
    categories,
    get promoCodes() { return promoCodes; },
    get products() { return products; },
    reviews,
    policies,
    getCategoryArtSvg,
    renderProductVisual,
    getCategoryCount,
    getProductById,
    setProducts,
    setPromoCodes
  };
})();
