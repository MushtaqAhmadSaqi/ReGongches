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

  let compareIds = [];
  try {
    compareIds = JSON.parse(window.localStorage.getItem('rg_compare_v1') || '[]');
  } catch (e) { compareIds = []; }
  let compareSet = new Set(compareIds.map(Number));

  function escHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function safeUrl(url, fallback = '#') {
    const raw = String(url || '').trim();
    if (!raw || raw.startsWith('//')) return fallback;
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(raw)) {
      return /^https?:/i.test(raw) || /^data:image\/(?:png|jpeg|jpg|webp|gif);/i.test(raw) ? raw : fallback;
    }
    return raw;
  }

  function formatRating(val) {
    const num = Number(val);
    return Number.isFinite(num) ? num.toFixed(1) : '5.0';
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
    renderProductCard(product) {
      if (!product) return '';
      const fmt = window.RG.data.formatPKR;
      const pid = Number(product.id);
      const inWishlist = window.RG.wishlist && window.RG.wishlist.has(pid);
      const inCompare = compareSet.has(pid);
      const images = Array.isArray(product.images) ? product.images.filter((im) => im && im.src) : [];
      const img1 = images.length > 0 ? safeUrl(images[0].src, '') : '';
      const img1Alt = (images.length > 0 && images[0].alt) || product.name;
      const img2 = images.length > 1 ? safeUrl(images[1].src, '') : '';
      const hasImages = Boolean(img1);
      const hasSecondary = Boolean(img2);

      let statusHtml = '';
      if (product.sale_price && product.sale_price < product.regular_price) {
        statusHtml = '<span class="rg-product-card__status rg-product-card__status--sale">Sale</span>';
      } else if (product.availability === 'made-to-order') {
        statusHtml = '<span class="rg-product-card__status">Made to order</span>';
      }

      const priceHtml = (product.sale_price && product.sale_price < product.regular_price)
        ? `<span class="price"><del><span class="woocommerce-Price-amount amount">${escHtml(fmt(product.regular_price))}</span></del> <ins><span class="woocommerce-Price-amount amount">${escHtml(fmt(product.sale_price))}</span></ins></span>`
        : `<span class="price"><span class="woocommerce-Price-amount amount">${escHtml(fmt(product.price))}</span></span>`;

      const colours = (product.attributes && product.attributes.colour) || [];
      const swatchesHtml = colours.slice(0, 4).map((c, idx) => {
        const hexMatch = String(c || '').match(/#[0-9A-Fa-f]{6}/);
        const rawHex = hexMatch ? hexMatch[0] : (SWATCH_MAP[c] || '#7A1F2B');
        const hex = /^#[0-9A-Fa-f]{6}$/.test(rawHex) ? rawHex : '#7A1F2B';
        const label = String(c || '').replace(/\s*\(#[0-9A-Fa-f]{6}\)/, '');
        const matchedImg = images.find((im) => im.colour && im.colour.toLowerCase() === label.toLowerCase());
        const safeImg = matchedImg ? safeUrl(matchedImg.src, '') : '';
        const swatchAttr = safeImg ? `data-rg-card-swatch="${escHtml(safeImg)}"` : '';
        return `<button type="button" class="rg-swatch ${idx === 0 ? 'is-selected' : ''}" ${swatchAttr} style="--swatch-color:${escHtml(hex)}" title="${escHtml(label)}" aria-label="Preview ${escHtml(label)}"></button>`;
      }).join('');

      const stockUrgency = (product.stock_quantity && product.stock_quantity <= 5)
        ? `<span class="rg-product-card__stock" title="Limited stock">Only ${Number(product.stock_quantity)} left</span>`
        : '';

      const cardVideoHtml = (hasImages && window.RG.productVideo)
        ? window.RG.productVideo.renderCardVideoLayer(product)
        : '';

      const mediaInnerHtml = hasImages
        ? `
          <img src="${escHtml(img1)}" alt="${escHtml(img1Alt)}" width="640" height="800" loading="lazy" class="rg-product-card__img-primary">
          ${hasSecondary ? `<img src="${escHtml(img2)}" alt="${escHtml(img1Alt)} detail view" width="640" height="800" loading="lazy" class="rg-product-card__img-secondary">` : ''}
          ${cardVideoHtml}
        `
        : this.renderMediaPlaceholder(product, 'card');

      const regionName = String(product.region || 'Gilgit-Baltistan');
      const productUrl = `product.html?id=${encodeURIComponent(product.id)}`;

      return `
        <!-- WP PARTIAL: template-parts/content-product-card.php -->
        <li class="product type-product status-publish instock" data-product-id="${escHtml(product.id)}">
          <div class="rg-product-card__media" data-rg-video-host>
            ${statusHtml}
            <button type="button" class="rg-product-card__wishlist ${inWishlist ? 'is-active' : ''}" data-rg-wishlist-toggle="${escHtml(product.id)}" aria-label="Save ${escHtml(product.name)} to wishlist" aria-pressed="${inWishlist ? 'true' : 'false'}">
              <svg width="18" height="18" aria-hidden="true"><use href="#icon-heart"></use></svg>
            </button>
            <a href="${productUrl}" class="woocommerce-LoopProduct-link woocommerce-loop-product__link">
              ${mediaInnerHtml}
            </a>
            <div class="rg-product-card__actions">
              <button type="button" class="rg-product-card__quickview" data-rg-quick-view="${escHtml(product.id)}" aria-label="Quick view of ${escHtml(product.name)}">
                <svg width="14" height="14" aria-hidden="true"><use href="#icon-eye"></use></svg> Quick View
              </button>
              <button type="button" class="rg-product-card__quick-atc" data-rg-add-to-cart="${escHtml(product.id)}" aria-label="Add ${escHtml(product.name)} to bag">
                <svg width="14" height="14" aria-hidden="true"><use href="#icon-bag"></use></svg> Add
              </button>
            </div>
          </div>
          <div class="rg-product-card__body">
            <div class="rg-product-card__meta">
              <a href="region.html?region=${encodeURIComponent(regionName.toLowerCase())}" class="rg-product-card__region">${escHtml(regionName)}</a>
              ${stockUrgency}
              <div class="star-rating" aria-label="Rated ${escHtml(formatRating(product.rating))} out of 5">
                <span>★ ${escHtml(formatRating(product.rating))}</span>
                <span class="rg-review-count">(${Number(product.review_count) || 0})</span>
              </div>
            </div>
            <h2 class="woocommerce-loop-product__title">
              <!-- WP: the_title() -->
              <a href="${productUrl}">${escHtml(product.name)}</a>
            </h2>
            <!-- WP: wc_price() -->
            ${priceHtml}
            <div class="rg-product-card__options">
              <div class="rg-swatches" aria-label="Available colours">${swatchesHtml}</div>
              <label class="rg-compare-label">
                <input type="checkbox" data-rg-compare-toggle="${escHtml(product.id)}" ${inCompare ? 'checked' : ''}> Compare
              </label>
            </div>
            <div class="rg-product-card__footer">
              <button type="button" class="button add_to_cart_button" data-rg-add-to-cart="${escHtml(product.id)}">
                Add to Cart
              </button>
            </div>
          </div>
        </li>
      `;
    },

    /* <!-- WP PARTIAL: template-parts/content-artisan-card.php --> */
    renderArtisanCard(artisan) {
      if (!artisan) return '';
      const artUrl = `artisan.html?id=${encodeURIComponent(artisan.id)}`;
      return `
        <!-- WP PARTIAL: template-parts/content-artisan-card.php -->
        <article class="post rg-artisan-card">
          <div class="rg-artisan-card__top">
            <img src="${escHtml(safeUrl(artisan.avatar, ''))}" alt="${escHtml(artisan.name)}" width="72" height="72" loading="lazy" class="rg-artisan-card__avatar">
            <div>
              <span class="rg-artisan-card__region">${escHtml(artisan.region)}</span>
              <h3 class="entry-title rg-artisan-card__title"><a href="${artUrl}">${escHtml(artisan.name)}</a></h3>
              <p class="rg-artisan-card__craft">${escHtml(artisan.craft)}</p>
            </div>
          </div>
          <div class="rg-artisan-card__body">
            <blockquote class="rg-artisan-card__quote">"${escHtml(artisan.quote)}"</blockquote>
            <p class="rg-text-sm">${escHtml(artisan.shortBio)}</p>
            <div class="rg-artisan-card__footer">
              <span class="rg-text-sm rg-text-muted">${escHtml(artisan.permissionStatus)}</span>
              <a href="${artUrl}" class="rg-btn rg-btn--outline rg-btn--sm">View Profile</a>
            </div>
          </div>
        </article>
      `;
    },

    /* <!-- WP PARTIAL: template-parts/content-journal-card.php --> */
    renderJournalCard(post) {
      if (!post) return '';
      const postUrl = `journal-post.html?id=${encodeURIComponent(post.id)}`;
      return `
        <!-- WP PARTIAL: template-parts/content-journal-card.php -->
        <article class="post rg-journal-card">
          <a href="${postUrl}" class="rg-journal-card__media">
            <img src="${escHtml(safeUrl(post.image, ''))}" alt="${escHtml(post.title)}" width="640" height="400" loading="lazy">
          </a>
          <div class="rg-journal-card__body">
            <div class="rg-flex-between rg-journal-card__meta">
              <span>${escHtml(post.category)}</span>
              <span>${escHtml(post.readingTime)} · ${escHtml(post.date)}</span>
            </div>
            <h3 class="entry-title rg-journal-card__title">
              <!-- WP: the_title() -->
              <a href="${postUrl}">${escHtml(post.title)}</a>
            </h3>
            <p class="rg-journal-card__excerpt">${escHtml(post.excerpt)}</p>
            <a href="${postUrl}" class="rg-stitched-link rg-journal-card__link">
              Read Story
            </a>
          </div>
        </article>
      `;
    },

    /* <!-- WP PARTIAL: template-parts/content-review-card.php --> */
    renderReviewCard(rev) {
      if (!rev) return '';
      const rating = Math.max(0, Math.min(5, Math.round(Number(rev.rating) || 5)));
      const stars = '★'.repeat(rating) + '☆'.repeat(5 - rating);
      const helpful = Number(rev.helpfulCount) || 4;
      const safePhoto = rev.photo ? safeUrl(rev.photo, '') : '';
      return `
        <!-- WP PARTIAL: template-parts/content-review-card.php -->
        <article class="rg-review-card" data-review-rating="${rating}">
          <div class="rg-review-card__head">
            <span class="star-rating" aria-label="${rating} out of 5 stars">${stars}</span>
            <span class="rg-text-sm rg-text-muted">${escHtml(rev.source)} · ${escHtml(rev.date)}</span>
          </div>
          <h3 class="rg-review-card__title">"${escHtml(rev.title)}"</h3>
          <p class="rg-review-card__body">${escHtml(rev.comment)}</p>
          ${safePhoto ? `
            <button type="button" data-rg-lightbox-img="${escHtml(safePhoto)}" class="rg-review-photo-btn">
              <img src="${escHtml(safePhoto)}" alt="Customer review photo" width="56" height="56" loading="lazy" class="rg-review-card__photo">
            </button>
          ` : ''}
          <div class="rg-review-card__foot">
            <div>
              <strong>${escHtml(rev.reviewer)}</strong>
              <span class="rg-review-card__fit">Fit: ${escHtml(rev.fitScore)}</span>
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
      el.innerHTML = `
        <span>${escHtml(message)}</span>
        ${options.viewCart ? '<a href="cart.html" class="rg-btn rg-btn--sm rg-toast__action">View cart</a>' : ''}
        ${options.undo ? '<button type="button" class="rg-btn rg-btn--sm rg-toast__action" data-rg-toast-undo>Undo</button>' : ''}
        <button type="button" class="rg-toast__close" aria-label="Dismiss notification">✕</button>
      `;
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
      compareSet = new Set(compareIds.map(Number));
      document.querySelectorAll('[data-rg-compare-toggle]').forEach((chk) => {
        chk.checked = compareSet.has(Number(chk.getAttribute('data-rg-compare-toggle')));
      });
    },

    toggleCompare(productId) {
      const id = Number(productId);
      if (compareSet.has(id)) {
        compareIds = compareIds.filter((x) => Number(x) !== id);
        compareSet.delete(id);
      } else {
        if (compareIds.length >= 3) {
          this.toast('You can compare up to 3 pieces at a time.');
          this._syncCompareCheckboxes();
          return false;
        }
        compareIds.push(id);
        compareSet.add(id);
      }
      try { window.localStorage.setItem('rg_compare_v1', JSON.stringify(compareIds)); } catch (e) {}
      this._syncCompareCheckboxes();
      this.renderCompareTray();
      return compareSet.has(id);
    },

    clearCompare() {
      compareIds = [];
      compareSet = new Set();
      try { window.localStorage.setItem('rg_compare_v1', '[]'); } catch (e) {}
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
      if (!compareIds.length) {
        tray.classList.remove('is-open');
        return;
      }
      const items = compareIds.map((id) => window.RG.data.getProductById(id)).filter(Boolean);
      tray.classList.add('is-open');
      tray.innerHTML = `
        <div class="rg-container rg-compare-bar__inner">
          <div class="rg-flex-wrap">
            <strong class="rg-compare-bar__title">Compare (${items.length}/3):</strong>
            ${items.map((p) => `
              <span class="rg-chip">
                ${escHtml(p.name)}
                <button type="button" data-rg-compare-remove="${escHtml(p.id)}" aria-label="Remove ${escHtml(p.name)}">✕</button>
              </span>
            `).join('')}
          </div>
          <div class="rg-flex-row">
            <button type="button" class="rg-btn rg-btn--primary rg-btn--sm" data-rg-open-compare-modal>Compare Side-by-Side</button>
            <button type="button" class="rg-btn rg-btn--outline rg-btn--sm" data-rg-clear-compare>Clear</button>
          </div>
        </div>
      `;
    },

    openCompareModal() {
      const items = compareIds.map((id) => window.RG.data.getProductById(id)).filter(Boolean);
      if (!items.length) return;
      const modal = document.getElementById('rg-quickview-modal');
      const body = document.getElementById('rg-quickview-body');
      if (!modal || !body) return;
      const fmt = window.RG.data.formatPKR;
      body.innerHTML = `
        <h2 class="rg-modal__title rg-mb-4">Compare Mountain Heritage Pieces</h2>
        <div class="rg-table-scroll">
          <table class="shop_table cart">
            <thead>
              <tr>
                <th>Attribute</th>
                ${items.map((p) => `<th><a href="product.html?id=${encodeURIComponent(p.id)}">${escHtml(p.name)}</a></th>`).join('')}
              </tr>
            </thead>
            <tbody>
              <tr><td><strong>Price</strong></td>${items.map((p) => `<td class="rg-tabular">${escHtml(fmt(p.sale_price || p.price))}</td>`).join('')}</tr>
              <tr><td><strong>Region / District</strong></td>${items.map((p) => `<td>${escHtml(p.district || p.region)}</td>`).join('')}</tr>
              <tr><td><strong>Craft Type</strong></td>${items.map((p) => `<td>${escHtml(p.craft_type)}</td>`).join('')}</tr>
              <tr><td><strong>Material</strong></td>${items.map((p) => `<td>${escHtml(p.specs ? p.specs.material : ((p.attributes && p.attributes.material) || []).join(', '))}</td>`).join('')}</tr>
              <tr><td><strong>Sizes</strong></td>${items.map((p) => `<td>${escHtml(((p.attributes && p.attributes.size) || []).join(', '))}</td>`).join('')}</tr>
              <tr><td><strong>Time to Make</strong></td>${items.map((p) => `<td>${escHtml(p.specs ? p.specs.technique : (p.time_to_make || 'Hand-loomed'))}</td>`).join('')}</tr>
              <tr><td><strong>Dispatch Window</strong></td>${items.map((p) => `<td>${escHtml(p.dispatch_days ? p.dispatch_days.join('–') + ' days' : '1–2 days')}</td>`).join('')}</tr>
            </tbody>
          </table>
        </div>
      `;
      this.openModal('rg-quickview-modal');
    },

    openGiftFinderModal() {
      const modal = document.getElementById('rg-quickview-modal');
      const body = document.getElementById('rg-quickview-body');
      if (!modal || !body) return;

      body.innerHTML = `
        <h2 class="rg-modal__title rg-mb-4">Mountain Gift Finder Quiz</h2>
        <p class="rg-text-sm rg-text-muted rg-mb-4">
          Answer four quick questions to discover three curated pieces from Gilgit-Baltistan.
        </p>

        <div class="rg-quiz-progress-track">
          <div id="rg-quiz-progress" class="rg-quiz-progress-fill"></div>
        </div>

        <form id="rg-gift-quiz-form" class="rg-stack-md">
          <div class="rg-quiz-grid">
            <div class="rg-form-row">
              <label for="rg-quiz-recipient" class="rg-quiz-label">1. Who is this gift for?</label>
              <select id="rg-quiz-recipient" name="recipient" class="rg-quiz-field">
                <option value="him">Father, Brother, Groom or Friend</option>
                <option value="her">Mother, Sister, Bride or Colleague</option>
                <option value="guest">University Guest or Official Delegation</option>
              </select>
            </div>
            <div class="rg-form-row">
              <label for="rg-quiz-occasion" class="rg-quiz-label">2. What is the occasion?</label>
              <select id="rg-quiz-occasion" name="occasion" class="rg-quiz-field">
                <option value="Wedding">Wedding, Mehndi or Nikah</option>
                <option value="Cultural event">University Cultural Day / Festival</option>
                <option value="Winter">Winter Warmth &amp; Daily Wear</option>
                <option value="Gift">Birthday, Eid or Hospitality</option>
              </select>
            </div>
            <div class="rg-form-row">
              <label for="rg-quiz-budget" class="rg-quiz-label">3. Target Budget?</label>
              <select id="rg-quiz-budget" name="budget" class="rg-quiz-field">
                <option value="3000">Gifts Under PKR 3,000</option>
                <option value="6000">PKR 3,000 – PKR 6,000 (Mid-Range)</option>
                <option value="25000">PKR 6,000+ (Ceremonial &amp; Luxury)</option>
              </select>
            </div>
            <div class="rg-form-row">
              <label for="rg-quiz-style" class="rg-quiz-label">4. Aesthetic Style?</label>
              <select id="rg-quiz-style" name="style" class="rg-quiz-field">
                <option value="traditional">Traditional Undyed Sheep Wool</option>
                <option value="embroidered">Fine Silk-Thread Needlework</option>
                <option value="everyday">Everyday Portable Keepsake</option>
              </select>
            </div>
          </div>
          <button type="submit" class="rg-btn rg-btn--primary rg-btn--sm rg-quiz-submit">
            Reveal 3 Recommended Gifts
          </button>
        </form>

        <div id="rg-gift-quiz-results" class="rg-mt-6"></div>
      `;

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
          resBox.innerHTML = `
            <h3 class="rg-mb-4">Top 3 Recommended Pieces for Your Selection</h3>
            <ul class="products rg-quiz-results-grid">
              ${topThree.map((p) => this.renderProductCard(p)).join('')}
            </ul>
            <div class="rg-quiz-cta-box">
              <p class="rg-text-sm rg-text-muted rg-mb-4">
                Looking for a ready-boxed ensemble with an authenticity card?
              </p>
              <a href="gift-sets.html" class="rg-btn rg-btn--secondary rg-btn--sm">Build a Custom Heritage Gift Set</a>
            </div>
          `;
          if (window.RG.productVideo) window.RG.productVideo.mount(resBox);
        });
      }
      this.openModal('rg-quickview-modal');
    },

    openSizeGuideModal(type = 'cap') {
      const modal = document.getElementById('rg-size-guide-modal');
      if (!modal) return;
      const tabs = Array.from(modal.querySelectorAll('[data-size-tab]'));
      const panels = modal.querySelectorAll('[data-size-panel]');
      const activeType = (type === 'none' || !type) ? 'cap' : type;
      tabs.forEach((t) => {
        const key = t.getAttribute('data-size-tab');
        const match = key === activeType;
        t.setAttribute('role', 'tab');
        t.setAttribute('aria-selected', String(match));
        t.setAttribute('tabindex', match ? '0' : '-1');
        t.classList.toggle('rg-btn--primary', match);
        t.classList.toggle('rg-btn--outline', !match);
        if (t.dataset.rgKeyBound !== '1') {
          t.dataset.rgKeyBound = '1';
          t.addEventListener('keydown', (e) => {
            const idx = tabs.indexOf(t);
            if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
              e.preventDefault();
              const next = tabs[(idx + 1) % tabs.length];
              this.openSizeGuideModal(next.getAttribute('data-size-tab'));
              next.focus();
            } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
              e.preventDefault();
              const prev = tabs[(idx - 1 + tabs.length) % tabs.length];
              this.openSizeGuideModal(prev.getAttribute('data-size-tab'));
              prev.focus();
            }
          });
        }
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
      const qvHeroSrc = qvHero ? safeUrl(qvHero.src, '') : '';
      const qvVideoSpec = window.RG.productVideo ? window.RG.productVideo.getVideoSpec(product) : product.video;
      const effectivePrice = (product.sale_price && product.sale_price < product.regular_price) ? product.sale_price : product.price;

      body.innerHTML = `
        <div class="rg-qv-layout">
          <div class="rg-stack-sm">
            <div id="rg-qv-media-container" class="rg-qv-media">
              ${qvHeroSrc
                ? `<img id="rg-qv-main-img" src="${escHtml(qvHeroSrc)}" alt="${escHtml(qvHero.alt || product.name)}">`
                : this.renderMediaPlaceholder(product, 'gallery')}
            </div>
            ${qvVideoSpec ? `
              <button type="button" class="rg-btn rg-btn--secondary rg-btn--sm rg-w-full" id="rg-qv-toggle-video-btn">
                Play Craft Demonstration Video
              </button>
            ` : ''}
            <small class="rg-text-sm rg-text-muted">${qvHeroSrc ? 'Studio piece preview' : 'Photo pending'} · ${escHtml(product.region)}</small>
          </div>
          <div class="rg-stack-md">
            <div>
              <p class="rg-text-sm rg-text-muted">${escHtml(product.region)} · ${escHtml(product.craft_type)}</p>
              <h2 class="rg-modal__title">${escHtml(product.name)}</h2>
              <p class="price rg-tabular rg-mt-4">${escHtml(fmt(effectivePrice))}</p>
            </div>
            <p class="rg-text-sm rg-text-muted">${escHtml(product.short_description)}</p>
            <div>
              <div class="rg-flex-between rg-mb-4">
                <strong class="rg-text-sm">Select Size</strong>
                <button type="button" class="rg-qv-link-btn" data-rg-open-size-guide="${escHtml(product.size_guide_type)}">Size Guide (cm/in)</button>
              </div>
              <div class="rg-size-buttons" data-qv-sizes>
                ${sizes.map((s, idx) => `<button type="button" class="rg-size-btn ${idx === 0 ? 'is-selected' : ''}" data-qv-size="${escHtml(s)}">${escHtml(s)}</button>`).join('')}
              </div>
            </div>
            <div>
              <strong class="rg-text-sm rg-mb-4">Colour: <span data-qv-colour-label>${escHtml(String(colours[0]).replace(/\s*\(#[0-9A-Fa-f]{6}\)/, ''))}</span></strong>
              <div class="rg-flex-row rg-mt-4">
                ${colours.map((c, idx) => `<button type="button" class="rg-btn rg-btn--sm ${idx === 0 ? 'rg-btn--secondary' : 'rg-btn--outline'}" data-qv-colour="${escHtml(c)}" data-qv-colour-idx="${idx}">${escHtml(String(c).replace(/\s*\(#[0-9A-Fa-f]{6}\)/, ''))}</button>`).join('')}
              </div>
            </div>
            <div class="rg-flex-row">
              <button type="button" class="rg-btn rg-btn--primary rg-flex-1" data-qv-add="${escHtml(product.id)}">Add to Cart — ${escHtml(fmt(effectivePrice))}</button>
              <a href="product.html?id=${encodeURIComponent(product.id)}" class="rg-btn rg-btn--outline">Full Details</a>
            </div>
          </div>
        </div>
      `;

      const qvVidBtn = body.querySelector('#rg-qv-toggle-video-btn');
      const qvMedia = body.querySelector('#rg-qv-media-container');
      if (qvVidBtn && qvMedia && qvVideoSpec) {
        qvVidBtn.addEventListener('click', () => {
          const isShowingVideo = qvMedia.querySelector('video');
          if (isShowingVideo) {
            isShowingVideo.remove();
            const img = qvMedia.querySelector('img');
            if (img) img.hidden = false;
            qvVidBtn.textContent = 'Play Craft Demonstration Video';
          } else {
            const img = qvMedia.querySelector('img');
            if (img) img.hidden = true;
            const vid = document.createElement('video');
            vid.src = safeUrl(qvVideoSpec.src, '');
            vid.poster = safeUrl(qvVideoSpec.poster || '', '');
            vid.controls = true;
            vid.muted = true;
            vid.autoplay = true;
            vid.loop = true;
            vid.playsInline = true;
            qvMedia.appendChild(vid);
            qvVidBtn.textContent = 'Switch Back to Product Image';
          }
        });
      }

      body.querySelectorAll('[data-qv-size]').forEach((btn) => {
        btn.addEventListener('click', () => {
          body.querySelectorAll('[data-qv-size]').forEach((b) => b.classList.remove('is-selected'));
          btn.classList.add('is-selected');
        });
      });

      body.querySelectorAll('[data-qv-colour]').forEach((btn) => {
        btn.addEventListener('click', () => {
          body.querySelectorAll('[data-qv-colour]').forEach((b) => {
            b.classList.remove('rg-btn--secondary');
            b.classList.add('rg-btn--outline');
          });
          btn.classList.add('rg-btn--secondary');
          btn.classList.remove('rg-btn--outline');
          const lbl = body.querySelector('[data-qv-colour-label]');
          const rawCol = btn.getAttribute('data-qv-colour') || '';
          if (lbl) lbl.textContent = rawCol.replace(/\s*\(#[0-9A-Fa-f]{6}\)/, '');
          const colName = rawCol.replace(/\s*\(#[0-9A-Fa-f]{6}\)/, '').trim().toLowerCase();
          const img = body.querySelector('#rg-qv-main-img');
          const targetImg = qvImages.find((im) => im.colour && im.colour.toLowerCase() === colName) || null;
          if (img && targetImg) {
            const existingVideo = qvMedia && qvMedia.querySelector('video');
            if (existingVideo) {
              existingVideo.remove();
              img.hidden = false;
              if (qvVidBtn) qvVidBtn.textContent = 'Play Craft Demonstration Video';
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

    _restoreFocus() {
      const target = this._lastFocusEl;
      this._lastFocusEl = null;
      if (target && document.contains(target) && typeof target.focus === 'function') {
        target.focus({ preventScroll: true });
      }
    },

    _focusFirstControl(container) {
      if (!container) return;
      const focusable = container.querySelector(
        'input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), button:not([disabled]), a[href], [tabindex]:not([tabindex="-1"])'
      );
      if (focusable && typeof focusable.focus === 'function') {
        setTimeout(() => focusable.focus({ preventScroll: true }), 40);
      }
    },

    _bindFocusTrap(container) {
      if (!container || container.dataset.rgTrapBound === '1') return;
      container.dataset.rgTrapBound = '1';
      container.addEventListener('keydown', (e) => {
        if (e.key !== 'Tab' || !container.classList.contains('is-open')) return;
        const focusables = container.querySelectorAll(
          'a[href]:not([disabled]), button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
        );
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
    },

    openModal(id) {
      if (!document.querySelector('.rg-modal.is-open, .rg-drawer.is-open, .rg-search-overlay.is-open')) {
        this._lastFocusEl = document.activeElement;
      }
      const m = document.getElementById(id);
      const backdrop = document.getElementById('rg-global-backdrop');
      if (m) {
        this._bindFocusTrap(m);
        m.classList.add('is-open');
        m.setAttribute('aria-hidden', 'false');
        this._focusFirstControl(m);
      }
      if (backdrop) backdrop.classList.add('is-open');
    },

    closeModal(id) {
      const m = document.getElementById(id);
      const backdrop = document.getElementById('rg-global-backdrop');
      if (m) {
        m.querySelectorAll('video').forEach((v) => {
          if (!v.paused) v.pause();
        });
        if (m.contains(document.activeElement)) {
          this._restoreFocus();
        }
        m.classList.remove('is-open');
        m.setAttribute('aria-hidden', 'true');
      }
      if (backdrop && !document.querySelector('.rg-modal.is-open, .rg-drawer.is-open, .rg-search-overlay.is-open, .rg-filter-sidebar.is-open')) {
        backdrop.classList.remove('is-open');
      }
    },

    openDrawer(id) {
      if (!document.querySelector('.rg-modal.is-open, .rg-drawer.is-open, .rg-search-overlay.is-open')) {
        this._lastFocusEl = document.activeElement;
      }
      document.querySelectorAll('.rg-drawer.is-open').forEach((other) => {
        if (other.id !== id) {
          other.classList.remove('is-open');
          other.setAttribute('aria-hidden', 'true');
        }
      });
      const d = document.getElementById(id);
      const backdrop = document.getElementById('rg-global-backdrop');
      if (d) {
        this._bindFocusTrap(d);
        d.classList.add('is-open');
        d.setAttribute('aria-hidden', 'false');
        this._focusFirstControl(d);
      }
      if (backdrop) backdrop.classList.add('is-open');
    },

    closeAllOverlays() {
      const hadActiveFocusInsideOverlay = Boolean(
        document.activeElement &&
        document.activeElement.closest('.rg-drawer.is-open, .rg-modal.is-open, .rg-search-overlay.is-open, .rg-filter-sidebar.is-open')
      );
      if (hadActiveFocusInsideOverlay) {
        this._restoreFocus();
      } else {
        this._lastFocusEl = null;
      }
      document.querySelectorAll('.rg-drawer.is-open, .rg-modal.is-open, .rg-search-overlay.is-open, .rg-filter-sidebar.is-open').forEach((el) => {
        el.querySelectorAll('video').forEach((v) => {
          if (!v.paused) v.pause();
        });
        el.classList.remove('is-open');
        if (el.classList.contains('rg-drawer') || el.classList.contains('rg-modal') || el.classList.contains('rg-search-overlay')) {
          el.setAttribute('aria-hidden', 'true');
        }
      });
      const backdrop = document.getElementById('rg-global-backdrop');
      if (backdrop) backdrop.classList.remove('is-open');
    },

    renderMiniCart() {
      const summary = window.RG.cart.getSummary();
      const fmt = window.RG.data.formatPKR;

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
        ? `Add <strong>${escHtml(fmt(summary.freeShippingRemaining))}</strong> more for free delivery across Pakistan.`
        : `<span class="rg-shipping-unlocked"><svg width="15" height="15" aria-hidden="true"><use href="#icon-check"></use></svg> Free delivery across Pakistan unlocked</span>`;

      if (summary.items.length === 0) {
        const suggested = window.RG.data.getProducts().slice(0, 3);
        body.innerHTML = `
          <div class="rg-minicart-empty">
            <p class="rg-minicart-empty__title">Your bag is empty, for now. Start with our most-loved pieces from Gilgit and Hunza.</p>
            <a href="shop.html" class="rg-btn rg-btn--primary rg-btn--sm">Explore the Collection</a>
          </div>
          <hr class="rg-stitch-line">
          <p class="rg-search-col__title">Most-Loved Pieces</p>
          <div class="rg-stack-sm">
            ${suggested.map((p) => {
              const sImg = p.images && p.images[0] && safeUrl(p.images[0].src, '');
              return `
              <div class="rg-minicart-suggest-item">
                ${sImg
                  ? `<img src="${escHtml(sImg)}" alt="${escHtml(p.name)}" width="52" height="64" class="rg-minicart-suggest-thumb">`
                  : `<span class="rg-minicart-suggest-thumb">${this.renderMediaPlaceholder(p, 'thumb')}</span>`}
                <div class="rg-flex-1">
                  <a href="product.html?id=${encodeURIComponent(p.id)}" class="rg-minicart-item__title">${escHtml(p.name)}</a>
                  <span class="rg-text-sm rg-tabular">${escHtml(fmt(p.sale_price || p.price))}</span>
                </div>
                <button type="button" class="rg-btn rg-btn--outline rg-btn--sm" data-rg-add-to-cart="${escHtml(p.id)}">+ Add</button>
              </div>
            `;
            }).join('')}
          </div>
        `;
        footer.innerHTML = '';
        return;
      }

      body.innerHTML = `
        <div class="rg-shipping-bar ${isUnlocked ? 'is-unlocked' : ''}">
          <div class="rg-text-sm">${shipMsg}</div>
          <div class="rg-shipping-bar__track">
            <div class="rg-shipping-bar__fill"></div>
          </div>
        </div>
        <div class="rg-stack-md">
          ${summary.items.map((item) => {
            const safeThumb = safeUrl(item.image, '');
            return `
            <div class="rg-minicart-item">
              <a href="product.html?id=${encodeURIComponent(item.productId)}">
                ${safeThumb
                  ? `<img src="${escHtml(safeThumb)}" alt="${escHtml(item.name)}" width="64" height="80" class="rg-minicart-item__thumb">`
                  : `<span class="rg-minicart-item__thumb">${this.renderMediaPlaceholder(item, 'thumb')}</span>`}
              </a>
              <div class="rg-minicart-item__body">
                <div class="rg-minicart-item__top">
                  <a href="product.html?id=${encodeURIComponent(item.productId)}" class="rg-minicart-item__title">${escHtml(item.name)}</a>
                  <button type="button" class="rg-text-muted" aria-label="Remove ${escHtml(item.name)}" data-rg-cart-remove="${escHtml(item.key)}">✕</button>
                </div>
                <div class="rg-text-sm rg-mb-4">
                  ${escHtml(item.size)} · ${escHtml(String(item.colour || '').replace(/\s*\(#[0-9A-Fa-f]{6}\)/, ''))}
                </div>
                <div class="rg-flex-between">
                  <div class="quantity">
                    <button type="button" data-rg-cart-dec="${escHtml(item.key)}" aria-label="Decrease quantity for ${escHtml(item.name)}">−</button>
                    <input type="number" class="qty" value="${Number(item.qty) || 1}" min="1" max="99" readonly aria-label="Quantity for ${escHtml(item.name)}">
                    <button type="button" data-rg-cart-inc="${escHtml(item.key)}" aria-label="Increase quantity for ${escHtml(item.name)}">+</button>
                  </div>
                  <strong class="rg-tabular">${escHtml(fmt((Number(item.price) || 0) * (Number(item.qty) || 1)))}</strong>
                </div>
              </div>
            </div>
          `;
          }).join('')}
        </div>
      `;

      const fillEl = body.querySelector('.rg-shipping-bar__fill');
      if (fillEl) fillEl.style.width = `${Number(summary.freeShippingProgress) || 0}%`;

      footer.innerHTML = `
        <label class="rg-minicart-giftwrap">
          <span><input type="checkbox" data-rg-giftwrap-toggle ${summary.giftWrap ? 'checked' : ''}> Add heritage gift wrap &amp; origin card (+PKR 300)</span>
        </label>
        <div class="rg-minicart-subtotal">
          <span>Subtotal</span>
          <span>${escHtml(fmt(summary.total))}</span>
        </div>
        <div class="rg-minicart-actions">
          <a href="cart.html" class="rg-btn rg-btn--outline">View Cart</a>
          <a href="checkout.html" class="rg-btn rg-btn--primary">Checkout</a>
        </div>
      `;
    }
  };

  window.RG = window.RG || {};
  window.RG.ui = RGUI;
})(window, document);
