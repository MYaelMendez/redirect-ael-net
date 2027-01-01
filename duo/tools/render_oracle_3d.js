// headless render oracle for DÚO: real game.js + the page's own draw code, DOM stubbed, canvas from @napi-rs/canvas
const NImage=require("@napi-rs/canvas").Image;
const fs=require("fs"),vm=require("vm"),{createCanvas,GlobalFonts}=require("@napi-rs/canvas");
const dir="/workspace/work/duo/",html=fs.readFileSync(dir+"index.html","utf8");
const code=html.split("<script>").pop().split("</script>")[0];
const S=720,cv=createCanvas(S*2,S*2),ctx=cv.getContext("2d");{const _ft=ctx.fillText.bind(ctx);ctx.fillText=(t,...a)=>{if(String(t).includes(" m")&&String(t).includes("🛰"))ztexts.add(String(t));return _ft(t,...a)};const _di=ctx.drawImage.bind(ctx);ctx.drawImage=(im,...a)=>_di(im&&im._im?im._im:im,...a);}
const el=()=>({textContent:"",innerHTML:"",hidden:true,href:"",style:{setProperty(){}},classList:{toggle(){}},addEventListener(){},setPointerCapture(){},querySelector:()=>el(),onclick:null,getBoundingClientRect:()=>({left:0})});
const els={};class Img{set src(v){this._s=v;const im=new NImage();im.src=fs.readFileSync(dir+v);this._im=im;this.width=im.width;this.height=im.height;this.naturalWidth=im.width;this.complete=true;setImmediate(()=>this.onload&&this.onload())}get src(){return this._s}}
const document={createElement:(t)=>{if(t!=="canvas")return el();const c2=createCanvas(1,1);const g2=c2.getContext.bind(c2);c2.getContext=(k)=>{const x=g2(k);const d=x.drawImage.bind(x);x.drawImage=(im,...a)=>d(im&&im._im?im._im:im,...a);return x};return c2},documentElement:{lang:"",dataset:{},style:{setProperty(){}}},getElementById:(id)=>id==="c"?Object.assign(cv,{style:{},addEventListener(){}}):(els[id]=els[id]||el()),querySelector:()=>el()};
const receipts=[];const ztexts=new Set();let pages=[];
const PAEGR={create:()=>({receipts,ae:"æ:///duo/head",page:(p)=>{pages.push(p.from+" | "+p.msg)},sign(){},clear(){},link:()=>"#",receipt:async(r)=>{r.uri="æ:///duo/"+receipts.length;r.hash="0".repeat(64);r.tier=r.tier;receipts.push(r);return r}})};
let raf=null;const errors=[];
const win={location:{search:"?auto=1&mute=1&lang=es&sat=1"},localStorage:{getItem:()=>null,setItem(){}},fetch:(u)=>Promise.resolve({json:()=>Promise.resolve(JSON.parse(fs.readFileSync(dir+u,"utf8")))}),Image:Img,navigator:{language:"es"},innerWidth:S,innerHeight:S,devicePixelRatio:2,matchMedia:()=>({matches:false}),
  addEventListener(){},requestAnimationFrame:(f)=>{raf=f},setTimeout:(f)=>{f()},URLSearchParams,Math,JSON,Promise,console,String,Array,Object,Number,Set,
  PAEGR,DUO:require(dir+"game.js"),document,MutationObserver:class{observe(){}},__i:null};
win.window=win;const c=vm.createContext(win);
vm.runInContext(fs.readFileSync("/workspace/work/gaemr/site/juice.js","utf8"),c);vm.runInContext(fs.readFileSync(dir+"terreno3d.js","utf8"),c);vm.runInContext(code.replace(/"use strict";/,"").replace(".catch(() => {});\nconst placeSpan",".catch((e) => console.log(\"SATERR\", String(e)));\nconst placeSpan"),c);
const shots={3:"s1",14:"s2",24:"s3",40:"s4",80:"s5"};let t=0;const ft=[];

setImmediate(()=>setImmediate(()=>{for(let i=0;i<20*240&&raf;i++){const f=raf;raf=null;t+=50;try{const t0=Date.now();f(t);ft.push(Date.now()-t0)}catch(e){errors.push(String(e));break}
  const sec=Math.round(t/1000); if(shots[sec]&&Math.abs(t/1000-sec)<0.026){fs.writeFileSync("/tmp/n3/"+shots[sec]+".png",cv.toBuffer("image/png"));}}
setImmediate(()=>{console.log(JSON.stringify({t:(t/1000).toFixed(1),errors,ms:ft.length&&(ft.reduce((a,b)=>a+b)/ft.length).toFixed(1),result:win.__i&&win.__i.result,pages:pages.filter(p=>p.includes("🛰")).slice(0,1),z:[...ztexts].filter((t,i)=>i%40==0).slice(0,12)},null,1))})}));

setImmediate(()=>{console.log(JSON.stringify({t:(t/1000).toFixed(1),errors,result:win.__i&&win.__i.result,receipts:receipts.length,sample:receipts.slice(0,2).map(r=>[r.word,r.en,r.braille]),pages:pages.slice(0,6)},null,1))});
