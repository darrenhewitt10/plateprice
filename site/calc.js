/* PlatePrice costing engine + demo kitchen data */
(function (root) {
  const UNITS = {
    g: { d: 'weight', f: 1 }, kg: { d: 'weight', f: 1000 }, oz: { d: 'weight', f: 28.3495 }, lb: { d: 'weight', f: 453.592 },
    ml: { d: 'volume', f: 1 }, l: { d: 'volume', f: 1000 }, tsp: { d: 'volume', f: 4.92892 }, tbsp: { d: 'volume', f: 14.7868 },
    'fl oz': { d: 'volume', f: 29.5735 }, cup: { d: 'volume', f: 236.588 }, qt: { d: 'volume', f: 946.353 }, gal: { d: 'volume', f: 3785.41 },
    each: { d: 'count', f: 1 }, dozen: { d: 'count', f: 12 }
  };
  const UNIT_LIST = Object.keys(UNITS);
  const unitsFor = (u) => UNIT_LIST.filter((k) => UNITS[k].d === (UNITS[u] || {}).d);

  /* cost of one recipe line; null if units don't match */
  function lineCost(ing, qty, unit) {
    if (!ing || !UNITS[unit] || !UNITS[ing.packUnit]) return null;
    if (UNITS[unit].d !== UNITS[ing.packUnit].d) return null;
    const packBase = Number(ing.packQty) * UNITS[ing.packUnit].f;
    const usable = packBase * (Math.min(Math.max(Number(ing.yield) || 100, 1), 100) / 100);
    if (!usable) return null;
    return (Number(ing.price) / usable) * Number(qty) * UNITS[unit].f;
  }

  function dishCost(dish, ingMap) {
    let total = 0, broken = 0;
    const lines = dish.lines.map((l) => {
      const c = lineCost(ingMap[l.ing], l.qty, l.unit);
      if (c === null || isNaN(c)) broken++; else total += c;
      return { ...l, cost: c };
    });
    return { total, lines, broken };
  }

  /* round a suggested price up to the next .25, ending in .x5-style menu pricing */
  function menuRound(p) { return Math.ceil(p * 4) / 4; }

  function analyze(dish, ingMap, targetPct) {
    const { total, lines, broken } = dishCost(dish, ingMap);
    const price = Number(dish.price) || 0;
    const t = targetPct / 100;
    const pct = price > 0 ? (total / price) * 100 : 0;
    const idealPrice = t > 0 ? total / t : 0;
    const suggested = menuRound(idealPrice);
    const gapPerPlate = Math.max(0, idealPrice - price);
    const weekly = Number(dish.weekly) || 0;
    let status = 'healthy';
    if (pct > targetPct + 2) status = 'leak';
    else if (pct > targetPct) status = 'watch';
    return {
      cost: total, lines, broken, price, pct, idealPrice, suggested, gapPerPlate,
      profitPerPlate: price - total, weeklyProfit: (price - total) * weekly,
      yearlyLeak: gapPerPlate * weekly * 52, status
    };
  }

  const DEMO = {
    settings: { name: "Maria's Café", owner: 'Maria', city: 'Coral Springs, FL', target: 30 },
    ingredients: [
      { id: 'chk-thigh', name: 'Chicken thighs, boneless', price: 3.41, prevPrice: 2.89, packQty: 1, packUnit: 'lb', yield: 92, cat: 'Protein', updated: 'supplier invoice, Dec 8' },
      { id: 'chk-breast', name: 'Chicken breast', price: 3.29, packQty: 1, packUnit: 'lb', yield: 95, cat: 'Protein' },
      { id: 'flank', name: 'Flank steak', price: 9.49, packQty: 1, packUnit: 'lb', yield: 88, cat: 'Protein' },
      { id: 'top-round', name: 'Top round, thin-sliced', price: 6.49, packQty: 1, packUnit: 'lb', yield: 95, cat: 'Protein' },
      { id: 'gr-beef', name: 'Ground beef 80/20', price: 4.79, packQty: 1, packUnit: 'lb', yield: 100, cat: 'Protein' },
      { id: 'eggs', name: 'Eggs, large', price: 3.60, packQty: 1, packUnit: 'dozen', yield: 100, cat: 'Dairy' },
      { id: 'milk-evap', name: 'Evaporated milk', price: 1.39, packQty: 12, packUnit: 'fl oz', yield: 100, cat: 'Dairy' },
      { id: 'milk-cond', name: 'Sweetened condensed milk', price: 2.19, packQty: 14, packUnit: 'oz', yield: 100, cat: 'Dairy' },
      { id: 'rice', name: 'White rice, long grain', price: 26.00, packQty: 50, packUnit: 'lb', yield: 100, cat: 'Dry goods' },
      { id: 'beans', name: 'Black beans, dry', price: 39.00, packQty: 25, packUnit: 'lb', yield: 100, cat: 'Dry goods' },
      { id: 'sugar', name: 'Sugar, granulated', price: 29.00, packQty: 50, packUnit: 'lb', yield: 100, cat: 'Dry goods' },
      { id: 'coffee', name: 'Cuban espresso, ground', price: 8.99, packQty: 1, packUnit: 'lb', yield: 100, cat: 'Dry goods' },
      { id: 'tom-sauce', name: 'Tomato sauce (#10 can)', price: 5.49, packQty: 3, packUnit: 'qt', yield: 100, cat: 'Dry goods' },
      { id: 'olive-oil', name: 'Olive oil blend', price: 34.00, packQty: 1, packUnit: 'gal', yield: 100, cat: 'Dry goods' },
      { id: 'bijol', name: 'Bijol seasoning', price: 4.29, packQty: 8, packUnit: 'oz', yield: 100, cat: 'Dry goods' },
      { id: 'olives', name: 'Spanish olives', price: 11.50, packQty: 1, packUnit: 'gal', yield: 100, cat: 'Dry goods' },
      { id: 'onion', name: 'Yellow onions', price: 24.00, packQty: 50, packUnit: 'lb', yield: 90, cat: 'Produce' },
      { id: 'pepper', name: 'Green bell peppers', price: 34.00, packQty: 25, packUnit: 'lb', yield: 82, cat: 'Produce' },
      { id: 'garlic', name: 'Garlic, peeled', price: 19.00, packQty: 5, packUnit: 'lb', yield: 100, cat: 'Produce' },
      { id: 'plantain', name: 'Plantains, ripe', price: 0.52, packQty: 1, packUnit: 'each', yield: 100, cat: 'Produce' },
      { id: 'lime', name: 'Limes', price: 0.28, packQty: 1, packUnit: 'each', yield: 100, cat: 'Produce' },
      { id: 'sour-orange', name: 'Mojo (sour orange)', price: 7.50, packQty: 1, packUnit: 'gal', yield: 100, cat: 'Produce' },
      { id: 'lettuce', name: 'Iceberg, shredded', price: 14.00, packQty: 5, packUnit: 'lb', yield: 100, cat: 'Produce' },
      { id: 'tomato', name: 'Tomatoes', price: 1.89, packQty: 1, packUnit: 'lb', yield: 90, cat: 'Produce' },
      { id: 'potato-sticks', name: 'Potato sticks', price: 21.00, packQty: 6, packUnit: 'lb', yield: 100, cat: 'Dry goods' },
      { id: 'bread', name: 'Cuban bread loaf', price: 2.35, packQty: 1, packUnit: 'each', yield: 100, cat: 'Bakery' },
      { id: 'cup-togo', name: 'To-go container + lid', price: 0.38, packQty: 1, packUnit: 'each', yield: 100, cat: 'Packaging' }
    ],
    dishes: [
      { id: 'arroz-pollo', name: 'Arroz con Pollo', cat: 'Entrées', price: 13.95, weekly: 140, lines: [
        { ing: 'chk-thigh', qty: 12, unit: 'oz' }, { ing: 'rice', qty: 5, unit: 'oz' }, { ing: 'onion', qty: 2, unit: 'oz' },
        { ing: 'pepper', qty: 1.5, unit: 'oz' }, { ing: 'garlic', qty: 0.3, unit: 'oz' }, { ing: 'tom-sauce', qty: 3, unit: 'fl oz' },
        { ing: 'olive-oil', qty: 1, unit: 'tbsp' }, { ing: 'olives', qty: 0.5, unit: 'fl oz' }, { ing: 'bijol', qty: 0.1, unit: 'oz' },
        { ing: 'plantain', qty: 1, unit: 'each' },
        { ing: 'cup-togo', qty: 1, unit: 'each' } ] },
      { id: 'ropa-vieja', name: 'Ropa Vieja', cat: 'Entrées', price: 16.95, weekly: 85, lines: [
        { ing: 'flank', qty: 6.5, unit: 'oz' }, { ing: 'onion', qty: 2, unit: 'oz' }, { ing: 'pepper', qty: 2, unit: 'oz' },
        { ing: 'tom-sauce', qty: 3, unit: 'fl oz' }, { ing: 'garlic', qty: 0.3, unit: 'oz' }, { ing: 'olive-oil', qty: 1, unit: 'tbsp' },
        { ing: 'rice', qty: 4, unit: 'oz' }, { ing: 'beans', qty: 2, unit: 'oz' }, { ing: 'plantain', qty: 0.5, unit: 'each' } ] },
      { id: 'picadillo', name: 'Picadillo', cat: 'Entrées', price: 12.95, weekly: 80, lines: [
        { ing: 'gr-beef', qty: 7, unit: 'oz' }, { ing: 'onion', qty: 2, unit: 'oz' }, { ing: 'pepper', qty: 1, unit: 'oz' },
        { ing: 'tom-sauce', qty: 2, unit: 'fl oz' }, { ing: 'olives', qty: 1, unit: 'fl oz' }, { ing: 'garlic', qty: 0.2, unit: 'oz' },
        { ing: 'rice', qty: 4, unit: 'oz' }, { ing: 'beans', qty: 2, unit: 'oz' } ] },
      { id: 'pollo-plancha', name: 'Pollo a la Plancha', cat: 'Entrées', price: 14.50, weekly: 70, lines: [
        { ing: 'chk-breast', qty: 8, unit: 'oz' }, { ing: 'sour-orange', qty: 2, unit: 'fl oz' }, { ing: 'onion', qty: 2, unit: 'oz' },
        { ing: 'garlic', qty: 0.2, unit: 'oz' }, { ing: 'lime', qty: 0.5, unit: 'each' }, { ing: 'rice', qty: 4, unit: 'oz' },
        { ing: 'beans', qty: 2, unit: 'oz' } ] },
      { id: 'pollo-mojo-sand', name: 'Chicken Mojo Sandwich', cat: 'Sandwiches', price: 10.95, weekly: 85, lines: [
        { ing: 'chk-thigh', qty: 6, unit: 'oz' }, { ing: 'sour-orange', qty: 1, unit: 'fl oz' }, { ing: 'onion', qty: 1, unit: 'oz' },
        { ing: 'bread', qty: 0.5, unit: 'each' }, { ing: 'lettuce', qty: 0.75, unit: 'oz' }, { ing: 'tomato', qty: 1, unit: 'oz' } ] },
      { id: 'pan-bistec', name: 'Pan con Bistec', cat: 'Sandwiches', price: 11.50, weekly: 110, lines: [
        { ing: 'top-round', qty: 4.5, unit: 'oz' }, { ing: 'onion', qty: 1.5, unit: 'oz' }, { ing: 'bread', qty: 0.5, unit: 'each' },
        { ing: 'potato-sticks', qty: 0.75, unit: 'oz' }, { ing: 'lettuce', qty: 0.75, unit: 'oz' }, { ing: 'tomato', qty: 1, unit: 'oz' },
        { ing: 'olive-oil', qty: 0.5, unit: 'tbsp' } ] },
      { id: 'maduros', name: 'Maduros', cat: 'Sides', price: 4.50, weekly: 150, lines: [
        { ing: 'plantain', qty: 1, unit: 'each' }, { ing: 'olive-oil', qty: 1, unit: 'tbsp' } ] },
      { id: 'flan', name: 'Flan de Leche', cat: 'Desserts', price: 5.50, weekly: 60, lines: [
        { ing: 'eggs', qty: 1.5, unit: 'each' }, { ing: 'milk-evap', qty: 2, unit: 'fl oz' }, { ing: 'milk-cond', qty: 2.3, unit: 'oz' },
        { ing: 'sugar', qty: 1, unit: 'oz' } ] },
      { id: 'cafecito', name: 'Cafecito', cat: 'Drinks', price: 1.75, weekly: 400, lines: [
        { ing: 'coffee', qty: 0.25, unit: 'oz' }, { ing: 'sugar', qty: 0.35, unit: 'oz' } ] }
    ]
  };

  const api = { UNITS, UNIT_LIST, unitsFor, lineCost, dishCost, analyze, menuRound, DEMO };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.PP = api;
})(typeof window !== 'undefined' ? window : globalThis);
