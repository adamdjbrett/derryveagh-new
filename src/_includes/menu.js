// Inline, so the menu is right the first time it is painted: links that do not fit move into the dropdown.
{
  const find = (selector) => document.querySelector(selector);
  const visible = find(".visible-links");
  const hidden = find(".hidden-links");
  const menu = find(".greedy-nav__toggle");
  const links = [...visible.children];
  const overflows = () => visible.firstElementChild.getBoundingClientRect().left < visible.getBoundingClientRect().left - 16; // the first link has a 16px margin to spare
  const fit = () => {
    visible.append(...links);
    menu.classList.add("hidden");
    if (visible.scrollWidth <= visible.clientWidth && !overflows()) return;
    menu.classList.remove("hidden");
    while (visible.lastElementChild && overflows()) hidden.prepend(visible.lastElementChild);
  };
  const toggle = () => menu.setAttribute("aria-expanded", !hidden.classList.toggle("hidden"));
  fit();
  addEventListener("load", fit); // the logo has its width now
  addEventListener("resize", fit);
  menu.addEventListener("click", toggle);
  addEventListener("keydown", (event) => {
    if (event.key !== "Escape" || hidden.classList.contains("hidden")) return;
    toggle();
    menu.focus();
  });
}
