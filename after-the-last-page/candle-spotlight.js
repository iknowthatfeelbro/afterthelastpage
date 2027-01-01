/* One candle per initial page load. Static Book Hangover is the no-JavaScript fallback. */
(()=>{const link=document.getElementById("home-candle-feature");if(!link)return;const choices=[
  {
    "name": "Book Hangover",
    "url": "https://after-the-last-page.printify.me/product/37280706",
    "image": "/assets/preview/item-37280706.webp",
    "alt": "Book Hangover 9 oz amber soy candle lit on a wooden coaster beside a book and warm fairy lights",
    "tag": "Smells like emotional damage."
  },
  {
    "name": "Enemies to Lovers",
    "url": "https://after-the-last-page.printify.me/product/37280955",
    "image": "/assets/preview/item-37280955.webp",
    "alt": "Enemies to Lovers 9 oz amber soy candle lit on a wooden coaster beside a book and warm fairy lights",
    "tag": "The tension is everything."
  },
  {
    "name": "Shadow Daddy",
    "url": "https://after-the-last-page.printify.me/product/37280842",
    "image": "/assets/preview/item-37280842.webp",
    "alt": "Shadow Daddy 9 oz amber soy candle lit on a wooden coaster beside a book and warm fairy lights",
    "tag": "Morally gray. Dangerously addictive."
  }
];const choice=choices[Math.floor(Math.random()*choices.length)];const img=document.getElementById("home-candle-image");document.getElementById("home-candle-name").textContent=choice.name;document.getElementById("home-candle-line").textContent=choice.tag;link.href=choice.url;img.alt=choice.alt;if(img.getAttribute("src")!==choice.image)img.src=choice.image;})();
