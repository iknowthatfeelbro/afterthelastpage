"""Regenerate the static catalog data, book/article pages, release calendar and sitemap.
Run from any directory: python tools/build_content.py
Only the standard library is required. Edit content/*.json, then regenerate.
"""
from pathlib import Path
import json, html, re
from datetime import date
ROOT=Path(__file__).resolve().parent.parent
SITE=ROOT/'after-the-last-page'
CONTENT=ROOT/'content'
BASE='https://after-the-last-page.pages.dev'
CHECKED='2026-12-19'
books=json.loads((CONTENT/'books.json').read_text())
releases=json.loads((CONTENT/'releases.json').read_text())
articles=json.loads((CONTENT/'articles.json').read_text())
def e(v): return html.escape(str(v),quote=True)
def fmt(d): return date.fromisoformat(d).strftime('%B %d, %Y').replace(' 0',' ')
def write(rel, text):
    f=SITE/rel; f.parent.mkdir(parents=True,exist_ok=True); f.write_text(text,encoding='utf-8')
def script(src): return f'<script src="/{e(src)}?v=midnight-1" defer></script>'
links=[('/books.html#shelf','Spice shelf'),('/quizzes.html','Quizzes'),('/news.html','Release Radar'),('/editorial.html','Midnight Edition'),('/club.html','Reading Club'),('/room.html','My Room')]
def nav(active=''):
    return '<a class="skip" href="#main">Skip to content</a><header class="nav wrap"><a class="logo" href="/">After the <i>Last Page</i><span>.</span></a><nav aria-label="Main">'+''.join(f'<a href="{u}"'+(' aria-current="page"' if t==active else '')+f'>{t}</a>' for u,t in links)+'</nav></header>'
def footer():
    return '<footer class="wrap footer"><a class="logo" href="/">After the <i>Last Page</i><span>.</span></a><p>Independent reading club. Not affiliated with TikTok, authors or publishers. <a href="/community-policy.html">Community &amp; editorial guidelines</a></p><a href="/editorial.html">Read the Midnight Edition ↗</a></footer>'
def doc(title, description, route, body, active='', scripts=(), noindex=False, scope=None, og_image=None):
    canonical=BASE+route
    meta=f'<meta name="description" content="{e(description)}"><link rel="canonical" href="{e(canonical)}"><meta property="og:title" content="{e(title)}"><meta property="og:description" content="{e(description)}"><meta property="og:url" content="{e(canonical)}"><meta property="og:site_name" content="After the Last Page">'
    if og_image: meta+=f'<meta property="og:image" content="{BASE}/{e(og_image)}"><meta name="twitter:card" content="summary_large_image">'
    if noindex: meta+='<meta name="robots" content="noindex,nofollow">'
    return '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><meta name="theme-color" content="#260f21"><script src="/gtm.js"></script>'+meta+f'<title>{e(title)} | After the Last Page</title><link rel="stylesheet" href="/style.css?v=midnight-1">'+''.join(script(s) for s in scripts)+'</head><body'+(f' data-book-id="{e(scope)}"' if scope else '')+'><noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-MBRTBPCX" title="Google Tag Manager" height="0" width="0" style="display:none;visibility:hidden"></iframe></noscript>'+nav(active)+'<main id="main">'+body+'</main>'+footer()+'</body></html>\n'
