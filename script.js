/* ================== SOZLAMALAR ================== */
const CONFIG = {
  // 1 m² uchun narx (somoni). O'zingizning narxlaringizga almashtiring.
  prices: {
    pvc: { window: 650, door: 800 },
    alu: { window: 950, door: 1200 },
  },
  installPerM2: 80,       // o'rnatish narxi, somoni/m²
  minArea: 1,             // bitta mahsulot uchun minimal hisoblanadigan maydon, m²

  // Arizalarni qabul qiluvchi backend manzili (masalan, Telegram botga yuboruvchi server).
  // Bo'sh qoldirilsa, ariza faqat konsolga chiqariladi.
  // DIQQAT: Telegram bot tokenini bu yerga (frontendga) yozmang — u hammaga ko'rinadi.
  leadEndpoint: "",
};

/* ================== HEADER / MENYU ================== */
const header = document.getElementById("header");
const burger = document.getElementById("burger");
const nav = document.getElementById("nav");

window.addEventListener("scroll", () => {
  header.classList.toggle("is-scrolled", window.scrollY > 10);
}, { passive: true });

function setMenu(open) {
  nav.classList.toggle("is-open", open);
  document.body.classList.toggle("menu-open", open);
  burger.setAttribute("aria-expanded", String(open));
  burger.setAttribute("aria-label", open ? "Закрыть меню" : "Открыть меню");
}
burger.addEventListener("click", () => setMenu(!nav.classList.contains("is-open")));
nav.querySelectorAll("a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
document.addEventListener("keydown", (e) => { if (e.key === "Escape") setMenu(false); });
window.matchMedia("(min-width: 961px)").addEventListener("change", (e) => { if (e.matches) setMenu(false); });

/* ================== HERO KARUSEL ================== */
(function heroCarousel() {
  const hero = document.getElementById("hero");
  if (!hero) return;
  const slides = hero.querySelectorAll(".hero__slide");
  const frames = hero.querySelectorAll(".hero__bgslide");
  const counter = document.getElementById("heroCur");
  const dots = hero.querySelectorAll(".hero__dot");
  const n = slides.length;
  let idx = 0;

  function go(i) {
    idx = (i + n) % n;
    slides.forEach((s, k) => {
      s.classList.toggle("is-active", k === idx);
      s.setAttribute("aria-hidden", String(k !== idx));
    });
    frames.forEach((f, k) => f.classList.toggle("is-active", k === idx));
    if (counter) counter.textContent = String(idx + 1).padStart(2, "0");
    dots.forEach((d, k) => {
      d.classList.remove("is-active");
      d.removeAttribute("aria-current");
      if (k === idx) {
        void d.offsetWidth; // progress animatsiyasini qayta boshlash
        d.classList.add("is-active");
        d.setAttribute("aria-current", "true");
      }
    });
  }

  // Avtomatik almashish: progress chizig'i to'lganda keyingi slayd
  dots.forEach((d) => d.querySelector("span").addEventListener("animationend", () => go(idx + 1)));
  dots.forEach((d, k) => d.addEventListener("click", () => go(k)));
  hero.querySelectorAll(".hero__arrow").forEach((b) =>
    b.addEventListener("click", () => go(idx + Number(b.dataset.dir)))
  );

  // Pauza: sichqoncha ustida yoki fokus ichida bo'lsa
  const pause = (on) => hero.classList.toggle("is-paused", on);
  hero.addEventListener("mouseenter", () => pause(true));
  hero.addEventListener("mouseleave", () => pause(false));
  hero.addEventListener("focusin", () => pause(true));
  hero.addEventListener("focusout", () => pause(false));

  // Telefonda barmoq bilan surish
  const media = hero;
  let x0 = null, y0 = null;
  media.addEventListener("touchstart", (e) => { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; }, { passive: true });
  media.addEventListener("touchend", (e) => {
    if (x0 === null) return;
    const dx = e.changedTouches[0].clientX - x0;
    const dy = e.changedTouches[0].clientY - y0;
    if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(idx + (dx < 0 ? 1 : -1));
    x0 = null;
  });
})();

/* ================== MAHSULOT FILTRI ================== */
const tabs = document.querySelectorAll(".tab");
const products = document.querySelectorAll(".product");
tabs.forEach((tab) =>
  tab.addEventListener("click", () => {
    tabs.forEach((t) => t.classList.toggle("is-active", t === tab));
    const f = tab.dataset.filter;
    products.forEach((p) => p.classList.toggle("is-hidden", f !== "all" && p.dataset.type !== f));
  })
);

/* ================== KARUSEL (profil tizimlari) ================== */
document.querySelectorAll("[data-carousel]").forEach((root) => {
  const track = root.querySelector(".carousel__track");
  const prev = root.querySelector("[data-prev]");
  const next = root.querySelector("[data-next]");
  const bar = root.querySelector(".carousel__progress span");
  const jumps = root.querySelectorAll("[data-jump]");
  const cards = [...track.children];

  const gap = () => parseFloat(getComputedStyle(track).columnGap) || 0;
  const step = () => cards[0].getBoundingClientRect().width + gap();
  const padL = () => parseFloat(getComputedStyle(track).paddingLeft) || 0;

  const maxX = () => track.scrollWidth - track.clientWidth;
  const atStart = () => track.scrollLeft <= 2;
  const atEnd = () => track.scrollLeft >= maxX() - 2;

  // Chetdami — bosish paytida joyida tekshiriladi (eskirgan holat bosishni to'smaydi)
  prev.addEventListener("click", () => { if (!atStart()) track.scrollBy({ left: -step(), behavior: "smooth" }); });
  next.addEventListener("click", () => { if (!atEnd()) track.scrollBy({ left: step(), behavior: "smooth" }); });

  function setGroup(group) {
    jumps.forEach((b) => {
      const on = b.dataset.jump === group;
      b.classList.toggle("is-active", on);
      b.setAttribute("aria-selected", String(on));
    });
  }

  // PVC / Alyuminiy: guruhning birinchi kartochkasiga o'tish
  let jumping = null; // o'tish davomida faol tab sakrab turmasligi uchun
  jumps.forEach((btn) =>
    btn.addEventListener("click", () => {
      const first = track.querySelector(`[data-group="${btn.dataset.jump}"]`);
      if (!first) return;
      jumping = btn.dataset.jump;
      setGroup(jumping);
      track.scrollTo({ left: Math.min(first.offsetLeft - padL(), maxX()), behavior: "smooth" });
    })
  );
  const setBtn = (btn, off) => { btn.classList.toggle("is-disabled", off); btn.setAttribute("aria-disabled", String(off)); };

  function update() {
    const max = maxX();
    const x = track.scrollLeft;
    setBtn(prev, atStart());
    setBtn(next, atEnd());
    root.classList.toggle("is-static", max <= 2);

    // Progress chizig'i: ko'rinib turgan qism va uning o'rni
    const ratio = track.clientWidth / track.scrollWidth;
    bar.style.width = `${ratio * 100}%`;
    bar.style.transform = `translateX(${max > 0 ? (x / max) * (1 / ratio - 1) * 100 : 0}%)`;

    // Faol guruh: ko'rinishdagi birinchi kartochka qaysi guruhga tegishli
    const visible = cards.find((c) => c.offsetLeft + c.offsetWidth / 2 >= x + padL()) || cards[0];
    const group = atEnd() ? cards[cards.length - 1].dataset.group : visible.dataset.group;
    if (!jumping) setGroup(group);
  }

  // Holat scroll hodisasining o'zida yangilanadi (hisob yengil; rAF'ga bog'liq emas)
  track.addEventListener("scroll", update, { passive: true });
  // Aylantirish tugagach: tabni yakuniy holatga keltirish
  let idle = 0;
  const settle = () => { jumping = null; update(); };
  track.addEventListener("scrollend", settle);
  track.addEventListener("scroll", () => { clearTimeout(idle); idle = setTimeout(settle, 150); }, { passive: true });
  window.addEventListener("resize", update);
  update();
});

/* ================== RANG NAMUNALARI ================== */
// Namuna ustiga kelinganda / fokusda / bosilganda ostida rang kodi va nomi ko'rinadi.
// Bosilgan namuna "qadab qo'yiladi" — sichqoncha ketganda ham o'sha rang ko'rinib turadi.
document.querySelectorAll("[data-swatches]").forEach((box) => {
  const name = box.querySelector(".swatches__name");
  const swatches = box.querySelectorAll(".swatch");
  let pinned = null;
  const show = (btn) => {
    name.textContent = btn ? btn.dataset.name : name.dataset.default;
    swatches.forEach((s) => s.classList.toggle("is-active", s === btn));
  };
  swatches.forEach((btn) => {
    btn.addEventListener("mouseenter", () => show(btn));
    btn.addEventListener("focus", () => show(btn));
    btn.addEventListener("click", () => { pinned = pinned === btn ? null : btn; show(pinned || btn); });
  });
  box.querySelector(".swatches__list").addEventListener("mouseleave", () => show(pinned));
  box.addEventListener("focusout", (e) => { if (!box.contains(e.relatedTarget)) show(pinned); });
});

// "Buyurtma" tugmasi bosilganda formadagi qiziqishni avtomatik tanlash
const interest = document.getElementById("interest");
document.querySelectorAll("[data-product]").forEach((link) =>
  link.addEventListener("click", () => { interest.value = link.dataset.product; })
);

/* ================== KALKULYATOR ================== */
const fmt = (n) => new Intl.NumberFormat("ru-RU").format(Math.round(n / 10) * 10).replace(/,/g, " ");
const calcForm = document.getElementById("calcForm");
const totalEl = document.getElementById("calcTotal");
const areaEl = document.getElementById("calcArea");

function clamp(v, min, max) { return Math.min(Math.max(v, min), max); }

function calculate() {
  const profile = calcForm.profile.value;
  const product = calcForm.product.value;
  const w = clamp(+document.getElementById("w").value || 0, 0, 600);
  const h = clamp(+document.getElementById("h").value || 0, 0, 400);
  const qty = clamp(Math.round(+document.getElementById("qty").value || 1), 1, 100);
  const glass = +document.getElementById("glass").value;
  const install = document.getElementById("install").checked;

  if (w < 30 || h < 30) {
    totalEl.textContent = "—";
    areaEl.textContent = "Введите размеры";
    return;
  }

  const area = Math.max((w * h) / 10000, CONFIG.minArea);
  let perItem = area * CONFIG.prices[profile][product] * glass;
  if (install) perItem += area * CONFIG.installPerM2;
  const total = perItem * qty;

  totalEl.textContent = `≈ ${fmt(total)} сомони`;
  areaEl.textContent = `${(area * qty).toFixed(2)} м² · ${qty} шт.`;
}
calcForm.addEventListener("input", calculate);
calcForm.addEventListener("submit", (e) => e.preventDefault());
calculate();

document.getElementById("calcCta").addEventListener("click", () => {
  const names = {
    pvc: { window: "Окна ПВХ", door: "Двери ПВХ" },
    alu: { window: "Алюминиевые окна", door: "Алюминиевые двери" },
  };
  interest.value = names[calcForm.profile.value][calcForm.product.value];
  const w = document.getElementById("w").value;
  const h = document.getElementById("h").value;
  const qty = document.getElementById("qty").value;
  document.getElementById("comment").value =
    `Калькулятор: ${w}×${h} см, ${qty} шт., ${totalEl.textContent}`;
});

/* ================== ARIZA FORMASI ================== */
const leadForm = document.getElementById("leadForm");
const phone = document.getElementById("phone");

// Telefon maskasi (Tojikiston): +992 90 123 45 67
phone.addEventListener("input", () => {
  let d = phone.value.replace(/\D/g, "");
  if (!d.startsWith("992")) d = "992" + d;
  d = d.slice(0, 12);
  const p = [d.slice(0, 3), d.slice(3, 5), d.slice(5, 8), d.slice(8, 10), d.slice(10, 12)].filter(Boolean);
  phone.value = "+" + p.join(" ");
  phone.closest(".field").classList.remove("has-error");
});
phone.addEventListener("focus", () => { if (!phone.value) phone.value = "+992 "; });

leadForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  const digits = phone.value.replace(/\D/g, "");
  if (digits.length !== 12) {
    phone.closest(".field").classList.add("has-error");
    phone.focus();
    return;
  }

  const data = Object.fromEntries(new FormData(leadForm));
  const btn = leadForm.querySelector("button[type=submit]");
  btn.disabled = true;
  btn.textContent = "Отправка...";

  try {
    if (CONFIG.leadEndpoint) {
      const res = await fetch(CONFIG.leadEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error(res.statusText);
    } else {
      console.info("Новая заявка (leadEndpoint не настроен):", data);
    }
    document.getElementById("leadSuccess").hidden = false;
    leadForm.reset();
  } catch (err) {
    alert("Произошла ошибка. Пожалуйста, позвоните нам: +992 90 000 00 00");
  } finally {
    btn.disabled = false;
    btn.textContent = "Отправить заявку";
  }
});

