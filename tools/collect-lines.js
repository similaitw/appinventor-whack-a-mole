// 收集模擬器所有旁白句子（唸法處理後的文字＋檔名雜湊），給 gen_audio.py 產生音檔用。
// 用法：先在 repo 根目錄開 python3 -m http.server 8765，再 node tools/collect-lines.js
const {chromium}=require('playwright');
const fs=require('fs');
const TOPICS=['game/whack-a-mole','life/home-helper'];
(async()=>{
 const b=await chromium.launch();
 for(const t of TOPICS){
  const pg=await b.newPage();
  await pg.goto(`http://localhost:8765/${t}/sim.html?p=B1-1`);
  await pg.waitForFunction(()=>window.SIM&&window.Narrate);
  const lines=await pg.evaluate(()=>{const seen=new Set(),out=[];for(const l of SIM.allLines()){const s=Narrate.toSpeech(l);if(!s)continue;const h=Narrate.hash(s);if(seen.has(h))continue;seen.add(h);out.push({h,t:s})}return out});
  fs.writeFileSync(`${t}/audio/lines.json`,JSON.stringify(lines,null,0));
  console.log(t,lines.length,'句');
  await pg.close();
 }
 await b.close();
})();