def title_slug(b): return b['id']
def taglist(tags):return '<ul class="tags" aria-label="Tropes">'+''.join(f'<li>{e(t)}</li>' for t in tags)+'</ul>'
def booklink(b): return f'/books/{b["id"]}.html'
def spice(b):return f'{b["spice"]} / 5' if b['spice'] is not None else 'Not yet rated'
series=[
 ("The Empyrean",[("Fourth Wing","wing"),("Iron Flame","iron-flame"),("Onyx Storm","onyx-storm")],"Book four is in development; no date verified. <a href='/journal/empyrean-book-four.html'>See the watchlist article.</a>"),
 ("A Court of Thorns and Roses",[("A Court of Thorns and Roses","court"),("A Court of Mist and Fury","mist-fury"),("A Court of Wings and Ruin","wings-ruin"),("A Court of Frost and Starlight","frost-starlight"),("A Court of Silver Flames","silver-flames"),("A Court of Splintered Harmony","splintered-harmony"),("A Court of Forgotten Melody",None)],"Book seven is scheduled for Jan 12, 2027. <a href='/news.html#release-forgotten-melody'>Release Radar.</a>"),
 ("Shield of Sparrows",[("Shield of Sparrows","shield"),("Rites of the Starling","rites-starling"),("Seven and the Swift",None)],"The finale is listed for March 2027. <a href='/journal/seven-and-the-swift.html'>See our coverage.</a>"),
 ("Starside",[("Starside","starside"),("Stormside",None)],"Stormside is listed for April 20, 2027. <a href='/journal/stormside.html'>See our coverage.</a>"),
 ("Fae & Alchemy",[("Quicksilver","quicksilver"),("Brimstone","brimstone")],"Start with Quicksilver. <a href='/journal/fae-alchemy-screen-watch.html'>Adaptation watch.</a>"),
 ("The Fire That Binds",[("Firebird","firebird"),("Bloodsinger","bloodsinger")],"Bloodsinger is book two; <a href='/news.html#release-bloodsinger-paperback'>the paperback is listed for February 2027.</a>"),
 ("Verenmore",[("Gothikana","gothikana"),("Arkana",None)],"Publication order. <a href='/journal/arkana-gothikana.html'>The prequel is coming.</a>"),
 ("Game Changers",[("Game Changer",None),("Heated Rivalry","heated"),("Tough Guy",None),("Common Goal",None),("Role Model",None),("The Long Game","long-game"),("Unrivaled",None)],"For Shane and Ilya, start with Heated Rivalry and follow it with The Long Game. <a href='/news.html#release-unrivaled'>Unrivaled is on the radar.</a>")
]
# Lightweight, non-spoiler pages; series order is static where checked.
def related(b):
    def score(c):
        return len(set(c['tags']) & set(b['tags']))*6 + (c['genre']==b['genre'])*4 + (c['author']==b['author'])*2
    return sorted([c for c in books if c['id']!=b['id']],key=lambda c:(-score(c),c['title']))[:3]
def smallbook(b):
    return f'<article class="card"><div class="cover" style="--cover:{e(b["color"])}"><span>{e(b["genre"].upper())}</span><b aria-hidden="true">{e(b["art"])}</b></div><div class="card-body"><h3><a href="{booklink(b)}">{e(b["title"])}</a></h3><p class="author">{e(b["author"])}</p><p class="spice">Spice: {e(spice(b))}</p><a href="{booklink(b)}" class="pill secondary">Book page ↗</a></div></article>'
for b in books:
    order=''
    for name, items, note in series:
        if b['id'] in [x[1] for x in items]:
            order='<section class="panel book-order"><h2>Reading order.</h2><p>'+e(name)+'</p><ol>'+''.join('<li>'+ (f'<a href="/books/{id}.html">{e(t)}</a>' if id else e(t)) + (' <strong>(this book)</strong>' if id==b['id'] else '')+'</li>' for t,id in items)+'</ol><p class="notes">'+note+'</p></section>'
    body=f'''<article class="wrap book-detail">
      <p class="crumb"><a href="/books.html#shelf">Spice shelf</a> / {e(b['genre'])}</p>
      <div class="book-top"><div class="book-jacket" style="--cover:{e(b['color'])}"><div class="book-jacket-inner"><span>{e(b['genre'])}</span><b aria-hidden="true">{e(b['art'])}</b><p>{e(b['title'])}</p><small>{e(b['author'])}</small></div><small>Original shelf artwork · not the official cover</small></div>
      <div class="book-overview"><p class="kicker"><span class="dot"></span> THE SPICE SHELF</p><h1>{e(b['title'])}</h1><p class="book-author">{e(b['author'])}</p>{taglist(b['tags'])}<p class="spice">Editorial spice: {e(spice(b))}</p><p class="book-summary">{e(b['hook'])}</p><div class="actions"><button class="pill primary" data-save-book="{e(b['id'])}" type="button">Add to My Room +</button><a class="pill secondary" href="{e(b['url'])}">Official book info ↗</a></div><p class="save-feedback" data-save-feedback role="status"></p></div></div>
      <div class="book-body"><section class="panel"><h2>Before you read.</h2><p>{e(b['notes'])}</p><p class="notes">Our tags and editorial spice estimates are starting points, not complete content warnings. Check the linked publisher or author for details.</p></section>{order}</div>
      <section class="detail-section"><div class="section-head"><h2>Worth the <em>hype?</em></h2><p>Community ratings are based on approved reader submissions, never invented.</p></div><div class="panel hype-poll"><h3>Worth the hype?</h3><div data-poll="hype:{e(b['id'])}"></div></div><div data-community-scope="book:{e(b['id'])}" data-community-mode="review"></div><noscript><p>Enable JavaScript to read or submit community reviews.</p></noscript></section>
      <section class="detail-section"><div class="section-head"><h2>Try these <em>next.</em></h2><a href="/books.html#hangover">Find more matches ↗</a></div><div class="cards">{''.join(smallbook(x) for x in related(b))}</div></section>
    </article>'''
    write('books/'+b['id']+'.html',doc(b['title']+' by '+b['author'],b['hook'],'/books/'+b['id'],body,'Spice shelf',('books-data.js','reading-room.js','community.js'),scope=b['id']))
