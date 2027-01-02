// escribe game.json: el manifiesto oraegn.game/0 con el sha-256 de cada archivo · node tools/manifest.js
const fs=require("fs"),path=require("path"),crypto=require("crypto"),root=path.join(__dirname,"..");
const files=["game.js","index.html","paegr.js","terreno3d.js","sat/pueblo.jpg","sat/pueblo-z.png","sat/pueblo.json","sat/calles.json","tests/test.js","tests/golden.json","tools/hornear.py","hornear.js","vendor/geotiff.js","vendor/geotiff.LICENSE","tools/manifest.js","LEEME.md"];
const h=(f)=>crypto.createHash("sha256").update(fs.readFileSync(path.join(root,f))).digest("hex"),K=require("../game.js");
const m={format:"oraegn.game/0",id:"kit",name:"MI PUEBLO🧩",version:K.version,license:"MIT",author:"Yæl Méndez · L:// Instituto Luterano Latinoamericano",
  kit:true,town:K.PUEBLO.nombre,route:K.PARADAS.map(p=>p.nombre),entry:{rules:"game.js",render:"index.html"},
  door:{rules_without_clock:true,deterministic_seed:2027,authority:"v| hold "+K.HOLD+" s = æ2 receipt (PÆGR)",passport:"stamp kit on arrive"},
  adaptive:{target:K.TARGET,gain:K.GAIN,window:K.WIN,min:0.5,max:2,rule:"level += (visit_rate_last10 − 0.80) × 0.25"},care:{rule:"stops with cuidado: true → above 40% speed is a fault"},
  satellite:{bake:"python3 tools/hornear.py LAT LON [HALF_DEG] [--osm]",pixel_m:"≈8.6 (0.02°); Sentinel-2 native 10 m",attribution:"Contains modified Copernicus Sentinel data · Copernicus DEM GLO-30"},streets:"© OpenStreetMap contributors (ODbL)",generate:{in_browser:"hornear.js: Nominatim → Sentinel-2 COG window (geotiff.js, MIT © EOX) → AWS Terrain Tiles → OSM streets + named places; stops picked by DP (south→north, flyable)",privacy:"location → town centre only"},
  tests:["node tests/test.js"],proven:"only signed visits count, care rule, adaptive both ways, replay, manifest hashes",not_proven:"drawing, sound, phone feel; receipts are integrity, not signatures",
  files:Object.fromEntries(files.map(f=>[f,h(f)]))};
fs.writeFileSync(path.join(root,"game.json"),JSON.stringify(m,null,2)+"\n");console.log("game.json",files.length,"archivos");
