/* ==========================================================================
   utils.js — 通用工具（无框架、无依赖）
   ========================================================================== */

(function (global) {
  'use strict';

  var VRH = (global.VRH = global.VRH || {});

  var SITE_NAME = 'Valexi Resource Hub';

  /* ------------------------------------------------------------------------
     DOM 构建：只接受文本节点 / 元素节点，不支持 HTML 字符串，避免 XSS
     ------------------------------------------------------------------------ */

  function appendChildren(node, children) {
    for (var i = 0; i < children.length; i += 1) {
      var child = children[i];
      if (child === null || child === undefined || child === false || child === true) {
        continue;
      }
      if (Array.isArray(child)) {
        appendChildren(node, child);
      } else if (child instanceof global.Node) {
        node.appendChild(child);
      } else {
        node.appendChild(global.document.createTextNode(String(child)));
      }
    }
  }

  /**
   * el('div', { class: 'x', attrs: { role: 'note' }, on: { click: fn } }, ...children)
   * 特殊键：class / text / dataset / attrs / on；其余键按属性写入。
   */
  function el(tag, props) {
    var node = global.document.createElement(tag);
    var children = Array.prototype.slice.call(arguments, 2);

    if (props && typeof props === 'object') {
      Object.keys(props).forEach(function (key) {
        var value = props[key];
        if (value === null || value === undefined || value === false) {
          return;
        }
        if (key === 'class') {
          node.className = String(value);
        } else if (key === 'text') {
          node.textContent = String(value);
        } else if (key === 'dataset') {
          Object.keys(value).forEach(function (dataKey) {
            node.dataset[dataKey] = String(value[dataKey]);
          });
        } else if (key === 'attrs') {
          Object.keys(value).forEach(function (attrKey) {
            var attrValue = value[attrKey];
            if (attrValue === null || attrValue === undefined || attrValue === false) {
              return;
            }
            node.setAttribute(attrKey, attrValue === true ? '' : String(attrValue));
          });
        } else if (key === 'on') {
          Object.keys(value).forEach(function (eventName) {
            if (typeof value[eventName] === 'function') {
              node.addEventListener(eventName, value[eventName]);
            }
          });
        } else {
          node.setAttribute(key, value === true ? '' : String(value));
        }
      });
    }

    appendChildren(node, children);
    return node;
  }

  /* ------------------------------------------------------------------------
     URL 安全校验
     ------------------------------------------------------------------------ */

  /**
   * 将任意字符串解析为 http/https 链接。
   * 相对路径会基于当前页面地址解析，因此兼容 GitHub Pages 子路径。
   * 非法协议（javascript:、data:、vbscript: 等）一律返回 null。
   */
  function toHttpUrl(raw, base) {
    if (typeof raw !== 'string') {
      return null;
    }
    var value = raw.trim();
    if (!value) {
      return null;
    }
    try {
      var url = new global.URL(value, base || global.document.baseURI);
      if (url.protocol !== 'http:' && url.protocol !== 'https:') {
        return null;
      }
      return url.href;
    } catch (error) {
      return null;
    }
  }

  function getHostname(url) {
    try {
      return new global.URL(url).hostname;
    } catch (error) {
      return '';
    }
  }

  /* ------------------------------------------------------------------------
     文本处理
     ------------------------------------------------------------------------ */

  function formatDate(raw) {
    if (!raw) {
      return '';
    }
    var text = String(raw).trim();
    var match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
    if (!match) {
      return text.slice(0, 24);
    }
    return match[1] + '.' + match[2] + '.' + match[3];
  }

  function truncate(text, maxLength) {
    var value = String(text || '').replace(/\s+/g, ' ').trim();
    if (value.length <= maxLength) {
      return value;
    }
    return value.slice(0, Math.max(0, maxLength - 1)).replace(/\s+$/, '') + '…';
  }

  function debounce(fn, wait) {
    var timer = null;
    return function debounced() {
      var args = arguments;
      var context = this;
      if (timer) {
        global.clearTimeout(timer);
      }
      timer = global.setTimeout(function () {
        timer = null;
        fn.apply(context, args);
      }, wait);
    };
  }

  /* ------------------------------------------------------------------------
     剪贴板
     ------------------------------------------------------------------------ */

  function copyWithExecCommand(text) {
    var textarea = global.document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', 'readonly');
    textarea.setAttribute('aria-hidden', 'true');
    textarea.style.position = 'fixed';
    textarea.style.top = '0';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    global.document.body.appendChild(textarea);

    try {
      textarea.focus();
      textarea.select();
      textarea.setSelectionRange(0, textarea.value.length);
      return global.document.execCommand('copy');
    } catch (error) {
      return false;
    } finally {
      global.document.body.removeChild(textarea);
    }
  }

  /**
   * 复制文本：优先 Clipboard API，失败后回退到 execCommand（兼容旧版内置浏览器）。
   * 返回 Promise<boolean>，调用方负责 Toast 与手动复制提示。
   */
  function copyText(text) {
    var value = String(text || '');
    if (!value) {
      return Promise.resolve(false);
    }

    var clipboard = global.navigator && global.navigator.clipboard;
    if (clipboard && typeof clipboard.writeText === 'function' && global.isSecureContext) {
      return clipboard.writeText(value).then(
        function () {
          return true;
        },
        function () {
          return copyWithExecCommand(value);
        }
      );
    }

    return Promise.resolve(copyWithExecCommand(value));
  }

  /** 选中元素文本，便于用户手动长按复制（复制失败时的兜底） */
  function selectElementText(node) {
    if (!node) {
      return false;
    }
    try {
      var selection = global.getSelection();
      if (!selection) {
        return false;
      }
      var range = global.document.createRange();
      range.selectNodeContents(node);
      selection.removeAllRanges();
      selection.addRange(range);
      return true;
    } catch (error) {
      return false;
    }
  }

  /* ------------------------------------------------------------------------
     页面 Meta / SEO
     ------------------------------------------------------------------------ */

  function setMetaContent(selector, value) {
    if (!value) {
      return;
    }
    var node = global.document.querySelector(selector);
    if (node) {
      node.setAttribute('content', value);
    }
  }

  function setPageMeta(options) {
    var settings = options || {};
    var title = settings.title || SITE_NAME;
    var description = settings.description || '';
    var image = settings.image || '';

    global.document.title = title;
    setMetaContent('meta[name="description"]', description);
    setMetaContent('meta[property="og:title"]', title);
    setMetaContent('meta[property="og:description"]', description);
    setMetaContent('meta[property="og:url"]', global.location.href);
    if (image) {
      setMetaContent('meta[property="og:image"]', image);
    }
  }

  function scrollToTop() {
    try {
      global.scrollTo({ top: 0, left: 0, behavior: 'auto' });
    } catch (error) {
      global.scrollTo(0, 0);
    }
  }

  VRH.utils = {
    SITE_NAME: SITE_NAME,
    el: el,
    toHttpUrl: toHttpUrl,
    getHostname: getHostname,
    formatDate: formatDate,
    truncate: truncate,
    debounce: debounce,
    copyText: copyText,
    selectElementText: selectElementText,
    setPageMeta: setPageMeta,
    scrollToTop: scrollToTop
  };
})(window);
