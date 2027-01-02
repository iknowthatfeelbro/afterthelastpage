// Redirect public pages to the canonical custom domain. Preserve old-origin guest/account access during migration.
const PUBLIC = new Set(["/january-romantasy","/valentines","/creators","/book-hangover","/contributors","/","/books","/quizzes","/news","/editorial","/club","/community-policy","/authors","/series","/shop","/videos","/watch","/events","/contact","/daily","/match","/whats-new","/blind-date","/newsletter","/privacy","/terms","/books/wing","/books/court","/books/serpent","/books/hypothesis","/books/ice","/books/lights","/books/daggermouth","/books/quicksilver","/books/heated","/books/vow","/books/shield","/books/throne","/books/zodiac","/books/veins","/books/spanish","/books/hate","/books/hating","/books/charlie","/books/butcher","/books/caught","/books/starside","/books/iron-flame","/books/onyx-storm","/books/mist-fury","/books/splintered-harmony","/books/rites-starling","/books/long-game","/books/peculiar-stars","/books/wings-ruin","/books/frost-starlight","/books/silver-flames","/books/gothikana","/books/firebird","/books/bloodsinger","/books/brimstone","/books/knight-moth","/books/alchemised","/books/bride","/books/divine-rivals","/books/one-dark-window","/books/two-twisted-crowns","/books/bridge-kingdom","/books/fate-inked-blood","/books/ashes-star-cursed","/books/blood-hercules","/books/bonds-hercules","/books/the-coven","/books/mate","/books/seven-year-slip","/journal/stormside","/journal/december-29-romantasy","/journal/hercules-2027-watch","/journal/gothic-romantasy-starter","/journal/january-2027-reading-list","/journal/arkana-gothikana","/journal/fae-alchemy-screen-watch","/journal/empyrean-book-four","/journal/acotar-january","/journal/fourth-wing-screen","/journal/seven-and-the-swift","/journal/unrivaled-news","/authors/alex-aster","/authors/alexis-calder","/authors/ali-hazelwood","/authors/amy-lea","/authors/amy-pennza","/authors/ana-huang","/authors/ashley-poston","/authors/braidee-otto","/authors/brigitte-knightley","/authors/brynne-weaver","/authors/callie-hart","/authors/cara-bastone","/authors/carissa-broadbent","/authors/caroline-peckham-susanne-valenti","/authors/danielle-l-jensen","/authors/devney-perry","/authors/elena-armas","/authors/elise-kova","/authors/elle-kennedy","/authors/emma-macdonald","/authors/fallon-english","/authors/falon-ballard","/authors/greer-rivers","/authors/h-m-wolfe","/authors/hannah-bonam-young","/authors/hannah-grace","/authors/harper-l-woods","/authors/heba-al-wasity","/authors/isabel-sterling","/authors/ivy-rose","/authors/jaclyn-rodriguez","/authors/jasmine-mas","/authors/juliette-cross","/authors/kalie-cassidy","/authors/kerri-maniscalco","/authors/lana-harper","/authors/leena-kazak","/authors/lindsay-bowen","/authors/lucy-helen-howell","/authors/m-g-hauck","/authors/max-walker","/authors/mei-goodwin","/authors/navessa-allen","/authors/olivia-rose-darling","/authors/rachel-gillig","/authors/rachel-reid","/authors/rebecca-ross","/authors/rebecca-yarros","/authors/roseanne-a-brown","/authors/runyx","/authors/s-e-whitlock","/authors/sally-thorne","/authors/sam-cameron","/authors/sarah-j-maas","/authors/senlinyu","/authors/stephanie-burgis","/authors/suzanne-rindell","/authors/zoey-draven","/journal/winter-romantasy-release-watch","/journal/january-5-romantasy-editions"]);
export async function onRequest(context) {
  const u = new URL(context.request.url);
  if (context.request.method === 'GET' || context.request.method === 'HEAD') {
    const route = u.pathname.replace(/\.html$/, '').replace(/\/$/, '') || '/';
    const normalized = route === '/index' ? '/' : route;
    const isPublic = PUBLIC.has(normalized) || /^\/read\/[^/]+$/.test(normalized) || ['/sitemap.xml','/publication-sitemap','/feed.xml','/robots.txt'].includes(normalized);
    if ((u.hostname === 'www.afterlastpage.com' && !u.pathname.startsWith('/.well-known/')) || (u.hostname === 'after-the-last-page.pages.dev' && isPublic)) {
      u.protocol = 'https:'; u.hostname = 'afterlastpage.com'; u.port = '';
      if (isPublic && normalized !== route) u.pathname = '/';
      return Response.redirect(u.toString(), 301);
    }
  }
  const response=await context.next();
  // Version the common brand script in existing static and dynamically rendered public headers.
  // Keep existing redirects, non-HTML assets, API bodies and private admin pages intact.
  if(context.request.method==='GET'&&response.ok&&response.headers.get('Content-Type')?.includes('text/html')){
    return new HTMLRewriter().on('head',{element(el){el.append('<link rel="stylesheet" href="/reader-mobile.css">',{html:true})}}).on('script[src]',{element(element){
      const src=element.getAttribute('src')||'';
      if(/^\/?(?:account-store|account|featured-quiz|quizzes|result-share|gtm|entry|community)\.js(?:\?|$)/.test(src))element.setAttribute('src','/'+src.split('?')[0].replace(/^\//,'')+'?v=reader3');
      if(!/^(?:https?:)?\/\//i.test(src)&&/(?:^|\/)brand\.js(?:\?|$)/.test(src))element.setAttribute('src','/brand.js?v=reader3');
    }}).transform(response);
  }
  return response;
}
