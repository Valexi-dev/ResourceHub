/* ==========================================================================
   router.js — URL 参数识别与视图调度
   ========================================================================== */

(function (global) {
  'use strict';

  var VRH = (global.VRH = global.VRH || {});
  var utils = VRH.utils;

  var renderToken = 0;
  var started = false;

  function parseRoute() {
    var id = '';
    try {
      id = (new global.URLSearchParams(global.location.search).get('id') || '').trim();
    } catch (error) {
      id = '';
    }
    if (id) {
      return { name: 'detail', id: id };
    }
    return { name: 'home' };
  }

  function retry() {
    VRH.data.invalidate();
    handleRoute();
  }

  function handleRoute() {
    var route = parseRoute();
    var token = (renderToken += 1);

    VRH.resource.renderLoading();

    Promise.resolve()
      .then(function () {
        return VRH.data.loadResources();
      })
      .then(function (payload) {
        if (token !== renderToken) {
          return;
        }

        if (route.name === 'home') {
          VRH.resource.renderHome(payload.resources);
          return;
        }

        var resource = VRH.data.findResource(payload.resources, route.id);
        if (resource) {
          VRH.resource.renderDetail(resource);
        } else {
          VRH.resource.renderNotFound(route.id);
        }
      })
      .catch(function (error) {
        if (token !== renderToken) {
          return;
        }
        global.console.error('[ResourceHub] 资源数据加载失败：', error);
        VRH.resource.renderDataError(error, retry);
      });
  }

  function onClick(event) {
    if (
      event.defaultPrevented ||
      event.button !== 0 ||
      event.metaKey ||
      event.ctrlKey ||
      event.shiftKey ||
      event.altKey
    ) {
      return;
    }

    var target = event.target;
    if (!target || typeof target.closest !== 'function') {
      return;
    }

    var link = target.closest('a[data-route]');
    if (!link) {
      return;
    }
    if (link.target && link.target !== '_self') {
      return;
    }
    if (link.hasAttribute('download')) {
      return;
    }

    var url;
    try {
      url = new global.URL(link.href, global.location.href);
    } catch (error) {
      return;
    }
    if (url.origin !== global.location.origin) {
      return;
    }

    event.preventDefault();

    var current =
      global.location.pathname + global.location.search + global.location.hash;
    var next = url.pathname + url.search + url.hash;

    if (next === current) {
      utils.scrollToTop();
      return;
    }

    try {
      global.history.pushState({ resourceHub: true }, '', next);
    } catch (error) {
      global.location.href = link.href;
      return;
    }

    handleRoute();
  }

  function init() {
    if (started) {
      return;
    }
    started = true;

    global.document.addEventListener('click', onClick);

    global.addEventListener('popstate', function () {
      handleRoute();
    });

    // 内置浏览器 / 移动端从缓存恢复页面时重新校验资源
    global.addEventListener('pageshow', function (event) {
      if (event.persisted) {
        handleRoute();
      }
    });

    handleRoute();
  }

  VRH.router = {
    init: init,
    parseRoute: parseRoute,
    handleRoute: handleRoute
  };
})(window);
