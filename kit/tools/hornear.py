# MI PUEBLO🧩 · hornear.py · hornea TU pueblo desde satélite (datos abiertos, sin cuenta):
#   Sentinel-2 L2A color verdadero (Earth Search STAC) + relieve Copernicus DEM GLO-30.
# Uso:  pip install numpy rasterio pillow
#       python3 tools/hornear.py 14.97 -89.53          (latitud, longitud del centro de tu pueblo)
#       python3 tools/hornear.py 14.97 -89.53 0.05     (medio lado en grados; 0.05 ≈ 11 km de lado)
#       python3 tools/hornear.py 14.9745 -89.5295 0.02 --osm   (además baja las calles de OpenStreetMap → sat/calles.json)
# Escribe sat/pueblo.jpg, sat/pueblo-z.png y sat/pueblo.json. Después cambia PUEBLO y PARADAS en game.js.
# Tip: 0.02 ≈ 4.4 km de lado ≈ 8.6 m por píxel; Sentinel-2 ve 10 m, así que más cerca no da más detalle.
# Si compartes tu juego, deja la atribución de Copernicus que queda en pueblo.json.
# MIT © 2027 Yæl Méndez · L:// Instituto Luterano Latinoamericano · #opensourceware
import json, sys, urllib.request, urllib.parse, numpy as np, rasterio
from rasterio.warp import transform_bounds, reproject, Resampling
from rasterio.windows import from_bounds
from PIL import Image
import os; OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "sat"); os.makedirs(OUT, exist_ok=True)
OSM = "--osm" in sys.argv; ARGS = [a for a in sys.argv[1:] if not a.startswith("--")]
PLACES = {"pueblo": (float(ARGS[1]), float(ARGS[0]), float(ARGS[2]) if len(ARGS) > 2 else 0.07)} if len(ARGS) > 1 else {}
if not PLACES: sys.exit("uso: python3 tools/hornear.py LATITUD LONGITUD [MEDIO_LADO_GRADOS]")
N = 512
def stac(lon, lat, h):
    bbox = f"{lon-h},{lat-h},{lon+h},{lat+h}"
    q = urllib.parse.urlencode({"collections": "sentinel-2-l2a", "bbox": bbox, "limit": 30, "datetime": "2026-06-01T00:00:00Z/2027-01-02T00:00:00Z",
        "query": json.dumps({"eo:cloud_cover": {"lt": 15}}), "sortby": "-properties.datetime"})
    d = json.load(urllib.request.urlopen("https://earth-search.aws.element84.com/v1/search?" + q, timeout=60))
    # prefer the scene whose footprint covers the centre with the fewest clouds
    best = None
    for f in d["features"]:
        (x0, y0, x1, y1) = f["bbox"]
        if not (x0 <= lon - h and x1 >= lon + h and y0 <= lat - h and y1 >= lat + h): continue
        if best is None or f["properties"]["eo:cloud_cover"] < best["properties"]["eo:cloud_cover"]: best = f
    if best is None:  # ningún paso cubre todo: toma el de menos nubes que cubra el centro (puede quedar un borde negro)
        for f in d["features"]:
            (x0, y0, x1, y1) = f["bbox"]
            if x0 <= lon <= x1 and y0 <= lat <= y1 and (best is None or f["properties"]["eo:cloud_cover"] < best["properties"]["eo:cloud_cover"]): best = f
    return best
def read_grid(url, lon, lat, h, bands=None):
    dst = np.zeros((len(bands) if bands else 1, N, N), dtype=np.float32)
    from rasterio.transform import from_bounds as tfb
    tr = tfb(lon - h, lat - h, lon + h, lat + h, N, N)
    with rasterio.Env(AWS_NO_SIGN_REQUEST="YES", GDAL_DISABLE_READDIR_ON_OPEN="EMPTY_DIR"):
        with rasterio.open(url) as src:
            for i, b in enumerate(bands or [1]):
                reproject(rasterio.band(src, b), dst[i], dst_transform=tr, dst_crs="EPSG:4326", resampling=Resampling.bilinear)
    return dst
def dem_url(lon, lat):
    la, lo = int(np.floor(lat)), int(np.floor(lon))
    tag = f"Copernicus_DSM_COG_10_{'N' if la >= 0 else 'S'}{abs(la):02d}_00_{'E' if lo >= 0 else 'W'}{abs(lo):03d}_00_DEM"
    return f"https://copernicus-dem-30m.s3.amazonaws.com/{tag}/{tag}.tif"
