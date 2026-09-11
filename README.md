# PriceFlow

PriceFlow was a one-commit prototype of a Shopify app meant to recommend product prices from cost, sales velocity, inventory and scraped competitor prices.

## Status

`archived`. Development stopped in September 2025. The repository has one commit, dated 2025-09-21. The only later activity is a Dependabot branch. The code is kept for reference.

## Install and first run

Not maintained. For reference, this is what ran on 2026-09-10 with Node 26.5.0 and npm 11.17.0. There is no lockfile, so the install resolved from the version ranges in `package.json` on that day.

```
npm install --ignore-scripts
# added 598 packages

PORT=3125 node server/index.js
# GET /health        -> 200 {"status":"OK","version":"1.0.0",...}
# GET /api/products  -> 200, hard-coded sample products

npm test
# Test Suites: 1 failed, 1 total
# Tests:       0 total
# jest picks up client/src/App.test.tsx and cannot parse JSX

cd client && npm install --ignore-scripts
# fails: ERESOLVE, @shopify/polaris@13.9.5 needs react ^18, package.json asks for react ^19

cd client && npm install --ignore-scripts --legacy-peer-deps
# added 1329 packages

cd client && CI=true npm run build
# crashes: MODULE_NOT_FOUND inside ajv-keywords under react-scripts 5.0.1
```

The server starts and answers with canned data. The client does not build. No test runs.

## What runs today

Nothing is maintained.

- `server/index.js` starts an Express app with `/health` and five route groups. Every handler in `server/routes/products.js`, `server/routes/pricing.js` and `server/routes/competitors.js` returns hard-coded sample data. The files say "Mock response for now".
- `server/services/pricingEngine.js`, `abTestingService.js`, `billingService.js` and `competitorService.js` are not required by any route.
- No route or service opens a PostgreSQL, Redis or Bull connection. `database/init.sql` and `docker-compose.yml` define them, but nothing uses them.
- Shopify: `server/routes/auth.js` builds the OAuth redirect and exchanges the code for a token. `server/routes/webhooks.js` checks the webhook HMAC. Nothing reads or writes a Shopify product price.
- There is no machine learning code. The pricing engine is arithmetic rules with fixed limits: a 25 percent maximum price change and a 15 percent minimum margin. `competitorService.js` fetches pages with axios and parses them with cheerio.
- The `docs/` directory and the `LICENSE` file linked from the previous README do not exist.

## Limits

- This is not pricing or financial advice. It is a code archive.
- It was never validated with real money or live pricing. No code path here changes a price on a store, reads a live store's catalogue, or stores a result. The routes return sample data.
- Do not install it on a live Shopify store. The OAuth flow requests `write_products` scope by default (`server/routes/auth.js` line 13) and the code that would use that scope was never written.
- The subscription prices in the previous README are removed. `billingService.js` is not wired to any route, and nothing in the repository takes a payment.
- `competitorService.js` sends a browser user agent string to other websites. Do not point it at sites whose terms forbid scraping.

## License and contact

`package.json` declares MIT. The repository has no LICENSE file.

Contact: michael@crowelogic.com
