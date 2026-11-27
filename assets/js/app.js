/* ==========================================================================
   app.js — 应用入口
   ========================================================================== */

(function (global) {
  'use strict';

  var VRH = (global.VRH = global.VRH || {});

  function setFooterYear() {
    var yearNode = global.document.getElementById('footer-year');
    if (yearNode) {
      yearNode.textContent = String(new Date().getFullYear());
    }
  }

  function addGlobalErrorHints() {
    global.addEventListener('unhandledrejection', function (event) {
      var reason = event.reason;
      global.console.error('[ResourceHub] 未处理的异步错误：', reason);
    });

    global.addEventListener('error', function (event) {
      if (event && event.message) {
        global.console.error('[ResourceHub] 页面脚本错误：', event.message);
      }
    });
  }

  function boot() {
    var app = global.document.getElementById('app');
    if (!app) {
      return;
    }

    VRH.resource.init(app);
    setFooterYear();
    addGlobalErrorHints();
    VRH.router.init();
  }

  if (global.document.readyState === 'loading') {
    global.document.addEventListener('DOMContentLoaded', boot);
  } else {
    boot();
  }
})(window);
