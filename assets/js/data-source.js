/* ==========================================================================
   ReGongches Data Source Adapter (assets/js/data-source.js)
   Isolates data reads so static window.RG_DATA can be swapped with
   WooCommerce Store API (/wp-json/wc/store/v1/products) during WP conversion.
   ========================================================================== */
(function (window) {
  'use strict';

  function sanitizeText(str, maxLen) {
    const clean = String(str == null ? '' : str).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
    return maxLen && clean.length > maxLen ? clean.slice(0, maxLen) : clean;
  }

  function sanitizeUrl(url) {
    const s = String(url == null ? '' : url).trim();
    if (!s || s.startsWith('//')) return '';
    if (/^[a-z][a-z0-9+.-]*:/i.test(s)) {
      if (/^https?:/i.test(s) || /^data:image\/(?:png|jpeg|jpg|webp|gif);/i.test(s)) return s;
      return '';
    }
    return s;
  }

  function sanitizeUrlArray(arr) {
    if (!Array.isArray(arr)) return arr;
    return arr.map((entry) => {
      if (typeof entry === 'string') return sanitizeUrl(entry);
      if (entry && typeof entry === 'object' && typeof entry.src === 'string') {
        const image = Object.assign({}, entry, { src: sanitizeUrl(entry.src) });
        if (entry.card_src) image.card_src = sanitizeUrl(entry.card_src);
        return image;
      }
      return entry;
    });
  }

  function sanitizeRecord(item) {
    if (!item || typeof item !== 'object') return item;
    const copy = Object.assign({}, item);
    ['image', 'img', 'heroImage', 'thumbnail', 'avatar', 'coverImage', 'portrait', 'photo'].forEach((k) => {
      if (typeof copy[k] === 'string') copy[k] = sanitizeUrl(copy[k]);
    });
    if (Array.isArray(copy.gallery)) copy.gallery = sanitizeUrlArray(copy.gallery);
    if (Array.isArray(copy.images)) copy.images = sanitizeUrlArray(copy.images);
    if (typeof copy.url === 'string') copy.url = sanitizeUrl(copy.url);
    return copy;
  }

  const _cache = {
    products: { ref: null, len: -1, list: [], byId: new Map(), bySlug: new Map() },
    artisans: { ref: null, len: -1, list: [], byId: new Map() },
    regions: { ref: null, len: -1, list: [], byId: new Map() },
    reviews: { ref: null, len: -1, list: [], byProduct: new Map() },
    journal: { ref: null, len: -1, list: [], byId: new Map() }
  };

  function syncProductCache() {
    const raw = (window.RG_DATA && window.RG_DATA.products) || [];
    if (!Array.isArray(raw)) return _cache.products;
    if (_cache.products.ref === raw && _cache.products.len === raw.length) return _cache.products;
    const list = raw.map(sanitizeRecord);
    const byId = new Map();
    const bySlug = new Map();
    for (let i = 0; i < list.length; i++) {
      const p = list[i];
      if (p && p.id != null) byId.set(String(p.id), p);
      if (p && p.slug) bySlug.set(String(p.slug), p);
    }
    _cache.products = { ref: raw, len: raw.length, list, byId, bySlug };
    return _cache.products;
  }

  function syncSimpleCache(slotKey, raw, keyFn) {
    if (!Array.isArray(raw)) return _cache[slotKey];
    const slot = _cache[slotKey];
    if (slot.ref === raw && slot.len === raw.length) return slot;
    const list = raw.map(sanitizeRecord);
    const byId = new Map();
    for (let i = 0; i < list.length; i++) {
      const item = list[i];
      const k = keyFn(item);
      if (k) byId.set(k, item);
    }
    _cache[slotKey] = { ref: raw, len: raw.length, list, byId };
    return _cache[slotKey];
  }

  const RGDataSource = {
    mode: 'static', // Change to 'wc-store-api' in WordPress theme
    wcEndpoint: '/wp-json/wc/store/v1/products',
    sanitizeText,
    sanitizeUrl,
    sanitizeRecord,

    getConfig() {
      return (window.RG_DATA && window.RG_DATA.config) || {};
    },

    getProducts() {
      return syncProductCache().list;
    },

    hasCatalog() {
      return Array.isArray(window.RG_DATA?.products);
    },

      getProductById(idOrSlug, strict = false) {
        const c = syncProductCache();
        if (idOrSlug === undefined || idOrSlug === null || idOrSlug === '') return strict ? null : (c.list[0] || null);
        const key = String(idOrSlug);
        return c.byId.get(key) || c.bySlug.get(key) || (strict ? null : (c.list[0] || null));
      },

      getArtisans() {
        const raw = (window.RG_DATA && window.RG_DATA.artisans) || [];
        return syncSimpleCache('artisans', raw, (a) => a && a.id).list;
      },

        getArtisanById(id, strict = false) {
          const raw = (window.RG_DATA && window.RG_DATA.artisans) || [];
          const c = syncSimpleCache('artisans', raw, (a) => a && a.id);
          if (id === undefined || id === null || id === '') return strict ? null : (c.list[0] || null);
          return c.byId.get(id) || (strict ? null : (c.list[0] || null));
        },

        getRegions() {
          const raw = (window.RG_DATA && window.RG_DATA.regions) || [];
          return syncSimpleCache('regions', raw, (r) => r && r.id && r.id.toLowerCase()).list;
        },

          getRegionById(id, strict = false) {
            const raw = (window.RG_DATA && window.RG_DATA.regions) || [];
            const c = syncSimpleCache('regions', raw, (r) => r && r.id && r.id.toLowerCase());
            if (id === undefined || id === null || id === '') return strict ? null : (c.list[0] || null);
            return c.byId.get(String(id).toLowerCase()) || (strict ? null : (c.list[0] || null));
          },

          getReviews(productId) {
            const raw = (window.RG_DATA && window.RG_DATA.reviews) || [];
            if (!Array.isArray(raw)) return [];
            if (_cache.reviews.ref !== raw || _cache.reviews.len !== raw.length) {
              const list = raw.map(sanitizeRecord);
              const byProduct = new Map();
              for (let i = 0; i < list.length; i++) {
                const rev = list[i];
                const pid = String(rev.productId || '');
                if (!byProduct.has(pid)) byProduct.set(pid, []);
                byProduct.get(pid).push(rev);
              }
              _cache.reviews = { ref: raw, len: raw.length, list, byProduct };
            }
            if (!productId) return _cache.reviews.list;
            const filtered = _cache.reviews.byProduct.get(String(productId));
            return filtered || [];
          },

          getJournalPosts() {
            const raw = (window.RG_DATA && window.RG_DATA.journal) || [];
            return syncSimpleCache('journal', raw, (j) => j && j.id).list;
          },

            getJournalPostById(id, strict = false) {
              const raw = (window.RG_DATA && window.RG_DATA.journal) || [];
              const c = syncSimpleCache('journal', raw, (j) => j && j.id);
              if (id === undefined || id === null || id === '') return strict ? null : (c.list[0] || null);
              return c.byId.get(id) || (strict ? null : (c.list[0] || null));
            },

            getSavedOrders() {
              try { window.localStorage.removeItem('rg_demo_orders_v1'); } catch (e) { }
              try {
                const parsed = JSON.parse(window.sessionStorage.getItem('rg_demo_orders_v1') || '[]');
                return Array.isArray(parsed) ? parsed : [];
              } catch (e) {
                return [];
              }
            },

            formatPKR(amount) {
              const num = Number(amount) || 0;
              try {
                return 'PKR ' + new Intl.NumberFormat('en-PK', { maximumFractionDigits: 0 }).format(num);
              } catch (e) {
                return 'PKR ' + num.toLocaleString();
              }
            }
          };

          window.RG = window.RG || {};
          // Sanitize rendered markup before attaching it, including HTML descriptions supplied by the catalog.
          // Table bodies require a table parsing context to preserve rows.
          window.RG.render = function render(target, markup) {
            const purifier = window.DOMPurify;
            const isTableBody = target.tagName === 'TBODY';
            const source = isTableBody ? '<table><tbody>' + markup + '</tbody></table>' : String(markup);
            const fragment = purifier.sanitize(source, {
              RETURN_DOM_FRAGMENT: true,
              ADD_TAGS: ['use'],
              FORBID_TAGS: ['style', 'iframe', 'object', 'embed', 'foreignObject', 'animate', 'set'],
              FORBID_ATTR: ['style', 'srcdoc', 'autofocus', 'formaction', 'xlink:href']
            });
            fragment.querySelectorAll('use').forEach(icon => {
              if (!/^#icon-[a-z-]+$/.test(icon.getAttribute('href') || '')) icon.remove();
            });
            target.replaceChildren(...(isTableBody ? fragment.querySelector('tbody').childNodes : fragment.childNodes));
          };
          window.RG.data = RGDataSource;
        }) (window);
