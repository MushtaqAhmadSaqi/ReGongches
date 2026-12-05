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

  function safeUrl(url, fallback = '#') {
    const raw = String(url || '').trim();
    if (!raw) return fallback;
    if (/^(https?:)?\/\//i.test(raw) || !/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw)) {
      return raw;
    }
    return fallback;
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

    let switcher = document.getElementById('rg-style-switcher');
    let toggle = document.querySelector('[data-rg-toggle-styles]');

    if (!switcher) {
      switcher = document.createElement('section');
      switcher.id = 'rg-style-switcher';
      switcher.className = 'rg-style-switcher';
      switcher.hidden = true;
      switcher.setAttribute('aria-label', 'Theme');

      const title = document.createElement('p');
      title.className = 'rg-style-switcher__title';
      title.textContent = 'Choose a theme';
      switcher.appendChild(title);

      const buttons = document.createElement('div');
      buttons.className = 'rg-style-switcher__btns';

      const themes = [
        ['heritage', 'Heritage'],
        ['mountain-night', 'Mountain Night'],
        ['minimal-gallery', 'Minimal'],
        ['festive', 'Festive'],
        ['walnut-ochre', 'Walnut & Ochre']
      ];

      themes.forEach(([theme, label]) => {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'rg-style-switcher__btn';
        button.setAttribute('data-rg-theme-set', theme);
        button.setAttribute('aria-label', `Use ${label} theme`);
        button.innerHTML = `<span class="rg-style-switcher__swatch rg-style-switcher__swatch--${theme}" aria-hidden="true"></span><span>${label}</span>`;
        buttons.appendChild(button);
      });

      switcher.appendChild(buttons);
      document.body.appendChild(switcher);
    }

    if (!toggle) {
      const mastActions = document.querySelector('.mast-actions');
      if (mastActions) {
        toggle = document.createElement('button');
        toggle.type = 'button';
        toggle.className = 'mast-action rg-theme-toggle';
        toggle.setAttribute('data-rg-toggle-styles', '');
        toggle.setAttribute('aria-label', 'Change theme');
        toggle.setAttribute('aria-controls', 'rg-style-switcher');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.innerHTML = '<svg aria-hidden="true" width="21" height="21"><use href="#icon-sparkles"></use></svg>';
        mastActions.insertBefore(toggle, mastActions.querySelector('[data-rg-open-search]')?.nextElementSibling || null);
      }
    }

    if (switcher) {
      if (params.get('styles') === '1') {
        switcher.hidden = false;
        if (toggle) toggle.setAttribute('aria-expanded', 'true');
      }
      document.addEventListener('click', (event) => {
        if (switcher.hidden || switcher.contains(event.target) || toggle?.contains(event.target)) return;
        switcher.hidden = true;
        toggle?.setAttribute('aria-expanded', 'false');
      }, { capture: true });
      switcher.querySelectorAll('[data-rg-theme-set]').forEach((btn) => {
        const isActive = btn.getAttribute('data-rg-theme-set') === active;
        btn.classList.toggle('is-active', isActive);
        btn.setAttribute('aria-pressed', isActive ? 'true' : 'false');
        btn.addEventListener('click', () => {
          const next = btn.getAttribute('data-rg-theme-set');
          if (!ALLOWED_THEMES.has(next)) return;
          document.documentElement.setAttribute('data-theme', next);
          try { window.localStorage.setItem(THEME_KEY, next); } catch (e) { }
          switcher.querySelectorAll('[data-rg-theme-set]').forEach((b) => {
            const selected = b === btn;
            b.classList.toggle('is-active', selected);
            b.setAttribute('aria-pressed', selected ? 'true' : 'false');
          });
          window.RG.ui.toast(`Switched theme preset to "${next}"`);
        });
      });
    }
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

    window.addEventListener('scroll', () => {
      const y = window.scrollY;
      if (header) {
        header.classList.toggle('is-scrolled', y > 40);
        if (y > 220 && y > lastY + 8) {
          header.classList.remove('is-hidden');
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
    }, { passive: true });

    if (backToTop) {
      backToTop.addEventListener('click', () => {
        window.scrollTo({ top: 0, behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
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
          window.RG.render(box, `
 <span class="rg-badge rg-badge--handmade">${escHtml(reg.division)} · ${escHtml(reg.elevation)}</span>
 <h4 class="detail-margin-block-1">${escHtml(reg.name)} District (${reg.productCount} pieces)</h4>
 <p class="detail-font-size-1">${escHtml(reg.shortDescription)}</p>
 <a href="region.html?region=${encodeURIComponent(reg.id)}" class="rg-btn rg-btn--primary rg-btn--sm">Explore ${escHtml(reg.name)} →</a>
 `);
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
      }
    });
  }

  function initSearchOverlay() {
    const overlay = document.getElementById('rg-search-overlay');
    const input = document.getElementById('rg-search-overlay-input') || document.getElementById('rg-search-input');
    const resultsBox = document.getElementById('rg-search-instant-results') || document.getElementById('rg-search-results');
    if (!overlay || !input || !resultsBox) return;

    const status = document.getElementById('rg-search-status');
    resultsBox.removeAttribute('aria-live');

    const renderInstant = (term) => {
      const suggested = window.RG.search.getSuggestedTerms();
      const chip = (value) => `<button type="button" class="rg-chip" data-rg-search-chip="${escHtml(value)}">${escHtml(value)}</button>`;
      if (!term.trim()) {
        const recent = window.RG.search.getRecentSearches();
        if (status) status.textContent = 'Search products, regions, makers or journal stories.';
        window.RG.render(resultsBox, `
          <h2 class="rg-search-results-heading">Try searching for</h2>
          <div class="rg-flex-wrap">${suggested.map(chip).join('')}</div>
          ${recent.length ? `
            <h2 class="rg-search-results-heading">Recent searches</h2>
            <div class="rg-flex-wrap">${recent.map(chip).join('')}</div>
          ` : ''}
        `);
        return;
      }

      const results = window.RG.search.query(term);
      const count = Object.values(results).reduce((sum, group) => sum + group.length, 0);
      if (!count) {
        if (status) status.textContent = window.RG.data.hasCatalog()
          ? `No matches for “${term}”. Try a shorter search.`
          : 'Product search is unavailable. Reload to try again.';
        window.RG.render(resultsBox, `
          <div class="rg-flex-wrap">${suggested.slice(0, 3).map(chip).join('')}</div>
          <p><a href="shop.html">Browse the collection</a></p>
        `);
        return;
      }

      if (status) status.textContent = `${count} ${count === 1 ? 'match' : 'matches'}. Use the arrow keys to move through suggestions.`;
      const fmt = window.RG.data.formatPKR;
      const otherLinks = [
        ...results.categories.slice(0, 3).map((category) => [`category.html?cat=${encodeURIComponent(category)}`, category]),
        ...results.regions.slice(0, 3).map((region) => [`region.html?region=${encodeURIComponent(region.id)}`, region.name]),
        ...results.artisans.slice(0, 2).map((artisan) => [`artisan.html?id=${encodeURIComponent(artisan.id)}`, artisan.name]),
        ...results.journal.slice(0, 3).map((post) => [`journal-post.html?id=${encodeURIComponent(post.id)}`, post.title])
      ];
      window.RG.render(resultsBox, `
        <div class="rg-search-groups">
          ${results.products.length ? `
            <section>
              <h2 class="rg-search-results-heading">Products</h2>
              ${results.products.slice(0, 5).map((product) => {
                const image = product.images?.[0];
                return `
                  <a href="product.html?id=${encodeURIComponent(product.id)}" class="rg-search-item detail-display-4">
                    ${image ? `<img src="${escHtml(image.card_src || image.src)}" alt="" width="44" height="54" class="detail-width-1">` : ''}
                    <span><strong>${escHtml(product.name)}</strong>
                      <small>${escHtml(product.region)} · ${fmt(product.sale_price || product.price)}</small>
                    </span>
                  </a>`;
              }).join('')}
              <a class="rg-btn rg-btn--outline rg-btn--sm" href="search.html?q=${encodeURIComponent(term)}">All product results</a>
            </section>` : ''}
          ${otherLinks.length ? `
            <section>
              <h2 class="rg-search-results-heading">Categories, makers and stories</h2>
              ${otherLinks.map(([href, label]) => `<a class="rg-search-item" href="${href}">${escHtml(label)}</a>`).join('')}
            </section>` : ''}
        </div>
      `);
    };

    input.maxLength = 120;
    input.addEventListener('input', () => renderInstant(input.value));
    input.addEventListener('focus', () => {
      window.RG.search.loadEditorialResults().then(() => {
        if (overlay.open && document.activeElement === input && input.value.trim()) renderInstant(input.value);
      });
    });
    input.form?.addEventListener('submit', () => window.RG.search.saveSearchTerm(input.value));

    overlay.addEventListener('keydown', (event) => {
      if (event.key !== 'ArrowDown' && event.key !== 'ArrowUp') return;
      const links = [...resultsBox.querySelectorAll('a[href], button')];
      const index = links.indexOf(event.target);
      if (!links.length || (event.target !== input && index < 0)) return;
      event.preventDefault();
      if (event.target === input) {
        links[event.key === 'ArrowDown' ? 0 : links.length - 1].focus();
      } else {
        const next = index + (event.key === 'ArrowDown' ? 1 : -1);
        (links[next] || input).focus();
      }
    });

    resultsBox.addEventListener('click', (event) => {
      const chip = event.target.closest('[data-rg-search-chip]');
      if (!chip) return;
      input.value = chip.getAttribute('data-rg-search-chip');
      input.focus();
      renderInstant(input.value);
    });
    renderInstant(input.value);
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
          window.RG.render(out, `
 <div class="detail-margin-block-end-1">
 Circumference: <strong>${cmVal} cm (${inches} in)</strong> → Recommended Size: <span class="rg-badge rg-badge--verified detail-font-size-7">${rec}</span>
 </div>
 <div class="rg-headband-visual" aria-hidden="true">
 <div class="rg-headband-ring" data-band-width="${bandScale}">
 <span>${cmVal} cm</span>
 </div>
 </div>
 <details class="detail-font-size-8">
 <summary class="detail-cursor-1">I don't have a measuring tape</summary>
 <p class="detail-margin-block-2">
 Wrap a phone charging cable, string, or ribbon 1 cm above your eyebrows. Mark where it meets, then lay it flat against a 30 cm school ruler or use a 1000 PKR banknote (which measures exactly 13.2 cm in length) to calculate your head circumference.
 </p>
 </details>
 `);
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
        const modal = document.getElementById('rg-quickview-modal');
        const body = document.getElementById('rg-quickview-body');
        if (modal && body && imgSrc) {
          window.RG.render(body, `
 <figure class="detail-margin-1">
 <img src="${escHtml(imgSrc)}" alt="Customer heritage review photo" class="detail-width-3">
 <figcaption class="detail-font-size-9">Verified customer photo preview</figcaption>
 </figure>
 `);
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
          card.querySelectorAll('.rg-swatch, .cloth-swatch').forEach((s) => {
            s.classList.remove('is-selected');
            if (s.matches('button[data-rg-card-swatch]')) s.setAttribute('aria-pressed', 'false');
          });
          swatch.classList.add('is-selected');
          if (swatch.matches('button[data-rg-card-swatch]')) swatch.setAttribute('aria-pressed', 'true');
          const primaryImg = card.querySelector('.rg-product-card__img-primary');
          const newSrc = swatch.getAttribute('data-rg-card-swatch') || swatch.getAttribute('data-rg-swatch-img');
          if (primaryImg && newSrc) {
            primaryImg.removeAttribute('srcset');
            primaryImg.removeAttribute('sizes');
            primaryImg.src = newSrc;
            if (swatch.hasAttribute('data-rg-card-alt')) primaryImg.alt = swatch.getAttribute('data-rg-card-alt');
            const secondaryImg = card.querySelector('.rg-product-card__img-secondary');
            if (secondaryImg) {
              const product = window.RG.data.getProductById(Number(card.getAttribute('data-product-id')));
              const lifestyle = product && window.RG.ui.getCardLifestyleImage(product, {
                colour: swatch.getAttribute('data-rg-card-colour')
              });
              secondaryImg.hidden = !lifestyle;
              if (lifestyle) secondaryImg.src = lifestyle.card_src || lifestyle.src;
            }
          }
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
          window.RG.ui.openDrawer('rg-minicart-drawer');
          const defaultSize = (prod.attributes && prod.attributes.size && prod.attributes.size[0]) || 'Standard';
          window.RG.ui.toast(`Added to your bag: ${prod.name} (${defaultSize}).`, { viewCart: true });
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
        window.RG.ui.openModal('rg-search-overlay');
        const inp = document.getElementById('rg-search-overlay-input');
        if (inp) inp.focus();
        return;
      }

      if (target.closest('[data-rg-close-overlays]') || target.id === 'rg-global-backdrop') {
        window.RG.ui.closeAllOverlays();
        return;
      }

      if (target.closest('[data-rg-reload]')) {
        window.location.reload();
        return;
      }

      if (target.closest('[data-rg-print-receipt]')) {
        window.print();
        return;
      }

      if (target.closest('[data-rg-toggle-styles]')) {
        const sw = document.getElementById('rg-style-switcher');
        if (sw) {
          sw.hidden = !sw.hidden;
          target.closest('[data-rg-toggle-styles]').setAttribute('aria-expanded', sw.hidden ? 'false' : 'true');
        }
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
      if (e.target.matches('[data-rg-compare-toggle]')) {
        window.RG.ui.toggleCompare(e.target.getAttribute('data-rg-compare-toggle'));
      }
      if (e.target.matches('[data-rg-giftwrap-toggle]')) {
        window.RG.cart.setGiftWrap(e.target.checked);
      }
    });

    document.addEventListener('submit', (e) => {
      const form = e.target;
      if (!(form instanceof HTMLFormElement)) return;
      if (form.matches('#rg-filter-form, .woocommerce-cart-form, #rg-single-product-form, #rg-search-page-form')) {
        e.preventDefault();
      }
    });
  }

  function initHomeReviews() {
    const grid = document.getElementById('rg-home-reviews-grid');
    if (!grid) return;

    const reviews = window.RG.data.getReviews().filter((review) =>
      (review?.verifiedPurchase === true || review?.verifiedBuyer === true) &&
      Number.isInteger(review.rating) && review.rating >= 1 && review.rating <= 5 &&
      [review.title, review.comment, review.reviewer].every((value) => typeof value === 'string' && value.trim())
    );
    if (!reviews.length) return;

    const average = reviews.reduce((sum, review) => sum + review.rating, 0) / reviews.length;
    const count = `${reviews.length} ${reviews.length === 1 ? 'review' : 'reviews'}`;
    document.getElementById('rg-home-reviews-label').textContent = `${average.toFixed(1)} out of 5 · ${count}`;
    document.getElementById('rg-home-reviews-title').textContent = 'What our customers say';
    const recent = [...reviews].sort((a, b) => String(b.date || '').localeCompare(String(a.date || '')));
    window.RG.render(grid, recent.slice(0, 3).map((review) => {
      const product = review.productId && window.RG.data.getProductById(review.productId, true);
      const source = [review.source, review.date].filter(Boolean).join(' · ');
      const fit = review.fitFeedback || review.fitScore;
      return `<li class="home-review-card">
        <div class="home-review-meta">
          <span class="home-review-stars" role="img" aria-label="${review.rating} out of 5 stars"><span aria-hidden="true">${'★'.repeat(review.rating)}${'☆'.repeat(5 - review.rating)}</span></span>
          ${source ? `<p class="home-review-tag">${escHtml(source)}</p>` : ''}
        </div>
        <h3>${escHtml(review.title)}</h3>
        <blockquote>${escHtml(review.comment)}</blockquote>
        ${review.photo ? `<img class="home-review-photo" src="${escHtml(review.photo)}" alt="${escHtml(review.photoAlt)}" loading="lazy" width="64" height="64">` : ''}
        <div class="home-review-footer">
          <p><strong>${escHtml(review.reviewer)}</strong></p>
          ${fit ? `<p class="home-review-fit">Fit: ${escHtml(fit)}</p>` : ''}
          ${product ? `<a href="product.html?id=${encodeURIComponent(product.id)}">${escHtml(product.name)}</a>` : ''}
        </div>
      </li>`;
    }).join(''));
  }

  function initHomeSections() {
    const featured = document.getElementById('rg-featured-collection');
    if (featured) {
      const pictured = window.RG.data.getProducts().filter((product) => product.images?.length);
      const categories = ['Caps & Headwear', 'Shawls & Scarves', 'Waistcoats & Outerwear', 'Home Textiles'];
      const picks = categories.map((category) => {
        const matches = pictured.filter((product) => product.categories[0] === category);
        return matches.find((product) => product.featured) || matches[0];
      }).filter(Boolean);
      window.RG.render(featured, picks.map((product) => window.RG.ui.renderProductCard(product, { headingTag: 'h3' })).join(''));
    }
    initHomeReviews();
    const journal = document.getElementById('rg-home-journal-grid');
    if (journal) window.RG.render(journal, window.RG.data.getJournalPosts().slice(0, 3).map(j => window.RG.ui.renderJournalCard(j)).join(''));
  }

  function initSecondaryPages() {
    initCapSizeSlider();
    initBeforeAfterSliders();

    const wlGrid = document.getElementById('rg-wishlist-page-grid');
    if (wlGrid) {
      const renderWl = () => {
        const prods = window.RG.wishlist.getProducts();
        if (!prods.length) {
          window.RG.render(wlGrid, `<li class="detail-grid-column-1"><h2 class="detail-margin-block-end-1">Nothing saved yet.</h2><p class="detail-margin-inline-1">Tap the heart on any piece to keep it here.</p><a href="shop.html" class="rg-btn rg-btn--primary">Start with our best-loved Gilgiti caps</a></li>`);
        } else {
          window.RG.render(wlGrid, prods.map((p) => window.RG.ui.renderProductCard(p)).join(''));
          if (window.RG.productVideo) window.RG.productVideo.mount(wlGrid);
        }
      };
      renderWl();
      window.addEventListener('rg:wishlist:updated', renderWl);
    }

    const artGrid = document.getElementById('rg-artisans-directory-grid');
    if (artGrid) {
      const renderArts = (regionFilter = '') => {
        const list = window.RG.data.getArtisans().filter((a) => !regionFilter || a.region.toLowerCase() === regionFilter.toLowerCase());
        window.RG.render(artGrid, list.length
            ? list.map((a) => window.RG.ui.renderArtisanCard(a, { headingTag: 'h2' })).join('')
            : `<div class="detail-grid-column-2"><p class="detail-margin-2">No artisans documented for "${escHtml(regionFilter)}" yet.</p><button type="button" class="rg-btn rg-btn--outline rg-btn--sm" data-rg-reset-art-filter>Show All Regions</button></div>`);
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
      const params = new URLSearchParams(window.location.search);
      const explicitArtId = params.get('id');
      const art = explicitArtId ? window.RG.data.getArtisanById(explicitArtId, true) : window.RG.data.getArtisanById('artisan-1');
      const breadcrumbEl = document.getElementById('rg-product-breadcrumb-current');
      if (art) {
        document.title = `${art.name} — ReGongches Artisans`;
        window.RG.seo?.publish({
          path: `artisan.html?id=${encodeURIComponent(art.id)}`,
          title: art.name,
          description: art.shortBio || `${art.craft} from ${art.region}.`,
          image: art.avatar,
          parent: { title: 'Our makers', path: 'artisans.html' }
        });
        if (breadcrumbEl) breadcrumbEl.textContent = art.name;
        const artProds = window.RG.data.getProducts().filter((p) => p.artisan_id === art.id);
        window.RG.render(singleArtBox, `
 <div class="detail-display-6${art.avatarCaption ? ' artisan-profile--illustrated' : ''}">
 ${art.avatarCaption
   ? `<figure class="artisan-profile__portrait">
     <img src="${escHtml(safeUrl(art.avatar, ''))}" alt="Illustrative portrait of ${escHtml(art.name)}" width="280" height="280">
     <figcaption>${escHtml(art.avatarCaption)}</figcaption>
    </figure>`
   : `<img src="${escHtml(safeUrl(art.avatar, ''))}" alt="${escHtml(art.name)}" class="detail-width-4" width="140" height="140">`}
 <div>
 <span class="rg-badge rg-badge--handmade">${escHtml((art.district || art.region || '').trim())}</span>
 <h1 class="detail-margin-block-3">${escHtml(art.name)}</h1>
 <p class="detail-font-weight-1">${escHtml(art.craft)} · ${escHtml(art.experienceYears)} Years Experience</p>
 <blockquote class="detail-font-style-1">"${escHtml(art.quote)}"</blockquote>
 <p>${escHtml(art.story)}</p>
 </div>
 </div>
 <h2 class="detail-margin-block-end-2">Pieces Crafted by ${escHtml(art.name)}</h2>
 <ul class="products">${artProds.map((p) => window.RG.ui.renderProductCard(p, { headingTag: 'h3' })).join('')}</ul>
 `);
      } else {
        document.title = 'Artisan Profile Not Found — ReGongches';
        window.RG.seo?.markUnavailable();
        if (breadcrumbEl) breadcrumbEl.textContent = 'Profile not found';
        window.RG.render(singleArtBox, `
 <div class="rg-empty-box">
 <h1>Artisan profile not found</h1>
 <p class="rg-empty-box__desc">We could not find an artisan profile matching "${escHtml(explicitArtId)}".</p>
 <div class="rg-flex-wrap">
 <a href="artisans.html" class="rg-btn rg-btn--primary">Meet All Artisans</a>
 <a href="shop.html" class="rg-btn rg-btn--outline">Browse the Collection</a>
 </div>
 </div>
 `);
      }
    }

    const journalIndexGrid = document.getElementById('rg-journal-index-grid');
    if (journalIndexGrid) {
      const renderPosts = (cat = '') => {
        const list = window.RG.data.getJournalPosts().filter((j) => !cat || j.category.toLowerCase().includes(cat.toLowerCase()));
        window.RG.render(journalIndexGrid, list.length
            ? list.map((j) => window.RG.ui.renderJournalCard(j, { headingTag: 'h2' })).join('')
            : `<div class="detail-grid-column-2"><p class="detail-margin-2">No journal stories in "${escHtml(cat)}" yet.</p><button type="button" class="rg-btn rg-btn--outline rg-btn--sm" data-rg-reset-journal-filter>View All Topics</button></div>`);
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
      const params = new URLSearchParams(window.location.search);
      const explicitPostId = params.get('id');
      const post = explicitPostId ? window.RG.data.getJournalPostById(explicitPostId, true) : window.RG.data.getJournalPostById();
      const breadcrumbEl = document.getElementById('rg-product-breadcrumb-current');
      if (post) {
        if (breadcrumbEl) breadcrumbEl.textContent = post.title;
        document.title = `${post.title} — ReGongches Cultural Journal`;
        window.RG.seo?.publish({
          path: `journal-post.html?id=${encodeURIComponent(post.id)}`,
          title: post.title,
          description: post.excerpt,
          image: post.image,
          parent: { title: 'Journal', path: 'journal.html' }
        });
        const relProds = (post.relatedProductIds || []).map((id) => window.RG.data.getProductById(id, true)).filter(Boolean);
        window.RG.render(singleJournalBox, `
 <article class="post detail-max-width-1">
 <span class="rg-badge rg-badge--handmade">${escHtml(post.category)}</span>
 <h1 class="entry-title detail-margin-block-4">${escHtml(post.title)}</h1>
 <p class="detail-font-size-10">By ${escHtml(post.author)} · ${escHtml(post.date)} · ${escHtml(post.readingTime)}</p>
 <img src="${escHtml(safeUrl(post.image, ''))}" alt="${escHtml(post.title)}" class="detail-width-5" width="900" height="520">
 <div class="detail-background-1">
 <strong class="detail-font-size-11">Table of Contents</strong>
 <ul class="detail-margin-block-start-1">
 ${(post.toc || []).map((t) => `<li><a href="#${escHtml(t.id)}" class="detail-color-1">${escHtml(t.label)}</a></li>`).join('')}
 </ul>
 </div>
 <div class="entry-content detail-display-7">${post.content}</div>
 </article>
 <hr class="rg-stitch-line">
 <h2 class="detail-margin-block-end-2">Featured Pieces from This Story</h2>
 <ul class="products">${relProds.map((p) => window.RG.ui.renderProductCard(p, { headingTag: 'h3' })).join('')}</ul>
 `);
      } else {
        document.title = 'Journal Story Not Found — ReGongches';
        window.RG.seo?.markUnavailable();
        if (breadcrumbEl) breadcrumbEl.textContent = 'Story not found';
        window.RG.render(singleJournalBox, `
 <div class="rg-empty-box">
 <h1>Journal story not found</h1>
 <p class="rg-empty-box__desc">We could not find an editorial essay matching "${escHtml(explicitPostId)}".</p>
 <div class="rg-flex-wrap">
 <a href="journal.html" class="rg-btn rg-btn--primary">Browse All Journal Essays</a>
 <a href="shop.html" class="rg-btn rg-btn--outline">Explore the Collection</a>
 </div>
 </div>
 `);
      }
    }

    const giftBuilderForm = document.getElementById('rg-gift-builder-form');
    if (giftBuilderForm) {
      const getGiftSelections = () => {
        const ids = [
          giftBuilderForm.elements.gift_cap?.value,
          giftBuilderForm.elements.gift_shawl?.value,
          giftBuilderForm.elements.gift_acc?.value,
        ].map((v) => Number(v) || 0).filter((id) => id > 0);
        const products = ids.map((id) => window.RG.data.getProductById(id, true)).filter(Boolean);
        const boxFee = Number(giftBuilderForm.elements.gift_box?.value) || 0;
        const cfg = window.RG.data.getConfig();
        const threshold = cfg.freeDeliveryThreshold || 5000;
        const baseShip = cfg.standardDeliveryFee || 250;
        const itemsSum = products.reduce((sum, p) => sum + ((Number(p.sale_price) > 0 ? Number(p.sale_price) : Number(p.price)) || 0), 0);
        const deliveryFee = (products.length === 0 || itemsSum >= threshold) ? 0 : baseShip;
        const total = products.length === 0 ? 0 : itemsSum + boxFee + deliveryFee;
        return { products, boxFee, itemsSum, deliveryFee, total };
      };

      const updateGiftBuilder = () => {
        const { products, boxFee, itemsSum, deliveryFee, total } = getGiftSelections();
        const fmt = window.RG.data.formatPKR;
        const countEl = document.getElementById('rg-gift-builder-count');
        const breakEl = document.getElementById('rg-gift-builder-breakdown');
        const totalEl = document.getElementById('rg-gift-builder-total');
        const statusEl = document.getElementById('rg-gift-builder-status');
        const submitBtn = document.getElementById('rg-gift-builder-submit');

        if (countEl) {
          countEl.textContent = products.length === 0
            ? '0 pieces selected'
            : `${products.length} ${products.length === 1 ? 'piece' : 'pieces'} selected`;
        }
        if (breakEl) {
          breakEl.textContent = products.length === 0
            ? 'Choose one or more pieces to preview item, packaging, and delivery totals.'
            : `Pieces: ${fmt(itemsSum)} · Packaging: ${boxFee ? fmt(boxFee) : 'Included'} · Delivery: ${deliveryFee ? fmt(deliveryFee) : 'Free'}`;
        }
        if (totalEl) totalEl.textContent = fmt(total);
        if (statusEl && products.length > 0) {
          statusEl.hidden = true;
          statusEl.textContent = '';
        }
        if (submitBtn) submitBtn.setAttribute('aria-disabled', products.length === 0 ? 'true' : 'false');
      };
      giftBuilderForm.addEventListener('change', updateGiftBuilder);
      updateGiftBuilder();

      giftBuilderForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const { products, boxFee } = getGiftSelections();
        const statusEl = document.getElementById('rg-gift-builder-status');
        if (products.length === 0) {
          if (statusEl) {
            statusEl.textContent = 'Select at least one cap, shawl, or accessory before adding to bag.';
            statusEl.hidden = false;
          }
          giftBuilderForm.elements.gift_cap?.focus();
          return;
        }
        products.forEach((p) => window.RG.cart.addItem(p.id, 1, { silent: true }));
        window.RG.cart.setGiftWrap(boxFee > 0, giftBuilderForm.elements.gift_message?.value || '');
        window.RG.ui.renderMiniCart();
        window.RG.ui.openDrawer('rg-minicart-drawer');
        window.RG.ui.toast(
          products.length === 1
            ? `Added ${products[0].name} to your bag.`
            : `Added your ${products.length}-piece custom selection to your bag.`
        );
      });
    }

    const faqSearch = document.getElementById('rg-faq-search-input');
    if (faqSearch) {
      const faqStatus = document.getElementById('rg-faq-search-status');
      const faqCategories = document.querySelectorAll('.rg-faq-category');
      const allItems = Array.from(document.querySelectorAll('[data-rg-faq-item]'));
      let faqEmptyEl = document.getElementById('rg-faq-empty-state');
      if (!faqEmptyEl && faqCategories.length) {
        faqEmptyEl = document.createElement('div');
        faqEmptyEl.id = 'rg-faq-empty-state';
        faqEmptyEl.className = 'rg-faq-empty';
        faqEmptyEl.hidden = true;
        window.RG.render(faqEmptyEl, '<h2 class="detail-margin-block-end-1">No matching FAQ answers</h2><p class="detail-color-2">Try a shorter keyword like sizing, COD, wool, or exchange.</p><button type="button" class="rg-btn rg-btn--outline rg-btn--sm" id="rg-faq-reset-btn">Clear Search</button>');
        faqCategories[0].parentNode.insertBefore(faqEmptyEl, faqCategories[0]);
        const clearFaqBtn = faqEmptyEl.querySelector('#rg-faq-reset-btn');
        if (clearFaqBtn) {
          clearFaqBtn.addEventListener('click', () => {
            faqSearch.value = '';
            faqSearch.dispatchEvent(new Event('input'));
            faqSearch.focus();
          });
        }
      }

      faqSearch.addEventListener('input', () => {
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
    }

    // Contact page order tracking lookup (RG-2026-0104 & RG-2026-0089)
    const contactTrackForm = document.getElementById('rg-contact-track-form');
    const contactTrackOut = document.getElementById('rg-contact-track-output');
    if (contactTrackForm && contactTrackOut) {
      contactTrackForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const idVal = (contactTrackForm.elements.track_id.value || '').trim().toUpperCase();
        contactTrackOut.hidden = false;
        if (!idVal) {
          window.RG.render(contactTrackOut, '<div class="detail-padding-1"><strong>Enter an Order ID</strong><br><span>Enter an order recorded during this session or sample ID <code>RG-2026-0104</code>.</span></div>');
          return;
        }
        const savedOrders = (window.RG.checkout && window.RG.checkout.getSavedOrders()) ||
          (window.RG.data && window.RG.data.getSavedOrders ? window.RG.data.getSavedOrders() : []);
        const sessionMatch = savedOrders.find((o) => String(o.orderNumber || '').toUpperCase() === idVal);
        if (sessionMatch) {
          const itemCount = sessionMatch.summary && sessionMatch.summary.items
            ? sessionMatch.summary.items.reduce((acc, it) => acc + (Number(it.qty) || 1), 0)
            : 1;
          const dest = sessionMatch.customer ? `${sessionMatch.customer.city}, ${sessionMatch.customer.province}` : 'Pakistan';
          const eta = (sessionMatch.summary && sessionMatch.summary.estimatedDelivery) || 'Estimated at checkout';
          window.RG.render(contactTrackOut, `
 <div class="detail-padding-1">
 <strong>Prototype Order ${escHtml(sessionMatch.orderNumber)}: ${escHtml(sessionMatch.status || 'Demo Order Recorded')}</strong><br>
 <span>Destination: ${escHtml(dest)} · ${itemCount} ${itemCount === 1 ? 'item' : 'items'}</span><br>
 <span class="detail-color-3">Local prototype order (no live dispatch) · Est. ${escHtml(eta)}</span>
 </div>
 `);
          return;
        }
        const demoMap = {
 'RG-2026-0104': { status: 'Sample Prototype — In Transit (Leopards Tracked)', dest: 'Islamabad Capital Territory', items: '1 × Traditional Gilgiti Cap (56 cm) + 1 × Embroidered Shawl', eta: 'Illustrative sample timeline only' },
          'RG-2026-0089': { status: 'Sample Prototype — Quality Verification', dest: 'DHA Phase 5, Lahore', items: '1 × Heritage Gift Set', eta: 'Illustrative sample timeline only' },
          'RG-202647': { status: 'Sample Prototype — Quality Checked', dest: 'Islamabad', items: '2 Heritage Pieces', eta: 'Illustrative sample timeline only' }
        };
        const found = demoMap[idVal];
        if (found) {
          window.RG.render(contactTrackOut, `
 <div class="detail-padding-1">
 <strong>Sample Order ${escHtml(idVal)}: ${escHtml(found.status)}</strong><br>
 <span>Destination: ${escHtml(found.dest)} · Items: ${escHtml(found.items)}</span><br>
 <span class="detail-color-3">${escHtml(found.eta)}</span>
 </div>
 `);
        } else {
          window.RG.render(contactTrackOut, `
 <div class="detail-padding-1">
 <strong>No order found matching "${escHtml(idVal)}"</strong><br>
 <span>Check your session order reference from Checkout, test sample ID <code>RG-2026-0104</code>, or message +92 3149574912 on WhatsApp.</span>
 </div>
 `);
        }
      });
    }

    document.querySelectorAll('[data-rg-message-form]').forEach((form) => {
      const number = String(window.RG.data.getConfig().whatsappNumber || '');
      if (!/^\d{8,15}$/.test(number)) return;
      const link = form.querySelector('[data-rg-message-link]');
      const status = form.querySelector('[data-rg-message-status]');
      form.querySelector('[type="submit"]').disabled = false;

      form.addEventListener('input', () => {
        link.hidden = true;
        link.removeAttribute('href');
        status.textContent = '';
      });
      form.addEventListener('submit', (e) => {
        e.preventDefault();
        const details = Array.from(new FormData(form), ([name, value]) => {
          const label = form.elements.namedItem(name)?.labels?.[0]?.textContent.replace(/\s*\*\s*$/, '').trim();
          const text = String(value).trim().slice(0, 750);
          return label && text ? `${label}: ${text}` : '';
        }).filter(Boolean);
        link.href = `https://wa.me/${number}?text=${encodeURIComponent([form.dataset.rgMessageForm, ...details].join('\n'))}`;
        link.hidden = false;
        status.textContent = 'Draft ready. Open WhatsApp to review and send it.';
        link.focus();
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

  };

  function initActiveNavigation() {
    const rawPath = (window.location.pathname.split('/').pop() || 'index.html').toLowerCase() || 'index.html';
    const routeAliases = {
      'about.html': 'our-story.html',
      'artisan.html': 'artisans.html',
      'journal-post.html': 'journal.html'
    };
    const curPath = routeAliases[rawPath] || rawPath;
    const curSearch = window.location.search.toLowerCase();
    const shopPaths = new Set(['shop.html', 'category.html', 'region.html', 'product.html']);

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

    document.querySelectorAll('.mast-nav [aria-current], .mast-actions [aria-current], .mobile-nav [aria-current]').forEach((el) => el.removeAttribute('aria-current'));
    const shopTrig = document.getElementById('shop-menu-trigger');
    if (shopTrig) {
      if (shopPaths.has(rawPath)) shopTrig.setAttribute('data-current', 'true');
      else shopTrig.removeAttribute('data-current');
    }

    applyActiveGroup(
      document.querySelectorAll('.mast-nav a[href], .mast-actions a[href], .mobile-nav a[href]'),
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

  // A failed lifestyle image must leave the clean product photo visible.
  document.addEventListener('error', event => {
    if (event.target.matches?.('.rg-product-card__img-secondary')) event.target.hidden = true;
  }, true);

  document.addEventListener('DOMContentLoaded', () => {
    const newsletter = document.getElementById('rg-newsletter-form');
    if (newsletter) {
      const email = newsletter.querySelector('input');
      const status = document.getElementById('rg-newsletter-status');
      const draft = document.getElementById('rg-newsletter-draft');
      const recipient = window.RG.data.getConfig().supportEmail;
      newsletter.hidden = false;
      newsletter.addEventListener('submit', (event) => {
        event.preventDefault();
        const subject = encodeURIComponent('Letters from the North signup');
        const body = encodeURIComponent(`Please subscribe ${email.value.trim()} to Letters from the North.`);
        draft.href = `mailto:${recipient}?subject=${subject}&body=${body}`;
        draft.hidden = false;
        status.textContent = 'Your draft is ready. Open it and send the email to request a subscription.';
        draft.focus();
      });
      email.addEventListener('input', () => {
        draft.hidden = true;
        draft.removeAttribute('href');
        status.textContent = 'Send your request from your email app.';
      });
    }
    initThemePresets();

    initAnnouncementBar();
    initStickyHeaderAndMenus();
    initActiveNavigation();
    initSearchOverlay();
    initGlobalDelegation();

    window.RG.ui.renderMiniCart();
    window.RG.ui.renderCompareTray();
    updateWishlistBadges();
    window.addEventListener('rg:cart:updated', () => window.RG.ui.renderMiniCart());
    window.addEventListener('rg:wishlist:updated', updateWishlistBadges);

    window.RG.reinitPageControllers();
  });
})(window, document);
