(() => {
  const heroVideo = document.querySelector('.opening video[data-src]');
  if (heroVideo) {
    const control = document.createElement('button');
    control.type = 'button';
    control.className = 'hero-motion-control';
    const syncVideoControl = () => {
      const action = heroVideo.paused ? 'Play' : 'Pause';
      control.textContent = `${action} film`;
      control.setAttribute('aria-label', `${action} background film`);
    };
    const startVideo = async () => {
      if (!heroVideo.hasAttribute('src')) heroVideo.src = heroVideo.dataset.src;
      heroVideo.hidden = false;
      control.disabled = true;
      control.setAttribute('aria-busy', 'true');
      try {
        await heroVideo.play();
        heroVideo.classList.add('is-ready');
      } catch (e) {
        heroVideo.hidden = true;
        heroVideo.classList.remove('is-ready');
        heroVideo.removeAttribute('src');
        heroVideo.load();
        syncVideoControl();
      } finally {
        control.disabled = false;
        control.removeAttribute('aria-busy');
      }
    };
    control.addEventListener('click', () => {
      if (heroVideo.paused) {
        startVideo();
      } else {
        heroVideo.pause();
      }
    });
    heroVideo.addEventListener('play', syncVideoControl);
    heroVideo.addEventListener('pause', syncVideoControl);
    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const respectMotion = () => {
      if (motion.matches) {
        heroVideo.pause();
      }
      syncVideoControl();
    };
    motion.addEventListener('change', respectMotion);
    heroVideo.closest('.opening').append(control);
    respectMotion();
    if (!motion.matches) startVideo();
  }
  const menu = document.getElementById('shop-links');
  const trigger = document.getElementById('shop-menu-trigger');
    if (menu && trigger) {
      const nativePopup = typeof menu.showPopover === 'function';
      const nativeAnchor = typeof CSS !== 'undefined' && typeof CSS.supports === 'function' && CSS.supports('position-anchor', '--shop');
      if (nativePopup) { menu.setAttribute('popover', 'auto'); menu.hidden = false; }

      const expanded = () => nativePopup ? menu.matches(':popover-open') : !menu.hidden;
      const sync = () => trigger.setAttribute('aria-expanded', String(expanded()));

      function positionFallback() {
        if (!nativePopup || nativeAnchor || !expanded()) return;
        const r = trigger.getBoundingClientRect();
        const menuW = Math.max(240, menu.offsetWidth || 240);
        const left = Math.max(16, Math.min(window.innerWidth - menuW - 16, r.left));
        const top = Math.min(window.innerHeight - 60, r.bottom + 6);
        menu.style.left = `${Math.round(left)}px`;
        menu.style.top = `${Math.round(top)}px`;
      }

      function openMenu() {
        if (expanded()) return;
        if (nativePopup) {
          menu.showPopover();
          positionFallback();
        } else {
          menu.hidden = false;
        }
        sync();
      }

      function closeMenu(restoreFocus) {
        if (!expanded()) return;
        if (nativePopup) menu.hidePopover();
        else menu.hidden = true;
        sync();
        if (restoreFocus) trigger.focus({ preventScroll: true });
      }

      trigger.addEventListener('click', () => {
        if (expanded()) closeMenu(false);
        else openMenu();
      });

      menu.addEventListener('toggle', () => {
        sync();
        if (expanded()) positionFallback();
      });

      window.addEventListener('resize', positionFallback, { passive: true });
      window.addEventListener('scroll', positionFallback, { passive: true });

      document.addEventListener('click', (event) => {
        if (!event.target.closest('.shop-disclosure') && !menu.contains(event.target)) {
          closeMenu(false);
        }
      });

      document.addEventListener('keydown', (event) => {
        if (event.key === 'Escape' && expanded()) {
          event.preventDefault();
          closeMenu(true);
        }
      });

      document.addEventListener('focusin', (event) => {
        if (expanded() && !event.target.closest('.shop-disclosure') && !menu.contains(event.target)) {
          closeMenu(false);
        }
      });
    }

    const sidebar = document.getElementById('rg-filter-drawer');
    if (sidebar) {
      const anchor = document.createComment('Filters on wide screens');
      sidebar.before(anchor);
      const dialog = document.createElement('dialog');
      dialog.id = 'filter-dialog';
      dialog.className = 'filter-sheet';
      dialog.setAttribute('aria-label', 'Filter products');
      dialog.setAttribute('closedby', 'any');
      const triggers = document.querySelectorAll('[data-rg-open-drawer="rg-filter-drawer"]');
      const close = sidebar.querySelector('[data-rg-close-overlays]');
      const syncExpanded = () => {
        triggers.forEach((button) => button.setAttribute('aria-expanded', String(dialog.open)));
      };
      triggers.forEach((button) => {
        button.setAttribute('aria-controls', dialog.id);
        button.setAttribute('aria-haspopup', 'dialog');
        button.addEventListener('click', (event) => {
          if (!mobile.matches || dialog.open) return;
          event.stopPropagation();
          if (typeof dialog.showModal === 'function') {
            dialog.showModal();
          } else {
            window.RG?.ui?.openModal(dialog.id, button);
          }
          if (!dialog.open) return;
          syncExpanded();
          document.documentElement.classList.add('has-open-dialog');
          close?.focus();
        });
      });
      close?.addEventListener('click', (event) => {
        if (!dialog.open || typeof dialog.close !== 'function') return;
        event.stopPropagation();
        dialog.close();
      });
      dialog.addEventListener('close', syncExpanded);
      syncExpanded();
      document.body.append(dialog);
      const mobile = matchMedia('(max-width: 900px)');
      function arrange() {
        const wasOpen = dialog.open;
        if (wasOpen) {
          if (typeof dialog.close === 'function') dialog.close();
          else window.RG?.ui?.closeModal(dialog.id);
        }
        if (mobile.matches) dialog.append(sidebar);
        else anchor.after(sidebar);
        if (wasOpen && !mobile.matches) {
          requestAnimationFrame(() => {
            const firstFilter = sidebar.querySelector('select, input, button');
            if (firstFilter) firstFilter.focus({ preventScroll: true });
          });
        }
      }
      arrange();
      mobile.addEventListener('change', arrange);
    }

      document.querySelectorAll('dialog').forEach((dialog) => {
        dialog.addEventListener('close', () => {
          if (dialog.open) return;
          dialog.classList.remove('is-open');
          dialog.querySelectorAll('video').forEach((v) => v.pause());
          if (window.RG?.ui && typeof window.RG.ui._onDialogClosed === 'function') {
            window.RG.ui._onDialogClosed(dialog);
          } else {
            document.documentElement.classList.toggle('has-open-dialog', !!document.querySelector('dialog[open]'));
          }
        });

          dialog.addEventListener('click', (event) => {
            if (event.target !== dialog || event.detail === 0) return;
            const r = dialog.getBoundingClientRect();
            if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) {
              if (window.RG?.ui) window.RG.ui.closeModal(dialog.id);
              else if (dialog.close) dialog.close();
            }
          });
        });

      const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)');
      if (reducedMotion && reducedMotion.matches) {
        document.querySelectorAll('video[autoplay]').forEach((v) => {
          v.removeAttribute('autoplay');
          v.pause();
        });
      }
      })();
