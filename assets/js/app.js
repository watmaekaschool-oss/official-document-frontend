
// Batch 1: CSS-only feedback replaces layout-reading DOM ripple effects.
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
      rootEl.innerHTML = '<div id="wmk-boot-error-card" style="min-height:100vh;display:grid;place-items:center;padding:20px;background:#F7F7F5;font-family:Sarabun,Noto Sans Thai,sans-serif">'
        + '<div style="max-width:560px;width:100%;background:#FFFFFF;border:1px solid #E7E7E9;border-top:4px solid #E31837;border-radius:18px;padding:26px;box-shadow:0 16px 40px rgba(64,53,54,.10)">'
        + '<h1 style="margin:0 0 8px;color:#E31837;font-size:22px;font-weight:700">ไม่สามารถเปิดระบบได้</h1>'
        + '<p style="margin:0 0 16px;color:#202124;line-height:1.65">' + String(message).replace(/</g, '&lt;') + '</p>'
        + '<button type="button" onclick="location.reload()" style="border:0;border-radius:10px;padding:11px 18px;background:#E31837;color:#FFFFFF;font-weight:700;cursor:pointer">โหลดหน้าเว็บใหม่</button>'
        + '</div></div>';
    }
  } finally {
    window.__WMK_BOOTSTRAPPING__ = false;
  }
})();
;window.__WMK_MODULE_READY__ = window.__WMK_MODULE_READY__ || Object.create(null); window.__WMK_MODULE_READY__.app = true;
