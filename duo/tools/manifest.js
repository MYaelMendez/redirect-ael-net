// writes game.json: the oraegn.game/0 manifest with SHA-256 of every file it names · node tools/manifest.js
const fs=require("fs"),path=require("path"),crypto=require("crypto"),root=path.join(__dirname,"..");
const files=["game.js","index.html","paegr.js","tests/test.js","sat/index.json","sat/antigua.jpg","sat/atitlan.jpg","sat/zacapa.jpg","sat/quirigua.jpg","sat/livingston.jpg","terreno3d.js","tests/golden.json",...["antigua","atitlan","zacapa","quirigua","livingston"].map(p=>"sat/"+p+"-z.png"),"tools/manifest.js"];
const h=(f)=>crypto.createHash("sha256").update(fs.readFileSync(path.join(root,f))).digest("hex");
const G=require("../game.js");
const m={format:"oraegn.game/0",id:"duo",name:"DÚO🛸",version:G.version,license:"MIT",author:"Yæl Méndez · L:// Instituto Luterano Latinoamericano",
  route:G.PLACES.map(p=>p.name),entry:{rules:"game.js",render:"index.html"},pilots:{human:"wætz · English and computing",agent:"Asimov · braille (æscii layer 1: byte b = U+2800 + b)"},
  door:{rules_without_clock:true,deterministic_seed:2027,authority:"v| hold "+G.HOLD+" s = æ2 receipt (PÆGR)",truth:"the word list decides; the agent never does",passport:"stamp duo on arrive"},
  adaptive:{target:G.TARGET,gain:G.GAIN,window:G.WIN,min:0.5,max:2,rule:"level += (right_rate_last10 − 0.80) × 0.25"},
  link:{max:G.LINK,rule:"stay within the .llm link of Asimov outside gates"},words:G.WORDS,voices:null,feel:{juice:"shared at /juice.js (Web Audio music + SFX in code, buzz, shake, sparks; never reads outcomes)",relief3d:"terreno3d.js (satellite view: Sentinel-2 color + Copernicus DEM height, voxel ray-cast, ?v3d=0 for flat)"},
  viewport:"1:1 stage (9:16 phone = square screen + pager strip + two-thumb pad)",controls:{pad:"gaemr/0",steer:"axis (left thumb or 🛞 tilt)",hold:"v| (right thumb)",remote:"æ TV chassis via postMessage"},
  chassis:{gaemr:"shared at /gaemr.js",paegr:"0.3.0",passport:"shared at /passport.js"},
  tests:["node tests/test.js"],proven:"only signed answers count, wrong gate is a miss, link rule, adaptive both ways, agent braille round-trips UTF-8, replay, manifest hashes",not_proven:"drawing, sound, phone feel; receipts are integrity, not signatures",
  files:Object.fromEntries(files.map(f=>[f,h(f)]))};
fs.writeFileSync(path.join(root,"game.json"),JSON.stringify(m,null,2)+"\n");console.log("game.json",Object.keys(m.files).length,"files");
