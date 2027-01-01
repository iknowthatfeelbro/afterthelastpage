"""Homepage composition, shared by the checked-in homepage and content builder."""
from html import escape
from datetime import date
from urllib.parse import quote
import re

def e(value): return escape(str(value), quote=True)

# Editor's selection, not a popularity ranking. All are existing catalog IDs.
PICKS = ('wing', 'one-dark-window', 'hypothesis', 'court', 'bridge-kingdom', 'ice', 'lights', 'heated', 'seven-year-slip', 'mate')
TROPES = ('Enemies to lovers', 'Rivals to lovers', 'Fake dating', 'Forced proximity', 'Slow burn')

def head(title, href, label):
    return f'<div class="section-head"><h2>{e(title)}</h2><a href="{e(href)}">{e(label)} <span aria-hidden="true">→</span></a></div>'

def pretty_date(d):
    return date.fromisoformat(d).strftime('%b %d').replace(' 0', ' ')

def build_home(books, releases, articles, events):
    catalog={b['id']:b for b in books}
    picks=[]
    for key in PICKS:
        b=catalog.get(key)
        if not b: continue
        title=e(b['title']); author=e(b['author']); genre=e(b['genre'])
        picks.append(f'''<article class="radar-book">
          <a class="radar-cover cover-art" href="/books/{key}.html" data-cover-book="{key}" data-cover-title="{title}" data-cover-genre="{genre}" aria-label="Explore {title}">
            <span class="cover-placeholder"><span>{genre}</span><strong>{title}</strong><small>{author}</small></span>
          </a>
          <h3><a href="/books/{key}.html">{title}</a></h3><p class="radar-author">{author}</p>

        </article>''')
    hero='''<section class="wrap social-hero" aria-labelledby="hero-title">
      <div class="social-hero-copy"><h1 id="hero-title">Find your next read.</h1>
        <p>Romance, romantasy, book news and a community of readers.</p>
        <form action="/search.html" method="get" class="home-search"><label class="sr-only" for="home-query">Search books, authors and tropes</label><input id="home-query" name="q" type="search" placeholder="Search books, authors, tropes…" maxlength="150"><button type="submit" class="pill primary">Search</button></form>
        <div class="home-quick-tools"><a href="/books.html">Browse all books</a><a href="/match.html">Book Match →</a><a href="/blind-date.html">Blind date with a book →</a><a href="/shop.html">Bookish shop →</a></div>
      </div>
      <img class="social-hero-photo" src="/assets/reading-nook.webp" alt="An open, tabbed novel, stacked hardbacks and iced coffee in a sunlit reading nook" width="1440" height="810" fetchpriority="high">
    </section>'''
    radar='<section class="wrap radar-shelf" aria-labelledby="radar-title"><div class="section-head"><h2 id="radar-title">Books on our radar</h2><a href="/books.html">All books <span aria-hidden="true">→</span></a></div><div class="radar-rail" aria-label="Editorial book picks" tabindex="0">'+''.join(picks)+'</div><p class="cover-credit">Swipe or scroll for more · Covers via <a href="https://openlibrary.org/">Open Library</a>; editions may vary.</p></section>'
    browse='<div class="wrap home-discovery-links"><span>Browse by trope:</span>'+''.join(f'<a href="/books.html?trope={quote(t)}#shelf">{e(t)}</a>' for t in TROPES[:3])+'<a href="/books.html#hangover">Find similar books →</a></div>'
    stories=''.join(f'<a href="/journal/{e(a["id"])}.html"><span class="event-type">{e(a["category"])}</span><strong>{e(a["title"])}</strong></a>' for a in articles[1:4])
    news=f'''<section class="social-news" aria-label="Book news and rumors">
      {head('The latest in books','/editorial.html','All news')}
      <div id="home-editorial" class="brief-stories">
        <a class="brief-lead" href="/journal/stormside.html"><img src="/assets/stormside-editorial.webp" width="1200" height="800" alt="Book beside a rain-streaked coastal window" loading="lazy"><div><p class="event-type">Release watch</p><h3>Stormside: what we know so far</h3><p>Verified details and the questions still unanswered about Alex Aster’s Starside sequel.</p></div></a>
        <div class="brief-list">{stories}</div>
      </div>
    </section>'''
    quiz='''<section id="quiz" class="social-quiz" aria-labelledby="quiz-title">
      <div class="section-head"><h2>Featured quiz</h2><a href="/quizzes.html">All quizzes →</a></div>
      <h3 id="quiz-title">Who’s your BookTok twin?</h3><p>Six questions to find your fictional counterpart.</p>
      <div id="quiz-box" class="quiz-box"><img class="featured-quiz-art" src="/featured-quiz.webp" alt="Four illustrated heroine archetypes, from dragon riders and fae courts to a contemporary scholar" width="1200" height="800" loading="lazy" decoding="async"><button id="start" class="pill primary" type="button">Start the quiz <span aria-hidden="true">→</span></button></div>
    </section>'''
    row='<div class="wrap social-features">'+news+quiz+'</div>'
    release_rows=''.join(f'<a class="brief-release" href="/news.html#release-{e(r["id"])}"><time datetime="{e(r["date"])}">{e(pretty_date(r["date"]))}</time><span><strong>{e(r["title"])}</strong><small>{e(r["author"])}</small></span></a>' for r in sorted(releases,key=lambda r:r["date"])[:3])
    event_rows=''.join(f'<article><p class="event-type">{e(v["kind"])}</p><h3><a href="/events.html#{e(v["id"])}">{e(v["title"])}</a></h3><p class="notes">{e(pretty_date(v["start"]))} · {e(v["location"])}</p></article>' for v in events[:1])
    schedule=f'''<section class="wrap daily-bottom" aria-label="Releases, events and community">
      <section class="daily-releases">{head('Upcoming releases','/news.html','Full calendar')}<div id="home-releases">{release_rows}</div></section>
      <div class="daily-explore">
        <section class="daily-event">{head('Next book event','/events.html','All events')}<div id="home-events" class="home-event-grid">{event_rows}</div></section>
        <aside class="home-candle-spotlight candle-spotlight-compact" aria-label="Featured bookish candle"><a class="candle-spotlight-link" id="home-candle-feature" href="https://after-the-last-page.printify.me/product/37280706"><img id="home-candle-image" src="https://images-api.printify.com/mockup/6b3713449b04408a850247e3/105857/104177/book-hangover-bookish-9oz-amber-soy-candle.jpg?camera_label=context-1&amp;revision=1798771583081&amp;s=400" alt="Book Hangover 9 oz amber soy candle lit on a wooden coaster beside a book and warm fairy lights" width="400" height="400" decoding="async" loading="lazy"><div class="candle-spotlight-copy"><span class="candle-spotlight-kicker">The After Dark Collection</span><strong id="home-candle-name">Book Hangover</strong><span id="home-candle-line">Smells like emotional damage.</span><span class="candle-spotlight-price">$20 <span aria-hidden="true">·</span> 9 oz</span><span class="candle-spotlight-action">Shop candle <span aria-hidden="true">→</span></span></div></a><a class="candle-all-link" href="/shop.html#candles">Explore all candles →</a></aside>
        <a class="daily-video" href="/videos.html"><img src="/assets/video-poster.jpg" alt="" loading="lazy" width="540" height="960"><span><small>BookTok videos</small><strong>Stormside release watch</strong><span>Watch &amp; shuffle →</span></span></a>
        <a class="daily-club" href="/club.html"><span><strong>Reading club</strong><small>Reviews, polls and reader discussions.</small></span><span aria-hidden="true">→</span></a>
      </div>
    </section>'''
    return hero+radar+browse+row+schedule+'<noscript><p class="wrap">Enable JavaScript to play the quiz, or <a href="/books.html">browse books</a>.</p></noscript>'

