# Valexi Resource Hub

一个面向小红书 / B 站视频配套资源的静态导航站。用户在评论区点击带资源编号的链接，会直接看到对应资源的封面、版本信息、更新记录和网盘下载入口。

- 线上地址：`https://valexi-dev.github.io/ResourceHub/`
- 资源示例：`https://valexi-dev.github.io/ResourceHub/?id=A001`
- 技术栈：HTML5 + CSS3 + 原生 JavaScript（ES6 以下兼容写法）+ JSON，无框架、无构建、无后端。
- 部署：GitHub Pages（纯静态，仓库根目录直接托管）。

> 仓库内 `data/resources.json` 中的链接与封面均为演示数据，正式使用前请替换为你自己的内容。

---

## 1. 功能特性

- 通过 URL 参数 `?id=` 自动识别并展示资源，无需搜索。
- 首页提供资源卡片列表、分类筛选、关键词搜索。
- 资源详情包含封面、分类、版本、更新时间、平台、语言、文件大小、简介、更新记录、注意事项、免责声明。
- 支持迅雷云盘、夸克网盘、UC 网盘和百度网盘；仅展示已填写链接的平台，百度网盘提取码可一键复制。
- 移动端优先：390px 宽度无横向滚动，详情页提供底部固定下载条。
- 完整异常处理：无 ID、ID 不存在、JSON 404、JSON 格式错误、封面缺失、下载链接缺失、提取码缺失、复制失败。
- 数据全部由 JSON 管理，新增资源无需改 JavaScript、无需新建 HTML。

---

## 2. 目录结构

```text
ResourceHub/
├── index.html                  # 唯一页面入口（首页与详情共用模板）
├── .nojekyll                   # 关闭 GitHub Pages 的 Jekyll 处理
├── README.md
├── data/
│   └── resources.json          # 唯一资源数据源
└── assets/
    ├── css/
    │   ├── variables.css       # 设计 Token（颜色/字号/间距/圆角）
    │   ├── base.css            # Reset、基础排版、无障碍
    │   ├── layout.css          # 页头/主体/页脚/详情布局/固定下载条
    │   ├── components.css      # 卡片、按钮、面板、Toast、骨架屏等
    │   └── responsive.css      # 响应式断点与移动端细节
    ├── js/
    │   ├── utils.js            # 安全 DOM 构建、URL 校验、剪贴板、Meta
    │   ├── data.js             # JSON 加载、校验、默认值、缓存
    │   ├── resource.js         # 首页/详情/404/错误视图与交互
    │   ├── router.js           # URLSearchParams 路由与前进后退
    │   └── app.js              # 应用入口
    └── images/
        ├── logo.svg
        ├── default-cover.jpg   # 封面兜底图（不要删除）
        ├── og-cover.jpg        # Open Graph 分享图
        ├── empty-box.jpg       # 演示封面
        ├── resource-b.jpg      # 演示封面
        └── resource-c.jpg      # 演示封面
```

所有资源路径均为相对路径，天然兼容 `https://valexi-dev.github.io/ResourceHub/` 这类项目子路径。

---

## 3. 本地预览

禁止直接双击 `index.html`：浏览器在 `file://` 协议下会拦截 `fetch`，导致 JSON 无法加载。请使用任意静态服务器。

### 3.1 预览根路径版本

```powershell
cd ResourceHub
python -m http.server 8080
```

打开 `http://localhost:8080/`。

macOS / Linux 若没有 `python`，改用：

```bash
python3 -m http.server 8080
```

### 3.2 模拟 GitHub Pages 子路径（推荐）

在 `ResourceHub` 的上一级目录启动服务：

```powershell
cd ..
python -m http.server 8080
```

打开 `http://localhost:8080/ResourceHub/`，与线上部署路径一致。

### 3.3 常用测试地址

| 场景 | 地址 |
|---|---|
| 首页 | `http://localhost:8080/ResourceHub/` |
| 资源 A001 | `http://localhost:8080/ResourceHub/?id=A001` |
| 资源 B001 | `http://localhost:8080/ResourceHub/?id=B001` |
| 不存在的资源 | `http://localhost:8080/ResourceHub/?id=ZZZ999` |

VS Code 用户也可以安装 Live Server 插件右键 `index.html` 启动，但建议仍用 3.2 的方式验证子路径。

---

## 4. 部署到 GitHub Pages

### 4.1 创建仓库并上传