/* ================== ANIMATSIYALAR ================== */
// Raqamlar sanog'i
function countUp(el) {
  const target = +el.dataset.count;
  const suffix = el.dataset.suffix || "";
  const start = performance.now();
  const dur = 1400;
  (function tick(now) {
    const t = Math.min((now - start) / dur, 1);
    const eased = 1 - Math.pow(1 - t, 3);
    el.textContent = Math.round(target * eased).toLocaleString("ru-RU").replace(/ /g, " ") + suffix;
    if (t < 1) requestAnimationFrame(tick);
  })(start);
}

const revealTargets = document.querySelectorAll(
  ".adv, .product, .carousel, .fact, .news-card, .compare__col, .step, .review, .faq details, .calc__form, .lead, .section__head"
);
revealTargets.forEach((el) => el.classList.add("reveal"));

if ("IntersectionObserver" in window) {
  const io = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add("is-visible");
      io.unobserve(entry.target);
    });
  }, { threshold: 0.15 });
  revealTargets.forEach((el) => io.observe(el));

  const statIo = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (!entry.isIntersecting) return;
      countUp(entry.target);
      statIo.unobserve(entry.target);
    });
  });
  document.querySelectorAll("[data-count]").forEach((el) => statIo.observe(el));
} else {
  revealTargets.forEach((el) => el.classList.add("is-visible"));
  document.querySelectorAll("[data-count]").forEach((el) => (el.textContent = el.dataset.count + (el.dataset.suffix || "")));
}

document.getElementById("year").textContent = new Date().getFullYear();
