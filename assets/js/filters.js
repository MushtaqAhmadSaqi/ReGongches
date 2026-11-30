/* ==========================================================================
   ReGongches Catalogue Filter, Sort & URL Sync Engine (assets/js/filters.js)
   Pure functions over window.RG.data.getProducts() with history.replaceState
   ========================================================================== */
(function (window, document) {
  'use strict';

  const MAX_PRICE_CEILING = 40000;

  function escHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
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
      limit: 12
    },
    _inputTimer: null,
    _renderTimer: null,
    _popBound: false,
    _pendingFocusKey: null,

    init() {
      const grid = document.getElementById('rg-shop-products-grid');
      if (!grid) return;

      this.readFromUrl();
      this.bindControls();
      this.render();
      this.restoreScrollIfReturning();

      if (!this._popBound) {
        this._popBound = true;
        window.addEventListener('popstate', () => {
          this.readFromUrl();
          this.render();
        });
      }
    },

    restoreScrollIfReturning() {
      try {
        const shouldRestore = window.sessionStorage.getItem('rg_shop_return') === '1';
        const savedY = Number(window.sessionStorage.getItem('rg_shop_scroll_y'));
        const savedPath = window.sessionStorage.getItem('rg_shop_scroll_path');
        if (shouldRestore && savedPath === window.location.pathname && savedY > 0) {
          window.sessionStorage.removeItem('rg_shop_return');
          setTimeout(() => window.scrollTo({ top: savedY, behavior: 'auto' }), 110);
        } else {
          window.sessionStorage.removeItem('rg_shop_return');
        }
      } catch (e) { }
    },

    readFromUrl() {
      const params = new URLSearchParams(window.location.search);
      this.state.cat = params.get('cat') || document.body.getAttribute('data-default-cat') || '';
      this.state.region = params.get('region') || document.body.getAttribute('data-default-region') || '';
      this.state.size = params.get('size') || '';
      this.state.colour = params.get('colour') || '';
      this.state.material = params.get('material') || '';
      this.state.maxPrice = Number(params.get('maxPrice')) || MAX_PRICE_CEILING;
      this.state.craft = params.get('craft') || '';
      this.state.availability = params.get('availability') || '';
      this.state.occasion = params.get('occasion') || '';
      this.state.dispatch = params.get('dispatch') || '';
      this.state.q = params.get('q') || '';
      this.state.sort = params.get('sort') || 'featured';
    },

    syncToUrl() {
      const params = new URLSearchParams();
      ['cat', 'region', 'size', 'colour', 'material', 'craft', 'availability', 'occasion', 'dispatch', 'q'].forEach((k) => {
        if (this.state[k]) params.set(k, this.state[k]);
      });
      if (this.state.maxPrice < MAX_PRICE_CEILING) params.set('maxPrice', String(this.state.maxPrice));
      if (this.state.sort && this.state.sort !== 'featured') params.set('sort', this.state.sort);

      const qs = params.toString();
      const newUrl = window.location.pathname + (qs ? `?${qs}` : '');
      try {
        window.history.replaceState({}, '', newUrl);
      } catch (e) { }
    },

    updateRegionHeaderIfPresent() {
      const regionBanner = document.getElementById('rg-region-dynamic-header');
      if (!regionBanner) return;
      const reg = window.RG.data.getRegionById(this.state.region || 'hunza');
      if (!reg) return;

      const titleEl = document.getElementById('rg-archive-title');
      const descEl = document.getElementById('rg-archive-desc');
      const noteEl = document.getElementById('rg-region-cultural-note');
      if (titleEl) titleEl.textContent = `${reg.name} Valley Craft & Attire (${reg.elevation})`;
      if (descEl) descEl.textContent = reg.shortDescription;
      if (noteEl) noteEl.textContent = reg.culturalNote;
    },

    updateCategoryHeaderIfPresent() {
      const catHeader = document.getElementById('rg-category-dynamic-header');
      if (!catHeader || !this.state.cat) return;
      const titleEl = document.getElementById('rg-archive-title');
      if (titleEl) titleEl.textContent = this.state.cat;
    },

    getFilteredProducts() {
      const all = window.RG.data.getProducts();
      const s = this.state;

      const filtered = all.filter((p) => {
        if (s.cat && !p.categories.some((c) => c.toLowerCase().includes(s.cat.toLowerCase()))) return false;
        if (s.region && p.region.toLowerCase() !== s.region.toLowerCase()) return false;
        if (s.size && !(p.attributes.size || []).some((sz) => sz.toLowerCase().includes(s.size.toLowerCase()))) return false;
        if (s.colour && !(p.attributes.colour || []).some((cl) => cl.toLowerCase().includes(s.colour.toLowerCase()))) return false;
        if (s.material && !(p.attributes.material || []).some((m) => m.toLowerCase().includes(s.material.toLowerCase()))) return false;
        if (p.price > s.maxPrice) return false;
        if (s.craft && p.craft_type !== s.craft) return false;
        if (s.availability && p.availability !== s.availability) return false;
        if (s.occasion && !(p.occasions || []).some((o) => o.toLowerCase() === s.occasion.toLowerCase())) return false;
        if (s.dispatch) {
          const maxD = p.dispatch_days ? p.dispatch_days[1] : 2;
          if (s.dispatch === '1-2' && maxD > 2) return false;
          if (s.dispatch === '3-7' && (maxD < 3 || maxD > 7)) return false;
          if (s.dispatch === '14-28' && maxD < 10) return false;
        }
        if (s.q) {
          const hay = `${p.name} ${p.region} ${p.categories.join(' ')} ${(p.tags || []).join(' ')} ${p.short_description}`.toLowerCase();
          if (!hay.includes(s.q.toLowerCase())) return false;
        }
        return true;
      });

      filtered.sort((a, b) => {
        if (s.sort === 'price-asc') return a.price - b.price;
        if (s.sort === 'price-desc') return b.price - a.price;
        if (s.sort === 'rating') return b.rating - a.rating;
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
            window.sessionStorage.setItem('rg_shop_scroll_y', String(window.scrollY));
            window.sessionStorage.setItem('rg_shop_scroll_path', window.location.pathname);
            window.sessionStorage.setItem('rg_shop_return', '1');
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
              this.state.limit = 12;
              this.syncToUrl();
              this.render();
            }
          });
          form.addEventListener('input', (e) => {
            if (e.target.name === 'maxPrice') {
              this.state.maxPrice = Number(e.target.value);
              const lbl = document.getElementById('rg-price-range-label');
              if (lbl) lbl.textContent = window.RG.data.formatPKR(this.state.maxPrice);
              clearTimeout(this._inputTimer);
              this._inputTimer = setTimeout(() => {
                this.state.limit = 12;
                this.syncToUrl();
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
              this.syncToUrl();
              this.render();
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
              this.state.limit += 12;
              this.render();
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
                  this.state.limit = 12;
                  this.syncToUrl();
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
                this.state.limit = 12;
                this.syncToUrl();
                this.render();
              });
            }
          },

          clearAll() {
            this.state = {
              cat: '', region: '', size: '', colour: '', material: '',
              maxPrice: MAX_PRICE_CEILING, craft: '', availability: '', occasion: '',
              dispatch: '', q: '', sort: 'featured', columns: this.state.columns, limit: 12
            };
            const form = document.getElementById('rg-filter-form');
            if (form) form.reset();
            const sortSel = document.getElementById('rg-sort-select');
            if (sortSel) sortSel.value = 'featured';
            const searchInp = document.getElementById('rg-page-search-input');
            if (searchInp) searchInp.value = '';
            this.syncToUrl();
            this.render();
          },

          render() {
            this.updateRegionHeaderIfPresent();
            this.updateCategoryHeaderIfPresent();

            const grid = document.getElementById('rg-shop-products-grid');
            if (!grid) return;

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

            document.querySelectorAll('[data-rg-result-count]').forEach((el) => {
              el.textContent = `Showing ${visible.length} of ${matched.length} authentic products`;
            });

            const activeEntries = [];
            const labels = {
              cat: 'Category', region: 'Region', size: 'Size', colour: 'Colour',
              material: 'Material', craft: 'Craft', availability: 'Availability',
              occasion: 'Occasion', dispatch: 'Dispatch', q: 'Search'
            };
            Object.keys(labels).forEach((k) => {
              if (this.state[k]) activeEntries.push({ key: k, label: `${labels[k]}: ${this.state[k]}` });
            });
            if (this.state.maxPrice < MAX_PRICE_CEILING) {
              activeEntries.push({ key: 'maxPrice', label: `Max: ${window.RG.data.formatPKR(this.state.maxPrice)}` });
            }

            const chipsWrap = document.getElementById('rg-active-filter-chips');
            if (chipsWrap) {
              if (activeEntries.length) {
                chipsWrap.innerHTML = activeEntries.map((item) => `
            <button type="button" class="rg-chip" data-rg-remove-filter="${escHtml(item.key)}" aria-label="Remove filter ${escHtml(item.label)}">
              ${escHtml(item.label)} <span aria-hidden="true">✕</span>
            </button>
          `).join('') + `<button type="button" class="rg-btn rg-btn--outline rg-btn--sm" id="rg-clear-all-filters">Clear all</button>`;

                  chipsWrap.querySelectorAll('[data-rg-remove-filter]').forEach((btn, idx) => {
                    btn.addEventListener('click', () => {
                      const key = btn.getAttribute('data-rg-remove-filter');
                      this._pendingFocusKey = idx;
                      this.state[key] = key === 'maxPrice' ? MAX_PRICE_CEILING : '';
                      this.syncToUrl();
                      this.render();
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
                chipsWrap.innerHTML = '';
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
              grid.innerHTML = `
          <li class="rg-empty-box">
            <h2>No pieces match all these filters.</h2>
            ${activeEntries.length ? `<div class="rg-flex-wrap rg-mb-4">${activeEntries.map((item) => `<span class="rg-chip">${escHtml(item.label)}</span>`).join('')}</div>` : ''}
            <p class="rg-empty-box__desc">Try broadening your price range, clearing a region filter, or requesting a custom-measured piece.</p>
            <div class="rg-flex-wrap">
              <button type="button" class="rg-btn rg-btn--primary" id="rg-empty-reset-btn">Reset All Filters</button>
              <a href="custom-orders.html" class="rg-btn rg-btn--outline">Request Custom Order</a>
            </div>
          </li>
        `;
              const resetBtn = document.getElementById('rg-empty-reset-btn');
              if (resetBtn) resetBtn.addEventListener('click', () => this.clearAll());
            } else {
              grid.style.opacity = '0.45';
              this._renderTimer = setTimeout(() => {
                grid.innerHTML = visible.map((p) => window.RG.ui.renderProductCard(p)).join('');
                grid.style.opacity = '1';
                if (window.RG.productVideo) {
                  window.RG.productVideo.mount(grid);
                }
              }, 50);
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