for pid in PLACES:
    lon, lat, h = PLACES[pid]
    f = stac(lon, lat, h)
    if not f: print(pid, "no scene"); continue
    rgb = read_grid(f["assets"]["visual"]["href"], lon, lat, h, [1, 2, 3])
    z = np.zeros((N, N), np.float32)
    for la in {int(np.floor(lat - h)), int(np.floor(lat + h))}:
        for lo in {int(np.floor(lon - h)), int(np.floor(lon + h))}:
            try: z = np.maximum(z, read_grid(dem_url(lo + 0.5, la + 0.5), lon, lat, h)[0])
            except Exception as e: print(pid, "dem tile", la, lo, e)
    # hillshade (sun from NW, 45°); pixel size in metres
    px = (2 * h * 111320 * np.cos(np.radians(lat))) / N; py = (2 * h * 110540) / N
    gy, gx = np.gradient(z, py, px); slope = np.arctan(np.hypot(gx, gy)); aspect = np.arctan2(-gx, gy)
    az, alt = np.radians(315), np.radians(45)
    hs = np.clip(np.sin(alt) * np.cos(slope) + np.cos(alt) * np.sin(slope) * np.cos(az - aspect), 0, 1)
    img = np.transpose(rgb, (1, 2, 0)); img = np.clip((img - np.percentile(img, 1)) / (np.percentile(img, 99.5) - np.percentile(img, 1) + 1e-6), 0, 1)
    img = np.clip(img * (0.55 + 0.6 * hs[..., None]), 0, 1)
    Image.fromarray((img * 255).astype(np.uint8)).save(f"{OUT}/{pid}.jpg", quality=84)
    zi = np.clip(z, 0, None); zmax = float(zi.max()) or 1
    Image.fromarray((zi / zmax * 255).astype(np.uint8)).save(f"{OUT}/{pid}-z.png")
    meta = {"id": pid, "lon": lon, "lat": lat, "half_deg": h, "pixel_m": round(px * N / N, 1), "scene": f["id"], "datetime": f["properties"]["datetime"],
            "cloud": round(f["properties"]["eo:cloud_cover"], 2), "z_min_m": round(float(z.min())), "z_max_m": round(float(z.max())),
            "source_pixel_m": 10, "attribution": "Contains modified Copernicus Sentinel data " + f["properties"]["datetime"][:4] + " · Copernicus DEM GLO-30 © DLR e.V. 2010-2014 and © Airbus Defence and Space GmbH 2014-2018 provided under COPERNICUS by the European Union and ESA"}
    json.dump(meta, open(f"{OUT}/{pid}.json", "w"), ensure_ascii=False, indent=1); print(pid, meta["scene"], meta["datetime"], meta["cloud"], meta["z_min_m"], meta["z_max_m"])

# 🛣️ calles de OpenStreetMap (© colaboradores de OpenStreetMap, ODbL): líneas en coordenadas del juego (x −6200…6200, y 0…12400)
if OSM:
    lon, lat, h = PLACES["pueblo"]; q = f"[out:json][timeout:60];way[highway~\"^(primary|secondary|tertiary|residential|unclassified|trunk)$\"]({lat-h},{lon-h},{lat+h},{lon+h});out geom qt;"
    d = None
    for u in ["https://maps.mail.ru/osm/tools/overpass/api/interpreter", "https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]:
        try: d = json.load(urllib.request.urlopen(urllib.request.Request(u, data=urllib.parse.urlencode({"data": q}).encode(), headers={"User-Agent": "ORAEGN-kit/0.2"}), timeout=90)); break
        except Exception as e:
            print("osm", u, e)
            try: import subprocess; d = json.loads(subprocess.run(["curl", "-s", "--max-time", "110", u, "--data-urlencode", "data=" + q], capture_output=True, text=True, timeout=120).stdout); break
            except Exception as e2: print("osm curl", e2)
    if d:
        W = 12400; lines = []
        for e in d["elements"]:
            pts = [[round((p["lon"] - lon) / (2 * h) * W), round((p["lat"] - (lat - h)) / (2 * h) * W)] for p in e.get("geometry", [])]
            if len(pts) > 1: lines.append({"k": e["tags"].get("highway", ""), "n": e["tags"].get("name", ""), "p": pts})
        json.dump({"source": "© OpenStreetMap contributors (ODbL)", "lines": lines}, open(f"{OUT}/calles.json", "w"), ensure_ascii=False, separators=(",", ":"))
        print("calles", len(lines), "líneas")
