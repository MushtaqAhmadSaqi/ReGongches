/* ==========================================================================
   ReGongches Cart, Checkout & Order Confirmation Module (assets/js/checkout.js)
   Baymard UX: live numeric input, Pakistani phone mask (03XX-XXXXXXX),
   delivery dates, per-field inline validation, COD rules, session-only orders.
   ========================================================================== */
(function (window, document) {
  'use strict';

  const ORDERS_KEY = 'rg_demo_orders_v1';
  const PK_PHONE_RE = /^03\d{2}-?\d{7}$/;
  const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  function escHtml(str) {
    return String(str || '').replace(/[&<>"']/g, (ch) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[ch]));
  }

  function formatPkPhoneMask(raw) {
    let digits = String(raw || '').replace(/\D/g, '');
    digits = digits.replace(/^(?:0092|92)(?=3)/, '0');
    if (digits.length >= 10 && digits.startsWith('3')) {
      digits = '0' + digits;
    }
    digits = digits.slice(0, 11);
    if (digits.length <= 4) return digits;
    return `${digits.slice(0, 4)}-${digits.slice(4)}`;
  }

  function mapDigitCaret(masked, digitsBefore) {
    if (digitsBefore <= 0) return 0;
    let seen = 0;
    for (let i = 0; i < masked.length; i++) {
      if (/\d/.test(masked[i])) {
        seen++;
        if (seen >= digitsBefore) return i + 1;
      }
    }
    return masked.length;
  }

  function getOrders() {
    try {
      window.localStorage.removeItem(ORDERS_KEY);
      const parsed = JSON.parse(window.sessionStorage.getItem(ORDERS_KEY) || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch (e) {
      return [];
    }
  }

  function saveOrder(order) {
    try {
      window.localStorage.removeItem(ORDERS_KEY);
      const list = [order, ...getOrders()].slice(0, 20);
      window.sessionStorage.setItem(ORDERS_KEY, JSON.stringify(list));
    } catch (e) { }
  }

  const RGCheckout = {
    _globalCartBound: false,
    _submitting: false,
    _qtyDebounce: null,

    init() {
      this.initCartPage();
      this.initCheckoutPage();
      this.initOrderConfirmationPage();
      if (!this._globalCartBound) {
        this._globalCartBound = true;
        window.addEventListener('rg:cart:updated', () => {
          this.initCartPage();
          this.renderCheckoutSummary();
        });
      }
    },

    initCartPage() {
      const wrap = document.getElementById('rg-cart-page-container');
      if (!wrap) return;

      const activeId = document.activeElement && document.activeElement.id;
      const activeQtyKey = document.activeElement && document.activeElement.getAttribute && document.activeElement.getAttribute('data-rg-cart-qty-input');

      const summary = window.RG.cart.getSummary();
      const fmt = window.RG.data.formatPKR;

      if (summary.items.length === 0) {
        window.RG.render(wrap, `
          <div class="rg-cart-empty">
            <h2>Your bag is currently empty</h2>
            <p class="rg-text-muted rg-mb-6">Start with our most-loved pieces from Gilgit and Hunza, or explore caps, hand-loomed shawls, and heritage gifts by valley.</p>
            <a href="shop.html" class="rg-btn rg-btn--primary">Explore the collection</a>
          </div>
        `);
        return;
      }

      window.RG.render(wrap, `
        <div class="rg-shipping-bar ${summary.freeShippingRemaining === 0 ? 'is-unlocked' : ''}">
          <div>
            ${summary.freeShippingRemaining > 0
          ? `Add <strong>${fmt(summary.freeShippingRemaining)}</strong> more for free delivery across Pakistan.`
          : `<strong > Free nationwide delivery unlocked.</strong> `}
          </div>
          <div class="rg-shipping-bar__track"><div class="rg-shipping-bar__fill" data-progress="${summary.freeShippingProgress}"></div></div>
        </div>

        <div class="rg-cart-layout">
          <form class="woocommerce-cart-form">
            <table class="shop_table shop_table_responsive cart woocommerce-cart-form__contents">
              <thead>
                <tr>
                  <th>Product &amp; Origin</th>
                  <th>Variant</th>
                  <th>Price</th>
                  <th>Quantity</th>
                  <th>Subtotal</th>
                  <th></th>
                </tr>
              </thead>
              <tbody>
                ${summary.items.map((item) => `
                  <tr class="woocommerce-cart-form__cart-item cart_item">
                    <td class="product-name" data-label="Product">
                      <div class="rg-cart-product-cell">
                        ${item.image
              ? `<img src = "${escHtml(item.image)}" alt = "${escHtml(item.name)}" width = "64" height = "80" /> `
              : `<span class= "rg-cart-thumb-fallback" > ${window.RG.ui.renderMediaPlaceholder(item, 'thumb')}</span> `}
                        <div>
                          <a href="product.html?id=${encodeURIComponent(item.productId)}"><strong>${escHtml(item.name)}</strong></a>
                          <div class="rg-text-sm">Origin: ${escHtml(item.region)} · ${escHtml(item.craft_type)}</div>
                          ${item.customNote ? `<div class="rg-text-sm">Custom note: ${escHtml(item.customNote)}</div>` : ''}
                        </div>
                      </div>
                    </td>
                    <td class="product-variant rg-text-sm" data-label="Variant">
                      <div>Size: <strong>${escHtml(item.size)}</strong></div>
                      <div>Colour: <strong>${escHtml(item.colour.replace(/\s*\(#[0-9A-Fa-f]{6}\)/, ''))}</strong></div>
                    </td>
                    <td class="product-price" data-label="Price">${fmt(item.price)}</td>
                    <td class="product-quantity" data-label="Qty">
                      <div class="quantity">
                        <button type="button" data-rg-cart-dec="${escHtml(item.key)}" aria-label="Decrease quantity for ${escHtml(item.name)}">−</button>
                        <input type="number" class="qty" value="${item.qty}" min="1" max="99" data-rg-cart-qty-input="${escHtml(item.key)}" aria-label="Quantity for ${escHtml(item.name)}" />
                        <button type="button" data-rg-cart-inc="${escHtml(item.key)}" aria-label="Increase quantity for ${escHtml(item.name)}">+</button>
                      </div>
                    </td>
                    <td class="product-subtotal" data-label="Subtotal"><strong>${fmt(item.price * item.qty)}</strong></td>
                    <td class="product-remove" data-label="Remove">
                      <button type="button" class="rg-btn rg-btn--outline rg-btn--sm" data-rg-cart-remove="${escHtml(item.key)}" aria-label="Remove ${escHtml(item.name)} from bag">Remove</button>
                    </td>
                  </tr>
                `).join('')}
              </tbody>
            </table>

            <div class="rg-cart-extras">
              <div class="rg-cart-extra-box">
                <label class="rg-flex-wrap">
                  <input type="checkbox" data-rg-giftwrap-toggle ${summary.giftWrap ? 'checked' : ''} />
                  <span>Add Heritage Gift Wrap &amp; Printed Origin Card (+PKR 300)</span>
                </label>
                <label for="rg-cart-order-note" class="screen-reader-text">Optional gift message or delivery instructions</label>
                <textarea id="rg-cart-order-note" class="rg-cart-note-input rg-mt-4" rows="2" placeholder="Optional gift message or delivery instructions...">${escHtml(summary.orderNote)}</textarea>
              </div>

              <div class="rg-cart-extra-box">
                <label for="rg-coupon-input" class="rg-mb-4">Promo code (try <code>THREADS10</code> or <code>WELCOME</code>)</label>
                <div class="rg-cart-coupon-row rg-mt-4">
                  <input type="text" id="rg-coupon-input" class="rg-cart-coupon-input" value="${escHtml(summary.couponCode)}" placeholder="Enter coupon code" />
                  <button type="button" class="rg-btn rg-btn--secondary rg-btn--sm" id="rg-apply-coupon-btn">Apply</button>
                </div>
                <p id="rg-coupon-feedback" aria-live="polite" class="rg-coupon-feedback ${summary.couponCode ? 'is-valid' : ''}">
                  ${summary.couponCode ? `Applied code: ${escHtml(summary.couponCode)}` : ''}
                </p>
              </div>
            </div>
          </form>

          <div class="cart_totals">
            <h2 class="rg-mb-4">Order Summary</h2>
            <div class="rg-stack-sm">
              <div class="rg-totals-row"><span>Subtotal (${summary.count} ${summary.count === 1 ? 'item' : 'items'})</span><strong>${fmt(summary.subtotal)}</strong></div>
              ${summary.discount > 0 ? `<div class="rg-totals-row"><span>Discount (${escHtml(summary.couponCode)})</span><strong>− ${fmt(summary.discount)}</strong></div>` : ''}
              ${summary.giftWrapCost > 0 ? `<div class="rg-totals-row"><span>Heritage Gift Wrap</span><strong>${fmt(summary.giftWrapCost)}</strong></div>` : ''}
              <div class="rg-totals-row"><span>Tracked Delivery</span><strong>${summary.delivery === 0 ? 'FREE' : fmt(summary.delivery)}</strong></div>
              <div class="rg-totals-row"><span>Est. delivery</span><strong class="rg-tabular">${escHtml(summary.estimatedDelivery)}</strong></div>
            </div>
            <div class="rg-totals-row rg-totals-row--grand">
              <span>Total</span>
              <span>${fmt(summary.total)}</span>
            </div>
            <div class="wc-proceed-to-checkout rg-mt-4">
              <a href="checkout.html" class="checkout-button button alt wc-forward rg-btn rg-btn--primary rg-w-full">
                Proceed to Checkout
              </a>
            </div>
          </div>
        </div>
      `);

      const fill = wrap.querySelector('.rg-shipping-bar__fill');
      if (fill) fill.style.width = `${summary.freeShippingProgress}%`;

      wrap.querySelectorAll('[data-rg-cart-qty-input]').forEach((qtyField) => {
        qtyField.addEventListener('change', () => {
          const k = qtyField.getAttribute('data-rg-cart-qty-input');
          const qty = Math.max(1, Math.min(99, Math.trunc(Number(qtyField.value)) || 1));
          window.RG.cart.updateQty(k, qty);
        });
      });

      const couponBtn = document.getElementById('rg-apply-coupon-btn');
      const couponInp = document.getElementById('rg-coupon-input');
      const couponFeedback = document.getElementById('rg-coupon-feedback');
      if (couponBtn && couponInp) {
        const applyCouponAction = () => {
          const res = window.RG.cart.applyCoupon(couponInp.value);
          if (couponFeedback) {
            couponFeedback.textContent = res.message || '';
            couponFeedback.className = `rg-coupon-feedback ${res.valid ? 'is-valid' : 'is-error'}`;
          }
          window.RG.ui.toast(res.message);
        };
        couponBtn.addEventListener('click', applyCouponAction);
        couponInp.addEventListener('keydown', (ev) => {
          if (ev.key === 'Enter') {
            ev.preventDefault();
            applyCouponAction();
          }
        });
      }

      const noteEl = document.getElementById('rg-cart-order-note');
      if (noteEl) {
        noteEl.addEventListener('change', () => window.RG.cart.setOrderNote(noteEl.value));
      }

      if (activeQtyKey) {
        const refocused = wrap.querySelector(`[data-rg-cart-qty-input="${CSS.escape(activeQtyKey)}"]`);
        if (refocused) refocused.focus();
      } else if (activeId) {
        const el = document.getElementById(activeId);
        if (el) el.focus();
      }
    },

    getSelectedCarrier() {
      const checked = document.querySelector('input[name="shipping_method"]:checked');
      return checked ? checked.value : 'leopards';
    },

    renderCheckoutSummary() {
      const box = document.getElementById('rg-checkout-order-review');
      if (!box) return;
      const summary = window.RG.cart.getSummary();
      const fmt = window.RG.data.formatPKR;
      const carrier = this.getSelectedCarrier();
      const city = document.getElementById('billing_city')?.value || '';
      const deliveryWindow = window.RG.cart.getEstimatedDeliveryWindow(carrier, city);
      const carrierName = { leopards: 'Leopards Courier', tcs: 'TCS Express', pakistan_post: 'Pakistan Post' }[carrier] || 'Leopards Courier';
      document.querySelectorAll('[data-estimate]').forEach(el => { el.textContent = 'Est. delivery ' + window.RG.cart.getEstimatedDeliveryWindow(el.dataset.estimate, city); });
      const submit = document.querySelector('#rg-checkout-form [type=submit]'); if (submit) submit.disabled = !summary.count;
      const checkoutFormEl = document.getElementById('rg-checkout-form');
      const emptyBanner = document.getElementById('rg-checkout-empty-banner');
      if (emptyBanner) emptyBanner.hidden = summary.count > 0;
      if (checkoutFormEl) checkoutFormEl.hidden = summary.count === 0;

      const windowBanner = document.getElementById('rg-checkout-delivery-window');
      if (windowBanner) {
        windowBanner.textContent = `Estimated arrival: ${deliveryWindow} via ${carrierName}.`;
      }

      const codInput = document.querySelector('input[name="payment_method"][value="cod"]');
      const mtoBanner = document.getElementById('rg-checkout-mto-notice');
      if (summary.hasMadeToOrder) {
        if (mtoBanner) mtoBanner.hidden = false;
        if (codInput) {
          codInput.disabled = true;
          if (codInput.checked) {
            const bankInput = document.querySelector('input[name="payment_method"][value="bacs"]');
            if (bankInput) bankInput.checked = true;
          }
        }
      } else {
        if (mtoBanner) mtoBanner.hidden = true;
        if (codInput) codInput.disabled = false;
      }

      if (summary.count === 0) {
        window.RG.render(box, `
          <div class="woocommerce-info">
            <span>Your shopping bag is currently empty. <a href="shop.html"><strong>Browse the collection</strong></a> to add pieces before checking out.</span>
          </div>
        `);
        return;
      }

      window.RG.render(box, `
        <div class="rg-stack-sm rg-mb-4">
          ${summary.items.map((i) => `
            <div class="rg-checkout-item">
              <span>${Number(i.qty) || 1} × ${escHtml(i.name)} <span class="rg-text-muted">(${escHtml(i.size)})</span></span>
              <strong class="rg-tabular">${fmt((Number(i.price) || 0) * (Number(i.qty) || 1))}</strong>
            </div>
          `).join('')}
        </div>
        <div class="rg-stack-sm">
          <div class="rg-totals-row"><span>Subtotal</span><span class="rg-tabular">${fmt(summary.subtotal)}</span></div>
          ${summary.discount > 0 ? `<div class="rg-totals-row"><span>Promo (${escHtml(summary.couponCode)})</span><strong class="rg-tabular">− ${fmt(summary.discount)}</strong></div>` : ''}
          ${summary.giftWrapCost > 0 ? `<div class="rg-totals-row"><span>Heritage Gift Wrap</span><span class="rg-tabular">${fmt(summary.giftWrapCost)}</span></div>` : ''}
          <div class="rg-totals-row"><span>Delivery (${carrierName})</span><strong class="rg-tabular">${summary.delivery === 0 ? 'FREE' : fmt(summary.delivery)}</strong></div>
          <div class="rg-totals-row"><span>Est. delivery</span><strong class="rg-tabular">${escHtml(deliveryWindow)}</strong></div>
          <div class="rg-totals-row rg-totals-row--grand">
            <span>Total Payable</span><span class="rg-tabular">${fmt(summary.total)}</span>
          </div>
        </div>
      `);
    },

    validateField(field, form) {
      if (!field || !field.name) return '';
      const val = String(field.value || '').trim();
      const errMap = {
        billing_full_name: { el: document.getElementById('rg-name-error'), msg: 'Enter your full name for delivery.' },
        billing_phone: { el: document.getElementById('rg-phone-error'), msg: 'Enter a valid Pakistani mobile number (03XX-XXXXXXX).' },
        billing_email: { el: document.getElementById('rg-email-error'), msg: 'Enter a valid email address or leave this optional field blank.' },
        billing_state: { el: document.getElementById('rg-state-error'), msg: 'Select your province or territory.' },
        billing_city: { el: document.getElementById('rg-city-error'), msg: 'Enter your delivery city.' },
        billing_address_1: { el: document.getElementById('rg-address-error'), msg: 'Enter your street, house number, or sector.' }
      };
      const entry = errMap[field.name];
      let errorMsg = '';

      if (field.name === 'billing_phone') {
        if (!PK_PHONE_RE.test(val)) errorMsg = entry.msg;
      } else if (field.name === 'billing_email') {
        if (val && !EMAIL_RE.test(val)) errorMsg = entry.msg;
      } else if (field.hasAttribute && field.hasAttribute('required') && !val) {
        errorMsg = entry ? entry.msg : 'This field is required.';
      } else if (form && form.querySelectorAll && field.name !== 'billing_email' && !val && ['billing_full_name', 'billing_state', 'billing_city', 'billing_address_1'].includes(field.name)) {
        errorMsg = entry ? entry.msg : 'This field is required.';
      }

      if (typeof field.setCustomValidity === 'function') field.setCustomValidity(errorMsg);
      if (errorMsg) {
        if (field.classList) field.classList.add('is-invalid');
        if (field.setAttribute) {
          field.setAttribute('aria-invalid', 'true');
          if (entry?.el?.id) field.setAttribute('aria-describedby', field.name === 'billing_phone' ? 'rg-phone-help rg-phone-error' : entry.el.id);
        }
        if (entry && entry.el) entry.el.textContent = errorMsg;
      } else {
        if (field.classList) field.classList.remove('is-invalid');
        if (field.removeAttribute) {
          field.removeAttribute('aria-invalid');
          if (field.name === 'billing_phone') field.setAttribute('aria-describedby', 'rg-phone-help rg-phone-error');
        }
        if (entry && entry.el) entry.el.textContent = '';
      }
      return errorMsg;
    },

    initCheckoutPage() {
      const form = document.getElementById('rg-checkout-form');
      if (!form || form.dataset && form.dataset.rgCheckoutBound === 'true') return;
      if (form.dataset) form.dataset.rgCheckoutBound = 'true';

      this.renderCheckoutSummary();

      form.elements.billing_city?.addEventListener?.('change', () => this.renderCheckoutSummary());
      form.elements.billing_city?.addEventListener?.('input', () => this.renderCheckoutSummary());
      const phoneEl = form.elements.billing_phone;
      if (phoneEl && typeof phoneEl.addEventListener === 'function') {
        phoneEl.addEventListener('input', () => {
          const oldVal = phoneEl.value;
          const caret = typeof phoneEl.selectionStart === 'number' ? phoneEl.selectionStart : oldVal.length;
          const digitsBefore = oldVal.slice(0, caret).replace(/\D/g, '').replace(/^(?:0092|92)(?=3)/, '0').length;
          const masked = formatPkPhoneMask(oldVal);
          if (oldVal !== masked) {
            phoneEl.value = masked;
            if (typeof phoneEl.setSelectionRange === 'function') {
              const nextCaret = mapDigitCaret(masked, digitsBefore);
              phoneEl.setSelectionRange(nextCaret, nextCaret);
            }
          }
        });
      }

      form.querySelectorAll('input[name="shipping_method"]').forEach((radio) => {
        radio.addEventListener('change', () => this.renderCheckoutSummary());
      });

      form.querySelectorAll('input, select').forEach((field) => {
        field.addEventListener('input', () => {
          if (field.classList.contains('is-invalid') || field.getAttribute('aria-invalid') === 'true') {
            this.validateField(field, form);
          } else if (typeof field.setCustomValidity === 'function') {
            field.setCustomValidity('');
          }
        });
        field.addEventListener('blur', () => {
          this.validateField(field, form);
        });
        field.addEventListener('change', () => {
          this.validateField(field, form);
        });
      });

      form.addEventListener('submit', (e) => {
        e.preventDefault();
        if (this._submitting) return;

        let valid = true;
        let firstInvalid = null;
        const errors = [];

        const fieldNames = ['billing_full_name', 'billing_phone', 'billing_email', 'billing_state', 'billing_city', 'billing_address_1'];
        fieldNames.forEach((fname) => {
          const field = form.elements[fname];
          if (!field) return;
          const msg = this.validateField(field, form);
          if (msg) {
            valid = false;
            errors.push({ id: field.id, msg });
            if (!firstInvalid) firstInvalid = field;
          }
        });

        const summaryBox = document.getElementById('rg-checkout-error-summary');
        if (!valid) {
          if (summaryBox) {
            summaryBox.hidden = false;
            window.RG.render(summaryBox, `
                  <div>
                    <strong>Please fix ${errors.length} ${errors.length === 1 ? 'field' : 'fields'} below before placing your order:</strong>
                    <ul>${errors.map((err) => `<li><a href="#${escHtml(err.id)}">${escHtml(err.msg)}</a></li>`).join('')}</ul>
                  </div>
                `);
          }
          if (firstInvalid && typeof firstInvalid.focus === 'function') {
            if (typeof firstInvalid.scrollIntoView === 'function') {
              firstInvalid.scrollIntoView({ behavior: 'smooth', block: 'center' });
            }
            firstInvalid.focus({ preventScroll: true });
          }
          window.RG.ui.toast('Please check the highlighted delivery fields.');
          return;
        }
        if (summaryBox) summaryBox.hidden = true;

        const summary = window.RG.cart.getSummary();
        summary.estimatedDelivery = window.RG.cart.getEstimatedDeliveryWindow(this.getSelectedCarrier(), form.elements.billing_city?.value || '');
        if (!summary.count || (summary.hasMadeToOrder && form.elements.payment_method.value === 'cod')) return;

        this._submitting = true;
        const submitBtn = document.getElementById('place_order');
        if (submitBtn) submitBtn.disabled = true;

        const orderNumber = 'RG-' + Math.floor(100000 + Math.random() * 900000);
        const order = {
          orderNumber,
          date: new Date().toISOString().slice(0, 10),
          status: 'Demo Order Recorded',
          customer: {
            name: String(form.elements.billing_full_name.value || '').trim().slice(0, 80),
            province: String(form.elements.billing_state.value || '').slice(0, 60),
            city: String(form.elements.billing_city.value || '').trim().slice(0, 60)
          },
          shippingMethod: this.getSelectedCarrier(),
          paymentMethod: form.elements.payment_method.value,
          summary
        };

        saveOrder(order);
        window.RG.cart.clear();
        window.location.href = `order-confirmation.html?order=${orderNumber}`;
      });
    },

    initOrderConfirmationPage() {
      const box = document.getElementById('rg-order-confirmation-box');
      if (!box) return;

      const orders = getOrders();
      const params = new URLSearchParams(window.location.search);
      const ordId = params.get('order');
      const fmt = window.RG.data.formatPKR;
      const cfg = window.RG.data.getConfig();

      let order = ordId ? orders.find((o) => o.orderNumber === ordId) : orders[0];
      let isSampleOrder = false;
      if (!order && ordId && ordId.toUpperCase() === 'RG-202647') {
        isSampleOrder = true;
        order = {
          orderNumber: 'RG-202647',
          date: '2026-10-18',
          status: 'Sample Prototype Order',
          customer: { name: 'Areeba Khan', province: 'Islamabad Capital Territory', city: 'Islamabad' },
          shippingMethod: 'leopards',
          paymentMethod: 'bacs',
          summary: {
            items: [
              { productId: 1, name: 'Traditional Gilgiti Cap', size: '56 cm (M)', region: 'Gilgit', price: 1800, qty: 1 },
              { productId: 6, name: 'Embroidered Wool Shawl', size: 'One size (100×220 cm)', region: 'Hunza', price: 5000, qty: 1 }
            ],
            total: 6800,
            estimatedDelivery: 'Sample 2–3 working days'
          }
        };
      }

      if (!order) {
        window.RG.render(box, `
            <div class="rg-cart-empty">
              <h2>${ordId ? `No receipt found for "${escHtml(ordId)}"` : 'No order receipt is available in this session.'}</h2>
              <p class="rg-text-muted rg-mb-6">Prototype checkout receipts are stored only for your current browser session.</p>
              <div class="rg-flex-wrap">
                <a href="shop.html" class="rg-btn rg-btn--primary">Browse the collection</a>
                <a href="account.html" class="rg-btn rg-btn--outline">Go to My Account</a>
              </div>
            </div>
          `);
        return;
      }

      const firstName = escHtml(String((order.customer && order.customer.name) || '').split(' ')[0] || 'Valued Customer');
      const courierLabel = {
        leopards: 'Leopards Courier',
        tcs: 'TCS Express',
        pakistan_post: 'Pakistan Post Registered Parcel'
      }[order.shippingMethod] || 'Leopards Courier';
      const payMethod = String(order.paymentMethod || 'cod').toLowerCase();
      const payLabels = {
        cod: 'Cash on Delivery (COD)',
        bacs: 'Raast / Bank Transfer (IBFT)',
        easypaisa: 'Easypaisa Mobile Wallet',
        jazzcash: 'JazzCash Mobile Wallet'
      };
      const payLabel = payLabels[payMethod] || payMethod.toUpperCase();
      const supportPhone = escHtml(cfg.supportPhone || '+92 340 8500976');
      const supportEmail = escHtml(cfg.supportEmail || 'care@regongches.store');

      let paymentInstructionsHtml = '';
      if (payMethod === 'bacs') {
        paymentInstructionsHtml = `
            <div class="rg-checkout-card rg-mb-6" id="rg-payment-instructions">
              <h2 class="rg-mb-4">Raast / Bank Transfer (IBFT) Next Steps</h2>
              <p>This static storefront prototype records your summary locally without taking a live payment. To arrange an actual Raast or IBFT transfer for Order <strong>${escHtml(order.orderNumber)}</strong> (${fmt(order.summary.total)}), quote this reference when messaging <strong>${supportPhone}</strong> on WhatsApp or writing to <strong>${supportEmail}</strong> for verified account details.</p>
            </div>
          `;
      } else if (payMethod === 'easypaisa' || payMethod === 'jazzcash') {
        paymentInstructionsHtml = `
            <div class="rg-checkout-card rg-mb-6" id="rg-payment-instructions">
              <h2 class="rg-mb-4">${escHtml(payLabel)} Next Steps</h2>
              <p>No automated wallet debit occurred in this prototype checkout. Quote reference <strong>${escHtml(order.orderNumber)}</strong> (${fmt(order.summary.total)}) via WhatsApp at <strong>${supportPhone}</strong> to confirm transfer details before sending funds.</p>
            </div>
          `;
      } else {
        paymentInstructionsHtml = `
            <div class="rg-checkout-card rg-mb-6" id="rg-payment-instructions">
              <h2 class="rg-mb-4">Cash on Delivery (COD) Summary</h2>
              <p>No advance online charge was taken. In live dispatch, ${fmt(order.summary.total)} is payable in cash to ${escHtml(courierLabel)} upon parcel arrival in ${escHtml(order.customer.city)}.</p>
            </div>
          `;
      }

      const waMsg = encodeURIComponent(`Assalam-o-Alaikum ReGongches! Order ref ${order.orderNumber} (${fmt(order.summary.total)}, ${payLabel}, ${courierLabel}) for ${order.customer.name} in ${order.customer.city}.`);

      window.RG.render(box, `
        <div class="woocommerce-message">
          <span><strong>${isSampleOrder ? `Sample Prototype Order ${escHtml(order.orderNumber)}.` : `Thank you, ${firstName}. Prototype order ${escHtml(order.orderNumber)} is recorded locally.`}</strong> No live charge or courier dispatch was triggered.</span>
          <button type="button" class="rg-btn rg-btn--outline rg-btn--sm no-print" data-rg-print-receipt="1">Print Receipt</button>
        </div>

        <div class="rg-grid rg-grid--4 rg-checkout-card rg-mb-6">
          <div><span class="rg-text-sm">Order Number</span><br><strong class="rg-tabular">${escHtml(order.orderNumber)}</strong></div>
          <div><span class="rg-text-sm">Date &amp; Status</span><br><strong class="rg-tabular">${escHtml(order.date)}</strong><br><span class="rg-text-sm">${escHtml(order.status || 'Demo Order Recorded')}</span></div>
          <div><span class="rg-text-sm">Destination &amp; Courier</span><br><strong>${escHtml(order.customer.city)}, ${escHtml(order.customer.province)}</strong><br><span class="rg-text-sm">${escHtml(courierLabel)}${order.summary && order.summary.estimatedDelivery ? ` · Est. ${escHtml(order.summary.estimatedDelivery)}` : ''}</span></div>
          <div><span class="rg-text-sm">Payment &amp; Total</span><br><strong class="rg-tabular">${escHtml(payLabel)} · ${fmt(order.summary.total)}</strong></div>
        </div>

        ${paymentInstructionsHtml}

        <div class="rg-checkout-card rg-mb-6">
          <h2 class="rg-mb-4">Items &amp; Origin Summary</h2>
          <div class="rg-stack-sm">
            ${order.summary.items.map((i) => `
              <div class="rg-checkout-item">
                <span><strong>${Number(i.qty) || 1} × ${escHtml(i.name)}</strong> (${escHtml(i.size)}) · Origin: ${escHtml(i.region || 'Gilgit-Baltistan')}</span>
                <strong class="rg-tabular">${fmt((Number(i.price) || 0) * (Number(i.qty) || 1))}</strong>
              </div>
            `).join('')}
          </div>
        </div>

        <div class="no-print rg-flex-wrap">
          <a href="https://wa.me/${encodeURIComponent(cfg.whatsappNumber)}?text=${waMsg}" target="_blank" rel="noopener noreferrer" class="rg-btn rg-btn--primary">
            Share Order via WhatsApp
          </a>
          <a href="account.html" class="rg-btn rg-btn--secondary">Track Order in My Account</a>
          <a href="shop.html" class="rg-btn rg-btn--outline">Continue Shopping</a>
        </div>
      `);
    },

    getSavedOrders() {
      return getOrders();
    }
  };

  window.RG = window.RG || {};
  window.RG.checkout = RGCheckout;
})(window, document);
