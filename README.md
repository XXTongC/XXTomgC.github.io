# XXTongC's Blog

个人博客，记录 ACM 算法笔记、C++ 模板编程与设计模式。

- 站点：<https://www.xxtong.cn>
- 算法笔记：<https://www.xxtong.cn/algorithm/>
- 标签归档：<https://www.xxtong.cn/tags/>

## 技术栈

- [Jekyll](https://jekyllrb.com/) 3.x + kramdown（GFM）
- 主题：基于 [not-pure-poole](https://github.com/vszhub/not-pure-poole) 改版，使用原生 CSS、JavaScript 和 Canvas
- 公式：MathJax 3
- 代码高亮：Rouge
- 部署：GitHub Pages + 自定义域名（`CNAME`）

## 目录结构

```text
.
├── _posts/              # 博客文章（设计模式、C++ 模板等）
├── _algorithm/          # 算法笔记 collection，按主题分目录
│   ├── graph-theory/
│   ├── dynamic-programming/
│   ├── number-theory/
│   ├── contests/         # 竞赛题解
│   ├── lanqiao/          # 蓝桥杯专项
│   └── winter-daily/     # 寒假每日一题
├── _layouts/            # 页面布局
├── _includes/           # 公共片段（head、MathJax、目录等）
├── _sass/               # Rouge 高亮主题与原主题样式
├── _data/               # 导航、归档、分类名称映射
├── assets/              # blog.css、blog.js、terrain.js 和文章封面
├── search.json          # 由 Jekyll 生成搜索索引
├── algorithm.md         # /algorithm/ 索引页
├── tags.md dates.md categories.md
└── _config.yml
```

## 本地运行

当前锁文件中的 listen 3.2.1 要求 Ruby 2.x。本地构建已使用 Ruby 2.7.8 和 Bundler 验证。

```bash
bundle install
bundle exec jekyll serve
# 打开 http://127.0.0.1:4000
```

只构建不启动服务：

```bash
bundle exec jekyll build
```

## 首页与归档

首页按时间合并 `_posts` 和 `_algorithm`。算法笔记按目录对应到 `_data/algorithm_categories.yml` 中的专题。普通文章优先识别「设计模式」标签，其余使用第一个分类、首个标签或「随笔」。如需单独设置首页摘要，在 `_data/summaries.yml` 中以文章标题为键添加文本。未设置时使用文章描述或摘录。

搜索框支持 Ctrl / Cmd + K，按空格分词匹配标题、分类和标签。索引只在打开搜索框时请求。文章链接直接拼接 `site.baseurl` 与 Jekyll 的文档路径，以保留文件名中的全角括号。

### 文章封面

已有文章的封面按标题在 `_data/covers.yml` 中绑定，列表排序和分类变化不会影响配图。改标题时同步更新映射与 SVG 的 `<title>`。新文章也可以在 front matter 里直接指定 `cover: /assets/covers/my-note.svg`，优先于标题映射。建议使用 2:1 的横图，主体在手机缩略图上也应清晰可辨。未配图时首页显示文字占位，发布前检查会提醒补图。

## 检查改版

构建后执行 `python scripts/check-site.py`，检查首页、搜索索引、归档及专题的文章链接。要验证交互，可在一个终端执行 `python -m http.server 4107 --bind 127.0.0.1 --directory _site`，在另一个能加载 Playwright 的 Node 环境执行 `node scripts/ui-test.cjs`。默认使用 Chromium，可用环境变量 `BROWSER_CHANNEL=msedge` 指定 Edge。

## 写一篇笔记

`_algorithm` 下的文档需要 front matter：

```yaml
---
title: "并查集（Union-Find）"
date: 2024-01-15
categories: ["算法", "数据结构"]
tags: ["union-find", "并查集", "图结构"]
---
```

- 图片放在与笔记同级的 `pic/` 目录，引用时使用根路径：`![题一](/algorithm/DSU/pic/Question1.png)`
- 页面地址由 `_config.yml` 的 collection permalink 生成：`/algorithm/:path/`
- 公式用 `$...$`（行内）或 `$$...$$`（块级），MathJax 会按需加载

## 部署

站点由 GitHub Pages 从 `master` 分支构建，`CNAME` 指向 `www.xxtong.cn`。推送到 `master` 后自动发布。

`_config.yml` 中的 `url` 必须是自定义域名，否则 canonical、RSS 与 sitemap 会指向错误的地址。

## 许可

- 站点代码与主题样式：[MIT](LICENSE.md)
- 文章内容（含算法笔记与配图）：[CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/deed.zh)
