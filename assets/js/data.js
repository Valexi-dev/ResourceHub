/* ==========================================================================
   data.js — 资源数据加载、校验与缓存
   ========================================================================== */

(function (global) {
  'use strict';

  var VRH = (global.VRH = global.VRH || {});
  var utils = VRH.utils;

  var DATA_PATH = 'data/resources.json';
  var ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
  var DEFAULT_CATEGORY = '未分类';
  var DEFAULT_DOWNLOAD_PLATFORM = '外部网盘';
  var DOWNLOAD_LINK_KEYS = ['xunlei', 'quark', 'uc', 'baidu'];

  var cache = null;
  var inflight = null;

  /**
   * 数据异常类型：
   * network — 网络请求失败
   * http    — HTTP 状态码异常（404 / 500 等）
   * parse   — 返回内容不是合法 JSON
   * shape   — JSON 结构不符合约定
   * invalid — 结构正确但没有任何可用条目
   */
  function DataError(message, kind, cause) {
    this.name = 'DataError';
    this.message = message;
    this.kind = kind || 'unknown';
    this.cause = cause || null;
  }
  DataError.prototype = Object.create(Error.prototype);
  DataError.prototype.constructor = DataError;

  function toText(value, maxLength) {
    if (typeof value === 'number' || typeof value === 'boolean') {
      return String(value);
    }
    if (typeof value !== 'string') {
      return '';
    }
    return value.trim().slice(0, maxLength || 4000);
  }

  function toTextList(value, maxItems, maxLength) {
    if (!Array.isArray(value)) {
      return [];
    }
    var list = [];
    value.forEach(function (item) {
      var text = toText(item, maxLength || 600);
      if (text) {
        list.push(text);
      }
    });
    return list.slice(0, maxItems || 40);
  }

  function normalizeResource(raw) {
    if (!raw || typeof raw !== 'object' || Array.isArray(raw)) {
      return null;
    }

    var id = toText(raw.id, 64);
    if (!ID_PATTERN.test(id)) {
      return null;
    }

    var name = toText(raw.name, 120);
    if (!name) {
      return null;
    }

    var downloadRaw =
      raw.download && typeof raw.download === 'object' && !Array.isArray(raw.download)
        ? raw.download
        : {};
    var downloadLinksRaw =
      downloadRaw.links &&
      typeof downloadRaw.links === 'object' &&
      !Array.isArray(downloadRaw.links)
        ? downloadRaw.links
        : {};
    var downloadLinks = {};
    DOWNLOAD_LINK_KEYS.forEach(function (key) {
      downloadLinks[key] = toText(downloadLinksRaw[key], 1000);
    });
    if (!downloadLinks.baidu) {
      downloadLinks.baidu = toText(downloadRaw.url, 1000);
    }

    return {
      id: id,
      name: name,
      category: toText(raw.category, 40) || DEFAULT_CATEGORY,
      cover: toText(raw.cover, 500),
      version: toText(raw.version, 40),
      updateTime: utils.formatDate(toText(raw.updateTime, 24)),
      platform: toText(raw.platform, 60),
      language: toText(raw.language, 40),
      fileSize: toText(raw.fileSize, 40),
      description: toText(raw.description, 3000) || '这个资源暂时还没有填写介绍。',
      download: {
        platform: toText(downloadRaw.platform, 60) || DEFAULT_DOWNLOAD_PLATFORM,
        url: toText(downloadRaw.url, 1000),
        links: downloadLinks,
        password: toText(downloadRaw.password, 40),
        instructions: toText(downloadRaw.instructions, 600)
      },
      changelog: toTextList(raw.changelog, 40, 600),
      notes: toTextList(raw.notes, 40, 600),
      disclaimer: toText(raw.disclaimer, 1200)
    };
  }

  function normalizePayload(json) {
    if (!json || typeof json !== 'object' || Array.isArray(json) || !Array.isArray(json.resources)) {
      throw new DataError('资源数据结构异常：缺少 resources 数组。', 'shape');
    }

    var seen = Object.create(null);
    var resources = [];

    json.resources.forEach(function (item, index) {
      var resource = normalizeResource(item);
      if (!resource) {
        global.console.warn(
          '[ResourceHub] 已跳过第 ' + (index + 1) + ' 条无效资源（id 或 name 缺失/格式不正确）。'
        );
        return;
      }
      if (seen[resource.id]) {
        global.console.warn('[ResourceHub] 已跳过重复的资源 ID：' + resource.id);
        return;
      }
      seen[resource.id] = true;
      resources.push(resource);
    });

    if (json.resources.length > 0 && resources.length === 0) {
      throw new DataError('资源数据中没有可用条目，请检查 id 与 name 字段。', 'invalid');
    }

    return {
      resources: resources,
      loadedAt: Date.now()
    };
  }

  function requestData() {
    if (typeof global.fetch !== 'function') {
      return Promise.reject(
        new DataError(
          '当前浏览器版本过低，无法加载资源数据，请升级系统或使用最新版浏览器。',
          'unsupported'
        )
      );
    }

    return global
      .fetch(DATA_PATH, { cache: 'no-cache', credentials: 'same-origin' })
      .catch(function (error) {
        throw new DataError('无法获取资源数据，请检查网络连接后重试。', 'network', error);
      })
      .then(function (response) {
        if (!response.ok) {
          throw new DataError(
            '资源数据加载失败（HTTP ' + response.status + '）。',
            'http',
            response
          );
        }
        return response.text();
      })
      .then(function (text) {
        try {
          return JSON.parse(text);
        } catch (error) {
          throw new DataError('资源数据格式异常，JSON 无法解析。', 'parse', error);
        }
      })
      .then(normalizePayload);
  }

  /**
   * 加载资源数据。默认使用内存缓存，避免重复请求。
   * force = true 时跳过缓存，用于“重试”按钮。
   */
  function loadResources(options) {
    var force = !!(options && options.force);

    if (cache && !force) {
      return Promise.resolve(cache);
    }

    if (inflight) {
      return inflight;
    }

    inflight = requestData().then(
      function (payload) {
        cache = payload;
        inflight = null;
        return payload;
      },
      function (error) {
        cache = null;
        inflight = null;
        if (!(error instanceof DataError)) {
          throw new DataError('资源数据加载出现未知错误。', 'unknown', error);
        }
        throw error;
      }
    );

    return inflight;
  }

  function findResource(resources, id) {
    var target = String(id || '').trim();
    if (!target) {
      return null;
    }
    for (var i = 0; i < resources.length; i += 1) {
      if (resources[i].id === target) {
        return resources[i];
      }
    }
    // 容错：允许大小写不一致的链接
    var lower = target.toLowerCase();
    for (var j = 0; j < resources.length; j += 1) {
      if (resources[j].id.toLowerCase() === lower) {
        return resources[j];
      }
    }
    return null;
  }

  function getCategories(resources) {
    var list = [];
    var seen = Object.create(null);
    resources.forEach(function (resource) {
      if (!seen[resource.category]) {
        seen[resource.category] = true;
        list.push(resource.category);
      }
    });
    return list;
  }

  function invalidate() {
    cache = null;
  }

  VRH.data = {
    DATA_PATH: DATA_PATH,
    DataError: DataError,
    loadResources: loadResources,
    findResource: findResource,
    getCategories: getCategories,
    invalidate: invalidate
  };
})(window);
