
(function installWmkClickMotion_() {
  if (window.__WMK_CLICK_MOTION_INSTALLED__) return;
  window.__WMK_CLICK_MOTION_INSTALLED__ = true;

  const reducedMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (reducedMotion) return;

  document.addEventListener('pointerdown', function (event) {
    if (event.button !== 0) return;
    const control = event.target && event.target.closest
      ? event.target.closest('button:not(:disabled), a[href], [role="button"]')
      : null;
    if (!control || control.getAttribute('aria-disabled') === 'true' || control.hasAttribute('data-no-ripple')) return;

    const rect = control.getBoundingClientRect();
    if (!rect.width || !rect.height) return;

    const diameter = Math.max(rect.width, rect.height) * 1.55;
    const ripple = document.createElement('span');
    ripple.className = 'wmk-click-ripple';
    ripple.setAttribute('aria-hidden', 'true');
    ripple.style.width = diameter + 'px';
    ripple.style.height = diameter + 'px';
    ripple.style.left = (event.clientX - rect.left - diameter / 2) + 'px';
    ripple.style.top = (event.clientY - rect.top - diameter / 2) + 'px';

    const computed = window.getComputedStyle(control);
    if (computed.position === 'static') control.style.position = 'relative';
    if (computed.overflow === 'visible') control.style.overflow = 'hidden';
    control.appendChild(ripple);
    ripple.addEventListener('animationend', function () { ripple.remove(); }, { once: true });
  }, { passive: true });
})();

(async function startWmkSarabanApp_() {
  if (window.OFFICIAL_DOC_APP_STARTED || window.__WMK_BOOTSTRAPPING__) return;
  window.__WMK_BOOTSTRAPPING__ = true;
  try {
    const ready = window.__WMK_MODULE_READY__ || {};
    const requiredModules = ['core','auth','dashboard','documents','acknowledgement','notifications','pdf-editor','settings'];
    const missingModules = requiredModules.filter((name) => ready[name] !== true);
    if (missingModules.length) {
      throw new Error('โหลดโมดูลไม่ครบ: ' + missingModules.join(', ') + '. กรุณาตรวจสอบ GitHub Pages แล้วโหลดหน้าเว็บใหม่');
    }
    if (typeof bootstrap !== 'function') {
      throw new Error('ไม่พบฟังก์ชันเริ่มต้นระบบ กรุณาโหลดหน้าเว็บใหม่อีกครั้ง');
    }
    await bootstrap();
    window.OFFICIAL_DOC_APP_STARTED = true;
    window.OFFICIAL_DOC_BOOT_ERROR = null;
  } catch (err) {
    const message = err && err.message ? err.message : String(err || 'ไม่สามารถเริ่มต้นระบบได้');
    window.OFFICIAL_DOC_BOOT_ERROR = message;
    console.error('[WMK] Startup failed:', err);
    const rootEl = document.getElementById('app-root');
    if (rootEl && !document.getElementById('wmk-boot-error-card')) {
      rootEl.innerHTML = '<div id="wmk-boot-error-card" style="min-height:100vh;display:grid;place-items:center;padding:20px;background:#FFF8E9;font-family:Sarabun,Noto Sans Thai,sans-serif">'
        + '<div style="max-width:560px;width:100%;background:#FFFCF8;border:1px solid #EADFD5;border-top:4px solid #A84B55;border-radius:18px;padding:26px;box-shadow:0 16px 40px rgba(64,53,54,.10)">'
        + '<h1 style="margin:0 0 8px;color:#A84B55;font-size:22px;font-weight:700">ไม่สามารถเปิดระบบได้</h1>'
        + '<p style="margin:0 0 16px;color:#403536;line-height:1.65">' + String(message).replace(/</g, '&lt;') + '</p>'
        + '<button type="button" onclick="location.reload()" style="border:0;border-radius:10px;padding:11px 18px;background:#A84B55;color:#FFFCF8;font-weight:700;cursor:pointer">โหลดหน้าเว็บใหม่</button>'
        + '</div></div>';
    }
  } finally {
    window.__WMK_BOOTSTRAPPING__ = false;
  }
})();
;window.__WMK_MODULE_READY__ = window.__WMK_MODULE_READY__ || Object.create(null); window.__WMK_MODULE_READY__.app = true;
