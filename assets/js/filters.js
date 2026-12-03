/* ==========================================================================
   ReGongches Catalogue Filter, Sort & URL Sync Engine (assets/js/filters.js)
   Pure functions over window.RG.data.getProducts() with history state sync
   ========================================================================== */
(function (window, document) {
  'use strict';

  const MAX_PRICE_CEILING = 40000;
  const PAGE_SIZE = 12;

  function escHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function escapeReg(str) {
    return String(str || '').replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  }

  function effectivePrice(p) {
    const sale = Number(p && p.sale_price);
    if (sale > 0) return sale;
    return Number(p && p.price) || 0;
  }

  function matchesSize(product, rawVal) {
    const v = String(rawVal || '').trim().toLowerCase();
    if (!v) return true;
    const sizes = (product.attributes && product.attributes.size) || [];
    if (!sizes.length) return false;

    if (/^\d+\s*cm$/i.test(v)) {
      const re = new RegExp('(?:^|[^0-9])' + escapeReg(v) + '(?:[^0-9]|$)', 'i');
      return sizes.some((sz) => re.test(String(sz)));
    }

    if (/^(xs|s|m|l|xl|xxl)$/i.test(v)) {
      const parenRe = new RegExp('\\(' + escapeReg(v) + '\\)', 'i');
      const exactRe = new RegExp('^' + escapeReg(v) + '$', 'i');
      const wordMap = { s: /\bsmall\b/i, m: /\bmedium\b/i, l: /\blarge\b/i };
      return sizes.some((sz) => {
        const s = String(sz);
        if (/\d+\s*cm/i.test(s)) return false;
        return parenRe.test(s) || exactRe.test(s.trim()) || (wordMap[v] && wordMap[v].test(s));
      });
    }

    return sizes.some((sz) => String(sz).toLowerCase().includes(v));
  }

  function matchesMaterial(product, rawVal) {
    const v = String(rawVal || '').trim().toLowerCase();
    if (!v) return true;
    const hay = [
      ...(product.attributes && Array.isArray(product.attributes.material) ? product.attributes.material : []),
      (product.specs && product.specs.material) || '',
      product.craft_type || ''
    ].join(' ').toLowerCase();
    if (v === 'sheep wool') return /wool/.test(hay);
    if (v === 'patti') return /patti|pattu/.test(hay);
    return hay.includes(v);
  }

  const RGFilters = {
    state: {
      cat: '',
      region: '',
      size: '',
      colour: '',
      material: '',
      maxPrice: MAX_PRICE_CEILING,
      craft: '',
      availability: '',
      occasion: '',
      dispatch: '',
      q: '',
      sort: 'featured',
      columns: '3',
      limit: PAGE_SIZE
    },
    _routeType: '',
    _routeCat: '',
    _routeRegion: '',
    _inputTimer: null,
    _renderTimer: null,
    _popBound: false,
    _pendingFocusKey: null,

    init() {
      const grid = document.getElementById('rg-shop-products-grid');
      if (!grid) return;

      const initParams = new URLSearchParams(window.location.search);
      this._routeType = document.body.classList.contains('tax-product_cat')
        ? 'category'
        : (document.body.classList.contains('tax-region') ? 'region' : '');
      this._routeCat = this._routeType === 'category'
        ? (initParams.get('cat') || document.body.getAttribute('data-default-cat') || '')
        : '';
      this._routeRegion = this._routeType === 'region'
        ? (initParams.get('region') || document.body.getAttribute('data-default-region') || '')
        : '';

      this.readFromUrl();
      this.bindControls();
      this.render({ immediate: true });
      this.publishArchiveMetadata();
      this.restoreScrollIfReturning();

      if (!this._popBound) {
        this._popBound = true;
        window.addEventListener('popstate', () => {
          this.readFromUrl();
          this.syncAuxInputs();
          this.render({ immediate: true });
        });
      }
    },

    syncAuxInputs() {
      const sortSel = document.getElementById('rg-sort-select');
      if (sortSel) sortSel.value = this.state.sort;
      const searchInp = document.getElementById('rg-page-search-input');
      if (searchInp) searchInp.value = this.state.q || '';
    },

    restoreScrollIfReturning() {
      try {
          const raw = window.sessionStorage.getItem('rg_shop_scroll_state');
          if (!raw) return;
          const saved = JSON.parse(raw);
          const currentKey = window.location.pathname + window.location.search;
          if (saved && saved.returning === true && saved.url === currentKey && Number(saved.y) > 0) {
            saved.returning = false;
            window.sessionStorage.setItem('rg_shop_scroll_state', JSON.stringify(saved));
            requestAnimationFrame(() => {
              window.scrollTo({ top: Number(saved.y), left: 0, behavior: 'instant' });
              setTimeout(() => window.scrollTo({ top: Number(saved.y), left: 0, behavior: 'instant' }), 60);
            });
          }
        } catch (e) { }
      },

      readFromUrl() {
        const params = new URLSearchParams(window.location.search);
        this.state.cat = params.get('cat') || this._routeCat || document.body.getAttribute('data-default-cat') || '';
        this.state.region = params.get('region') || this._routeRegion || document.body.getAttribute('data-default-region') || '';
        this.state.size = params.get('size') || '';
        this.state.colour = params.get('colour') || '';
        this.state.material = params.get('material') || '';
        this.state.maxPrice = Number(params.get('maxPrice')) || MAX_PRICE_CEILING;
        this.state.craft = params.get('craft') || '';
        this.state.availability = params.get('availability') || '';
        this.state.occasion = params.get('occasion') || '';
        this.state.dispatch = params.get('dispatch') || '';
        this.state.q = params.get('q') || '';
        const requestedSort = params.get('sort') || 'featured';
        this.state.sort = ['featured', 'newest', 'price-asc', 'price-desc'].includes(requestedSort)
          ? requestedSort
          : 'featured';
        const parsedLimit = Number(params.get('limit'));
        this.state.limit = parsedLimit >= PAGE_SIZE ? parsedLimit : PAGE_SIZE;
      },

        syncToUrl({ push = false } = {}) {
          const params = new URLSearchParams();
          ['cat', 'region', 'size', 'colour', 'material', 'craft', 'availability', 'occasion', 'dispatch', 'q'].forEach((k) => {
            if (this.state[k]) params.set(k, this.state[k]);
          });
          if (this.state.maxPrice < MAX_PRICE_CEILING) params.set('maxPrice', String(this.state.maxPrice));
          if (this.state.sort && this.state.sort !== 'featured') params.set('sort', this.state.sort);
          if (this.state.limit > PAGE_SIZE) params.set('limit', String(this.state.limit));

          const qs = params.toString();
          const newUrl = new URL(window.location.href);
          newUrl.search = qs;
          if (newUrl.href === window.location.href) return;
          try {
            if (push) {
              window.history.pushState({ rgLimit: this.state.limit }, '', newUrl);
            } else {
              window.history.replaceState({ rgLimit: this.state.limit }, '', newUrl);
            }
          } catch (e) { }
        },

        updateRegionHeaderIfPresent() {
          const regionBanner = document.getElementById('rg-region-dynamic-header');
          if (!regionBanner) return;
          const titleEl = document.getElementById('rg-archive-title');
          const descEl = document.getElementById('rg-archive-desc');
          const noteEl = document.getElementById('rg-region-cultural-note');

          if (!this.state.region) {
            if (titleEl) titleEl.textContent = 'All Gilgit-Baltistan Valleys';
            if (descEl) descEl.textContent = 'Hand-loomed textiles, heirloom embroidery, and wool craft across our partner northern valleys.';
            if (noteEl) noteEl.textContent = 'Filter by district below to explore regional looms from Hunza, Gilgit, Nagar, Skardu, Shigar, Ghizer, Astore, and Ghanche.';
            return;
          }
          if (this.state.region.toLowerCase() === 'mixed') {
            if (titleEl) titleEl.textContent = 'Multi-Valley Heritage Gift Sets';
            if (descEl) descEl.textContent = 'Curated keepsake boxes uniting wool caps, silk stoles, and accessories across partner workshops.';
            if (noteEl) noteEl.textContent = 'Every multi-valley box lists the village origin and craft classification of each included piece.';
            return;
          }
          const reg = window.RG.data.getRegionById(this.state.region, true);
          if (!reg) {
            if (titleEl) titleEl.textContent = `${this.state.region} Valley Craft & Attire`;
            if (descEl) descEl.textContent = 'No region archive guide matched that query yet. Choose a partner district from the filters below.';
            if (noteEl) noteEl.textContent = 'Our current catalog carries verified pieces from Hunza, Gilgit, Nagar, Skardu, Shigar, Ghizer, Astore, and Ghanche.';
            return;
          }

          if (titleEl) titleEl.textContent = `${reg.name} Valley Craft & Attire (${reg.elevation})`;
          if (descEl) descEl.textContent = reg.shortDescription;
          if (noteEl) noteEl.textContent = reg.culturalNote;
        },

        updateCategoryHeaderIfPresent() {
          const catHeader = document.getElementById('rg-category-dynamic-header');
          if (!catHeader) return;
          const titleEl = document.getElementById('rg-archive-title');
          if (titleEl) titleEl.textContent = this.state.cat || 'All Mountain Clothing & Craft';
        },

        publishArchiveMetadata() {
          if (!window.RG.seo || !this._routeType) return;
          const isRegion = this._routeType === 'region';
          const region = isRegion && window.RG.data.getRegionById(this._routeRegion, true);
          const category = !isRegion && window.RG.data.getProducts()
            .flatMap((product) => product.categories)
            .find((label) => label.toLowerCase() === this._routeCat.toLowerCase());
          const isMixed = isRegion && this._routeRegion.toLowerCase() === 'mixed';
          if (!region && !category && !isMixed) {
            window.RG.seo.markUnavailable();
            return;
          }
          const title = region?.name || category || 'Multi-Valley Heritage Gift Sets';
          const query = isRegion ? { region: region?.id || 'mixed' } : { cat: category };
          window.RG.seo.publish({
            path: `${this._routeType}.html?${new URLSearchParams(query)}`,
            title,
            description: region?.shortDescription || document.getElementById('rg-archive-desc')?.textContent.trim() || `Explore ${title} at ReGongches.`,
            parent: { title: 'Shop', path: 'shop.html' }
          });
        },

        getFilteredProducts() {
          const all = window.RG.data.getProducts();
          const s = this.state;
          const matchesQuery = s.q ? window.RG.search.productMatcher(s.q) : null;

          const filtered = all.filter((p) => {
            if (s.cat && !p.categories.some((c) => c.toLowerCase().includes(s.cat.toLowerCase()))) return false;
            if (s.region && p.region.toLowerCase() !== s.region.toLowerCase()) return false;
            if (s.size && !matchesSize(p, s.size)) return false;
            if (s.colour && !(p.attributes.colour || []).some((cl) => cl.toLowerCase().includes(s.colour.toLowerCase()))) return false;
            if (s.material && !matchesMaterial(p, s.material)) return false;
            if (effectivePrice(p) > s.maxPrice) return false;
            if (s.craft && p.craft_type !== s.craft) return false;
            if (s.availability && p.availability !== s.availability) return false;
            if (s.occasion && !(p.occasions || []).some((o) => o.toLowerCase() === s.occasion.toLowerCase())) return false;
            if (s.dispatch) {
              if (p.availability === 'concept') return false;
              const maxD = p.dispatch_days ? Number(p.dispatch_days[1]) : 2;
              if (s.dispatch === '1-2' && maxD > 2) return false;
              if (s.dispatch === '3-7' && (maxD < 3 || maxD > 7)) return false;
              if (s.dispatch === '14-28' && maxD < 14) return false;
            }
            return !matchesQuery || matchesQuery(p);
          });

          filtered.sort((a, b) => {
            if (s.sort === 'price-asc') return effectivePrice(a) - effectivePrice(b);
            if (s.sort === 'price-desc') return effectivePrice(b) - effectivePrice(a);
            if (s.sort === 'newest') return String(b.date_added).localeCompare(String(a.date_added));
            return (b.featured ? 1 : 0) - (a.featured ? 1 : 0);
          });

          return filtered;
        },

        bindControls() {
          const grid = document.getElementById('rg-shop-products-grid');
          if (grid && grid.dataset.rgScrollBound !== '1') {
            grid.dataset.rgScrollBound = '1';
            grid.addEventListener('click', (e) => {
              const link = e.target.closest('a[href*="product.html"]');
              if (!link) return;
              try {
                window.sessionStorage.setItem('rg_shop_scroll_state', JSON.stringify({
                  returning: true,
                  y: window.scrollY,
                  url: window.location.pathname + window.location.search
                }));
              } catch (err) { }
            });
          }

          const form = document.getElementById('rg-filter-form');
                if (form && form.dataset.rgBound !== '1') {
                  form.dataset.rgBound = '1';
                  form.addEventListener('change', (e) => {
                    const t = e.target;
                    if (t.name && Object.prototype.hasOwnProperty.call(this.state, t.name)) {
                      this.state[t.name] = t.type === 'range' ? Number(t.value) : t.value;
                      this.state.limit = PAGE_SIZE;
                      this.syncToUrl({ push: t.type !== 'range' });
                      this.render({ immediate: t.type !== 'range' });
                    }
                  });
                  form.addEventListener('input', (e) => {
                    if (e.target.name === 'maxPrice') {
                      this.state.maxPrice = Number(e.target.value);
                      const lbl = document.getElementById('rg-price-range-label');
                      if (lbl) lbl.textContent = window.RG.data.formatPKR(this.state.maxPrice);
                      clearTimeout(this._inputTimer);
                      this._inputTimer = setTimeout(() => {
                        this.state.limit = PAGE_SIZE;
                        this.syncToUrl({ push: false });
                        this.render();
            }, 90);
                }
              });
          }

          const sortSel = document.getElementById('rg-sort-select');
          if (sortSel) {
            sortSel.value = this.state.sort;
            if (sortSel.dataset.rgBound !== '1') {
              sortSel.dataset.rgBound = '1';
              sortSel.addEventListener('change', () => {
                this.state.sort = sortSel.value;
                this.syncToUrl({ push: true });
                this.render({ immediate: true });
              });
            }
          }

          const setGridCols = (cols) => {
            this.state.columns = String(cols);
            const gridEl = document.getElementById('rg-shop-products-grid');
            if (gridEl) gridEl.setAttribute('data-columns', String(cols));
            try {
              localStorage.setItem('rg_grid_cols', String(cols));
            } catch (e) { }
            document.querySelectorAll('[data-rg-grid-cols]').forEach((b) => {
              const isActive = b.getAttribute('data-rg-grid-cols') === String(cols);
              b.classList.toggle('rg-btn--secondary', isActive);
              b.classList.toggle('rg-btn--outline', !isActive);
              b.classList.toggle('is-active', isActive);
              b.setAttribute('aria-pressed', isActive ? 'true' : 'false');
            });
          };

          document.querySelectorAll('[data-rg-grid-cols]').forEach((btn) => {
            if (btn.dataset.rgBound === '1') return;
            btn.dataset.rgBound = '1';
            btn.addEventListener('click', () => {
              const cols = btn.getAttribute('data-rg-grid-cols');
              setGridCols(cols);
            });
          });

            let appliedSavedCols = false;
            try {
              const savedCols = localStorage.getItem('rg_grid_cols');
              if (savedCols && ['2', '3', '4'].includes(savedCols)) {
                setGridCols(savedCols);
                appliedSavedCols = true;
              }
            } catch (e) { }
            if (!appliedSavedCols) {
              document.querySelectorAll('[data-rg-grid-cols]').forEach((b) => {
                const isActive = b.getAttribute('data-rg-grid-cols') === String(this.state.columns);
                b.setAttribute('aria-pressed', isActive ? 'true' : 'false');
              });
            }

                const loadMoreBtn = document.getElementById('rg-load-more-btn');
                if (loadMoreBtn && loadMoreBtn.dataset.rgBound !== '1') {
                  loadMoreBtn.dataset.rgBound = '1';
                  loadMoreBtn.addEventListener('click', () => {
                    this.state.limit += PAGE_SIZE;
                    this.syncToUrl({ push: true });
                    this.render({ immediate: true });
                  });
                }

                const pageSearchForm = document.getElementById('rg-search-page-form');
                const pageSearchInput = document.getElementById('rg-page-search-input');
                if (pageSearchInput) {
                  pageSearchInput.value = this.state.q || '';
                  if (pageSearchInput.dataset.rgBound !== '1') {
                    pageSearchInput.dataset.rgBound = '1';
                    let qTimer = null;
                    pageSearchInput.addEventListener('input', () => {
                      clearTimeout(qTimer);
                      qTimer = setTimeout(() => {
                        this.state.q = pageSearchInput.value.trim();
                        this.state.limit = PAGE_SIZE;
                        this.syncToUrl({ push: false });
                        this.render();
                      }, 120);
                    });
                  }
                }
                if (pageSearchForm && pageSearchInput && pageSearchForm.dataset.rgBound !== '1') {
                  pageSearchForm.dataset.rgBound = '1';
                  pageSearchForm.addEventListener('submit', (e) => {
                    e.preventDefault();
                    this.state.q = pageSearchInput.value.trim();
                    this.state.limit = PAGE_SIZE;
                    this.syncToUrl({ push: true });
                    this.render({ immediate: true });
                  });
                }
              },

              clearAll() {
                this.state = {
                  cat: this._routeType === 'category' ? this._routeCat : '',
                  region: this._routeType === 'region' ? this._routeRegion : '',
                  size: '',
                  colour: '',
                  material: '',
                  maxPrice: MAX_PRICE_CEILING,
                  craft: '',
                  availability: '',
                  occasion: '',
                  dispatch: '',
                  q: '',
                  sort: 'featured',
                  columns: this.state.columns,
                  limit: PAGE_SIZE
                };
                const form = document.getElementById('rg-filter-form');
                if (form) form.reset();
                this.syncAuxInputs();
                this.syncToUrl({ push: true });
                this.render({ immediate: true });
              },

            render({ immediate = false } = {}) {
              this.updateRegionHeaderIfPresent();
              this.updateCategoryHeaderIfPresent();

              const grid = document.getElementById('rg-shop-products-grid');
              if (!grid) return;
              if (!window.RG.data.hasCatalog()) {
                window.RG.render(grid, `
                  <li class="rg-empty-box">
                    <h2>The catalog could not load</h2>
                    <p>Reload this page and try again.</p>
                    <button type="button" class="rg-btn rg-btn--primary" data-rg-reload>Reload catalog</button>
                  </li>
                `);
                document.querySelectorAll('[data-rg-result-count]').forEach((el) => { el.textContent = 'Catalog unavailable'; });
                return;
              }

                const form = document.getElementById('rg-filter-form');
                if (form) {
                  ['cat', 'region', 'size', 'colour', 'material', 'craft', 'availability', 'occasion', 'dispatch'].forEach((k) => {
                    const el = form.elements[k];
                    if (el) el.value = this.state[k];
                  });
                  const priceEl = form.elements.maxPrice;
                  if (priceEl) priceEl.value = this.state.maxPrice;
                  const lbl = document.getElementById('rg-price-range-label');
                  if (lbl) lbl.textContent = window.RG.data.formatPKR(this.state.maxPrice);
                }

                const matched = this.getFilteredProducts();
                const visible = matched.slice(0, this.state.limit);

                document.querySelectorAll('[data-rg-result-count]').forEach((el, index) => {
                  if (index === 0) el.setAttribute('role', 'status');
                  el.textContent = matched.length === 0
                    ? '0 matching products found'
                    : `Showing ${visible.length} of ${matched.length} ${matched.length === 1 ? 'product' : 'products'}`;
                });

                const activeEntries = [];
                const labels = {
                  cat: 'Category', region: 'Region', size: 'Size', colour: 'Colour',
                  material: 'Material', craft: 'Craft', availability: 'Availability',
                  occasion: 'Occasion', dispatch: 'Dispatch', q: 'Search'
                };
                const isRoutePinnedCat = this._routeType === 'category' && this._routeCat && this.state.cat === this._routeCat;
                const isRoutePinnedReg = this._routeType === 'region' && this._routeRegion && this.state.region.toLowerCase() === this._routeRegion.toLowerCase();

                Object.keys(labels).forEach((k) => {
                  if (!this.state[k]) return;
                  if (k === 'cat' && isRoutePinnedCat) return;
                  if (k === 'region' && isRoutePinnedReg) return;
                  activeEntries.push({ key: k, label: `${labels[k]}: ${this.state[k]}` });
                });
                if (this.state.maxPrice < MAX_PRICE_CEILING) {
                  activeEntries.push({ key: 'maxPrice', label: `Max: ${window.RG.data.formatPKR(this.state.maxPrice)}` });
                }

                const chipsWrap = document.getElementById('rg-active-filter-chips');
                if (chipsWrap) {
                  const scopeHtml = isRoutePinnedCat
                    ? `<span class="rg-route-scope-note">Scope: <strong>${escHtml(this._routeCat)}</strong> (<a href="shop.html">View all in Shop</a>)</span>`
                    : (isRoutePinnedReg
                      ? `<span class="rg-route-scope-note">Valley scope: <strong>${escHtml(this._routeRegion)}</strong> (<a href="shop.html">Browse all valleys</a>)</span>`
                      : '');

        if (activeEntries.length) {
          window.RG.render(chipsWrap, scopeHtml + activeEntries.map((item) => `
                        <button type="button" class="rg-chip" data-rg-remove-filter="${escHtml(item.key)}" aria-label="Remove filter: ${escHtml(item.label)}">
                      ${ escHtml(item.label)} <span aria-hidden="true">✕</span>
            </button>
    `).join('') + ` <button type="button" class="rg-btn rg-btn--outline rg-btn--sm" id="rg-clear-all-filters">Clear all</button>`);

          chipsWrap.querySelectorAll('[data-rg-remove-filter]').forEach((btn, idx) => {
            btn.addEventListener('click', () => {
              const key = btn.getAttribute('data-rg-remove-filter');
              this._pendingFocusKey = idx;
              this.state[key] = key === 'maxPrice' ? MAX_PRICE_CEILING : '';
              this.state.limit = PAGE_SIZE;
              this.syncToUrl({ push: true });
              this.render({ immediate: true });
            });
          });
          const clearBtn = document.getElementById('rg-clear-all-filters');
          if (clearBtn) {
            clearBtn.addEventListener('click', () => {
              this._pendingFocusKey = 'reset';
              this.clearAll();
            });
          }
          if (typeof this._pendingFocusKey === 'number') {
            const remaining = chipsWrap.querySelectorAll('[data-rg-remove-filter]');
            const focusTarget = remaining[Math.min(this._pendingFocusKey, remaining.length - 1)] || clearBtn;
            this._pendingFocusKey = null;
            if (focusTarget) focusTarget.focus();
          }
        } else {
          window.RG.render(chipsWrap, scopeHtml);
          if (this._pendingFocusKey !== null) {
            this._pendingFocusKey = null;
            const focusFallback = document.getElementById('rg-sort-select') || document.querySelector('#rg-filter-form select');
            if (focusFallback) focusFallback.focus();
          }
        }
      }

  clearTimeout(this._renderTimer);
  if (matched.length === 0) {
    grid.style.opacity = '1';
    window.RG.render(grid, `
          <li class="rg-empty-box">
            <h2>${this.state.q ? `No pieces match “${escHtml(this.state.q)}”` : 'No pieces match these filters'}</h2>
            <p class="rg-empty-box__desc">${this.state.q ? 'Try a material or a shorter product name, such as wool, cap or shawl.' : 'Try clearing a filter or widening your price range.'}</p>
            <div class="rg-flex-wrap">
              <button type="button" class="rg-btn rg-btn--primary" id="rg-empty-reset-btn">Reset All Filters</button>
              <a href="shop.html" class="rg-btn rg-btn--outline">Browse the collection</a>
            </div>
          </li>
        `);
  const resetBtn = document.getElementById('rg-empty-reset-btn');
  if (resetBtn) {
    resetBtn.addEventListener('click', () => {
      this._pendingFocusKey = 'reset';
      this.clearAll();
    });
  }
} else {
  const paint = () => {
    window.RG.render(grid, visible.map((p) => window.RG.ui.renderProductCard(p)).join(''));
    grid.style.opacity = '1';
    if (window.RG.productVideo) {
      window.RG.productVideo.mount(grid);
    }
  };
  if (immediate) {
    paint();
  } else {
    grid.style.opacity = '0.45';
    this._renderTimer = setTimeout(paint, 45);
  }
}

const loadMoreBtn = document.getElementById('rg-load-more-btn');
if (loadMoreBtn) {
  loadMoreBtn.hidden = visible.length >= matched.length;
}
    }
  };

window.RG = window.RG || {};
window.RG.filters = RGFilters;
}) (window, document);
