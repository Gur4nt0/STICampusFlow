/* Builds dist/campusflow-preview.html: the whole app in ONE file, running in demo mode
   (same shared logic, data kept in the browser). Run: npm run preview
   It reads the <link> and <script> tags in public/index.html, so new files added
   there are picked up automatically. */
const fs = require('node:fs');
const path = require('node:path');
const root = path.join(__dirname, '..');
const read = (p) => fs.readFileSync(path.join(root, p), 'utf8').replace(/<\/script/gi, '<\\/script');
let html = fs.readFileSync(path.join(root, 'public/index.html'), 'utf8');

// 1. Inline every local stylesheet, in the same order.
html = html.replace(/<link rel="stylesheet" href="(css\/[^"]+)">/g, (_, href) => `<style>/* ${href} */\n${read('public/' + href)}\n</style>`);

// 2. Inline every local script. Where the page loads /shared/logic.js, the preview also
//    needs the office config, the in-memory database and the seed data, which the real
//    server provides instead.
const srcs = [...html.matchAll(/<script src="([^"]+)"><\/script>/g)].map((m) => m[1]);
const files = [];
for (const src of srcs) {
  if (src === '/shared/logic.js') files.push('shared/config.js', 'shared/logic.js', 'shared/repo-memory.js', 'shared/seed.js');
  else files.push('public/' + src);
}
const block = `<script>window.CAMPUSFLOW_DEMO = true;</script>\n` + files.map((s) => `<script>/* ${s} */\n${read(s)}\n</script>`).join('\n') + '\n<script>App.route();</script>';
html = html.replace(/<script src="\/shared\/logic\.js"><\/script>[\s\S]*<script>App\.route\(\);<\/script>/, () => block);

fs.mkdirSync(path.join(root, 'dist'), { recursive: true });
fs.writeFileSync(path.join(root, 'dist/campusflow-preview.html'), html);
console.log('Wrote dist/campusflow-preview.html', (html.length / 1024).toFixed(0) + ' KB', `(${files.length} scripts)`);
