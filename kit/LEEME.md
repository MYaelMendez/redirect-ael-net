# MI PUEBLO🧩 · el kit de ORÆGN

Un juego que ya funciona, hecho para que lo cambies: vuelas un platillo sobre un pueblo real (satélite en 3D) y visitas sus lugares. Cada visita la firmas tú con **v|**.

## Haz el de tu pueblo en 4 pasos
1. **Tu pueblo desde satélite**: `pip install numpy rasterio pillow` y `python3 tools/hornear.py LATITUD LONGITUD` (por ejemplo `14.97 -89.53`). Escribe `sat/pueblo.*`.
2. **Tus lugares**: abre `game.js` y cambia `PUEBLO` y `PARADAS` (nombre, x de −700 a 700, y de 0 a 1, `cuidado: true` si hay que ir despacio).
3. **Prueba**: `node tests/test.js`. Si cambiaste las paradas a propósito: `node tests/test.js --write-golden`, y luego `node tools/manifest.js`.
4. **Juega**: `python3 -m http.server 8000` en la carpeta de arriba y abre `http://localhost:8000/kit/`.

## Reglas a la vista (en game.js)
- Adaptación: `nivel += (visitas de las últimas 10 − 0.80) × 0.25`, entre 0.5 y 2.0.
- Autoridad: una visita cuenta solo con v| sostenido 1.2 s, despacio.
- Cuidado: cerca de una parada con cuidado, más de 40% de velocidad es falta.
- El modelo habla, las reglas deciden. wætz te guía; Asimov vuela la demo y nunca firma.

## Para sumarlo a ORÆGN
Una carpeta + una línea en `juegos.json` (ver `docs/PUERTA-NUEVA.md` en LutheranInstitute/oraegn).

Satélite: Contains modified Copernicus Sentinel data 2026 · Copernicus DEM GLO-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA.
MIT © 2027 Yæl Méndez · L:// Instituto Luterano Latinoamericano · #opensourceware
