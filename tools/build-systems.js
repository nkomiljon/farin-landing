#!/usr/bin/env node
/*
 * data/systems.json ->
 *   1) index.html dagi "Профильные системы" karuseli
 *   2) systems/<id>.html — har bir tizimning alohida sahifasi
 *
 * Ishlatish (loyiha papkasida):
 *   node tools/build-systems.js
 *
 * JSON o'zgarganda shu buyruqni qayta ishga tushiring. Kartochkalar index.html dagi
 * <!-- systems:start --> va <!-- systems:end --> belgilari orasiga yoziladi;
 * u yerni qo'lda tahrirlamang — keyingi ishga tushirishda qayta yoziladi.
 *
 * systems/ papkasidagi sahifalar ham to'liq shu yerda yasaladi — ularni ham qo'lda tahrirlamang.
 * Sahifalarning shapkasi va footeri index.html dan olinadi: u yerda o'zgartirib, buyruqni qayta ishga tushiring.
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

const pageUrl = (s) => `systems/${encodeURIComponent(s.id)}.html`;

// Uchta asosiy ko'rsatkich: karuselda ham, tizim sahifasida ham bir xil
const keyFigures = (s) => `<ul class="system__key">
                  <li><strong>${num(s.profileDepth)}<small>мм</small></strong><span>Глубина профиля</span></li>
                  <li><strong><small>до</small>${num(s.glazingMax)}<small>мм</small></strong><span>Заполнение</span></li>
                  ${s.thermalBreak != null
    ? `<li><strong>${num(s.thermalBreak)}<small>мм</small></strong><span>Термомост</span></li>`
    : `<li><strong>${num(s.chambers)}</strong><span>Камер</span></li>`}
                </ul>`;

function card(s) {
  const mat = MATERIAL[s.material];
  if (!mat) throw new Error(`${s.name}: noma'lum material "${s.material}"`);
  const kind = kindOf(s.type);
  const url = pageUrl(s);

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
                <h3 class="system__name"><a href="${url}">${esc(s.name)}</a></h3>
                <p class="system__kind">${esc(s.type)}</p>
                ${keyFigures(s)}
                <dl class="system__specs">
${specs}
                </dl>${swatchesFor(s)}
                <a href="${url}" class="link" aria-label="Узнать цену: система ${esc(s.name)}">Узнать цену →</a>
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

/* ================== TIZIM SAHIFALARI: systems/<id>.html ================== */
// Taxminiy narx — index.html dagi "Продукция" bo'limidagi narxlar bilan bir xil bo'lsin
const PRICE = {
  "Окна ПВХ": "от 650 сомони/м²",
  "Алюминиевые окна": "от 950 сомони/м²",
  "Алюминиевые двери": "от 1 200 сомони/м²",
  "Фасад / витрина": "Индивидуальная цена",
};
const ICONS = {
  warmth: '<path d="M8.9 5c0 2.4 1 2.4 1 4.4s-1.3 2.4-1.3 3.9.6 1.2.6 1.9M12.4 5c0 2.4 1 2.4 1 4.4s-1.3 2.4-1.3 3.9.6 1.2.6 1.9M15.9 5c0 2.4 1 2.4 1 4.4s-1.3 2.4-1.3 3.9.6 1.2.6 1.9"/>',
  sound: '<path d="M7.5 7.6v4.6M9.7 8l6.7-3.7v11.2l-6.7-3.7z"/>',
  light: '<path d="M6 5.8h13M6.4 9.2l1.8-.6M9 12.6l1.3-1.3M12.5 14.4v-1.9M16 12.6l-1.3-1.3M18.6 9.2l-1.8-.6"/>',
  window: '<path d="M8.5 6.2l8-2.7v13l-8-2.7zM12.5 4.9v10.2"/>',
  shield: '<path d="M12.5 3.6l4.8 1.8v4.2c0 3-2 5.2-4.8 6.6-2.8-1.4-4.8-3.6-4.8-6.6V5.4zM10.2 9.6l1.8 1.8 3-3.4"/>',
};

