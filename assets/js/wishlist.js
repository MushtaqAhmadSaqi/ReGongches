/* ==========================================================================
   ReGongches Wishlist & Recently Viewed Module (assets/js/wishlist.js)
   ========================================================================== */
(function (window) {
  'use strict';

  const WL_KEY = 'rg_wishlist_v1';
  const RV_KEY = 'rg_recently_viewed_v1';

  function loadList(key) {
    try {
      const raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : [];
    } catch (e) {
      return [];
    }
  }

  function saveList(key, arr) {
    try {
      window.localStorage.setItem(key, JSON.stringify(arr));
    } catch (e) { }
  }

  let wishlistIds = loadList(WL_KEY);
  let wishlistSet = new Set(wishlistIds.map((x) => Number(x)));
  let recentIds = loadList(RV_KEY);

  const RGWishlist = {
    getIds() {
      return wishlistIds;
    },

    getProducts() {
      const all = window.RG.data.getProducts();
      const map = new Map(all.map((p) => [Number(p.id), p]));
      return wishlistIds.map((id) => map.get(Number(id))).filter(Boolean);
    },

    has(productId) {
      return wishlistSet.has(Number(productId));
    },

    toggle(productId) {
      const id = Number(productId);
      const exists = wishlistSet.has(id);
      if (exists) {
        wishlistIds = wishlistIds.filter((item) => Number(item) !== id);
        wishlistSet.delete(id);
      } else {
        wishlistIds.push(id);
        wishlistSet.add(id);
      }
      saveList(WL_KEY, wishlistIds);
      window.dispatchEvent(new CustomEvent('rg:wishlist:updated', { detail: { ids: wishlistIds, added: !exists, productId: id } }));
      return !exists;
    },

    addRecentlyViewed(productId) {
      const id = Number(productId);
      if (!id) return;
      recentIds = [id, ...recentIds.filter((x) => x !== id)].slice(0, 6);
      saveList(RV_KEY, recentIds);
    },

    getRecentlyViewed(excludeId) {
      const all = window.RG.data.getProducts();
      const map = new Map(all.map((p) => [Number(p.id), p]));
      return recentIds
        .filter((id) => Number(id) !== Number(excludeId))
        .map((id) => map.get(Number(id)))
        .filter(Boolean);
    }
  };

  window.addEventListener('storage', (e) => {
    if (e.key === WL_KEY) {
      wishlistIds = loadList(WL_KEY);
      wishlistSet = new Set(wishlistIds.map((x) => Number(x)));
      window.dispatchEvent(new CustomEvent('rg:wishlist:updated', { detail: { ids: wishlistIds } }));
    }
  });

  window.RG = window.RG || {};
  window.RG.wishlist = RGWishlist;
})(window);
