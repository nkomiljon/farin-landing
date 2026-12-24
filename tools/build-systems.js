#!/usr/bin/env node
/*
 * data/systems.json -> index.html dagi "Профильные системы" karuseli
 *
 * Ishlatish (loyiha papkasida):
 *   node tools/build-systems.js
 *
 * JSON o'zgarganda shu buyruqni qayta ishga tushiring. Kartochkalar index.html dagi
 * <!-- systems:start --> va <!-- systems:end --> belgilari orasiga yoziladi;
 * u yerni qo'lda tahrirlamang — keyingi ishga tushirishda qayta yoziladi.
 *
 * Rang namunalari data/colors.json dan olinadi va faqat "appliesTo" dagi materialdagi
 * tizimlarga (hozir — alyuminiy) qo'yiladi.
 *
 * Tizimga surat qo'shish: JSON'dagi tizimga "image": "images/systems/le-80.jpg"
 * maydonini qo'shing (ixtiyoriy). Surat bo'lmasa, kartochka suratsiz chiqadi.
 */
const fs = require("fs");
const path = require("path");

const root = path.join(__dirname, "..");
const dataPath = path.join(root, "data", "systems.json");
const htmlPath = path.join(root, "index.html");
const START = "<!-- systems:start -->";
const END = "<!-- systems:end -->";

const { systems } = JSON.parse(fs.readFileSync(dataPath, "utf8"));

// Rang palitrasi (ixtiyoriy): data/colors.json — "appliesTo" dagi materialdagi tizimlarga qo'yiladi
const colorsPath = path.join(root, "data", "colors.json");
const palette = fs.existsSync(colorsPath) ? JSON.parse(fs.readFileSync(colorsPath, "utf8")) : null;

// HEX rangni to'qroq qilish (yog'och teksturasi chiziqlari uchun)
function darken(hex, k = 0.72) {
  const n = parseInt(hex.slice(1), 16);
  const ch = (v) => Math.round(v * k).toString(16).padStart(2, "0");
  return "#" + ch((n >> 16) & 255) + ch((n >> 8) & 255) + ch(n & 255);
}

function swatchesFor(s) {
  if (!palette || s.material !== palette.appliesTo || !palette.colors?.length) return "";
  const items = palette.colors.map((c) => {
    const label = `${c.code} — ${c.name}${c.finish === "wood" && !/дерев/i.test(c.name) ? " (под дерево)" : ""}`;
    const style = c.finish === "wood"
      ? `--c:${c.hex};--c2:${darken(c.hex)}`
      : `--c:${c.hex}`;
    return `                    <li><button type="button" class="swatch${c.finish === "wood" ? " swatch--wood" : ""}" style="${style}" data-name="${esc(label)}" aria-label="${esc(label)}"></button></li>`;
  }).join("\n");
  return `
                <div class="swatches" data-swatches>
                  <span class="swatches__label">Цвета профиля</span>
                  <ul class="swatches__list">
${items}
                  </ul>
                  <span class="swatches__name" data-default="+ любой цвет по таблице RAL">+ любой цвет по таблице RAL</span>
                </div>`;
}

// JSON'dagi material -> karuseldagi guruh va yorliqlar
const MATERIAL = {
  aluminum: { group: "alu", label: "Алюминий" },
  pvc: { group: "pvc", label: "ПВХ" },
};
// Tizim turi -> qisqa teg va formadagi "Что вас интересует?" qiymati
function kindOf(type) {
  const t = type.toLowerCase();
  if (t.includes("фасад")) return { tag: "Фасад", product: "Фасад / витрина" };
  if (t.includes("сдвижн")) return { tag: "Раздвижная", product: "Алюминиевые двери" };
  return { tag: "Окна и двери", product: null };
}

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));
// 2400 -> "2 400", 14.8 -> "14,8" (bo'shliq — bo'linmas)
const num = (n) => {
  const [int, frac] = String(n).split(".");
  return int.replace(/\B(?=(\d{3})+(?!\d))/g, "\u00a0") + (frac ? "," + frac : "");
};

