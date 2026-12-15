# PlatePrice

**Know what every plate really costs.** PlatePrice is menu costing for independent restaurants and food trucks. Enter ingredient prices straight off a supplier invoice, build dishes by portion, and see the true plate cost, food-cost %, and the price each dish needs to hit your target margin.

Live: https://plateprice-app.netlify.app

## Features
- **Menu health dashboard**: every dish ranked by how much profit it leaks per year, with one-click repricing
- **Price-change alerts**: see which dishes an ingredient price jump pushes over target, and what it costs per year
- **Recipe editor**: live plate cost, food-cost gauge, suggested menu price, biggest cost drivers
- **Ingredients**: invoice pricing with unit conversion and trim/yield loss
- **What-if simulator**: slide an ingredient's price up or down before it hits an invoice
- **Demo kitchen**: "Maria's Café", a Cuban café in Coral Springs, FL, loads with no signup
- CSV export, JSON backup/restore, early-access signup (Netlify Forms)

## Tech
Static HTML, CSS and vanilla JavaScript with no build step. Data is saved in the browser's localStorage. Hosted on Netlify.

```
site/
  index.html   page shell + Netlify Forms detection
  styles.css   design system and layout
  calc.js      costing engine (unit conversion, yield, margins) + demo data
  app.js       UI: router, dashboard, editor, ingredients, what-if, settings
netlify.toml   publishes site/
```

Run locally: `cd site && python3 -m http.server 8000`, then open http://localhost:8000

Built by Darren Hewitt, Florida Atlantic University, 2026.
