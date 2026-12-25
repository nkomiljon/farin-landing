#!/usr/bin/env node
/*
 * data/works.json -> index.html dagi "Наши работы" bo'limi (portfolio)
 *
 * Ishlatish (loyiha papkasida):
 *   node tools/build-works.js
 *
 * Yangi ish qo'shish: suratlarni images/works/ ga soling, works.json ga yozuv qo'shing va buyruqni ishga tushiring.
 *   {
 *     "type": "house",                      // "types" dagi kalitlardan biri
 *     "title": "...", "text": "...",
 *     "photos": [{ "src": "images/works/1.jpg", "alt": "Suratda nima bor" }],   // birinchisi — muqova
 *     "place": "...", "year": 2026, "area": "...", "term": "...",               // ixtiyoriy: shahar, yil, maydon, muddat
 *     "system": "le-80",                    // ixtiyoriy: systems.json dagi id, tizim sahifasiga havola beradi
 *     "product": "Алюминиевые окна"         // ixtiyoriy: ariza formasida tanlanadigan variant
 *   }
 * "sample": true — namuna: kartochkada "Образец" yozuvi chiqadi. Haqiqiy ishlarda bu maydonni yozmang.
 */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const read = (f) => fs.readFileSync(path.join(root, f), "utf8");
const { types, works } = JSON.parse(read("data/works.json"));
const systems = Object.fromEntries(JSON.parse(read("data/systems.json")).systems.map((s) => [s.id, s]));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

for (const w of works) {
  const fail = (m) => { throw new Error(`works.json, "${w.title}": ${m}`); };
  if (!types[w.type]) fail(`noma'lum type "${w.type}"`);
  if (w.system && !systems[w.system]) fail(`noma'lum system "${w.system}"`);
  if (!w.photos || !w.photos.length) fail("photos bo'sh");
  for (const p of w.photos) if (!fs.existsSync(path.join(root, p.src))) fail(`surat topilmadi: ${p.src}`);
}

// Filtrda faqat kamida bitta ishi bor turlar ko'rinadi
const used = Object.keys(types).filter((t) => works.some((w) => w.type === t));

const card = (w, i) => `          <article class="work" data-type="${w.type}">
            <div class="work__img"><img src="${esc(w.photos[0].src)}" alt="${esc(w.photos[0].alt)}" loading="lazy"></div>
            <div class="work__body">
              <div class="work__meta"><span class="tag">${esc(types[w.type])}</span>${w.sample ? '<span class="tag tag--muted">Образец</span>' : ""}</div>
              <h3><button type="button" class="work__open" data-work="${i}" aria-haspopup="dialog">${esc(w.title)}</button></h3>
              <p>${esc([w.place, w.year].filter(Boolean).join(", ") || w.text)}</p>
            </div>
          </article>`;

// Oyna uchun ma'lumot: script.js shu yerdan o'qiydi
const data = works.map((w) => ({
  title: w.title, text: w.text, type: types[w.type], sample: !!w.sample, product: w.product, photos: w.photos,
  system: w.system && { name: systems[w.system].name, url: `systems/${encodeURIComponent(w.system)}.html` },
  facts: [["Город", w.place], ["Год", w.year], ["Площадь", w.area], ["Срок", w.term]].filter((f) => f[1]),
}));

const html = `<!-- works:start (tools/build-works.js yasaydi, qo'lda tahrirlamang) -->
        <div class="switch switch--center" role="group" aria-label="Фильтр работ" id="worksFilter">
          <button type="button" class="switch__btn is-active" data-work-filter="all" aria-pressed="true">Все</button>
${used.map((t) => `          <button type="button" class="switch__btn" data-work-filter="${t}" aria-pressed="false">${esc(types[t])}</button>`).join("\n")}
        </div>
        <div class="grid works slider" id="worksGrid">
${works.map(card).join("\n")}
        </div>
        <script type="application/json" id="worksData">${JSON.stringify(data).replace(/</g, "\\u003c")}</script>
        <!-- works:end -->`;

const file = path.join(root, "index.html");
const src = fs.readFileSync(file, "utf8");
const re = /<!-- works:start[\s\S]*?<!-- works:end -->/;
if (!re.test(src)) throw new Error("index.html da works:start / works:end belgilari topilmadi");
fs.writeFileSync(file, src.replace(re, () => html));

const samples = works.filter((w) => w.sample).length;
console.log(`OK: ${works.length} ta ish yozildi${samples ? `, shundan ${samples} tasi namuna ("sample": true)` : ""}`);
