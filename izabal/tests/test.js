// IZABAL🚤 tests · node tests/test.js [--tease=nohold|noadapt|nomanatee] [--write-golden]
const fs=require("fs"),path=require("path"),crypto=require("crypto"),I=require("../game.js");
const tz=(process.argv.find(a=>a.startsWith("--tease="))||"").split("=")[1]||null;
let pass=0,fail=0;const ok=(n,c,i="")=>{c?(pass++,console.log("  PASA ",n)):(fail++,console.log("  FALLA",n,i))};
function sail(o,p){const g=I.createGame(Object.assign({seed:1652},o,tz?{tease:tz}:{}));const ev=[];for(let i=0;i<60*400&&!g.state.done;i++)ev.push(...g.step(1/60,p(g)));return {g,ev};}
console.log("IZABAL🚤 tests"+(tz?` · TEASE ${tz} (some SHOULD fail)`:""));
const A=sail({},g=>I.autopilot(g));
ok("El Estor → Livingston, and it arrives",I.DOCKS[0].id==="estor"&&I.DOCKS.at(-1).id==="livingston"&&A.g.state.done);
ok("3 docks moored with v|",A.g.state.moored===3,"moored="+A.g.state.moored);
ok("no hold → no dock, no passengers",(()=>{const B=sail({},g=>I.autopilot(g,{holds:false}));return B.g.state.moored===0&&B.g.state.passengers===0})());
ok("every mooring is æ2 after the sign reaches 100%",A.ev.filter(e=>e.type==="moored").every(M=>{const i=A.ev.indexOf(M),s=A.ev.slice(0,i).reverse().find(e=>e.type==="sign"&&e.id===M.id);return M.tier==="æ2"&&s&&s.p>=0.999}));
// care rule
ok("careful captain: 0 manatee violations",A.g.state.manatee===0,"manatee="+A.g.state.manatee);
const C=sail({},g=>I.autopilot(g,{skill:0,care:false}));
ok("careless captain: manatee violations counted",C.g.state.manatee>0,"manatee="+C.g.state.manatee);
ok("no logs or cayucos spawn among the manatees",(()=>{const g=I.createGame({seed:1652});let bad=0;for(let i=0;i<60*400&&!g.state.done;i++){g.step(1/60,I.autopilot(g));bad+=g.state.obs.filter(b=>I.inZone(b.y)).length}return bad===0})());
// adaptive, same open rule as RÆCE
ok("skilled captain → water gets harder (level > 1.3)",A.g.state.level>1.3,"level="+A.g.state.level.toFixed(2));
ok("struggling captain → water gets easier (level < 0.8)",C.g.state.level<0.8,"level="+C.g.state.level.toFixed(2));
ok("level always within 0.5–2.0",[A,C].every(x=>x.ev.filter(e=>e.level!=null).every(e=>e.level>=0.5&&e.level<=2)));
// replay + golden
const snap=JSON.stringify(A.g.snapshot());ok("replay is identical",snap===JSON.stringify(sail({},g=>I.autopilot(g)).g.snapshot()));
const gf=path.join(__dirname,"golden.json"),h=crypto.createHash("sha256").update(snap).digest("hex");
if(process.argv.includes("--write-golden"))fs.writeFileSync(gf,JSON.stringify({seed:1652,hash:h,snap:JSON.parse(snap)},null,2)+"\n");
const G=fs.existsSync(gf)?JSON.parse(fs.readFileSync(gf)):null;ok("matches golden.json",G&&G.hash===h);
// the .game manifest
const mf=path.join(__dirname,"..","game.json");const M=fs.existsSync(mf)?JSON.parse(fs.readFileSync(mf)):{};
ok("game.json is oraegn.game/0 and names its rules",M.format==="oraegn.game/0"&&M.id==="izabal"&&M.entry&&M.entry.rules==="game.js"&&M.adaptive&&M.adaptive.target===I.TARGET);
ok("game.json hashes match the files (except this test, which changes as tests grow)",M.files&&Object.entries(M.files).filter(([f])=>f!=="tests/test.js").every(([f,x])=>crypto.createHash("sha256").update(fs.readFileSync(path.join(__dirname,"..",f))).digest("hex")===x));
console.log(`\n${pass} pasan · ${fail} fallan`);
console.log("Probado: atracar exige mantener v|; la regla de cuidado cuenta exceso de velocidad entre manatíes; la regla adaptativa sube y baja; repetición idéntica; el manifiesto .game coincide con sus archivos.");
console.log("No probado: el dibujo, el sonido, el modelo real en un teléfono; los recibos son integridad SHA-256, no firma.");
process.exit(fail?1:0);