# Data serves the original homepage and reading room.
write('books-data.js','/* Generated from content/books.json by tools/build_content.py. */\nconst books = '+json.dumps(books,ensure_ascii=False,separators=(',',':'))+';\n')
write('release-data.js','/* Generated from content/releases.json by tools/build_content.py. */\nconst releases = '+json.dumps(releases,ensure_ascii=False,separators=(',',':'))+';\n')
# Release Radar supports dates at day or month precision without inventing exact dates.
def release_card(r):
    dated=fmt(r['date']) if r['precision']=='day' else date.fromisoformat(r['date']).strftime('%B %Y')
    cover=(f'<div class="release-cover cover-art" data-cover-book="release-{e(r["id"])}" data-cover-title="{e(r["title"])}"><span class="cover-placeholder"><strong>{e(r["title"])}</strong><small>{e(r["author"])}</small></span></div>' if r.get('isbn') else '')
    source=f'<a href="{e(r["url"])}">Source listing ↗</a>'
    if r.get('secondary'):source+=f'<a href="{e(r["secondary"])}">Additional source ↗</a>'
    if r.get('article'):source+=f'<a href="/journal/{e(r["article"])}.html">Read the rumor watch ↗</a>'
    return f'''<article id="release-{e(r['id'])}" class="card release-card" data-release data-genre="{e(r['genre'])}" data-month="{r['date'][:7]}" data-precision="{r['precision']}" data-date="{r['date']}">{cover}<div class="card-body"><span class="release-badge">{e(r.get('status','Release listed'))}</span><p class="kicker">{e(r['genre'].upper())} / {e(r['kind'].upper())}</p><h3>{e(r['title'])}</h3><p class="author">{e(r['author'])}</p><time datetime="{r['date'] if r['precision']=='day' else r['date'][:7]}">{dated}</time><p class="countdown" hidden></p><p>{e(r['description'])}</p><div class="release-actions">{source}<button class="pill secondary" type="button" data-save-release="{e(r['id'])}">Add to My Room +</button></div><p data-save-feedback role="status"></p></div></article>'''