1. 在 GitHub 新建 **public** 仓库，名称必须是 `ResourceHub`（与访问地址一致）。
2. 在本项目目录执行：

```powershell
cd ResourceHub
git init
git add .
git commit -m "feat: init Valexi Resource Hub"
git branch -M main
git remote add origin https://github.com/valexi-dev/ResourceHub.git
git push -u origin main
```

如果你的用户名不是 `valexi-dev`，请替换上面的地址。

### 4.2 开启 Pages

1. 打开仓库 → **Settings** → **Pages**。
2. **Source** 选择 **Deploy from a branch**。
3. **Branch** 选择 `main`，目录选择 **/ (root)**，点击 **Save**。
4. 等待 1–2 分钟，访问 `https://<用户名>.github.io/ResourceHub/`。

`main` 分支根目录下必须有 `index.html`、`data/`、`assets/`。`.nojekyll` 用于告诉 Pages 不要用 Jekyll 处理站点。

### 4.3 后续更新

```powershell
cd ResourceHub
git add .
git commit -m "content: add resource A002"
git push
```

Pages 会自动重新发布，无需任何构建命令。若线上内容未立即更新，等待 1–5 分钟或强制刷新浏览器。

### 4.4 自定义域名（可选）

在仓库根目录添加 `CNAME` 文件，内容为你的域名，并在域名服务商处配置 CNAME 指向 `<用户名>.github.io`。启用自定义域名后，建议把 `index.html` 中 `og:url` 的默认值改为正式域名。

---

## 5. 资源数据结构

所有资源存放于 `data/resources.json`，顶层必须是 `{ "resources": [...] }`。

```json
{
  "resources": [
    {
      "id": "A001",
      "name": "Empty Box",
      "category": "视觉小说",
      "cover": "assets/images/empty-box.jpg",
      "version": "1.0.3",
      "updateTime": "2026-11-27",
      "platform": "Windows",
      "language": "简体中文",
      "fileSize": "2.5 GB",
      "description": "资源简介，支持使用 \n 换行。",
      "download": {
        "links": {
          "xunlei": "https://云盘分享链接",
          "quark": "https://pan.quark.cn/s/xxxxxxxx",
          "uc": "https://drive.uc.cn/s/xxxxxxxx",
          "baidu": "https://pan.baidu.com/s/xxxxxxxx"
        },
        "password": "1234",
        "instructions": "复制提取码后前往百度网盘下载。"
      },
      "changelog": ["新增部分剧情。", "修复已知问题。"],
      "notes": ["请确保设备满足运行要求。"],
      "disclaimer": "请遵守相关法律法规及资源平台使用规则。"
    }
  ]
}
```

### 字段说明

| 字段 | 必填 | 类型 | 缺省行为 | 说明 |
|---|---|---|---|---|
| `id` | 是 | 字符串 | 无（该条数据被跳过） | 唯一编号，仅建议使用字母、数字、`_`、`-`，最长 64 字符；访问地址为 `?id=A001` |
| `name` | 是 | 字符串 | 无（该条数据被跳过） | 资源名称 |
| `category` | 否 | 字符串 | `未分类` | 首页分类筛选依据 |
| `cover` | 否 | 字符串 | `assets/images/default-cover.jpg` | 相对 `index.html` 的图片路径 |
| `version` | 否 | 字符串 | 显示 `—` | 只写版本号，页面会自动加 `v` |
| `updateTime` | 否 | 字符串 | 显示 `—` | 建议 `YYYY-MM-DD`，页面显示为 `YYYY.MM.DD` |
| `platform` | 否 | 字符串 | 隐藏该项 | 例如 `Windows`、`Android`、`通用` |
| `language` | 否 | 字符串 | 隐藏该项 | 例如 `简体中文` |
| `fileSize` | 否 | 字符串 | 隐藏该项 | 例如 `2.5 GB` |
| `description` | 否 | 字符串 | 占位文案 | 支持 `\n` 换行 |
| `download.links` | 否 | 对象 | 隐藏未配置的平台按钮 | 按 `xunlei`、`quark`、`uc`、`baidu` 分别填写分享链接，只允许 `http://` 或 `https://` |
| `download.url` | 否 | 字符串 | 无 | 旧格式兼容字段，作为百度网盘链接 |
| `download.password` | 否 | 字符串 | 隐藏提取码区域 | 百度网盘提取码；仅配置有效百度网盘链接时显示 |
| `download.instructions` | 否 | 字符串 | 隐藏说明 | 下载步骤说明 |
| `changelog` | 否 | 字符串数组 | 隐藏“版本更新记录” | 每条一行 |
| `notes` | 否 | 字符串数组 | 隐藏“注意事项” | 每条一行 |
| `disclaimer` | 否 | 字符串 | 隐藏“免责声明” | 一般填写平台合规说明 |

