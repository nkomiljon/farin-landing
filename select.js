/* ================== SELECT ==================
   Har bir <select> ni UI kit uslubidagi ro'yxatga aylantiradi (uslublar: styles.css, ".select").
   Asl <select> sahifada qoladi: qiymat, name, "input"/"change" hodisalari va form.reset() odatdagidek ishlaydi.
   Skript yuklanmasa, oddiy <select> ko'rinadi.
   Aylantirilmasin desangiz: <select data-native>. */
(function () {
  const nativeValue = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, "value");
  let uid = 0;

  function enhance(select) {
    const id = `select-${++uid}`;
    const root = document.createElement("div");
    root.className = "select";
    root.innerHTML =
      `<button type="button" class="select__btn" id="${id}" role="combobox" aria-haspopup="listbox" aria-expanded="false" aria-controls="${id}-list"><span class="select__value"></span></button>` +
      `<div class="select__list" id="${id}-list" role="listbox" tabindex="-1" hidden></div>`;
    const [btn, list] = root.children;
    const value = btn.firstElementChild;

    const label = select.labels[0];
    if (label) {
      label.htmlFor = id;
      label.id = label.id || `${id}-label`;
      list.setAttribute("aria-labelledby", label.id);
    } else if (select.getAttribute("aria-label")) {
      btn.setAttribute("aria-label", select.getAttribute("aria-label"));
      list.setAttribute("aria-label", select.getAttribute("aria-label"));
    }
    if (select.required) btn.setAttribute("aria-required", "true");

    // Xato va izoh: .field ichidagi <small> tugmaga bog'lanadi, .has-error esa aria-invalid ga aylanadi
    const field = select.closest(".field");
    const notes = field ? [...field.querySelectorAll("small")] : [];
    notes.forEach((n, i) => (n.id = n.id || `${id}-note-${i}`));
    const describedBy = select.getAttribute("aria-describedby");
    function syncError() {
      const invalid = !!field && field.classList.contains("has-error");
      invalid ? btn.setAttribute("aria-invalid", "true") : btn.removeAttribute("aria-invalid");
      const ids = notes.filter((n) => invalid || !n.classList.contains("error")).map((n) => n.id);
      if (describedBy) ids.unshift(describedBy);
      ids.length ? btn.setAttribute("aria-describedby", ids.join(" ")) : btn.removeAttribute("aria-describedby");
    }
    if (field) new MutationObserver(syncError).observe(field, { attributes: true, attributeFilter: ["class"] });
    syncError();

    select.before(root);
    root.append(select);
    select.tabIndex = -1;
    select.setAttribute("aria-hidden", "true");

    // Variantlar: <option> va <optgroup> dan
    const items = [];
    const addOption = (option, parent) => {
      if (option.hidden) return;
      const el = document.createElement("div");
      el.className = "select__option";
      el.id = `${id}-${items.length}`;
      el.setAttribute("role", "option");
      if (option.disabled) el.setAttribute("aria-disabled", "true");
      el.textContent = option.label;
      parent.append(el);
      items.push({ el, option });
    };
    for (const child of select.children) {
      if (child.tagName !== "OPTGROUP") { addOption(child, list); continue; }
      const group = document.createElement("div");
      group.setAttribute("role", "group");
      const title = document.createElement("div");
      title.className = "select__group";
      title.id = `${id}-group-${list.children.length}`;
      title.setAttribute("role", "presentation");
      group.setAttribute("aria-labelledby", title.id);
      title.textContent = child.label;
      group.append(title);
      list.append(group);
      [...child.children].forEach((o) => addOption(o, group));
    }

    let active = -1;
    const isOpen = () => !list.hidden;

    function sync() {
      const current = select.selectedOptions[0];
      value.textContent = current ? current.label : "";
      root.classList.toggle("is-placeholder", !!current && current.value === "");
      btn.disabled = select.disabled;
      items.forEach(({ el, option }) => el.setAttribute("aria-selected", String(option === current)));
    }

    function setActive(i, scroll = true) {
      if (items[active]) items[active].el.classList.remove("is-active");
      active = i;
      const item = items[active];
      if (!item) return btn.removeAttribute("aria-activedescendant");
      item.el.classList.add("is-active");
      btn.setAttribute("aria-activedescendant", item.el.id);
      if (scroll) item.el.scrollIntoView({ block: "nearest" });
    }

    // Keyingi tanlasa bo'ladigan variant
    function move(from, dir) {
      for (let i = from; i >= 0 && i < items.length; i += dir) if (!items[i].option.disabled) return setActive(i);
    }

    const onOutside = (e) => { if (!root.contains(e.target)) close(); };

    function open() {
      if (isOpen() || btn.disabled) return;
      btn.focus({ preventScroll: true }); // Safari bosilganda tugmaga o'zi fokus bermaydi
      document.addEventListener("pointerdown", onOutside);
      list.hidden = false;
      btn.setAttribute("aria-expanded", "true");
      root.classList.add("is-open");
      // Pastda joy yetmasa — tepaga ochiladi
      const r = btn.getBoundingClientRect();
      const below = innerHeight - r.bottom;
      root.classList.toggle("is-up", below < list.offsetHeight + 16 && r.top > below);
      const i = items.findIndex(({ option }) => option.selected);
      i >= 0 ? setActive(i) : move(0, 1);
    }

    function close() {
      if (!isOpen()) return;
      list.hidden = true;
      document.removeEventListener("pointerdown", onOutside);
      btn.setAttribute("aria-expanded", "false");
      root.classList.remove("is-open", "is-up");
      setActive(-1);
    }

    function choose(i) {
      const item = items[i];
      if (!item || item.option.disabled) return;
      const changed = !item.option.selected;
      item.option.selected = true;
      sync();
      close();
      if (changed) ["input", "change"].forEach((t) => select.dispatchEvent(new Event(t, { bubbles: true })));
    }

    btn.addEventListener("click", () => (isOpen() ? close() : open()));
    btn.addEventListener("blur", close);
    list.addEventListener("mousedown", (e) => e.preventDefault()); // fokus tugmada qoladi
    const indexOf = (e) => items.findIndex(({ el }) => el === e.target.closest(".select__option"));
    list.addEventListener("click", (e) => choose(indexOf(e)));
    list.addEventListener("mousemove", (e) => {
      const i = indexOf(e);
      if (i >= 0 && i !== active && !items[i].option.disabled) setActive(i, false);
    });

    // <select> ga fokus tushsa (autofill, form.reportValidity()), uni tugmaga o'tkazamiz
    select.addEventListener("focus", () => btn.focus());

    // PageUp/PageDown: 10 ta variantga sakrash, chetda tanlasa bo'ladigan variantda to'xtaydi
    function jump(step) {
      const i = Math.max(0, Math.min(items.length - 1, active + step));
      const dir = Math.sign(step);
      const before = active;
      move(i, dir);
      if (active === before) move(i, -dir);
    }

    // Harf bo'yicha qidirish: "ал" — shunday boshlanadigani, "ааа" — "а" li variantlar bo'ylab aylanish
    function search(text) {
      const same = [...text].every((c) => c === text[0]);
      const query = same ? text[0] : text;
      const start = same ? active + 1 : Math.max(active, 0);
      for (let n = 0; n < items.length; n++) {
        const i = (start + n) % items.length;
        const { option } = items[i];
        if (!option.disabled && option.label.trim().toLowerCase().startsWith(query)) return setActive(i);
      }
    }

    // Klaviatura (WAI-ARIA "select-only combobox"): strelkalar, Home/End, PageUp/PageDown,
    // Enter/Space, Esc, Tab, Alt+strelka va harf bo'yicha qidirish
    let typed = "", timer = 0;
    btn.addEventListener("keydown", (e) => {
      if (e.ctrlKey || e.metaKey) return;
      const k = e.key;
      if (e.altKey && k !== "ArrowDown" && k !== "ArrowUp") return;
      const letter = k.length === 1 && (k !== " " || typed);
      if (!isOpen()) {
        if (letter) open();
        else if (["ArrowDown", "ArrowUp", "Enter", " ", "Home", "End"].includes(k)) {
          e.preventDefault();
          open();
          if (k === "Home") move(0, 1);
          if (k === "End") move(items.length - 1, -1);
          return;
        } else return;
      }
      if (e.altKey) { e.preventDefault(); return k === "ArrowUp" ? choose(active) : undefined; }
      if (letter) {
        e.preventDefault();
        clearTimeout(timer);
        timer = setTimeout(() => (typed = ""), 600);
        typed += k.toLowerCase();
        return search(typed);
      }
      if (k === "Tab") { choose(active); return close(); }
      const actions = {
        ArrowDown: () => move(active + 1, 1),
        ArrowUp: () => move(active - 1, -1),
        Home: () => move(0, 1),
        End: () => move(items.length - 1, -1),
        PageDown: () => jump(10),
        PageUp: () => jump(-10),
        Enter: () => choose(active),
        " ": () => choose(active),
        Escape: close,
      };
      if (actions[k]) { e.preventDefault(); e.stopPropagation(); actions[k](); }
    });

    // Boshqa skript select.value = "..." deb yozsa ham ko'rinish yangilanadi
    Object.defineProperty(select, "value", {
      configurable: true,
      get() { return nativeValue.get.call(this); },
      set(v) { nativeValue.set.call(this, v); sync(); },
    });
    select.addEventListener("change", sync);
    if (select.form) select.form.addEventListener("reset", () => setTimeout(sync));
    new MutationObserver(sync).observe(select, { attributes: true, attributeFilter: ["disabled"] });
    sync();
  }

  document.querySelectorAll("select:not([data-native]):not([multiple])").forEach(enhance);
})();
