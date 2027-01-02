// MI PUEBLO🧩 · pruebas · node tests/test.js [--tease=nohold|noadapt|nocare] [--write-golden]
// Si cambias las reglas, corre esto. Si cambias las paradas a propósito, vuelve a escribir golden.json con --write-golden.
const fs=require("fs"),path=require("path"),crypto=require("crypto"),K=require("../game.js");
const tz=(process.argv.find(a=>a.startsWith("--tease="))||"").split("=")[1]||null;
let pass=0,fail=0;const ok=(n,c,i="")=>{c?(pass++,console.log("  PASA ",n)):(fail++,console.log("  FALLA",n,i))};
function fly(o,p){const g=K.createGame(Object.assign({seed:2027},o,tz?{tease:tz}:{}));const ev=[];for(let i=0;i<60*600&&!g.state.done;i++)ev.push(...g.step(1/60,p(g)));return {g,ev};}
console.log("MI PUEBLO🧩 · "+K.PUEBLO.nombre+(tz?` · TEASE ${tz} (algunas DEBEN fallar)`:""));
const n=K.PARADAS.length,A=fly({},g=>K.autopilot(g));
ok("llega al final",A.g.state.done);
ok("cada parada tiene nombre, x dentro del vuelo, y entre 0 y 1",K.PARADAS.every(p=>p.nombre&&Math.abs(p.x)<=K.HALF-100&&p.y>0&&p.y<1),JSON.stringify(K.PARADAS.map(p=>[p.id,p.x,p.y])));
ok("lat/lon → x,y: el centro del pueblo cae en x 0, y 0.5",(()=>{const c=K.place({lat:K.PUEBLO.lat,lon:K.PUEBLO.lon});return c.x===0&&c.y===0.5})());
ok("las paradas van en orden (y crece)",K.PARADAS.every((p,i,a)=>!i||p.y>a[i-1].y));
ok(`piloto cuidadoso visita ${n} de ${n}`,A.g.state.visits===n,"visitas="+A.g.state.visits);
ok("cada visita es æ2 y llega después de que la firma llenó 100%",A.ev.filter(e=>e.type==="visita").every(V=>{const i=A.ev.indexOf(V),s=A.ev.slice(0,i).reverse().find(e=>e.type==="sign"&&e.i===V.i);return V.tier==="æ2"&&s&&s.p>=0.999}));
const B=fly({},g=>K.autopilot(g,{holds:false,careful:false}));
ok("sin v| no cuenta ninguna visita",B.g.state.visits===0&&B.g.state.lost===n,"visitas="+B.g.state.visits);
ok("cuidado: el piloto cuidadoso no comete faltas",A.g.state.faults===0,"faltas="+A.g.state.faults);
ok("cuidado: ir rápido cerca de una parada con cuidado es falta",!K.PARADAS.some(p=>p.cuidado)||B.g.state.faults>0,"faltas="+B.g.state.faults);
ok("visitar todo → más difícil (nivel > 1)",A.g.state.level>1,"nivel="+A.g.state.level.toFixed(2));
ok("perder todo → más fácil (nivel < 1)",B.g.state.level<1,"nivel="+B.g.state.level.toFixed(2));
ok("el nivel siempre entre 0.5 y 2.0",[A,B].every(x=>x.ev.filter(e=>e.level!=null).every(e=>e.level>=0.5&&e.level<=2)));
const F=K.FANTASMA;
ok("👻 mejor: más visitas gana; si empatan, menos segundos",F.mejor({visits:4,t:30},{visits:3,t:20})&&F.mejor({visits:4,t:20},{visits:4,t:25})&&!F.mejor({visits:4,t:26},{visits:4,t:25})&&F.mejor({visits:0,t:9},null)&&!F.mejor(null,{visits:1,t:1}));
const hu=[];{const g=K.createGame({seed:2027});let acc=0;hu.push([0,0]);while(!g.state.done){g.step(1/60,K.autopilot(g));acc+=1/60;if(acc>=F.DT-1e-9){acc-=F.DT;hu.push([Math.round(g.state.x),Math.round(g.state.y)]);}}}
ok("👻 la huella del mejor vuelo se puede repetir: en(t) sigue el camino",F.en(hu,0)[1]===0&&F.en(hu,hu.length*F.DT)[1]===hu[hu.length-1][1]&&F.en(hu,1)[1]>=F.en(hu,0.5)[1]);
ok("👻 delta: adelante es negativo, atrás positivo",F.delta(hu,0.5,F.en(hu,1)[1])<0&&F.delta(hu,2,F.en(hu,1)[1])>0);
ok("👻 el fantasma no cambia las reglas: mismo vuelo con o sin huella",JSON.stringify(A.g.snapshot())===JSON.stringify(fly({fantasma:hu},g=>K.autopilot(g)).g.snapshot()));
// 🌎 hornear.js: la parte que no necesita internet
const H=require("../hornear.js");
{const [E,N]=H.utm(0,-93,15),[E2]=H.utm(10,-92,15),[E3]=H.utm(10,-94,15);ok("🌎 utm: meridiano central = 500000 m y simétrico",Math.abs(E-5e5)<1e-6&&Math.abs(N)<1e-6&&Math.abs((E2-5e5)+(E3-5e5))<1e-6);}
{const r=K.createGame({seed:1}),cs=[];let s=7;const rnd=()=>(s=(s*16807)%2147483647)/2147483647;for(let i=0;i<160;i++)cs.push({n:"L"+(i%70),k:"school",x:Math.round((rnd()-0.5)*3000),y:rnd(),w:1+Math.floor(rnd()*5)});
 const ps=H.pickStops(cs);ok("🌎 paradas elegidas: de sur a norte, volables, sin nombres repetidos, máximo 5",ps.length>=3&&ps.length<=5&&ps.every((q,i)=>Math.abs(q.x)<=K.HALF-150&&q.y>=0.14&&q.y<=0.9&&(!i||(q.y-ps[i-1].y>=0.07&&Math.abs(q.x-ps[i-1].x)<=(q.y-ps[i-1].y)*K.L*0.55)))&&new Set(ps.map(q=>q.n)).size===ps.length,JSON.stringify(ps.map(q=>[q.x,q.y])));
 const g2=K.createGame({seed:2027,pueblo:{id:"t",lat:0,lon:0,half:0.02},paradas:ps.map((q,i)=>({id:"p"+i,nombre:q.n,x:q.x,y:q.y}))});while(!g2.state.done)g2.step(1/60,K.autopilot(g2));
 ok("🌎 un pueblo nuevo se vuela con las mismas reglas: el piloto cuidadoso visita todo",g2.state.visits===ps.length,g2.state.visits+"/"+ps.length);}