function card(s) {
  const mat = MATERIAL[s.material];
  if (!mat) throw new Error(`${s.name}: noma'lum material "${s.material}"`);
  const kind = kindOf(s.type);
  const product = kind.product || (mat.group === "pvc" ? "Окна ПВХ" : "Алюминиевые окна");

  const third = s.thermalBreak != null
    ? `<li><strong>${num(s.thermalBreak)}<small>мм</small></strong><span>Термомост</span></li>`
    : `<li><strong>${num(s.chambers)}</strong><span>Камер</span></li>`;

  const specs = [
    ["Контуры уплотнения", esc(s.sealingContours)],
    ["Макс. высота створки", `${num(s.maxSashHeight)} мм`],
    ["Макс. ширина створки", `${num(s.maxSashWidth)} мм`],
    ["Макс. масса створки", `${num(s.maxSashWeight)} кг`],
    ["Звукоизоляция", `до ${num(s.soundInsulationMax)} дБ`],
    ["Теплопроводность заполнения", `${num(s.foamFillThermalConductivity)} Вт/(м·К)`],
  ].map(([k, v]) => `                  <div><dt>${k}</dt><dd>${v}</dd></div>`).join("\n");

  const media = s.image
    ? `
              <div class="system__media">
                <img src="${esc(s.image)}" alt="Сечение профиля ${esc(s.name)}" loading="lazy" width="1000" height="750">
              </div>`
    : s.chambers
      // Rasm yo'q bo'lsa — JSON'dagi kamera soni bo'yicha profil sxemasi
      ? `
              <div class="system__media system__media--schema" aria-hidden="true">
                <div class="schema">
                  <div class="schema__profile">${"<i></i>".repeat(s.chambers)}</div>
                  <span class="schema__caption">${num(s.chambers)}-камерный профиль · ${num(s.profileDepth)} мм</span>
                </div>
              </div>`
      : "";

  return `            <article class="system" data-group="${mat.group}" id="system-${esc(s.id)}">${media}
              <div class="system__body">
                <div class="system__top"><span class="system__type">${mat.label}</span><span class="tag${mat.group === "alu" ? " tag--muted" : ""}">${kind.tag}</span></div>
                <h3 class="system__name">${esc(s.name)}</h3>
                <p class="system__kind">${esc(s.type)}</p>
                <ul class="system__key">
                  <li><strong>${num(s.profileDepth)}<small>мм</small></strong><span>Глубина профиля</span></li>
                  <li><strong><small>до</small>${num(s.glazingMax)}<small>мм</small></strong><span>Заполнение</span></li>
                  ${third}
                </ul>
                <dl class="system__specs">
${specs}
                </dl>${swatchesFor(s)}
                <a href="#contact" class="link" data-product="${product}">Узнать цену →</a>
              </div>
            </article>`;
}

// Tablar tartibi bo'yicha guruhlash: avval alyuminiy, keyin PVC (JSON ichidagi tartib saqlanadi)
const order = ["alu", "pvc"];
const sorted = [...systems].sort(
  (a, b) => order.indexOf(MATERIAL[a.material].group) - order.indexOf(MATERIAL[b.material].group)
);

const html = fs.readFileSync(htmlPath, "utf8");
const a = html.indexOf(START), b = html.indexOf(END);
if (a < 0 || b < 0 || b < a) throw new Error("index.html da systems:start / systems:end belgilari topilmadi");

const out = html.slice(0, a + START.length) + "\n" + sorted.map(card).join("\n\n") + "\n            " + html.slice(b);
fs.writeFileSync(htmlPath, out);
console.log(`OK: ${sorted.length} ta tizim karuselga yozildi (${sorted.map((s) => s.name).join(", ")})`);
