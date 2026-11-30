/* ==========================================================================
 ReGongches Main Application Bootstrapper (assets/js/main.js)
 Initialises global header/footer interactions, theme presets, search,
 mini-cart, compare tray, gift finder quiz, cap size finder, hotspots,
 before/after craft slider, reading progress, and page controllers.
 ========================================================================== */
(function (window, document) {
  'use strict';

  const THEME_KEY = 'rg_theme_preset_v1';
  const ANN_KEY = 'rg_announcement_dismissed_v1';
  const VISITED_KEY = 'rg_first_visit_done_v1';
  const HELPFUL_KEY = 'rg_helpful_reviews_v1';

  function escHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function safeUrl(url) {
    const s = String(url || '').trim();
    if (!s) return '';
    if (/^(https?:\/\/|mailto:|tel:|data:image\/[a-z]+;base64,|[a-z0-9_./-])/i.test(s) && !/^(javascript|vbscript|data:text):/i.test(s)) {
      return s;
    }
    return '';
  }

  function debounce(fn, delay) {
    let timer = null;
    return function () {
      const ctx = this;
      const args = arguments;
      clearTimeout(timer);
      timer = setTimeout(() => fn.apply(ctx, args), delay);
    };
  }

  function initThemePresets() {
    const ALLOWED_THEMES = new Set(['heritage', 'mountain-night', 'minimal-gallery', 'festive', 'walnut-ochre']);
    const params = new URLSearchParams(window.location.search);
    const rawUrlTheme = params.get('theme');
    const urlTheme = ALLOWED_THEMES.has(rawUrlTheme) ? rawUrlTheme : null;
    let saved = null;
    try {
      const rawSaved = window.localStorage.getItem(THEME_KEY);
      if (ALLOWED_THEMES.has(rawSaved)) saved = rawSaved;
    } catch (e) { }

    const active = urlTheme || saved || 'heritage';
    document.documentElement.setAttribute('data-theme', active);

    const switcher = document.getElementById('rg-style-switcher');
    if (switcher) {
      if (params.get('styles') === '1') {
        switcher.hidden = false;
      }
      switcher.querySelectorAll('[data-rg-theme-set]').forEach((btn) => {
        btn.classList.toggle('is-active', btn.getAttribute('data-rg-theme-set') === active);
        btn.addEventListener('click', () => {
          const next = btn.getAttribute('data-rg-theme-set');
          if (!ALLOWED_THEMES.has(next)) return;
          document.documentElement.setAttribute('data-theme', next);
          try { window.localStorage.setItem(THEME_KEY, next); } catch (e) { }
          switcher.querySelectorAll('[data-rg-theme-set]').forEach((b) => b.classList.toggle('is-active', b === btn));
          window.RG.ui.toast(`Switched theme preset to "${next}"`);
        });
      });
    }
  }

  function initFirstVisitLoader() {
    const loader = document.getElementById('rg-first-visit-loader');
    if (!loader) return;
    let visited = false;
    try { visited = Boolean(window.sessionStorage.getItem(VISITED_KEY)); } catch (e) { }
    if (visited) {
      loader.remove();
      return;
    }
    try { window.sessionStorage.setItem(VISITED_KEY, '1'); } catch (e) { }
    const dismiss = () => { if (loader.parentNode) loader.remove(); };
    loader.addEventListener('click', dismiss);
    setTimeout(dismiss, 850);
  }

  function initAnnouncementBar() {
    const bar = document.getElementById('rg-announcement-bar');
    const textEl = document.getElementById('rg-announcement-text');
    const closeBtn = document.getElementById('rg-announcement-close');
    if (!bar) return;

    try {
      if (window.localStorage.getItem(ANN_KEY) === '1') {
        bar.hidden = true;
        return;
      }
    } catch (e) { }

    const msgs = (window.RG.data.getConfig().announcements) || [];
    if (textEl && msgs.length > 1) {
      let idx = 0;
      setInterval(() => {
        idx = (idx + 1) % msgs.length;
        textEl.textContent = msgs[idx];
      }, 4500);
    }

    if (closeBtn) {
      closeBtn.addEventListener('click', () => {
        bar.hidden = true;
        try { window.localStorage.setItem(ANN_KEY, '1'); } catch (e) { }
      });
    }
  }

  function initStickyHeaderAndMenus() {
    const header = document.querySelector('.site-header');
    const backToTop = document.getElementById('rg-back-to-top');
    const readingBar = document.getElementById('rg-reading-progress');
    let lastY = window.scrollY;
    let scrollTicking = false;

    window.addEventListener('scroll', () => {
      const syncScrollUI = () => {
        scrollTicking = false;
        const y = window.scrollY;
        if (header) {
          header.classList.toggle('is-scrolled', y > 40);
          if (y > 220 && y > lastY + 8) {
            header.classList.add('is-hidden');
          } else if (y < lastY - 8 || y <= 80) {
            header.classList.remove('is-hidden');
          }
        }
        if (backToTop) {
          backToTop.classList.toggle('is-visible', y > 450);
        }
        if (readingBar) {
          const docH = Math.max(1, document.documentElement.scrollHeight - window.innerHeight);
          const pct = Math.min(100, Math.max(0, (y / docH) * 100));
          readingBar.style.width = `${pct}%`;
        }
        lastY = y;
      };

      syncScrollUI();
      window.addEventListener('scroll', () => {
        if (!scrollTicking) {
          scrollTicking = true;
          window.requestAnimationFrame(syncScrollUI);
        }
      }, { passive: true });

      if (backToTop) {
        backToTop.addEventListener('click', () => {
          window.scrollTo({ top: 0, behavior: 'smooth' });
        });
      }

      document.querySelectorAll('.menu-item-has-children').forEach((item) => {
        const toggleBtn = item.querySelector('[data-rg-mega-toggle]');
        if (toggleBtn) {
          toggleBtn.addEventListener('click', (e) => {
            e.preventDefault();
            const wasOpen = item.classList.contains('is-open');
            // Close other open desktop dropdowns first
            document.querySelectorAll('.menu-item-has-children.is-open').forEach((other) => {
              if (other !== item) {
                other.classList.remove('is-open');
                const otBtn = other.querySelector('[data-rg-mega-toggle]');
                if (otBtn) otBtn.setAttribute('aria-expanded', 'false');
              }
            });
            const open = !wasOpen;
            item.classList.toggle('is-open', open);
            toggleBtn.setAttribute('aria-expanded', String(open));
          });
        }
      });

      // Close desktop dropdowns on outside click
      document.addEventListener('click', (e) => {
        if (!e.target.closest('.main-navigation')) {
          document.querySelectorAll('.menu-item-has-children.is-open').forEach((item) => {
            item.classList.remove('is-open');
            const tb = item.querySelector('[data-rg-mega-toggle]');
            if (tb) tb.setAttribute('aria-expanded', 'false');
          });
        }
      });

      // Close desktop mega-menus on Escape key (overlay Escape handled globally below)
      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          document.querySelectorAll('.menu-item-has-children.is-open').forEach((item) => {
            const focusInside = item.contains(document.activeElement);
            item.classList.remove('is-open');
            const tb = item.querySelector('[data-rg-mega-toggle]');
            if (tb) {
              tb.setAttribute('aria-expanded', 'false');
              if (focusInside) tb.focus({ preventScroll: true });
            }
          });
        }
      });

      // Mobile Drawer Accordion Toggles
      document.querySelectorAll('.rg-mobile-acc-item').forEach((item) => {
        const content = item.querySelector('.rg-mobile-acc-content');
        if (content) content.inert = !item.classList.contains('is-open');
      });
      document.querySelectorAll('[data-rg-accordion-toggle]').forEach((btn) => {
        btn.addEventListener('click', () => {
          const item = btn.closest('.rg-mobile-acc-item');
          if (!item) return;
          const isOpen = item.classList.toggle('is-open');
          btn.setAttribute('aria-expanded', String(isOpen));
          const content = item.querySelector('.rg-mobile-acc-content');
          if (content) {
            content.inert = !isOpen;
            content.style.maxHeight = isOpen ? content.scrollHeight + 30 + 'px' : '0px';
          }
        });
      });

      document.querySelectorAll('[data-district]').forEach((path) => {
        const id = path.getAttribute('data-district');
        const reg = window.RG.data.getRegionById(id);
        path.setAttribute('tabindex', '0');
        path.setAttribute('role', 'button');
        if (reg) {
          path.setAttribute('aria-label', `${reg.name} District — ${reg.division}, ${reg.elevation} (${reg.productCount} pieces)`);
        }
        const showPreview = () => {
          document.querySelectorAll('[data-district]').forEach((p) => p.classList.toggle('is-active', p.getAttribute('data-district') === id));
          if (!reg) return;
          document.querySelectorAll('[data-rg-map-preview]').forEach((box) => {
            box.innerHTML = `
 <span class="rg-badge rg-badge--handmade">${escHtml(reg.division)} · ${escHtml(reg.elevation)}</span>
 <h4 style="margin-block:6px 4px;">${escHtml(reg.name)} District (${reg.productCount} pieces)</h4>
 <p style="font-size:var(--text-xs);color:var(--text-secondary);margin-block-end:8px;">${escHtml(reg.shortDescription)}</p>
 <a href="region.html?region=${encodeURIComponent(reg.id)}" class="rg-btn rg-btn--primary rg-btn--sm">Explore ${escHtml(reg.name)} →</a>
 <p class="rg-text-sm rg-text-muted">${escHtml(reg.division)} · ${escHtml(reg.elevation)}</p>
 <p class="rg-mega-col__title">${escHtml(reg.name)} District (${Number(reg.productCount) || 0} pieces)</p>
 <p class="rg-text-sm rg-mb-4">${escHtml(reg.shortDescription)}</p>
 <a href="region.html?region=${encodeURIComponent(reg.id)}" class="rg-btn rg-btn--primary rg-btn--sm">Explore ${escHtml(reg.name)}</a>
 `;
          });
        };
        path.addEventListener('focus', showPreview);
        path.addEventListener('mouseenter', showPreview);
        path.addEventListener('keydown', (e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            window.location.href = `region.html?region=${encodeURIComponent(id)}`;
          }
        });
        path.addEventListener('click', () => {
          if (window.navigateToRoute) {
            window.navigateToRoute(`region.html?region=${encodeURIComponent(id)}`);
          } else {
            window.location.href = `region.html?region=${encodeURIComponent(id)}`;
          }
        });
      });

      document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') {
          document.querySelectorAll('.menu-item-has-children.is-open').forEach((m) => m.classList.remove('is-open'));
          document.querySelectorAll('[data-rg-hotspot].is-open').forEach((p) => {
            p.classList.remove('is-open');
            p.setAttribute('aria-expanded', 'false');
          });
          window.RG.ui.closeAllOverlays();
        }
      });
    }

 function initSearchOverlay() {
        const overlay = document.getElementById('rg-search-overlay');
        const input = document.getElementById('rg-search-overlay-input') || document.getElementById('rg-search-input');
        const resultsBox = document.getElementById('rg-search-instant-results') || document.getElementById('rg-search-results');
        if (!overlay || !input || !resultsBox) return;
        if (!overlay || !input || !resultsBox || !window.RG || !window.RG.search) return;

        let activeIndex = -1;
        input.setAttribute('aria-controls', resultsBox.id);

        const renderInstant = (term) => {
          activeIndex = -1;
          input.removeAttribute('aria-activedescendant');
          const res = window.RG.search.query(term);
          const fmt = window.RG.data.formatPKR;
          const recentList = window.RG.search.getRecentSearches();
          const popularChips = ['Gilgiti cap', 'Hunza shawl', 'Pattu waistcoat', 'Skardu cap', 'Heritage gift set'];

          if (!term.trim()) {
            resultsBox.innerHTML = `
 <div style="padding-block-start:14px;display:grid;gap:12px;">
 <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
 <span style="font-size:12px;color:var(--text-secondary);font-weight:600;">Popular searches:</span>
 <div class="rg-search-chips-wrap">
 <div class="rg-search-chip-row">
 <span class="rg-search-label">Popular searches:</span>
 ${popularChips.map((c) => `<button type="button" class="rg-chip" data-rg-search-chip="${escHtml(c)}">${escHtml(c)}</button>`).join('')}
 </div>
 ${recentList.length ? `
 <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
 <span style="font-size:12px;color:var(--text-secondary);font-weight:600;">Recent:</span>
 <div class="rg-search-chip-row">
 <span class="rg-search-label">Recent:</span>
 ${recentList.map((r) => `<button type="button" class="rg-chip" data-rg-search-chip="${escHtml(r)}">${escHtml(r)}</button>`).join('')}
 </div>
 ` : ''}
 </div>
 `;
            return;
          }

          if (!res.products.length && !res.journal.length && !res.regions.length && !(res.artisans && res.artisans.length)) {
            resultsBox.innerHTML = `<p style="padding-block:16px;color:var(--text-secondary);">We couldn't find '${escHtml(term)}'. Try 'cap', 'shawl' or 'waistcoat', or ask us on WhatsApp. We may have it in the workshop.</p>`;
            const totalMatches = res.products.length + res.regions.length + (res.artisans ? res.artisans.length : 0) + res.journal.length;
            if (!totalMatches) {
              resultsBox.innerHTML = `<p id="rg-search-status" class="rg-search-empty" role="status" aria-live="polite">We couldn't find '${escHtml(term)}'. Try 'cap', 'shawl' or 'waistcoat', or reach us on WhatsApp.</p>`;
              return;
            }

            const hi = (txt) => (window.RG.search.highlight ? window.RG.search.highlight(txt, term) : escHtml(txt));
            resultsBox.innerHTML = `
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:20px;padding-block-start:20px;">
 <p id="rg-search-status" class="rg-text-sm rg-text-muted" role="status" aria-live="polite">${totalMatches} results found for "${escHtml(term)}"</p>
 <div class="rg-search-grid">
 <div>
 <h4 style="font-size:var(--text-xs);text-transform:uppercase;margin-block-end:10px;">Matching Products (${res.products.length})</h4>
 <div style="display:grid;gap:10px;" id="rg-search-product-list">
 <p class="rg-search-col__title">Matching Products (${res.products.length})</p>
 <div class="rg-search-list" id="rg-search-product-list">
 ${res.products.slice(0, 5).map((p, idx) => {
              const thumbSrc = p.images && p.images[0] && p.images[0].src;
              const thumbSrc = safeUrl(p.images && p.images[0] && p.images[0].src);
              return `
 <a href="product.html?id=${encodeURIComponent(p.id)}" class="rg-search-item" data-search-idx="${idx}" style="display:flex;align-items:center;gap:10px;padding:8px;background:var(--bg-secondary);border-radius:4px;text-decoration:none;transition:background 120ms;">
 <a href="product.html?id=${encodeURIComponent(p.id)}" id="rg-search-opt-${idx}" class="rg-search-item" data-search-idx="${idx}">
 ${thumbSrc
                  ? `<img src="${escHtml(thumbSrc)}" alt="${escHtml(p.name)}" width="44" height="54" style="width:44px;height:54px;object-fit:cover;border-radius:2px;">`
                  : `<span style="width:44px;height:54px;flex:0 0 44px;border-radius:2px;overflow:hidden;border:1px solid var(--rg-border);">${window.RG.ui.renderMediaPlaceholder(p, 'thumb')}</span>`}
 <div>
 <strong style="font-size:var(--text-xs);display:block;color:var(--text-primary);">${hi(p.name)}</strong>
 <span style="font-size:11px;color:var(--text-secondary);">${hi(p.region)} · ${fmt(p.price)}</span>
 </div>
   ? `< img src = "${escHtml(thumbSrc)}" alt = "${escHtml(p.name)}" class="rg-search-item__thumb" width = "44" height = "54" loading = "lazy" > `
   : `< span class="rg-search-item__thumb-box" > ${ window.RG.ui.renderMediaPlaceholder(p, 'thumb') }</span > `}
 <span>
 <strong class="rg-search-item__name">${hi(p.name)}</strong>
 <span class="rg-search-item__meta">${hi(p.region)} · ${escHtml(fmt(p.sale_price || p.price))}</span>
 </span>
 </a>
 `;
            }).join('')}
 </div>
 </div>
 <div>
 <h4 style="font-size:var(--text-xs);text-transform:uppercase;margin-block-end:10px;">Regions, Artisans &amp; Journal</h4>
 <div style="display:grid;gap:8px;">
 <p class="rg-search-col__title">Regions, Artisans &amp; Journal</p>
 <div class="rg-search-list">
 ${res.regions.slice(0, 3).map((r) => `<a href="region.html?region=${encodeURIComponent(r.id)}" class="rg-chip">Region: ${hi(r.name)} (${Number(r.productCount) || 0})</a>`).join('')}
 ${(res.artisans || []).slice(0, 2).map((a) => `<a href="artisan.html?id=${encodeURIComponent(a.id)}" class="rg-chip">Artisan: ${hi(a.name)}</a>`).join('')}
 ${res.journal.slice(0, 3).map((j) => `<a href="journal-post.html?id=${encodeURIComponent(j.id)}" class="rg-search-item" style="font-size:var(--text-xs);font-weight:600;display:block;padding:4px 0;color:var(--text-primary);">📖 ${hi(j.title)}</a>`).join('')}
 ${res.journal.slice(0, 3).map((j) => `<a href="journal-post.html?id=${encodeURIComponent(j.id)}" class="rg-search-item rg-search-journal-link">${hi(j.title)}</a>`).join('')}
 </div>
 </div>
 </div>
 `;
          };

          input.addEventListener('input', () => renderInstant(input.value));
          const debouncedSearch = debounce(() => renderInstant(input.value), 150);
          input.addEventListener('input', debouncedSearch);

          // Keyboard Arrow navigation (ArrowDown / ArrowUp + Enter)
          // Keyboard Arrow navigation + Tab focus trap
          input.addEventListener('keydown', (e) => {
            const items = resultsBox.querySelectorAll('.rg-search-item');
            if (!items.length) return;

            if (e.key === 'ArrowDown') {
              e.preventDefault();
              activeIndex = (activeIndex + 1) % items.length;
              items.forEach((it, i) => it.classList.toggle('is-focused', i === activeIndex));
              if (items[activeIndex].id) input.setAttribute('aria-activedescendant', items[activeIndex].id);
              items[activeIndex].scrollIntoView({ block: 'nearest' });
            } else if (e.key === 'ArrowUp') {
              e.preventDefault();
              activeIndex = (activeIndex - 1 + items.length) % items.length;
              items.forEach((it, i) => it.classList.toggle('is-focused', i === activeIndex));
              if (items[activeIndex].id) input.setAttribute('aria-activedescendant', items[activeIndex].id);
              items[activeIndex].scrollIntoView({ block: 'nearest' });
            } else if (e.key === 'Enter') {
              if (activeIndex >= 0 && items[activeIndex]) {
              } else if (e.key === 'Enter' && activeIndex >= 0 && items[activeIndex]) {
                e.preventDefault();
                window.location.href = items[activeIndex].href;
              }
            });

          overlay.addEventListener('keydown', (e) => {
            if (e.key !== 'Tab' || !overlay.classList.contains('is-open')) return;
            const focusables = overlay.querySelectorAll('a[href], button:not([disabled]), input:not([disabled]), [tabindex]:not([tabindex="-1"])');
            if (!focusables.length) return;
            const first = focusables[0];
            const last = focusables[focusables.length - 1];
            if (e.shiftKey && document.activeElement === first) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && document.activeElement === last) {
              e.preventDefault();
              first.focus();
            }
          });

          overlay.addEventListener('click', (e) => {
            const chip = e.target.closest('[data-rg-search-chip]');
            if (chip) {
              input.value = chip.getAttribute('data-rg-search-chip');
              window.RG.search.saveSearchTerm(input.value);
              renderInstant(input.value);
              input.focus();
            }
          });
        }

        function initCapSizeSlider() {
          document.querySelectorAll('[data-rg-cap-slider]').forEach((slider) => {
            const wrap = slider.closest('.rg-cap-size-finder') || slider.parentElement;
            let unit = 'cm';

            const updateOut = () => {
              let cmVal = Number(slider.value);
              if (unit === 'in') {
                cmVal = Math.round(Number(slider.value) * 2.54);
              }
              const inches = (cmVal / 2.54).toFixed(1);

              let rec = 'Medium (M — 56–57 cm)';
              let bandScale = 140;
              if (cmVal <= 55.4) {
                rec = 'Small (S — 54–55 cm)';
                bandScale = 125;
              } else if (cmVal <= 57.4) {
                rec = 'Medium (M — 56–57 cm)';
                bandScale = 140;
              } else if (cmVal <= 59.4) {
                rec = 'Large (L — 58–59 cm)';
                bandScale = 155;
              } else {
                rec = 'Extra Large (XL — 60–61 cm)';
                bandScale = 170;
              }

              const out = document.getElementById(slider.getAttribute('data-rg-cap-slider'));
              if (out) {
                out.innerHTML = `
 <div style="margin-block-end:8px;">
 Circumference: <strong>${cmVal} cm (${inches} in)</strong> → Recommended Size: <span class="rg-badge rg-badge--verified" style="font-size:13px;">${rec}</span>
 <div class="rg-cap-summary">
 Circumference: <strong>${cmVal} cm (${inches} in)</strong> — Recommended Size: <span class="rg-cap-rec">${escHtml(rec)}</span>
 </div>
 <div class="rg-headband-visual" aria-hidden="true">
 <div class="rg-headband-ring" style="width:${bandScale}px;">
 <div class="rg-headband-ring">
 <span>${cmVal} cm</span>
 </div>
 </div>
 <details style="font-size:12px;color:var(--text-secondary);margin-block-start:10px;background:var(--bg-secondary);padding:8px 12px;border-radius:var(--radius-editorial);">
 <summary style="cursor:pointer;font-weight:600;color:var(--brand-primary);">I don't have a measuring tape</summary>
 <p style="margin-block:6px 0;">
 <details class="rg-cap-details">
 <summary>I don't have a measuring tape</summary>
 <p>
 Wrap a phone charging cable, string, or ribbon 1 cm above your eyebrows. Mark where it meets, then lay it flat against a 30 cm school ruler or use a 1000 PKR banknote (which measures exactly 13.2 cm in length) to calculate your head circumference.
 </p>
 </details>
 `;
                const ring = out.querySelector('.rg-headband-ring');
                if (ring) ring.style.setProperty('--band-width', `${bandScale}px`);
              }
            };

            slider.addEventListener('input', updateOut);
            updateOut();
          });
        }

        function initBeforeAfterSliders() {
          document.querySelectorAll('[data-rg-ba-slider],.rg-compare-slider').forEach((wrap) => {
            const range = wrap.querySelector('input[type="range"]');
            const beforeLayer = wrap.querySelector('.rg-ba-slider__before,.rg-compare-slider__before');
            const handle = wrap.querySelector('.rg-ba-slider__handle');
            if (!range || !beforeLayer) return;
            const sync = () => {
              const val = `${range.value}%`;
              beforeLayer.style.width = val;
              if (handle) handle.style.insetInlineStart = val;
            };
            range.addEventListener('input', sync);
            sync();
          });
        }

        function initGlobalDelegation() {
          document.addEventListener('click', (e) => {
            const target = e.target;

            // Add to cart button
            const addBtn = target.closest('[data-rg-add-to-cart]');
            if (addBtn) {
              e.preventDefault();
              const pid = addBtn.getAttribute('data-rg-add-to-cart');
              const prod = window.RG.cart.addItem(pid, 1);
              if (prod) {
                window.RG.ui.openDrawer('rg-minicart-drawer');
                window.RG.ui.toast(`Added "${prod.name}" to your bag.`);
              }
              return;
            }

            // Quick view button
            const qvBtn = target.closest('[data-rg-quick-view]');
            if (qvBtn) {
              e.preventDefault();
              window.RG.ui.openQuickView(qvBtn.getAttribute('data-rg-quick-view'));
              return;
            }

            // Compare toggle button
            const cmpBtn = target.closest('[data-rg-compare-toggle]');
            if (cmpBtn) {
              e.preventDefault();
              window.RG.ui.toggleCompare(cmpBtn.getAttribute('data-rg-compare-toggle'));
              return;
            }

            if (target.closest('[data-rg-open-compare-modal]')) {
              e.preventDefault();
              window.RG.ui.openCompareModal();
              return;
            }

            if (target.closest('[data-rg-clear-compare]')) {
              e.preventDefault();
              window.RG.ui.clearCompare();
              return;
            }

            // Gift Finder Quiz trigger
            if (target.closest('[data-rg-open-quiz]')) {
              e.preventDefault();
              if (window.RG.ui.openGiftFinderModal) {
                window.RG.ui.openGiftFinderModal();
              }
              return;
            }

            // Compare tray single chip remove
            const cmpRem = target.closest('[data-rg-compare-remove]');
            if (cmpRem) {
              e.preventDefault();
              window.RG.ui.toggleCompare(cmpRem.getAttribute('data-rg-compare-remove'));
              return;
            }

            // Review photo lightbox trigger
            const lightboxBtn = target.closest('[data-rg-lightbox-img]');
            if (lightboxBtn) {
              e.preventDefault();
              const imgSrc = lightboxBtn.getAttribute('data-rg-lightbox-img');
              const imgSrc = safeUrl(lightboxBtn.getAttribute('data-rg-lightbox-img'));
              const modal = document.getElementById('rg-quickview-modal');
              const body = document.getElementById('rg-quickview-body');
              if (modal && body && imgSrc) {
                body.innerHTML = `
 <figure style="margin:0;text-align:center;">
 <img src="${escHtml(imgSrc)}" alt="Customer heritage review photo" style="width:100%;max-height:76vh;object-fit:contain;border-radius:var(--radius-card);margin-inline:auto;">
 <figcaption style="font-size:var(--text-xs);color:var(--text-secondary);margin-block-start:10px;">Verified customer photo preview</figcaption>
 <figure class="rg-lightbox-figure">
 <img src="${escHtml(imgSrc)}" alt="Customer heritage review photo">
 <figcaption>Verified customer photo preview</figcaption>
 </figure>
 `;
                window.RG.ui.openModal('rg-quickview-modal');
              }
              return;
            }

            // Review helpful vote trigger
            const helpfulBtn = target.closest('[data-rg-helpful-btn]');
            if (helpfulBtn) {
              e.preventDefault();
              const revId = helpfulBtn.getAttribute('data-rg-helpful-btn');
              let votedIds = [];
              try {
                votedIds = JSON.parse(window.localStorage.getItem(HELPFUL_KEY) || '[]');
              } catch (err) { }
              const alreadyVoted = votedIds.includes(revId);
              const countMatch = (helpfulBtn.textContent || '').match(/\d+/);
              const currentCount = countMatch ? Number(countMatch[0]) : 4;
              if (alreadyVoted) {
                votedIds = votedIds.filter((id) => id !== revId);
                const nextCount = Math.max(0, currentCount - 1);
                helpfulBtn.textContent = `Helpful (${nextCount})`;
                helpfulBtn.classList.remove('is-active');
                helpfulBtn.setAttribute('aria-pressed', 'false');
              } else {
                votedIds.push(revId);
                helpfulBtn.textContent = `Helpful (${currentCount + 1})`;
                helpfulBtn.classList.add('is-active');
                helpfulBtn.setAttribute('aria-pressed', 'true');
                window.RG.ui.toast('Marked review as helpful.');
              }
              try {
                window.localStorage.setItem(HELPFUL_KEY, JSON.stringify(votedIds));
              } catch (err) { }
              return;
            }

            // Swatch click on product card
            const swatch = target.closest('[data-rg-card-swatch], [data-rg-swatch-img]');
            if (swatch) {
              const card = swatch.closest('li.product');
              if (card) {
                card.querySelectorAll('.rg-swatch').forEach((s) => s.classList.remove('is-selected'));
                swatch.classList.add('is-selected');
                const primaryImg = card.querySelector('.rg-product-card__img-primary');
                const newSrc = swatch.getAttribute('data-rg-card-swatch') || swatch.getAttribute('data-rg-swatch-img');
                if (primaryImg && newSrc) primaryImg.src = newSrc;
              }
              return;
            }

            // Hotspot Direct Add to Cart
            const hsAdd = target.closest('[data-rg-add-hotspot]');
            if (hsAdd) {
              e.preventDefault();
              const pid = Number(hsAdd.getAttribute('data-rg-add-hotspot'));
              const prod = window.RG.data.getProductById(pid);
              if (prod) {
                window.RG.cart.addItem(pid, 1);
                window.RG.ui.animateFlyToCart(hsAdd);
                window.RG.ui.openDrawer('rg-minicart-drawer');
                const defaultSize = (prod.attributes && prod.attributes.size && prod.attributes.size[0]) || 'Standard';
                window.RG.ui.toast(`Added to your cart: ${prod.name}, ${defaultSize}. View cart`, { viewCart: true });
                document.querySelectorAll('[data-rg-cart-count]').forEach((b) => {
                  b.classList.add('is-bouncing');
                  setTimeout(() => b.classList.remove('is-bouncing'), 400);
                });
              }
              return;
            }

            const pin = target.closest('[data-rg-hotspot]');
            if (pin) {
              e.preventDefault();
              const wasOpen = pin.classList.contains('is-open');
              document.querySelectorAll('[data-rg-hotspot].is-open').forEach((p) => {
                p.classList.remove('is-open');
                p.setAttribute('aria-expanded', 'false');
              });
              if (!wasOpen) {
                pin.classList.add('is-open');
                pin.setAttribute('aria-expanded', 'true');
              }
              return;
            }

            // Wishlist toggle
            const wlBtn = target.closest('[data-rg-wishlist-toggle]');
            if (wlBtn) {
              e.preventDefault();
              const pid = wlBtn.getAttribute('data-rg-wishlist-toggle');
              const added = window.RG.wishlist.toggle(pid);
              document.querySelectorAll(`[data-rg-wishlist-toggle="${pid}"]`).forEach((b) => {
                b.classList.toggle('is-active', added);
                b.setAttribute('aria-pressed', String(added));
              });
              if (added) {
                wlBtn.classList.add('is-bursting');
                setTimeout(() => wlBtn.classList.remove('is-bursting'), 450);
                window.RG.ui.toast('Saved to your wishlist');
              } else {
                window.RG.ui.toast('Removed from wishlist', {
                  undo: () => {
                    window.RG.wishlist.toggle(pid);
                    document.querySelectorAll(`[data-rg-wishlist-toggle="${pid}"]`).forEach((b) => {
                      b.classList.add('is-active');
                      b.setAttribute('aria-pressed', 'true');
                    });
                    window.RG.ui.toast('Saved to your wishlist');
                  }
                });
              }
              return;
            }

            // Open Size Guide Modal
            const sgBtn = target.closest('[data-rg-open-size-guide]');
            if (sgBtn) {
              e.preventDefault();
              window.RG.ui.openSizeGuideModal(sgBtn.getAttribute('data-rg-open-size-guide'));
              return;
            }

            // Size Guide Tab Switch
            const sgTab = target.closest('[data-size-tab]');
            if (sgTab) {
              window.RG.ui.openSizeGuideModal(sgTab.getAttribute('data-size-tab'));
              return;
            }

            // Open drawer / overlay triggers
            const openDrawerBtn = target.closest('[data-rg-open-drawer]');
            if (openDrawerBtn) {
              e.preventDefault();
              window.RG.ui.openDrawer(openDrawerBtn.getAttribute('data-rg-open-drawer'));
              return;
            }

            const openSearchBtn = target.closest('[data-rg-open-search]');
            if (openSearchBtn) {
              e.preventDefault();
              if (!document.querySelector('.rg-modal.is-open, .rg-drawer.is-open, .rg-search-overlay.is-open')) {
                window.RG.ui._lastFocusEl = openSearchBtn;
              }
              const ov = document.getElementById('rg-search-overlay');
              const backdrop = document.getElementById('rg-global-backdrop');
              if (ov) {
                ov.classList.add('is-open');
                ov.setAttribute('aria-hidden', 'false');
              }
              if (backdrop) backdrop.classList.add('is-open');
              const inp = document.getElementById('rg-search-overlay-input');
              if (inp) setTimeout(() => inp.focus(), 100);
              return;
            }

            if (target.closest('[data-rg-close-overlays]') || target.id === 'rg-global-backdrop') {
              window.RG.ui.closeAllOverlays();
              return;
            }

            if (target.closest('[data-rg-print-receipt]')) {
              window.print();
              return;
            }

            if (target.closest('[data-rg-toggle-styles]')) {
              const sw = document.getElementById('rg-style-switcher');
              if (sw) sw.hidden = !sw.hidden;
              return;
            }

            const inc = target.closest('[data-rg-cart-inc]');
            if (inc) {
              const key = inc.getAttribute('data-rg-cart-inc');
              const item = window.RG.cart.getState().items.find((i) => i.key === key);
              if (item) window.RG.cart.updateQty(key, item.qty + 1);
              return;
            }
            const dec = target.closest('[data-rg-cart-dec]');
            if (dec) {
              const key = dec.getAttribute('data-rg-cart-dec');
              const item = window.RG.cart.getState().items.find((i) => i.key === key);
              if (item) window.RG.cart.updateQty(key, item.qty - 1);
              return;
            }
            const rem = target.closest('[data-rg-cart-remove]');
            if (rem) {
              const removed = window.RG.cart.removeItem(rem.getAttribute('data-rg-cart-remove'));
              if (removed) {
                window.RG.ui.toast(`Removed "${removed.name}"`, {
                  undo: () => window.RG.cart.undoRemove()
                });
              }
              return;
            }
          });

          document.addEventListener('change', (e) => {
            if (e.target.matches('[data-rg-giftwrap-toggle]')) {
              window.RG.cart.setGiftWrap(e.target.checked);
            }
          });

          document.addEventListener('submit', (e) => {
            const form = e.target;
            if (!(form instanceof HTMLFormElement)) return;
            if (form.matches('.rg-newsletter-form')) {
              e.preventDefault();
              if (window.RG && window.RG.ui && typeof window.RG.ui.toast === 'function') {
                window.RG.ui.toast("You're in. Your first letter arrives with our next collection.");
              }
              form.reset();
              return;
            }
            if (form.matches('#rg-filter-form, .woocommerce-cart-form, #rg-single-product-form, #rg-search-page-form')) {
              e.preventDefault();
            }
          });
        }

        function initHeroBannerVideo() {
          const video = document.getElementById('rg-hero-video');
          const playPauseBtn = document.getElementById('rg-hero-play-pause-btn');
          const playPauseLabel = document.getElementById('rg-hero-play-pause-label');
          const pauseIcon = playPauseBtn ? playPauseBtn.querySelector('.rg-icon-pause') : null;
          const playIcon = playPauseBtn ? playPauseBtn.querySelector('.rg-icon-play') : null;
          const sceneButtons = document.querySelectorAll('.rg-hero__scene-btn');
          const fallbackImg = document.getElementById('rg-hero-fallback-img');

          if (!video) return;

          function updateBtnState(isPaused) {
            if (pauseIcon && playIcon) {
              pauseIcon.style.display = isPaused ? 'none' : 'inline-block';
              playIcon.style.display = isPaused ? 'inline-block' : 'none';
              pauseIcon.hidden = isPaused;
              playIcon.hidden = !isPaused;
            }
            if (playPauseLabel) {
              playPauseLabel.textContent = isPaused ? 'Play' : 'Pause';
            }
            if (playPauseBtn) {
              playPauseBtn.setAttribute('aria-label', isPaused ? 'Play background video' : 'Pause background video');
            }
          }

          const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
          if (prefersReducedMotion) {
            video.pause();
            if (fallbackImg) fallbackImg.classList.add('is-visible');
            updateBtnState(true);
          } else {
            const playPromise = video.play();
            if (playPromise !== undefined) {
              playPromise.then(() => {
                updateBtnState(false);
              }).catch(() => {
                updateBtnState(true);
                if (fallbackImg) fallbackImg.classList.add('is-visible');
              });
            }
          }

          video.addEventListener('play', () => {
            updateBtnState(false);
            if (fallbackImg) fallbackImg.classList.remove('is-visible');
          });

          video.addEventListener('pause', () => {
            updateBtnState(true);
          });

          if (playPauseBtn) {
            playPauseBtn.addEventListener('click', () => {
              if (video.paused) {
                video.play().catch(() => { });
              } else {
                video.pause();
              }
            });
          }

          sceneButtons.forEach((btn) => {
            btn.addEventListener('click', () => {
              const nextSrc = btn.getAttribute('data-video-src');
              const nextPoster = btn.getAttribute('data-video-poster');
              if (!nextSrc) return;

              sceneButtons.forEach((b) => b.classList.remove('is-active'));
              btn.classList.add('is-active');

              video.classList.add('is-hidden');
              setTimeout(() => {
                if (nextPoster) video.poster = nextPoster;
                video.src = nextSrc;
                video.load();
                video.play().then(() => {
                  video.classList.remove('is-hidden');
                  updateBtnState(false);
                }).catch(() => {
                  video.classList.remove('is-hidden');
                  updateBtnState(true);
                });
              }, 250);
            });
          });
        }

        function initHomeSections() {
          initHeroBannerVideo();

          const newRail = document.getElementById('rg-home-new-rail');
          if (newRail) {
            const list = window.RG.data.getProducts().filter((p) => p.is_new).slice(0, 8);
            newRail.innerHTML = `<ul class="products" style="display:contents;">${list.map((p) => window.RG.ui.renderProductCard(p)).join('')}</ul>`;
            newRail.innerHTML = `<ul class="products rg-rail__list">${list.map((p) => window.RG.ui.renderProductCard(p)).join('')}</ul>`;
          }

          const weddingGrid = document.getElementById('rg-home-wedding-grid');
          if (weddingGrid) {
            const list = window.RG.data.getProducts().filter((p) => (p.occasions || []).includes('Wedding')).slice(0, 4);
            weddingGrid.innerHTML = list.map((p) => window.RG.ui.renderProductCard(p)).join('');
          }

          const winterGrid = document.getElementById('rg-home-winter-grid');
          if (winterGrid) {
            const list = window.RG.data.getProducts().filter((p) => (p.tags || []).includes('winter warmers') || p.categories.includes('Shawls & Scarves')).slice(0, 4);
            const list = window.RG.data.getProducts().filter((p) => (p.tags || []).includes('winter warmers') || (p.categories || []).includes('Shawls & Scarves')).slice(0, 4);
            winterGrid.innerHTML = list.map((p) => window.RG.ui.renderProductCard(p)).join('');
          }

          const under3kGrid = document.getElementById('rg-home-under3k-grid');
          if (under3kGrid) {
            const list = window.RG.data.getProducts().filter((p) => p.price <= 3000).slice(0, 4);
            under3kGrid.innerHTML = list.map((p) => window.RG.ui.renderProductCard(p)).join('');
          }

          const reviewsGrid = document.getElementById('rg-home-reviews-grid');
          if (reviewsGrid) {
            if (reviewsGrid && window.RG.data.getReviews) {
              const allReviews = window.RG.data.getReviews() || [];
              const cardsHtml = allReviews.map((r) => window.RG.ui.renderReviewCard(r)).join('');
              // Duplicate for smooth continuous looping marquee
              reviewsGrid.innerHTML = cardsHtml + cardsHtml;
            }

            const journalGrid = document.getElementById('rg-home-journal-grid');
            if (journalGrid) {
              journalGrid.innerHTML = window.RG.data.getJournalPosts().slice(0, 3).map((j) => window.RG.ui.renderJournalCard(j)).join('');
              if (journalGrid && window.RG.data.getJournalPosts) {
                journalGrid.innerHTML = (window.RG.data.getJournalPosts() || []).slice(0, 3).map((j) => window.RG.ui.renderJournalCard(j)).join('');
              }

              const campaignGrid = document.getElementById('rg-campaign-calendar-grid');
              const campaignDetail = document.getElementById('rg-campaign-day-detail');
              if (campaignGrid) {
                const topics = [
                  'Day 1: The Story of ReGongches', 'Day 2: Blocking a Gilgiti Patti Cap', 'Day 3: Hunza Counted Cross-Stitch',
                  'Day 4: How to Measure Your Cap Size', 'Day 5: Washing Fleece in Glacier Water', 'Day 6: Pattu Waistcoat Tailoring',
                  'Day 7: Shigar Natural Walnut Dyeing', 'Day 8: Meet Ustad Karim ', 'Day 9: Caring for Highland Wool',
                  'Day 7: Shigar Natural Walnut Dyeing', 'Day 8: Meet Ustad Karim', 'Day 9: Caring for Highland Wool',
                  'Day 10: Styling for Campus Cultural Day', 'Day 11: Inside the Heritage Gift Box', 'Day 12: Diamond Eye Twill Weave',
                  'Day 13: Ghizer Soft Pakol Craft', 'Day 14: Why Origin Verification Matters', 'Day 15: Wedding Chugha Traditions'
                ];
                let html = '';
                for (let d = 1; d <= 30; d++) {
                  const unlocked = d <= 15;
                  const label = topics[d - 1] || `Day ${d}: Valley Craft & Heritage Drop`;
                  html += `
 <button type="button" class="rg-campaign-day ${unlocked ? 'is-unlocked' : 'is-locked'}" data-rg-campaign-day="${d}" data-rg-campaign-title="${label}">
 <span style="font-size:11px;text-transform:uppercase;color:var(--text-secondary);display:block;">Day ${d}</span>
 <strong style="font-size:12px;">${unlocked ? '✓ Revealed' : '🔒 Soon'}</strong>
 <button type="button" class="rg-campaign-day ${unlocked ? 'is-unlocked' : 'is-locked'}" data-rg-campaign-day="${d}" data-rg-campaign-title="${escHtml(label)}">
 <span class="rg-campaign-day__num">Day ${d}</span>
 <strong class="rg-campaign-day__state">${unlocked ? 'Revealed' : 'Soon'}</strong>
 </button>
 `;
                }
                campaignGrid.innerHTML = html;
                campaignGrid.querySelectorAll('[data-rg-campaign-day]').forEach((btn) => {
                  btn.addEventListener('click', () => {
                    const d = Number(btn.getAttribute('data-rg-campaign-day'));
                    const title = btn.getAttribute('data-rg-campaign-title');
                    if (campaignDetail) {
                      campaignDetail.innerHTML = `<strong>${title}</strong> — Thirty days of clothing, craftsmanship, stories and traditions from the mountains of Gilgit-Baltistan.`;
                      campaignDetail.innerHTML = `<strong>${escHtml(title)}</strong> — Thirty days of clothing, craftsmanship, stories and traditions from the mountains of Gilgit-Baltistan.`;
                    }
                    window.RG.ui.toast(d <= 15 ? title : `Day ${d} unlocks soon in the Threads of the North campaign.`);
                  });
                });
              }

              document.querySelectorAll('[data-rg-craft-step]').forEach((stepEl) => {
                if (stepEl.dataset.rgBound === '1') return;
                stepEl.dataset.rgBound = '1';
                stepEl.addEventListener('mouseenter', () => {
                  const imgPath = stepEl.getAttribute('data-rg-craft-img');
                  const imgPath = safeUrl(stepEl.getAttribute('data-rg-craft-img'));
                  const preview = document.getElementById('rg-craft-story-preview-img');
                  if (imgPath && preview) preview.src = imgPath;
                });
              });
            }

            function initSecondaryPages() {
              initCapSizeSlider();
              initBeforeAfterSliders();

              const wlGrid = document.getElementById('rg-wishlist-page-grid');
              if (wlGrid) {
                if (wlGrid && window.RG.wishlist) {
                  const renderWl = () => {
                    const prods = window.RG.wishlist.getProducts();
                    if (!prods.length) {
                      wlGrid.innerHTML = `<li style="grid-column:1/-1;text-align:center;padding:48px 20px;background:var(--bg-elevated);border-radius:var(--radius-card);border:1px solid var(--rg-border);"><h3 style="margin-block-end:8px;">Nothing saved yet.</h3><p style="margin-inline:auto;color:var(--text-secondary);max-width:440px;margin-block-end:20px;">Tap the heart on any piece to keep it here.</p><a href="shop.html" class="rg-btn rg-btn--primary">Start with our best-loved Gilgiti caps</a></li>`;
                      wlGrid.innerHTML = `<li class="rg-empty-box"><h3>Nothing saved yet.</h3><p class="rg-empty-box__desc">Tap the heart on any piece to keep it here.</p><a href="shop.html" class="rg-btn rg-btn--primary">Start with our best-loved Gilgiti caps</a></li>`;
                    } else {
                      wlGrid.innerHTML = prods.map((p) => window.RG.ui.renderProductCard(p)).join('');
                      if (window.RG.productVideo) window.RG.productVideo.mount(wlGrid);
                    }
                  };
                  renderWl();
                  if (wlGrid.dataset.rgBound !== '1') {
                    wlGrid.dataset.rgBound = '1';
                    window.addEventListener('rg:wishlist:updated', renderWl);
                  }
                }

                const artGrid = document.getElementById('rg-artisans-directory-grid');
                if (artGrid) {
                  if (artGrid && window.RG.data.getArtisans) {
                    const renderArts = (regionFilter = '') => {
                      const list = window.RG.data.getArtisans().filter((a) => !regionFilter || a.region.toLowerCase() === regionFilter.toLowerCase());
                      const list = (window.RG.data.getArtisans() || []).filter((a) => !regionFilter || a.region.toLowerCase() === regionFilter.toLowerCase());
                      artGrid.innerHTML = list.length
                        ? list.map((a) => window.RG.ui.renderArtisanCard(a)).join('')
                        : `<div style="grid-column:1/-1;text-align:center;padding:32px;background:var(--bg-elevated);border:1px solid var(--rg-border);border-radius:var(--radius-card);"><p style="margin:0 0 12px;color:var(--text-secondary);">No artisans documented for "${escHtml(regionFilter)}" yet.</p><button type="button" class="rg-btn rg-btn--outline rg-btn--sm" data-rg-reset-art-filter>Show All Regions</button></div>`;
 : `<div class="rg-empty-box"><p class="rg-empty-box__desc">No artisans documented for "${escHtml(regionFilter)}" yet.</p><button type="button" class="rg-btn rg-btn--outline rg-btn--sm" data-rg-reset-art-filter>Show All Regions</button></div>`;
                    const resetArt = artGrid.querySelector('[data-rg-reset-art-filter]');
                    if (resetArt) {
                      resetArt.addEventListener('click', () => {
                        const allBtn = document.querySelector('[data-rg-artisan-filter=""]');
                        if (allBtn) allBtn.click();
                      });
                    }
                  };
                  renderArts();
                  const artBtns = document.querySelectorAll('[data-rg-artisan-filter]');
                  artBtns.forEach((btn) => {
                    if (btn.dataset.rgBound === '1') return;
                    btn.dataset.rgBound = '1';
                    btn.setAttribute('aria-pressed', String(!btn.getAttribute('data-rg-artisan-filter')));
                    btn.addEventListener('click', () => {
                      artBtns.forEach((b) => {
                        const isCurrent = b === btn;
                        b.classList.toggle('rg-btn--secondary', isCurrent);
                        b.classList.toggle('rg-btn--outline', !isCurrent);
                        b.setAttribute('aria-pressed', String(isCurrent));
                      });
                      renderArts(btn.getAttribute('data-rg-artisan-filter'));
                    });
                  });
                }

                const singleArtBox = document.getElementById('rg-single-artisan-container');
                if (singleArtBox) {
                  if (singleArtBox && window.RG.data.getArtisanById) {
                    const params = new URLSearchParams(window.location.search);
                    const art = window.RG.data.getArtisanById(params.get('id') || 'artisan-1');
                    if (art) {
                      document.title = `${art.name} — ReGongches Artisans`;
                      const artProds = window.RG.data.getProducts().filter((p) => p.artisan_id === art.id);
                      singleArtBox.innerHTML = `
 <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(280px,1fr));gap:32px;align-items:center;background:var(--bg-elevated);padding:32px;border-radius:var(--radius-card);border:1px solid var(--rg-border);margin-block-end:40px;">
 <img src="${art.avatar}" alt="${art.name}" style="width:220px;height:220px;border-radius:50%;object-fit:cover;border:4px solid var(--brand-accent);margin-inline:auto;">
 <div class="rg-artisan-profile">
 <img src="${escHtml(safeUrl(art.avatar))}" alt="${escHtml(art.name)}" class="rg-artisan-profile__avatar">
 <div>
 <span class="rg-badge rg-badge--handmade">${art.district}</span>
 <h1 style="margin-block:8px;">${art.name}</h1>
 <p style="font-weight:600;color:var(--brand-primary);">${art.craft} · ${art.experienceYears} Years Experience</p>
 <blockquote style="font-style:italic;border-inline-start:3px solid var(--brand-accent);padding-inline-start:14px;margin-block:16px;">"${art.quote}"</blockquote>
 <p>${art.story}</p>
 <span class="rg-badge rg-badge--verified">${art.permissionStatus}</span>
 <p class="rg-text-sm rg-text-muted">${escHtml(art.district)}</p>
 <h1>${escHtml(art.name)}</h1>
 <p class="rg-artisan-profile__meta">${escHtml(art.craft)} · ${Number(art.experienceYears) || 0} Years Experience</p>
 <blockquote class="rg-artisan-profile__quote">"${escHtml(art.quote)}"</blockquote>
 <p>${escHtml(art.story)}</p>
 <p class="rg-text-sm rg-text-muted">${escHtml(art.permissionStatus)}</p>
 </div>
 </div>
 <h2 style="margin-block-end:20px;">Pieces Crafted by ${art.name}</h2>
 <h2 class="rg-mb-6">Pieces Crafted by ${escHtml(art.name)}</h2>
 <ul class="products">${artProds.map((p) => window.RG.ui.renderProductCard(p)).join('')}</ul>
 `;
                    }
                  }

                  const journalIndexGrid = document.getElementById('rg-journal-index-grid');
                  if (journalIndexGrid) {
                    if (journalIndexGrid && window.RG.data.getJournalPosts) {
                      const renderPosts = (cat = '') => {
                        const list = window.RG.data.getJournalPosts().filter((j) => !cat || j.category.toLowerCase().includes(cat.toLowerCase()));
                        const list = (window.RG.data.getJournalPosts() || []).filter((j) => !cat || j.category.toLowerCase().includes(cat.toLowerCase()));
                        journalIndexGrid.innerHTML = list.length
                          ? list.map((j) => window.RG.ui.renderJournalCard(j)).join('')
                          : `<div style="grid-column:1/-1;text-align:center;padding:32px;background:var(--bg-elevated);border:1px solid var(--rg-border);border-radius:var(--radius-card);"><p style="margin:0 0 12px;color:var(--text-secondary);">No journal stories in "${escHtml(cat)}" yet.</p><button type="button" class="rg-btn rg-btn--outline rg-btn--sm" data-rg-reset-journal-filter>View All Topics</button></div>`;
 : `<div class="rg-empty-box"><p class="rg-empty-box__desc">No journal stories in "${escHtml(cat)}" yet.</p><button type="button" class="rg-btn rg-btn--outline rg-btn--sm" data-rg-reset-journal-filter>View All Topics</button></div>`;
                      const resetJ = journalIndexGrid.querySelector('[data-rg-reset-journal-filter]');
                      if (resetJ) {
                        resetJ.addEventListener('click', () => {
                          const allBtn = document.querySelector('[data-rg-journal-cat=""]');
                          if (allBtn) allBtn.click();
                        });
                      }
                    };
                    renderPosts();
                    const journalBtns = document.querySelectorAll('[data-rg-journal-cat]');
                    journalBtns.forEach((btn) => {
                      if (btn.dataset.rgBound === '1') return;
                      btn.dataset.rgBound = '1';
                      btn.setAttribute('aria-pressed', String(!btn.getAttribute('data-rg-journal-cat')));
                      btn.addEventListener('click', () => {
                        journalBtns.forEach((b) => {
                          const isCurrent = b === btn;
                          b.classList.toggle('rg-btn--secondary', isCurrent);
                          b.classList.toggle('rg-btn--outline', !isCurrent);
                          b.setAttribute('aria-pressed', String(isCurrent));
                        });
                        renderPosts(btn.getAttribute('data-rg-journal-cat'));
                      });
                    });
                  }

                  const singleJournalBox = document.getElementById('rg-single-journal-container');
                  if (singleJournalBox) {
                    if (singleJournalBox && window.RG.data.getJournalPostById) {
                      const params = new URLSearchParams(window.location.search);
                      const post = window.RG.data.getJournalPostById(params.get('id') || 'journal-1');
                      const breadcrumbEl = document.getElementById('rg-product-breadcrumb-current');
                      if (breadcrumbEl && post) breadcrumbEl.textContent = post.title;
                      if (post) {
                        document.title = `${post.title} — ReGongches Cultural Journal`;
                        const relProds = (post.relatedProductIds || []).map((id) => window.RG.data.getProductById(id)).filter(Boolean);
                        singleJournalBox.innerHTML = `
 <article class="post" style="max-width:820px;margin-inline:auto;">
 <span class="rg-badge rg-badge--handmade">${post.category}</span>
 <h1 class="entry-title" style="margin-block:12px;">${post.title}</h1>
 <p style="font-size:var(--text-xs);color:var(--text-secondary);">By ${post.author} · ${post.date} · ${post.readingTime}</p>
 <img src="${post.image}" alt="${post.title}" style="width:100%;max-height:420px;object-fit:cover;border-radius:var(--radius-card);margin-block:24px;">
 <div style="background:var(--bg-secondary);padding:16px 20px;border-radius:var(--radius-card);margin-block-end:24px;">
 <strong style="font-size:var(--text-xs);text-transform:uppercase;">Table of Contents</strong>
 <ul style="margin-block-start:8px;display:grid;gap:6px;font-size:var(--text-sm);">
 ${(post.toc || []).map((t) => `<li><a href="#${t.id}" style="color:var(--brand-primary);text-decoration:underline;">${t.label}</a></li>`).join('')}
 <article class="post rg-journal-article">
 <p class="rg-text-sm rg-text-muted">${escHtml(post.category)}</p>
 <h1 class="entry-title">${escHtml(post.title)}</h1>
 <p class="rg-text-sm rg-text-muted">By ${escHtml(post.author)} · ${escHtml(post.date)} · ${escHtml(post.readingTime)}</p>
 <img src="${escHtml(safeUrl(post.image))}" alt="${escHtml(post.title)}" class="rg-journal-article__hero">
 <div class="rg-journal-toc">
 <strong>Table of Contents</strong>
 <ul class="rg-journal-toc__list">
 ${(post.toc || []).map((t) => `<li><a href="#${encodeURIComponent(t.id)}">${escHtml(t.label)}</a></li>`).join('')}
 </ul>
 </div>
 <div class="entry-content" style="display:grid;gap:16px;">${post.content}</div>
 <div class="entry-content rg-stack-md">${post.content}</div>
 </article>
 <hr class="rg-stitch-line">
 <h3 style="margin-block-end:20px;">Featured Pieces from This Story</h3>
 <h2 class="rg-mb-6">Featured Pieces from This Story</h2>
 <ul class="products">${relProds.map((p) => window.RG.ui.renderProductCard(p)).join('')}</ul>
 `;
                      }
                    }

                    const giftBuilderForm = document.getElementById('rg-gift-builder-form');
                    if (giftBuilderForm) {
                      if (giftBuilderForm && giftBuilderForm.dataset.rgBound !== '1') {
                        giftBuilderForm.dataset.rgBound = '1';
                        const updateGiftBuilder = () => {
                          const capId = Number(giftBuilderForm.elements.gift_cap.value);
                          const shawlId = Number(giftBuilderForm.elements.gift_shawl.value);
                          const accId = Number(giftBuilderForm.elements.gift_acc.value);
                          const boxFee = Number(giftBuilderForm.elements.gift_box.value);

                          const p1 = window.RG.data.getProductById(capId);
                          const p2 = window.RG.data.getProductById(shawlId);
                          const p3 = window.RG.data.getProductById(accId);
                          const bundleTotal = (p1 ? p1.price : 0) + (p2 ? p2.price : 0) + (p3 ? p3.price : 0) + boxFee;
                          const discounted = Math.round(bundleTotal * 0.92);

                          const totalEl = document.getElementById('rg-gift-builder-total');
                          if (totalEl) totalEl.textContent = window.RG.data.formatPKR(discounted);
                        };
                        giftBuilderForm.addEventListener('change', updateGiftBuilder);
                        updateGiftBuilder();

                        giftBuilderForm.addEventListener('submit', (e) => {
                          e.preventDefault();
                          window.RG.cart.addItem(Number(giftBuilderForm.elements.gift_cap.value), 1);
                          window.RG.cart.addItem(Number(giftBuilderForm.elements.gift_shawl.value), 1);
                          window.RG.cart.addItem(Number(giftBuilderForm.elements.gift_acc.value), 1);
                          window.RG.cart.setGiftWrap(true, giftBuilderForm.elements.gift_message.value);
                          window.RG.ui.openDrawer('rg-minicart-drawer');
                          window.RG.ui.toast('Added your custom 3-piece Heritage Gift Set to your bag!');
                          window.RG.ui.toast('Added your custom 3-piece Heritage Gift Set to your bag.');
                        });
                      }

                      const faqSearch = document.getElementById('rg-faq-search-input');
                      if (faqSearch) {
                        if (faqSearch && faqSearch.dataset.rgBound !== '1') {
                          faqSearch.dataset.rgBound = '1';
                          const faqStatus = document.getElementById('rg-faq-search-status');
                          const faqCategories = document.querySelectorAll('.rg-faq-category');
                          const allItems = Array.from(document.querySelectorAll('[data-rg-faq-item]'));
                          let faqEmptyEl = document.getElementById('rg-faq-empty-state');
                          if (!faqEmptyEl && faqCategories.length) {
                            faqEmptyEl = document.createElement('div');
                            faqEmptyEl.id = 'rg-faq-empty-state';
                            faqEmptyEl.hidden = true;
                            faqEmptyEl.style.cssText = 'text-align:center;padding:32px;background:var(--bg-elevated);border:1px solid var(--rg-border);border-radius:var(--radius-card);margin-block-end:24px;';
                            faqEmptyEl.innerHTML = '<h3 style="margin-block-end:8px;">No matching FAQ answers</h3><p style="color:var(--text-secondary);margin-inline:auto;margin-block-end:16px;">Try a shorter keyword like sizing, COD, wool, or exchange.</p><button type="button" class="rg-btn rg-btn--outline rg-btn--sm" id="rg-faq-reset-btn">Clear Search</button>';
                            faqEmptyEl.className = 'rg-empty-box';
                            faqEmptyEl.innerHTML = '<h2>No matching FAQ answers</h2><p class="rg-empty-box__desc">Try a shorter keyword like sizing, COD, wool, or exchange.</p><button type="button" class="rg-btn rg-btn--outline rg-btn--sm" id="rg-faq-reset-btn">Clear Search</button>';
                            faqCategories[0].parentNode.insertBefore(faqEmptyEl, faqCategories[0]);
                            const clearFaqBtn = faqEmptyEl.querySelector('#rg-faq-reset-btn');
                            if (clearFaqBtn) {
                              clearFaqBtn.addEventListener('click', () => {
                                faqSearch.value = '';
                                faqSearch.dispatchEvent(new Event('input'));
                                filterFaq();
                                faqSearch.focus();
                              });
                            }
                          }

                          faqSearch.addEventListener('input', () => {
                            const filterFaq = () => {
                              const q = faqSearch.value.trim().toLowerCase();
                              let matchCount = 0;
                              allItems.forEach((item) => {
                                const match = !q || item.textContent.toLowerCase().includes(q);
                                item.hidden = !match;
                                if (match) matchCount++;
                                if (q && match) item.open = true;
                              });
                              faqCategories.forEach((cat) => {
                                const visibleInside = cat.querySelectorAll('[data-rg-faq-item]:not([hidden])').length;
                                cat.hidden = visibleInside === 0;
                              });
                              if (faqEmptyEl) faqEmptyEl.hidden = matchCount > 0;
                              if (faqStatus) {
                                faqStatus.textContent = q
                                  ? `Showing ${matchCount} of ${allItems.length} answers matching "${faqSearch.value.trim()}".`
                                  : `Showing all ${allItems.length} questions across ${faqCategories.length || 8} categories.`;
                              }
                            });
                        };
                        faqSearch.addEventListener('input', debounce(filterFaq, 150));
                      }

                      // Contact page order tracking lookup (RG-2026-0104 & RG-2026-0089)
                      const contactTrackForm = document.getElementById('rg-contact-track-form');
                      const contactTrackOut = document.getElementById('rg-contact-track-output');
                      if (contactTrackForm && contactTrackOut) {
                        if (contactTrackForm && contactTrackOut && contactTrackForm.dataset.rgBound !== '1') {
                          contactTrackForm.dataset.rgBound = '1';
                          contactTrackForm.addEventListener('submit', (e) => {
                            e.preventDefault();
                            const idVal = (contactTrackForm.elements.track_id.value || '').trim().toUpperCase();
                            const demoMap = {
                              'RG-2026-0104': { status: 'In Transit via Leopards Tracked Courier', dest: 'Islamabad Capital Territory', items: '1 × Traditional Gilgiti Cap (56 cm) + 1 × Embroidered Shawl', eta: 'Arriving Tomorrow by 5:00 PM' },
                              'RG-2026-0089': { status: 'Quality & Centimetre Verification Complete', dest: 'DHA Phase 5, Lahore', items: '1 × Executive Mountain Tribute Box', eta: 'Dispatched from Gilgit Hub — Est. 2 working days' }
                            };
                            const found = demoMap[idVal] || { status: 'Order Confirmed & Assigned to Artisan Guild', dest: 'Nationwide Tracked Route', items: 'Verified Heritage Order', eta: 'Standard 2–4 Working Days' };
                            contactTrackOut.hidden = false;
                            contactTrackOut.innerHTML = `
 <div style="padding:16px;background:var(--rg-success-bg);border-inline-start:4px solid var(--rg-success);border-radius:var(--radius-card);font-size:var(--text-sm);">
 <div class="rg-track-notice">
 <strong>Order ${escHtml(idVal || 'RG-2026-0104')}: ${escHtml(found.status)}</strong><br>
 <span>Destination: ${escHtml(found.dest)} · Items: ${escHtml(found.items)}</span><br>
 <span style="color:var(--rg-success);font-weight:600;">${escHtml(found.eta)}</span>
 <span class="rg-track-notice__eta">${escHtml(found.eta)}</span>
 </div>
 `;
                          });
                        }

                        document.querySelectorAll('[data-rg-demo-form]').forEach((form) => {
                          if (form.dataset.rgBound === '1') return;
                          form.dataset.rgBound = '1';
                          form.addEventListener('submit', (e) => {
                            e.preventDefault();
                            const msg = form.getAttribute('data-rg-demo-form') || 'Submitted successfully.';
                            window.RG.ui.toast(msg);
                            form.reset();
                          });
                        });
                      }

                      function updateWishlistBadges() {
                        const count = window.RG.wishlist ? window.RG.wishlist.getIds().length : 0;
                        document.querySelectorAll('[data-rg-wishlist-count]').forEach((el) => {
                          el.textContent = String(count);
                        });
                      }

                      window.RG = window.RG || {};
                      window.RG.reinitPageControllers = function () {
                        initHomeSections();
                        if (window.RG.filters) window.RG.filters.init();
                        if (window.RG.productPage) window.RG.productPage.init();
                        if (window.RG.checkout) window.RG.checkout.init();
                        if (window.RG.account) window.RG.account.init();
                        initSecondaryPages();
                        if (window.RG.productVideo) window.RG.productVideo.mount(document);
                        if (window.RG.motion) window.RG.motion.init();
                      };

                      function initActiveNavigation() {
                        const curPath = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase() || 'index.html';
                        const curSearch = window.location.search.toLowerCase();

                        const parseHref = (href) => {
                          try {
                            const u = new URL(href, window.location.href);
                            return {
                              path: (u.pathname.split('/').pop() || 'index.html').toLowerCase() || 'index.html',
                              search: u.search.toLowerCase(),
                            };
                          } catch (_) {
                            return { path: '', search: '' };
                          }
                        };

                        const applyActiveGroup = (anchors, onMatch) => {
                          const parsed = Array.from(anchors).map((a) => ({ a, ...parseHref(a.getAttribute('href') || '') }));
                          const exact = parsed.filter((x) => x.path === curPath && x.search === curSearch);
                          const targets = exact.length ? exact : parsed.filter((x) => x.path === curPath && !x.search);
                          targets.forEach(({ a }) => onMatch(a));
                        };

                        document.querySelectorAll('.main-navigation > .menu > .menu-item').forEach((item) => {
                          item.classList.remove('current-menu-item');
                        });
                        applyActiveGroup(
                          document.querySelectorAll('.main-navigation > .menu > .menu-item > a[href]'),
                          (a) => {
                            a.setAttribute('aria-current', 'page');
                            const item = a.closest('.menu-item');
                            if (item) item.classList.add('current-menu-item');
                          }
                        );

                        document.querySelectorAll('.rg-mobile-bottom-bar a[href]').forEach((a) => {
                          a.classList.remove('is-active');
                          a.removeAttribute('aria-current');
                        });
                        applyActiveGroup(
                          document.querySelectorAll('.rg-mobile-bottom-bar a[href]'),
                          (a) => {
                            a.classList.add('is-active');
                            a.setAttribute('aria-current', 'page');
                          }
                        );
                      }

                      document.addEventListener('DOMContentLoaded', () => {
                        initThemePresets();
                        initFirstVisitLoader();
                        initAnnouncementBar();
                        initStickyHeaderAndMenus();
                        initActiveNavigation();
                        initSearchOverlay();
                        initGlobalDelegation();

                        if (window.RG.ui) {
                          window.RG.ui.renderMiniCart();
                          window.RG.ui.renderCompareTray();
                        }
                        updateWishlistBadges();
                        if (window.RG.ui) {
                          window.addEventListener('rg:cart:updated', () => window.RG.ui.renderMiniCart());
                        }
                        window.addEventListener('rg:wishlist:updated', updateWishlistBadges);

                        window.RG.reinitPageControllers();
                      });
                    })(window, document);
