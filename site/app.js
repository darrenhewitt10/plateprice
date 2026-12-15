/* PlatePrice — app UI */
(function () {
  const { UNITS, UNIT_LIST, unitsFor, lineCost, analyze, DEMO } = window.PP;
  const KEY = 'plateprice.v1';
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => Array.from(el.querySelectorAll(s));
  const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = (n, d = 2) => (n < 0 ? '−$' : '$') + Math.abs(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const money0 = (n) => money(n, 0);
  const pct = (n, d = 1) => (isFinite(n) ? n.toFixed(d) : '0.0') + '%';
  const uid = (p) => p + '-' + Math.random().toString(36).slice(2, 8);
  const clone = (o) => JSON.parse(JSON.stringify(o));

  /* ---------- state ---------- */
  let S;
  function load() {
    try { const raw = localStorage.getItem(KEY); if (raw) { S = JSON.parse(raw); if (S && S.dishes && S.ingredients) return; } } catch (e) {}
    S = clone(DEMO); S.isDemo = true;
  }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(S)); } catch (e) {} }
  const ingMap = () => Object.fromEntries(S.ingredients.map((i) => [i.id, i]));
  const target = () => Number(S.settings.target) || 30;
  const analyzeAll = (map = ingMap()) => S.dishes.map((d) => ({ d, a: analyze(d, map, target()) }));
  const usedIn = (ingId) => S.dishes.filter((d) => d.lines.some((l) => l.ing === ingId));

  /* ---------- toast + modal ---------- */
  let tt;
  function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(tt); tt = setTimeout(() => t.classList.remove('show'), 2800); }
  function modal(html, onMount) {
    const root = $('#modal-root');
    root.innerHTML = `<div class="modal-bg"><div class="modal" role="dialog" aria-modal="true">${html}</div></div>`;
    const bg = $('.modal-bg', root);
    const close = () => { root.innerHTML = ''; document.removeEventListener('keydown', onKey); };
    const onKey = (e) => { if (e.key === 'Escape') close(); };
    document.addEventListener('keydown', onKey);
    bg.addEventListener('mousedown', (e) => { if (e.target === bg) close(); });
    $$('[data-close]', root).forEach((b) => b.addEventListener('click', close));
    onMount && onMount($('.modal', root), close);
    const f = $('input,select', root); f && f.focus();
  }

  /* ---------- icons ---------- */
  const IC = {
    menu: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/></svg>',
    ing: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 7h16M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
    wi: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M3 17l6-6 4 4 8-8M15 7h6v6"/></svg>',
    set: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h12M20 18h0"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="18" cy="18" r="2"/></svg>',
    plus: '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>'
  };
  const statusLabel = { healthy: 'On target', watch: 'Watch', leak: 'Underpriced' };
  const statusColor = { healthy: 'var(--green)', watch: 'var(--amber)', leak: 'var(--red)' };
  function pctBar(p) {
    const st = p <= target() ? 'healthy' : p <= target() + 2 ? 'watch' : 'leak';
    const w = Math.min(p / 50 * 100, 100), t = Math.min(target() / 50 * 100, 100);
    return `<div class="pctbar"><div class="bar"><div class="fill" style="width:${w}%;background:${statusColor[st]}"></div><div class="tgt" style="left:${t}%"></div></div><b>${pct(p)}</b></div>`;
  }

  /* ---------- router ---------- */
  const routes = { '': landing, menu: menuView, dish: dishView, ingredients: ingView, whatif: whatifView, settings: settingsView };
  function render() {
    const h = location.hash.replace(/^#\/?/, '');
    const [page, arg] = h.split('/');
    const fn = routes[page] || landing;
    window.scrollTo(0, 0);
    fn === landing ? landing() : shell(page, () => fn(arg));
  }
  window.addEventListener('hashchange', render);
  const go = (h) => { if (location.hash === h) render(); else location.hash = h; };

  function shell(page, body) {
    const n = (id, label, icon) => `<a href="#/${id}" class="${page === id || (page === 'dish' && id === 'menu') ? 'on' : ''}">${icon}${label}</a>`;
    const t = (id, label) => `<a class="t ${page === id || (page === 'dish' && id === 'menu') ? 'on' : ''}" href="#/${id}">${label}</a>`;
    $('#root').innerHTML = `
      <div class="topbar"><a class="logo" href="#/"><span class="logo-mark">$</span>PlatePrice</a>${t('menu', 'Menu')}${t('ingredients', 'Ingredients')}${t('whatif', 'What-if')}${t('settings', 'Settings')}</div>
      <div class="shell">
        <aside class="side">
          <a class="logo" href="#/"><span class="logo-mark">$</span>PlatePrice</a>
          <div class="kitchen"><b>${esc(S.settings.name || 'My kitchen')}</b><small>${esc(S.settings.city || '')}${S.isDemo ? ' · demo kitchen' : ''}</small></div>
          <nav class="nav">${n('menu', 'Menu health', IC.menu)}${n('ingredients', 'Ingredients', IC.ing)}${n('whatif', 'What-if prices', IC.wi)}${n('settings', 'Settings', IC.set)}</nav>
          <div class="bottom">Target food cost: <b>${target()}%</b><br>Saved in this browser.</div>
        </aside>
        <main class="main" id="main"></main>
      </div>`;
    body();
  }

  /* ================= LANDING ================= */
  function landing() {
    const demoMap = Object.fromEntries(DEMO.ingredients.map((i) => [i.id, i]));
    const rows = DEMO.dishes.slice(0, 4).map((d) => ({ d, a: analyze(d, demoMap, DEMO.settings.target) }));
    $('#root').innerHTML = `
      <nav class="lp-nav"><a class="logo" href="#/"><span class="logo-mark">$</span>PlatePrice</a>
        <div class="links"><a class="btn ghost" href="#how">How it works</a><a class="btn ghost" href="#pricing">Pricing</a><a class="btn primary" href="#/menu" data-demo>Open demo</a></div></nav>
      <header class="hero">
        <div>
          <span class="eyebrow">For independent restaurants & food trucks</span>
          <h1>Know what every plate <em>really</em> costs.</h1>
          <p class="lead">Ingredient prices change every week. Your menu doesn't. PlatePrice shows the true cost and margin of every dish, flags the ones quietly losing you money, and tells you exactly what to charge.</p>
          <div class="ctas"><button class="btn primary lg" data-demo>Try the demo kitchen →</button><button class="btn lg" data-blank>Start my own menu</button></div>
          <div class="fine">No signup. No credit card. Your data stays in your browser.</div>
        </div>
        <div class="preview" aria-hidden="true">
          <div class="pv-head"><h3 style="font-size:19px">Maria's Café</h3><span class="chip">Target 30%</span></div>
          <div class="pv-alert">⚠ Chicken thighs +18% on last invoice. Arroz con Pollo is now underpriced.</div>
          ${rows.map(({ d, a }) => `<div class="pv-row"><span><b>${esc(d.name)}</b></span><span class="num faint" style="text-align:right">${money(a.cost)}</span><span style="text-align:right"><span class="badge ${a.status}">${pct(a.pct, 0)}</span></span></div>`).join('')}
        </div>
      </header>
      <section class="band"><div class="section">
        <h2>Restaurants run on pennies.</h2>
        <p class="sub">When a supplier raises prices, most owners find out at the end of the month, if they find out at all.</p>
        <div class="stats">
          <div class="stat"><div class="big">~5¢</div>Pre-tax profit a typical restaurant keeps from each dollar of sales.<div class="src">National Restaurant Association</div></div>
          <div class="stat"><div class="big">+35%</div>Wholesale food prices in Oct 2026 compared with Feb 2020.<div class="src">National Restaurant Association, Producer Price Index</div></div>
          <div class="stat"><div class="big">7 in 10</div>U.S. restaurants are single-unit operations, run by owners without a finance team.<div class="src">National Restaurant Association</div></div>
        </div>
      </div></section>
      <section class="section" id="how">
        <h2>Three steps. Fifteen minutes.</h2>
        <p class="sub">Built for the owner who does the books at 11pm after closing, not for a corporate finance department.</p>
        <div class="steps">
          <div class="step"><div class="n">1</div><h3>Enter what you pay</h3><p class="muted">Type in prices straight off your supplier invoice: "$26 for a 50 lb bag." PlatePrice handles the unit math and trim loss.</p></div>
          <div class="step"><div class="n">2</div><h3>Build your dishes</h3><p class="muted">Add ingredients by portion: 12 oz chicken, 5 oz rice. You see the plate cost and food-cost % update as you type.</p></div>
          <div class="step"><div class="n">3</div><h3>Fix what's leaking</h3><p class="muted">PlatePrice ranks dishes by how much money they leak per year and suggests a menu price that hits your target.</p></div>
        </div>
      </section>
      <section class="band" id="pricing"><div class="section">
        <h2>Simple pricing. Pays for itself with one fixed dish.</h2>
        <p class="sub">Enterprise tools charge $300+ per location per month. PlatePrice is built and priced for the single-location owner.</p>
        <div class="pricing">
          <div class="plan"><h3>Starter</h3><div class="price">$29<span> /month</span></div><div class="muted">One location, everything you need to price right.</div>
            <ul><li>Unlimited dishes & ingredients</li><li>Live plate cost & food-cost %</li><li>Suggested menu prices</li><li>Profit-leak dashboard</li><li>What-if price simulator</li></ul>
            <button class="btn" data-demo>Try it free</button></div>
          <div class="plan feat"><span class="tag">Most popular</span><h3>Pro</h3><div class="price">$79<span> /month</span></div><div class="muted">For owners who want PlatePrice watching prices for them.</div>
            <ul><li>Everything in Starter</li><li class="soon">Snap a photo of an invoice to update prices <span class="pill">Early access</span></li><li class="soon">Text alerts when a dish slips below target <span class="pill">Early access</span></li><li class="soon">POS sales sync (Square, Toast, Clover) <span class="pill">Early access</span></li></ul>
            <a class="btn primary" href="#early">Join early access</a></div>
          <div class="plan"><h3>Group</h3><div class="price">$199<span> /month</span></div><div class="muted">2 to 5 locations, food trucks, or a commissary.</div>
            <ul><li>Everything in Pro</li><li>Shared ingredient library</li><li>Compare margins across locations</li><li>Priority support (2-hour response)</li></ul>
            <a class="btn" href="#early">Talk to us</a></div>
        </div>
      </div></section>
      <section class="section" id="early"><div class="ea">
        <div><h2>Get early access to Pro.</h2><p class="sub" style="margin-bottom:12px">We're onboarding the first 50 restaurants in South Florida personally. Founding members lock in Pro at the Starter price for life.</p>
          <p class="muted">Questions? Built by Darren Hewitt, Florida Atlantic University.</p></div>
        <form id="ea-form" name="early-access" method="POST" data-netlify="true" netlify-honeypot="bot-field">
          <input type="hidden" name="form-name" value="early-access"><p class="hidden"><label>Leave empty <input name="bot-field"></label></p>
          <label class="f">Your name<input class="in" name="name" required></label>
          <label class="f">Restaurant or truck name<input class="in" name="restaurant" required></label>
          <div class="grid2"><label class="f">Email<input class="in" type="email" name="email" required></label>
          <label class="f">Locations<select class="in" name="locations"><option>1</option><option>2–5</option><option>6+</option><option>Food truck</option></select></label></div>
          <button class="btn primary" type="submit">Request early access</button>
          <div id="ea-msg" class="muted" style="font-size:13px"></div>
        </form>
      </div></section>
      <footer class="footer"><span>© 2026 PlatePrice · Built by Darren Hewitt</span><span>Stats: National Restaurant Association (2025–2026).</span></footer>`;
    $$('[data-demo]').forEach((b) => b.addEventListener('click', (e) => { e.preventDefault(); if (!localStorage.getItem(KEY)) { S = clone(DEMO); S.isDemo = true; } go('#/menu'); }));
    $$('[data-blank]').forEach((b) => b.addEventListener('click', () => startBlank()));
    $('#ea-form').addEventListener('submit', async (e) => {
      e.preventDefault();
      const f = e.target, msg = $('#ea-msg');
      try {
        const r = await fetch('/', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams(new FormData(f)).toString() });
        if (!r.ok) throw new Error(r.status);
        f.reset(); msg.innerHTML = '<b style="color:var(--green)">You\'re on the list.</b> We\'ll reach out within 2 business days.';
      } catch (err) { msg.textContent = 'Could not send right now. Please try again in a minute.'; }
    });
  }

  function startBlank() {
    modal(`<h2>Start your own menu</h2><p class="muted">This replaces the demo kitchen in this browser. You can reload the demo anytime from Settings.</p>
      <div style="display:grid;gap:12px;margin-top:14px"><label class="f">Restaurant name<input class="in" id="bn" placeholder="e.g. Sunrise Tacos"></label>
      <div class="grid2"><label class="f">City<input class="in" id="bc" placeholder="e.g. Boca Raton, FL"></label><label class="f">Target food cost %<input class="in num" id="bt" type="number" value="30" min="10" max="60"></label></div></div>
      <div class="foot"><button class="btn" data-close>Cancel</button><button class="btn primary" id="bgo">Create my kitchen</button></div>`, (m, close) => {
      $('#bgo', m).onclick = () => {
        S = { settings: { name: $('#bn', m).value.trim() || 'My kitchen', city: $('#bc', m).value.trim(), target: Number($('#bt', m).value) || 30 }, ingredients: [], dishes: [] };
        save(); close(); go('#/ingredients'); toast('Kitchen created. Start by adding a few ingredients.');
      };
    });
  }

  /* ================= MENU DASHBOARD ================= */
  let sortKey = 'leak', sortDir = -1, catFilter = 'All';
  function menuView() {
    const all = analyzeAll();
    const tgt = target();
    const leak = all.reduce((s, x) => s + x.a.yearlyLeak, 0);
    const sales = all.reduce((s, x) => s + x.a.price * (Number(x.d.weekly) || 0), 0);
    const food = all.reduce((s, x) => s + x.a.cost * (Number(x.d.weekly) || 0), 0);
    const blended = sales ? food / sales * 100 : 0;
    const over = all.filter((x) => x.a.status !== 'healthy');
    const changed = S.ingredients.filter((i) => i.prevPrice && Math.abs(i.price - i.prevPrice) / i.prevPrice > 0.03);
    const cats = ['All', ...new Set(S.dishes.map((d) => d.cat || 'Other'))];
    const key = { name: (x) => x.d.name.toLowerCase(), price: (x) => x.a.price, cost: (x) => x.a.cost, pct: (x) => x.a.pct, profit: (x) => x.a.profitPerPlate, weekly: (x) => Number(x.d.weekly) || 0, leak: (x) => x.a.yearlyLeak * 1000 + x.a.pct };
    const rows = all.filter((x) => catFilter === 'All' || (x.d.cat || 'Other') === catFilter)
      .sort((p, q) => { const a = key[sortKey](p), b = key[sortKey](q); return (a > b ? 1 : a < b ? -1 : 0) * sortDir; });
    const th = (k, label, r) => `<th class="sort ${r ? 'r' : ''}" data-k="${k}">${label}${sortKey === k ? (sortDir > 0 ? ' ↑' : ' ↓') : ''}</th>`;

    let alertHtml = '';
    if (changed.length) {
      const i = changed[0], ch = (i.price - i.prevPrice) / i.prevPrice * 100;
      const hit = usedIn(i.id).map((d) => all.find((x) => x.d.id === d.id)).filter((x) => x && x.a.status !== 'healthy');
      const before = { ...ingMap(), [i.id]: { ...i, price: i.prevPrice } };
      const yearCost = usedIn(i.id).reduce((s, d) => s + (analyze(d, ingMap(), tgt).cost - analyze(d, before, tgt).cost) * (Number(d.weekly) || 0) * 52, 0);
      alertHtml = `<div class="alert"><div class="ic">!</div><div class="txt"><b>${esc(i.name)} ${ch > 0 ? 'went up' : 'went down'} ${pct(Math.abs(ch))}</b> (${money(i.prevPrice)} → ${money(i.price)} per ${esc(i.packQty == 1 ? i.packUnit : i.packQty + ' ' + i.packUnit)}${i.updated ? ', ' + esc(i.updated) : ''}).
        ${ch > 0 ? `At current menu prices that costs you <b>${money0(yearCost)} a year</b>. ` : ''}${hit.length ? `${hit.map((x) => `<b>${esc(x.d.name)}</b>`).join(', ')} ${hit.length > 1 ? 'are' : 'is'} now over your ${tgt}% target.` : 'All dishes using it are still on target.'}
        ${changed.length > 1 ? `<span class="faint"> +${changed.length - 1} more price change${changed.length > 2 ? 's' : ''}.</span>` : ''}</div>
        ${hit.length ? `<a class="btn sm" href="#/dish/${hit[0].d.id}">Fix ${esc(hit[0].d.name)}</a>` : `<a class="btn sm" href="#/whatif/${i.id}">Plan ahead</a>`}</div>`;
    } else if (!over.length && S.dishes.length) {
      alertHtml = `<div class="alert ok"><div class="ic">✓</div><div class="txt"><b>Every dish is at or under your ${tgt}% target.</b> Nice work. PlatePrice will flag anything that slips.</div></div>`;
    }

    $('#main').innerHTML = `
      <div class="ph"><div><div class="faint" style="font-weight:600;font-size:13px">${esc(S.settings.name)}${S.settings.city ? ' · ' + esc(S.settings.city) : ''}</div><h1>Menu health</h1></div>
        <div class="actions"><button class="btn" id="csv">Export CSV</button>${over.some((x) => x.a.gapPerPlate > 0) ? '<button class="btn" id="fixall">Fix all underpriced</button>' : ''}<a class="btn primary" href="#/dish/new">${IC.plus}New dish</a></div></div>
      ${alertHtml}
      ${S.dishes.length ? `
      <div class="kpis">
        <div class="card kpi ${leak > 0 ? 'bad' : 'good'}"><div class="lbl">Profit leak / year</div><div class="val num">${money0(leak)}</div><div class="hint">vs. pricing every dish at ${tgt}% target</div></div>
        <div class="card kpi ${blended > tgt ? 'bad' : 'good'}"><div class="lbl">Menu food cost</div><div class="val num">${pct(blended)}</div><div class="hint">weighted by weekly sales · target ${tgt}%</div></div>
        <div class="card kpi"><div class="lbl">Gross profit / week</div><div class="val num">${money0(sales - food)}</div><div class="hint">${money0(sales)} sales − ${money0(food)} food</div></div>
        <div class="card kpi ${over.length ? 'bad' : 'good'}"><div class="lbl">Dishes over target</div><div class="val num">${over.length} <span style="font-size:18px;color:var(--ink3)">of ${S.dishes.length}</span></div><div class="hint">${all.filter((x) => x.a.status === 'leak').length} underpriced · ${all.filter((x) => x.a.status === 'watch').length} watch</div></div>
      </div>
      <div style="display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap">${cats.map((c) => `<button class="btn sm ${c === catFilter ? 'primary' : ''}" data-cat="${esc(c)}">${esc(c)}</button>`).join('')}</div>
      <div class="card tbl-wrap"><table class="tbl">
        <thead><tr>${th('name', 'Dish')}${th('price', 'Menu price', 1)}${th('cost', 'Plate cost', 1)}${th('pct', 'Food cost %')}${th('profit', 'Profit / plate', 1)}${th('weekly', 'Sold / wk', 1)}${th('leak', 'Status')}<th class="r">Fix</th></tr></thead>
        <tbody>${rows.map(({ d, a }) => `<tr class="click" data-id="${d.id}">
          <td><div class="dish-name">${esc(d.name)}</div><div class="dish-cat">${esc(d.cat || '')}${a.broken ? ' · <span class="up">unit mismatch</span>' : ''}</div></td>
          <td class="r num">${money(a.price)}</td><td class="r num">${money(a.cost)}</td><td>${pctBar(a.pct)}</td>
          <td class="r num">${money(a.profitPerPlate)}</td><td class="r num">${d.weekly || 0}</td>
          <td><span class="badge ${a.status}">${statusLabel[a.status]}</span>${a.yearlyLeak > 0 ? `<div class="dish-cat up" style="margin-top:3px">−${money0(a.yearlyLeak)}/yr</div>` : ''}</td>
          <td class="r">${a.gapPerPlate > 0 ? `<button class="btn sm" data-fix="${d.id}">Price → ${money(a.suggested)}</button>` : '<span class="faint">—</span>'}</td></tr>`).join('')}</tbody>
      </table></div>
      <p class="faint" style="font-size:12.5px;margin-top:10px">Food cost % = plate cost ÷ menu price. Profit leak = how far below your target price a dish is, × plates sold per year. Click any dish to see its recipe.</p>`
      : `<div class="card empty"><h2 style="margin-bottom:8px">No dishes yet</h2><p>Add a few ingredients, then build your first dish.</p><a class="btn primary" href="#/ingredients">Add ingredients</a> <a class="btn" href="#/dish/new">New dish</a></div>`}`;

    $$('th.sort').forEach((t) => t.onclick = () => { const k = t.dataset.k; if (sortKey === k) sortDir *= -1; else { sortKey = k; sortDir = k === 'name' ? 1 : -1; } menuView(); });
    $$('[data-cat]').forEach((b) => b.onclick = () => { catFilter = b.dataset.cat; menuView(); });
    $$('tr.click').forEach((r) => r.onclick = (e) => { if (e.target.closest('[data-fix]')) return; go('#/dish/' + r.dataset.id); });
    $$('[data-fix]').forEach((b) => b.onclick = () => {
      const d = S.dishes.find((x) => x.id === b.dataset.fix); const a = analyze(d, ingMap(), target());
      d.price = a.suggested; save(); menuView(); toast(`${d.name} repriced to ${money(a.suggested)}. Recovers about ${money0(a.yearlyLeak)} a year.`);
    });
    const fa = $('#fixall');
    fa && (fa.onclick = () => {
      const fix = analyzeAll().filter((x) => x.a.gapPerPlate > 0);
      modal(`<h2>Reprice ${fix.length} dish${fix.length > 1 ? 'es' : ''}?</h2><p class="muted">Each price is rounded up to the nearest 25¢ so every dish lands at or under your ${target()}% target.</p>
        <table class="tbl" style="margin-top:10px"><tbody>${fix.map(({ d, a }) => `<tr><td>${esc(d.name)}</td><td class="r num faint">${money(a.price)}</td><td class="r num"><b>${money(a.suggested)}</b></td><td class="r num down">+${money0(a.yearlyLeak)}/yr</td></tr>`).join('')}</tbody></table>
        <div class="foot"><button class="btn" data-close>Cancel</button><button class="btn primary" id="go">Apply new prices</button></div>`, (m, close) => {
        $('#go', m).onclick = () => { const tot = fix.reduce((s, x) => s + x.a.yearlyLeak, 0); fix.forEach(({ d, a }) => d.price = a.suggested); save(); close(); menuView(); toast(`Done. About ${money0(tot)} a year back on the table.`); };
      });
    });
    const csv = $('#csv'); csv && (csv.onclick = exportCSV);
  }

  function exportCSV() {
    const rows = [['Dish', 'Category', 'Menu price', 'Plate cost', 'Food cost %', 'Profit per plate', 'Sold per week', 'Status', 'Suggested price', 'Yearly leak']];
    analyzeAll().forEach(({ d, a }) => rows.push([d.name, d.cat || '', a.price.toFixed(2), a.cost.toFixed(2), a.pct.toFixed(1), a.profitPerPlate.toFixed(2), d.weekly || 0, statusLabel[a.status], a.gapPerPlate > 0 ? a.suggested.toFixed(2) : '', a.yearlyLeak.toFixed(0)]));
    const blob = new Blob([rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n')], { type: 'text/csv' });
    const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = (S.settings.name || 'menu').replace(/[^a-z0-9]+/gi, '-') + '-menu-costing.csv'; a.click();
    toast('Menu report downloaded.');
  }

  /* ================= DISH EDITOR ================= */
  function dishView(id) {
    let d = S.dishes.find((x) => x.id === id);
    const isNew = !d;
    if (isNew) d = { id: uid('dish'), name: '', cat: 'Entrées', price: 0, weekly: 0, lines: [] };
    const draft = clone(d);
    if (!draft.lines.length) draft.lines.push({ ing: S.ingredients[0] ? S.ingredients[0].id : '', qty: 1, unit: S.ingredients[0] ? S.ingredients[0].packUnit : 'oz' });

    const ingOptions = (sel) => [...S.ingredients].sort((a, b) => a.name.localeCompare(b.name)).map((i) => `<option value="${i.id}" ${i.id === sel ? 'selected' : ''}>${esc(i.name)}</option>`).join('') + '<option value="__new">+ New ingredient…</option>';
    const unitOptions = (ingId, sel) => { const i = ingMap()[ingId]; const list = i ? unitsFor(i.packUnit) : UNIT_LIST; return list.map((u) => `<option ${u === sel ? 'selected' : ''}>${u}</option>`).join(''); };
    const cats = [...new Set(['Entrées', 'Sandwiches', 'Sides', 'Desserts', 'Drinks', ...S.dishes.map((x) => x.cat).filter(Boolean)])];

    $('#main').innerHTML = `
      <div class="ph"><div><a href="#/menu" class="faint" style="font-weight:600;font-size:13px">← Menu health</a><h1>${isNew ? 'New dish' : esc(d.name)}</h1></div>
        <div class="actions">${isNew ? '' : '<button class="btn danger" id="del">Delete</button><button class="btn" id="dup">Duplicate</button>'}<button class="btn primary" id="save">Save dish</button></div></div>
      <div class="ed">
        <div style="display:grid;gap:18px">
          <div class="card pad" style="display:grid;gap:12px">
            <label class="f">Dish name<input class="in" id="dn" value="${esc(draft.name)}" placeholder="e.g. Yuca Frita"></label>
            <div class="grid3">
              <label class="f">Category<input class="in" id="dc" list="catlist" value="${esc(draft.cat || '')}"><datalist id="catlist">${cats.map((c) => `<option value="${esc(c)}">`).join('')}</datalist></label>
              <label class="f">Menu price<div class="prefix"><span>$</span><input class="in num" id="dp" type="number" step="0.05" min="0" value="${draft.price || ''}"></div></label>
              <label class="f">Plates sold / week<input class="in num" id="dw" type="number" step="1" min="0" value="${draft.weekly || ''}"></label>
            </div>
          </div>
          <div class="card lines">
            <div style="display:flex;justify-content:space-between;align-items:center;padding:16px 18px 6px"><h3 style="font-size:19px">Recipe (one plate)</h3><button class="btn sm" id="addl">${IC.plus}Add ingredient</button></div>
            <div class="tbl-wrap"><table class="tbl"><thead><tr><th>Ingredient</th><th class="r" style="width:96px">Qty</th><th style="width:96px">Unit</th><th class="r" style="width:90px">Cost</th><th style="width:40px"></th></tr></thead><tbody id="lb"></tbody></table></div>
          </div>
        </div>
        <div class="card pad summary" id="sum"></div>
      </div>`;

    const lb = $('#lb');
    function drawLines() {
      lb.innerHTML = draft.lines.map((l, i) => `<tr data-i="${i}">
        <td><select class="in li-ing">${ingOptions(l.ing)}</select></td>
        <td><input class="in num li-q" type="number" step="0.05" min="0" value="${l.qty}"></td>
        <td><select class="in li-u">${unitOptions(l.ing, l.unit)}</select></td>
        <td class="r num li-c"></td>
        <td><button class="btn ghost sm li-x" title="Remove" aria-label="Remove">✕</button></td></tr>`).join('') || '<tr><td colspan="5" class="faint" style="padding:18px">No ingredients yet.</td></tr>';
      $$('tr[data-i]', lb).forEach((tr) => {
        const i = +tr.dataset.i, l = draft.lines[i];
        $('.li-ing', tr).onchange = (e) => {
          if (e.target.value === '__new') { e.target.value = l.ing; newIngredient((ing) => { l.ing = ing.id; l.unit = defaultUnit(ing.packUnit); drawLines(); }); return; }
          l.ing = e.target.value; const pu = ingMap()[l.ing].packUnit; if (!unitsFor(pu).includes(l.unit)) l.unit = defaultUnit(pu); drawLines();
        };
        $('.li-q', tr).oninput = (e) => { l.qty = Number(e.target.value) || 0; update(); };
        $('.li-u', tr).onchange = (e) => { l.unit = e.target.value; update(); };
        $('.li-x', tr).onclick = () => { draft.lines.splice(i, 1); drawLines(); };
      });
      update();
    }
    function update() {
      draft.name = $('#dn').value; draft.cat = $('#dc').value; draft.price = Number($('#dp').value) || 0; draft.weekly = Number($('#dw').value) || 0;
      const a = analyze(draft, ingMap(), target());
      $$('tr[data-i]', lb).forEach((tr) => { const c = a.lines[+tr.dataset.i].cost; $('.li-c', tr).innerHTML = c === null ? '<span class="up" title="Unit doesn\'t match how this ingredient is bought">check unit</span>' : money(c); });
      const tgt = target(), w = Math.min(a.pct / 60 * 100, 100), tw = tgt / 60 * 100;
      const top = a.lines.filter((l) => l.cost).sort((p, q) => q.cost - p.cost).slice(0, 4);
      const im = ingMap();
      $('#sum').innerHTML = `
        <div class="faint" style="font-size:12.5px;font-weight:600;text-transform:uppercase;letter-spacing:.04em">Plate cost</div>
        <div class="costbig num">${money(a.cost)}</div>
        <div class="gauge"><div class="fill" style="width:${w}%;background:${statusColor[a.status]}"></div><div class="tgt" style="left:${tw}%" title="Target ${tgt}%"></div></div>
        <div style="display:flex;justify-content:space-between;font-size:13px"><span><b class="num">${draft.price ? pct(a.pct) : '—'}</b> food cost</span><span class="faint">target ${tgt}%</span></div>
        <div style="margin-top:14px">
          <div class="sumrow"><span class="muted">Menu price</span><b>${money(a.price)}</b></div>
          <div class="sumrow"><span class="muted">Profit per plate</span><b>${money(a.profitPerPlate)}</b></div>
          <div class="sumrow"><span class="muted">Price at ${tgt}% target</span><b>${money(a.idealPrice)}</b></div>
          <div class="sumrow"><span class="muted">Gross profit / week</span><b>${money0(a.weeklyProfit)}</b></div>
        </div>
        ${!draft.price ? `<div class="fixbox ok"><b>Set a menu price</b> to see your margin. At ${tgt}% food cost this dish should sell for about <b>${money(a.suggested)}</b>.</div>`
          : a.gapPerPlate > 0 ? `<div class="fixbox leak"><b>Underpriced by ${money(a.gapPerPlate)} a plate.</b>${draft.weekly ? ` At ${draft.weekly} plates a week, that's <b>${money0(a.yearlyLeak)}</b> a year.` : ''}<div style="margin-top:10px"><button class="btn sm" id="apply">Set price to ${money(a.suggested)}</button></div></div>`
          : `<div class="fixbox ok"><b>On target.</b> This dish earns ${money(a.profitPerPlate)} a plate after food cost.</div>`}
        ${top.length ? `<div style="margin-top:18px;font-size:12.5px;font-weight:600;color:var(--ink2);text-transform:uppercase;letter-spacing:.04em">Biggest costs</div>
          <div class="contrib">${top.map((l) => `<div class="c"><div>${esc((im[l.ing] || {}).name || '')}<div class="cb" style="width:${(l.cost / a.cost * 100).toFixed(0)}%"></div></div><span class="num" style="text-align:right">${(l.cost / a.cost * 100).toFixed(0)}%</span></div>`).join('')}</div>` : ''}`;
      const ap = $('#apply'); ap && (ap.onclick = () => { $('#dp').value = a.suggested.toFixed(2); update(); toast('Price updated. Save the dish to keep it.'); });
    }
    ['#dn', '#dc', '#dp', '#dw'].forEach((s) => $(s).addEventListener('input', update));
    $('#addl').onclick = () => {
      const used = new Set(draft.lines.map((l) => l.ing)); const next = S.ingredients.find((i) => !used.has(i.id)) || S.ingredients[0];
      if (!next) { newIngredient((ing) => { draft.lines.push({ ing: ing.id, qty: 1, unit: defaultUnit(ing.packUnit) }); drawLines(); }); return; }
      draft.lines.push({ ing: next.id, qty: 1, unit: defaultUnit(next.packUnit) }); drawLines();
      const sels = $$('.li-ing', lb); sels[sels.length - 1].focus();
    };
    $('#save').onclick = () => {
      update();
      if (!draft.name.trim()) { toast('Give the dish a name first.'); $('#dn').focus(); return; }
      draft.lines = draft.lines.filter((l) => l.ing && ingMap()[l.ing] && l.qty > 0);
      const idx = S.dishes.findIndex((x) => x.id === draft.id);
      if (idx >= 0) S.dishes[idx] = draft; else S.dishes.push(draft);
      save(); toast(`${draft.name} saved.`); go('#/menu');
    };
    const del = $('#del'); del && (del.onclick = () => modal(`<h2>Delete ${esc(d.name)}?</h2><p class="muted">This removes the dish and its recipe. Ingredients stay.</p><div class="foot"><button class="btn" data-close>Cancel</button><button class="btn primary" id="go" style="background:var(--red);border-color:var(--red)">Delete dish</button></div>`, (m, close) => {
      $('#go', m).onclick = () => { S.dishes = S.dishes.filter((x) => x.id !== d.id); save(); close(); toast('Dish deleted.'); go('#/menu'); };
    }));
    const dup = $('#dup'); dup && (dup.onclick = () => { const c = clone(d); c.id = uid('dish'); c.name = d.name + ' (copy)'; S.dishes.push(c); save(); go('#/dish/' + c.id); toast('Copy created.'); });
    drawLines();
    if (isNew) $('#dn').focus();
  }
  const defaultUnit = (pu) => (UNITS[pu] || {}).d === 'weight' ? 'oz' : (UNITS[pu] || {}).d === 'volume' ? 'fl oz' : 'each';

  /* ================= INGREDIENTS ================= */
  let ingQuery = '';
  function perUnit(i) {
    const dim = (UNITS[i.packUnit] || {}).d; const u = dim === 'weight' ? 'oz' : dim === 'volume' ? 'fl oz' : 'each';
    const c = lineCost(i, 1, u); return c === null ? '—' : `${money(c, c < 0.1 ? 3 : 2)} / ${u}`;
  }
  function ingView() {
    const q = ingQuery.toLowerCase();
    const list = [...S.ingredients].filter((i) => !q || i.name.toLowerCase().includes(q) || (i.cat || '').toLowerCase().includes(q))
      .sort((a, b) => (a.cat || '').localeCompare(b.cat || '') || a.name.localeCompare(b.name));
    $('#main').innerHTML = `
      <div class="ph"><div><div class="faint" style="font-weight:600;font-size:13px">${S.ingredients.length} ingredients</div><h1>Ingredients</h1></div>
        <div class="actions"><input class="in" id="iq" placeholder="Search ingredients…" value="${esc(ingQuery)}" style="width:220px"><button class="btn primary" id="addi">${IC.plus}New ingredient</button></div></div>
      <p class="muted" style="margin:-8px 0 16px">Enter prices exactly as they appear on your invoice. When a price changes, click <b>Update price</b> to see which dishes it hits before you save.</p>
      ${S.ingredients.length ? `<div class="card tbl-wrap"><table class="tbl"><thead><tr><th>Ingredient</th><th class="r">You pay</th><th class="r">Yield</th><th class="r">Real cost</th><th class="r">Last change</th><th class="r">Used in</th><th></th></tr></thead>
        <tbody>${list.map((i) => { const ch = i.prevPrice ? (i.price - i.prevPrice) / i.prevPrice * 100 : null; const n = usedIn(i.id).length; return `<tr>
          <td><div class="dish-name">${esc(i.name)}</div><div class="dish-cat">${esc(i.cat || '')}</div></td>
          <td class="r num">${money(i.price)} <span class="faint">/ ${i.packQty == 1 ? '' : esc(i.packQty) + ' '}${esc(i.packUnit)}</span></td>
          <td class="r num">${i.yield || 100}%</td><td class="r num">${perUnit(i)}</td>
          <td class="r num">${ch === null || Math.abs(ch) < 0.05 ? '<span class="faint">—</span>' : `<span class="${ch > 0 ? 'up' : 'down'}">${ch > 0 ? '▲' : '▼'} ${pct(Math.abs(ch))}</span>`}</td>
          <td class="r num">${n ? n + ' dish' + (n > 1 ? 'es' : '') : '<span class="faint">—</span>'}</td>
          <td class="r" style="white-space:nowrap"><button class="btn sm" data-up="${i.id}">Update price</button> <button class="btn sm ghost" data-ed="${i.id}">Edit</button></td></tr>`; }).join('')}</tbody></table></div>`
        : `<div class="card empty"><h2 style="margin-bottom:8px">Add your first ingredient</h2><p>Grab a recent supplier invoice. Start with your 5 most expensive items.</p><button class="btn primary" id="addi2">New ingredient</button></div>`}`;
    const iq = $('#iq'); iq.oninput = () => { ingQuery = iq.value; const pos = iq.selectionStart; ingView(); const n = $('#iq'); n.focus(); n.setSelectionRange(pos, pos); };
    $('#addi').onclick = () => newIngredient(() => ingView());
    const a2 = $('#addi2'); a2 && (a2.onclick = () => newIngredient(() => ingView()));
    $$('[data-up]').forEach((b) => b.onclick = () => updatePrice(b.dataset.up, () => ingView()));
    $$('[data-ed]').forEach((b) => b.onclick = () => editIngredient(b.dataset.ed, () => ingView()));
  }

  function ingForm(i) {
    return `<div style="display:grid;gap:12px;margin-top:14px">
      <label class="f">Name<input class="in" id="fn" value="${esc(i.name || '')}" placeholder="e.g. Yuca, frozen"></label>
      <div class="grid3"><label class="f">Price you pay<div class="prefix"><span>$</span><input class="in num" id="fp" type="number" step="0.01" min="0" value="${i.price ?? ''}"></div></label>
        <label class="f">For this amount<input class="in num" id="fq" type="number" step="0.01" min="0" value="${i.packQty ?? 1}"></label>
        <label class="f">Unit<select class="in" id="fu">${UNIT_LIST.map((u) => `<option ${u === (i.packUnit || 'lb') ? 'selected' : ''}>${u}</option>`).join('')}</select></label></div>
      <div class="grid2"><label class="f">Usable yield %<input class="in num" id="fy" type="number" min="1" max="100" value="${i.yield ?? 100}"><span class="faint" style="font-weight:400">After trimming or cooking loss. 100% if none.</span></label>
        <label class="f">Category<input class="in" id="fc" list="icat" value="${esc(i.cat || '')}" placeholder="Protein, Produce…"><datalist id="icat">${[...new Set(S.ingredients.map((x) => x.cat).filter(Boolean))].map((c) => `<option value="${esc(c)}">`).join('')}</datalist></label></div>
      <div class="muted" id="fpreview" style="font-size:13px"></div></div>`;
  }
  function readIngForm(m, base) {
    return { ...base, name: $('#fn', m).value.trim(), price: Number($('#fp', m).value) || 0, packQty: Number($('#fq', m).value) || 1, packUnit: $('#fu', m).value, yield: Math.min(100, Math.max(1, Number($('#fy', m).value) || 100)), cat: $('#fc', m).value.trim() };
  }
  function wirePreview(m, base) {
    const f = () => { const i = readIngForm(m, base); $('#fpreview', m).innerHTML = i.price ? `Real cost after yield: <b>${perUnit(i)}</b>` : ''; };
    $$('input,select', m).forEach((x) => x.addEventListener('input', f)); f();
  }
  function newIngredient(done) {
    modal(`<h2>New ingredient</h2><p class="muted">Copy it straight from your invoice line.</p>${ingForm({})}<div class="foot"><button class="btn" data-close>Cancel</button><button class="btn primary" id="go">Add ingredient</button></div>`, (m, close) => {
      wirePreview(m, {});
      $('#go', m).onclick = () => { const i = readIngForm(m, { id: uid('ing') }); if (!i.name) { $('#fn', m).focus(); return; } S.ingredients.push(i); save(); close(); toast(`${i.name} added.`); done && done(i); };
    });
  }
  function editIngredient(id, done) {
    const base = S.ingredients.find((x) => x.id === id); const n = usedIn(id).length;
    modal(`<h2>Edit ${esc(base.name)}</h2>${ingForm(base)}<div class="foot" style="justify-content:space-between"><button class="btn danger" id="rm" ${n ? `disabled title="Used in ${n} dish(es)"` : ''}>Delete</button><span><button class="btn" data-close>Cancel</button> <button class="btn primary" id="go">Save</button></span></div>`, (m, close) => {
      wirePreview(m, base);
      $('#go', m).onclick = () => { const i = readIngForm(m, base); if (i.price !== base.price) { i.prevPrice = base.price; i.updated = 'Edited ' + new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); } Object.assign(base, i); save(); close(); toast('Saved.'); done && done(); };
      $('#rm', m).onclick = () => { S.ingredients = S.ingredients.filter((x) => x.id !== id); save(); close(); toast('Ingredient deleted.'); done && done(); };
    });
  }
  function updatePrice(id, done) {
    const i = S.ingredients.find((x) => x.id === id);
    const affected = usedIn(id);
    modal(`<h2>Update price: ${esc(i.name)}</h2><p class="muted">Currently ${money(i.price)} per ${i.packQty == 1 ? '' : esc(i.packQty) + ' '}${esc(i.packUnit)}. Enter the price on your newest invoice.</p>
      <div class="grid2" style="margin-top:14px;align-items:end"><label class="f">New price<div class="prefix"><span>$</span><input class="in num" id="np" type="number" step="0.01" min="0" value="${i.price}"></div></label><div id="chg" class="wi-pct" style="font-size:26px"></div></div>
      <div id="imp" style="margin-top:14px"></div>
      <div class="foot"><button class="btn" data-close>Cancel</button><button class="btn primary" id="go">Save new price</button></div>`, (m, close) => {
      const draw = () => {
        const np = Number($('#np', m).value) || 0, ch = i.price ? (np - i.price) / i.price * 100 : 0;
        $('#chg', m).innerHTML = Math.abs(ch) < 0.05 ? '<span class="faint">no change</span>' : `<span class="${ch > 0 ? 'up' : 'down'}">${ch > 0 ? '+' : ''}${pct(ch)}</span>`;
        const map = ingMap(); const after = { ...map, [id]: { ...i, price: np } };
        $('#imp', m).innerHTML = affected.length ? `<div style="font-size:12.5px;font-weight:600;color:var(--ink2);text-transform:uppercase;letter-spacing:.04em;margin-bottom:4px">Impact on ${affected.length} dish${affected.length > 1 ? 'es' : ''}</div>
          <table class="tbl"><tbody>${affected.map((d) => { const a0 = analyze(d, map, target()), a1 = analyze(d, after, target()); return `<tr><td>${esc(d.name)}</td><td class="r num faint">${pct(a0.pct)}</td><td class="r">→</td><td class="r num"><b>${pct(a1.pct)}</b></td><td><span class="badge ${a1.status}">${statusLabel[a1.status]}</span></td></tr>`; }).join('')}</tbody></table>`
          : '<span class="faint">Not used in any dish yet.</span>';
      };
      $('#np', m).addEventListener('input', draw); draw();
      $('#go', m).onclick = () => {
        const np = Number($('#np', m).value) || 0;
        if (np !== i.price) { i.prevPrice = i.price; i.price = np; i.updated = 'Updated ' + new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); save(); }
        close(); toast('Price saved. Every dish using it has been recalculated.'); done && done();
      };
    });
  }

  /* ================= WHAT-IF ================= */
  let wiIng = null, wiPct = 20;
  function whatifView(arg) {
    if (arg && S.ingredients.some((i) => i.id === arg)) wiIng = arg;
    if (!wiIng || (wiIng !== '__all' && !S.ingredients.some((i) => i.id === wiIng))) wiIng = (S.ingredients.find((i) => i.cat === 'Protein') || S.ingredients[0] || { id: '__all' }).id;
    $('#main').innerHTML = `
      <div class="ph"><div><div class="faint" style="font-weight:600;font-size:13px">Plan ahead</div><h1>What if prices change?</h1></div></div>
      <p class="muted" style="margin:-8px 0 16px">Your supplier warns that beef is going up next month. Slide to see what it does to your menu <i>before</i> it shows up on an invoice.</p>
      <div class="card pad wi-controls">
        <label class="f">Ingredient<select class="in" id="wis"><option value="__all" ${wiIng === '__all' ? 'selected' : ''}>All ingredients (general inflation)</option>${[...S.ingredients].sort((a, b) => a.name.localeCompare(b.name)).map((i) => `<option value="${i.id}" ${i.id === wiIng ? 'selected' : ''}>${esc(i.name)} (${usedIn(i.id).length})</option>`).join('')}</select></label>
        <div><div style="display:flex;justify-content:space-between;align-items:baseline"><span class="f" style="font-size:13px;font-weight:600;color:var(--ink2)">Price change</span><span class="wi-pct" id="wiv"></span></div>
          <input type="range" id="wir" min="-30" max="60" step="1" value="${wiPct}"><div style="display:flex;justify-content:space-between;font-size:12px" class="faint"><span>−30%</span><span>0</span><span>+60%</span></div></div>
      </div>
      <div class="kpis" style="margin-top:18px;grid-template-columns:repeat(3,1fr)" id="wik"></div>
      <div class="card tbl-wrap"><table class="tbl"><thead><tr><th>Dish</th><th class="r">Plate cost now</th><th class="r">Plate cost after</th><th>Food cost % after</th><th>Status</th><th class="r">Profit change / yr</th><th class="r">Price to stay on target</th></tr></thead><tbody id="wib"></tbody></table></div>
      <div style="margin-top:14px;display:flex;gap:8px;flex-wrap:wrap" id="wia"></div>`;
    const draw = () => {
      wiPct = Number($('#wir').value); $('#wiv').innerHTML = `<span class="${wiPct > 0 ? 'up' : wiPct < 0 ? 'down' : ''}">${wiPct > 0 ? '+' : ''}${wiPct}%</span>`;
      const map = ingMap(), f = 1 + wiPct / 100, after = {};
      Object.keys(map).forEach((k) => after[k] = (wiIng === '__all' || k === wiIng) ? { ...map[k], price: map[k].price * f } : map[k]);
      const dishes = wiIng === '__all' ? S.dishes : usedIn(wiIng);
      let dProfit = 0, newlyOver = 0;
      const rows = dishes.map((d) => { const a0 = analyze(d, map, target()), a1 = analyze(d, after, target()); const dp = -(a1.cost - a0.cost) * (Number(d.weekly) || 0) * 52; dProfit += dp; if (a0.status === 'healthy' && a1.status !== 'healthy') newlyOver++; return { d, a0, a1, dp }; }).sort((p, q) => p.dp - q.dp);
      $('#wik').innerHTML = `
        <div class="card kpi ${dProfit < 0 ? 'bad' : 'good'}"><div class="lbl">Profit change / year</div><div class="val num">${dProfit >= 0 ? '+' : ''}${money0(dProfit)}</div><div class="hint">if you don't change menu prices</div></div>
        <div class="card kpi ${newlyOver ? 'bad' : ''}"><div class="lbl">Dishes pushed over target</div><div class="val num">${newlyOver}</div><div class="hint">of ${dishes.length} affected</div></div>
        <div class="card kpi"><div class="lbl">Dishes affected</div><div class="val num">${dishes.length}</div><div class="hint">${wiIng === '__all' ? 'whole menu' : esc((map[wiIng] || {}).name || '')}</div></div>`;
      $('#wib').innerHTML = rows.map(({ d, a0, a1, dp }) => `<tr class="click" data-id="${d.id}"><td><div class="dish-name">${esc(d.name)}</div><div class="dish-cat">${d.weekly || 0}/wk</div></td><td class="r num">${money(a0.cost)}</td><td class="r num">${money(a1.cost)}</td><td>${pctBar(a1.pct)}</td><td><span class="badge ${a1.status}">${statusLabel[a1.status]}</span></td><td class="r num ${dp < -0.5 ? 'up' : dp > 0.5 ? 'down' : ''}">${dp >= 0 ? '+' : ''}${money0(dp)}</td><td class="r num">${a1.gapPerPlate > 0 ? money(a1.suggested) : '<span class="faint">no change</span>'}</td></tr>`).join('') || '<tr><td colspan="7" class="faint" style="padding:18px">This ingredient isn\'t in any dish yet.</td></tr>';
      $$('#wib tr.click').forEach((r) => r.onclick = () => go('#/dish/' + r.dataset.id));
      $('#wia').innerHTML = wiIng !== '__all' && wiPct !== 0 ? `<button class="btn" id="wiapply">Make this the real price (${money((map[wiIng] || {}).price * f)})</button>` : '';
      const ap = $('#wiapply'); ap && (ap.onclick = () => { const i = S.ingredients.find((x) => x.id === wiIng); i.prevPrice = i.price; i.price = Math.round(i.price * f * 100) / 100; i.updated = 'Updated ' + new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); wiPct = 0; save(); toast(`${i.name} updated. Dashboard recalculated.`); whatifView(); });
    };
    $('#wis').onchange = (e) => { wiIng = e.target.value; draw(); };
    $('#wir').oninput = draw; draw();
  }

  /* ================= SETTINGS ================= */
  function settingsView() {
    $('#main').innerHTML = `
      <div class="ph"><div><h1>Settings</h1></div></div>
      <div style="display:grid;gap:18px;max-width:640px">
        <div class="card pad" style="display:grid;gap:12px"><h3 style="font-size:19px">Your kitchen</h3>
          <div class="grid2"><label class="f">Restaurant name<input class="in" id="sn" value="${esc(S.settings.name || '')}"></label><label class="f">City<input class="in" id="sc" value="${esc(S.settings.city || '')}"></label></div>
          <label class="f">Target food cost: <span id="stv" class="num" style="color:var(--ink)">${target()}%</span><input type="range" id="st" min="15" max="45" step="1" value="${target()}"><span class="faint" style="font-weight:400">Most restaurants aim for 25–35%. Lower means more profit per plate.</span></label>
          <div><button class="btn primary" id="ss">Save settings</button></div></div>
        <div class="card pad" style="display:grid;gap:10px"><h3 style="font-size:19px">Your data</h3>
          <p class="muted" style="margin:0">Everything is saved in this browser. Export a report anytime, or back up your whole kitchen as a file.</p>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="sx">Export menu report (CSV)</button><button class="btn" id="sb">Back up kitchen (.json)</button><label class="btn" style="cursor:pointer">Restore backup<input type="file" id="sr" accept=".json,application/json" hidden></label></div></div>
        <div class="card pad" style="display:grid;gap:10px"><h3 style="font-size:19px">Start over</h3>
          <div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn" id="sd">Reload demo kitchen</button><button class="btn danger" id="se">Start a blank kitchen</button></div></div>
      </div>`;
    $('#st').oninput = (e) => $('#stv').textContent = e.target.value + '%';
    $('#ss').onclick = () => { S.settings.name = $('#sn').value.trim() || 'My kitchen'; S.settings.city = $('#sc').value.trim(); S.settings.target = Number($('#st').value); save(); toast('Settings saved.'); render(); };
    $('#sx').onclick = exportCSV;
    $('#sb').onclick = () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([JSON.stringify(S, null, 2)], { type: 'application/json' })); a.download = 'plateprice-backup.json'; a.click(); toast('Backup downloaded.'); };
    $('#sr').onchange = async (e) => { try { const d = JSON.parse(await e.target.files[0].text()); if (!d.dishes || !d.ingredients || !d.settings) throw 0; S = d; save(); toast('Backup restored.'); go('#/menu'); } catch (err) { toast('That file isn\'t a PlatePrice backup.'); } };
    $('#sd').onclick = () => { S = clone(DEMO); S.isDemo = true; save(); toast("Demo kitchen reloaded: Maria's Café."); go('#/menu'); };
    $('#se').onclick = startBlank;
  }

  load();
  render();
})();
