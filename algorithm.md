---
layout: page
title: 算法笔记
permalink: /algorithm/
---

这里汇总了 {{ site.algorithm | size }} 篇算法笔记，按分类、标签或日期浏览。

<div class="index-nav">
  <a href="#by-category">按分类</a>
  <a href="#by-tag">按标签</a>
  <a href="#by-date">按日期</a>
</div>

<h2 id="by-category">按分类浏览</h2>

{% assign grouped = site.algorithm | group_by_exp: "item", "item.path | split: '/' | slice: 1, 1 | first" %}
{% assign grouped = grouped | sort: "name" %}

<div class="category-grid">
{% for group in grouped %}
  <section class="category-block">
    <h3>
      {{ site.data.algorithm_categories[group.name] | default: group.name }}
      <span class="index-count">{{ group.size }}</span>
    </h3>
    <ul>
    {% assign docs = group.items | sort: "date" | reverse %}
    {% for doc in docs %}
      <li><a href="{{ doc.url | relative_url }}">{{ doc.title }}</a></li>
    {% endfor %}
    </ul>
  </section>
{% endfor %}
</div>

<h2 id="by-tag">按标签浏览</h2>

{% assign all_tags = site.algorithm | map: "tags" | join: "," | split: "," | uniq | sort %}
<div class="tag-cloud">
{% for tag in all_tags %}
  {% if tag != "" %}
  <a class="tag-chip" href="{{ '/tags/' | relative_url }}#{{ tag | slugify }}">{{ tag }}</a>
  {% endif %}
{% endfor %}
</div>

<h2 id="by-date">按日期浏览</h2>

{% assign sorted_by_date = site.algorithm | sort: "date" | reverse %}
<ul class="note-list">
{% for doc in sorted_by_date %}
  <li>
    <time datetime="{{ doc.date | date_to_xmlschema }}">{{ doc.date | date: "%Y-%m-%d" }}</time>
    <a href="{{ doc.url | relative_url }}">{{ doc.title }}</a>
  </li>
{% endfor %}
</ul>
