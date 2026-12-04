/* ==========================================================================
   ReGongches Single Product Page Controller (assets/js/product.js)
   Handles gallery + magnifier lens, colour-linked gallery, size buttons,
   city delivery estimator, flippable origin card and "Complete the look" bundle builder.
   ========================================================================== */
(function (window, document) {
  'use strict';

  function escHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function formatFutureDate(daysToAdd) {
    const d = new Date();
    d.setDate(d.getDate() + daysToAdd);
    return d.toLocaleDateString('en-PK', { month: 'short', day: 'numeric' });
  }

  const capPhotoLabels = { front: 'Full view', side: 'Side', detail: 'Detail', lifestyle: 'On model' };
  const colourKey = value => String(value || '').replace(/\s*\(#[0-9a-f]{6}\)/i, '').trim().toLowerCase();

  const RGProductPage = {
    init() {
      const container = document.getElementById('rg-single-product-container');
      if (!container) return;

      const params = new URLSearchParams(window.location.search);
      const explicitId = params.get('id');
      const product = explicitId
        ? window.RG.data.getProductById(explicitId, true)
        : window.RG.data.getProductById('1');

      if (!product) {
        const catalogUnavailable = !window.RG.data.hasCatalog();
        const heading = catalogUnavailable ? 'Product details could not load' : 'Piece not found';
        const breadcrumbEl = document.getElementById('rg-product-breadcrumb-current');
        if (breadcrumbEl) breadcrumbEl.textContent = heading;
        document.title = `${heading} — ReGongches`;
        window.RG.seo?.markUnavailable();
        window.RG.render(container, `
          <div class="rg-empty-box">
            <h1>${heading}</h1>
            <p class="rg-empty-box__desc">${catalogUnavailable ? 'Reload this page and try again.' : `No piece in our catalog matches “${escHtml(explicitId)}”.`}</p>
            <div class="rg-flex-wrap">
              ${catalogUnavailable ? '<button type="button" class="rg-btn rg-btn--primary" data-rg-reload>Reload product</button>' : ''}
              <a href="shop.html" class="rg-btn ${catalogUnavailable ? 'rg-btn--outline' : 'rg-btn--primary'}">Browse the collection</a>
            </div>
          </div>
        `);
        return;
      }

      window.RG.wishlist.addRecentlyViewed(product.id);
      this.renderProduct(container, product);
      window.RG.seo?.publish({
        path: `product.html?id=${encodeURIComponent(product.id)}`,
        title: product.name,
        description: product.short_description,
        image: product.images?.[0]?.src,
        parent: { title: 'Shop', path: 'shop.html' },
        product
      });
    },

    renderProduct(container, product) {
      const fmt = window.RG.data.formatPKR;
      const isGilgitiCap = product.slug === 'traditional-gilgiti-cap';
      container.classList.toggle('pdp-gilgiti-cap', isGilgitiCap);
      const isConcept = product.availability === 'concept';
      const artisan = isConcept ? null : window.RG.data.getArtisanById(product.artisan_id);
      const cfg = window.RG.data.getConfig();

      const breadcrumbEl = document.getElementById('rg-product-breadcrumb-current');
      if (breadcrumbEl) breadcrumbEl.textContent = product.name;
      document.title = (product.seo && product.seo.title) || `${product.name} (${product.region}) — ReGongches`;

      const sizes = (product.attributes && product.attributes.size) || ['Standard'];
      const unavail = (product.attributes && product.attributes.unavailable_sizes) || [];
      const colours = (product.attributes && product.attributes.colour) || ['Default'];

      const minD = product.dispatch_days ? product.dispatch_days[0] : 1;
      const maxD = product.dispatch_days ? product.dispatch_days[1] : 2;
      const estRange = `${formatFutureDate(minD)} – ${formatFutureDate(maxD)}`;

      const waText = encodeURIComponent(`Hi ReGongches, I have a question about ${product.name} (SKU: ${product.sku})`);
      const waFloat = document.querySelector('.rg-whatsapp-float');
      if (waFloat) {
        waFloat.href = `https://wa.me/${cfg.whatsappNumber}?text=${waText}`;
      }

      const pairIds = (product.pairs_with && product.pairs_with.length) ? product.pairs_with : [1, 2, 16].filter((id) => id !== product.id).slice(0, 2);
      const pairProducts = pairIds.map((id) => window.RG.data.getProductById(id)).filter(Boolean);

      // Clean 1-paragraph summary from description_html or short_description
      let cleanCraftSummary = product.short_description;
      if (product.description_html) {
        const pMatch = product.description_html.match(/<p>(.*?)<\/p>/i);
        if (pMatch && pMatch[1]) {
          cleanCraftSummary = pMatch[1].replace(/<[^>]+>/g, '').trim();
        }
      }

      const materialText = (product.specs && product.specs.material) ||
        (product.attributes && product.attributes.material && product.attributes.material.join(', ')) ||
        '100% Handcrafted Mountain Craft';

      const images = Array.isArray(product.images) ? product.images.filter((im) => im && im.src) : [];
      const hasImages = images.length > 0;
      const heroImg = hasImages ? images[0] : null;
      const initialColour = colourKey(heroImg?.colour);
      const videoSpec = window.RG.productVideo ? window.RG.productVideo.getVideoSpec(product) : product.video;
      const totalThumbCount = images.length + (videoSpec ? 1 : 0);
      const showThumbStrip = totalThumbCount > 1;
      const thumbsClass = totalThumbCount > 0 && totalThumbCount < 5
        ? 'woocommerce-product-gallery__thumbs is-compact'
        : 'woocommerce-product-gallery__thumbs';
      const pdpVideoHtml = (hasImages && window.RG.productVideo)
        ? window.RG.productVideo.renderPdpVideoOverlay(product)
        : '';

      const mainGalleryHtml = hasImages
        ? `
            <div class="woocommerce-product-gallery__main${heroImg.generated ? ' is-illustration' : ''}" id="rg-gallery-main" data-rg-video-host${isGilgitiCap ? '' : ' title="Hover to magnify · Click to open full lightbox"'}>
              <img src="${escHtml(heroImg.src)}" alt="${escHtml(heroImg.alt || product.name)}" fetchpriority="high" id="rg-gallery-main-img" width="640" height="800">
              ${isGilgitiCap ? '<img class="pdp-worn-photo" alt="" aria-hidden="true" hidden width="640" height="800" decoding="async">' : ''}
              ${pdpVideoHtml}
              ${isGilgitiCap ? '' : '<div class="rg-magnifier-lens" id="rg-magnifier-lens"></div>'}
              
              
            </div>
          `
        : `
            <div class="woocommerce-product-gallery__main is-media-pending" id="rg-gallery-main">
              ${window.RG.ui.renderMediaPlaceholder(product, 'gallery')}
            </div>
          `;

      const thumbStripHtml = showThumbStrip
        ? `
            <div class="${thumbsClass}" role="region" aria-label="Product gallery thumbnails">
              ${images.map((img, idx) => `
                <button type="button" class="woocommerce-product-gallery__thumb ${idx === 0 ? 'is-active' : ''}" aria-current="${idx === 0 ? 'true' : 'false'}" data-rg-thumb="${escHtml(img.src)}" data-rg-thumb-alt="${escHtml(img.alt || product.name)}" data-rg-thumb-colour="${escHtml(img.colour || '')}"${isGilgitiCap && colourKey(img.colour) !== initialColour ? ' hidden' : ''}>
                  <img src="${escHtml(img.card_src || img.src)}" alt="${isGilgitiCap ? '' : escHtml(img.alt || product.name)}" width="120" height="120" loading="lazy" decoding="async" fetchpriority="low">
                  ${isGilgitiCap ? `<span>${capPhotoLabels[img.role] || 'Photo'}</span>` : ''}
                </button>
              `).join('')}
              ${videoSpec ? `
                <button type="button" class="woocommerce-product-gallery__thumb rg-thumb--video detail-position-1" id="rg-video-thumb-btn" aria-current="false" data-rg-video-src="${escHtml(videoSpec.src)}" data-rg-video-poster="${escHtml(videoSpec.poster || (heroImg ? heroImg.src : ''))}" title="Watch Craft Demonstration Video">
                  <img src="${escHtml(videoSpec.poster || (heroImg ? heroImg.src : ''))}" alt="Watch craft video" width="120" height="120" class="detail-filter-1">
                  <span class="detail-position-2">
                    <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" class="detail-margin-block-end-3"><path d="M8 5v14l11-7z"/></svg>
                    ▶ Video
                  </span>
                </button>
              ` : ''}
            </div>
          `
        : '';

      const isMto = product.availability === 'made-to-order';
      const unitPrice = (Number(product.sale_price) > 0 ? Number(product.sale_price) : Number(product.price)) || 0;

      window.RG.render(container, `
        <div class="rg-single-product-grid">
          <header class="rg-product-heading">
            ${isConcept ? '<p class="rg-concept-label">Catalog concept</p>' : ''}
            ${isGilgitiCap ? '<p class="pdp-cap-origin">Hand-rolled in Gilgit</p>' : ''}
            <h1 class="product_title entry-title">${escHtml(product.name)}</h1>
            <p class="price detail-font-size-12">
              ${product.sale_price && product.sale_price < product.regular_price ? `<span class="detail-font-size-13">${fmt(product.sale_price)}</span> <del class="detail-font-size-14">${fmt(product.regular_price)}</del>` : `<span class="woocommerce-Price-amount amount detail-font-size-13">${fmt(unitPrice)}</span>`}
            </p>
          </header>
          <!-- Gallery Column (.woocommerce-product-gallery) -->
          <div class="woocommerce-product-gallery">
            ${mainGalleryHtml}
            ${thumbStripHtml}
            ${hasImages ? `<p class="gallery-caption" id="gallery-position"><span id="gallery-caption-text" aria-live="polite">${isGilgitiCap ? 'Full view · ' + escHtml(heroImg.colour) : 'Photo 1 of ' + images.length + '.'}</span> <button type="button" id="zoom-photo">Enlarge photo</button></p>` : ''}
            ${heroImg?.generated ? `<p class="rg-concept-note">${isGilgitiCap ? 'AI-generated product photos' : 'AI-generated product illustration'}</p>` : ''}
          </div>

          <!-- Summary Column (.summary.entry-summary) -->
          <div class="summary entry-summary">
            <!-- Crisp Short Description -->
            <div class="woocommerce-product-details__short-description detail-margin-block-end-6">
              <p class="detail-font-size-15">${escHtml(product.short_description)}</p>
              ${isConcept ? '<p class="rg-concept-note">The price and order flow are for demonstration.</p>' : ''}
            </div>

            <form class="cart" id="rg-single-product-form">
              <div class="variations">
                <!-- Size Selector -->
                <div class="rg-size-selector detail-margin-block-5">
                  <div class="rg-size-selector__header">
                    <span class="detail-font-weight-2">Size: <span id="rg-selected-size-label">${escHtml(sizes[0])}</span></span>
                    ${product.size_guide_type && product.size_guide_type !== 'none' ? `<button type="button" class="rg-btn rg-btn--outline rg-btn--sm detail-min-height-1" data-rg-open-size-guide="${escHtml(product.size_guide_type)}">
                      <svg width="14" height="14" aria-hidden="true"><use href="#icon-ruler"></use></svg>
                      Size Guide
                    </button>` : ''}
                  </div>
                  <div class="rg-size-buttons" role="group" aria-label="Select size">
                    ${sizes.map((s, idx) => `
                      <button type="button" class="rg-size-btn ${idx === 0 ? 'is-selected' : ''}" aria-pressed="${idx === 0}" data-rg-size-btn="${escHtml(s)}">${escHtml(s)}</button>
                    `).join('')}
                    ${unavail.map((u) => `
                      <button type="button" class="rg-size-btn is-disabled" disabled title="Currently out of stock in ${escHtml(u)}">${escHtml(u)}</button>
                    `).join('')}
                  </div>
                  ${isGilgitiCap ? '<p class="pdp-cap-fit">Measure around your head just above your eyebrows and ears.</p>' : ''}
                </div>

                <!-- Colour Swatches -->
                <div class="detail-margin-block-end-2">
                  <span class="detail-font-weight-3">
                    Colour: <span id="rg-selected-colour-label">${escHtml(colours[0])}</span>
                  </span>
                  <div class="detail-display-10" role="group" aria-label="Select colour">
                    ${colours.map((c, idx) => `
                      <button type="button" class="rg-btn rg-btn--sm ${idx === 0 ? 'rg-btn--secondary' : 'rg-btn--outline'}" aria-pressed="${idx === 0 ? 'true' : 'false'}" data-rg-colour-btn="${escHtml(c)}" data-rg-colour-idx="${idx}">
                        ${escHtml(c.replace(/\s*\(#[0-9A-Fa-f]{6}\)/, ''))}
                      </button>
                    `).join('')}
                  </div>
                </div>

                ${product.customisable ? `
                <!-- Optional Customisation -->
                <details class="detail-background-2">
                  <summary class="detail-font-weight-4">
                    + Optional Custom Tailoring Note
                  </summary>
                  <div class="detail-margin-block-start-2">
                    <label for="rg-custom-note-input">Tailoring instructions (optional)</label>
                    <input type="text" id="rg-custom-note-input" placeholder="E.g., Head 57.5cm, or preferred border thread colour" class="detail-padding-2">
                  </div>
                </details>
                ` : ''}
              </div>

              <!-- Add to bag Row -->
              <div class="rg-cart-actions-row">
                <div class="quantity">
                  <button type="button" id="rg-qty-dec" aria-label="Decrease quantity">−</button>
                  <input type="number" id="rg-qty-input" class="input-text qty text" value="1" min="1" max="20" aria-label="Product quantity">
                  <button type="button" id="rg-qty-inc" aria-label="Increase quantity">+</button>
                </div>
                <button type="button" class="single_add_to_cart_button button alt detail-flex-1" id="rg-main-add-to-cart">
                  Add to bag${isGilgitiCap ? '' : ' · ' + fmt(unitPrice)}
                </button>
                <button type="button" class="rg-btn rg-btn--outline ${window.RG.wishlist && window.RG.wishlist.has(product.id) ? 'is-active' : ''} detail-width-6" data-rg-wishlist-toggle="${Number(product.id)}" aria-label="Save ${escHtml(product.name)} to Wishlist" aria-pressed="${window.RG.wishlist && window.RG.wishlist.has(product.id) ? 'true' : 'false'}">
                  <svg width="20" height="20" aria-hidden="true"><use href="#icon-heart"></use></svg>
                </button>
              </div>

              ${isGilgitiCap ? `
              <nav class="pdp-cap-policies" aria-label="Delivery and exchanges">
                <a href="shipping-policy.html"><svg width="20" height="20" aria-hidden="true"><use href="#icon-truck"></use></svg><span><strong>Dispatches in ${minD}–${maxD} working days</strong><small>Cash on delivery available</small></span></a>
                <a href="returns-exchange.html"><svg width="20" height="20" aria-hidden="true"><use href="#icon-check"></use></svg><span><strong>7-day size exchanges</strong><small>See exchange conditions</small></span></a>
              </nav>` : !isConcept ? `<div class="pdp-purchase-note">
                <p>${isMto
          ? `Made to order · ${minD}–${maxD} working days · advance payment`
          : `Dispatches in ${minD}–${maxD} working days · Cash on Delivery available`}</p>
              </div>
              <nav class="product-policy-links" aria-label="Purchase policies"><a href="shipping-policy.html">Delivery details</a><a href="returns-exchange.html">Exchange policy</a></nav>` : ''}
              <!-- Gift wrap & WhatsApp -->
              ${isGilgitiCap ? '<details class="pdp-cap-extras"><summary>Gift wrap and sizing help</summary>' : ''}
              <div class="detail-display-12">
                <label class="detail-font-size-16">
                  <input type="checkbox" id="rg-product-giftwrap"> Add heritage gift wrap (+PKR 300)
                </label>
                <a href="https://wa.me/${cfg.whatsappNumber}?text=${waText}" target="_blank" rel="noopener noreferrer" class="detail-font-size-17">
                  <svg width="15" height="15" aria-hidden="true"><use href="#icon-whatsapp"></use></svg> Need size help? WhatsApp Us
                </a>
              </div>
              ${isGilgitiCap ? '</details>' : ''}
            </form>
          </div>
        </div>

        <!-- The Origin Card (.rg-origin-card) -->
        ${!isConcept ? `<details class="pdp-disclosure pdp-origin"><summary>Origin & provenance</summary>
        <aside class="rg-origin-card" aria-label="Product Origin & Provenance Card">
          <div class="rg-origin-card__header">
            <div class="rg-origin-card__title">
              <svg width="20" height="20" aria-hidden="true" class="detail-color-6"><use href="#icon-sparkles"></use></svg>
              <span>The Origin Card — ${escHtml(product.region)}</span>
              ${isGilgitiCap ? '' : product.verified ? '<span class="rg-badge rg-badge--verified">✓ Verified Provenance</span>' : '<span class="rg-badge rg-badge--hand-finished">Regional Review in Progress</span>'}
            </div>
            <button type="button" class="rg-btn rg-btn--outline rg-btn--sm" id="rg-origin-flip-btn" aria-expanded="false">Flip to Valley Map ↻</button>
          </div>

          <div id="rg-origin-front">
            <div class="rg-origin-card__grid">
              <div class="rg-origin-card__item">
                <span class="rg-origin-card__label">01 · Who Made It</span>
                <span class="rg-origin-card__value">${artisan ? escHtml(artisan.name) : `${escHtml(product.region)} Partner Guild`}</span>
              </div>
              <div class="rg-origin-card__item">
                <span class="rg-origin-card__label">02 · Where It's From</span>
                <span class="rg-origin-card__value">${escHtml(product.district || product.region)}, Gilgit-Baltistan</span>
              </div>
              <div class="rg-origin-card__item">
                <span class="rg-origin-card__label">03 · What It's Made Of</span>
                <span class="rg-origin-card__value">${escHtml(materialText)}</span>
              </div>
              <div class="rg-origin-card__item">
                <span class="rg-origin-card__label">04 · Estimated Dispatch</span>
                <span class="rg-origin-card__value rg-tabular">${escHtml(estRange)}</span>
              </div>
            </div>
            ${artisan ? `
              <div class="rg-origin-card__artisan">
                <img src="${artisan.avatar}" alt="${escHtml(artisan.name)}" width="56" height="56">
                <div class="detail-flex-2">
                  <strong class="detail-display-13">${escHtml(artisan.name)}</strong>
                  <span class="detail-font-size-18">${escHtml(artisan.craft)} · ${escHtml(artisan.valley || product.region)}</span>
                </div>
                <a href="artisan.html?id=${encodeURIComponent(artisan.id)}" class="rg-btn rg-btn--outline rg-btn--sm">Meet Maker →</a>
              </div>
            ` : ''}
          </div>

          <div id="rg-origin-back" hidden>
            <div class="rg-origin-card__item detail-margin-block-end-7">
              <span class="rg-origin-card__label">04 · What It Means (Cultural Context)</span>
              <p class="detail-margin-3">${escHtml(product.cultural_story)}</p>
            </div>
            <div class="detail-display-14">
              <span class="detail-font-size-10">Craft Classification: <strong class="detail-color-7">${escHtml(product.craft_type)}</strong> · SKU <span class="rg-tabular">${escHtml(product.sku)}</span></span>
              <a href="region.html?region=${encodeURIComponent(product.region.toLowerCase())}" class="rg-btn rg-btn--secondary rg-btn--sm">Explore ${escHtml(product.region)} Valley →</a>
            </div>
          </div>
        </aside>

        </details>` : ''}

        <!-- Clean 3-Tab Section (.woocommerce-tabs.wc-tabs-wrapper) -->
        <div class="woocommerce-tabs wc-tabs-wrapper">
          

          <!-- Tab 1: Specs -->
          <details class="pdp-disclosure"><summary><h2>Materials and care</h2></summary>
          <div class="rg-product-section" id="rg-tab-panel-specs">
            <div class="detail-display-15">
              <div>
                <h3 class="detail-font-size-19">About This Piece</h3>
                <p class="detail-font-size-20">
                  ${cleanCraftSummary}
                </p>
            <!-- Top 3 Key Highlights -->
            ${(product.highlights && product.highlights.length) ? `
              <ul class="detail-list-style-1">
                ${product.highlights.slice(0, 3).map((h) => `
                  <li class="detail-display-9">
                    <svg width="14" height="14" viewBox="0 0 20 20" fill="#2E7D32" class="detail-flex-shrink-1"><path fill-rule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clip-rule="evenodd"/></svg>
                    <span>${escHtml(h)}</span>
                  </li>
                `).join('')}
              </ul>
            ` : ''}

                <h4 class="detail-font-size-21">Care Instructions</h4>
                <ul class="detail-list-style-2">
                  ${(product.care || ['Air outdoors in shade to refresh the natural fibers', 'Spot-clean marks with mild wool shampoo or dry clean']).map((c) => `<li>${escHtml(c)}</li>`).join('')}
                </ul>
              </div>

              <div>
                <h3 class="detail-font-size-19">Technical Specifications</h3>
                <table class="shop_table cart">
                  <tbody>
                    <tr><th>Product code</th><td>${escHtml(product.sku)}</td></tr>
                    <tr><th>${isConcept ? 'Proposed material' : 'Material'}</th><td>${escHtml(materialText)}</td></tr>
                    ${!isConcept ? `<tr><th>Technique</th><td>${escHtml((product.specs && product.specs.technique) || product.craft_type)}</td></tr>
                    <tr><th>Dimensions</th><td>${escHtml((product.specs && product.specs.dimensions) || sizes.join(' · '))}</td></tr>` : ''}
                    ${product.specs && product.specs.weight ? `<tr><th>Weight</th><td>${escHtml(product.specs.weight)}</td></tr>` : ''}
                    <tr><th>${isConcept ? 'Design inspiration' : 'Origin'}</th><td>${escHtml(isConcept && product.region === 'Mixed' ? 'Multiple valleys' : (product.district || product.region))}, Gilgit-Baltistan</td></tr>
                    ${product.specs && product.specs.lining ? `<tr><th>Lining</th><td>${escHtml(product.specs.lining)}</td></tr>` : ''}
                    ${product.specs && product.specs.closure ? `<tr><th>Closure</th><td>${escHtml(product.specs.closure)}</td></tr>` : ''}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
          </details>

          <!-- Tab 2: Shipping & Returns -->
          ${!isConcept ? `<details class="pdp-disclosure"><summary><h2>Delivery and returns</h2></summary>
          <div class="rg-product-section" id="rg-tab-panel-shipping">
            <div class="detail-display-16">
              <div class="detail-background-4">
                <div class="detail-display-17">
                  <svg width="20" height="20" aria-hidden="true" class="detail-color-6"><use href="#icon-truck"></use></svg>
                  <span>${isMto ? 'Workshop Loom Timeline' : 'Tracked Nationwide Delivery'}</span>
                </div>
                <p class="detail-font-size-22">
                  ${isMto
          ? `Crafted to order in ${minD}–${maxD} working days before dispatch. Major cities arrive 2–4 days after dispatch via Leopards / TCS Tracked Courier.`
          : `Dispatched within ${minD}–${maxD} working days. Major cities (Karachi, Lahore, Islamabad, Rawalpindi) arrive in 2–3 days via Leopards / TCS Tracked Courier.`}
                </p>
              </div>

              <div class="detail-background-4">
                <div class="detail-display-17">
                  <svg width="20" height="20" aria-hidden="true" class="detail-color-6"><use href="#icon-shield"></use></svg>
                  <span>Free Delivery Over PKR 5,000</span>
                </div>
                <p class="detail-font-size-22">
                  All domestic orders with a bag value of PKR 5,000 or above automatically qualify for free standard shipping.
                </p>
              </div>

              <div class="detail-background-4">
                <div class="detail-display-17">
                  <svg width="20" height="20" aria-hidden="true" class="detail-color-6"><use href="#icon-check"></use></svg>
                  <span>${isMto ? 'Custom Tailoring Policy' : '7-Day Easy Exchange Policy'}</span>
                </div>
                <p class="detail-font-size-22">
                  ${isMto
          ? 'Made-to-order pieces are tailored individually and cannot be refunded once weaving starts unless damaged or inaccurate in measurements.'
          : 'If the size does not feel right, contact our team within 7 days of delivery for a size exchange.'}
                </p>
              </div>
            </div>

            <!-- City Delivery Estimator -->
            <div class="detail-background-5">
              <label for="rg-city-estimator" class="detail-font-weight-5">Calculate Delivery Estimate:</label>
              <select id="rg-city-estimator" class="detail-padding-3">
                ${Object.keys(cfg.deliveryEstimates || {}).map((city) => `<option value="${escHtml(city)}">${escHtml(city)}</option>`).join('')}
              </select>
              <span id="rg-city-estimate-output" class="detail-color-8">
                ${escHtml(estRange)} (${isMto ? 'craft + transit' : 'ready dispatch'})
              </span>
            </div>
          </div>
          </details>

          <!-- Tab 3: Artisan & Heritage -->
          <details class="pdp-disclosure"><summary><h2>Meet the maker</h2></summary>
          <div class="rg-product-section" id="rg-tab-panel-maker">
            <div class="detail-display-18">
              ${artisan ? `
                <div class="detail-background-6">
                  <img src="${escHtml(artisan.avatar)}" alt="${escHtml(artisan.name)}" width="64" height="64" class="detail-border-radius-1">
                  <div>
                    <span class="detail-font-size-23">Crafted By</span>
                    <h3 class="detail-margin-4"><a href="artisan.html?id=${encodeURIComponent(artisan.id)}">${escHtml(artisan.name)}</a></h3>
                    <p class="detail-font-size-24">${escHtml(artisan.craft)} · ${escHtml(artisan.experienceYears || '15+')} Years Experience</p>
                  </div>
                </div>
              ` : ''}

              <div>
                <h3 class="detail-font-size-26">Cultural Heritage · ${escHtml(product.region)}</h3>
                <p class="detail-font-size-27">
                  ${escHtml(product.cultural_story)}
                </p>
                <div class="detail-margin-block-start-3">
                  <a href="region.html?region=${encodeURIComponent(product.region.toLowerCase())}" class="rg-btn rg-btn--outline rg-btn--sm detail-font-size-28">
                    Explore All ${escHtml(product.region)} Heritage Pieces →
                  </a>
                </div>
              </div>
            </div>

            ${product.faqs ? `
              <div class="detail-margin-block-start-4">
                <h3 class="detail-font-size-29">Frequently Asked Questions</h3>
                <div class="detail-display-3">
                  ${product.faqs.map((fq) => `
                    <details class="detail-background-7">
                      <summary class="detail-font-weight-4">${escHtml(fq.q)}</summary>
                      <p class="detail-margin-5">${escHtml(fq.a)}</p>
                    </details>
                  `).join('')}
                </div>
              </div>
            ` : ''}
          </div>
          </details>` : ''}
        </div>

        ${!isGilgitiCap && pairProducts.length ? `
        <!-- Frequently Bought Together Ensemble -->
        <section aria-label="Frequently Bought Together" class="detail-background-8">
          <div class="detail-display-19">
            <div>
              <span class="rg-section__eyebrow detail-margin-6">Curated Pairing</span>
              <h2 class="detail-font-size-30">Frequently Bought Together</h2>
              <p class="pdp-bundle-note">Optional extras — ${escHtml(product.name)} is included.</p>
            </div>
            <div class="detail-display-20">
              <span class="detail-font-size-31">Total with selected pieces:</span>
              <strong id="rg-bundle-total-price" class="detail-font-size-32">${fmt(unitPrice)}</strong>
            </div>
          </div>

          <div class="detail-display-21">
            <div class="detail-display-22">
              ${heroImg
            ? `<img src="${escHtml(heroImg.src)}" alt="${escHtml(product.name)}" width="54" height="66" class="detail-width-7">`
            : `<span class="detail-width-8">${window.RG.ui.renderMediaPlaceholder(product, 'thumb')}</span>`}
              <div>
                <strong class="detail-font-size-33">${escHtml(product.name)}</strong>
                <span class="detail-font-size-34">${fmt(unitPrice)}</span>
                <span class="rg-badge rg-badge--verified detail-font-size-35">This Item</span>
              </div>
            </div>

            ${pairProducts.map((pp) => {
              const ppImg = pp.images && pp.images[0] && pp.images[0].src;
              const ppPrice = (Number(pp.sale_price) > 0 ? Number(pp.sale_price) : Number(pp.price)) || 0;
              return `
              <label class="detail-display-23">
                <input type="checkbox" data-rg-bundle-check="${Number(pp.id)}" data-rg-bundle-price="${ppPrice}" class="detail-width-9">
                ${ppImg
                  ? `<img src="${escHtml(ppImg)}" alt="${escHtml(pp.name)}" width="54" height="66" class="detail-width-7">`
                  : `<span class="detail-width-8">${window.RG.ui.renderMediaPlaceholder(pp, 'thumb')}</span>`}
                <div class="detail-flex-3">
                  <strong class="detail-font-size-33">${escHtml(pp.name)}</strong>
                  <span class="detail-font-size-34">${fmt(ppPrice)}</span>
                  <span class="detail-font-size-36">${escHtml(pp.region)}</span>
                </div>
              </label>
            `;
            }).join('')}
          </div>

          <button type="button" class="rg-btn rg-btn--secondary detail-width-10" id="rg-add-bundle-btn">
            Add selection to bag
          </button>
        </section>
        ` : ''}

        <!-- Sticky Add-to-Cart Bar on Scroll -->
        <div class="rg-sticky-pdp-bar" id="rg-sticky-pdp-bar">
          <div class="rg-container detail-display-26">
            <div class="detail-display-20">
              ${heroImg
          ? `<img src="${escHtml(heroImg.src)}" alt="" width="40" height="48" class="detail-width-11">`
          : `<span class="detail-width-12">${window.RG.ui.renderMediaPlaceholder(product, 'thumb')}</span>`}
              <div>
                <strong class="detail-font-size-38">${escHtml(product.name)}</strong>
                <span class="detail-font-size-39">${escHtml(product.region)} · ${fmt(product.sale_price || product.price)}</span>
              </div>
            </div>
            <button type="button" class="rg-btn rg-btn--primary rg-btn--sm" id="rg-sticky-add-btn">Add to bag · ${fmt(product.sale_price || product.price)}</button>
          </div>
        </div>
      `);

      this.bindProductInteractions(container, product, pairProducts);
      this.renderRelatedAndRecent(product);
    },

    bindProductInteractions(container, product, pairProducts) {
      const mainImg = document.getElementById('rg-gallery-main-img');
      const mainBox = document.getElementById('rg-gallery-main');
      const lens = document.getElementById('rg-magnifier-lens');

      // Hover Magnifier Lens (desktop fine-pointer devices only)
      const supportsHoverZoom = !window.matchMedia || window.matchMedia('(hover: hover) and (pointer: fine)').matches;
      if (mainBox && mainImg && lens && supportsHoverZoom) {
        mainBox.addEventListener('mousemove', (e) => {
          const rect = mainBox.getBoundingClientRect();
          const x = e.clientX - rect.left;
          const y = e.clientY - rect.top;
          lens.style.display = 'block';
          lens.style.left = `${Math.max(0, Math.min(rect.width - 150, x - 75))}px`;
          lens.style.top = `${Math.max(0, Math.min(rect.height - 150, y - 75))}px`;
          lens.style.backgroundImage = `url('${mainImg.src}')`;
          lens.style.backgroundSize = `${rect.width * 2}px ${rect.height * 2}px`;
          lens.style.backgroundPosition = `-${x * 2 - 75}px -${y * 2 - 75}px`;
        });
        mainBox.addEventListener('mouseleave', () => {
          lens.style.display = 'none';
        });
      }

      const images = Array.isArray(product.images) ? product.images.filter((im) => im && im.src) : [];
      const captionTextEl = document.getElementById('gallery-caption-text');
      const zoomBtn = document.getElementById('zoom-photo');
      const videoThumbBtn = document.getElementById('rg-video-thumb-btn');
      const photoThumbs = Array.from(container.querySelectorAll('.woocommerce-product-gallery__thumb[data-rg-thumb]'));
      const wornImg = mainBox?.querySelector('.pdp-worn-photo');
      let wornPhoto = null;
      const updateWornVisibility = () => {
        wornImg.hidden = !wornPhoto || wornImg.getAttribute('src') !== wornPhoto.src || !wornImg.complete || !wornImg.naturalWidth;
      };
      if (wornImg) {
        wornImg.addEventListener('load', updateWornVisibility);
        wornImg.addEventListener('error', updateWornVisibility);
      }
      const syncGalleryState = (mode, photoIdx = 0) => {
        const photo = mode === 'photo' ? images[photoIdx] : null;
        if (wornImg) {
          wornPhoto = photo?.role === 'front' ? window.RG.ui.getCardLifestyleImage(product, photo) : null;
          if (wornPhoto && wornImg.getAttribute('src') !== wornPhoto.src) {
            wornImg.src = wornPhoto.src;
          }
          updateWornVisibility();
        }
        if (mode === 'video') {
          photoThumbs.forEach((b) => { b.classList.remove('is-active'); b.setAttribute('aria-current', 'false'); });
          if (videoThumbBtn) {
            videoThumbBtn.classList.add('is-active');
            videoThumbBtn.setAttribute('aria-current', 'true');
          }
          if (captionTextEl) captionTextEl.textContent = `Craft video · ${images.length} photo${images.length === 1 ? '' : 's'} available.`;
          if (zoomBtn) zoomBtn.hidden = true;
        } else {
          const safeIdx = Math.max(0, Math.min(images.length - 1, photoIdx));
          photoThumbs.forEach((b, idx) => {
            const active = idx === safeIdx;
            if (wornImg) b.hidden = colourKey(images[idx].colour) !== colourKey(photo?.colour);
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-current', active ? 'true' : 'false');
          });
          if (videoThumbBtn) {
            videoThumbBtn.classList.remove('is-active');
            videoThumbBtn.setAttribute('aria-current', 'false');
          }
          if (captionTextEl) captionTextEl.textContent = wornImg && photo
            ? `${capPhotoLabels[photo.role] || 'Photo'} · ${photo.colour}`
            : `Photo ${safeIdx + 1} of ${Math.max(1, images.length)}.`;
          if (zoomBtn) zoomBtn.hidden = false;
        }
      };
      if (wornImg) syncGalleryState('photo');

      const openZoomModal = (showWorn = false) => {
        if (!mainImg || mainImg.hidden) return;
        const modal = document.getElementById('rg-quickview-modal');
        const body = document.getElementById('rg-quickview-body');
        if (!modal || !body) return;
        const photo = showWorn ? wornPhoto : mainImg;
        const capTxt = showWorn ? `On model · ${photo.colour}` : captionTextEl?.textContent || '';
        modal.setAttribute('aria-label', `Enlarged photograph of ${product.name}`);
        window.RG.render(body, `
          <figure>
            <img src="${escHtml(photo.src)}" alt="${escHtml(photo.alt || product.name)}" class="detail-width-13">
            <figcaption class="detail-text-align-2">${escHtml(capTxt)} Illustrative photograph — ${escHtml(product.name)}</figcaption>
          </figure>
        `);
        window.RG.ui.openModal('rg-quickview-modal');
      };

      if (zoomBtn) {
        zoomBtn.addEventListener('click', () => openZoomModal());
      }

      const restoreImageGallery = () => {
        if (!mainBox) return;
        const overlayVideo = mainBox.querySelector('[data-rg-video-el="pdp"]');
        if (overlayVideo) {
          if (!overlayVideo.paused) overlayVideo.pause();
          overlayVideo.classList.remove('is-playing');
          mainBox.classList.remove('is-video-playing');
        }
        const currentVideo = mainBox.querySelector('video:not([data-rg-video-el])');
        if (currentVideo) currentVideo.remove();
        if (mainImg) mainImg.hidden = false;
        if (lens) lens.style.display = 'none';
        const illBadge = document.getElementById('rg-gallery-badge-illustrative');
        const zoomBadge = document.getElementById('rg-gallery-badge-zoom');
        if (illBadge) illBadge.hidden = false;
        if (zoomBadge) zoomBadge.hidden = false;
      };

        container.querySelectorAll('[data-rg-thumb]').forEach((btn, thumbIdx) => {
          btn.addEventListener('click', () => {
            restoreImageGallery();
            if (mainImg) {
              mainImg.src = btn.getAttribute('data-rg-thumb');
              mainImg.alt = btn.getAttribute('data-rg-thumb-alt') || product.name;
            }
            syncGalleryState('photo', thumbIdx);
          });
        });

        // Mobile swipe gesture for main gallery
        if (mainBox) {
          let touchStartX = 0;
          let touchStartY = 0;
          mainBox.addEventListener('touchstart', (e) => {
            if (e.touches && e.touches.length === 1) {
              touchStartX = e.touches[0].clientX;
              touchStartY = e.touches[0].clientY;
            }
          }, { passive: true });

          mainBox.addEventListener('touchend', (e) => {
            if (!e.changedTouches || e.changedTouches.length === 0) return;
            const diffX = e.changedTouches[0].clientX - touchStartX;
            const diffY = e.changedTouches[0].clientY - touchStartY;
            // Trigger when horizontal swipe is dominant and exceeds 35px threshold
            if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 35) {
              const thumbs = Array.from(container.querySelectorAll('.woocommerce-product-gallery__thumb:not([hidden])'));
              if (thumbs.length > 1) {
                const activeIndex = thumbs.findIndex((t) => t.classList.contains('is-active'));
                let targetIndex = activeIndex;
                if (diffX < 0) {
                  // Swipe left -> Next image
                  targetIndex = (activeIndex + 1) % thumbs.length;
                } else {
                  // Swipe right -> Previous image
                  targetIndex = (activeIndex - 1 + thumbs.length) % thumbs.length;
                }
                thumbs[targetIndex].click();
              }
            }
          }, { passive: true });
        }

        if (videoThumbBtn) {
          videoThumbBtn.addEventListener('click', () => {
            syncGalleryState('video');
            const overlayToggle = mainBox && mainBox.querySelector('[data-rg-pdp-video-toggle]');
            if (overlayToggle) {
              overlayToggle.click();
              return;
            }
            const vSrc = videoThumbBtn.getAttribute('data-rg-video-src');
            const vPoster = videoThumbBtn.getAttribute('data-rg-video-poster');
            if (!vSrc || !mainBox) return;

            if (mainImg) mainImg.hidden = true;
            if (lens) lens.style.display = 'none';

            const illBadge = document.getElementById('rg-gallery-badge-illustrative');
            const zoomBadge = document.getElementById('rg-gallery-badge-zoom');
            if (illBadge) illBadge.hidden = true;
            if (zoomBadge) zoomBadge.hidden = true;

            let vidEl = mainBox.querySelector('video');
            if (!vidEl) {
              vidEl = document.createElement('video');
              vidEl.src = vSrc;
              vidEl.poster = vPoster || '';
              vidEl.controls = true;
              vidEl.muted = true;
              vidEl.autoplay = true;
              vidEl.loop = true;
              vidEl.playsInline = true;
              vidEl.className = 'rg-pdp-video-el';
              mainBox.appendChild(vidEl);
            } else {
              vidEl.play().catch(() => { });
            }
          });
        }

        // Lightbox zoom (only on still image, ignoring video overlay/controls)
        if (mainBox && mainImg) {
            mainBox.addEventListener('click', (e) => {
              if (e.target.closest('video, [data-rg-pdp-video-toggle], .rg-product-video-overlay, .rg-video-toggle-pill') || mainBox.classList.contains('is-video-playing')) return;
              openZoomModal(Boolean(wornPhoto && !wornImg.hidden && supportsHoverZoom && mainBox.matches(':hover')));
            });
          }

      // Size buttons
      container.querySelectorAll('[data-rg-size-btn]').forEach((btn) => {
            btn.addEventListener('click', () => {
              container.querySelectorAll('[data-rg-size-btn]').forEach((b) => { b.classList.remove('is-selected'); b.setAttribute('aria-pressed', String(b === btn)); });
              btn.classList.add('is-selected');
              const lbl = document.getElementById('rg-selected-size-label');
              if (lbl) lbl.textContent = btn.getAttribute('data-rg-size-btn');
            });
          });

          // Colour buttons (Colour-linked gallery swap)
          container.querySelectorAll('[data-rg-colour-btn]').forEach((btn) => {
            btn.addEventListener('click', () => {
              container.querySelectorAll('[data-rg-colour-btn]').forEach((b) => {
                const active = b === btn;
                b.classList.toggle('rg-btn--secondary', active);
                b.classList.toggle('rg-btn--outline', !active);
                b.setAttribute('aria-pressed', String(active));
              });
              const lbl = document.getElementById('rg-selected-colour-label');
              if (lbl) lbl.textContent = btn.getAttribute('data-rg-colour-btn');
              const colLabel = colourKey(btn.getAttribute('data-rg-colour-btn'));
              const matchedIdx = images.findIndex((im) => im.colour && colourKey(im.colour) === colLabel);
              if (matchedIdx >= 0 && images[matchedIdx] && mainImg) {
                restoreImageGallery();
                mainImg.src = images[matchedIdx].src;
                mainImg.alt = images[matchedIdx].alt || product.name;
                syncGalleryState('photo', matchedIdx);
              }
            });
          });

          // Origin Card Flip
          const flipBtn = document.getElementById('rg-origin-flip-btn');
          const front = document.getElementById('rg-origin-front');
          const back = document.getElementById('rg-origin-back');
          if (flipBtn && front && back) {
            flipBtn.addEventListener('click', () => {
              const showingFront = !front.hidden;
              front.hidden = showingFront;
              back.hidden = !showingFront;
              flipBtn.setAttribute('aria-expanded', String(showingFront));
              flipBtn.textContent = showingFront ? 'Back to Origin Details ↺' : 'Flip to Valley Map ↻';
            });
          }

          // Bundle Builder
          const bundleChecks = container.querySelectorAll('[data-rg-bundle-check]');
          const bundleTotalEl = document.getElementById('rg-bundle-total-price');
          const addBundleBtn = document.getElementById('rg-add-bundle-btn');
          if (bundleChecks.length && bundleTotalEl) {
            const recalc = () => {
              let sum = product.sale_price || product.price;
              bundleChecks.forEach((chk) => {
                if (chk.checked) sum += Number(chk.getAttribute('data-rg-bundle-price')) || 0;
              });
              bundleTotalEl.textContent = window.RG.data.formatPKR(sum);
            };
            bundleChecks.forEach((c) => c.addEventListener('change', recalc));
            recalc();
          }
          if (addBundleBtn) {
            addBundleBtn.addEventListener('click', () => {
              const sizeEl = container.querySelector('[data-rg-size-btn].is-selected');
              const colEl = container.querySelector('[data-rg-colour-btn].rg-btn--secondary');
              const customEl = document.getElementById('rg-custom-note-input');
              window.RG.cart.addItem(product.id, 1, {
                size: sizeEl ? sizeEl.getAttribute('data-rg-size-btn') : 'Standard',
                colour: colEl ? colEl.getAttribute('data-rg-colour-btn') : 'Default',
                customNote: customEl ? customEl.value.trim() : '',
              });
              bundleChecks.forEach((chk) => {
                if (chk.checked) window.RG.cart.addItem(Number(chk.getAttribute('data-rg-bundle-check')), 1);
              });
              window.RG.ui.openDrawer('rg-minicart-drawer');
              window.RG.ui.toast(`Added to your cart: ${product.name} ensemble.`, { viewCart: true });
            });
          }

          // City estimator
          const citySel = document.getElementById('rg-city-estimator');
          const cityOut = document.getElementById('rg-city-estimate-output');
          const updateCityEst = () => {
            if (!citySel || !cityOut) return;
            const est = (window.RG.data.getConfig().deliveryEstimates || {})[citySel.value];
            if (!est) return;
            const minD = product.dispatch_days ? product.dispatch_days[0] : 1;
            const maxD = product.dispatch_days ? product.dispatch_days[1] : 2;
            cityOut.textContent = product.availability === 'made-to-order'
              ? `Made to order (${minD}–${maxD} working days craft) + ${est.ready} transit via ${est.courier}`
              : `${est.ready} via ${est.courier} (dispatches in ${minD}–${maxD} working days)`;
          };
          if (citySel && cityOut) {
            citySel.addEventListener('change', updateCityEst);
            updateCityEst();
          }

          // Quantity stepper
          const qtyInput = document.getElementById('rg-qty-input');
          const decBtn = document.getElementById('rg-qty-dec');
          const incBtn = document.getElementById('rg-qty-inc');
          if (qtyInput && decBtn && incBtn) {
            const clampQty = () => {
              const parsed = Math.trunc(Number(qtyInput.value));
              qtyInput.value = String(Number.isFinite(parsed) ? Math.max(1, Math.min(20, parsed)) : 1);
            };
            decBtn.addEventListener('click', () => {
              qtyInput.value = String(Math.max(1, (Math.trunc(Number(qtyInput.value)) || 1) - 1));
            });
            incBtn.addEventListener('click', () => {
              qtyInput.value = String(Math.min(20, (Math.trunc(Number(qtyInput.value)) || 1) + 1));
            });
            qtyInput.addEventListener('change', clampQty);
          }

          // Main Add to bag
          const triggerMainAdd = () => {
            const sizeEl = container.querySelector('[data-rg-size-btn].is-selected');
            const colEl = container.querySelector('[data-rg-colour-btn].rg-btn--secondary');
            const customEl = document.getElementById('rg-custom-note-input');
            const wrapEl = document.getElementById('rg-product-giftwrap');
            const rawQty = qtyInput ? Math.trunc(Number(qtyInput.value)) : 1;
            const qty = Number.isFinite(rawQty) ? Math.max(1, Math.min(20, rawQty)) : 1;
            if (qtyInput && Number(qtyInput.value) !== qty) qtyInput.value = String(qty);

            const availableSizes = (product.attributes && product.attributes.size) || ['Standard'];
            if (availableSizes.length > 1 && !sizeEl) {
              window.RG.ui.toast('Please choose a size. Not sure? Open the size guide.');
              return;
            }
            const size = sizeEl ? sizeEl.getAttribute('data-rg-size-btn') : 'Standard';
            const colour = colEl ? colEl.getAttribute('data-rg-colour-btn') : 'Default';
            const customNote = customEl ? customEl.value.trim() : '';

            const colourPhoto = wornImg && images.find(photo => photo.role === 'front' && colourKey(photo.colour) === colourKey(colour));
            window.RG.cart.addItem(product.id, qty, { size, colour, customNote, image: colourPhoto?.src });
            if (wrapEl && wrapEl.checked) {
              window.RG.cart.setGiftWrap(true);
            }
            window.RG.ui.openDrawer('rg-minicart-drawer');
            window.RG.ui.toast(`Added to your bag: ${product.name} (${size}).`, { viewCart: true });
          };

          const addBtn = document.getElementById('rg-main-add-to-cart');
          if (addBtn) {
            addBtn.addEventListener('click', triggerMainAdd);
          }

          const stickyAddBtn = document.getElementById('rg-sticky-add-btn');
          const stickyBar = document.getElementById('rg-sticky-pdp-bar');
          if (stickyBar && stickyAddBtn && addBtn) {
            const originalLabel = stickyAddBtn.textContent;
            const mobile = window.matchMedia('(max-width: 959px)');
            let selecting = false;
            const updateStickyAction = () => {
              const rect = addBtn.getBoundingClientRect();
              selecting = mobile.matches && rect.top > window.innerHeight && window.scrollY > 100;
              const label = selecting ? 'Choose options' : originalLabel;
              if (stickyAddBtn.textContent !== label) stickyAddBtn.textContent = label;
              const visible = selecting || rect.bottom < 0;
              stickyBar.classList.toggle('is-visible', visible);
              stickyBar.inert = !visible;
            };
            stickyAddBtn.addEventListener('click', () => {
              if (!selecting) {
                triggerMainAdd();
                return;
              }
              const firstOption = container.querySelector('[data-rg-size-btn]:not(:disabled), [data-rg-colour-btn]:not(:disabled)') || addBtn;
              firstOption.focus();
              firstOption.scrollIntoView({ block: 'center' });
            });
            window.addEventListener('scroll', updateStickyAction, { passive: true });
            window.addEventListener('resize', updateStickyAction);
            updateStickyAction();
          }
        },

        renderRelatedAndRecent(product) {
          const relatedGrid = document.getElementById('rg-related-products-grid');
          if (relatedGrid) {
            const recommendations = window.RG.data.getProducts()
              .filter((p) => p.id !== product.id)
              .map((p) => ({
                product: p,
                score: Number(p.region === product.region) + Number(p.craft_type === product.craft_type) +
                  2 * Number(p.categories.some((category) => product.categories.includes(category)))
              }))
              .filter(({ score }) => score > 0)
              .sort((a, b) => b.score - a.score)
              .slice(0, 4);
            relatedGrid.closest('section').hidden = recommendations.length === 0;
            window.RG.render(relatedGrid, recommendations.map(({ product: piece }) => window.RG.ui.renderProductCard(piece, { headingTag: 'h3', lowPriority: true })).join(''));
          }

          const recentGrid = document.getElementById('rg-recently-viewed-grid');
          if (recentGrid) {
            const recents = window.RG.wishlist.getRecentlyViewed(product.id).slice(0, 4);
            recentGrid.closest('section').hidden = recents.length === 0;
            window.RG.render(recentGrid, recents.map((p) => window.RG.ui.renderProductCard(p, { headingTag: 'h3', lowPriority: true })).join(''));
          }
          if (window.RG.productVideo) {
            window.RG.productVideo.mount(document);
          }
        }
      };

      window.RG = window.RG || {};
      window.RG.productPage = RGProductPage;
    })(window, document);
