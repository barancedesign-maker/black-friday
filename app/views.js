// Rendering helpers for the deal finder: pure functions from data to HTML
// strings, so main.js only has to wire up state and events.
import { CHECKED_LABEL, DEALS } from './data.js';

// Deal names and sources are our own data, but the search box echoes the
// reader's typing back into an attribute — escape it like anything untrusted.
export function esc(s) {
  return s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');
}

export function money(n) {
  return Number.isInteger(n) ? `$${n}` : `$${n.toFixed(2)}`;
}

export function pctOff(deal) {
  return Math.round((1 - deal.price / deal.usual) * 100);
}

export function saving(deal) {
  return Math.round((deal.usual - deal.price) * 100) / 100;
}

const VERDICTS = {
  'new-low': { label: 'NEW LOW', cls: 'v-new' },
  strong: { label: 'STRONG DEAL', cls: 'v-strong' },
  routine: { label: 'FAIR PRICE', cls: 'v-routine' },
};

export function verdictBadge(deal) {
  const v = VERDICTS[deal.verdict];
  return `<span class="badge ${v.cls}">${v.label}</span>`;
}

export function dealCard(deal) {
  return `
  <article class="card">
    <div class="card-top">
      <span class="store">${deal.store}</span>
      ${verdictBadge(deal)}
    </div>
    <h3 class="card-name"><a href="#/deal/${deal.slug}">${deal.name}</a></h3>
    <p class="card-cat">${deal.category}</p>
    <p class="price-row">
      <span class="price">${money(deal.price)}</span>
      <span class="usual">${money(deal.usual)}</span>
      <span class="off">−${pctOff(deal)}%</span>
    </p>
    <p class="card-note">${deal.verdictNote}</p>
    <div class="card-actions">
      <a class="btn btn-detail" href="#/deal/${deal.slug}">Details</a>
      <a class="btn btn-store" href="${deal.storeUrl}" target="_blank" rel="noopener">View at ${deal.store} →</a>
    </div>
    <p class="checked">Checked ${CHECKED_LABEL} · via ${deal.source}</p>
  </article>`;
}

export function listView(deals, stores, categories, state) {
  const storeOpts = ['All stores', ...stores]
    .map((s) => `<option ${s === state.store ? 'selected' : ''}>${s}</option>`).join('');
  const catOpts = ['All categories', ...categories]
    .map((c) => `<option ${c === state.category ? 'selected' : ''}>${c}</option>`).join('');
  const cards = deals.length
    ? deals.map(dealCard).join('')
    : `<p class="empty">No deals match those filters. Try widening the discount or clearing the search.</p>`;
  const totalNew = DEALS.filter((d) => d.verdict === 'new-low').length;
  const totalStrong = DEALS.filter((d) => d.verdict === 'strong').length;
  return `
  <section class="hero">
    <h1>Black Friday deals that are <span class="hl">actually deals</span>.</h1>
    <p class="hero-sub">${deals.length} of the checked deals match. Every price below was verified against
    published Black Friday 2026 coverage on ${CHECKED_LABEL}, with the usual price next to it —
    and an honest verdict, including when a “sale” is nothing special.</p>
    <p class="hero-stats">${DEALS.length} deals checked · ${totalNew} new lows · ${totalStrong} strong deals · ${DEALS.length - totalNew - totalStrong} fair prices we would not rush for</p>
  </section>
  <section class="controls">
    <label class="ctl ctl-search">Search
      <input id="f-q" type="search" placeholder="Try “Sony”, “OLED”, “LEGO”…" value="${esc(state.q)}">
    </label>
    <label class="ctl">Store
      <select id="f-store">${storeOpts}</select>
    </label>
    <label class="ctl">Category
      <select id="f-cat">${catOpts}</select>
    </label>
    <label class="ctl">Discount
      <select id="f-off">
        <option value="0" ${state.minOff === 0 ? 'selected' : ''}>Any discount</option>
        <option value="30" ${state.minOff === 30 ? 'selected' : ''}>30% off or more</option>
        <option value="40" ${state.minOff === 40 ? 'selected' : ''}>40% off or more</option>
        <option value="50" ${state.minOff === 50 ? 'selected' : ''}>50% off or more</option>
      </select>
    </label>
    <label class="ctl">Verdict
      <select id="f-verdict">
        <option value="all" ${state.verdict === 'all' ? 'selected' : ''}>All verdicts</option>
        <option value="new-low" ${state.verdict === 'new-low' ? 'selected' : ''}>New low only</option>
        <option value="strong" ${state.verdict === 'strong' ? 'selected' : ''}>Strong deals</option>
        <option value="routine" ${state.verdict === 'routine' ? 'selected' : ''}>Fair prices</option>
      </select>
    </label>
    <label class="ctl">Sort
      <select id="f-sort">
        <option value="off" ${state.sort === 'off' ? 'selected' : ''}>Biggest % off</option>
        <option value="saving" ${state.sort === 'saving' ? 'selected' : ''}>Biggest $ saving</option>
        <option value="price" ${state.sort === 'price' ? 'selected' : ''}>Lowest price</option>
      </select>
    </label>
  </section>
  <section class="grid">${cards}</section>`;
}

export function detailView(deal, others) {
  const pct = pctOff(deal);
  const more = others.length
    ? `<h2 class="more-h">More checked deals</h2><section class="grid">${others.map(dealCard).join('')}</section>`
    : '';
  return `
  <p class="crumb"><a href="#/">← All deals</a></p>
  <article class="detail">
    <div class="card-top">
      <span class="store">${deal.store}</span>
      ${verdictBadge(deal)}
    </div>
    <h1 class="detail-name">${deal.name}</h1>
    <p class="card-cat">${deal.category} · sold by ${deal.store}</p>
    <div class="detail-prices">
      <div class="dp"><span class="dp-label">Sale price</span><span class="dp-sale">${money(deal.price)}</span></div>
      <div class="dp"><span class="dp-label">Usual price</span><span class="dp-usual">${money(deal.usual)}</span></div>
      <div class="dp"><span class="dp-label">You save</span><span class="dp-save">${money(saving(deal))} (−${pct}%)</span></div>
    </div>
    <div class="bar" role="img" aria-label="Sale price is ${100 - pct}% of the usual price">
      <div class="bar-fill" style="width:${100 - pct}%"></div>
    </div>
    <p class="bar-note">The bar shows the sale price against the usual price — shorter is cheaper.</p>
    <h2 class="detail-h">Is it really a deal?</h2>
    <p class="detail-note">${deal.verdictNote}</p>
    <dl class="facts">
      <div><dt>Store</dt><dd>${deal.store}</dd></div>
      <div><dt>Price checked</dt><dd>${CHECKED_LABEL} (${deal.checked})</dd></div>
      <div><dt>Reported by</dt><dd>${deal.source}</dd></div>
    </dl>
    <p><a class="btn btn-store btn-big" href="${deal.storeUrl}" target="_blank" rel="noopener">Check the live price at ${deal.store} →</a></p>
    <p class="checked">Prices move fast on Black Friday — confirm at the store before you buy.</p>
  </article>
  ${more}`;
}

export function notFoundView() {
  return `
  <p class="crumb"><a href="#/">← All deals</a></p>
  <article class="detail"><h1 class="detail-name">That deal is not in the finder.</h1>
  <p class="detail-note">It may have sold out or the link is stale. The full checked list is on the home page.</p></article>`;
}
