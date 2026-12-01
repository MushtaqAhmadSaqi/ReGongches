/* ==========================================================================
   ReGongches UI Components & WP Partial Renderers (assets/js/ui.js)
   Contains single-source render functions mirroring future PHP partials.
   ========================================================================== */
(function (window, document) {
  'use strict';

  const SWATCH_MAP = {
    'Snow Wool': '#F7F4EE',
    'Walnut Brown': '#5C4033',
    'Charcoal Slate': '#36393F',
    'Heritage Maroon': '#7A1F2B',
    'Mountain Blue': '#1F3A5F',
    'Antique Gold': '#B8913A',
    'Camel Bark': '#9C7A54',
    'Natural Walnut': '#6E5239',
    'Emerald Pine': '#2F6B4F'
  };

  function readCompareIds() {
    try {
      const raw = JSON.parse(window.localStorage.getItem('rg_compare_v1') || '[]');
      return Array.isArray(raw) ? raw.map(Number).filter((n) => n > 0) : [];
    } catch (e) { return []; }
  }

  let compareIds = readCompareIds();
  window.addEventListener('storage', (e) => {
    if (e.key === 'rg_compare_v1') {
      compareIds = readCompareIds();
      if (window.RG && window.RG.ui) {
        window.RG.ui._syncCompareCheckboxes();
        window.RG.ui.renderCompareTray();
      }
    }
  });

  function escHtml(str) {
    return String(str ?? '').replace(/[&<>"']/g, (ch) => ({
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

  const RGUI = {
    renderMediaPlaceholder(product, variant = 'card') {
      const name = product && product.name ? escHtml(product.name) : 'Heritage Piece';
      const region = product && product.region ? escHtml(product.region) : 'Gilgit-Baltistan';
      const cls = variant === 'thumb' ? 'rg-media-pending rg-media-pending--thumb' : 'rg-media-pending';
      return `
        <div class="${cls}" role="img" aria-label="${name} — Artisan photo pending">
          <span class="rg-media-pending__icon" aria-hidden="true">
            <svg width="20" height="20"><use href="#icon-sparkles"></use></svg>
          </span>
          <p class="rg-media-pending__label">Artisan Photo Pending</p>
          <p class="rg-media-pending__sub">${region} Craft</p>
        </div>
      `;
    },

    /* <!-- WP PARTIAL: template-parts/content-product-card.php --> */
      renderProductCard(product, opts = {}) {
        if (!product) return '';
        const hTag = opts.headingTag === 'h3' ? 'h3' : 'h2';
        const id = encodeURIComponent(product.id);
        const href = 'product.html?id=' + id;
        const name = escHtml(product.name);
        const image = product.images?.find(item => item.src);
        const price = window.RG.data.formatPKR;
        const saved = window.RG.wishlist?.has(product.id) || false;
        const liveCompare = readCompareIds();
        const colours = (product.attributes?.colour || []).slice(0, 4);
        const swatches = colours.map(colour => {
          const label = String(colour).replace(/\s*\(#[a-f\d]{6}\)/i, '');
          const match = product.images?.find(item => item.colour?.toLowerCase() === label.toLowerCase());
          const shade = label.toLowerCase().replace(/[^a-z0-9]+/g, '-');
          const isPrimary = Boolean(match && image && match.src === image.src);
          return match
          ? `<button type="button" class="cloth-swatch${isPrimary ? ' is-selected' : ''}" data-shade="${shade}" data-rg-card-swatch="${escHtml(match.src)}" aria-pressed="${isPrimary ? 'true' : 'false'}" aria-label="Preview ${escHtml(label)}" title="${escHtml(label)}"></button>`
          : `<span class="cloth-swatch sample" data-shade="${shade}" title="${escHtml(label)} (colour swatch reference)"><span class="screen-reader-text">${escHtml(label)}</span></span>`;
      }).join('');
    return `<!-- WP PARTIAL: template-parts/content-product-card.php -->
        <li class="product type-product" data-product-id="${id}">
          <div class="piece-media">
            <a href="${href}" class="woocommerce-LoopProduct-link">${image ? `<img class="rg-product-card__img-primary" width="640" height="800" loading="lazy" src="${escHtml(image.src)}" alt="${escHtml(image.alt || product.name)}">` : this.renderMediaPlaceholder(product)}</a>
            <button class="save-piece" data-rg-wishlist-toggle="${id}" type="button" aria-label="Save ${name}" aria-pressed="${saved}"><svg width="19" height="19" aria-hidden="true"><use href="#icon-heart"></use></svg></button>
          </div>
          <div class="piece-copy"><a class="piece-origin" href="region.html?region=${encodeURIComponent(product.region)}">${escHtml(product.region)}</a>
            <${hTag} class="woocommerce-loop-product__title"><!-- WP: the_title() --><a href="${href}">${name}</a></${hTag}>
            <span class="price"><!-- WP: wc_price() -->${price(product.sale_price || product.price)} ${product.sale_price && product.sale_price < product.regular_price ? `<del>${price(product.regular_price)}</del>` : ''}</span>
            <div class="piece-options">${swatches}</div>
            <a class="piece-view" href="${href}" aria-label="View details for ${name}">View piece</a>
            <div class="piece-actions"><button type="button" data-rg-quick-view="${id}">Quick view</button><label><input type="checkbox" data-rg-compare-toggle="${id}" ${liveCompare.includes(Number(product.id)) ? 'checked' : ''}> Compare</label></div>
          </div>
        </li>`;
  },

    /* <!-- WP PARTIAL: template-parts/content-artisan-card.php --> */
      renderArtisanCard(artisan, opts = {}) {
        if (!artisan) return '';
        const hTag = opts.headingTag === 'h2' ? 'h2' : 'h3';
        const id = encodeURIComponent(artisan.id || '');
        return `
        <!-- WP PARTIAL: template-parts/content-artisan-card.php -->
        <article class="post rg-artisan-card detail-background-10">
          <div class="detail-display-28">
            <img src="${escHtml(safeUrl(artisan.avatar, ''))}" alt="${escHtml(artisan.name)}" width="76" height="76" loading="lazy" class="detail-width-14">
            <div>
              <span class="rg-badge rg-badge--handmade detail-margin-block-end-8">${escHtml(artisan.region)}</span>
              <${hTag} class="entry-title detail-font-size-40"><a href="artisan.html?id=${id}">${escHtml(artisan.name)}</a></${hTag}>
              <p class="detail-font-size-41">${escHtml(artisan.craft)}</p>
            </div>
          </div>
          <div class="detail-padding-5">
            <blockquote class="detail-font-style-2">
              "${escHtml(artisan.quote)}"
            </blockquote>
            <p class="detail-font-size-41">${escHtml(artisan.shortBio)}</p>
            <div class="detail-margin-block-start-5">
              <span class="detail-font-size-5">${escHtml(artisan.permissionStatus)}</span>
              <a href="artisan.html?id=${id}" class="rg-btn rg-btn--outline rg-btn--sm">View Profile</a>
            </div>
          </div>
        </article>
      `;
      },

      /* <!-- WP PARTIAL: template-parts/content-journal-card.php --> */
        renderJournalCard(post, opts = {}) {
          if (!post) return '';
          const hTag = opts.headingTag === 'h2' ? 'h2' : 'h3';
          const id = encodeURIComponent(post.id || '');
          return `
        <!-- WP PARTIAL: template-parts/content-journal-card.php -->
        <article class="post rg-journal-card detail-background-10">
          <a href="journal-post.html?id=${id}" class="detail-aspect-ratio-1">
            <img src="${escHtml(safeUrl(post.image, ''))}" alt="${escHtml(post.title)}" width="640" height="400" loading="lazy" class="detail-width-15">
          </a>
          <div class="detail-padding-6">
            <div class="detail-display-29">
              <span class="detail-font-weight-6">${escHtml(post.category)}</span>
              <span>${escHtml(post.readingTime)} · ${escHtml(post.date)}</span>
            </div>
            <${hTag} class="entry-title detail-font-size-42">
              <!-- WP: the_title() -->
              <a href="journal-post.html?id=${id}">${escHtml(post.title)}</a>
            </${hTag}>
            <p class="detail-font-size-43">${escHtml(post.excerpt)}</p>
            <a href="journal-post.html?id=${id}" class="rg-stitched-link detail-font-size-44">
              Read Story →
            </a>
          </div>
        </article>
      `;
        },

        /* <!-- WP PARTIAL: template-parts/content-review-card.php --> */
        renderReviewCard(rev) {
          if (!rev) return '';
          const rating = Math.max(0, Math.min(5, Number(rev.rating) || 0));
          const stars = '★'.repeat(rating) + '☆'.repeat(Math.max(0, 5 - rating));
          const helpful = Number(rev.helpfulCount) || 4;
          return `
        <!-- WP PARTIAL: template-parts/content-review-card.php (Sample placeholder review) -->
        <article class="rg-review-card detail-background-11" data-review-rating="${rating}">
          <div class="detail-display-30">
            <span class="star-rating" aria-label="${rating} out of 5 stars">${stars}</span>
            <span class="rg-badge rg-badge--hand-finished">${escHtml(rev.source)} · ${escHtml(rev.date)}</span>
          </div>
          <h3 class="detail-font-size-45">"${escHtml(rev.title)}"</h3>
          <p class="detail-font-size-46">${escHtml(rev.comment)}</p>
          ${rev.photo ? `
            <button type="button" data-rg-lightbox-img="${escHtml(safeUrl(rev.photo, ''))}" class="detail-align-self-1">
              <img src="${escHtml(safeUrl(rev.photo, ''))}" alt="Customer review photo" width="56" height="56" loading="lazy" class="detail-width-16">
            </button>
          ` : ''}
          <div class="detail-display-31">
            <div>
              <strong>${escHtml(rev.reviewer)}</strong>
              <span class="detail-display-32">Fit: ${escHtml(rev.fitScore)}</span>
            </div>
            <button type="button" class="rg-chip" data-rg-helpful-btn="${escHtml(rev.id)}">Helpful (${helpful})</button>
          </div>
        </article>
      `;
        },

        toast(message, options = {}) {
          let stack = document.getElementById('rg-toast-stack');
          if (!stack) {
            stack = document.createElement('div');
            stack.id = 'rg-toast-stack';
            stack.className = 'rg-toast-stack';
            stack.setAttribute('aria-live', 'polite');
            document.body.appendChild(stack);
          }
          const el = document.createElement('div');
          el.className = 'rg-toast';
          el.setAttribute('role', 'status');
          window.RG.render(el, `
        <span>${escHtml(message)}</span>
        ${options.viewCart ? '<a href="cart.html" class="rg-btn rg-btn--sm detail-background-12">View cart</a>' : ''}
        ${options.undo ? '<button type="button" class="rg-btn rg-btn--sm detail-background-12" data-rg-toast-undo>Undo</button>' : ''}
        <button type="button" class="rg-toast__close" aria-label="Dismiss notification">✕</button>
      `);
          stack.appendChild(el);
          let dismissTimer = setTimeout(() => {
            if (el.parentNode) el.remove();
          }, 4400);
          const closeBtn = el.querySelector('.rg-toast__close');
          if (closeBtn) {
            closeBtn.addEventListener('click', () => {
              clearTimeout(dismissTimer);
              el.remove();
            });
          }
          if (options.undo) {
            const undoBtn = el.querySelector('[data-rg-toast-undo]');
            if (undoBtn) {
              undoBtn.addEventListener('click', () => {
                clearTimeout(dismissTimer);
                options.undo();
                el.remove();
              });
            }
          }
        },

        animateFlyToCart(sourceEl) {
          if (!sourceEl || (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
          const cartBtn = document.querySelector('[data-rg-open-drawer="rg-minicart-drawer"]');
          if (!cartBtn) return;
          const sRect = sourceEl.getBoundingClientRect();
          const cRect = cartBtn.getBoundingClientRect();
          document.querySelectorAll('[data-rg-cart-count]').forEach((b) => {
            b.classList.add('is-bouncing');
            setTimeout(() => b.classList.remove('is-bouncing'), 400);
          });
          const dot = document.createElement('div');
          dot.className = 'rg-fly-dot';
          dot.style.left = `${sRect.left + sRect.width / 2}px`;
          dot.style.top = `${sRect.top + sRect.height / 2}px`;
          document.body.appendChild(dot);
          requestAnimationFrame(() => {
            const dx = cRect.left - sRect.left;
            const dy = cRect.top - sRect.top;
            dot.style.transform = `translate(${dx}px, ${dy}px) scale(0.3)`;
            dot.style.opacity = '0.2';
          });
          setTimeout(() => dot.remove(), 550);
        },

        _syncCompareCheckboxes() {
          document.querySelectorAll('[data-rg-compare-toggle]').forEach((chk) => {
            chk.checked = compareIds.includes(Number(chk.getAttribute('data-rg-compare-toggle')));
          });
        },

        toggleCompare(productId) {
          const id = Number(productId);
          if (compareIds.includes(id)) {
            compareIds = compareIds.filter((x) => x !== id);
          } else {
            if (compareIds.length >= 3) {
              this.toast('You can compare up to 3 pieces at a time.');
              this._syncCompareCheckboxes();
              return false;
            }
            compareIds.push(id);
          }
          try { window.localStorage.setItem('rg_compare_v1', JSON.stringify(compareIds)); } catch (e) { }
          this._syncCompareCheckboxes();
          this.renderCompareTray();
          return compareIds.includes(id);
        },

        clearCompare() {
          compareIds = [];
          try { window.localStorage.setItem('rg_compare_v1', '[]'); } catch (e) { }
          this._syncCompareCheckboxes();
          this.renderCompareTray();
          this.toast('Cleared comparison list.');
        },

        renderCompareTray() {
          let tray = document.getElementById('rg-compare-tray');
          if (!tray) {
            tray = document.createElement('div');
            tray.id = 'rg-compare-tray';
            tray.className = 'rg-compare-bar';
            document.body.appendChild(tray);
          }
          tray.hidden = !compareIds.length;
          if (!compareIds.length) {
            tray.classList.remove('is-open');
            return;
          }
          const items = compareIds.map((id) => window.RG.data.getProductById(id, true)).filter(Boolean);
          tray.classList.add('is-open');
          window.RG.render(tray, `
        <div class="rg-container detail-display-33">
          <div class="detail-display-34">
            <strong class="detail-font-size-11">Compare (${items.length}/3):</strong>
            ${items.map((p) => `
              <span class="rg-chip">
                ${escHtml(p.name)}
                <button type="button" data-rg-compare-remove="${Number(p.id)}" aria-label="Remove ${escHtml(p.name)}">✕</button>
              </span>
            `).join('')}
          </div>
          <div class="detail-display-35">
            <button type="button" class="rg-btn rg-btn--primary rg-btn--sm" data-rg-open-compare-modal>Compare Side-by-Side</button>
            <button type="button" class="rg-btn rg-btn--outline rg-btn--sm" data-rg-clear-compare>Clear</button>
          </div>
        </div>
      `);
        },

        openCompareModal() {
          compareIds = readCompareIds();
          const items = compareIds.map((id) => window.RG.data.getProductById(id, true)).filter(Boolean);
          if (!items.length) return;
          const modal = document.getElementById('rg-quickview-modal');
          const body = document.getElementById('rg-quickview-body');
          if (!modal || !body) return;
          const fmt = window.RG.data.formatPKR;
          window.RG.render(body, `
        <span class="rg-section__eyebrow">Side-by-Side Comparison</span>
        <h2 class="detail-margin-block-end-6">Compare Mountain Heritage Pieces</h2>
        <div class="detail-overflow-x-1">
          <table class="shop_table cart">
            <thead>
              <tr>
                <th scope="col">Attribute</th>
                ${items.map((p) => `<th scope="col"><a href="product.html?id=${encodeURIComponent(p.id)}">${escHtml(p.name)}</a></th>`).join('')}
              </tr>
            </thead>
            <tbody>
              <tr><th scope="row">Price</th>${items.map((p) => `<td>${fmt(p.sale_price || p.price)}</td>`).join('')}</tr>
              <tr><th scope="row">Region / District</th>${items.map((p) => `<td>${escHtml((p.district || p.region || '').trim())}</td>`).join('')}</tr>
              <tr><th scope="row">Craft Type</th>${items.map((p) => `<td><span class="rg-badge rg-badge--handmade">${escHtml(p.craft_type)}</span></td>`).join('')}</tr>
              <tr><th scope="row">Material</th>${items.map((p) => `<td>${escHtml(p.specs ? p.specs.material : ((p.attributes && p.attributes.material) || []).join(', '))}</td>`).join('')}</tr>
              <tr><th scope="row">Sizes</th>${items.map((p) => `<td>${escHtml((p.attributes && p.attributes.size || []).join(', '))}</td>`).join('')}</tr>
              <tr><th scope="row">Technique</th>${items.map((p) => `<td>${escHtml(p.specs ? p.specs.technique : (p.time_to_make || 'Hand-loomed'))}</td>`).join('')}</tr>
              <tr><th scope="row">Dispatch Window</th>${items.map((p) => `<td>${p.dispatch_days ? escHtml(p.dispatch_days.join('–') + ' working days') : '1–2 working days'}</td>`).join('')}</tr>
            </tbody>
          </table>
        </div>
      `);
          this.openModal('rg-quickview-modal');
        },

        openGiftFinderModal() {
          const modal = document.getElementById('rg-quickview-modal');
          const body = document.getElementById('rg-quickview-body');
          if (!modal || !body) return;

          window.RG.render(body, `
        <span class="rg-section__eyebrow">Interactive Heritage Concierge</span>
        <h2 class="detail-margin-block-end-1">Mountain Gift Finder Quiz</h2>
        <p class="detail-font-size-47">
          Answer four quick questions to discover three curated pieces from Gilgit-Baltistan.
        </p>

        <!-- Animated Progress Bar -->
        <div class="detail-background-13">
          <div id="rg-quiz-progress" class="detail-width-17"></div>
        </div>

        <form id="rg-gift-quiz-form" class="detail-display-7">
          <div class="detail-display-36">
            <div class="rg-form-row">
              <label class="detail-font-weight-7">1. Who is this gift for?</label>
              <select name="recipient" class="rg-quiz-field">
                <option value="him">Father, Brother, Groom or Friend</option>
                <option value="her">Mother, Sister, Bride or Colleague</option>
                <option value="guest">University Guest or Official Delegation</option>
              </select>
            </div>
            <div class="rg-form-row">
              <label class="detail-font-weight-7">2. What is the occasion?</label>
              <select name="occasion" class="rg-quiz-field">
                <option value="Wedding">Wedding, Mehndi or Nikah</option>
                <option value="Cultural event">University Cultural Day / Festival</option>
                <option value="Winter">Winter Warmth &amp; Daily Wear</option>
                <option value="Gift">Birthday, Eid or Hospitality</option>
              </select>
            </div>
            <div class="rg-form-row">
              <label class="detail-font-weight-7">3. Target Budget?</label>
              <select name="budget" class="rg-quiz-field">
                <option value="3000">Gifts Under PKR 3,000</option>
                <option value="6000">PKR 3,000 – PKR 6,000 (Mid-Range)</option>
                <option value="25000">PKR 6,000+ (Ceremonial &amp; Luxury)</option>
              </select>
            </div>
            <div class="rg-form-row">
              <label class="detail-font-weight-7">4. Aesthetic Style?</label>
              <select name="style" class="rg-quiz-field">
                <option value="traditional">Traditional Undyed Sheep Wool</option>
                <option value="embroidered">Fine Silk-Thread Needlework</option>
                <option value="everyday">Everyday Portable Keepsake</option>
              </select>
            </div>
          </div>
          <button type="submit" class="rg-btn rg-btn--primary rg-btn--sm detail-justify-self-2">
            Reveal 3 Recommended Gifts →
          </button>
        </form>

        <div id="rg-gift-quiz-results" class="detail-margin-block-start-4"></div>
      `);

          const form = body.querySelector('#rg-gift-quiz-form');
          const resBox = body.querySelector('#rg-gift-quiz-results');
          const progressBar = body.querySelector('#rg-quiz-progress');

          if (form && resBox) {
            form.querySelectorAll('.rg-quiz-field').forEach((field, idx) => {
              field.addEventListener('change', () => {
                const answered = Array.from(form.querySelectorAll('.rg-quiz-field')).filter((f) => f.value).length;
                if (progressBar) progressBar.style.width = `${Math.max(25, (answered / 4) * 100)}%`;
              });
            });

            form.addEventListener('submit', (e) => {
              e.preventDefault();
              if (progressBar) progressBar.style.width = '100%';
              const maxB = Number(form.elements.budget.value) || 40000;
              const occ = String(form.elements.occasion.value || '').toLowerCase();
              const rec = String(form.elements.recipient.value || '').toLowerCase();
              const stylePref = String(form.elements.style.value || '').toLowerCase();

              const scored = window.RG.data.getProducts()
                .filter((p) => p.price <= maxB)
                .map((p) => {
                  let score = 0;
                  const hay = `${p.name} ${p.categories.join(' ')} ${(p.tags || []).join(' ')} ${p.short_description} ${(p.occasions || []).join(' ')} ${p.craft_type}`.toLowerCase();
                  if (occ) {
                    if ((p.occasions || []).some((o) => o.toLowerCase().includes(occ))) score += 4;
                    else if (occ === 'winter' && (hay.includes('winter') || hay.includes('shawl') || hay.includes('muffler') || hay.includes('wool'))) score += 3;
                    else if (occ === 'gift' && (hay.includes('gift') || hay.includes('eid') || hay.includes('cap'))) score += 2;
                  }
                  if (stylePref === 'traditional' && (p.craft_type === 'handmade' || hay.includes('wool') || hay.includes('pattu'))) score += 2;
                  if (stylePref === 'embroidered' && (hay.includes('silk') || hay.includes('embroider') || hay.includes('cross-stitch'))) score += 2;
                  if (stylePref === 'everyday' && (hay.includes('cap') || hay.includes('pouch') || hay.includes('muffler') || hay.includes('everyday'))) score += 2;
                  if (rec === 'him' && (hay.includes('cap') || hay.includes('pakol') || hay.includes('waistcoat') || hay.includes('groom'))) score += 2;
                  if (rec === 'her' && (hay.includes('shawl') || hay.includes('kameez') || hay.includes('women') || hay.includes('pouch'))) score += 2;
                  if (rec === 'guest' && (hay.includes('gift') || hay.includes('shawl') || hay.includes('cap') || hay.includes('box'))) score += 2;
                  if (p.featured) score += 0.5;
                  return { p, score };
                })
                .sort((a, b) => b.score - a.score || b.p.rating - a.p.rating)
                .map((entry) => entry.p);

              let matches = scored;
              if (matches.length < 3) {
                const fallback = window.RG.data.getProducts().slice().sort((a, b) => a.price - b.price);
                matches = [...new Set([...matches, ...fallback])];
              }

              const topThree = matches.slice(0, 3);
              window.RG.render(resBox, `
            <h3 class="detail-font-size-48">Top 3 Recommended Pieces for Your Selection:</h3>
            <ul class="products detail-display-37">
              ${topThree.map((p) => this.renderProductCard(p)).join('')}
            </ul>
            <div class="detail-text-align-3">
              <p class="detail-font-size-49">
                Looking for a ready-boxed ensemble with an authenticity card?
              </p>
              <a href="gift-sets.html" class="rg-btn rg-btn--secondary rg-btn--sm">Build a Custom Heritage Gift Set →</a>
            </div>
          `);
              if (window.RG.productVideo) window.RG.productVideo.mount(resBox);
            });
          }
          this.openModal('rg-quickview-modal');
        },

        openSizeGuideModal(type = 'cap') {
          const modal = document.getElementById('rg-size-guide-modal');
          if (!modal) return;
          const tabs = modal.querySelectorAll('[data-size-tab]');
          const panels = modal.querySelectorAll('[data-size-panel]');
          const activeType = (type === 'none' || !type) ? 'cap' : type;
          tabs.forEach((t) => {
            const key = t.getAttribute('data-size-tab');
            const match = key === activeType;
            t.setAttribute('role', 'tab');
            t.setAttribute('aria-selected', String(match));
            t.classList.toggle('rg-btn--primary', match);
            t.classList.toggle('rg-btn--outline', !match);
          });
          panels.forEach((p) => {
            p.setAttribute('role', 'tabpanel');
            p.hidden = p.getAttribute('data-size-panel') !== activeType;
          });
          this.openModal('rg-size-guide-modal');
        },

        openQuickView(productId) {
          const product = window.RG.data.getProductById(productId);
          const modal = document.getElementById('rg-quickview-modal');
          const body = document.getElementById('rg-quickview-body');
          if (!product || !modal || !body) return;

          const fmt = window.RG.data.formatPKR;
          const sizes = (product.attributes && product.attributes.size) || ['Standard'];
          const colours = (product.attributes && product.attributes.colour) || ['Default'];
          const qvImages = Array.isArray(product.images) ? product.images.filter((im) => im && im.src) : [];
          const qvHero = qvImages[0];
          const qvVideoSpec = window.RG.productVideo ? window.RG.productVideo.getVideoSpec(product) : product.video;

          window.RG.render(body, `
        <div class="detail-display-38">
          <div>
            <div id="rg-qv-media-container" class="detail-position-3">
              ${qvHero
              ? `<img id="rg-qv-main-img" src="${escHtml(qvHero.src)}" alt="${escHtml(qvHero.alt || product.name)}" class="detail-width-18">`
              : this.renderMediaPlaceholder(product, 'gallery')}
            </div>
            ${qvVideoSpec ? `
              <button type="button" class="rg-btn rg-btn--secondary rg-btn--sm detail-margin-block-start-6" id="rg-qv-toggle-video-btn">
                ▶ Play Craft Demonstration Video
              </button>
            ` : ''}
            <small class="detail-display-39">${qvHero ? 'Illustrative image' : 'Photo pending'} · ${escHtml(product.region)}</small>
          </div>
          <div>
            <div class="detail-display-40">
              <span class="rg-badge rg-badge--handmade">${escHtml(product.region)}</span>
              <span class="rg-badge rg-badge--hand-finished">${escHtml(product.craft_type)}</span>
            </div>
            <h2 class="detail-font-size-50">${escHtml(product.name)}</h2>
            <p class="price detail-font-size-51">${fmt(product.sale_price || product.price)} ${product.sale_price && product.sale_price < product.regular_price ? `<del>${fmt(product.regular_price)}</del>` : ''}</p>
            <p class="detail-font-size-31">${escHtml(product.short_description)}</p>
            <div class="detail-margin-block-6">
              <div class="detail-display-41">
                <strong class="detail-font-size-11">Select Size</strong>
                <button type="button" data-rg-open-size-guide="${escHtml(product.size_guide_type)}" class="detail-font-size-52">Size Guide (cm/in)</button>
              </div>
              <div class="rg-size-buttons" data-qv-sizes>
                ${sizes.map((s, idx) => `<button type="button" class="rg-size-btn ${idx === 0 ? 'is-selected' : ''}" data-qv-size="${escHtml(s)}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${escHtml(s)}</button>`).join('')}
              </div>
            </div>
            <div class="detail-margin-block-end-6">
              <strong class="detail-font-size-53">Colour: <span data-qv-colour-label>${escHtml(colours[0])}</span></strong>
              <div class="detail-display-42">
                ${colours.map((c, idx) => `<button type="button" class="rg-btn rg-btn--sm ${idx === 0 ? 'rg-btn--secondary' : 'rg-btn--outline'}" data-qv-colour="${escHtml(c)}" data-qv-colour-idx="${idx}" aria-pressed="${idx === 0 ? 'true' : 'false'}">${escHtml(c.replace(/\s*\(#[0-9A-Fa-f]{6}\)/, ''))}</button>`).join('')}
              </div>
            </div>
            <div class="detail-display-43">
              <button type="button" class="rg-btn rg-btn--primary detail-flex-3" data-qv-add="${Number(product.id)}">Add to Cart — ${fmt(product.sale_price || product.price)}</button>
              <a href="product.html?id=${encodeURIComponent(product.id)}" class="rg-btn rg-btn--outline">Full Details &amp; Origin Card</a>
            </div>
          </div>
        </div>
      `);

          const qvVidBtn = body.querySelector('#rg-qv-toggle-video-btn');
          const qvMedia = body.querySelector('#rg-qv-media-container');
          if (qvVidBtn && qvMedia && qvVideoSpec) {
            qvVidBtn.addEventListener('click', () => {
              const isShowingVideo = qvMedia.querySelector('video');
              if (isShowingVideo) {
                isShowingVideo.remove();
                const img = qvMedia.querySelector('img');
                if (img) img.hidden = false;
                qvVidBtn.textContent = '▶ Play Craft Demonstration Video';
              } else {
                const img = qvMedia.querySelector('img');
                if (img) img.hidden = true;
                const vid = document.createElement('video');
                vid.src = safeUrl(qvVideoSpec.src, '');
                vid.poster = safeUrl(qvVideoSpec.poster, '');
                vid.controls = true;
                vid.muted = true;
                vid.autoplay = true;
                vid.loop = true;
                vid.playsInline = true;
                vid.className = 'rg-qv-video';
                qvMedia.appendChild(vid);
                qvVidBtn.textContent = '✕ Switch Back to Product Image';
              }
            });
          }

          body.querySelectorAll('[data-qv-size]').forEach((btn) => {
            btn.addEventListener('click', () => {
              body.querySelectorAll('[data-qv-size]').forEach((b) => {
                b.classList.remove('is-selected');
                b.setAttribute('aria-pressed', 'false');
              });
              btn.classList.add('is-selected');
              btn.setAttribute('aria-pressed', 'true');
            });
          });

          body.querySelectorAll('[data-qv-colour]').forEach((btn) => {
            btn.addEventListener('click', () => {
              body.querySelectorAll('[data-qv-colour]').forEach((b) => {
                b.classList.remove('rg-btn--secondary');
                b.classList.add('rg-btn--outline');
                b.setAttribute('aria-pressed', 'false');
              });
              btn.classList.add('rg-btn--secondary');
              btn.classList.remove('rg-btn--outline');
              btn.setAttribute('aria-pressed', 'true');
              const lbl = body.querySelector('[data-qv-colour-label]');
              if (lbl) lbl.textContent = btn.getAttribute('data-qv-colour');
              const colName = String(btn.getAttribute('data-qv-colour') || '').replace(/\s*\(#[0-9A-Fa-f]{6}\)/, '').trim().toLowerCase();
              const img = body.querySelector('#rg-qv-main-img');
              const targetImg = qvImages.find((im) => im.colour && im.colour.toLowerCase() === colName) || null;
              if (img && targetImg) {
                const existingVideo = qvMedia && qvMedia.querySelector('video');
                if (existingVideo) {
                  existingVideo.remove();
                  img.hidden = false;
                  if (qvVidBtn) qvVidBtn.textContent = '▶ Play Craft Demonstration Video';
                }
                img.src = safeUrl(targetImg.src, img.src);
                img.alt = targetImg.alt || product.name;
              }
            });
          });

          const addBtn = body.querySelector('[data-qv-add]');
          if (addBtn) {
            addBtn.addEventListener('click', () => {
              const selSizeEl = body.querySelector('[data-qv-size].is-selected');
              const selColEl = body.querySelector('[data-qv-colour].rg-btn--secondary');
              const size = selSizeEl ? selSizeEl.getAttribute('data-qv-size') : sizes[0];
              const colour = selColEl ? selColEl.getAttribute('data-qv-colour') : colours[0];
              window.RG.cart.addItem(product.id, 1, { size, colour });
              this.closeModal('rg-quickview-modal');
              this.openDrawer('rg-minicart-drawer');
              this.toast(`Added to your cart: ${product.name}, ${size}. View cart`, { viewCart: true });
            });
          }

          this.openModal('rg-quickview-modal');
        },

        _lastFocusEl: null,
          _lastActivatedEl: null,
            _lastActivatedAt: 0,
              _focusTrapBound: false,
                _fallbackTrapPanel: null,
                  _fallbackKeyHandler: null,
                    _inertedNodes: [],

                      _ensureActivationTracking() {
          if (this._focusTrapBound) return;
          this._focusTrapBound = true;
          document.addEventListener('click', (e) => {
            const trigger = e.target && e.target.closest ? e.target.closest('button, a, summary, [tabindex], [role="button"]') : null;
            if (trigger && !trigger.closest('dialog[open]')) {
              this._lastActivatedEl = trigger;
              this._lastActivatedAt = Date.now();
            }
          }, true);
          window.addEventListener('rg:cart:updated', () => {
            if (document.getElementById('rg-minicart-body')) {
              this.renderMiniCart();
            }
          });
        },

        _restoreFocus() {
          const target = this._lastFocusEl;
          this._lastFocusEl = null;
          this._lastActivatedEl = null;
          if (target && document.contains(target) && typeof target.focus === 'function') {
            target.focus({ preventScroll: true });
          }
        },

        _getFocusables(container) {
          if (!container) return [];
          return Array.from(container.querySelectorAll(
            'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), a[href], summary, [tabindex]:not([tabindex="-1"])'
          )).filter((el) => el.offsetParent !== null || el === document.activeElement);
        },

        _focusFirstControl(container) {
          if (!container) return;
          const focusable = container.querySelector('[autofocus]') || this._getFocusables(container)[0];
          if (focusable && typeof focusable.focus === 'function') {
            setTimeout(() => focusable.focus({ preventScroll: true }), 20);
          } else {
            if (!container.hasAttribute('tabindex')) container.setAttribute('tabindex', '-1');
            container.focus({ preventScroll: true });
          }
        },

        _setFallbackInert(active, panel) {
          this._inertedNodes.forEach((n) => { n.inert = false; });
          this._inertedNodes = [];
          if (!active) return;
          Array.from(document.body.children).forEach((child) => {
            if (child !== panel && child.id !== 'rg-toast-stack' && !child.inert) {
              child.inert = true;
              this._inertedNodes.push(child);
            }
          });
        },

        _attachDialogFocusTrap(panel, handleEscape) {
          this._detachFallbackTrap();
          this._fallbackTrapPanel = panel;
          this._fallbackKeyHandler = (e) => {
            const activePanel = document.querySelector('dialog[open]') || panel;
            if (!activePanel || !activePanel.hasAttribute('open')) return;
            if (handleEscape && e.key === 'Escape') {
              e.preventDefault();
              this.closeModal(activePanel.id);
              return;
            }
            if (e.key !== 'Tab') return;
            const list = this._getFocusables(activePanel);
            if (!list.length) { e.preventDefault(); return; }
            const first = list[0];
            const last = list[list.length - 1];
            if (e.shiftKey && (document.activeElement === first || !activePanel.contains(document.activeElement))) {
              e.preventDefault();
              last.focus();
            } else if (!e.shiftKey && (document.activeElement === last || !activePanel.contains(document.activeElement))) {
              e.preventDefault();
              first.focus();
            }
          };
          document.addEventListener('keydown', this._fallbackKeyHandler);
        },

        _detachFallbackTrap() {
          if (this._fallbackKeyHandler) {
            document.removeEventListener('keydown', this._fallbackKeyHandler);
            this._fallbackKeyHandler = null;
          }
          this._fallbackTrapPanel = null;
          this._setFallbackInert(false);
        },

        _onDialogClosed(panel) {
          this._detachFallbackTrap();
          if (panel) {
            panel.classList.remove('is-open');
            panel.querySelectorAll('video').forEach((video) => video.pause());
            if (panel.id === 'rg-quickview-modal') {
              panel.setAttribute('aria-label', 'Product Quick View');
            }
          }
          document.documentElement.classList.toggle('has-open-dialog', !!document.querySelector('dialog[open]'));
          if (!document.querySelector('dialog[open]')) {
            this._restoreFocus();
          }
        },

        openModal(id) {
          this._ensureActivationTracking();
          const panel = document.getElementById(id);
          if (!panel || panel.open) return;
          const alreadyOpen = document.querySelector('dialog[open]');
          if (!alreadyOpen) {
            const activeEl = document.activeElement;
            const recentClick = this._lastActivatedEl && (Date.now() - this._lastActivatedAt) < 350 && document.contains(this._lastActivatedEl);
            const candidate = recentClick
              ? this._lastActivatedEl
              : (activeEl && activeEl !== document.body && !activeEl.closest('dialog[open]') ? activeEl : this._lastActivatedEl);
            if (candidate && document.contains(candidate)) {
              this._lastFocusEl = candidate;
            }
          }
          if (alreadyOpen) {
            this._lastFocusEl = null;
            document.querySelectorAll('dialog[open]').forEach((openDlg) => {
              openDlg.classList.remove('is-open');
              if (openDlg.close) openDlg.close();
              else openDlg.removeAttribute('open');
            });
          }
          panel.classList.add('is-open');
          panel.removeAttribute('aria-hidden');
          if (typeof panel.showModal === 'function') {
            panel.showModal();
            this._attachDialogFocusTrap(panel, false);
          } else {
            panel.setAttribute('open', '');
            this._setFallbackInert(true, panel);
            this._attachDialogFocusTrap(panel, true);
            this._focusFirstControl(panel);
          }
          document.documentElement.classList.add('has-open-dialog');
        },
        openDrawer(id) {
          this.openModal(id === 'rg-filter-drawer' ? 'filter-dialog' : id);
        },
        closeModal(id) {
          const panel = document.getElementById(id);
          if (!panel || !panel.hasAttribute('open')) return;
          panel.querySelectorAll('video').forEach((video) => video.pause());
          if (typeof panel.close === 'function') {
            panel.close();
          } else {
            panel.removeAttribute('open');
            this._onDialogClosed(panel);
          }
        },
        closeAllOverlays() {
          document.querySelectorAll('dialog[open]').forEach((panel) => this.closeModal(panel.id));
        },

        renderMiniCart() {
          const summary = window.RG.cart.getSummary();
          const fmt = window.RG.data.formatPKR;
          const activeKey = document.activeElement && document.activeElement.getAttribute ? document.activeElement.getAttribute('data-rg-minicart-qty') : null;

          document.querySelectorAll('[data-rg-cart-count]').forEach((el) => {
            el.textContent = summary.count;
            el.classList.add('is-bouncing');
            setTimeout(() => el.classList.remove('is-bouncing'), 250);
          });

          const body = document.getElementById('rg-minicart-body');
          const footer = document.getElementById('rg-minicart-footer');
          if (!body || !footer) return;

          const isUnlocked = summary.freeShippingRemaining <= 0;
          const shipMsg = !isUnlocked
            ? `Add <strong>${fmt(summary.freeShippingRemaining)}</strong> more for free delivery across Pakistan.`
            : `<span class="detail-color-9"><svg width="15" height="15" aria-hidden="true"><use href="#icon-check"></use></svg> You've unlocked free delivery across Pakistan!</span>`;

          if (summary.items.length === 0) {
            const suggested = window.RG.data.getProducts().slice(0, 3);
            window.RG.render(body, `
          <div class="detail-text-align-4">
            <p class="detail-font-family-1">Your cart is empty, for now. Start with our most-loved pieces from Gilgit and Hunza, or explore by valley.</p>
            <a href="shop.html" class="rg-btn rg-btn--primary rg-btn--sm">Explore the Collection</a>
          </div>
          <hr class="rg-stitch-line detail-margin-block-7">
          <h4 class="detail-font-size-54">Most-Loved Pieces</h4>
          <div class="detail-display-44">
            ${suggested.map((p) => {
              const sImg = p.images && p.images[0] && p.images[0].src;
              return `
              <div class="detail-display-45">
                ${sImg
                  ? `<img src="${escHtml(safeUrl(sImg, ''))}" alt="${escHtml(p.name)}" width="52" height="64" class="detail-width-19">`
                  : `<span class="detail-width-20">${this.renderMediaPlaceholder(p, 'thumb')}</span>`}
                <div class="detail-flex-3">
                  <a href="product.html?id=${encodeURIComponent(p.id)}" class="detail-font-weight-8">${escHtml(p.name)}</a>
                  <span class="detail-font-size-39">${fmt(p.price)}</span>
                </div>
                <button type="button" class="rg-btn rg-btn--outline rg-btn--sm" data-rg-add-to-cart="${escHtml(p.id)}">+ Add</button>
              </div>
            `;
            }).join('')}
          </div>
        `);
            window.RG.render(footer, '');
            return;
          }

          window.RG.render(body, `
        <div class="rg-shipping-bar ${isUnlocked ? 'is-unlocked' : ''}">
          <div class="detail-font-size-55">${shipMsg}</div>
          <div class="rg-shipping-bar__track">
            <div class="rg-shipping-bar__fill" data-progress="${Number(summary.freeShippingProgress) || 0}"></div>
          </div>
        </div>
        <div class="detail-display-46">
          ${summary.items.map((item) => `
            <div class="detail-display-47">
              <a href="product.html?id=${encodeURIComponent(item.productId)}">
                ${item.image
              ? `<img src="${escHtml(safeUrl(item.image, ''))}" alt="${escHtml(item.name)}" width="64" height="80" class="detail-width-21">`
              : `<span class="detail-display-48">${this.renderMediaPlaceholder(item, 'thumb')}</span>`}
              </a>
              <div class="detail-flex-3">
                <div class="detail-display-49">
                  <a href="product.html?id=${encodeURIComponent(item.productId)}" class="detail-font-weight-9">${escHtml(item.name)}</a>
                  <button type="button" aria-label="Remove ${escHtml(item.name)}" data-rg-cart-remove="${escHtml(item.key)}" class="detail-color-4">✕</button>
                </div>
                <div class="detail-font-size-56">
                  ${escHtml(item.size)} · ${escHtml(String(item.colour || '').replace(/\s*\(#[0-9A-Fa-f]{6}\)/, ''))}
                </div>
                <div class="detail-display-50">
                  <div class="quantity detail-height-1">
                    <button type="button" data-rg-cart-dec="${escHtml(item.key)}" aria-label="Decrease quantity for ${escHtml(item.name)}">−</button>
                    <input type="number" class="qty detail-width-23" value="${Number(item.qty) || 1}" min="1" max="99" data-rg-minicart-qty="${escHtml(item.key)}" aria-label="Quantity for ${escHtml(item.name)}">
                    <button type="button" data-rg-cart-inc="${escHtml(item.key)}" aria-label="Increase quantity for ${escHtml(item.name)}">+</button>
                  </div>
                  <strong class="rg-tabular detail-font-size-57">${fmt((Number(item.price) || 0) * (Number(item.qty) || 1))}</strong>
                </div>
              </div>
            </div>
          `).join('')}
        </div>
      `);

          body.querySelectorAll('[data-rg-minicart-qty]').forEach((qtyField) => {
            qtyField.addEventListener('change', () => {
              const k = qtyField.getAttribute('data-rg-minicart-qty');
              const parsed = Math.trunc(Number(qtyField.value));
              const qty = Number.isFinite(parsed) ? Math.max(1, Math.min(99, parsed)) : 1;
              window.RG.cart.updateQty(k, qty);
            });
          });

          if (activeKey) {
            const refocused = body.querySelector(`[data-rg-minicart-qty="${CSS.escape(activeKey)}"]`);
            if (refocused) refocused.focus();
          }

          window.RG.render(footer, `
        <label class="detail-display-51">
          <span><input type="checkbox" data-rg-giftwrap-toggle ${summary.giftWrap ? 'checked' : ''}> Add heritage gift wrap & origin card (+PKR 300)</span>
        </label>
        <div class="detail-display-52">
          <span>Subtotal</span>
          <span>${fmt(summary.total)}</span>
        </div>
        <div class="detail-display-53">
          <a href="cart.html" class="rg-btn rg-btn--outline">View Cart</a>
          <a href="checkout.html" class="rg-btn rg-btn--primary">Checkout</a>
        </div>
      `);
        }
      };

      window.RG = window.RG || {};
      window.RG.ui = RGUI;
      RGUI._ensureActivationTracking();
    }) (window, document);