const snap=JSON.stringify(A.g.snapshot());ok("repetir da lo mismo (mismo seed, mismas entradas)",snap===JSON.stringify(fly({},g=>K.autopilot(g)).g.snapshot()));
const gf=path.join(__dirname,"golden.json"),h=crypto.createHash("sha256").update(snap).digest("hex");
if(process.argv.includes("--write-golden"))fs.writeFileSync(gf,JSON.stringify({seed:2027,hash:h,snap:JSON.parse(snap)},null,2)+"\n");
const G=fs.existsSync(gf)?JSON.parse(fs.readFileSync(gf)):null;ok("coincide con golden.json",G&&G.hash===h);
const mf=path.join(__dirname,"..","game.json");const M=fs.existsSync(mf)?JSON.parse(fs.readFileSync(mf)):null;
if(M){const crypto2=require("crypto");ok("game.json: los sha-256 coinciden con los archivos",Object.entries(M.files||{}).filter(([f])=>f!=="tests/test.js").every(([f,x])=>fs.existsSync(path.join(__dirname,"..",f))&&crypto2.createHash("sha256").update(fs.readFileSync(path.join(__dirname,"..",f))).digest("hex")===x));}
console.log(`\n${pass} pasan · ${fail} fallan`);
console.log("Probado: solo cuenta lo firmado con v|; cuidado; la adaptación sube y baja; repetición idéntica.");
console.log("No probado: el dibujo, el sonido, la sensación en un teléfono real; los recibos son integridad SHA-256, no firma.");
process.exitCode=fail?1:0;
