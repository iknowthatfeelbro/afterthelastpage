"""Check generated routes, links, anchors, and catalog integrity."""
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import json
import re
root=Path(__file__).resolve().parents[1]
site=root/'after-the-last-page'
class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.ids=set()
        self.refs=[]
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if 'id' in a:
            assert a['id'] not in self.ids, f'Duplicate id {a["id"]}'
            self.ids.add(a['id'])
        self.refs.extend(a[k] for k in ('href','src') if k in a)
pages={}
for file in site.rglob('*.html'):
    p=Page()
    p.feed(file.read_text())
    pages[file]=p
errors=[]
for file,p in pages.items():
    for ref in p.refs:
        u=urlsplit(ref)
        if u.scheme or u.netloc: continue
        target=(site/u.path.lstrip('/') if u.path.startswith('/') else file.parent/u.path) if u.path else file
        if target.is_dir():target=target/'index.html'
        if not target.exists() and not target.suffix:target=target.with_suffix('.html')
        if not target.exists():errors.append(f'{file.name}: missing {ref}')
        elif u.fragment and target in pages and u.fragment not in pages[target].ids:errors.append(f'{file.name}: missing anchor {ref}')
for ref in re.findall(r"url\(['\"]?([^'\")]+)",(site/'style.css').read_text()):
    if not (site/ref).exists():errors.append(f'CSS: missing {ref}')
for name,folder in [('books','books'),('articles','journal')]:
    data=json.loads((root/'content'/f'{name}.json').read_text())
    assert len({x['id'] for x in data})==len(data),f'Duplicate {name}'
    for entry in data:
        if not (site/folder/(entry['id']+'.html')).exists():errors.append(f'Missing {name} {entry["id"]}')
assert not errors,'\n'.join(errors)
print(f'{len(pages)} HTML pages checked; links, anchors and catalog routes are valid.')
