"""Companion layout and data pages. Invoked by brand_site.py before common navigation."""
import html, json, re
from pathlib import Path
ROOT=Path(__file__).resolve().parents[1]; SITE=ROOT/'after-the-last-page'; CONTENT=ROOT/'content'
def e(s):return html.escape(str(s),quote=True)
def event_card(v):
    return f'<article id="{e(v["id"])}" class="event-row" data-event-card data-event-id="{e(v["id"])}" data-kind="{e(v["kind"])}" data-start="{e(v["start"])}" data-end="{e(v["end"])}"><div class="event-date"><time datetime="{e(v["start"])}">{e(v["start"])}</time></div><div><p class="event-type">{e(v["kind"])}</p><h3>{e(v["title"])}</h3><p class="notes">{e(v["location"])} · {e(v["venue"])}</p><p>{e(v["summary"])}</p><p class="notes">{e(v["time"])}</p><div class="event-actions"><a href="{e(v["url"])}" target="_blank" rel="noopener noreferrer">Organizer details ↗</a><button type="button" class="pill secondary" data-calendar="{e(v["id"])}">Add to calendar</button></div></div></article>'
def run(page,out,books,releases,articles,author_data,slug):
    events=json.loads((CONTENT/'events.json').read_text()); bib=json.loads((CONTENT/'bibliographies.json').read_text())
    out('event-data.js','window.eventData='+json.dumps(events,ensure_ascii=False,separators=(',',':'))+';\n')
    out('events.html',page('Book events','Find midnight book releases, author appearances, signings and reader conventions.','/events','<h1>Book events</h1><p class="intro">Find release parties, book festivals and author appearances. Dates and venues come from the listed organizers; availability and schedules can change.</p><form class="panel event-filters" id="event-filters"><label class="form-field"><span>Search city, state, author or book</span><input id="event-query" type="search" placeholder="e.g. Kentucky, ACOTAR"></label><label class="form-field"><span>Event type</span><select id="event-kind"><option value="">All events</option><option>Midnight release</option><option>Author signing</option><option>Convention</option><option>Virtual event</option><option>Book club</option><option>Other</option></select></label><label class="form-field"><span>When</span><select id="event-when"><option value="upcoming">Upcoming</option><option value="all">All dates</option></select></label></form><p id="event-count" role="status"></p><div id="event-list" class="event-list">'+''.join(map(event_card,events))+'</div><p class="notes">Calendar downloads are all-day placeholders in the device calendar. Check local times on the organizer’s page. Last researched December 18, 2026.</p><section class="panel detail-section"><h2>Planning a release night?</h2><p>Check whether admission includes the book, when doors open, and whether preorders must be picked up at the event. For trips, confirm the event directly before booking travel.</p><a href="/news.html">Explore upcoming book releases ↗</a></section>',('event-data.js','companion.js')))
    # Selected titles are compact, not a claim of complete bibliographies.
    for a in author_data:
        name=a['name']; b=bib.get(name); path=SITE/'authors'/(a['id']+'.html'); s=path.read_text()
        s=s.replace('Books, upcoming releases and coverage on After the Last Page.',e(b['bio']) if b else 'Books, upcoming releases and coverage in our catalog.')
        s=s.replace('</button></div></div></div><section','</button> <a href="/room.html#following-list" class="text-button">My followed authors</a></div><p class="notes">Following adds matching updates to My Room and syncs across devices if you sign in.</p></div></div><section',1)
        if not b:
            sources=[x for x in books+releases if x['author']==name and x.get('url')]
            if sources:
                source=f'<section class="detail-section"><h2>Official book listings</h2><ul class="source-list">'+''.join(f'<li><a href="{e(x["url"])}" target="_blank" rel="noopener noreferrer">{e(x["title"])} · publisher / listing ↗</a></li>' for x in sources)+'</ul><p class="notes">We’re still expanding this author’s backlist; only sourced titles are included here.</p></section>'
                s=s.replace('<div class="cards" id="author-managed"',source+'<div class="cards" id="author-managed"',1)
        if b:
            seen={x['title'].casefold():x for x in books if x['author']==name}
            groups=''
            for g in b['groups']:
                tag='ul' if g.get('unordered') or 'standalone' in g['name'].lower() or 'selected' in g['name'].lower() else 'ol'
                parts=[]
                for title in g['titles']:
                    found=seen.get(title.casefold())
                    parts.append('<li>'+ (f'<a href="/books/{found["id"]}.html">{e(title)}</a>' if found else e(title))+'</li>')
                groups+=f'<div class="backlist-group"><h3>{e(g["name"])}</h3><{tag}>'+''.join(parts)+f'</{tag}><a class="notes" href="{e(g.get("source",b["source"]))}" target="_blank" rel="noopener noreferrer">Author / publisher guide ↗</a></div>'
            section=f'<section class="detail-section backlist" id="backlist"><div class="section-head"><h2>Selected bibliography</h2><a href="{e(b["source"])}" target="_blank" rel="noopener noreferrer">Official books ↗</a></div><p class="notes">Previous works and series, including books not yet reviewed on our site. Series are listed in order where available.</p><div class="backlist-grid">{groups}</div></section>'
            s=s.replace('<section class="detail-section">',section+'<section class="detail-section">',1)
        path.write_text(s)
    # Compose the visual discovery homepage without changing the shelf or quiz behavior.
    import importlib.util
    spec=importlib.util.spec_from_file_location('social_home',ROOT/'tools/social_home.py')
    social_home=importlib.util.module_from_spec(spec);spec.loader.exec_module(social_home)
    p=SITE/'index.html';s=p.read_text()
    start=s.index('<main id="main"');end=s.index('</main>',start)
    main=s[start:end]
    # On subsequent builds, the tools live in their own checked-in route.
    catalog_source=main if '<section id="shelf"' in main else (SITE/'books.html').read_text()
    def section(prefix):
        i=catalog_source.index(prefix); j=catalog_source.index('</section>',i)+len('</section>');return catalog_source[i:j]
    hangover=section('<section id="hangover"');shelf=section('<section id="shelf"')
    shelf=shelf.replace('<p class="kicker"><span class="dot"></span> DISCOVER</p>','').replace('Explore the book shelf','Find your next book')
    if 'id="show-more-books"' not in shelf:
        shelf=shelf.replace('<div id="books" class="cards"></div>','<div id="books" class="cards"></div><div class="shelf-more"><button id="show-more-books" class="pill secondary" type="button" hidden>Show more books</button></div>')
    book_page=page('Discover books','Browse romance and romantasy by genre, trope and spice, find similar reads or try TBR Roulette.','/books',social_home.build_books(shelf,hangover),('books-data.js','reading-room.js','site.js','discovery.js'),False,'book-browser')
    out('books.html',book_page.replace('<main id="main" class="wrap book-browser">','<main id="main" class="book-browser">'))
    s=s[:start]+'<main id="main" class="social-home daily-home">'+social_home.build_home(books,releases,articles,events)+s[end:]
    s=re.sub(r'<script src="(?:/)?site.js[^"]*" defer></script>','',s)
    if 'featured-quiz.js' not in s:s=s.replace('</head>','<script src="/featured-quiz.js?v=daily-1" defer></script></head>')
    if '/companion.js' not in s:s=s.replace('</head>','<script src="/event-data.js?v=companion-1" defer></script><script src="/companion.js?v=companion-1" defer></script></head>')
    p.write_text(s)
    # Video player starts with our own clip; third-party posts only after an editor approves.
    out('videos.html',page('BookTok videos','Shuffle reviewed public BookTok clips and original book-news videos.','/videos','<h1>BookTok video shuffle</h1><p class="intro">Discover short bookish videos, one at a time. We only include third-party posts an editor has reviewed for relevance and suitability.</p><div class="shuffle-layout"><section class="panel shuffle-panel" aria-labelledby="clip-title"><div class="video-controls"><button id="shuffle-prev" class="pill secondary" type="button">Previous</button><button id="shuffle-next" class="pill primary" type="button">Shuffle / next</button></div><div id="clip-player" class="clip-player"><video controls playsinline preload="none" poster="/assets/video-poster.jpg" aria-label="Stormside release watch"><source src="/assets/stormside-short.mp4" type="video/mp4"><track src="/assets/stormside-short.vtt" kind="captions" srclang="en" label="English" default></video></div><h2 id="clip-title">Stormside release watch</h2><p id="clip-credit" class="notes">After the Last Page · Original short</p><p id="clip-description">Alex Aster’s Starside sequel is listed for April 20, 2027. Plot details remain unconfirmed.</p><a id="clip-source" href="/journal/stormside.html">Read the linked story ↗</a><p id="clip-status" role="status" class="notes"></p></section><aside><section class="panel"><h2>How the shuffle works</h2><p>Each shuffle selects another approved clip. Creator videos stay on TikTok and load only after you choose to connect; we never download or reupload them. If a creator removes a post or disables embedding, use the original link or skip it.</p><label class="form-field"><span>Video source</span><select id="clip-filter"><option value="all">All approved videos</option><option value="tiktok">BookTok only</option><option value="original">After the Last Page originals</option></select></label><p id="clip-inventory" class="notes"></p></section><section class="panel detail-section"><h2>Discover more BookTok</h2><p>Explore TikTok’s own published community recommendations and creator spotlights.</p><ul class="source-list"><li><a href="https://newsroom.tiktok.com/the-booktok-communitys-2026-summer-reading-list?lang=en" target="_blank" rel="noopener noreferrer">2026 community reading list ↗</a></li><li><a href="https://newsroom.tiktok.com/tiktok-launches-new-booktok-prompt-ahead-of-national-year-of-reading-finale?lang=en-GB" target="_blank" rel="noopener noreferrer">BookTok creator gift recommendations ↗</a></li></ul></section></aside></div><section class="detail-section"><h2>Continue reading</h2><div class="actions"><a href="/editorial.html" class="pill secondary">Latest news</a><a href="/#quiz" class="pill secondary">Take a BookTok quiz</a></div></section>',('companion.js',)))
