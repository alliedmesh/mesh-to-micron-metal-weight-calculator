// Writes tables/index.html from the CSV files, so the numbers can be read without a download.
import { readFileSync, writeFileSync } from 'node:fs';
const csv = (n) => readFileSync(new URL(n, import.meta.url), 'utf8').trim().split('\n').map((l) => l.split(','));
const table = (id, rows, heads, cap) => `<div class="box"><table id="${id}"><caption>${cap}</caption><thead><tr>${heads.map((h) => `<th scope="col">${h}</th>`).join('')}</tr></thead><tbody>\n${rows.slice(1).map((r) => `<tr>${r.map((c) => `<td>${c}</td>`).join('')}</tr>`).join('\n')}\n</tbody></table></div>`;
const w = csv('woven-wire-mesh.csv'), p = csv('perforated-round-holes.csv'), g = csv('wedge-wire-open-area.csv');
const slots = [...new Set(g.slice(1).map((r) => r[0]))], faces = [...new Set(g.slice(1).map((r) => r[1]))];
const grid = `<div class="box"><table><caption>Open area in percent, by slot and wire face width in mm</caption><thead><tr><th scope="col">Slot</th>${faces.map((f) => `<th scope="col">${f}</th>`).join('')}</tr></thead><tbody>\n${slots.map((s) => `<tr><th scope="row">${s}</th>${faces.map((f) => `<td>${g.find((r) => r[0] === s && r[1] === f)[2]}</td>`).join('')}</tr>`).join('\n')}\n</tbody></table></div>`;
const url = 'https://alliedmesh.github.io/mesh-to-micron-metal-weight-calculator/';
const ld = { '@context': 'https://schema.org', '@type': 'Dataset', name: 'Open area tables for woven wire mesh, perforated sheet and wedge wire',
  description: 'Opening, open area and weight of 259 woven wire mesh combinations, with open area of 142 round hole patterns and 264 wedge wire slot and wire combinations. Calculated from nominal sizes.',
  url: url + 'tables/', license: 'https://opensource.org/license/mit', version: '1.1.0', isAccessibleForFree: true, sameAs: 'https://doi.org/10.5281/zenodo.25619605',
  creator: { '@type': 'Organization', name: 'AlliedMesh', url: 'https://filters.alliedmesh.com/' }, keywords: ['wire mesh', 'open area', 'mesh opening', 'perforated sheet', 'wedge wire', 'filtration'],
  distribution: ['woven-wire-mesh', 'perforated-round-holes', 'wedge-wire-open-area'].map((n) => ({ '@type': 'DataDownload', encodingFormat: 'text/csv', contentUrl: `${url}data/${n}.csv` })) };
writeFileSync(new URL('../tables/index.html', import.meta.url), `<!DOCTYPE html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Open area tables: wire mesh, perforated sheet, wedge wire (CSV)</title>
<meta name="description" content="Free tables of opening, open area and weight for woven wire mesh, round hole perforated sheet and wedge wire. Read them here or download the CSV files.">
<link rel="canonical" href="${url}tables/">
<script type="application/ld+json">${JSON.stringify(ld)}</script>
<style>
:root{color-scheme:light dark;--bg:light-dark(#fff,#14181a);--ink:light-dark(#14181a,#f1f3f2);--mut:light-dark(#555f63,#a9b3b6);--line:light-dark(#d3d8d9,#353d40);--field:light-dark(#f3f4f3,#1f2628)}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:17px/1.5 system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
main,header,footer{max-width:1040px;margin:auto;padding:0 20px}header{padding-top:44px}h1{font-size:clamp(28px,5vw,42px);line-height:1.12;margin:0 0 10px;text-wrap:balance}h2{font-size:25px;line-height:1.2;margin:0 0 6px}p{margin:0 0 12px;max-width:66ch}a{color:inherit;text-underline-offset:3px}
section{border-top:1px solid var(--line);margin-top:36px;padding-top:26px}label{display:inline-flex;gap:10px;align-items:center;margin:4px 0 12px}input{font:inherit;color:inherit;width:120px;height:44px;padding:0 10px;border:1px solid var(--line);border-radius:4px;background:var(--field)}
.box{max-height:560px;overflow:auto;border:1px solid var(--line);border-radius:4px}table{border-collapse:collapse;width:100%;font-size:15px;font-variant-numeric:tabular-nums}caption{text-align:left;color:var(--mut);padding:8px 12px}th,td{padding:7px 12px;text-align:right;border-bottom:1px solid var(--line);white-space:nowrap}thead th{position:sticky;top:0;background:var(--field)}
input:focus-visible,a:focus-visible{outline:3px solid #2f7de1;outline-offset:2px}footer{border-top:1px solid var(--line);margin-top:40px;padding-block:22px 44px;color:var(--mut)}
</style>
</head>
<body>
<header>
<h1>Open area tables for mesh, perforated sheet and wedge wire</h1>
<p>Calculated from nominal sizes. They are not measured values and not a stock list. You may copy and reuse them.</p>
</header>
<main>
<section><h2>Woven wire mesh</h2>
<p>Plain weave, square openings. <a href="../data/woven-wire-mesh.csv" download>Download CSV</a></p>
<label>Mesh per inch <input id="q" type="number" min="1" step="1" inputmode="numeric" placeholder="all"></label>
${table('woven', w, ['Mesh', 'Pitch, mm', 'Wire, mm', 'Opening, µm', 'Open area, %', '304, kg/m²', '316L, kg/m²', 'Nearest US sieve No.'], 'Opening, open area and weight by mesh and wire')}
</section>
<section><h2>Perforated sheet, round holes</h2>
<p>Open area of the perforated field, without the plain edge. <a href="../data/perforated-round-holes.csv" download>Download CSV</a></p>
${table('perf', p, ['Hole, mm', 'Pitch, mm', 'Bar, mm', '60° pattern, %', '90° pattern, %'], 'Open area by hole and pitch')}
</section>
<section><h2>Wedge wire</h2>
<p>Slot divided by slot plus wire face width. <a href="../data/wedge-wire-open-area.csv" download>Download CSV</a></p>
${grid}
</section>
<section><h2>Formulas</h2>
<p>Mesh opening = 25.4 / mesh − wire. Open area of mesh = (1 − wire / pitch)².</p>
<p>Round holes: 0.9069 × (hole / pitch)² for a 60° pattern, 0.7854 × (hole / pitch)² for a 90° pattern.</p>
<p>Densities used: 7930 kg/m³ for 304 and 7980 kg/m³ for 316L.</p>
</section>
</main>
<footer><p>Made by <a href="https://filters.alliedmesh.com/">AlliedMesh</a>, a supplier of filter parts. See an opening at real scale in the <a href="https://filters.alliedmesh.com/mesh-to-micron/">mesh to micron converter</a>, or weigh a sheet in the <a href="https://filters.alliedmesh.com/metal-weight-calculator/">metal weight calculator</a>.</p>
<p>Cite as: AlliedMesh, <a href="https://doi.org/10.5281/zenodo.25619605">doi.org/10.5281/zenodo.25619605</a>. <a href="https://github.com/alliedmesh/mesh-to-micron-metal-weight-calculator">Source on GitHub</a>.</p></footer>
<script>
const q=document.getElementById('q'),rows=[...document.querySelectorAll('#woven tbody tr')];
q.addEventListener('input',()=>rows.forEach(r=>{r.hidden=q.value!==''&&r.cells[0].textContent!==q.value}));
</script>
</body>
</html>
`);
