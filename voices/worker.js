// Turns text into speech on the reader's own device. Piper voices (public domain recordings), espeak-ng phonemes, ONNX Runtime.
import { phonemize } from "./phonemizer.js";
import * as ort from "./ort.js";
const VERSION = "1";
let map = null, voices = {};
const say = (m, t) => postMessage(m, t || []);

function store(mode, run){
  return new Promise((ok, no)=>{
    const o = indexedDB.open("twistwell-voices", 1);
    o.onupgradeneeded = ()=>o.result.createObjectStore("files");
    o.onerror = ()=>no(o.error);
    o.onsuccess = ()=>{ const t = o.result.transaction("files", mode), r = run(t.objectStore("files")); t.oncomplete = ()=>{ o.result.close(); ok(r.result); }; t.onerror = t.onabort = ()=>{ o.result.close(); no(t.error); }; };
  });
}
async function bytes(path, onPart){
  const r = await fetch(new URL(path, import.meta.url)); if(!r.ok) throw new Error(path+" "+r.status);
  const reader = r.body.getReader(), parts = []; let n = 0;
  for(;;){ const {done, value} = await reader.read(); if(done) break; parts.push(value); n += value.length; onPart?.(value.length); }
  const out = new Uint8Array(n); let at = 0; for(const p of parts){ out.set(p, at); at += p.length; }
  return out;
}
async function load(name){
  if(!map){
    const m = await (await fetch(new URL("./voices.json", import.meta.url))).json();
    ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = await bytes("./ort.wasm"); map = m;
  }
  const v = map.voices[name], key = name+"@"+VERSION; let data = null;
  try{ data = await store("readonly", s=>s.get(key)); }catch{}
  if(!data || data.length !== v.size){
    let got = 0; const tick = n => { got += n; say({type:"progress", name, share:Math.min(1, got/v.size)}); };
    // each file is a JSON list of base64 pieces, because the page's host serves no raw binary files
    const parts = await Promise.all(v.files.map(async f=>JSON.parse(new TextDecoder().decode(await bytes("./"+f, n=>tick(n*.75))))));
    data = new Uint8Array(v.size); let at = 0;
    for(const p of parts) for(const piece of p){ const s = atob(piece); for(let i=0;i<s.length;i++) data[at++] = s.charCodeAt(i); }
    if(at !== v.size) throw new Error(name+" is incomplete");
    try{ await store("readwrite", s=>s.put(data, key)); }catch{}
  }
  return ort.InferenceSession.create(data, {executionProviders:["wasm"]});
}
const SHORT = {Mrs:"Missus", Mr:"Mister", Ms:"Miz", Dr:"Doctor", St:"Saint", Jr:"Junior", Sr:"Senior"};
async function phonemes(text){
  const t = text.replace(/[‘’]/g,"'").replace(/["“”()*]/g,"").replace(/\b(Mrs|Mr|Ms|Dr|St|Jr|Sr)\./g,(m,a)=>SHORT[a]).replace(/\b([A-Z])\.(?=\s[A-Z])/g,"$1").replace(/\$(\d+(?:,\d{3})*(?:\.\d+)?)((?: (?:hundred|thousand|million|billion))?)/g,(m,n,big)=>n==="1"&&!big?"1 dollar":n+big+" dollars").replace(/(\d),(?=\d{3}\b)/g,"$1").replace(/\s*[—–]\s*/g,", ").replace(/…|\.{3}/g,".");
  let out = "";
  for(const x of t.split(/([,;:.!?]+)(?=\s|$)/)){
    if(!x.trim()) continue;
    if(/^[,;:.!?]+$/.test(x)) out += x.includes("?") ? "?" : x[0];
    else out += (out ? " " : "") + (await phonemize(x.trim(), "en")).join(" ");
  }
  return out.normalize("NFD");
}
let line = Promise.resolve();
onmessage = ({data:{id, name, text, slow}}) => { line = line.then(async ()=>{
  try{
    const s = await (voices[name] ||= load(name)), ids = [1,0];
    for(const ch of await phonemes(text)){ const i = map.ids[ch]; if(i) ids.push(...i, 0); }
    ids.push(2);
    if(ids.length < 5) return say({type:"clip", id, pcm:new Float32Array(1), rate:map.rate});
    const big = a => BigInt64Array.from(a, BigInt);
    const r = await s.run({ input:new ort.Tensor("int64", big(ids), [1,ids.length]), input_lengths:new ort.Tensor("int64", big([ids.length]), [1]), scales:new ort.Tensor("float32", Float32Array.from([.6, slow, .7]), [3]) });
    const pcm = Float32Array.from(r.output.data); let top = .05; for(const v of pcm) top = Math.max(top, Math.abs(v)); for(let i=0;i<pcm.length;i++) pcm[i] *= .8/top;
    say({type:"clip", id, pcm, rate:map.rate}, [pcm.buffer]);
  }catch(e){ delete voices[name]; say({type:"error", id, message:String(e?.message||e).slice(0,300)}); }
}); };
