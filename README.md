# ATLAS

Marg‘ilon ipak dizayn studiyasi uchun interaktiv veb-sayt.

## Ishga tushirish

Node.js 22.12+ va npm bilan:

```sh
npm ci
npm run dev
```

## Ishlab chiqarish uchun yig‘ish

```sh
npm run build
npm run preview
```

Vite tayyor fayllarni `dist/` papkasiga joylaydi.

## Sahna

- `main.js` sahifa holatini GSAP ScrollTrigger orqali boshqaradi. Animatsiya vaqtga bog‘liq emas.
- `scene.js` bitta WebGL canvas, kamera va moslashuvchan rakurslarni boshqaradi.
- `fibres.js` uchta ipak ipini alohida tolalardan hosil qiladi.
- `loom.js` tanda, arqoq va mato uchun umumiy koordinatalardan foydalanadi. Naqsh chetlari oynadagi aks kabi takrorlanadi.
- WebGL 2 ishlamasa yoki harakatni kamaytirish sozlamasi yoqilgan bo‘lsa, sahifa statik ko‘rinishga o‘tadi.

## Materiallar

Anor, Tun, Tong va naqsh teksturasi ushbu loyiha uchun sun’iy intellekt yordamida yaratilgan. WebP rasmlar va Cormorant Garamond shrift fayli `public/` papkasida. Manrope npm orqali ulanadi. Shrift litsenziyalari `public/OFL.txt` va `public/Manrope-LICENSE.txt` fayllarida.