旧资源的 `download.url` 会继续作为百度网盘链接显示。新资源请使用 `download.links`；不需要的平台无需填写。

数据校验规则：

- `resources` 不是数组 → 页面显示“资源数据异常”。
- 缺少合法 `id` 或 `name` 的条目会被跳过，Console 输出警告。
- 重复 `id` 只保留第一条，Console 输出警告。
- 下载链接不是 HTTP/HTTPS → 按“暂不可下载”处理。
- 所有文本均通过 `textContent` 渲染，不会作为 HTML 执行。

---

## 6. 日常维护教程

### 6.1 新增资源

以新增 `A002` 为例：

1. 准备封面图：建议 1600×900（16:9）JPG，压缩到 300 KB 以内。
2. 把图片放到 `assets/images/`，例如 `assets/images/example-a002.jpg`。
3. 在 `data/resources.json` 的 `resources` 数组里新增一个对象（放在数组前面即可显示在最前）：

```json
{
  "id": "A002",
  "name": "你的资源名称",
  "category": "视觉小说",
  "cover": "assets/images/example-a002.jpg",
  "version": "1.0.0",
  "updateTime": "2026-12-01",
  "platform": "Windows",
  "language": "简体中文",
  "fileSize": "1.2 GB",
  "description": "资源简介。",
  "download": {
    "links": {
      "baidu": "https://pan.baidu.com/s/你的分享链接",
      "quark": "https://pan.quark.cn/s/你的分享链接"
    },
    "password": "abcd",
    "instructions": "复制提取码后前往百度网盘下载。"
  },
  "changelog": ["首次发布。"],
  "notes": ["解压密码见视频评论区。"],
  "disclaimer": "请遵守相关法律法规及资源平台使用规则。"
}
```

4. 校验 JSON：

```powershell
cd ResourceHub
python -c "import json,io; json.load(io.open('data/resources.json', encoding='utf-8')); print('JSON OK')"
```

5. 本地访问 `http://localhost:8080/ResourceHub/?id=A002` 自检。
6. 提交并推送：

```powershell
git add data/resources.json assets/images/example-a002.jpg
git commit -m "content: add A002"
git push
```

7. 在视频评论区使用 `https://valexi-dev.github.io/ResourceHub/?id=A002`。

### 6.2 修改资源信息

直接编辑 `data/resources.json` 中对应对象即可，注意：

- **不要修改 `id`**，否则已经发出去的链接会失效。
- 修改内容后同步更新 `updateTime`。
- 保存后按 6.1 第 4 步校验 JSON，再提交推送。

### 6.3 更换封面

1. 新封面建议 1600×900、16:9、JPG/PNG/WebP、体积尽量小于 300 KB。
2. 放入 `assets/images/`，文件名建议使用英文、数字和 `-`，避免空格与中文（Linux 服务器区分大小写）。
3. 修改 JSON 中该资源的 `cover`：

```json
"cover": "assets/images/your-cover.jpg"
```

4. 封面加载失败时会自动回退到 `assets/images/default-cover.jpg`，不会造成布局抖动（封面容器固定 16:9）。
5. 不要删除 `default-cover.jpg`。

### 6.4 修改网盘链接和提取码

```json
"download": {
  "links": {
    "xunlei": "https://迅雷云盘分享链接",
    "quark": "https://pan.quark.cn/s/新的分享链接",
    "uc": "https://drive.uc.cn/s/新的分享链接",
    "baidu": "https://pan.baidu.com/s/新的分享链接"
  },
  "password": "新的提取码",
  "instructions": "复制提取码后前往百度网盘下载。"
}
```

- `links` 中的每个平台链接都必须以 `http://` 或 `https://` 开头。其它协议会被拒绝，该平台按钮不会显示。
- 不需要的平台可以从 `links` 中省略或将链接留空；没有任何有效链接时会显示“资源暂不可下载”。
- 没有提取码时把 `password` 设为空字符串 `""`，提取码区域会自动隐藏。
- `password` 仅对应百度网盘，并且只有百度网盘链接有效时显示。
- 页面会展示每个按钮的真实跳转域名，底部固定下载条会前往第一个已配置的网盘。