months=sorted(set(r['date'][:7] for r in releases))
groups=''.join('<section class="release-section" data-release-group="'+m+'"><h2>'+date.fromisoformat(m+'-01').strftime('%B %Y')+'</h2><div class="release-grid">'+''.join(release_card(r) for r in sorted([x for x in releases if x['date'][:7]==m],key=lambda x:(x['precision']!='day',x['date'],x['title'])))+'</div></section>' for m in months)
watch=[("Empyrean book four","Rebecca Yarros","In development","No title or publication date verified. The graphic novel has its own separate date.","empyrean-book-four"),("Fourth Wing television series","Amazon MGM / Outlier Society","Adaptation in development","No premiere date or complete cast verified in our coverage.","fourth-wing-screen")]
watchcards=''.join(f'<article class="card"><div class="card-body"><span class="release-badge watch">{e(s)}</span><h3>{e(t)}</h3><p class="author">{e(a)}</p><p>{e(d)}</p><a href="/journal/{e(article)}.html">Read our watchlist ↗</a></div></article>' for t,a,s,d,article in watch)
radar='''<div class="wrap radar"><p class="kicker"><span class="dot"></span> RELEASE RADAR</p><h1>Mark your<br><em>calendar.</em></h1><p class="intro">The books we're watching next. Add releases to your private reading room, or peek at the rumor watchlist when the date isn't set.</p><p class="radar-meta">Publisher, author and bookseller listings; latest additions checked December 25, 2026. Dates and editions can change. Month-only listings don't have daily countdowns.</p><div class="release-filters panel"><label for="release-genre">Genre</label><select id="release-genre"><option value="">All genres</option><option>Romantasy</option><option>Contemporary</option><option>Sports romance</option><option>Dark romance</option></select><label for="release-month">Month</label><select id="release-month"><option value="">All months</option>'''+''.join(f'<option value="{m}">{date.fromisoformat(m+"-01").strftime("%B %Y")}</option>' for m in months)+'''</select><p role="status" id="release-count"></p></div>'''+groups+'''<section class="detail-section" id="watchlist"><div class="section-head"><h2>Still on our <em>radar.</em></h2><p>Projects without a verified publication or premiere date. No made-up countdowns.</p></div><div class="cards">'''+watchcards+'''</div><div class="actions"><a class="pill secondary" href="/editorial.html#rumor-watch">Read the Rumor Mill ↗</a></div></section></div>'''
write('news.html',doc('Release Radar','Upcoming romance and romantasy books, verified release listings, countdowns and watchlist.','/news',radar,'Release Radar',('books-data.js','release-data.js','reading-room.js','release-radar.js')))
# Editorial cards and individual articles
def journal_card(a):
    picture=('<img src="/assets/stormside-editorial.webp" alt="A burgundy book on a windowsill overlooking a stormy sea" width="1200" height="800" loading="lazy">' if a['id']=='stormside' else f'<div class="journal-symbol theme-{e(a["theme"])}" aria-hidden="true"><span>{e(a["glyph"])}</span></div>')
    return f'''<article class="card journal-card">{picture}<div class="card-body"><p class="kicker">{e(a['category'])} · {e(a['status'])}</p><h3><a href="/journal/{a['id']}.html">{e(a['title'])}</a></h3><p>{e(a['dek'])}</p><p class="notes">{fmt(a['date'])}</p><a class="pill secondary" href="/journal/{a['id']}.html">Read the story ↗</a></div></article>'''
