# MI PUEBLO🧩 · el kit de ORÆGN

Un juego que ya funciona, hecho para que lo cambies: vuelas un platillo sobre un pueblo real (satélite en 3D) y visitas sus lugares. Cada visita la firmas tú con **v|**.

## 🌎 En el teléfono, sin instalar nada
Toca **🌎 Genera tu pueblo**, escribe tu pueblo (o usa tu ubicación: solo guardamos el pueblo, nunca tu calle) y en segundos bajan el satélite, el relieve, las calles y lugares reales como paradas. Zacapa es el orægn; tu pueblo es tuyo. Tu link de reto lleva el pueblo para que otros lo vuelen.

## Haz el de tu pueblo en 4 pasos (en la computadora)
1. **Tu pueblo desde satélite**: `pip install numpy rasterio pillow` y `python3 tools/hornear.py LATITUD LONGITUD 0.02 --osm` (por ejemplo `14.9745 -89.5295 0.02 --osm`). Escribe `sat/pueblo.*` y las calles en `sat/calles.json`. 0.02° ≈ 8.6 m por píxel: Sentinel-2 ve 10 m, así que más cerca no da más detalle.
2. **Tus lugares**: abre `game.js` y cambia `PUEBLO` (el mismo centro y medio lado que horneaste) y `PARADAS` con su `lat` y `lon` reales (de OpenStreetMap o cualquier mapa), de sur a norte; `cuidado: true` si hay que ir despacio.
3. **Prueba**: `node tests/test.js`. Si cambiaste las paradas a propósito: `node tests/test.js --write-golden`, y luego `node tools/manifest.js`.
4. **Juega**: `python3 -m http.server 8000` en la carpeta de arriba y abre `http://localhost:8000/kit/`.

## Reglas a la vista (en game.js)
- Adaptación: `nivel += (visitas de las últimas 10 − 0.80) × 0.25`, entre 0.5 y 2.0.
- Autoridad: una visita cuenta solo con v| sostenido 1.2 s, despacio.
- Cuidado: cerca de una parada con cuidado, más de 40% de velocidad es falta.
- 👻 Fantasma: tu mejor vuelo (más visitas, luego menos segundos) se guarda solo en tu teléfono y vuela contigo. Solo se dibuja: las reglas no lo ven. Apágalo con `?fantasma=0`.
- El modelo habla, las reglas deciden. wætz te guía; Asimov vuela la demo y nunca firma.

## Para sumarlo a ORÆGN
Una carpeta + una línea en `juegos.json` (ver `docs/PUERTA-NUEVA.md` en LutheranInstitute/oraegn).

Calles y lugares: © OpenStreetMap contributors (ODbL). Relieve de pueblos generados: Terrain Tiles (Mapzen, AWS; SRTM y otras fuentes). geotiff.js: MIT © EOX IT Services.
Satélite: Contains modified Copernicus Sentinel data 2026 · Copernicus DEM GLO-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA.
MIT © 2027 Yæl Méndez · L:// Instituto Luterano Latinoamericano · #opensourceware
