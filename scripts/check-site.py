"""Check URLs in the generated archive, home page, and search index."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import unquote, urlsplit
import json

site = Path('_site')
notes = json.loads((site / 'search.json').read_text(encoding='utf-8'))
urls = {note['url'] for note in notes}
assert len(urls) == len(notes) > 0, 'empty index or duplicate URLs'


class Links(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links = set()

    def handle_starttag(self, tag, attrs):
        for attr, value in attrs:
            if attr in ('href', 'src') and value and value.startswith('/'):
                self.links.add(value)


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
print(f'Checked navigation, assets and {len(urls)} article URLs.')
