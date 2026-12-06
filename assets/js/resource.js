/* ==========================================================================
   resource.js — 页面视图（首页 / 详情 / 异常状态）与交互
   ========================================================================== */

(function (global) {
  'use strict';

  var VRH = (global.VRH = global.VRH || {});
  var utils = VRH.utils;
  var el = utils.el;

  var DEFAULT_COVER = 'assets/images/default-cover.jpg';
  var DOWNLOAD_PLATFORMS = [
    {
      key: 'xunlei',
      name: '迅雷云盘',
      className: 'download-link--xunlei',
      icon: 'assets/images/pan-xunlei.svg'
    },
    {
      key: 'quark',
      name: '夸克网盘',
      className: 'download-link--quark',
      icon: 'assets/images/pan-quark.svg'
    },
    {
      key: 'uc',
      name: 'UC网盘',
      className: 'download-link--uc',
      icon: 'assets/images/pan-uc.svg'
    },
    {
      key: 'baidu',
      name: '百度网盘',
      className: 'download-link--baidu',
      icon: 'assets/images/pan-baidu.svg'
    }
  ];
  var container = null;
  var stickyObserver = null;
  var viewState = { query: '', category: 'all' };
  var copyTimer = null;

  function init(root) {
    container = root;
  }

  /* ------------------------------------------------------------------------
     通用 DOM 辅助
     ------------------------------------------------------------------------ */

  function fill(node, children) {
    while (node.firstChild) {
      node.removeChild(node.firstChild);
    }
    var fragment = global.document.createDocumentFragment();
    children.forEach(function (child) {
      if (child) {
        fragment.appendChild(child);
      }
    });
    node.appendChild(fragment);
  }

  function setBusy(isBusy) {
    if (container) {
      container.setAttribute('aria-busy', isBusy ? 'true' : 'false');
    }
  }

  function resetPageState() {
    if (stickyObserver) {
      stickyObserver.disconnect();
      stickyObserver = null;
    }
    global.document.body.classList.remove('has-sticky-download');
  }

  function mount(node) {
    if (!container) {
      return;
    }
    fill(container, [node]);
    setBusy(false);
  }

  /* ------------------------------------------------------------------------
     Toast
     ------------------------------------------------------------------------ */

  function showToast(message, type) {
    var region = global.document.getElementById('toast-region');
    if (!region) {
      return;
    }

    while (region.childNodes.length >= 3) {
      region.removeChild(region.firstChild);
    }

    var toast = el(
      'div',
      { class: 'toast' + (type ? ' toast--' + type : '') },
      el('span', { class: 'toast__dot', attrs: { 'aria-hidden': 'true' } }),
      el('span', { text: message })
    );

    region.appendChild(toast);

    global.setTimeout(function () {
      toast.classList.add('is-leaving');
      global.setTimeout(function () {
        if (toast.parentNode) {
          toast.parentNode.removeChild(toast);
        }
      }, 220);
    }, 2600);
  }

  /* ------------------------------------------------------------------------
     封面
     ------------------------------------------------------------------------ */

  function createCover(resource, options) {
    var settings = options || {};
    var wrap = el('div', { class: settings.className || 'cover' });
    var fallback = utils.toHttpUrl(DEFAULT_COVER);
    var source = utils.toHttpUrl(resource.cover) || fallback;

    if (!source) {
      wrap.classList.add('cover--empty');
      return wrap;
    }

    var img = el('img', {
      attrs: {
        alt: settings.alt || resource.name + ' 封面',
        width: '1600',
        height: '900',
        loading: settings.eager ? 'eager' : 'lazy',
        decoding: 'async'
      }
    });

    if (settings.eager) {
      img.setAttribute('fetchpriority', 'high');
    }

    var failedOnce = false;
    img.addEventListener('error', function () {
      if (!failedOnce && fallback && img.src !== fallback) {
        failedOnce = true;
        img.src = fallback;
        return;
      }
      if (img.parentNode) {
        img.parentNode.removeChild(img);
      }
      wrap.classList.add('cover--empty');
    });

    img.src = source;
    wrap.appendChild(img);
    return wrap;
  }

  /* ------------------------------------------------------------------------
     首页
     ------------------------------------------------------------------------ */

  function createSearchIcon() {
    var NS = 'http://www.w3.org/2000/svg';
    var svg = global.document.createElementNS(NS, 'svg');
    svg.setAttribute('class', 'search__icon');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.setAttribute('fill', 'none');
    svg.setAttribute('stroke', 'currentColor');
    svg.setAttribute('stroke-width', '2');
    svg.setAttribute('stroke-linecap', 'round');
    svg.setAttribute('aria-hidden', 'true');

    var circle = global.document.createElementNS(NS, 'circle');
    circle.setAttribute('cx', '11');
    circle.setAttribute('cy', '11');
    circle.setAttribute('r', '7');
    svg.appendChild(circle);

    var line = global.document.createElementNS(NS, 'line');
    line.setAttribute('x1', '16.6');
    line.setAttribute('y1', '16.6');
    line.setAttribute('x2', '21');
    line.setAttribute('y2', '21');
    svg.appendChild(line);

    return svg;
  }

  function createCard(resource) {
    var cover = createCover(resource, {
      className: 'card__cover',
      alt: resource.name + ' 封面'
    });

    var badges = el('div', { class: 'card__badges' }, [
      el('span', { class: 'badge badge--primary', text: resource.category })
    ]);
    if (resource.version) {
      badges.appendChild(el('span', { class: 'badge', text: 'v' + resource.version }));
    }

    var body = el('div', { class: 'card__body' }, [
      badges,
      el('h3', { class: 'card__title', text: resource.name }),
      el('p', { class: 'card__desc', text: utils.truncate(resource.description, 90) }),
      el('div', { class: 'card__footer' }, [
        el('span', { class: 'card__id', text: '#' + resource.id }),
        el('span', { class: 'card__cta', text: '查看详情' })
      ])
    ]);

    return el(
      'a',
      {
        class: 'card',
        href: '?id=' + encodeURIComponent(resource.id),
        dataset: { route: 'detail', id: resource.id },
        attrs: { 'aria-label': '查看资源：' + resource.name }
      },
      cover,
      body
    );
  }

  function matchesQuery(resource, query) {
    if (!query) {
      return true;
    }
    var haystack = [
      resource.name,
      resource.id,
      resource.category,
      resource.description,
      resource.download.platform,
      DOWNLOAD_PLATFORMS.filter(function (platform) {
        return resource.download.links[platform.key];
      })
        .map(function (platform) {
          return platform.name;
        })
        .join(' ')
    ]
      .join(' ')
      .toLowerCase();
    return haystack.indexOf(query) !== -1;
  }

  function renderHome(resources) {
    resetPageState();
    utils.setPageMeta({
      title: 'Valexi Resource Hub · 视频配套资源下载',
      description:
        '小红书 / B 站视频配套资源集中下载。通过评论区链接可直接查看对应资源，也可以在这里浏览、筛选与搜索全部资源。'
    });

    var categories = VRH.data.getCategories(resources);
    if (viewState.category !== 'all' && categories.indexOf(viewState.category) === -1) {
      viewState.category = 'all';
    }

    var counts = { all: resources.length };
    resources.forEach(function (resource) {
      counts[resource.category] = (counts[resource.category] || 0) + 1;
    });

    var chips = [];
    var chipWrap = el('div', {
      class: 'filters',
      attrs: { role: 'group', 'aria-label': '按分类筛选资源' }
    });

    function addChip(label, value, count) {
      var chip = el(
        'button',
        {
          class: 'chip',
          type: 'button',
          attrs: { 'aria-pressed': value === viewState.category ? 'true' : 'false' }
        },
        el('span', { text: label }),
        el('span', { class: 'chip__count', text: String(count) })
      );
      chip.addEventListener('click', function () {
        viewState.category = value;
        syncChips();
        update();
      });
      chips.push({ node: chip, value: value });
      chipWrap.appendChild(chip);
    }

    function syncChips() {
      chips.forEach(function (item) {
        item.node.setAttribute(
          'aria-pressed',
          item.value === viewState.category ? 'true' : 'false'
        );
      });
    }

    addChip('全部', 'all', resources.length);
    categories.forEach(function (category) {
      addChip(category, category, counts[category] || 0);
    });

    var searchInput = el('input', {
      class: 'search__input',
      type: 'search',
      id: 'resource-search',
      attrs: {
        placeholder: '搜索资源名称 / 分类 / 编号',
        'aria-label': '搜索资源',
        autocomplete: 'off',
        autocapitalize: 'off',
        spellcheck: 'false'
      }
    });
    searchInput.value = viewState.query;

    var searchForm = el(
      'form',
      {
        class: 'hero__search search',
        attrs: { role: 'search' },
        on: {
          submit: function (event) {
            event.preventDefault();
          }
        }
      },
      createSearchIcon(),
      searchInput
    );

    var hero = el('section', { class: 'hero' }, [
      el('p', { class: 'eyebrow', text: 'RESOURCE HUB' }),
      el('h1', { class: 'hero__title' }, '视频里的资源', el('br'), el('em', { text: '一个链接直达' })),
      el('p', {
        class: 'hero__lead',
        text: '这里收录小红书与 B 站视频中提到的配套资源。从评论区链接进入时会自动定位到对应资源，也可以直接浏览、搜索全部内容。'
      }),
      searchForm
    ]);

    var countEl = el('span', { class: 'catalog__count' });
    var grid = el('div', { class: 'card-grid' });
    var emptyTitle = el('p', { class: 'result-empty__title' });
    var emptyText = el('p');
    var resetButton = el(
      'button',
      {
        class: 'btn btn--ghost btn--sm',
        type: 'button',
        on: {
          click: function () {
            viewState.query = '';
            viewState.category = 'all';
            searchInput.value = '';
            syncChips();
            update();
          }
        }
      },
      '清空筛选条件'
    );
    var emptyBox = el(
      'div',
      { class: 'result-empty', hidden: true },
      emptyTitle,
      emptyText,
      resetButton
    );

    var catalog = el('section', { class: 'catalog', attrs: { 'aria-labelledby': 'catalog-title' } }, [
      el('div', { class: 'catalog__head' }, [
        el('h2', { class: 'catalog__title', text: '资源列表', attrs: { id: 'catalog-title' } }),
        countEl
      ]),
      chipWrap,
      grid,
      emptyBox
    ]);

    function update() {
      var query = viewState.query.trim().toLowerCase();
      var list = resources.filter(function (resource) {
        var categoryOk =
          viewState.category === 'all' || resource.category === viewState.category;
        return categoryOk && matchesQuery(resource, query);
      });

      fill(
        grid,
        list.map(function (resource) {
          return createCard(resource);
        })
      );

      grid.hidden = list.length === 0;
      emptyBox.hidden = list.length !== 0;

      if (list.length === 0) {
        if (resources.length === 0) {
          emptyTitle.textContent = '还没有发布资源';
          emptyText.textContent = '站长暂未添加任何资源，稍后再来看看吧。';
          resetButton.hidden = true;
        } else {
          emptyTitle.textContent = '没有找到匹配的资源';
          emptyText.textContent = '试试更换关键词，或切换到其他分类。';
          resetButton.hidden = false;
        }
      }

      countEl.textContent = resources.length
        ? '共 ' + list.length + ' 个资源'
        : '暂无资源';
    }

    var debouncedUpdate = utils.debounce(function () {
      viewState.query = searchInput.value;
      update();
    }, 120);

    searchInput.addEventListener('input', debouncedUpdate);

    update();
    mount(el('div', { class: 'home' }, [hero, catalog]));
    utils.scrollToTop();
  }

  /* ------------------------------------------------------------------------
     详情页
     ------------------------------------------------------------------------ */

  function createMetaGrid(resource) {
    var items = [
      ['资源版本', resource.version ? 'v' + resource.version : '—'],
      ['更新时间', resource.updateTime || '—']
    ];

    if (resource.platform) {
      items.push(['适用平台', resource.platform]);
    }
    if (resource.language) {
      items.push(['资源语言', resource.language]);
    }
    if (resource.fileSize) {
      items.push(['文件大小', resource.fileSize]);
    }
    items.push(['资源编号', resource.id]);

    var grid = el('dl', { class: 'meta-grid' });
    items.forEach(function (pair) {
      grid.appendChild(
        el('div', { class: 'meta-item' }, [
          el('dt', { text: pair[0] }),
          el('dd', { text: pair[1] })
        ])
      );
    });
    return grid;
  }

  function handleCopyPassword(resource, codeNode, button) {
    utils.copyText(resource.download.password).then(function (ok) {
      if (ok) {
        showToast('提取码已复制：' + resource.download.password, 'success');
        button.textContent = '已复制';
        button.classList.add('is-done');
        if (copyTimer) {
          global.clearTimeout(copyTimer);
        }
        copyTimer = global.setTimeout(function () {
          button.textContent = '复制';
          button.classList.remove('is-done');
        }, 2200);
        return;
      }

      utils.selectElementText(codeNode);
      showToast('复制失败，提取码已选中，请长按或右键手动复制', 'error');
    });
  }

  function getDownloadLinks(resource) {
    return DOWNLOAD_PLATFORMS.map(function (platform) {
      var url = utils.toHttpUrl(resource.download.links[platform.key]);
      return url
        ? {
            key: platform.key,
            name: platform.name,
            className: platform.className,
            icon: platform.icon,
            url: url,
            hostname: utils.getHostname(url)
          }
        : null;
    }).filter(function (link) {
      return link !== null;
    });
  }

  function createDownloadPanel(resource, downloadLinks) {
    var panel = el('section', {
      class: 'panel panel--download',
      attrs: { id: 'download', 'aria-labelledby': 'download-title' }
    });

    var head = el('div', { class: 'panel__head' }, [
      el('h2', {
        class: 'panel__title',
        text: '下载资源',
        attrs: { id: 'download-title' }
      })
    ]);
    panel.appendChild(head);

    if (resource.download.instructions) {
      panel.appendChild(
        el('p', { class: 'download__instructions', text: resource.download.instructions })
      );
    }

    var baiduLink = downloadLinks.filter(function (link) {
      return link.key === 'baidu';
    })[0];
    if (baiduLink && resource.download.password) {
      var codeNode = el('code', { class: 'code', text: resource.download.password });
      var copyButton = el(
        'button',
        {
          class: 'copy-btn',
          type: 'button',
          attrs: { 'aria-label': '复制提取码 ' + resource.download.password }
        },
        '复制'
      );
      copyButton.addEventListener('click', function () {
        handleCopyPassword(resource, codeNode, copyButton);
      });

      panel.appendChild(
        el('div', { class: 'code-row' }, [
          el('span', { class: 'code-row__label', text: '提取码' }),
          el('div', { class: 'code-row__value' }, [codeNode, copyButton])
        ])
      );
    }

    if (downloadLinks.length) {
      var linkCells = downloadLinks.map(function (downloadLink) {
        return el('div', { class: 'download-link-cell' }, [
          el(
            'a',
            {
              class: 'download-link ' + downloadLink.className,
              attrs: {
                href: downloadLink.url,
                target: '_blank',
                rel: 'noopener noreferrer',
                'aria-label':
                  '前往' +
                  downloadLink.name +
                  '下载，将在新标签页打开 ' +
                  downloadLink.hostname
              }
            },
            [
              el('img', {
                class: 'download-link__logo',
                attrs: {
                  src: downloadLink.icon,
                  alt: '',
                  width: '20',
                  height: '20',
                  'aria-hidden': 'true'
                }
              }),
              el('span', { text: downloadLink.name })
            ]
          ),
          el('span', { class: 'download-link__host', text: downloadLink.hostname })
        ]);
      });
      panel.appendChild(el('div', { class: 'download__links' }, linkCells));
      panel.appendChild(
        el('p', {
          class: 'hint download__hint',
          text:
            baiduLink && resource.download.password
              ? '网盘链接将在新标签页打开；百度网盘请先复制上方提取码。'
              : '网盘链接将在新标签页打开。'
        })
      );
    } else {
      panel.appendChild(
        el('div', { class: 'download-unavailable' }, [
          el('span', {
            class: 'download-unavailable__icon',
            text: '!',
            attrs: { 'aria-hidden': 'true' }
          }),
          el('div', {}, [
            el('p', { class: 'download-unavailable__title', text: '资源暂不可下载' }),
            el('p', {
              class: 'download-unavailable__text',
              text: '下载链接尚未配置或格式不正确，请稍后再来查看。如长时间无法下载，可在视频评论区反馈。'
            })
          ])
        ])
      );
    }

    return panel;
  }

  function createListPanel(title, items, listClass, wide) {
    var panel = el(
      'section',
      { class: 'panel' + (wide ? ' panel--wide' : '') },
      el('div', { class: 'panel__head' }, [el('h2', { class: 'panel__title', text: title })])
    );

    var list = el('ul', { class: listClass });
    items.forEach(function (item) {
      list.appendChild(el('li', { text: item }));
    });
    panel.appendChild(list);
    return panel;
  }

  function createStickyBar(resource, downloadLink, downloadPanel) {
    global.document.body.classList.add('has-sticky-download');

    var bar = el(
      'div',
      { class: 'sticky-download', attrs: { 'aria-hidden': 'true' } },
      el('div', { class: 'sticky-download__info' }, [
        el('span', { class: 'sticky-download__label', text: '下载 ' + resource.name }),
        el('span', {
          class: 'sticky-download__sub',
          text:
            downloadLink.name +
            (downloadLink.key === 'baidu' && resource.download.password
              ? ' · 提取码 ' + resource.download.password
              : '')
        })
      ]),
      el(
        'a',
        {
          class: 'btn btn--primary',
          attrs: {
            href: downloadLink.url,
            target: '_blank',
            rel: 'noopener noreferrer'
          }
        },
        '前往下载'
      )
    );

    if (typeof global.IntersectionObserver !== 'function') {
      bar.classList.add('is-visible');
      bar.setAttribute('aria-hidden', 'false');
      return bar;
    }

    stickyObserver = new global.IntersectionObserver(
      function (entries) {
        entries.forEach(function (entry) {
          var visible = !entry.isIntersecting;
          bar.classList.toggle('is-visible', visible);
          bar.setAttribute('aria-hidden', visible ? 'false' : 'true');
        });
      },
      { threshold: 0.5 }
    );
    stickyObserver.observe(downloadPanel);

    return bar;
  }

  function renderDetail(resource) {
    resetPageState();
    viewState.query = '';

    var downloadLinks = getDownloadLinks(resource);
    var coverForShare = utils.toHttpUrl(resource.cover);

    utils.setPageMeta({
      title: resource.name + ' · ' + utils.SITE_NAME,
      description: utils.truncate(resource.description, 110),
      image: coverForShare || ''
    });

    var breadcrumb = el('nav', {
      class: 'breadcrumb',
      attrs: { 'aria-label': '面包屑导航' }
    }, [
      el('a', { href: './', dataset: { route: 'home' }, text: '首页' }),
      el('span', { class: 'breadcrumb__sep', text: '/', attrs: { 'aria-hidden': 'true' } }),
      el('span', { class: 'breadcrumb__current', text: resource.category })
    ]);

    var cover = createCover(resource, {
      className: 'cover',
      alt: resource.name + ' 封面',
      eager: true
    });

    var summary = el('div', { class: 'detail__summary' }, [
      el('p', {
        class: 'eyebrow',
        text: resource.category + ' · ' + resource.id
      }),
      el('h1', { class: 'detail__title', text: resource.name }),
      createMetaGrid(resource),
      el('p', { class: 'detail__desc', text: resource.description })
    ]);

    var top = el('div', { class: 'detail__top' }, [cover, summary]);

    var downloadPanel = createDownloadPanel(resource, downloadLinks);

    var body = el('div', { class: 'detail__body' }, [
      downloadPanel,
      el(
        'section',
        { class: 'panel panel--wide' },
        el('div', { class: 'panel__head' }, [el('h2', { class: 'panel__title', text: '资源说明' })]),
        el('p', { class: 'panel__text', text: resource.description })
      )
    ]);

    if (resource.changelog.length) {
      body.appendChild(createListPanel('版本更新记录', resource.changelog, 'log-list'));
    }
    if (resource.notes.length) {
      body.appendChild(createListPanel('注意事项', resource.notes, 'bullet-list'));
    }
    if (resource.disclaimer) {
      body.appendChild(
        el('section', { class: 'panel panel--muted panel--wide' }, [
          el('div', { class: 'panel__head' }, [
            el('h2', { class: 'panel__title', text: '免责声明' })
          ]),
          el('p', { class: 'panel__text', text: resource.disclaimer })
        ])
      );
    }

    var actions = el('div', { class: 'detail__actions' }, [
      el(
        'a',
        { class: 'btn btn--ghost', href: './', dataset: { route: 'home' } },
        '← 返回资源首页'
      )
    ]);

    var article = el('article', { class: 'detail' }, [
      breadcrumb,
      top,
      body,
      actions
    ]);

    if (downloadLinks.length) {
      var stickyTarget = downloadPanel.querySelector('.download__links') || downloadPanel;
      article.appendChild(createStickyBar(resource, downloadLinks[0], stickyTarget));
    }

    mount(article);
    utils.scrollToTop();
  }

  /* ------------------------------------------------------------------------
     异常状态
     ------------------------------------------------------------------------ */

  function renderNotFound(rawId) {
    resetPageState();
    var displayId = utils.truncate(rawId || '', 64);

    utils.setPageMeta({
      title: '资源不存在 · ' + utils.SITE_NAME,
      description: '你访问的资源编号不存在或已下架。返回首页浏览全部资源。'
    });

    mount(
      el('div', { class: 'state' }, [
        el('div', { class: 'state__badge state__badge--danger', text: '404' }),
        el('h1', { class: 'state__title', text: '没有找到这个资源' }),
        el('p', { class: 'state__text' }, [
          '资源编号 ',
          el('span', { class: 'state__code', text: displayId || '（空）' }),
          ' 不存在或已下架。请确认评论区链接是否完整，或返回首页浏览全部资源。'
        ]),
        el('div', { class: 'state__actions' }, [
          el(
            'a',
            { class: 'btn btn--primary', href: './', dataset: { route: 'home' } },
            '返回资源首页'
          )
        ])
      ])
    );
    utils.scrollToTop();
  }

  function renderDataError(error, onRetry) {
    resetPageState();

    var kind = error && error.kind ? error.kind : 'unknown';
    var isDataProblem = kind === 'parse' || kind === 'shape' || kind === 'invalid';
    var title = isDataProblem
      ? '资源数据异常'
      : kind === 'http'
        ? '资源数据加载失败'
        : kind === 'network'
          ? '网络连接失败'
          : '资源加载失败';
    var message =
      error && error.message ? error.message : '加载资源数据时发生未知错误。';
    var tip = isDataProblem
      ? '如果你是网站维护者，请检查 data/resources.json 的格式与字段。'
      : kind === 'http'
        ? '资源数据文件可能尚未上传，或路径不正确。'
        : '请检查网络连接，或稍后重试。';

    utils.setPageMeta({
      title: title + ' · ' + utils.SITE_NAME,
      description: '资源数据加载失败，请重试。'
    });

    if (error && error.cause) {
      global.console.error('[ResourceHub] 数据加载失败：', error.cause);
    }

    var retryButton = el(
      'button',
      {
        class: 'btn btn--primary',
        type: 'button',
        on: {
          click: function () {
            if (typeof onRetry === 'function') {
              onRetry();
            }
          }
        }
      },
      '重新加载'
    );

    mount(
      el('div', { class: 'state' }, [
        el('div', { class: 'state__badge state__badge--danger', text: '!' }),
        el('h1', { class: 'state__title', text: title }),
        el('p', { class: 'state__text', text: message }),
        el('p', { class: 'state__text', text: tip }),
        el('div', { class: 'state__actions' }, [retryButton])
      ])
    );
  }

  function renderLoading() {
    resetPageState();
    utils.setPageMeta({
      title: '正在加载 · ' + utils.SITE_NAME,
      description: '正在载入资源信息…'
    });

    mount(
      el('div', { class: 'skeleton', attrs: { 'aria-hidden': 'true' } }, [
        el('div', { class: 'skeleton__top' }, [
          el('div', { class: 'sk sk--cover' }),
          el('div', { class: 'skeleton' }, [
            el('div', { class: 'sk sk--eyebrow' }),
            el('div', { class: 'sk sk--title' }),
            el('div', { class: 'sk sk--text' }),
            el('div', { class: 'sk sk--text sk--text-short' }),
            el('div', { class: 'sk sk--text' })
          ])
        ]),
        el('div', { class: 'sk sk--block' }),
        el('div', { class: 'sk sk--block' })
      ])
    );
    setBusy(true);

    if (container) {
      var status = global.document.createElement('p');
      status.className = 'sr-only';
      status.textContent = '正在载入资源信息';
      container.appendChild(status);
    }
  }

  VRH.resource = {
    init: init,
    showToast: showToast,
    renderHome: renderHome,
    renderDetail: renderDetail,
    renderNotFound: renderNotFound,
    renderDataError: renderDataError,
    renderLoading: renderLoading
  };
})(window);
