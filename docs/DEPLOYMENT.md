# Deployment guide

The playground builds to plain static files. No server-side code is needed, so any static host works. This guide covers Cloudflare Pages (primary), Netlify and GitHub Pages.

## Requirements for every host

- **Run the manifest script in the build.** Use `npm run build:demo`, not `npm run build`. It runs `ng build --configuration production --stats-json` and then `node scripts/build-manifest.mjs`, which writes `chunk-manifest.json` next to the bundles. Without that file the Stats Panel cannot map chunks to demos.
- **Serve over HTTPS or localhost.** The Service Worker (`defer-sw.js`) only registers in a secure context. All three hosts below provide HTTPS by default. Plain `http://` on any other hostname disables the delay and broken-chunk features, and the app falls back to showing that the Service Worker is unavailable.
- **Publish the `dist/angular-defer-playground/browser` directory.** It contains `index.html`, the JS chunks, `defer-sw.js`, `defer-sw-core.js` and `chunk-manifest.json`.
- **Node.js:** use the version stated in the README (Angular 22 requires a current LTS release). Set it explicitly on the host if the default is older.

### Sub-path hosting and the base href

`defer-sw.js` and `chunk-manifest.json` are resolved against the document base URI (`<base href>`), not against the domain root. If the site is served from a sub-path, build with a matching base href:

```bash
npx ng build --configuration production --stats-json --base-href /my-repo/ \
  && node scripts/build-manifest.mjs
```

The base href must start and end with `/`. A build for `/` (the default) served from a sub-path will request `/defer-sw.js` and `/chunk-manifest.json` and get 404 responses.

## Cloudflare Pages (primary)

Cloudflare Pages serves from the domain root, so the default base href `/` is correct.

1. Push the repository to GitHub or GitLab.
2. In the Cloudflare dashboard, go to **Workers & Pages > Create > Pages > Connect to Git** and select the repository.
3. Use these build settings:

   | Setting | Value |
   | --- | --- |
   | Framework preset | None |
   | Build command | `npm run build:demo` |
   | Build output directory | `dist/angular-defer-playground/browser` |
   | Environment variable | `NODE_VERSION` set to the Node.js major version from the README |

4. Save and deploy. The site is available at `https://<project>.pages.dev` over HTTPS.

Single-page-app fallback is automatic on Cloudflare Pages when there is no `404.html`. Do not add one here.

To deploy from the command line instead:

```bash
npm ci && npm run build:demo
npx wrangler pages deploy dist/angular-defer-playground/browser --project-name <project>
```

## Netlify

Netlify also serves from the domain root, so the default base href applies.

1. Go to **Add new site > Import an existing project** and select the repository.
2. Set **Build command** to `npm run build:demo` and **Publish directory** to `dist/angular-defer-playground/browser`.
3. Set the `NODE_VERSION` environment variable if needed.

Or commit a `netlify.toml`:

```toml
[build]
  command = "npm run build:demo"
  publish = "dist/angular-defer-playground/browser"

[[redirects]]
  from = "/*"
  to = "/index.html"
  status = 200
```

The redirect rule is a single-page-app fallback. Real files such as `defer-sw.js` and `chunk-manifest.json` are served first, because Netlify only applies a `200` rewrite when no file matches.

## GitHub Pages

Project sites are served from `https://<user>.github.io/<repo>/`, so the build needs `--base-href` set to `/<repo>/`. A user or organization site (`<user>.github.io`) is served from the root and does not need it.

GitHub Pages has no rewrite rules. It returns `404.html` for unknown paths, so copy `index.html` to `404.html` after the build. The app then loads on any deep link.

```bash
npm ci
npx ng build --configuration production --stats-json --base-href /<repo>/
node scripts/build-manifest.mjs
cp dist/angular-defer-playground/browser/index.html dist/angular-defer-playground/browser/404.html
```

On Windows PowerShell, use `Copy-Item` for the last line.

Example workflow, `.github/workflows/deploy.yml`:

```yaml
name: Deploy to GitHub Pages
on:
  push:
    branches: [main]
permissions:
  contents: read
  pages: write
  id-token: write
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npx ng build --configuration production --stats-json --base-href /${{ github.event.repository.name }}/
      - run: node scripts/build-manifest.mjs
      - run: cp dist/angular-defer-playground/browser/index.html dist/angular-defer-playground/browser/404.html
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist/angular-defer-playground/browser
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - id: deployment
        uses: actions/deploy-pages@v4
```

In the repository settings, set **Pages > Source** to **GitHub Actions**. Adjust `node-version` to match the README.

## Verifying a deployment

Check these URLs return `200` (replace `<base>` with the site URL including any sub-path):

- `<base>/defer-sw.js`
- `<base>/chunk-manifest.json`

Then open the site, open DevTools > Application > Service Workers, and confirm `defer-sw.js` is activated.

This was verified locally for a sub-path build. A build made with `--base-href /playground/` and served under `/playground/` returned `200` for `/playground/`, `/playground/defer-sw.js`, `/playground/defer-sw-core.js` and `/playground/chunk-manifest.json`. The root path `/defer-sw.js` returned `404`, which confirms the paths resolve against the base href and not the domain root.

## Troubleshooting

| Symptom | Cause | Fix |
| --- | --- | --- |
| Stats Panel shows no demo names | `chunk-manifest.json` missing | Build with `npm run build:demo`, or run `node scripts/build-manifest.mjs` after `ng build --stats-json`. |
| `defer-sw.js` returns 404 on a sub-path | Built with base href `/` | Rebuild with `--base-href /<sub-path>/`. |
| Service Worker never registers | Page not served in a secure context | Use HTTPS or `localhost`. |
| Deep link returns the host's 404 page on GitHub Pages | No `404.html` | Copy `index.html` to `404.html` after the build. |
