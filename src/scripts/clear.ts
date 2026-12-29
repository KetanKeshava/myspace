/** Keeps the owl and the golden snitch off anything you need to tap, draw on or fill in. Mark it with data-clear.
    While it's behind them they slip to the edge of the screen and peek out, still in reach. */
const root = document.documentElement, areas = [...document.querySelectorAll<HTMLElement>('[data-clear]')];
export const covers = (left: number, top: number, right: number, bottom: number) => areas.some((el) => {
  const r = el.getBoundingClientRect();
  return r.width > 0 && r.left < right && r.right > left && r.top < bottom && r.bottom > top;
});

const owl = document.querySelector<HTMLElement>('.ask-owl'), nest = document.querySelector<HTMLElement>('.nest');
/** Where they sit when they're not peeking. Offsets ignore the slide itself. */
function check() {
  if (!owl || !nest) return;
  const disc = owl.querySelector<HTMLElement>('.disc')!, left = owl.offsetLeft + disc.offsetLeft, bottom = owl.offsetTop + owl.offsetHeight;
  root.classList.toggle('tucked', covers(Math.min(left, nest.offsetLeft) - 6, nest.offsetTop - 6, innerWidth, bottom + 6));
  if (covers(owl.offsetLeft, owl.offsetTop, left, bottom)) owl.classList.add('quiet');
}
let due = 0;
const soon = () => { due ||= requestAnimationFrame(() => { due = 0; check(); }); };
if (areas.length) {
  addEventListener('scroll', soon, { passive: true }); addEventListener('resize', soon);
  const size = new ResizeObserver(soon); size.observe(document.body); for (const el of areas) size.observe(el);
}
