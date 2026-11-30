/* ==========================================================================
   ReGongches Single Product Page Controller (assets/js/product.js)
   Baymard PDP: Thumbnail strip + counter, segmented radio size buttons,
   scannable stacked specs/delivery/artisan sections, sale price & SKU sync,
   rAF-throttled zoom & mobile sticky Add-to-Bag bar.
   ========================================================================== */
(function (window, document) {
  'use strict';

  function escHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

    function formatDeliveryDate(daysToAdd) {
      const d = new Date();
      d.setDate(d.getDate() + daysToAdd);
      return d.toLocaleDateString('en-PK', { weekday: 'short', month: 'short', day: 'numeric' });
    }

      function getEffectivePrice(product) {
        return (product.sale_price && product.sale_price < product.regular_price)
          ? product.sale_price
          : product.price;
      }

      const RGProductPage = {
        _scrollBound: false,

        init() {
          const container = document.getElementById('rg-single-product-container');
          if (!container) return;

          const params = new URLSearchParams(window.location.search);
          const idParam = params.get('id') || '1';
          const product = window.RG.data.getProductById(idParam);
          if (!product) return;

          if (window.RG.wishlist) window.RG.wishlist.addRecentlyViewed(product.id);
          this.renderProduct(container, product);
          this.injectJsonLd(product);
        },

        renderProduct(container, product) {
          const fmt = window.RG.data.formatPKR;
          const artisan = window.RG.data.getArtisanById(product.artisan_id);
          const reviews = window.RG.data.getReviews(product.id);
          const cfg = window.RG.data.getConfig();
          const activePrice = getEffectivePrice(product);

          const breadcrumbEl = document.getElementById('rg-product-breadcrumb-current');
          if (breadcrumbEl) breadcrumbEl.textContent = product.name;
          document.title = (product.seo && product.seo.title) || `${product.name} (${product.region}) — ReGongches`;

          const sizes = (product.attributes && product.attributes.size) || ['Standard'];
          const unavail = (product.attributes && product.attributes.unavailable_sizes) || [];
          const colours = (product.attributes && product.attributes.colour) || ['Default'];

          const minD = product.dispatch_days ? product.dispatch_days[0] : 1;
          const maxD = product.dispatch_days ? product.dispatch_days[1] : 2;
          const estArrival = `${formatDeliveryDate(minD + 2)} – ${formatDeliveryDate(maxD + 4)}`;

          const waText = encodeURIComponent(`Hi ReGongches, I have a question about ${product.name} (SKU: ${product.sku})`);
          const waFloat = document.querySelector('.rg-whatsapp-float');
          if (waFloat) {
            waFloat.href = `https://wa.me/${encodeURIComponent(cfg.whatsappNumber)}?text=${waText}`;
          }

          const pairIds = (product.pairs_with && product.pairs_with.length)
            ? product.pairs_with
            : [1, 2, 16].filter((id) => id !== product.id).slice(0, 2);
          const pairProducts = pairIds.map((id) => window.RG.data.getProductById(id)).filter(Boolean);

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
            <div class="woocommerce-product-gallery__main" id="rg-gallery-main" data-rg-video-host title="Hover to magnify or click to zoom">
              <img src="${escHtml(heroImg.src)}" alt="${escHtml(heroImg.alt || product.name)}" id="rg-gallery-main-img" width="640" height="800" />
              ${pdpVideoHtml}
              <div class="rg-magnifier-lens" id="rg-magnifier-lens"></div>
            </div>
            <div class="rg-gallery-bar">
              <span id="rg-gallery-counter">Photo 1 of ${totalThumbCount}</span>
              <span>Hover or click image to zoom</span>
            </div>
          `
            : `
            <div class="woocommerce-product-gallery__main is-media-pending" id="rg-gallery-main">
              ${window.RG.ui.renderMediaPlaceholder(product, 'gallery')}
            </div>
          `;

          const thumbStripHtml = showThumbStrip
            ? `
            <div class="${thumbsClass}">
              ${images.map((img, idx) => `
                <button type="button" class="woocommerce-product-gallery__thumb ${idx === 0 ? 'is-active' : ''}" data-rg-thumb="${escHtml(img.src)}" data-rg-thumb-alt="${escHtml(img.alt || product.name)}" data-rg-thumb-colour="${escHtml(img.colour || '')}" data-rg-thumb-idx="${idx + 1}">
                  <img src="${escHtml(img.src)}" alt="${escHtml(img.alt || product.name)}" width="120" height="150" />
                </button>
              `).join('')}
              ${videoSpec ? `
                <button type="button" class="woocommerce-product-gallery__thumb rg-thumb--video" id="rg-video-thumb-btn" data-rg-video-src="${escHtml(videoSpec.src)}" data-rg-video-poster="${escHtml(videoSpec.poster || (heroImg ? heroImg.src : ''))}" data-rg-thumb-idx="${totalThumbCount}" aria-label="Watch craft demonstration video">
                  <img src="${escHtml(videoSpec.poster || (heroImg ? heroImg.src : ''))}" alt="Craft video preview" width="120" height="150" />
                </button>
              ` : ''}
            </div>
          `
            : '';

          const inWishlist = window.RG.wishlist && window.RG.wishlist.has(product.id);
          const stockText = product.availability === 'made-to-order'
            ? 'Made to order (ships in 3–5 weeks)'
            : (product.stock_quantity && product.stock_quantity <= 5 ? `In stock · ${product.stock_quantity} remaining` : 'In stock · Ready to ship');

          container.innerHTML = `
        <div class="rg-single-product-grid">
          <div class="woocommerce-product-gallery">
            ${mainGalleryHtml}
            ${thumbStripHtml}
          </div>

          <div class="summary entry-summary">
            <div class="rg-pdp-meta-line">
              <a href="region.html?region=${encodeURIComponent(product.region.toLowerCase())}"><strong>${escHtml(product.region)}</strong></a>
              <span>·</span>
              <span>${escHtml(product.craft_type)}</span>
              <span>·</span>
              <span id="rg-pdp-stock-status">${escHtml(stockText)}</span>
            </div>

            <h1 class="product_title entry-title rg-pdp-title">${escHtml(product.name)}</h1>

            <div class="rg-pdp-rating-row">
              <a href="#tab-reviews" class="star-rating">★ ${Number(product.rating || 5).toFixed(1)} (${Number(product.review_count || 0)} reviews)</a>
              <span class="rg-text-muted rg-tabular">SKU: <span id="rg-pdp-sku">${escHtml(product.sku)}</span></span>
            </div>

            <p class="price rg-pdp-price" id="rg-pdp-price-wrap">
              ${product.sale_price && product.sale_price < product.regular_price
              ? `<ins><span class="woocommerce-Price-amount amount">${fmt(product.sale_price)}</span></ins> <del><span class="woocommerce-Price-amount amount">${fmt(product.regular_price)}</span></del>`
              : `<span class="woocommerce-Price-amount amount">${fmt(activePrice)}</span>`}
            </p>

            <div class="woocommerce-product-details__short-description">
              <p>${escHtml(product.short_description)}</p>
            </div>

            ${(product.highlights && product.highlights.length) ? `
              <ul class="rg-pdp-highlights">
                ${product.highlights.slice(0, 3).map((h) => `
                  <li>
                    <svg width="15" height="15" aria-hidden="true"><use href="#icon-check"></use></svg>
                    <span>${escHtml(h)}</span>
                  </li>
                `).join('')}
              </ul>
            ` : ''}

            <form class="cart" id="rg-single-product-form">
              <div class="variations">
                <div class="rg-size-selector">
                  <div class="rg-size-selector__header">
                    <span id="rg-size-group-label"><strong>Size:</strong> <span id="rg-selected-size-label">${escHtml(sizes[0])}</span></span>
                    <button type="button" class="rg-btn rg-btn--outline rg-btn--sm" data-rg-open-size-guide="${escHtml(product.size_guide_type)}">
                      <svg width="14" height="14" aria-hidden="true"><use href="#icon-ruler"></use></svg>
                      Size Guide
                    </button>
                  </div>
                  <div class="rg-size-buttons" role="radiogroup" aria-labelledby="rg-size-group-label">
                    ${sizes.map((s, idx) => `
                      <button type="button" role="radio" aria-checked="${idx === 0 ? 'true' : 'false'}" class="rg-size-btn ${idx === 0 ? 'is-selected' : ''}" data-rg-size-btn="${escHtml(s)}">${escHtml(s)}</button>
                    `).join('')}
                    ${unavail.map((u) => `
                      <button type="button" role="radio" aria-checked="false" class="rg-size-btn is-disabled" disabled title="Out of stock in ${escHtml(u)}">${escHtml(u)}</button>
                    `).join('')}
                  </div>
                </div>

                <div class="rg-colour-selector">
                  <span class="rg-colour-selector__label"><strong>Colour:</strong> <span id="rg-selected-colour-label">${escHtml(colours[0].replace(/\s*\(#[0-9A-Fa-f]{6}\)/, ''))}</span></span>
                  <div class="rg-colour-buttons">
                    ${colours.map((c, idx) => `
                      <button type="button" class="rg-btn rg-btn--sm ${idx === 0 ? 'rg-btn--secondary' : 'rg-btn--outline'}" data-rg-colour-btn="${escHtml(c)}" data-rg-colour-idx="${idx}">
                        ${escHtml(c.replace(/\s*\(#[0-9A-Fa-f]{6}\)/, ''))}
                      </button>
                    `).join('')}
                  </div>
                </div>

                ${product.customisable ? `
                <details class="rg-custom-tailor-details">
                  <summary>+ Optional custom tailoring note</summary>
                  <div>
                    <label for="rg-custom-note-input" class="screen-reader-text">Custom tailoring measurements or colour note</label>
                    <input type="text" id="rg-custom-note-input" placeholder="E.g., Head 57.5 cm, or preferred border thread colour" />
                  </div>
                </details>
                ` : ''}
              </div>

              <div class="rg-cart-actions-row">
                <div class="quantity">
                  <button type="button" id="rg-qty-dec" aria-label="Decrease quantity">−</button>
                  <input type="number" id="rg-qty-input" class="input-text qty text" value="1" min="1" max="20" aria-label="Product quantity" />
                  <button type="button" id="rg-qty-inc" aria-label="Increase quantity">+</button>
                </div>
                <button type="button" class="single_add_to_cart_button button alt" id="rg-main-add-to-cart">
                  Add to Bag — ${fmt(activePrice)}
                </button>
                <button type="button" class="rg-btn rg-btn--outline ${inWishlist ? 'is-active' : ''}" data-rg-wishlist-toggle="${product.id}" aria-label="Save to wishlist" aria-pressed="${inWishlist ? 'true' : 'false'}">
                  <svg width="20" height="20" aria-hidden="true"><use href="#icon-heart"></use></svg>
                </button>
              </div>

              <div class="rg-delivery-box">
                <div><strong>Est. delivery:</strong> <span class="rg-tabular">${escHtml(estArrival)}</span> via Leopards / TCS Tracked</div>
                <div><strong>Shipping:</strong> Free over PKR 5,000 · Cash on Delivery available</div>
                <div><strong>Returns:</strong> 7-day size and fit exchange guarantee</div>
              </div>

              <div class="rg-flex-between">
                <label class="rg-flex-wrap rg-text-sm">
                  <input type="checkbox" id="rg-product-giftwrap" />
                  <span>Add heritage gift wrap (+PKR 300)</span>
                </label>
                <a href="https://wa.me/${encodeURIComponent(cfg.whatsappNumber)}?text=${waText}" target="_blank" rel="noopener noreferrer" class="rg-text-sm">
                  <strong>Need sizing help? WhatsApp us →</strong>
                </a>
              </div>
            </form>
          </div>
        </div>

        <!-- Provenance Origin Card -->
        <aside class="rg-origin-card" aria-label="Product Origin & Provenance Card">
          <div class="rg-origin-card__header">
            <h2 class="rg-origin-card__title">Origin Card — ${escHtml(product.region)}</h2>
            <button type="button" class="rg-btn rg-btn--outline rg-btn--sm" id="rg-origin-flip-btn" aria-expanded="false">Cultural context ↻</button>
          </div>

          <div id="rg-origin-front">
            <div class="rg-origin-card__grid">
              <div class="rg-origin-card__item">
                <span class="rg-origin-card__label">Maker</span>
                <span class="rg-origin-card__value">${artisan ? escHtml(artisan.name) : `${escHtml(product.region)} Partner Guild`}</span>
              </div>
              <div class="rg-origin-card__item">
                <span class="rg-origin-card__label">Valley</span>
                <span class="rg-origin-card__value">${escHtml(product.district || product.region)}, Gilgit-Baltistan</span>
              </div>
              <div class="rg-origin-card__item">
                <span class="rg-origin-card__label">Material</span>
                <span class="rg-origin-card__value">${escHtml(materialText)}</span>
              </div>
              <div class="rg-origin-card__item">
                <span class="rg-origin-card__label">Estimated arrival</span>
                <span class="rg-origin-card__value rg-tabular">${escHtml(estArrival)}</span>
              </div>
            </div>
            ${artisan ? `
              <div class="rg-origin-card__artisan">
                <img src="${escHtml(artisan.avatar)}" alt="${escHtml(artisan.name)}" width="52" height="52" />
                <div class="rg-stack-sm">
                  <strong>${escHtml(artisan.name)}</strong>
                  <span class="rg-text-sm">${escHtml(artisan.craft)} · ${escHtml(artisan.valley || product.region)}</span>
                </div>
                <a href="artisan.html?id=${encodeURIComponent(artisan.id)}" class="rg-btn rg-btn--outline rg-btn--sm">Meet maker →</a>
              </div>
            ` : ''}
          </div>

          <div id="rg-origin-back" hidden>
            <div class="rg-origin-card__item rg-mb-4">
              <span class="rg-origin-card__label">Cultural Context</span>
              <p class="rg-text-sm">${escHtml(product.cultural_story)}</p>
            </div>
            <div class="rg-flex-between">
              <span class="rg-text-sm">Craft classification: <strong>${escHtml(product.craft_type)}</strong> · SKU <span class="rg-tabular">${escHtml(product.sku)}</span></span>
              <a href="region.html?region=${encodeURIComponent(product.region.toLowerCase())}" class="rg-btn rg-btn--secondary rg-btn--sm">Explore ${escHtml(product.region)} →</a>
            </div>
          </div>
        </aside>

        <!-- Scannable Stacked Sections & Accordions (No Hidden Horizontal Tabs) -->
        <div class="woocommerce-tabs wc-tabs-wrapper">
          <section class="rg-pdp-detail-section" aria-label="Product Details and Specifications">
            <h2>Product Details &amp; Specifications</h2>
            <div class="rg-pdp-specs-grid">
              <div class="rg-prose">
                <h3>About this piece</h3>
                <p>${escHtml(cleanCraftSummary)}</p>
                <h3>Care instructions</h3>
                <ul>
                  ${(product.care || ['Air outdoors in shade to refresh the natural wool fibres', 'Spot-clean marks with mild wool wash or dry clean']).map((c) => `<li>${escHtml(c)}</li>`).join('')}
                </ul>
              </div>
              <div>
                <h3>Technical specifications</h3>
                <table class="shop_table cart">
                  <tbody>
                    <tr><th>Material</th><td>${escHtml(materialText)}</td></tr>
                    <tr><th>Technique</th><td>${escHtml((product.specs && product.specs.technique) || product.craft_type)}</td></tr>
                    <tr><th>Dimensions</th><td>${escHtml((product.specs && product.specs.dimensions) || sizes.join(' · '))}</td></tr>
                    ${product.specs && product.specs.weight ? `<tr><th>Weight</th><td>${escHtml(product.specs.weight)}</td></tr>` : ''}
                    <tr><th>Origin</th><td>${escHtml(product.district || product.region)}, Gilgit-Baltistan</td></tr>
                    ${product.specs && product.specs.lining ? `<tr><th>Lining</th><td>${escHtml(product.specs.lining)}</td></tr>` : ''}
                    ${product.specs && product.specs.closure ? `<tr><th>Closure</th><td>${escHtml(product.specs.closure)}</td></tr>` : ''}
                  </tbody>
                </table>
              </div>
            </div>
          </section>

          <details class="rg-pdp-accordion" open>
            <summary>Delivery Dates &amp; 7-Day Exchanges</summary>
            <div class="rg-pdp-accordion__body rg-stack-md">
              <div class="rg-flex-wrap rg-text-sm">
                <label for="rg-city-estimator"><strong>Check your city delivery estimate:</strong></label>
                <select id="rg-city-estimator">
                  ${Object.keys(cfg.deliveryEstimates || {}).map((city) => `<option value="${escHtml(city)}">${escHtml(city)}</option>`).join('')}
                </select>
                <span id="rg-city-estimate-output" class="rg-tabular">2–3 working days via Leopards / TCS Tracked</span>
              </div>
              <p class="rg-text-sm">Domestic orders above PKR 5,000 qualify for free tracked delivery. If a size or fit is not right, exchange within 7 days of delivery.</p>
            </div>
          </details>

          <details class="rg-pdp-accordion">
            <summary>Artisan Provenance &amp; Frequently Asked Questions</summary>
            <div class="rg-pdp-accordion__body rg-stack-md">
              <p class="rg-prose">${escHtml(product.cultural_story)}</p>
              ${product.faqs ? product.faqs.map((fq) => `
                <div>
                  <strong>${escHtml(fq.q)}</strong>
                  <p class="rg-text-sm">${escHtml(fq.a)}</p>
                </div>
              `).join('') : ''}
            </div >
          </details >
        </div >

        ${
          pairProducts.length ? `
        <section class="rg-fbt-section" aria-label="Frequently Bought Together">
          <div class="rg-flex-between rg-mb-4">
            <h2>Frequently Bought Together</h2>
            <div class="rg-text-sm">
              Total ensemble: <strong id="rg-bundle-total-price" class="rg-tabular">${fmt(activePrice + pairProducts.reduce((s, p) => s + getEffectivePrice(p), 0))}</strong>
            </div>
          </div>

          <div class="rg-fbt-grid">
            <div class="rg-fbt-item">
              ${heroImg
                ? `< img src = "${escHtml(heroImg.src)}" alt = "${escHtml(product.name)}" width = "60" height = "75" /> `
                : `< span > ${ window.RG.ui.renderMediaPlaceholder(product, 'thumb') }</span > `}
              <div class="rg-stack-sm">
                <strong class="rg-text-sm">${escHtml(product.name)}</strong>
                <span class="rg-tabular rg-text-sm">${fmt(activePrice)} · This piece</span>
              </div>
            </div>

            ${pairProducts.map((pp) => {
                const ppImg = pp.images && pp.images[0] && pp.images[0].src;
                const ppPrice = getEffectivePrice(pp);
                return `
              <label class="rg-fbt-item">
                <input type="checkbox" checked data-rg-bundle-check="${pp.id}" data-rg-bundle-price="${ppPrice}" />
                ${ppImg
                  ? `< img src = "${escHtml(ppImg)}" alt = "${escHtml(pp.name)}" width = "60" height = "75" /> `
                  : `< span > ${ window.RG.ui.renderMediaPlaceholder(pp, 'thumb') }</span > `}
                <div class="rg-stack-sm">
                  <strong class="rg-text-sm">${escHtml(pp.name)}</strong>
                  <span class="rg-tabular rg-text-sm">${fmt(ppPrice)} · ${escHtml(pp.region)}</span>
                </div>
              </label>
            `;
              }).join('')}
          </div>

          <button type="button" class="rg-btn rg-btn--secondary rg-w-full" id="rg-add-bundle-btn">
            Add Selected Ensemble to Bag
          </button>
        </section>
        ` : ''
      }

            <!-- Customer Reviews -->
            <section id="tab-reviews" class="rg-reviews-section">
              <div class="rg-flex-between rg-mb-6">
                <div>
                  <h2>Customer Reviews</h2>
                  <p class="rg-text-sm">Fit feedback: 92% of buyers report true to size.</p>
                </div>
                  <div class="rg-flex-wrap">
                    <button type="button" class="rg-btn rg-btn--secondary rg-btn--sm" data-rg-rev-filter="all" aria-pressed="true">All Stars</button>
                    <button type="button" class="rg-btn rg-btn--outline rg-btn--sm" data-rg-rev-filter="5" aria-pressed="false">5 ★</button>
                    <button type="button" class="rg-btn rg-btn--outline rg-btn--sm" data-rg-rev-filter="4" aria-pressed="false">4 ★</button>
                    <button type="button" class="rg-btn rg-btn--outline rg-btn--sm" id="rg-toggle-review-form" aria-expanded="false">Write a Review</button>
                  </div>
                </div>

                        <form id="rg-demo-review-form" class="rg-checkout-card rg-mb-6" hidden>
                          <h3 class="rg-mb-4">Submit a Customer Review</h3>
                          <div class="rg-review-form-grid rg-mb-4">
                            <input type="text" aria-label="Your Name and City" placeholder="Your Name &amp; City" required />
                            <select aria-label="Star rating">
                              <option value="5">★★★★★ (5/5)</option>
                              <option value="4">★★★★☆ (4/5)</option>
                            </select>
                          </div>
                          <textarea rows="3" aria-label="Review comment" placeholder="Share how the size fit and what you thought of the craft quality..." required class="rg-cart-note-input rg-mb-4"></textarea>
                          <button type="submit" class="rg-btn rg-btn--primary rg-btn--sm">Submit Review</button>
                        </form>

                          <div class="rg-review-list" id="rg-pdp-reviews-list">
                            ${reviews.map((r) => window.RG.ui.renderReviewCard(r)).join('')}
                          </div>
                          <p id="rg-pdp-reviews-empty" class="rg-text-sm rg-mt-4" aria-live="polite" hidden>No reviews match that star rating filter yet.</p>
                        </section>

                        <!-- Mobile Sticky Add-to-Bag Bar -->
                        <div class="rg-sticky-pdp-bar" id="rg-sticky-pdp-bar">
                              <div class="rg-container rg-sticky-pdp-bar__inner">
                                <div class="rg-sticky-pdp-bar__info">
                                  ${heroImg
                                  ? `<img src="${escHtml(heroImg.src)}" alt="" width="40" height="50" />`
                                  : `<span>${window.RG.ui.renderMediaPlaceholder(product, 'thumb')}</span>`}
                                  <div>
                                    <span class="rg-sticky-pdp-bar__title">${escHtml(product.name)}</span>
                                    <span class="rg-sticky-pdp-bar__price">${escHtml(product.region)} · ${fmt(activePrice)}</span>
                                  </div>
                                </div>
                                <button type="button" class="rg-btn rg-btn--primary rg-btn--sm" id="rg-sticky-add-btn">Add to Bag — ${fmt(activePrice)}</button>
                              </div>
                            </div>
                            `;

                            this.bindProductInteractions(container, product, activePrice, totalThumbCount);
                            this.renderRelatedAndRecent(product);
    },

                              bindProductInteractions(container, product, activePrice, totalThumbCount) {
      const mainImg = document.getElementById('rg-gallery-main-img');
                            const mainBox = document.getElementById('rg-gallery-main');
                            const lens = document.getElementById('rg-magnifier-lens');
                            const galleryCounter = document.getElementById('rg-gallery-counter');

                            // rAF-throttled Hover Magnifier
                            if (mainBox && mainImg && lens) {
                              let zoomRaf = 0;
                            let lastEvt = null;
        mainBox.addEventListener('mousemove', (e) => {
                            lastEvt = e;
                            if (zoomRaf) return;
          zoomRaf = window.requestAnimationFrame(() => {
                              zoomRaf = 0;
                            if (!lastEvt) return;
                            const rect = mainBox.getBoundingClientRect();
                            const x = lastEvt.clientX - rect.left;
                            const y = lastEvt.clientY - rect.top;
                            lens.style.display = 'block';
                            lens.style.left = `${Math.max(0, Math.min(rect.width - 150, x - 75))}px`;
                            lens.style.top = `${Math.max(0, Math.min(rect.height - 150, y - 75))}px`;
                            lens.style.backgroundImage = `url('${mainImg.src}')`;
                            lens.style.backgroundSize = `${rect.width * 2}px ${rect.height * 2}px`;
                            lens.style.backgroundPosition = `-${x * 2 - 75}px -${y * 2 - 75}px`;
          });
        });
        mainBox.addEventListener('mouseleave', () => {
                              lens.style.display = 'none';
        });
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
                            if (mainImg) mainImg.style.display = 'block';
                            if (lens) lens.style.display = 'none';
      };

      container.querySelectorAll('[data-rg-thumb]').forEach((btn) => {
                              btn.addEventListener('click', () => {
                                container.querySelectorAll('.woocommerce-product-gallery__thumb').forEach((b) => b.classList.remove('is-active'));
                                btn.classList.add('is-active');
                                restoreImageGallery();
                                if (mainImg) {
                                  mainImg.src = btn.getAttribute('data-rg-thumb');
                                  mainImg.alt = btn.getAttribute('data-rg-thumb-alt') || product.name;
                                }
                                if (galleryCounter) {
                                  const idx = btn.getAttribute('data-rg-thumb-idx') || '1';
                                  galleryCounter.textContent = `Photo ${idx} of ${totalThumbCount}`;
                                }
                              });
      });

                            if (mainBox) {
                              let touchStartX = 0;
                            let touchStartY = 0;
        mainBox.addEventListener('touchstart', (e) => {
          if (e.touches && e.touches.length === 1) {
                              touchStartX = e.touches[0].clientX;
                            touchStartY = e.touches[0].clientY;
          }
        }, {passive: true });

        mainBox.addEventListener('touchend', (e) => {
                            if (!e.changedTouches || !e.changedTouches.length) return;
                            const diffX = e.changedTouches[0].clientX - touchStartX;
                            const diffY = e.changedTouches[0].clientY - touchStartY;
          if (Math.abs(diffX) > Math.abs(diffY) && Math.abs(diffX) > 35) {
            const thumbs = Array.from(container.querySelectorAll('.woocommerce-product-gallery__thumb'));
            if (thumbs.length > 1) {
              const activeIndex = thumbs.findIndex((t) => t.classList.contains('is-active'));
                            const targetIndex = diffX < 0
                            ? (activeIndex + 1) % thumbs.length
                            : (activeIndex - 1 + thumbs.length) % thumbs.length;
                            thumbs[targetIndex].click();
            }
          }
        }, {passive: true });
      }

                            const videoThumbBtn = document.getElementById('rg-video-thumb-btn');
                            if (videoThumbBtn) {
                              videoThumbBtn.addEventListener('click', () => {
                                container.querySelectorAll('.woocommerce-product-gallery__thumb').forEach((b) => b.classList.remove('is-active'));
                                videoThumbBtn.classList.add('is-active');
                                if (galleryCounter) galleryCounter.textContent = `Video · ${totalThumbCount} of ${totalThumbCount}`;
                                const overlayToggle = mainBox && mainBox.querySelector('[data-rg-pdp-video-toggle]');
                                if (overlayToggle) overlayToggle.click();
                              });
      }

                            if (mainBox && mainImg) {
                              mainBox.addEventListener('click', () => {
                                const modal = document.getElementById('rg-quickview-modal');
                                const body = document.getElementById('rg-quickview-body');
                                if (modal && body) {
                                  body.innerHTML = `<img src="${escHtml(mainImg.src)}" alt="${escHtml(mainImg.alt)}" width="640" height="800" class="rg-w-full" /><p class="rg-text-sm rg-mt-4">${escHtml(product.name)}</p>`;
                                  window.RG.ui.openModal('rg-quickview-modal');
                                }
                              });
      }

                                // Segmented Size Buttons (WAI-ARIA radiogroup)
                                const sizeBtns = Array.from(container.querySelectorAll('[data-rg-size-btn]:not(:disabled)'));
                                const selectSize = (btn) => {
                                  sizeBtns.forEach((b) => {
                                    const active = b === btn;
                                    b.classList.toggle('is-selected', active);
                                    b.setAttribute('aria-checked', String(active));
                                  });
                                  const lbl = document.getElementById('rg-selected-size-label');
                                  if (lbl) lbl.textContent = btn.getAttribute('data-rg-size-btn');
                                };

                                sizeBtns.forEach((btn, idx) => {
                                  btn.addEventListener('click', () => selectSize(btn));
                                  btn.addEventListener('keydown', (e) => {
                                    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
                                      e.preventDefault();
                                      const next = sizeBtns[(idx + 1) % sizeBtns.length];
                                      selectSize(next);
                                      next.focus();
                                    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
                                      e.preventDefault();
                                      const prev = sizeBtns[(idx - 1 + sizeBtns.length) % sizeBtns.length];
                                      selectSize(prev);
                                      prev.focus();
                                    }
                                  });
                                });

                                // Colour Swatch Buttons
                                container.querySelectorAll('[data-rg-colour-btn]').forEach((btn) => {
                                  btn.addEventListener('click', () => {
                                    container.querySelectorAll('[data-rg-colour-btn]').forEach((b) => {
                                      b.classList.toggle('rg-btn--secondary', b === btn);
                                      b.classList.toggle('rg-btn--outline', b !== btn);
                                    });
                                    const rawColour = btn.getAttribute('data-rg-colour-btn') || '';
                                    const colLabel = rawColour.replace(/\s*\(#[0-9A-Fa-f]{6}\)/, '').trim();
                                    const lbl = document.getElementById('rg-selected-colour-label');
                                    if (lbl) lbl.textContent = colLabel;

                                    const images = Array.isArray(product.images) ? product.images.filter((im) => im && im.src) : [];
                                    const matchedIdx = images.findIndex((im) => im.colour && im.colour.toLowerCase() === colLabel.toLowerCase());
                                    if (matchedIdx >= 0 && images[matchedIdx] && mainImg) {
                                      restoreImageGallery();
                                      const thumbs = container.querySelectorAll('.woocommerce-product-gallery__thumb[data-rg-thumb]');
                                      thumbs.forEach((b, bIdx) => b.classList.toggle('is-active', bIdx === matchedIdx));
                                      mainImg.src = images[matchedIdx].src;
                                      mainImg.alt = images[matchedIdx].alt || product.name;
                                      if (galleryCounter) galleryCounter.textContent = `Photo ${matchedIdx + 1} of ${totalThumbCount}`;
                                    }
                                  });
                                });

                                const flipBtn = document.getElementById('rg-origin-flip-btn');
                                const front = document.getElementById('rg-origin-front');
                                const back = document.getElementById('rg-origin-back');
                                if (flipBtn && front && back) {
                                  flipBtn.addEventListener('click', () => {
                                    const showingFront = !front.hidden;
                                    front.hidden = showingFront;
                                    back.hidden = !showingFront;
                                    flipBtn.setAttribute('aria-expanded', String(showingFront));
                                    flipBtn.textContent = showingFront ? 'Origin summary ↺' : 'Cultural context ↻';
                                  });
                                }

                                const bundleChecks = container.querySelectorAll('[data-rg-bundle-check]');
                                const bundleTotalEl = document.getElementById('rg-bundle-total-price');
                                const addBundleBtn = document.getElementById('rg-add-bundle-btn');
                                if (bundleChecks.length && bundleTotalEl) {
                                  const recalc = () => {
                                    let sum = activePrice;
                                    bundleChecks.forEach((chk) => {
                                      if (chk.checked) sum += Number(chk.getAttribute('data-rg-bundle-price')) || 0;
                                    });
                                    bundleTotalEl.textContent = window.RG.data.formatPKR(sum);
                                  };
                                  bundleChecks.forEach((c) => c.addEventListener('change', recalc));
                                }
                                if (addBundleBtn) {
                                  addBundleBtn.addEventListener('click', () => {
                                    window.RG.cart.addItem(product.id, 1);
                                    bundleChecks.forEach((chk) => {
                                      if (chk.checked) window.RG.cart.addItem(Number(chk.getAttribute('data-rg-bundle-check')), 1);
                                    });
                                    window.RG.ui.openDrawer('rg-minicart-drawer');
                                    window.RG.ui.toast(`Added to your bag: ${product.name} ensemble.`, { viewCart: true });
                                  });
                                }

                                const citySel = document.getElementById('rg-city-estimator');
                                const cityOut = document.getElementById('rg-city-estimate-output');
                                if (citySel && cityOut) {
                                  citySel.addEventListener('change', () => {
                                    const est = (window.RG.data.getConfig().deliveryEstimates || {})[citySel.value];
                                    if (est) cityOut.textContent = `${est.ready} via ${est.courier}`;
                                  });
                                }

                                const qtyInput = document.getElementById('rg-qty-input');
                                const decBtn = document.getElementById('rg-qty-dec');
                                const incBtn = document.getElementById('rg-qty-inc');
                                if (qtyInput && decBtn && incBtn) {
                                  decBtn.addEventListener('click', () => {
                                    qtyInput.value = String(Math.max(1, Number(qtyInput.value) - 1));
                                  });
                                  incBtn.addEventListener('click', () => {
                                    qtyInput.value = String(Math.min(20, Number(qtyInput.value) + 1));
                                  });
                                }

                                const triggerMainAdd = () => {
                                  const sizeEl = container.querySelector('[data-rg-size-btn].is-selected');
                                  const colEl = container.querySelector('[data-rg-colour-btn].rg-btn--secondary');
                                  const customEl = document.getElementById('rg-custom-note-input');
                                  const wrapEl = document.getElementById('rg-product-giftwrap');
                                  const rawQty = qtyInput ? Math.trunc(Number(qtyInput.value)) : 1;
                                  const qty = Number.isFinite(rawQty) ? Math.max(1, Math.min(20, rawQty)) : 1;
                                  if (qtyInput && Number(qtyInput.value) !== qty) qtyInput.value = String(qty);

                                  const size = sizeEl ? sizeEl.getAttribute('data-rg-size-btn') : 'Standard';
                                  const colour = colEl ? colEl.getAttribute('data-rg-colour-btn') : 'Default';
                                  const customNote = customEl ? customEl.value.trim() : '';

                                  window.RG.cart.addItem(product.id, qty, { size, colour, customNote });
                                  if (wrapEl && wrapEl.checked) {
                                    window.RG.cart.setGiftWrap(true);
                                  }
                                  window.RG.ui.openDrawer('rg-minicart-drawer');
                                  window.RG.ui.toast(`Added to your bag: ${product.name}, ${size}.`, { viewCart: true });
                                };

                                const addBtn = document.getElementById('rg-main-add-to-cart');
                                if (addBtn) {
                                  addBtn.addEventListener('click', () => {
                                    window.RG.ui.animateFlyToCart(addBtn);
                                    triggerMainAdd();
                                  });
                                }

                                const stickyAddBtn = document.getElementById('rg-sticky-add-btn');
                                if (stickyAddBtn) stickyAddBtn.addEventListener('click', triggerMainAdd);

                                // rAF-throttled Sticky Mobile Add-to-Bag bar
                                const stickyBar = document.getElementById('rg-sticky-pdp-bar');
                                  if (stickyBar && addBtn && !this._scrollBound) {
                                    this._scrollBound = true;
                                    let stickyTick = false;
                                    window.addEventListener('scroll', () => {
                                      if (stickyTick) return;
                                      stickyTick = true;
                                      window.requestAnimationFrame(() => {
                                        stickyTick = false;
                                        const currentAdd = document.getElementById('rg-main-add-to-cart');
                                        const currentBar = document.getElementById('rg-sticky-pdp-bar');
                                        if (currentAdd && currentBar) {
                                          const rect = currentAdd.getBoundingClientRect();
                                          currentBar.classList.toggle('is-visible', rect.bottom < 0);
                                        }
                                      });
                                    }, { passive: true });
                                  }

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

                                  if (window.RG.productVideo) window.RG.productVideo.mount(container);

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
                                if(relatedGrid) {
                                  const others = window.RG.data.getProducts().filter((p) => p.id !== product.id).slice(0, 4);
                                  relatedGrid.innerHTML = others.map((p) => window.RG.ui.renderProductCard(p)).join('');
                                }

      const recentGrid = document.getElementById('rg-recently-viewed-grid');
                                if(recentGrid) {
                                  const recents = window.RG.wishlist.getRecentlyViewed(product.id);
                                  const headingWrap = recentGrid.closest('.upsells.products')?.querySelector('.rg-section__header p');
                                  if (!recents.length && headingWrap) {
                                    headingWrap.textContent = 'Popular pieces while you browse.';
                                  }
                                  const list = recents.length
                                    ? recents.slice(0, 4)
                                    : window.RG.data.getProducts().filter((p) => p.id !== product.id).slice(4, 8);
                                  recentGrid.innerHTML = list.map((p) => window.RG.ui.renderProductCard(p)).join('');
                                }
                            if (window.RG.productVideo) window.RG.productVideo.mount(document);
    },

                            injectJsonLd(product) {
      const existing = document.getElementById('rg-product-jsonld');
                            if (existing) existing.remove();
                            const script = document.createElement('script');
                            script.type = 'application/ld+json';
                            script.id = 'rg-product-jsonld';
                            script.textContent = JSON.stringify({
                              '@context': 'https://schema.org/',
                            '@type': 'Product',
                            name: product.name,
                            sku: product.sku,
                            description: product.short_description,
                            brand: {'@type': 'Brand', name: 'ReGongches' },
                            countryOfOrigin: 'Pakistan',
                            offers: {
                              '@type': 'Offer',
                            priceCurrency: 'PKR',
                            price: getEffectivePrice(product),
                            availability: 'https://schema.org/InStock'
        },
                            aggregateRating: {
                              '@type': 'AggregateRating',
                            ratingValue: product.rating,
                            reviewCount: product.review_count
        }
      });
                            document.head.appendChild(script);
    }
  };

                            window.RG = window.RG || { };
                            window.RG.productPage = RGProductPage;
})(window, document);