feature=articles[0]
news_cards=''.join(journal_card(a) for a in articles if a['category']=='Book news')
rumor_cards=''.join(journal_card(a) for a in articles if a['category']=='Rumor watch' and a['id']!=feature['id'])
journal=f'''<div class="wrap editorial"><p class="kicker"><span class="dot"></span> THE READING CLUB / EDITORIAL</p><h1>The Midnight<br><em>Edition.</em></h1><p class="intro">The bookish group chat, with receipts. Original editorial, confirmed news, and a place to put the theories that are keeping you awake.</p><p class="notes">News is sourced; theories and opinions are labeled. <a href="/community-policy.html#editorial">How we report ↗</a></p>
<section class="journal-feature" aria-labelledby="feature-title"><img src="/assets/stormside-editorial.webp" alt="A burgundy book on a windowsill overlooking a stormy sea" width="1200" height="800" loading="eager"><div><p class="kicker">RUMOR WATCH / {e(feature['status'])}</p><h2 id="feature-title">{e(feature['title'])}</h2><p>{e(feature['dek'])}</p><a class="pill primary" href="/journal/stormside.html">Read the story ↗</a></div></section>
<section class="detail-section" id="rumor-watch"><div class="section-head"><h2>The rumor <em>mill.</em></h2><p>What's confirmed, what's still open, and the theories we're not calling news.</p></div><div class="cards">{rumor_cards}</div></section>
<section class="detail-section"><div class="section-head"><h2>Bookish <em>headlines.</em></h2><a href="/news.html">View release dates ↗</a></div><div class="cards">{news_cards}</div></section><p class="signoff">Yours in the margins,<br><strong>After the Last Page.</strong></p></div>'''
write('editorial.html',doc('The Midnight Edition','Original BookTok news, release updates, editorial opinions, and clearly labeled rumor watches.','/editorial',journal,'Midnight Edition',og_image='assets/stormside-editorial.webp'))
for a in articles:
    sections=''.join(f'<section><h2>{e(s["heading"])}</h2>'+''.join(f'<p>{e(p)}</p>' for p in s['paragraphs'])+'</section>' for s in a['sections'])
    source_list=''.join(f'<li><a href="{e(s["url"])}">{e(s["label"])} ↗</a></li>' for s in a['sources'])
    related_book=next(b for b in books if b['id']==a['related'])
    image='<img class="article-art" src="/assets/stormside-editorial.webp" alt="A burgundy book, folded paper and pencil by a rain-spattered window" width="1200" height="800"><p class="caption">Original AI-assisted editorial illustration; not official book artwork.</p>' if a['id']=='stormside' else ''
    release_link=f'<a class="pill secondary" href="/news.html#release-{e(a["release"])}">See the release listing ↗</a>' if a.get('release') else ''
    body=f'''<article class="wrap article-page"><p class="crumb"><a href="/editorial.html">The Midnight Edition</a> / {e(a['category'])}</p><header><p class="kicker"><span class="dot"></span> {e(a['category'].upper())} · {e(a['status'])}</p><h1>{e(a['title'])}</h1><p class="article-dek">{e(a['dek'])}</p><p class="article-meta">The Midnight Edition · <time datetime="{a['date']}">{fmt(a['date'])}</time> · Sources checked {fmt(a['date'])}</p></header>{image}<div class="article-copy">{sections}<p class="signoff">Yours in the margins,<br><strong>After the Last Page.</strong></p><aside class="panel"><h2>Our receipts.</h2><p>Sources for the factual claims. Editorial opinions and questions are ours.</p><ul>{source_list}</ul><p class="notes">Release information may change; confirm current details with the source.</p></aside><div class="actions"><a class="pill primary" href="{booklink(related_book)}">Explore {e(related_book['title'])}</a>{release_link}<a class="pill secondary" href="/editorial.html">Back to the edition ↗</a></div><section class="detail-section"><h2>In the <em>margins.</em></h2><p>Share your theory or reaction. Label spoilers and mark speculation as speculation.</p><div data-community-scope="article:{e(a['id'])}" data-community-mode="comment"></div></section></div></article>'''
    write('journal/'+a['id']+'.html',doc(a['title'],a['dek'],'/journal/'+a['id'],body,'Midnight Edition',('community.js',),og_image='assets/stormside-editorial.webp' if a['id']=='stormside' else None))
# Sitemaps for genuine static routes. Omit the private moderation tool.
routes=['/','/quizzes','/news','/editorial','/club','/room','/community-policy']+['/books/'+b['id'] for b in books]+['/journal/'+a['id'] for a in articles]
write('sitemap.xml','<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">'+''.join(f'<url><loc>{BASE}{e(r)}</loc></url>' for r in routes)+'</urlset>\n')
write('robots.txt','User-agent: *\nAllow: /\nDisallow: /api/\nDisallow: /moderate\nSitemap: '+BASE+'/sitemap.xml\n')
config=SITE/'functions/_shared/community-config.js'
if config.exists():
    raw=config.read_text()
    raw=re.sub(r'export const bookIds=.*?;', 'export const bookIds='+json.dumps([b['id'] for b in books],separators=(',',':'))+';',raw,count=1)
    raw=re.sub(r'export const articleIds=.*?;', 'export const articleIds='+json.dumps([a['id'] for a in articles],separators=(',',':'))+';',raw,count=1)
    config.write_text(raw)
print(f'Generated {len(books)} book pages, {len(releases)} release listings, {len(articles)} editorial articles.')

# Rebuild the shared magazine branding and directory after the static content.
import runpy
runpy.run_path(str(ROOT/'tools/brand_site.py'),run_name='__main__')

