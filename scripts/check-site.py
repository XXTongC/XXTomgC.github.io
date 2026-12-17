"""Check URLs in the generated archive, home page, and search index."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import json
from xml.etree import ElementTree

site = Path('_site')
notes = json.loads((site / 'search.json').read_text(encoding='utf-8'))
urls = {note['url'] for note in notes}
assert len(urls) == len(notes) > 0, 'empty index or duplicate URLs'


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = set()
        self.covers = {}
        self.current = None

    def handle_starttag(self, tag, attrs):
        attributes = dict(attrs)
        if tag == 'a' and attributes.get('href') in urls:
            self.current = attributes['href']
        if tag == 'img' and self.current:
            self.covers[self.current] = attributes['src']
        for attr, value in attrs:
            if attr in ('href', 'src') and value and value.startswith('/'):
                self.links.add(value)

    def handle_endtag(self, tag):
        if tag == 'a':
            self.current = None


def links(path):
    page = Links()
    page.feed((site / path / 'index.html').read_text(encoding='utf-8'))
    return page.links


def exists(url):
    path = site / unquote(urlsplit(url).path).lstrip('/')
    if path.is_dir():
        path = path / 'index.html'
    return path.is_file()


for section in ('', 'dates', 'categories', 'tags', 'algorithm', 'about'):
    targets = links(section)
    missing = [url for url in targets if not exists(url)]
    assert not missing, (section, missing)
    if section in ('', 'dates', 'categories'):
        assert not urls - targets, (section, urls - targets)
    if section == 'algorithm':
        assert targets & urls == {url for url in urls if url.startswith('/algorithm/')}
home = Links()
home.feed((site / 'index.html').read_text(encoding='utf-8'))
assert home.covers.keys() == urls, 'Every article needs a cover'
unique = len(set(home.covers.values()))
assert unique == len(urls), f'Only {unique} distinct covers for {len(urls)} articles'
art = {}
for note in notes:
    src = home.covers[note['url']]
    if not src.endswith('.svg'):
        continue
    svg = ElementTree.parse(site / unquote(src.lstrip('/'))).getroot()
    drawing = svg.find(".//*[@id='illustration']")
    if drawing is not None:
        assert svg.findtext('{*}title') == note['title'], f"Wrong cover for {note['title']}: {src}"
        svg = drawing
    # Ignore the decorative background, palette and captions when comparing diagrams.
    shapes = [(node.tag, node.get('d'), node.get('points'), node.get('transform'),
               node.get('x'), node.get('y'), node.get('cx'), node.get('cy'))
              for node in svg.iter() if node.tag.split('}')[-1] not in ('title', 'desc', 'text')]
    key = tuple(shapes)
    assert key not in art, f"{src} reuses the artwork of {art.get(key)}"
    art[key] = src
print(f'Checked navigation, assets, {len(urls)} article URLs and {unique} distinct covers.')
