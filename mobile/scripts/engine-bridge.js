/* ---------- Expo bridge: the native app drives this page, the page reports back ---------- */
const RNW=window.ReactNativeWebView;
const post=(t,d)=>{try{RNW&&RNW.postMessage(JSON.stringify({t,...(d||{})}))}catch(e){}};
const state=()=>({room,sel,cur:curPart,mode,measureOn,anyOpen:OPEN.some(p=>p.userData.open.target),units,hasPhoto:!!PH.tex,live:!!PH.live,before:!!PH.before,night});
const emit=()=>post('state',state());
new MutationObserver(()=>{if(tEl.classList.contains('on'))post('toast',{text:tEl.textContent})}).observe(tEl,{attributes:true,attributeFilter:['class']});
R.domElement.addEventListener('pointerup',()=>setTimeout(emit,0));
/* photos load asynchronously, so report once one is on screen */
const _pSource=pSource;pSource=function(...a){_pSource.apply(this,a);emit()};
const RS={
 room:r=>{switchRoom(r)},
 part:id=>{selectPart(id)},
 choose:id=>{choose(id,false)},
 color:c=>{const p=part();if(!p.ck)return;sel[room][p.ck]=c;save();renderColors();info();applyMats();if(mode==='photo')pDraw()},
 mode:m=>{setMode(m)},
 reset:()=>{resetView()},
 measure:()=>{$('bMeasure').click()},
 openAll:()=>{$('bOpen').click()},
 photo:url=>{if(mode!=='photo')setMode('photo');pLoad(url)},
 sample:()=>{if(mode!=='photo')setMode('photo');sample()},
 live:async()=>{if(mode!=='photo')setMode('photo');await startLive();if(!PH.live)post('liveFail')},
 capture:()=>{capture()},
 before:v=>{PH.before=!!v;pDraw()},
 area:()=>{const k=activeSurf();if(k){PH.quads[k]=PDEF[k].map(p=>p.slice());pDraw()}},
 size:d=>{const k=activeSurf();if(!k)return;PH.size[k]=Math.max(.4,Math.min(2.5,(PH.size[k]||1)*d));schedule()},
 custom:(hex,name)=>{const p=part();if(!p.ck||!/^#[0-9a-f]{6}$/i.test(hex))return;const sr=sel[room];sr.custom={...(sr.custom||{}),[p.ck]:{hex,name:name||'Custom color'}};sr[p.ck]='custom';save();renderColors();info();applyMats();if(mode==='photo')pDraw()},
 picture:()=>{post('picture',{data:snapshot()})},
 night:v=>{night=v===undefined?!night:!!v;applyLight()},
 units:u=>{units=u==='m'?'m':'ft';save();makeDims()},
 quote:()=>{renderQuote();const{r,tot,money}=rows();post('quote',{title:$('qT').textContent,sub:$('qSub').textContent,total:money(tot),rows:r.map(x=>({item:x.item,sub:x.sub,qty:qtyTxt(x),price:priceTxt(x),total:money(x.tot)})),cabinets:cabList()})},
 /* used once at build time to make the app's catalog and swatch images */
 catalog:()=>({part:PART,icons:IC,thumbs:Object.fromEntries(Object.keys(TEX).map(k=>[k,thumb(k)]))})
};
window.RS=RS;
const run=raw=>{let m;try{m=typeof raw==='string'?JSON.parse(raw):raw}catch(e){return}if(!m||!RS[m.fn])return;Promise.resolve(RS[m.fn](...(m.args||[]))).then(()=>{if(m.fn==='quote'||m.fn==='catalog')return;emit()}).catch(e=>post('error',{text:String(e&&e.message||e)}))};
window.addEventListener('message',e=>run(e.data));document.addEventListener('message',e=>run(e.data));
window.addEventListener('error',e=>post('error',{text:String(e.message)}));
post('ready',state());
