// DÚO🛸 tests · node tests/test.js [--tease=nohold|noadapt|anyanswer|nolink] [--write-golden]
const fs=require("fs"),path=require("path"),crypto=require("crypto"),D=require("../game.js");
const tz=(process.argv.find(a=>a.startsWith("--tease="))||"").split("=")[1]||null;
let pass=0,fail=0;const ok=(n,c,i="")=>{c?(pass++,console.log("  PASA ",n)):(fail++,console.log("  FALLA",n,i))};
function fly(o,p){const g=D.createGame(Object.assign({seed:2027},o,tz?{tease:tz}:{}));const ev=[];for(let i=0;i<60*600&&!g.state.done;i++)ev.push(...g.step(1/60,p(g)));return {g,ev};}
console.log("DÚO🛸 tests"+(tz?` · TEASE ${tz} (some SHOULD fail)`:""));
const A=fly({},g=>D.autopilot(g));
ok("Antigua → Livingston, and it arrives",D.PLACES[0].id==="antigua"&&D.PLACES.at(-1).id==="livingston"&&A.g.state.done);
ok("places in order",JSON.stringify([...new Set(A.ev.filter(e=>e.type==="place").map(e=>e.id))])===JSON.stringify(D.PLACES.map(p=>p.id)));
ok("knows every word → 10 of 10 right",A.g.state.right===10,"right="+A.g.state.right);
ok("every right answer is æ2 after the sign reaches 100%",A.ev.filter(e=>e.type==="right").every(R=>{const i=A.ev.indexOf(R),s=A.ev.slice(0,i).reverse().find(e=>e.type==="sign"&&e.i===R.i);return R.tier==="æ2"&&s&&s.p>=0.999}));
ok("no hold → no answers count",(()=>{const B=fly({},g=>D.autopilot(g,{holds:false}));return B.g.state.right===0&&B.g.state.missed===10})());
const W=fly({},g=>D.autopilot(g,{know:0}));
ok("signing the wrong gate is a miss (rules decide, not the pilot)",W.g.state.right===0&&W.g.state.wrong===10,"right="+W.g.state.right);
ok("careful pilot keeps the .llm link (0 broken)",A.g.state.broken===0,"broken="+A.g.state.broken);
ok("drifting away breaks the link",fly({},g=>D.autopilot(g,{loose:true,holds:false})).g.state.broken>0);
ok("right answers → harder (level > 1.0)",A.g.state.level>1.0,"level="+A.g.state.level.toFixed(2));
ok("wrong answers → easier (level < 1.0)",W.g.state.level<1.0,"level="+W.g.state.level.toFixed(2));
ok("level always within 0.5–2.0",[A,W].every(x=>x.ev.filter(e=>e.level!=null).every(e=>e.level>=0.5&&e.level<=2)));
// the agent speaks braille: æscii layer 1, byte b = U+2800 + b
ok("agent braille: loop → ⡬⡯⡯⡰",D.agentBraille("loop")==="⡬⡯⡯⡰");
ok("agent braille round-trips UTF-8 (ratón = 6 bytes, ó is two cells)",D.utf8("ratón").length===6&&D.fromAgentBraille(D.agentBraille("ratón"))==="ratón");
ok("each right receipt carries the English word in agent braille",A.ev.filter(e=>e.type==="right").every(e=>D.fromAgentBraille(e.braille)===e.en));
ok("every word has a different wrong look-alike",D.WORDS.every(w=>w.en!==w.no));
const snap=JSON.stringify(A.g.snapshot());ok("replay is identical",snap===JSON.stringify(fly({},g=>D.autopilot(g)).g.snapshot()));
const gf=path.join(__dirname,"golden.json"),h=crypto.createHash("sha256").update(snap).digest("hex");
if(process.argv.includes("--write-golden"))fs.writeFileSync(gf,JSON.stringify({seed:2027,hash:h,snap:JSON.parse(snap)},null,2)+"\n");
const G=fs.existsSync(gf)?JSON.parse(fs.readFileSync(gf)):null;ok("matches golden.json",G&&G.hash===h);
const mf=path.join(__dirname,"..","game.json");const Mf=fs.existsSync(mf)?JSON.parse(fs.readFileSync(mf)):{};
ok("game.json is oraegn.game/0 and names its rules",Mf.format==="oraegn.game/0"&&Mf.id==="duo"&&Mf.entry&&Mf.entry.rules==="game.js");
ok("game.json hashes match the files (except this test)",Mf.files&&Object.entries(Mf.files).filter(([f])=>f!=="tests/test.js").every(([f,x])=>crypto.createHash("sha256").update(fs.readFileSync(path.join(__dirname,"..",f))).digest("hex")===x));
console.log(`\n${pass} pasan · ${fail} fallan`);
console.log("Probado: solo cuenta lo firmado con v|; la puerta equivocada es error; el enlace .llm cuenta si te alejas; la adaptación sube y baja; el braille del agente es UTF-8 visible y vuelve igual; repetición idéntica; el manifiesto coincide.");
console.log("No probado: el dibujo, el sonido, la sensación en un teléfono real; los recibos son integridad SHA-256, no firma.");
process.exit(fail?1:0);
