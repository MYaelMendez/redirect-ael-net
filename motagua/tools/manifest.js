// writes game.json: the oraegn.game/0 manifest with SHA-256 of every file it names · node tools/manifest.js
const fs=require("fs"),path=require("path"),crypto=require("crypto"),root=path.join(__dirname,"..");
const files=["game.js","braille.js","index.html","paegr.js","tests/test.js"];
const h=(f)=>crypto.createHash("sha256").update(fs.readFileSync(path.join(root,f))).digest("hex");
const G=require("../game.js");
const m={format:"oraegn.game/0",id:"motagua",name:"MOTAGUA⏳",version:G.version,license:"MIT",author:"Yæl Méndez · L:// Instituto Luterano Latinoamericano",
  route:G.STOPS.map(d=>d.name),entry:{rules:"game.js",render:"index.html",language:"braille.js"},coordinates:"x·y·z·æ (æ = years before today)",
  door:{rules_without_clock:true,deterministic_seed:1974,authority:"v| hold "+G.HOLD+" s = æ2 receipt (PÆGR)",passport:"stamp motagua on arrive"},
  adaptive:{target:G.TARGET,gain:G.GAIN,window:G.WIN,min:0.5,max:2,rule:"level += (clean_rate_last10 − 0.80) × 0.25"},
  care:{animal_zones:G.ANIMALS.map(a=>({id:a.id,name:a.name,from:a.from,to:a.to})),max_speed:G.CARE_MAX},eras:{1:"Cretaceous ~95 Ma (north-of-fault jadeitite ~98–80 Ma)",jump:G.JUMP,2:"late Pleistocene (Estanzuela fauna)"},
  voices:null,
  viewport:"1:1 stage (9:16 phone = square screen + pager strip + two-thumb pad)",controls:{pad:"gaemr/0",hands:"diestro · zurdo · ambi",steer:"axis (left thumb or 🛞 tilt)",hold:"v| (right thumb)",remote:"æ TV chassis via postMessage"},
  chassis:{gaemr:"0.1.0 (shared at /gaemr.js)",paegr:"0.3.0",passport:"0.2.0 (shared at /passport.js)"},
  tests:["node tests/test.js"],proven:"rules, era order, animals only in era 2, care rule, jade and landing need v|, adaptive both ways, replay, manifest hashes",not_proven:"drawing, sound, phone feel; receipts are integrity, not signatures; dinosaurs shown are of the era, not Guatemalan finds",
  files:Object.fromEntries(files.map(f=>[f,h(f)]))};
fs.writeFileSync(path.join(root,"game.json"),JSON.stringify(m,null,2)+"\n");console.log("game.json",Object.keys(m.files).length,"files");
