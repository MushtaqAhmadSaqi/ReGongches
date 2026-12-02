/* ==========================================================================
   ReGongches Single Product Page Controller (assets/js/product.js)
   Handles gallery + magnifier lens, colour-linked gallery, size buttons,
   live dispatch countdown timer, city delivery estimator, flippable ORIGIN CARD,
   "Complete the look" bundle builder, interactive review filter, and JSON-LD.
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

  function getDispatchCountdownText() {
    const cfg = window.RG.data.getConfig();
    const cutoff = cfg.dispatchCutoffHourPKT || 16;
    const now = new Date();
    const pktHour = (now.getUTCHours() + 5) % 24;
    const pktMin = now.getUTCMinutes();
    let hoursLeft = cutoff - pktHour - 1;
    let minsLeft = 60 - pktMin;
    if (hoursLeft < 0) {
      hoursLeft += 24;
    }
    return `Order within ${hoursLeft}h ${minsLeft}m for next-batch dispatch from our northern desk.`;
  }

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
        const breadcrumbEl = document.getElementById('rg-product-breadcrumb-current');
        if (breadcrumbEl) breadcrumbEl.textContent = 'Piece not found';
        document.title = 'Piece Not Found — ReGongches';
        const sticky = document.getElementById('rg-sticky-pdp-bar');
        if (sticky) sticky.hidden = true;
        window.RG.render(container, `
          <div class="rg-empty-box">
            <h1>Piece not found</h1>
            <p class="rg-empty-box__desc">No piece in our catalog matches "${escHtml(explicitId)}".</p>
            <div class="rg-flex-wrap">
              <a href="shop.html" class="rg-btn rg-btn--primary">Browse All Pieces</a>
              <a href="collections.html" class="rg-btn rg-btn--outline">Explore Collections</a>
            </div>
          </div>
        `);
        return;
      }

      window.RG.wishlist.addRecentlyViewed(product.id);
      this.renderProduct(container, product);
      container.setAttribute("itemscope", ""); container.setAttribute("itemtype", "https://schema.org/Product");
    },

    renderProduct(container, product) {
      const fmt = window.RG.data.formatPKR;
      const artisan = window.RG.data.getArtisanById(product.artisan_id);
      const reviews = window.RG.data.getReviews(product.id);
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
            <div class="woocommerce-product-gallery__main" id="rg-gallery-main" data-rg-video-host title="Hover to magnify · Click to open full lightbox">
              <img src="${escHtml(heroImg.src)}" alt="${escHtml(heroImg.alt || product.name)}" fetchpriority="high" id="rg-gallery-main-img" width="640" height="800">
              ${pdpVideoHtml}
              <div class="rg-magnifier-lens" id="rg-magnifier-lens"></div>
              
              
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
                <button type="button" class="woocommerce-product-gallery__thumb ${idx === 0 ? 'is-active' : ''}" aria-current="${idx === 0 ? 'true' : 'false'}" data-rg-thumb="${escHtml(img.src)}" data-rg-thumb-alt="${escHtml(img.alt || product.name)}" data-rg-thumb-colour="${escHtml(img.colour || '')}">
                  <img src="${escHtml(img.src)}" alt="${escHtml(img.alt || product.name)}" width="120" height="120">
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
          <!-- Gallery Column (.woocommerce-product-gallery) -->
          <div class="woocommerce-product-gallery">
            ${mainGalleryHtml}
            ${thumbStripHtml}
            ${hasImages ? `<p class="gallery-caption" aria-live="polite" id="gallery-position"><span id="gallery-caption-text">Photo 1 of ${images.length}.</span> <button type="button" id="zoom-photo">Enlarge photo</button></p>` : ''}
          </div>

          <!-- Summary Column (.summary.entry-summary) -->
          <div class="summary entry-summary">
            <h1 itemprop="name" class="product_title entry-title detail-margin-block-end-4">${escHtml(product.name)}</h1>

            <!-- Rating & SKU -->
            <div class="detail-display-8">
              <a href="#tab-reviews" class="star-rating">★ ${product.rating.toFixed(1)} (${Number(product.review_count) || 0} reviews)</a>
              <span class="detail-color-4">SKU: ${escHtml(product.sku)}</span>
            </div>

            <!-- Price Display -->
            <div class="detail-margin-block-end-5">
              <p class="price detail-font-size-12">
                ${product.sale_price && product.sale_price < product.regular_price ? `<span class="detail-font-size-13">${fmt(product.sale_price)}</span> <del class="detail-font-size-14">${fmt(product.regular_price)}</del>` : `<span class="woocommerce-Price-amount amount detail-font-size-13">${fmt(unitPrice)}</span>`}
              </p>
            </div>

            <!-- Crisp Short Description -->
            <div class="woocommerce-product-details__short-description detail-margin-block-end-6">
              <p class="detail-font-size-15">${escHtml(product.short_description)}</p>
            </div>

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

            <form class="cart" id="rg-single-product-form">
              <div class="variations">
                <!-- Size Selector -->
                <div class="rg-size-selector detail-margin-block-5">
                  <div class="rg-size-selector__header">
                    <label class="detail-font-weight-2">Size: <span id="rg-selected-size-label">${escHtml(sizes[0])}</span></label>
                    <button type="button" class="rg-btn rg-btn--outline rg-btn--sm detail-min-height-1" data-rg-open-size-guide="${escHtml(product.size_guide_type)}">
                      <svg width="14" height="14" aria-hidden="true"><use href="#icon-ruler"></use></svg>
                      Size Guide
                    </button>
                  </div>
                  <div class="rg-size-buttons" role="group" aria-label="Select size">
                    ${sizes.map((s, idx) => `
                      <button type="button" class="rg-size-btn ${idx === 0 ? 'is-selected' : ''}" aria-pressed="${idx === 0}" data-rg-size-btn="${escHtml(s)}">${escHtml(s)}</button>
                    `).join('')}
                    ${unavail.map((u) => `
                      <button type="button" class="rg-size-btn is-disabled" disabled title="Currently out of stock in ${escHtml(u)}">${escHtml(u)}</button>
                    `).join('')}
                  </div>
                </div>

                <!-- Colour Swatches -->
                <div class="detail-margin-block-end-2">
                  <label class="detail-font-weight-3">
                    Colour: <span id="rg-selected-colour-label">${escHtml(colours[0])}</span>
                  </label>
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
                  Add to bag · ${fmt(unitPrice)}
                </button>
                <button type="button" class="rg-btn rg-btn--outline ${window.RG.wishlist && window.RG.wishlist.has(product.id) ? 'is-active' : ''} detail-width-6" data-rg-wishlist-toggle="${Number(product.id)}" aria-label="Save ${escHtml(product.name)} to Wishlist" aria-pressed="${window.RG.wishlist && window.RG.wishlist.has(product.id) ? 'true' : 'false'}">
                  <svg width="20" height="20" aria-hidden="true"><use href="#icon-heart"></use></svg>
                </button>
              </div>

              <nav class="product-policy-links" aria-label="Purchase policies"><a href="shipping-policy.html">Delivery details</a><a href="returns-exchange.html">Exchange policy</a></nav>
              <!-- Trust & Value Assurance Strip -->
              <div class="detail-background-3">
                <div class="detail-display-11">
                  <svg width="18" height="18" aria-hidden="true" class="detail-color-5"><use href="#icon-truck"></use></svg>
                  <span><strong>${isMto ? 'Craft & Dispatch:' : 'Tracked Delivery:'}</strong> ${isMto ? `Made to order in ${minD}–${maxD} working days (${escHtml(estRange)})` : `Dispatches in ${minD}–${maxD} working days`} · Free over PKR 5,000</span>
                </div>
                <div class="detail-display-11">
                  <svg width="18" height="18" aria-hidden="true" class="detail-color-5"><use href="#icon-shield"></use></svg>
                  <span><strong>${isMto ? 'Bespoke Sizing Check:' : '7-Day Easy Exchange:'}</strong> ${isMto ? 'Tailored to your confirmed measurements before dispatch' : 'Hassle-free size & fit replacement guarantee'}</span>
                </div>
                <div class="detail-display-11">
                  <svg width="18" height="18" aria-hidden="true" class="detail-color-5"><use href="#icon-sparkles"></use></svg>
                  <span><strong>${isMto ? 'Payment Policy:' : 'Cash on Delivery (COD):'}</strong> ${isMto ? 'Advance Bank Transfer / Raast / Mobile Wallet required' : 'Available nationwide (or Bank Transfer / Raast)'}</span>
                </div>
              </div>

              <!-- Gift wrap & WhatsApp -->
              <div class="detail-display-12">
                <label class="detail-font-size-16">
                  <input type="checkbox" id="rg-product-giftwrap"> Add heritage gift wrap (+PKR 300)
                </label>
                <a href="https://wa.me/${cfg.whatsappNumber}?text=${waText}" target="_blank" rel="noopener noreferrer" class="detail-font-size-17">
                  <svg width="15" height="15" aria-hidden="true"><use href="#icon-whatsapp"></use></svg> Need size help? WhatsApp Us
                </a>
              </div>
            </form>
          </div>
        </div>

        <!-- The Origin Card (.rg-origin-card) -->
        <aside class="rg-origin-card" aria-label="Product Origin & Provenance Card">
          <div class="rg-origin-card__header">
            <div class="rg-origin-card__title">
              <svg width="20" height="20" aria-hidden="true" class="detail-color-6"><use href="#icon-sparkles"></use></svg>
              <span>The Origin Card — ${escHtml(product.region)}</span>
              ${product.verified ? '<span class="rg-badge rg-badge--verified">✓ Verified Provenance</span>' : '<span class="rg-badge rg-badge--hand-finished">Regional Review in Progress</span>'}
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

        <!-- Clean 3-Tab Section (.woocommerce-tabs.wc-tabs-wrapper) -->
        <div class="woocommerce-tabs wc-tabs-wrapper">
          

          <!-- Tab 1: Specs -->
          <div class="rg-product-section" id="rg-tab-panel-specs"><h2>Materials and care</h2>
            <div class="detail-display-15">
              <div>
                <h3 class="detail-font-size-19">About This Piece</h3>
                <p class="detail-font-size-20">
                  ${cleanCraftSummary}
                </p>
                <h4 class="detail-font-size-21">Care Instructions</h4>
                <ul class="detail-list-style-2">
                  ${(product.care || ['Air outdoors in shade to refresh the natural fibers', 'Spot-clean marks with mild wool shampoo or dry clean']).map((c) => `<li>${c}</li>`).join('')}
                </ul>
              </div>

              <div>
                <h3 class="detail-font-size-19">Technical Specifications</h3>
                <table class="shop_table cart">
                  <tbody>
                    <tr><th>Material</th><td>${materialText}</td></tr>
                    <tr><th>Technique</th><td>${(product.specs && product.specs.technique) || product.craft_type}</td></tr>
                    <tr><th>Dimensions</th><td>${(product.specs && product.specs.dimensions) || sizes.join(' · ')}</td></tr>
                    ${product.specs && product.specs.weight ? `<tr><th>Weight</th><td>${product.specs.weight}</td></tr>` : ''}
                    <tr><th>Origin</th><td>${product.district || product.region}, Gilgit-Baltistan</td></tr>
                    ${product.specs && product.specs.lining ? `<tr><th>Lining</th><td>${product.specs.lining}</td></tr>` : ''}
                    ${product.specs && product.specs.closure ? `<tr><th>Closure</th><td>${product.specs.closure}</td></tr>` : ''}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          <!-- Tab 2: Shipping & Returns -->
          <div class="rg-product-section" id="rg-tab-panel-shipping"><h2>Delivery and returns</h2>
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

          <!-- Tab 3: Artisan & Heritage -->
          <div class="rg-product-section" id="rg-tab-panel-maker"><h2>Meet the maker</h2>
            <div class="detail-display-18">
              ${artisan ? `
                <div class="detail-background-6">
                  <img src="${escHtml(artisan.avatar)}" alt="${escHtml(artisan.name)}" width="64" height="64" class="detail-border-radius-1">
                  <div>
                    <span class="detail-font-size-23">Crafted By</span>
                    <h3 class="detail-margin-4"><a href="artisan.html?id=${encodeURIComponent(artisan.id)}">${escHtml(artisan.name)}</a></h3>
                    <p class="detail-font-size-24">${escHtml(artisan.craft)} · ${escHtml(artisan.experienceYears || '15+')} Years Experience</p>
                    <span class="rg-badge rg-badge--verified detail-font-size-25">✓ Fair-Wage Verified Workshop</span>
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
        </div>

        ${pairProducts.length ? `
        <!-- Frequently Bought Together Ensemble -->
        <section aria-label="Frequently Bought Together" class="detail-background-8">
          <div class="detail-display-19">
            <div>
              <span class="rg-section__eyebrow detail-margin-6">Curated Pairing</span>
              <h2 class="detail-font-size-30">Frequently Bought Together</h2>
            </div>
            <div class="detail-display-20">
              <span class="detail-font-size-31">Total Price:</span>
              <strong id="rg-bundle-total-price" class="detail-font-size-32">${fmt(unitPrice + pairProducts.reduce((s, p) => s + ((Number(p.sale_price) > 0 ? Number(p.sale_price) : Number(p.price)) || 0), 0))}</strong>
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
                <input type="checkbox" checked data-rg-bundle-check="${Number(pp.id)}" data-rg-bundle-price="${ppPrice}" class="detail-width-9">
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
            Add Selected Ensemble to Cart
          </button>
        </section>
        ` : ''}

        <!-- Reviews Section with Interactive Star Filter -->
        <section id="tab-reviews" class="detail-padding-block-2">
          <div class="detail-display-24">
            <div>
              <span class="rg-section__eyebrow">Customer Ratings</span>
              <h2>Customer Reviews</h2>
              <p class="detail-font-size-37">Fit Meter Consensus: <strong>92% say True to Size</strong> (Runs small: 4% · Runs large: 4%)</p>
            </div>
            <div class="detail-display-25">
              <button type="button" class="rg-btn rg-btn--secondary rg-btn--sm" data-rg-rev-filter="all" aria-pressed="true">All Stars</button>
              <button type="button" class="rg-btn rg-btn--outline rg-btn--sm" data-rg-rev-filter="5" aria-pressed="false">5 ★ Only</button>
              <button type="button" class="rg-btn rg-btn--outline rg-btn--sm" data-rg-rev-filter="4" aria-pressed="false">4 ★ Only</button>
              <button type="button" class="rg-btn rg-btn--outline rg-btn--sm" id="rg-toggle-review-form" aria-expanded="false">Write a Review</button>
            </div>
          </div>

          <form id="rg-demo-review-form" hidden class="detail-background-9">
            <h3>Submit a Customer Review</h3>
            <div class="rg-review-form-grid">
              <input type="text" aria-label="Your Name and City" placeholder="Your Name & City" required class="detail-padding-4">
              <select aria-label="Star rating" class="detail-padding-4">
                <option value="5">★★★★★ (5/5)</option>
                <option value="4">★★★★☆ (4/5)</option>
              </select>
            </div>
            <textarea rows="3" aria-label="Review comment" placeholder="Share how the size fit and what you thought of the wool/embroidery quality..." required class="detail-padding-4"></textarea>
            <button type="submit" class="rg-btn rg-btn--primary rg-btn--sm detail-justify-self-1">Submit Review</button>
          </form>

          <div class="rg-grid rg-grid--3" id="rg-pdp-reviews-list">
            ${reviews.map((r) => window.RG.ui.renderReviewCard(r)).join('')}
          </div>
          <p id="rg-pdp-reviews-empty" hidden class="detail-text-align-1">No reviews match that star rating filter yet.</p>
        </section>

        <!-- Sticky Add-to-Cart Bar on Scroll -->
        <div class="rg-sticky-pdp-bar" id="rg-sticky-pdp-bar">
          <div class="rg-container detail-display-26">
            <div class="detail-display-20">
              ${heroImg
          ? `<img src="${escHtml(heroImg.src)}" alt="" width="40" height="48" class="detail-width-11">`
          : `<span class="detail-width-12">${window.RG.ui.renderMediaPlaceholder(product, 'thumb')}</span>`}
              <div>
                <strong class="detail-font-size-38">${product.name}</strong>
                <span class="detail-font-size-39">${product.region} · ${fmt(product.sale_price || product.price)}</span>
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

      // Hover Magnifier Lens
      if (mainBox && mainImg && lens) {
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
      const syncGalleryState = (mode, photoIdx = 0) => {
        const photoThumbs = Array.from(container.querySelectorAll('.woocommerce-product-gallery__thumb[data-rg-thumb]'));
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
            b.classList.toggle('is-active', active);
            b.setAttribute('aria-current', active ? 'true' : 'false');
          });
          if (videoThumbBtn) {
            videoThumbBtn.classList.remove('is-active');
            videoThumbBtn.setAttribute('aria-current', 'false');
          }
          if (captionTextEl) captionTextEl.textContent = `Photo ${safeIdx + 1} of ${Math.max(1, images.length)}.`;
          if (zoomBtn) zoomBtn.hidden = false;
        }
      };

      const openZoomModal = () => {
        if (!mainImg || mainImg.hidden) return;
        const modal = document.getElementById('rg-quickview-modal');
        const body = document.getElementById('rg-quickview-body');
        if (!modal || !body) return;
        const capTxt = captionTextEl ? captionTextEl.textContent : '';
        modal.setAttribute('aria-label', `Enlarged photograph of ${product.name}`);
        window.RG.render(body, `
          <figure>
            <img src="${escHtml(mainImg.src)}" alt="${escHtml(mainImg.alt || product.name)}" class="detail-width-13">
            <figcaption class="detail-text-align-2">${escHtml(capTxt)} Illustrative photograph — ${escHtml(product.name)}</figcaption>
          </figure>
        `);
        window.RG.ui.openModal('rg-quickview-modal');
      };

      if (zoomBtn) {
        zoomBtn.addEventListener('click', openZoomModal);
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
              const thumbs = Array.from(container.querySelectorAll('.woocommerce-product-gallery__thumb'));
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
              openZoomModal();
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
              const colLabel = String(btn.getAttribute('data-rg-colour-btn') || '').replace(/\s*\(#[0-9A-Fa-f]{6}\)/, '').trim().toLowerCase();
              const matchedIdx = images.findIndex((im) => im.colour && im.colour.toLowerCase() === colLabel);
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

            window.RG.cart.addItem(product.id, qty, { size, colour, customNote });
            if (wrapEl && wrapEl.checked) {
              window.RG.cart.setGiftWrap(true);
            }
            window.RG.ui.openDrawer('rg-minicart-drawer');
            window.RG.ui.toast(`Added to your cart: ${product.name}, ${size}. View cart`, { viewCart: true });
            document.querySelectorAll('[data-rg-cart-count]').forEach((b) => {
              b.classList.add('is-bouncing');
              setTimeout(() => b.classList.remove('is-bouncing'), 400);
            });
          };

          const addBtn = document.getElementById('rg-main-add-to-cart');
          if (addBtn) {
            addBtn.addEventListener('click', () => {
              window.RG.ui.animateFlyToCart(addBtn);
              triggerMainAdd();
            });
          }

          const stickyAddBtn = document.getElementById('rg-sticky-add-btn');
          if (stickyAddBtn) {
            stickyAddBtn.addEventListener('click', triggerMainAdd);
          }

          // Sticky PDP bar visibility on scroll
          const stickyBar = document.getElementById('rg-sticky-pdp-bar');
          if (stickyBar && addBtn) {
            window.addEventListener('scroll', () => {
              const rect = addBtn.getBoundingClientRect();
              stickyBar.classList.toggle('is-visible', rect.bottom < 0);
            }, { passive: true });
          }

          // Tabs (WAI-ARIA Keyboard + Click)
          // Interactive Review Star Filter
          container.querySelectorAll('[data-rg-rev-filter]').forEach((btn) => {
            btn.addEventListener('click', () => {
              const rating = btn.getAttribute('data-rg-rev-filter');
              container.querySelectorAll('[data-rg-rev-filter]').forEach((b) => {
                b.classList.toggle('rg-btn--secondary', b === btn);
                b.classList.toggle('rg-btn--outline', b !== btn);
                b.setAttribute('aria-pressed', String(b === btn));
              });
              let shownCount = 0;
              container.querySelectorAll('[data-review-rating]').forEach((card) => {
                const hidden = rating !== 'all' && card.getAttribute('data-review-rating') !== rating;
                card.hidden = hidden;
                if (!hidden) shownCount++;
              });
              const emptyRev = document.getElementById('rg-pdp-reviews-empty');
              if (emptyRev) emptyRev.hidden = shownCount > 0;
            });
          });

          // Mount Product Video Showcase inside gallery
          if (window.RG.productVideo) {
            window.RG.productVideo.mount(container);
          }

          // Review form toggle
          const revToggle = document.getElementById('rg-toggle-review-form');
          const revForm = document.getElementById('rg-demo-review-form');
          if (revToggle && revForm) {
            revToggle.addEventListener('click', () => {
              revForm.hidden = !revForm.hidden;
              revToggle.setAttribute('aria-expanded', String(!revForm.hidden));
            });
            revForm.addEventListener('submit', (e) => {
              e.preventDefault();
              revForm.hidden = true;
              revToggle.setAttribute('aria-expanded', 'false');
              window.RG.ui.toast('Thank you! Your review was submitted for moderation.');
            });
          }
        },

        renderRelatedAndRecent(product) {
          const relatedGrid = document.getElementById('rg-related-products-grid');
          if (relatedGrid) {
            const others = window.RG.data.getProducts()
              .filter((p) => p.id !== product.id)
              .slice(0, 4);
            window.RG.render(relatedGrid, others.map((p) => window.RG.ui.renderProductCard(p)).join(''));
          }

          const recentGrid = document.getElementById('rg-recently-viewed-grid');
          if (recentGrid) {
            const recents = window.RG.wishlist.getRecentlyViewed(product.id);
            const headingWrap = recentGrid.closest('.upsells.products')?.querySelector('.rg-section__header p, .rg-section__header .rg-section__eyebrow');
            if (!recents.length && headingWrap) {
              headingWrap.textContent = 'Popular Picks While You Browse';
            }
            const list = recents.length ? recents.slice(0, 4) : window.RG.data.getProducts().filter((p) => p.id !== product.id).slice(4, 8);
            window.RG.render(recentGrid, list.map((p) => window.RG.ui.renderProductCard(p)).join(''));
          }
          if (window.RG.productVideo) {
            window.RG.productVideo.mount(document);
          }
        }
      };

      window.RG = window.RG || {};
      window.RG.productPage = RGProductPage;
    })(window, document);
