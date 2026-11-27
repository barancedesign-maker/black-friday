// Deal finder app: a tiny hash router over the checked deals in data.js.
// Routes: #/ is the searchable, filterable list; #/deal/<slug> is one deal.
// Filter state lives in memory so going back from a deal keeps your place.
import { DEALS } from './data.js';
import { detailView, listView, notFoundView, pctOff, saving } from './views.js';

const app = document.getElementById('app');
const state = { q: '', store: 'All stores', category: 'All categories', minOff: 0, verdict: 'all', sort: 'off' };

const stores = [...new Set(DEALS.map((d) => d.store))].sort();
const categories = [...new Set(DEALS.map((d) => d.category))].sort();

function visibleDeals() {
  const q = state.q.trim().toLowerCase();
  const list = DEALS.filter((d) => {
    if (q && !`${d.name} ${d.store} ${d.category}`.toLowerCase().includes(q)) return false;
    if (state.store !== 'All stores' && d.store !== state.store) return false;
    if (state.category !== 'All categories' && d.category !== state.category) return false;
    if (pctOff(d) < state.minOff) return false;
    if (state.verdict !== 'all' && d.verdict !== state.verdict) return false;
    return true;
  });
  if (state.sort === 'off') list.sort((a, b) => pctOff(b) - pctOff(a));
  if (state.sort === 'saving') list.sort((a, b) => saving(b) - saving(a));
  if (state.sort === 'price') list.sort((a, b) => a.price - b.price);
  return list;
}

function renderList() {
  app.innerHTML = listView(visibleDeals(), stores, categories, state);
  const on = (id, event, fn) => document.getElementById(id)?.addEventListener(event, fn);
  on('f-q', 'input', (e) => { state.q = e.target.value; rerenderKeepFocus(); });
  on('f-store', 'change', (e) => { state.store = e.target.value; renderList(); });
  on('f-cat', 'change', (e) => { state.category = e.target.value; renderList(); });
  on('f-off', 'change', (e) => { state.minOff = Number(e.target.value); renderList(); });
  on('f-verdict', 'change', (e) => { state.verdict = e.target.value; renderList(); });
  on('f-sort', 'change', (e) => { state.sort = e.target.value; renderList(); });
}

// Re-rendering on every keystroke would lose the caret in the search box, so
// only the grid and the hero count are refreshed while typing.
function rerenderKeepFocus() {
  const deals = visibleDeals();
  const grid = app.querySelector('.grid');
  if (grid) {
    const fresh = document.createElement('template');
    fresh.innerHTML = listView(deals, stores, categories, state);
    grid.replaceWith(fresh.content.querySelector('.grid'));
    const sub = app.querySelector('.hero-sub');
    if (sub) sub.innerHTML = fresh.content.querySelector('.hero-sub').innerHTML;
  } else {
    renderList();
  }
}

function route() {
  const hash = location.hash || '#/';
  const dealMatch = hash.match(/^#\/deal\/([\w-]+)$/);
  if (dealMatch) {
    const deal = DEALS.find((d) => d.slug === dealMatch[1]);
    if (!deal) {
      app.innerHTML = notFoundView();
    } else {
      const others = DEALS.filter((d) => d.slug !== deal.slug && d.category === deal.category).slice(0, 3);
      const fill = others.length >= 3 ? others : [...others, ...DEALS.filter((d) => d.slug !== deal.slug && d.category !== deal.category)].slice(0, 3);
      app.innerHTML = detailView(deal, fill);
    }
    window.scrollTo(0, 0);
    return;
  }
  renderList();
}

window.addEventListener('hashchange', route);

// Keyboard shortcut: "/" jumps to the search box from anywhere on the list,
// Escape clears the search again.
document.addEventListener('keydown', (e) => {
  const box = document.getElementById('f-q');
  if (!box) return;
  if (e.key === '/' && document.activeElement !== box) {
    e.preventDefault();
    box.focus();
  } else if (e.key === 'Escape' && document.activeElement === box) {
    state.q = '';
    box.value = '';
    rerenderKeepFocus();
  }
});

route();
