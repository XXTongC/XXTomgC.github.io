---
layout: default
title: 算法笔记
permalink: /algorithm/
---
<div class="archive">
  <h1>算法笔记 <small>{{ site.algorithm | size }} 篇</small></h1>
  <nav class="tabs" aria-label="浏览笔记">
    <a aria-current="page" href="#by-category">按专题</a>
    <a href="#by-tag">按标签</a>
    <a href="#by-date">按日期</a>
  </nav>
  {% assign groups = site.algorithm | group_by_exp: "item", "item.path | split: '/' | slice: 1, 1 | first" | sort: "size" | reverse %}
  <div id="by-category">
  {% for group in groups %}
    <details id="{{ group.name }}">
      <summary><span>{{ site.data.algorithm_categories[group.name] | default: group.name }}</span> <small>{{ group.size }} 篇</small></summary>
      {% assign posts = group.items | sort: "date" | reverse %}
      {% include rows.html posts=posts %}
    </details>
  {% endfor %}
  </div>
  <div id="by-tag">
    {% assign tags = site.algorithm | map: 'tags' | join: ',' | split: ',' | uniq | sort %}
    {% include tag-links.html tags=tags %}
  </div>
  <div id="by-date">
    {% assign notes = site.algorithm | sort: "date" | reverse %}
    {% include rows.html posts=notes %}
  </div>
</div>