### 6.5 删除资源

从 `resources.json` 中删除对应对象，并删除不再使用的封面图片，提交推送即可。已分享出去的 `?id=` 链接将显示“资源不存在”页面。

---

## 7. URL 与路由规则

- 首页：`/ResourceHub/`
- 详情：`/ResourceHub/?id=A001`
- 使用 `URLSearchParams` 读取 `id`，前端内存匹配，不需要服务端路由。
- 刷新、直接打开、前进后退、从内置浏览器恢复页面均可正确渲染。
- 匹配时兼容大小写（`?id=a001` 可以打开 `A001`），但分享时建议使用 JSON 中的原始写法。
- 所有页面共用一个 `index.html`，不为单个资源创建 HTML 文件。

---

## 8. 异常处理对照表

| 场景 | 页面表现 |
|---|---|
| 没有 `id` 参数 | 首页：Hero + 搜索 + 分类 + 资源卡片 |
| `id` 不存在 | 404 状态页，显示资源编号、返回首页按钮 |
| JSON 404 / HTTP 错误 | 错误页，显示 HTTP 状态码与“重新加载”按钮 |
| JSON 格式错误 | “资源数据异常”，提示检查 JSON 格式 |
| 网络中断 | “网络连接失败”，提供重试 |
| 封面缺失 | 自动使用默认封面，封面容器高度不变 |
| 下载链接为空或非法 | 隐藏对应网盘按钮；没有有效链接时显示“资源暂不可下载” |
| 提取码为空 | 隐藏提取码与复制按钮 |
| 复制成功 | Toast“提取码已复制：xxxx” |
| 复制失败 | Toast 提示 + 自动选中提取码，方便长按手动复制 |
| 搜索无结果 | “没有找到匹配的资源” + 清空筛选按钮 |

---

## 9. 设计与实现说明

### 设计 Token

- 背景 `#0B0D12`，表面 `#141821`，主色 `#8B7CFF`。
- 深色科技风、低饱和环境光、克制的玻璃拟态（仅页头与底部下载条）。
- 圆角 8 / 14 / 20 / 28，间距 4–56 的 8 点体系。
- 响应式断点：`560px`（两列卡片）、`720px`（间距与字号）、`900px`（详情两栏）、`1100px`（大屏）。

### 脚本职责

| 文件 | 职责 |
|---|---|
| `utils.js` | 安全 `el()` DOM 构建、HTTP(S) URL 白名单、日期格式化、剪贴板降级、Meta 更新 |
| `data.js` | `fetch` 加载 JSON、错误分类、字段裁剪与默认值、去重、内存缓存、重试失效 |
| `resource.js` | 首页/详情/404/错误/骨架屏渲染、搜索筛选、复制交互、Toast、移动端固定下载条 |
| `router.js` | 解析 `?id=`、视图调度、`pushState`、`popstate`、拦截站内跳转 |
| `app.js` | 初始化、页脚年份、全局错误日志 |

### 性能

- 无第三方运行时依赖，脚本总量小，按顺序加载的普通 `<script>`，兼容旧 Android WebView。
- 首页封面 `loading="lazy"`，详情封面 `eager` + `fetchpriority="high"`。
- 封面容器固定 16:9，图片加载不引起布局抖动。
- 资源数据只请求一次并缓存在内存，重试时才会重新拉取。

---

## 10. 安全说明

- 下载链接仅允许 `http:` / `https:`，拒绝 `javascript:`、`data:` 等协议。
- 外链统一 `target="_blank"` + `rel="noopener noreferrer"`。
- JSON 文本只通过 `textContent` / `setAttribute` 写入，不使用未过滤的 `innerHTML`，不使用 `eval`。
- 搜索关键词只参与字符串匹配，不拼接到 DOM 或 HTML 中。
- 页面明确展示下载平台名称与真实域名，不做隐藏跳转或伪装。

---

## 11. 测试记录

测试环境：Windows + Edge 无头浏览器（真实 390×844 移动视口与 960px 桌面视口）+ 本地 HTTP 静态服务（`/ResourceHub/` 子路径）+ 浏览器自动化工具。

