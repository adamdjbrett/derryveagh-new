const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
const analytics = document.currentScript.dataset.analytics;

const follow = $(".author__urls-wrapper button");
follow?.addEventListener("click", () => {
  follow.setAttribute("aria-expanded", follow.classList.toggle("open"));
  $(".author__urls").classList.toggle("is--visible");
});

// Search: Pagefind loads the first time the panel opens.
async function toggleSearch() {
  const open = $(".search-content").classList.toggle("is--visible");
  $(".initial-content").classList.toggle("is--hidden", open);
  $(".search__toggle").setAttribute("aria-expanded", open);
  if (!open) $(".search__toggle").focus();
  if (open && !$("#search").firstChild) {
    document.head.append(Object.assign(document.createElement("link"), { rel: "stylesheet", href: "/pagefind/pagefind-ui.css" }));
    await import("/pagefind/pagefind-ui.js");
    new PagefindUI({ element: "#search", showSubResults: true });
  }
  if (open) $("#search input")?.focus();
}
$(".search__toggle").addEventListener("click", toggleSearch);
addEventListener("keydown", (event) => {
  if (event.key === "Escape" && $(".search-content.is--visible")) toggleSearch();
});

// Permalinks on headings
for (const heading of $$(".page__content :is(h1, h2, h3, h4, h5, h6)[id]")) {
  heading.insertAdjacentHTML("beforeend", `<a class="header-link" href="#${encodeURIComponent(heading.id)}" title="Permalink" aria-label="Permalink">#</a>`);
}

// Lightbox for links to images, with arrow keys for the rest of the page's images.
const images = $$("a[href]").filter((a) => /\.(jpe?g|png|gif|webp)$/i.test(a.pathname) && a.origin === location.origin);
if (images.length) {
  const box = document.createElement("dialog");
  box.className = "lightbox";
  box.innerHTML = '<img alt=""><p></p><button type="button" aria-label="Previous">&lsaquo;</button><button type="button" aria-label="Close">&times;</button><button type="button" aria-label="Next">&rsaquo;</button>';
  document.body.append(box);
  let current = 0;
  const show = (index) => {
    current = (index + images.length) % images.length;
    const link = images[current];
    Object.assign($("img", box), { src: link.href, alt: $("img", link)?.alt || link.title || link.ariaLabel || "" });
    $("p", box).textContent = link.title;
  };
  images.forEach((link, index) => link.addEventListener("click", (event) => {
    if (event.metaKey || event.ctrlKey) return;
    event.preventDefault();
    show(index);
    box.showModal();
  }));
  const [previous, close, next] = $$("button", box);
  previous.addEventListener("click", () => show(current - 1));
  next.addEventListener("click", () => show(current + 1));
  close.addEventListener("click", () => box.close());
  box.addEventListener("click", (event) => event.target === box && box.close());
  box.addEventListener("keydown", (event) => {
    if (event.key === "ArrowLeft") show(current - 1);
    if (event.key === "ArrowRight") show(current + 1);
  });
}

// YouTube sets cookies, so the player loads only when someone presses play.
for (const link of $$("[data-video]")) {
  link.addEventListener("click", (event) => {
    event.preventDefault();
    const frame = Object.assign(document.createElement("iframe"), {
      src: `https://www.youtube-nocookie.com/embed/${link.dataset.video}?autoplay=1`,
      title: link.textContent, allow: "autoplay; fullscreen", referrerPolicy: "strict-origin-when-cross-origin",
    });
    link.replaceWith(frame);
    frame.focus();
  });
}

// Flash: Ruffle is large, so it loads only when someone presses play.
for (const button of $$("[data-flash]")) {
  button.addEventListener("click", async () => {
    window.RufflePlayer ??= { config: { publicPath: "/ruffle-player/", autoplay: "on" } };
    if (!RufflePlayer.newest) await import("/ruffle-player/ruffle.js");
    const player = RufflePlayer.newest().createPlayer();
    player.tabIndex = 0;
    button.replaceWith(player);
    player.focus();
    // Scenes and buttons load relative to the SWF, not the page.
    player.load({ url: button.dataset.flash, base: new URL(".", new URL(button.dataset.flash, location)).href });
  });
}

// Analytics waits for the first interaction, or five seconds after load.
function startAnalytics() {
  if (window.dataLayer) return;
  window.dataLayer = [];
  window.gtag = function () { dataLayer.push(arguments); };
  gtag("js", new Date());
  gtag("config", analytics);
  document.head.append(Object.assign(document.createElement("script"), { async: true, src: `https://www.googletagmanager.com/gtag/js?id=${analytics}` }));
}
addEventListener("load", () => {
  for (const type of ["pointerdown", "keydown", "scroll"]) addEventListener(type, startAnalytics, { once: true, passive: true });
  setTimeout(startAnalytics, 5000);
  navigator.serviceWorker?.register("/sw.js");
});
