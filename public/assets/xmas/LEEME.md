# Imágenes del evento de Navidad

En producción NO se sirven desde acá (Vercel) sino desde S3: `https://royaljuegos-imagenes.s3.us-east-2.amazonaws.com/assets/xmas/<id>.webp`.
El front arma la URL con `VITE_ASSETS_URL` (+ `VITE_ASSETS_VERSION`), ver `src/utils/assetUrl.js`.
Esta carpeta solo se usa en desarrollo cuando `VITE_ASSETS_URL` está vacía (busca `<id>.png`).

Para subir: poner los PNG (como salen de la IA, con estos nombres) en una carpeta y, en el back,
`npm run assets:xmas -- "D:\ruta\a\la\carpeta"`. El script los achica, los pasa a WebP y los sube.
Mientras falte alguna imagen, la web muestra un ícono o un borde provisorio.

- Marcos (salen a 512): xmas_frame_candycane, xmas_frame_wreath, xmas_frame_lights, xmas_frame_snowflake, xmas_frame_gifts, xmas_frame_reindeer, xmas_frame_goldstar, xmas_frame_royal (hueco cuadrado redondeado = 72% central)
- Avatares (512): xmas_avatar_1 … xmas_avatar_6
- Prendas, solo el ícono para la web (256): xmas_acc_santahat, _elfhat, _antlers, _crown, _sweater, _santasuit, _scarf, _glasses, _beard. La prenda de verdad es un sprite dentro del build de Unity del vestidor.
- Insignias (256): xmas_badge_1 … xmas_badge_5, badge_founder, badge_first_christmas_2026
- Trofeo final (512): xmas_trophy_2026
- Íconos (128): xmas_icon_xp, xmas_icon_mission, xmas_icon_chips, xmas_icon_calendar
- Banners: xmas_banner_home (1920 de ancho), xmas_banner_mobile (1080 de ancho)

El catálogo (nombres, rareza y en qué casilla sale cada uno) está en el back: src/modules/cosmetics/cosmetics.catalog.ts y src/common/constants/christmas-event.ts.
