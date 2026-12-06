# XXTongC's Blog

个人博客，记录 ACM 算法笔记、C++ 模板编程与设计模式。

- 站点：<https://www.xxtong.cn>
- 算法笔记：<https://www.xxtong.cn/algorithm/>
- 标签归档：<https://www.xxtong.cn/tags/>

## 技术栈

- [Jekyll](https://jekyllrb.com/) 3.x + kramdown（GFM）
- 主题：[not-pure-poole](https://github.com/vszhub/not-pure-poole)，基于 Poole 与 PureCSS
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
├── _sass/               # 样式
├── _data/               # 导航、归档、分类名称映射
├── assets/              # 站点样式与图片资源
├── algorithm.md         # /algorithm/ 索引页
├── tags.md dates.md categories.md
└── _config.yml
```

## 本地运行

需要 Ruby 3.x 与 Bundler：

```bash
bundle install
bundle exec jekyll serve
# 打开 http://127.0.0.1:4000
```

只构建不启动服务：

```bash
bundle exec jekyll build
```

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
