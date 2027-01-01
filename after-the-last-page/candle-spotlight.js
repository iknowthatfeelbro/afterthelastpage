/* One candle per initial page load. Static Book Hangover is the no-JavaScript fallback. */
(()=>{const link=document.getElementById("home-candle-feature");if(!link)return;const choices=[
  {
    "name": "Book Hangover",
    "url": "https://after-the-last-page.printify.me/product/37280706",
    "image": "https://images-api.printify.com/mockup/6b3713449b04408a850247e3/105857/104177/book-hangover-bookish-9oz-amber-soy-candle.jpg?camera_label=context-1&revision=1798771583081&s=400",
    "alt": "Book Hangover 9 oz amber soy candle lit on a wooden coaster beside a book and warm fairy lights",
    "tag": "Smells like emotional damage."
  },
  {
    "name": "Enemies to Lovers",
    "url": "https://after-the-last-page.printify.me/product/37280955",
    "image": "https://images-api.printify.com/mockup/6b371450badc3a65070ea726/105857/104177/enemies-to-lovers-bookish-9oz-amber-soy-candle.jpg?camera_label=context-1&revision=1798771809766&s=400",
    "alt": "Enemies to Lovers 9 oz amber soy candle lit on a wooden coaster beside a book and warm fairy lights",
    "tag": "The tension is everything."
  },
  {
    "name": "Shadow Daddy",
    "url": "https://after-the-last-page.printify.me/product/37280842",
    "image": "https://images-api.printify.com/mockup/6b371396badc3a65070ea6d3/105857/104177/shadow-daddy-bookish-9oz-amber-soy-candle.jpg?camera_label=context-1&revision=1798771707882&s=400",
    "alt": "Shadow Daddy 9 oz amber soy candle lit on a wooden coaster beside a book and warm fairy lights",
    "tag": "Morally gray. Dangerously addictive."
  }
];const choice=choices[Math.floor(Math.random()*choices.length)];const img=document.getElementById("home-candle-image");document.getElementById("home-candle-name").textContent=choice.name;document.getElementById("home-candle-line").textContent=choice.tag;link.href=choice.url;img.alt=choice.alt;if(img.getAttribute("src")!==choice.image)img.src=choice.image;})();
