/* 語音旁白引擎（兩個題目的模擬器共用）
 * 用瀏覽器內建語音（Web Speech API）唸台灣國語，不需要音檔、不需要金鑰。
 * Narrate.say(文字或 HTML) 會回傳 Promise，唸完（或被停止、沒有聲音）時結束，
 * 模擬器等「動畫跑完」和「這句唸完」都完成才走下一步。
 */
'use strict';
window.Narrate=(()=>{
 const LS='ai-sim-voice';
 const syn=window.speechSynthesis;
 const OK=!!(syn&&window.SpeechSynthesisUtterance);
 let on=true;try{on=localStorage.getItem(LS)!=='0'}catch(e){}
 let voice=null,rate=1,gen=0,blocked=false,unlocked=false;
 const keep=[];// Chrome 會把沒被參照的 utterance 回收，導致 onend 不觸發
 const subs=[];

 /* 挑聲音：台灣國語男聲優先。
  * 男聲：Edge 的「雲哲 YunJhe」自然語音最好，其次 Windows 內建「志偉 Zhiwei」。
  * Chrome／Chromebook 的 Google 國語只有女聲，找不到男聲時才用女聲。 */
 const MALE=/YunJhe|Yunjhe|Zhiwei|志偉|雲哲|Yunxi|Yunyang|Yunjian|Kangkang|Male|男/i;
 function score(v){
  const l=(v.lang||'').toLowerCase().replace('_','-'),n=v.name||'';
  let s=0;
  if(l==='zh-tw'||l==='cmn-hant-tw'||/台灣|臺灣|Taiwan/.test(n))s=100;
  else if(l.startsWith('zh-hant')||l.startsWith('cmn'))s=70;
  else if(l==='zh-cn'||l.startsWith('zh-hans'))s=40;
  else if(l.startsWith('zh')&&!/hk|yue/.test(l))s=30;
  else return -1;
  if(MALE.test(n))s+=s>=70?120:25;// 台灣男聲最優先；大陸男聲不會勝過台灣女聲
  if(/Natural|Online|Neural/i.test(n))s+=20;
  if(v.localService===false)s+=2;
  return s;
 }
 function pick(){
  if(!OK)return;
  let best=null,bs=-1;
  syn.getVoices().forEach(v=>{const s=score(v);if(s>bs){bs=s;best=v}});
  voice=best;emit();
 }
 if(OK){pick();if(syn.addEventListener)syn.addEventListener('voiceschanged',pick);else syn.onvoiceschanged=pick}

 /* 唸法對照表：電腦語音容易唸錯或唸得怪的字 */
 const DICT=[
  [/→|➜|⇒/g,'，'],[/[‧・]/g,' '],
  [/\bCtrl\b/g,'Control'],[/\bCmd\b/g,'Command'],
  [/TinyDB/g,'Tiny D B '],[/\bListView\b/g,'List View'],
  [/\bV2\b/g,'V 2'],
  [/(\d)\s*×\s*(\d)/g,'$1乘$2'],[/×\s*(\d+)/g,'$1 個'],
  [/=/g,' 等於 '],[/≠/g,'不等於'],[/≥/g,'大於等於'],[/≤/g,'小於等於'],
  [/(\d+(?:\.\d+)?)\s*px\b/g,'$1 像素'],[/(\d+)\s*ms\b/g,'$1 毫秒'],
  [/\.png\b/gi,' 點 P N G'],[/\.mp3\b/gi,' 點 M P 3'],
  [/_/g,' '],
  [/([a-z])([A-Z])/g,'$1 $2'],[/([A-Za-z])(\d)/g,'$1 $2'],
  [/[“”「」『』"]/g,' '],
  [/\p{Extended_Pictographic}|️|‍/gu,'']
 ];
 function addDict(list){list.forEach(x=>DICT.unshift(x))}
 const tmp=document.createElement('div');
 function toSpeech(html){
  tmp.innerHTML=String(html||'');
  let t=tmp.textContent||'';
  DICT.forEach(([re,to])=>{t=t.replace(re,to)});
  return t.replace(/\s+/g,' ').trim();
 }
 /* Chrome 一次唸太長（約 15 秒）會被截斷，所以超過 80 字才在句號處切開；
  * 短句合在一起唸，句子之間才不會頓一下 */
 function split(t){
  const out=[];let cur='';
  t.split(/(?<=[。！？；!?;])/).forEach(s=>{
   s=s.trim();if(!s)return;
   while(s.length>80){let k=s.lastIndexOf('，',80);if(k<20)k=80;if(cur){out.push(cur);cur=''}out.push(s.slice(0,k+1));s=s.slice(k+1)}
   if(cur&&cur.length+s.length>80){out.push(cur);cur=''}
   cur+=s;
  });
  if(cur)out.push(cur);
  return out;
 }
 function one(text,g,st){
  return new Promise(res=>{
   if(g!==gen)return res();
   const u=new SpeechSynthesisUtterance(text);
   u.lang=voice?voice.lang:'zh-TW';if(voice)u.voice=voice;
   u.rate=Math.max(.5,Math.min(2,rate));u.pitch=1;
   let done=false;
   const fin=()=>{if(done)return;done=true;if(st)st();clearTimeout(tm);const i=keep.indexOf(u);if(i>=0)keep.splice(i,1);res()};
   // 保險：onend 沒觸發時依字數估時間
   const tm=setTimeout(fin,(text.length*330/u.rate)+4000);
   u.onend=fin;
   u.onerror=e=>{if(e&&e.error==='not-allowed'){blocked=true;emit()}fin()};
   u.onstart=()=>{if(blocked){blocked=false;emit()}if(st)st()};
   keep.push(u);
   syn.speak(u);
  });
 }
 /* say() 回傳的 Promise 唸完才結束；.started 在聲音真的出來時結束（線上語音會慢半拍），
  * 動畫等 started 再開始，才不會畫面跑在聲音前面 */
 /* 預先產生的音檔（雲哲男聲，tools/gen-audio）：頁面先載入 audio/manifest.js，
  * 有這句的音檔就播音檔，每台電腦聲音都一樣；沒有才用瀏覽器語音 */
 function hash(t){let h=0x811c9dc5;for(let i=0;i<t.length;i++){h^=t.charCodeAt(i);h=Math.imul(h,0x01000193)>>>0}return ('0000000'+h.toString(16)).slice(-8)}
 const A=window.NARR_AUDIO||null;
 const AF=A?new Set(A.files):null;
 const ABASE=A?(A.base||'audio/'):'';
 let aud=null;
 function hasAudio(t){return !!AF&&AF.has(hash(t))}
 function playFile(t,g,st){
  return new Promise(res=>{
   if(g!==gen)return res(false);
   const a=new Audio(ABASE+hash(t)+'.mp3');aud=a;
   a.playbackRate=Math.max(.5,Math.min(2,rate/1.05));
   let done=false;const fin=ok=>{if(done)return;done=true;if(st)st();if(aud===a)aud=null;res(ok)};
   a.onplaying=()=>{if(blocked){blocked=false;emit()}if(st)st()};
   a.onended=()=>fin(true);
   a.onerror=()=>fin(false);
   const pr=a.play();
   if(pr&&pr.catch)pr.catch(e=>{if(e&&e.name==='NotAllowedError'){blocked=true;emit();fin(true)}else fin(false)});
  });
 }
 function say(html){
  let st;const started=new Promise(r=>{st=r});
  const p=(async()=>{
   if(!on)return;
   const t=toSpeech(html);if(!t)return;
   stop();// 新的一句取代還沒唸完的舊句
   const g=gen;
   if(hasAudio(t)){const ok=await playFile(t,g,st);if(ok||g!==gen)return}
   if(!OK||!voice)return;
   let first=true;
   for(const s of split(t)){if(g!==gen)return;await one(s,g,first?st:null);first=false}
  })().finally(()=>st());
  p.started=started;
  return p;
 }
 function stop(){gen++;if(aud){try{aud.pause()}catch(e){}aud=null}if(OK){try{syn.cancel()}catch(e){}}}
 function setOn(v){on=!!v;try{localStorage.setItem(LS,on?'1':'0')}catch(e){}if(!on)stop();emit()}
 /* 模擬器速度 0.6×／1×／2× 對應的語速 */
 function setSpeed(sp){rate=sp>=2?1.5:sp<1?.85:1.05}
 function status(){if(!on)return 'off';if(AF)return blocked?'blocked':'ok';if(!OK)return 'unsupported';if(!voice)return 'novoice';if(blocked)return 'blocked';return 'ok'}
 function onChange(f){subs.push(f)}
 function emit(){subs.forEach(f=>{try{f(status())}catch(e){}})}
 /* iPad／iPhone 和 iframe 裡要先有一次點擊才能出聲：第一次點擊時唸一個空字串解鎖 */
 function unlock(){
  if(unlocked||!OK)return;unlocked=true;
  try{const u=new SpeechSynthesisUtterance(' ');u.volume=0;syn.speak(u)}catch(e){}
  if(blocked){blocked=false;emit()}
 }
 ['pointerdown','keydown'].forEach(ev=>document.addEventListener(ev,unlock,{capture:true}));
 addEventListener('pagehide',stop);
 function isMale(){return !!voice&&MALE.test(voice.name||'')}
 return {say,stop,hash,hasAudio,get audioVoice(){return A?A.voice:''},setOn,setSpeed,status,onChange,addDict,toSpeech,isMale,get on(){return on},get voice(){return voice}};
})();
