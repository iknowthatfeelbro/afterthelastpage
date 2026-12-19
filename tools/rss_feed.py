"""Generate the checked-in RSS fallback and static source for the Pages feed."""
import json
from pathlib import Path
from datetime import datetime, timezone
from email.utils import format_datetime
from xml.sax.saxutils import escape

BASE = 'https://after-the-last-page.pages.dev'
TITLE = 'After the Last Page — Book news'
DESC = 'Romance and romantasy news, release updates, editorial and sourced rumor coverage.'

def build(site: Path, articles):
    rows = [{'title': a['title'], 'summary': a['dek'], 'category': a['category'],
             'status': a['status'], 'date': a['date'], 'path': '/journal/'+a['id']}
            for a in articles]
    rows.sort(key=lambda a: a['date'], reverse=True)
    (site/'functions/_shared/feed-data.js').write_text(
        '// Generated from content/articles.json by tools/rss_feed.py.\nexport const staticArticles='+json.dumps(rows, ensure_ascii=False, separators=(',', ':'))+';\n', encoding='utf-8')
    items = []
    for a in rows[:50]:
        url = BASE + a['path']
        date = format_datetime(datetime.fromisoformat(a['date']).replace(tzinfo=timezone.utc), usegmt=True)
        desc = a['category']+' · '+a['status']+': '+a['summary']
        items.append(f'<item><title>{escape(a["title"])}</title><link>{escape(url)}</link><guid isPermaLink="true">{escape(url)}</guid><description>{escape(desc)}</description><category>{escape(a["category"])}</category><pubDate>{date}</pubDate></item>')
    xml = '<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>'
    xml += f'<title>{TITLE}</title><link>{BASE}/editorial</link><description>{DESC}</description><language>en-US</language><atom:link href="{BASE}/feed.xml" rel="self" type="application/rss+xml"/><generator>After the Last Page static build</generator>'
    (site/'feed.xml').write_text(xml+'\n'+'\n'.join(items)+'</channel></rss>\n',encoding='utf-8')

if __name__ == '__main__':
    root=Path(__file__).resolve().parents[1]
    build(root/'after-the-last-page',json.loads((root/'content/articles.json').read_text()))
