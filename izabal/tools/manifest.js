// writes game.json: the oraegn.game/0 manifest with SHA-256 of every file it names · node tools/manifest.js
const fs=require("fs"),path=require("path"),crypto=require("crypto"),root=path.join(__dirname,"..");
const files=["game.js","index.html","voices.js","paegr.js","tests/test.js"];
const h=(f)=>crypto.createHash("sha256").update(fs.readFileSync(path.join(root,f))).digest("hex");
const G=require("../game.js");
const m={format:"oraegn.game/0",id:"izabal",name:"IZABAL🚤",version:G.version,license:"MIT",author:"Yæl Méndez · L:// Instituto Luterano Latinoamericano",
  route:G.DOCKS.map(d=>d.name),entry:{rules:"game.js",render:"index.html"},
  door:{rules_without_clock:true,deterministic_seed:1652,authority:"v| hold "+G.HOLD+" s = æ2 receipt (PÆGR)",passport:"stamp izabal on arrive"},
  adaptive:{target:G.TARGET,gain:G.GAIN,window:G.WIN,min:0.5,max:2,rule:"level += (clean_rate_last10 − 0.80) × 0.25"},
  care:{manatee_zone:G.ZONE,max_speed:G.MANATEE_MAX},
  voices:{model:"Qwen3-0.6B-q4f16_1-MLC",embedded:false,source:"WebLLM (mlc-ai)",optional:true,fallback:"written"},
  viewport:"1:1 stage (9:16 phone = square screen + pager strip + two-thumb pad)",controls:{pad:"gaemr/0",hands:"diestro · zurdo · ambi",steer:"axis (left thumb or 🛞 tilt)",hold:"v| (right thumb)",remote:"æ TV chassis via postMessage"},
  chassis:{gaemr:"0.1.0 (shared at /gaemr.js)",paegr:"0.3.0",passport:"0.2.0 (shared at /passport.js)",voices:"0.2.0"},
  tests:["node tests/test.js"],proven:"rules, adaptive both ways, care rule, docks need v|, replay, manifest hashes",not_proven:"drawing, sound, real model on a phone; receipts are integrity, not signatures",
  files:Object.fromEntries(files.map(f=>[f,h(f)]))};
fs.writeFileSync(path.join(root,"game.json"),JSON.stringify(m,null,2)+"\n");console.log("game.json",Object.keys(m.files).length,"files");