| # | 测试项 | 结果 | 说明 |
|---|---|---|---|
| 1 | 无参数访问首页 | ✅ | 显示 3 张演示卡片，Console 无报错 |
| 2 | `?id=A001` | ✅ | 标题、封面、版本、更新记录、下载按钮正确 |
| 3 | `?id=B001` | ✅ | 空更新记录/注意事项面板自动隐藏，提取码 5678 |
| 4 | 不存在的 `?id=ZZZ999` | ✅ | 404 状态页，含资源编号与返回首页 |
| 5 | JSON 文件不存在 | ✅ | HTTP 404 错误页 + 重试按钮，非空白 |
| 6 | JSON 格式错误 | ✅ | “资源数据异常”，提示检查 JSON |
| 7 | 封面文件不存在 | ✅ | 回退 `default-cover.jpg`（1600px 宽加载成功） |
| 8 | 下载链接为空（C001） | ✅ | 隐藏网盘按钮与固定条，显示“资源暂不可下载” |
| 9 | 提取码复制 | ✅ | Toast“提取码已复制：1234”，按钮短暂变“已复制” |
| 10 | 移动端 390×844 | ✅ | `scrollWidth = 390`，无横向滚动；固定下载条按滚动位置显示/隐藏 |
| 11 | 刷新详情页 | ✅ | `?id=B001` 刷新后仍为对应详情 |
| 12 | GitHub Pages 子路径 | ✅ | 全部 CSS/JS/JSON/图片在 `/ResourceHub/` 下返回 200 |
| 13 | 外部下载链接 | ✅ | `pan.baidu.com`，`target=_blank`，`rel=noopener noreferrer` |
| 14 | 搜索与卡片跳转 | ✅ | 搜索 “Empty” 只剩 1 张卡片，点击后 URL 变为 `?id=A001` |
| 15 | 浏览器后退 | ✅ | 从详情返回首页，卡片恢复 |
| 16 | 大小写容错 | ✅ | `?id=a001` 可打开 A001 |

补充验证：

- 正常流程 Console 无错误、无 Page Error、无失败请求、无 4xx/5xx 静态资源。
- 错误流程页面均有可见文案与操作入口，不存在空白页。

> 上线前建议再用你自己的 iPhone Safari 与安卓机各扫一次真实二维码链接，确认内置浏览器的复制行为。页面已实现 `clipboard` + `execCommand` 双通道与手动复制兜底。

---

## 12. 常见问题

**Q：本地双击 `index.html` 页面一直显示“资源数据加载失败”？**
`file://` 下浏览器禁止 `fetch` 本地 JSON。请用第 3 节的 HTTP 服务器方式访问。

**Q：部署后打开是 404？**
检查仓库名是否为 `ResourceHub`、Pages 是否选择 `main` + `/ (root)`、文件是否在仓库根目录、部署是否完成。访问地址结尾要有 `/`。

**Q：更新了 JSON，线上没变化？**
GitHub Pages 有 1–5 分钟 CDN 缓存；数据请求使用 `no-cache` 会重新校验。可强制刷新或等待后重试。

**Q：封面不显示？**
检查路径是否相对 `index.html`、文件名大小写是否一致（线上 Linux 区分大小写）、图片是否已提交。

**Q：为什么分享链接在微信 / 小红书里没有独立预览图？**
纯静态托管下，`?id=` 页面由 JavaScript 动态渲染，部分社交爬虫不会执行 JS。页面已设置站点级 Open Graph 信息，但无法保证每个资源 ID 都有独立预览。正文页面体验不受影响。

**Q：能加几百个资源吗？**
可以。首页一次性加载同一份 JSON；数百条数据量很小。若未来超过数千条，再考虑按分类拆分数据文件或增加分页。

**Q：复制提取码没反应？**
部分 App 内置浏览器限制剪贴板。页面会自动选中提取码并提示手动复制，长按选中文本即可。正式发布前建议用真实手机复测。

---

## 13. 维护约定

1. 资源数据只维护 `data/resources.json` 一份，不要复制到多个文件。
2. `id` 发布后不要随意修改，它是链接的唯一依据。
3. 新增资源只需要：加 JSON 对象 + 放封面图，不改 JS、不建 HTML。
4. 每次修改后校验 JSON 并本地打开对应 `?id=` 自检。
5. 定期检查网盘分享是否失效；失效时更新 `url`，或先清空 `url` 显示“暂不可下载”。