def build_books(shelf,hangover):
    follows='''<div class="wrap book-extras"><section id="home-following" hidden><h2>Updates from your follows</h2><div id="following-updates"></div><a href="/room.html">View My Room →</a></section><section id="home-trending" hidden><h2>Most discussed books</h2><p class="notes">Approved reader posts in the past 30 days.</p><div id="trending-books"></div></section></div>'''
    # Keep the filter, roulette and recommendation DOM contracts; put the actual books before the roulette.
    shelf=shelf.replace('Find your next book','Explore all books')
    if 'id="shelf-title" tabindex="-1"' not in shelf: shelf=shelf.replace('id="shelf-title"','id="shelf-title" tabindex="-1"')
    roulette=re.search(r'<aside class="roulette".*?</aside>',shelf,re.S)
    if roulette:
        roulette_html=roulette.group()
        shelf=shelf[:roulette.start()]+shelf[roulette.end():]
        shelf=shelf.replace('<details class="shelf-sources">',roulette_html+'<details class="shelf-sources">',1)
    scale=re.search(r'<p class="scale">.*?</p>',shelf,re.S)
    if scale and 'class="shelf-sources spice-key"' not in shelf:
        scale_html='<details class="shelf-sources spice-key"><summary>How our spice ratings work</summary>'+scale.group()+'</details>'
        shelf=shelf[:scale.start()]+scale_html+shelf[scale.end():]
    shelf=shelf.replace('<h2 id="shelf-title" tabindex="-1">Explore all books</h2>','<h1 id="shelf-title" tabindex="-1">Discover books</h1>')
    hangover=hangover.replace('<p class="kicker"><span class="dot"></span> RECOMMENDATIONS</p>','')
    return re.sub(r"[ \t]+(?=\n)","",shelf)+hangover+follows+'<noscript><p class="wrap">Enable JavaScript for filters, book recommendations and saving books.</p></noscript>'