// index.html dan umumiy bloklarni olib, yo'llarni systems/ papkasiga moslash
function shared(src, tag) {
  const m = src.match(new RegExp(`<${tag} class="${tag}"[\\s\\S]*?</${tag}>`));
  if (!m) throw new Error(`index.html da <${tag}> topilmadi`);
  return m[0]
    .replace(/ data-product="[^"]*"/g, "")
    .replace(/href="#contact" class="btn/g, 'href="#price" class="btn') // tugmalar shu sahifadagi formaga olib boradi
    .replace(/href="#(?!price")([^"]*)"/g, (_, h) => `href="../index.html${h ? "#" + h : ""}"`)
    .replace(/src="images\//g, 'src="../images/');
}

// Eng katta stvorka sxemasi: barcha sahifalarda bir xil masshtab (1 px = 10 mm)
function sashDrawing(s) {
  const k = 1 / 10, w = s.maxSashWidth * k, h = s.maxSashHeight * k, x = 64, y = 12;
  const W = x + w + 12, H = y + h + 48;
  return `<svg class="sash" viewBox="0 0 ${W.toFixed(1)} ${H.toFixed(1)}" style="width:${Math.round(W)}px" role="img" aria-label="Максимальная створка: ${num(s.maxSashWidth)} на ${num(s.maxSashHeight)} мм">
              <rect class="sash__frame" x="${x}" y="${y}" width="${w.toFixed(1)}" height="${h.toFixed(1)}"/>
              <rect class="sash__glass" x="${x + 9}" y="${y + 9}" width="${(w - 18).toFixed(1)}" height="${(h - 18).toFixed(1)}"/>
              <path class="sash__dim" d="M${x - 14} ${y}v${h.toFixed(1)}M${x - 20} ${y}h12M${x - 20} ${(y + h).toFixed(1)}h12M${x} ${(y + h + 14).toFixed(1)}h${w.toFixed(1)}M${x} ${(y + h + 8).toFixed(1)}v12M${(x + w).toFixed(1)} ${(y + h + 8).toFixed(1)}v12"/>
              <text x="${(x + w / 2).toFixed(1)}" y="${(y + h + 38).toFixed(1)}" text-anchor="middle">${num(s.maxSashWidth)} мм</text>
              <text transform="translate(${x - 28} ${(y + h / 2).toFixed(1)}) rotate(-90)" text-anchor="middle">${num(s.maxSashHeight)} мм</text>
            </svg>`;
}

const mat = (s) => MATERIAL[s.material];

function specRows(s) {
  const glazing = s.glazingMin ? `${num(s.glazingMin)}–${num(s.glazingMax)} мм` : `до ${num(s.glazingMax)} мм`;
  return [
    ["Материал", mat(s).label, s.material === "pvc" ? "Многокамерный профиль" : "Профиль с терморазрывом"],
    ["Глубина профиля", `${num(s.profileDepth)} мм`, "Чем глубже профиль, тем лучше он держит тепло"],
    s.thermalBreak != null && ["Термомост", `${num(s.thermalBreak)} мм`, "Вставка, которая разделяет холодную и тёплую части профиля"],
    s.chambers && ["Количество камер", num(s.chambers), "Воздушные камеры внутри профиля сохраняют тепло"],
    ["Толщина заполнения", glazing, "Какой стеклопакет можно установить"],
    ["Контуры уплотнения", esc(s.sealingContours), "Защита от сквозняков, влаги и пыли"],
    ["Макс. высота створки", `${num(s.maxSashHeight)} мм`, "Предельная высота одной створки"],
    ["Макс. ширина створки", `${num(s.maxSashWidth)} мм`, "Предельная ширина одной створки"],
    ["Макс. масса створки", `${num(s.maxSashWeight)} кг`, "Вместе со стеклопакетом"],
    ["Звукоизоляция", `до ${num(s.soundInsulationMax)} дБ`, "Зависит от выбранного стеклопакета"],
    ["Теплопроводность заполнения", `${num(s.foamFillThermalConductivity)} Вт/(м·К)`, "Чем меньше значение, тем теплее"],
    s.serviceLife && ["Срок службы", esc(s.serviceLife), "По данным производителя профиля"],
  ].filter(Boolean);
}

function colorsBlock(s) {
  if (palette && s.material === palette.appliesTo) {
    return `<h2>Цвета профиля</h2>
          <p>Показаны примеры. Профиль можно окрасить в любой цвет по таблице RAL.</p>
          <ul class="colors">
${palette.colors.map((c) => `            <li><span class="swatch${c.finish === "wood" ? " swatch--wood" : ""}" style="--c:${c.hex}${c.finish === "wood" ? `;--c2:${darken(c.hex)}` : ""}"></span><span><b>${esc(c.code)}</b>${esc(c.name)}</span></li>`).join("\n")}
          </ul>`;
  }
  return `<h2>Цвета профиля</h2>
          <p>Профиль доступен в трёх вариантах отделки. Образцы покажет мастер на замере.</p>
          <ul class="checks checks--light">
            <li>Белый</li>
            <li>Окрашенный</li>
            <li>Ламинированный</li>
          </ul>`;
}

function page(s, header, footer) {
  const mat = MATERIAL[s.material];
  const product = kindOf(s.type).product || (mat.group === "pvc" ? "Окна ПВХ" : "Алюминиевые окна");
  const name = esc(s.name);
  const group = sorted.filter((x) => x.material === s.material);
  const own = (x) => (x === s ? ' class="is-current"' : "");
  const row = (label, get) => `              <tr><th scope="row">${label}</th>${group.map((x) => `<td${own(x)}>${get(x)}</td>`).join("")}</tr>`;

  return `<!DOCTYPE html>
<html lang="ru">
<!-- Bu fayl tools/build-systems.js tomonidan yasalgan. Qo'lda tahrirlamang. -->
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${name} — ${esc(s.type.toLowerCase())}, ${mat.label.toLowerCase() === "пвх" ? "ПВХ" : "алюминий"} | Farin</title>
  <meta name="description" content="${name}: ${esc(s.lead)}" />
  <meta name="theme-color" content="#141317" />
  <link rel="preconnect" href="https://fonts.googleapis.com" />
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
  <link href="https://fonts.googleapis.com/css2?family=Montserrat:wght@400;500;600;700&display=swap" rel="stylesheet" />
  <link rel="stylesheet" href="../styles.css" />
  <link rel="icon" type="image/svg+xml" href="../images/favicon.svg" />
</head>
<body>

  ${header}

  <main>
    <!-- ===== TIZIM: asosiy ma'lumot ===== -->
    <section class="sys-hero section--tint">
      <div class="container">
        <nav aria-label="Навигационная цепочка">
          <ol class="crumbs">
            <li><a href="../index.html">Главная</a></li>
            <li><a href="../index.html#systems">Профильные системы</a></li>
            <li aria-current="page">${name}</li>
          </ol>
        </nav>
        <div class="sys-hero__grid">
          <div class="sys-hero__text">
            <span class="eyebrow">${mat.label} · ${esc(s.type)}</span>
            <h1>${name}</h1>
            <p class="sys-hero__lead">${esc(s.lead)}</p>
            ${keyFigures(s)}
            <div class="sys-hero__cta">
              <a href="#price" class="btn btn--accent">Узнать цену</a>
              <a href="#specs" class="btn btn--ghost">Характеристики</a>
            </div>
          </div>
          ${s.image ? `<div class="sys-hero__media"><img src="../${esc(s.image)}" alt="Сечение профиля ${name}" width="1000" height="750" fetchpriority="high"></div>` : ""}
        </div>
      </div>
    </section>

    <!-- ===== AFZALLIKLAR ===== -->
    <section class="section">
      <div class="container">
        <div class="section__head"><h2>Почему ${name}</h2></div>
        <div class="grid grid--4">
${s.features.map((f) => `          <article class="adv">
            <div class="adv__icon"><svg viewBox="0 0 25 20">${ICONS[f.icon]}</svg></div>
            <h3>${esc(f.title)}</h3>
            <p>${esc(f.text)}</p>
          </article>`).join("\n")}
        </div>
      </div>
    </section>

    <!-- ===== XUSUSIYATLAR ===== -->
    <section class="section section--tint" id="specs">
      <div class="container">
        <div class="section__head"><h2>Технические характеристики</h2></div>
        <div class="specs">
          <table class="spec-table card">
            <tbody>
${specRows(s).map(([k, v, note]) => `              <tr><th scope="row">${k}<small>${note}</small></th><td>${v}</td></tr>`).join("\n")}
            </tbody>
          </table>
          <figure class="specs__sash card">
            <figcaption><b>Максимальная створка</b>До ${num(s.maxSashWeight)} кг вместе со стеклопакетом</figcaption>
            ${sashDrawing(s)}
          </figure>
        </div>
      </div>
    </section>

    <!-- ===== QO'LLANISH VA RANGLAR ===== -->
    <section class="section">
      <div class="container sys-info">
        <div>
          <h2>Где применяется</h2>
          <ul class="checks checks--light">
${s.uses.map((u) => `            <li>${esc(u)}</li>`).join("\n")}
          </ul>
        </div>
        <div>
          ${colorsBlock(s)}
        </div>
      </div>
    </section>

    <!-- ===== TAQQOSLASH ===== -->
    <section class="section section--tint" id="compare">
      <div class="container">
        <div class="section__head">
          <h2>Сравнение с другими системами</h2>
          <p>${mat.group === "pvc" ? "ПВХ-системы" : "Алюминиевые системы"} Farin. Нажмите на название, чтобы открыть страницу системы.</p>
        </div>
        <div class="table-wrap card" tabindex="0" role="region" aria-label="Сравнение систем">
          <table class="cmp-table">
            <thead>
              <tr><td></td>${group.map((x) => `<th scope="col"${own(x)}>${x === s ? `<span aria-current="page">${name}</span>` : `<a class="link" href="${encodeURIComponent(x.id)}.html">${esc(x.name)}</a>`}</th>`).join("")}</tr>
            </thead>
            <tbody>
${[
    row("Назначение", (x) => kindOf(x.type).tag),
    row("Глубина профиля, мм", (x) => num(x.profileDepth)),
    mat.group === "pvc" ? row("Количество камер", (x) => num(x.chambers)) : row("Термомост, мм", (x) => num(x.thermalBreak)),
    row("Заполнение, мм", (x) => `до ${num(x.glazingMax)}`),
    row("Контуры уплотнения", (x) => esc(x.sealingContours)),
    row("Макс. створка (Ш×В), мм", (x) => `${num(x.maxSashWidth)}×${num(x.maxSashHeight)}`),
    row("Макс. масса створки, кг", (x) => num(x.maxSashWeight)),
  ].join("\n")}
            </tbody>
          </table>
        </div>
      </div>
    </section>

    <!-- ===== NARX VA ARIZA ===== -->
    <section class="section" id="price">
      <div class="container contact">
        <div class="contact__info">
          <span class="eyebrow">Цена</span>
          <h2>Узнайте цену на ${name}</h2>
          <p>Точную стоимость рассчитаем после бесплатного замера. Оставьте номер — менеджер перезвонит в течение 15 минут.</p>
          <div class="fact fact--accent sys-price"><span>${product}, ориентировочно</span><strong>${PRICE[product]}</strong></div>
          <h3>От чего зависит цена</h3>
          <ul class="checks checks--light">
            <li>Размеры и количество конструкций</li>
            <li>Стеклопакет и фурнитура</li>
            <li>Цвет профиля</li>
            <li>Монтаж и дополнительные работы</li>
          </ul>
        </div>

        <form class="card lead" id="leadForm" novalidate>
          <div class="field">
            <label for="name">Ваше имя</label>
            <input type="text" id="name" name="name" placeholder="Например, Фирдавс" autocomplete="name" required>
          </div>
          <div class="field">
            <label for="phone">Номер телефона</label>
            <input type="tel" id="phone" name="phone" placeholder="+992 __ ___ __ __" autocomplete="tel" required>
            <small class="error" id="phoneError">Введите корректный номер телефона</small>
          </div>
          <div class="field">
            <label for="interest">Профильная система</label>
            <select id="interest" name="interest">
${order.map((g) => `              <optgroup label="${g === "pvc" ? "ПВХ-системы" : "Алюминиевые системы"}">
${sorted.filter((x) => MATERIAL[x.material].group === g).map((x) => `                <option value="Система ${esc(x.name)} (${MATERIAL[x.material].label})"${x === s ? " selected" : ""}>${esc(x.name)}</option>`).join("\n")}
              </optgroup>`).join("\n")}
            </select>
          </div>
          <div class="field">
            <label for="comment">Комментарий <span class="muted">(необязательно)</span></label>
            <textarea id="comment" name="comment" rows="3" placeholder="Размеры, количество, адрес, удобное время..."></textarea>
          </div>
          <button type="submit" class="btn btn--accent btn--block">Отправить заявку</button>
          <p class="lead__legal">Нажимая кнопку, вы соглашаетесь на обработку персональных данных.</p>

          <div class="lead__success" id="leadSuccess" hidden>
            <div class="lead__success-icon">✓</div>
            <h3>Спасибо! Ваша заявка принята</h3>
            <p>Наш менеджер скоро свяжется с вами.</p>
          </div>
        </form>
      </div>
    </section>
  </main>

  ${footer}

  <script src="../select.js"></script>
  <script src="../script.js"></script>
</body>
</html>
`;
}

const pagesDir = path.join(root, "systems");
fs.mkdirSync(pagesDir, { recursive: true });
const pageHeader = shared(out, "header"), pageFooter = shared(out, "footer");
for (const s of sorted) fs.writeFileSync(path.join(pagesDir, `${s.id}.html`), page(s, pageHeader, pageFooter));
console.log(`OK: ${sorted.length} ta sahifa systems/ papkasiga yozildi`);
