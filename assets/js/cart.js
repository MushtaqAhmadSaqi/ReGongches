/* ==========================================================================
   ReGongches Persistent Shopping Cart Store (assets/js/cart.js)
   Manages cart items, variants, coupons, gift wrap, undo & cross-tab sync.
   ========================================================================== */
(function (window) {
  'use strict';

  const STORAGE_KEY = 'rg_cart_v1';
  let lastRemovedItem = null;

    function clampQty(val, max = 99) {
      const n = Math.trunc(Number(val));
      if (!Number.isFinite(n) || n < 1) return 1;
      return Math.min(max, n);
    }

      function clampText(val, maxLen = 200) {
        return typeof val === 'string' ? val.trim().slice(0, maxLen) : '';
      }

      function buildKey(productId, size, colour, customNote) {
        return `${productId}::${size}::${colour}::${customNote || ''}`;
      }

        function sanitizeCartState(raw) {
          const base = { items: [], coupon: '', giftWrap: false, giftNote: '', orderNote: '' };
          if (!raw || typeof raw !== 'object') return base;
          if (Array.isArray(raw.items)) {
            base.items = raw.items
              .filter((item) => item && typeof item === 'object' && item.productId !== undefined)
              .slice(0, 50)
              .map((item) => {
                const productId = Number(item.productId) || clampText(item.productId, 40);
                const size = clampText(item.size, 40) || 'Standard';
                const colour = clampText(item.colour, 60) || 'Default';
                const customNote = clampText(item.customNote, 200);
                return {
                  key: clampText(item.key, 120) || buildKey(productId, size, colour, customNote),
                  productId,
                  name: clampText(item.name, 140) || 'ReGongches Piece',
                  price: Math.max(0, Number(item.price) || 0),
                  image: window.RG && window.RG.data ? window.RG.data.sanitizeUrl(item.image) : '',
                  region: clampText(item.region, 60),
                  availability: item.availability === 'made-to-order' ? 'made-to-order' : 'ready',
                  craft_type: clampText(item.craft_type, 40),
                  dispatch_days: Array.isArray(item.dispatch_days) && item.dispatch_days.length >= 2
                    ? [Math.max(1, Number(item.dispatch_days[0]) || 1), Math.max(1, Number(item.dispatch_days[1]) || 3)]
                    : [1, 3],
                  size,
                  colour,
                  customNote,
                  qty: clampQty(item.qty)
                };
              });
          }
          base.coupon = clampText(raw.coupon, 32).toUpperCase();
          base.giftWrap = Boolean(raw.giftWrap);
          base.giftNote = clampText(raw.giftNote, 300);
          base.orderNote = clampText(raw.orderNote, 500);
          return base;
        }

          function loadState() {
            try {
              const raw = window.localStorage.getItem(STORAGE_KEY);
              if (raw) {
                return sanitizeCartState(JSON.parse(raw));
              }
            } catch (e) { }
            return sanitizeCartState(null);
          }

            let state = loadState();

            function formatFutureDay(days) {
              const d = new Date();
              d.setDate(d.getDate() + days);
              return d.toLocaleDateString('en-PK', { weekday: 'short', month: 'short', day: 'numeric' });
            }

            const RGCart = {
              save() {
                try {
                  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
                } catch (e) { }
                window.dispatchEvent(new CustomEvent('rg:cart:updated', { detail: this.getSummary() }));
              },

                getState() {
                  return state;
                },

                addItem(productId, qty = 1, options = {}) {
                  const product = window.RG.data.getProductById(productId);
                  if (!product) return null;

                  const size = clampText(options.size, 40) || (product.attributes && product.attributes.size && product.attributes.size[0]) || 'Standard';
                  const colour = clampText(options.colour, 60) || (product.attributes && product.attributes.colour && product.attributes.colour[0]) || 'Default';
                  const customNote = clampText(options.customNote, 200);
                  const key = buildKey(product.id, size, colour, customNote);
                  const addQty = clampQty(qty);

                  const unitPrice = (product.sale_price && product.sale_price < product.regular_price) ? product.sale_price : product.price;
                  const existing = state.items.find((i) => i.key === key);
                  if (existing) {
                    existing.qty = clampQty(existing.qty + addQty);
                  } else {
                    state.items.push({
                      key,
                      productId: product.id,
                      name: product.name,
                      price: unitPrice,
                      image: (product.images && product.images[0] && product.images[0].src) || '',
                      region: product.region,
                      availability: product.availability,
                      craft_type: product.craft_type,
                      dispatch_days: product.dispatch_days || [1, 3],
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
                  const idx = state.items.findIndex((i) => i.key === key);
                  if (idx === -1) return;
                  const item = state.items[idx];
                  const nextSize = newSize ? clampText(newSize, 40) : item.size;
                  const nextColour = newColour ? clampText(newColour, 60) : item.colour;
                  const nextKey = buildKey(item.productId, nextSize, nextColour, item.customNote);

                  const duplicate = state.items.find((i, iIdx) => i.key === nextKey && iIdx !== idx);
                  if (duplicate) {
                    duplicate.qty = clampQty(duplicate.qty + item.qty);
                    state.items.splice(idx, 1);
                  } else {
                    item.size = nextSize;
                    item.colour = nextColour;
                    item.key = nextKey;
                  }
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
                  state.orderNote = clampText(note, 500);
                  this.save();
                },

                applyCoupon(code) {
                  const cfg = window.RG.data.getConfig();
                  const clean = String(code || '').trim().toUpperCase();
                  if (!clean) {
                    state.coupon = '';
                    this.save();
                    return { valid: true, message: 'Coupon cleared.' };
                  }
                    if (cfg.coupons && cfg.coupons[clean]) {
                      state.coupon = clean;
                      this.save();
                      return { valid: true, message: `Code ${clean} applied (${cfg.coupons[clean].label}).` };
                    }
                    return { valid: false, message: 'Coupon code not recognised. Try THREADS10 or WELCOME.' };
                  },

                  clear() {
                    state = { items: [], coupon: '', giftWrap: false, giftNote: '', orderNote: '' };
                    this.save();
                  },

                  getEstimatedDeliveryWindow(carrier = 'leopards_tcs') {
                    const hasMto = state.items.some((i) => i.availability === 'made-to-order');
                    const maxDispatch = state.items.reduce((mx, i) => Math.max(mx, (i.dispatch_days && i.dispatch_days[1]) || 2), 1);
                    const minDispatch = state.items.reduce((mn, i) => Math.min(mn, (i.dispatch_days && i.dispatch_days[0]) || 1), hasMto ? 21 : 1);
                    const transitMin = carrier === 'pakistan_post' ? 4 : 2;
                    const transitMax = carrier === 'pakistan_post' ? 7 : 4;
                    const startDay = Math.max(2, minDispatch + transitMin);
                    const endDay = Math.max(startDay + 2, maxDispatch + transitMax);
                    return `${formatFutureDay(startDay)} – ${formatFutureDay(endDay)}`;
                  },

                  getSummary() {
                    const cfg = window.RG.data.getConfig();
                    const threshold = cfg.freeDeliveryThreshold || 5000;
                    const stdFee = cfg.standardDeliveryFee || 250;
                    const wrapFee = cfg.giftWrapFee || 300;

                    const count = state.items.reduce((sum, i) => sum + i.qty, 0);
                    const subtotal = state.items.reduce((sum, i) => sum + i.price * i.qty, 0);

                    let discount = 0;
                      const couponObj = cfg.coupons && state.coupon ? cfg.coupons[state.coupon] : null;
                      if (couponObj && subtotal > 0) {
                        discount = couponObj.type === 'percent'
                          ? Math.round(subtotal * (couponObj.value / 100))
                          : Math.min(subtotal, couponObj.value);
                      }

                      const giftWrapCost = state.giftWrap && count > 0 ? wrapFee : 0;
                      const delivery = subtotal >= threshold || count === 0 ? 0 : stdFee;
                      const total = Math.max(0, subtotal - discount + giftWrapCost + delivery);
                      const freeShippingRemaining = Math.max(0, threshold - subtotal);
                      const freeShippingProgress = Math.min(100, Math.round((subtotal / threshold) * 100));
                      const hasMadeToOrder = state.items.some((i) => i.availability === 'made-to-order');

                      return {
                        items: state.items,
                        count,
                        subtotal,
                        discount,
                        couponCode: state.coupon,
                        giftWrap: state.giftWrap,
                        giftWrapCost,
                        giftNote: state.giftNote,
                        orderNote: state.orderNote,
                        delivery,
                        total,
                        threshold,
                        freeShippingRemaining,
                        freeShippingProgress,
        hasMadeToOrder,
                        estimatedDelivery: this.getEstimatedDeliveryWindow()
                      };
                    }
                  };

                  window.addEventListener('storage', (e) => {
                    if (e.key === STORAGE_KEY) {
                      state = loadState();
                      window.dispatchEvent(new CustomEvent('rg:cart:updated', { detail: RGCart.getSummary() }));
                    }
                  });

                  window.RG = window.RG || {};
                  window.RG.cart = RGCart;
                })(window);
