/* ==========================================================================
   ReGongches Cart Store Module (assets/js/cart.js)
   Persisted in localStorage, emits 'rg:cart:updated', syncs across tabs.
   NOTE: Becomes obsolete once WooCommerce native cart/session runs.
   ========================================================================== */
(function (window) {
  'use strict';

  const STORAGE_KEY = 'rg_cart_v1';

  function safeGetStorage(key, fallback) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function safeSetStorage(key, val) {
    try {
      window.localStorage.setItem(key, JSON.stringify(val));
    } catch (e) {
      /* ignore quota/sandbox errors */
    }
  }

  const defaultState = {
    items: [],
    couponCode: '',
    giftWrap: false,
    giftNote: '',
    orderNote: ''
  };

  function clampQty(val) {
    const num = Math.trunc(Number(val));
    if (!Number.isFinite(num)) return 1;
    return Math.max(1, Math.min(99, num));
  }

  function clampText(val, maxLen = 280) {
    return String(val || '').trim().slice(0, maxLen);
  }

  function sanitizeCartState(raw) {
    const merged = Object.assign({}, defaultState, (raw && typeof raw === 'object') ? raw : {});
    merged.items = Array.isArray(merged.items)
      ? merged.items
        .filter((it) => it && typeof it === 'object')
        .map((it) => {
          const productId = it.productId != null ? it.productId : it.id;
          const prod = (window.RG && window.RG.data && window.RG.data.getProductById)
            ? window.RG.data.getProductById(productId, true)
            : null;
          const size = clampText(it.size || (prod && prod.attributes && prod.attributes.size && prod.attributes.size[0]) || 'Standard', 80);
          const colour = clampText(it.colour || (prod && prod.attributes && prod.attributes.colour && prod.attributes.colour[0]) || 'Default', 80);
          const customNote = clampText(it.customNote, 280);
          const name = it.name || (prod && prod.name) || 'Heritage Piece';
          const rawPrice = it.price !== undefined && it.price !== null
            ? Number(it.price)
            : (prod ? (Number(prod.sale_price) > 0 ? Number(prod.sale_price) : Number(prod.price)) : 0);
          return Object.assign({}, it, {
            productId,
            key: it.key || `${productId}__${size}__${colour}__${customNote}`,
            name,
            region: it.region || (prod && prod.region) || 'Gilgit-Baltistan',
            craft_type: it.craft_type || (prod && prod.craft_type) || 'handmade',
            availability: it.availability || (prod && prod.availability) || 'ready',
            dispatch_days: Array.isArray(it.dispatch_days) ? it.dispatch_days : (prod && prod.dispatch_days) || [1, 2],
            image: it.image !== undefined ? it.image : ((prod && prod.images && prod.images[0] && prod.images[0].src) || ''),
            size,
            colour,
            customNote,
            qty: clampQty(it.qty),
            price: Math.max(0, Number.isFinite(rawPrice) ? rawPrice : 0)
          });
        })
      : [];
    merged.couponCode = clampText(merged.couponCode, 40).toUpperCase();
    merged.giftWrap = Boolean(merged.giftWrap);
    merged.giftNote = clampText(merged.giftNote, 300);
    merged.orderNote = clampText(merged.orderNote, 300);
    return merged;
  }

  let state = sanitizeCartState(safeGetStorage(STORAGE_KEY, defaultState));
  let lastRemovedItem = null;

  const RGCart = {
    getState() {
      return state;
    },

    save() {
      safeSetStorage(STORAGE_KEY, state);
      window.dispatchEvent(new CustomEvent('rg:cart:updated', { detail: this.getSummary() }));
    },

    addItem(productId, qty = 1, options = {}) {
      const product = window.RG.data.getProductById(productId);
      if (!product) return null;

      const size = options.size || (product.attributes && product.attributes.size && product.attributes.size[0]) || 'Standard';
      const colour = options.colour || (product.attributes && product.attributes.colour && product.attributes.colour[0]) || 'Default';
      const customNote = clampText(options.customNote, 280);
      const addQty = clampQty(qty);
      const key = `${product.id}__${size}__${colour}__${customNote}`;
      const colourName = String(colour).replace(/\s*\(#[0-9a-f]{6}\)/i, '').trim().toLowerCase();
      const selectedImage = product.images?.find((photo) => photo.src && photo.src === options.image)?.src
        || product.images?.find((photo) => photo.src && photo.role !== 'lifestyle' && photo.colour?.trim().toLowerCase() === colourName)?.src;

      const existing = state.items.find((item) => item.key === key);
      if (existing) {
        existing.qty = Math.min(99, Math.max(1, clampQty(existing.qty) + addQty));
        if (selectedImage) existing.image = selectedImage;
      } else {
        state.items.push({
          key,
          productId: product.id,
          slug: product.slug,
          name: product.name,
          price: product.sale_price || product.price,
          regular_price: product.regular_price,
          image: selectedImage || product.images?.[0]?.src || '',
          region: product.region,
          availability: product.availability,
          craft_type: product.craft_type,
          dispatch_days: product.dispatch_days,
          size,
          colour,
          customNote,
          qty: addQty
        });
      }
      this.save();
      return product;
    },

    updateQty(key, qty) {
      const num = Math.trunc(Number(qty));
      if (!Number.isFinite(num)) return;
      if (num <= 0) {
        return this.removeItem(key);
      }
      const item = state.items.find((i) => i.key === key);
      if (item) {
        item.qty = Math.min(99, num);
        this.save();
      }
    },

    updateVariant(key, newSize, newColour) {
      const item = state.items.find((i) => i.key === key);
      if (!item) return;
      if (newSize) item.size = newSize;
      if (newColour) item.colour = newColour;
      this.save();
    },

    removeItem(key) {
      const idx = state.items.findIndex((i) => i.key === key);
      if (idx > -1) {
        lastRemovedItem = state.items[idx];
        state.items.splice(idx, 1);
        this.save();
      }
      return lastRemovedItem;
    },

    undoRemove() {
      if (lastRemovedItem) {
        state.items.push(lastRemovedItem);
        const restored = lastRemovedItem;
        lastRemovedItem = null;
        this.save();
        return restored;
      }
      return null;
    },

    setGiftWrap(enabled, note) {
      state.giftWrap = Boolean(enabled);
      if (typeof note === 'string') state.giftNote = clampText(note, 300);
      this.save();
    },

    setOrderNote(note) {
      state.orderNote = clampText(note, 300);
      this.save();
    },

    applyCoupon(code) {
      const clean = String(code || '').trim().toUpperCase();
      const coupons = (window.RG.data.getConfig().coupons) || {};
      if (!clean) {
        state.couponCode = '';
        this.save();
        return { valid: true, message: 'Coupon removed.' };
      }
      if (coupons[clean]) {
        state.couponCode = clean;
        this.save();
        return { valid: true, message: `Applied ${clean}: ${coupons[clean].label}` };
      }
      return { valid: false, message: 'Invalid coupon code. Try THREADS10 or WELCOME.' };
    },

    clear() {
      state.items = [];
      state.couponCode = '';
      state.giftWrap = false;
      state.giftNote = '';
      state.orderNote = '';
      this.save();
    },

    getEstimatedDeliveryWindow(carrier = 'leopards', city = '') {
      const estimates = window.RG.data.getConfig().deliveryEstimates || {};
      const key = Object.keys(estimates).find(key => key.toLowerCase() === city.trim().toLowerCase());
      const range = (estimates[key || 'Other']?.ready || '2–5').match(/\d+/g).map(Number);
      const dispatch = state.items.reduce((days, item) => Math.max(days, Number(item.dispatch_days?.[1]) || 1), 1);
      const extra = carrier === 'pakistan_post' ? 2 : 0;
      function dateAfter(days) {
        const date = new Date();
        for (let left = days; left > 0;) { date.setDate(date.getDate() + 1); if (date.getDay() !== 0 && date.getDay() !== 6) left--; }
        return date.toLocaleDateString('en-PK', { weekday: 'short', day: 'numeric', month: 'short' });
      }
      return dateAfter(dispatch + range[0] + extra) + ' – ' + dateAfter(dispatch + (range[1] || range[0]) + extra);
    },

    getSummary() {
      const cfg = window.RG.data.getConfig();
      const threshold = cfg.freeDeliveryThreshold || 5000;
      const baseShipping = cfg.standardDeliveryFee || 250;
      const wrapFee = cfg.giftWrapFee || 300;
      const coupons = cfg.coupons || {};

      const count = state.items.reduce((acc, i) => acc + Number(i.qty || 0), 0);
      const subtotal = state.items.reduce((acc, i) => acc + (Number(i.price) * Number(i.qty)), 0);

      let discount = 0;
      let couponLabel = '';
      if (state.couponCode && coupons[state.couponCode] && subtotal > 0) {
        const c = coupons[state.couponCode];
        couponLabel = c.label;
        discount = c.type === 'percent' ? Math.round(subtotal * (c.value / 100)) : c.value;
        discount = Math.min(subtotal, discount);
      }

      const giftWrapCost = (state.giftWrap && count > 0) ? wrapFee : 0;
      const afterDiscount = Math.max(0, subtotal - discount);
      const freeShippingRemaining = Math.max(0, threshold - afterDiscount);
      const freeShippingProgress = Math.min(100, Math.round((afterDiscount / threshold) * 100));
      const delivery = (count === 0 || afterDiscount >= threshold) ? 0 : baseShipping;
      const total = afterDiscount + giftWrapCost + delivery;
      const hasMadeToOrder = state.items.some((i) => i.availability === 'made-to-order' || Boolean(i.customNote));

      return {
        items: state.items,
        count,
        subtotal,
        discount,
        couponCode: state.couponCode,
        couponLabel,
        giftWrap: state.giftWrap,
        giftNote: state.giftNote,
        orderNote: state.orderNote,
        giftWrapCost,
        delivery,
        total,
        threshold,
        freeShippingRemaining,
        freeShippingProgress,
        estimatedDelivery: this.getEstimatedDeliveryWindow(),
        hasMadeToOrder
      };
    }
  };

  window.addEventListener('storage', (e) => {
    if (e.key === STORAGE_KEY) {
      state = sanitizeCartState(safeGetStorage(STORAGE_KEY, defaultState));
      window.dispatchEvent(new CustomEvent('rg:cart:updated', { detail: RGCart.getSummary() }));
    }
  });

  window.RG = window.RG || {};
  window.RG.cart = RGCart;
})(window);
