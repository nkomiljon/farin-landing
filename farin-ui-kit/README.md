# Farin UI kit

`index.html` faylini brauzerda oching. Yig'ish (build) va JavaScript kerak emas.

## Loyihaga ulash

```html
<link rel="stylesheet" href="css/tokens.css">
<link rel="stylesheet" href="css/components.css">
<button class="f-btn">каталог</button>
```

`css` va `assets` papkalari yonma-yon turishi kerak. `css/docs.css` faqat ko'rgazma sahifasi uchun.

- `css/tokens.css` — rang, shrift, o'lcham o'zgaruvchilari va fon klasslari (`.on-black`, `.on-light` …)
- `css/components.css` — komponentlar (`f-` prefiksi)
- `assets/` — logo, ikonka, oval, trapetsiya, pattern va stikerlar (SVG)

Ikonka va logo `index.html` boshidagi SVG sprite orqali chaqiriladi: `<use href="#i-power"/>`, `<use href="#logo"/>`. O'z sahifangizga sprite'ni ham ko'chiring yoki `assets/` dagi alohida fayllarni ishlating.

## Shrift

Asosiy shrift — TT Travels Text (litsenziyali, kitga kirmagan). U bo'lmasa, brendbukdagi rasmiy muqobil Montserrat (Google Fonts) ishlaydi.
