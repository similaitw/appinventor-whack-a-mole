/* 打地鼠：App Inventor 模擬器
 * 一條「動作時間軸」從 B1-1 做到 E2-2；每一頁是其中一段。
 * 打開某一頁時，先瞬間重播前面所有動作（得到上一頁做完的樣子），再用游標動畫示範這一頁的動作。
 */
'use strict';
(()=>{
const Q=new URLSearchParams(location.search);
const EMBED=Q.has('embed');
/* 手機（窄螢幕）：程式設計不放左側抽屜、按鈕收成一排、換我做改成點選 */
const MOB=window.matchMedia('(max-width:600px)').matches;
document.documentElement.classList.toggle('mob',MOB);
/* 連播：false＝關、'stn'＝播到這一站結束、'all'＝全自動，一路播到最後一頁 */
let chainOn=Q.get('chain')==='all'?'all':Q.has('chain')?'stn':false;
const STN={B:'B 站，擺，擺出九宮格',C:'C 站，抽，每秒抽一隻地鼠',D:'D 站，打，打中加分',E:'E 站，停，開始與倒數',F:'F 站，升，進階版'};
const $=s=>document.querySelector(s);
const NR=window.Narrate||{say:()=>Object.assign(Promise.resolve(),{started:Promise.resolve()}),stop(){},setOn(){},setSpeed(){},status:()=>'unsupported',onChange(){},on:false};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ============ 教學頁 ============ */
const PAGEINFO={
 'B1-1':['B','新專案與 Screen1'],'B1-2':['B','上方資訊列：時間與分數'],'B2-1':['B','三排水平配置'],'B2-2':['B','放九個按鈕並改名'],
 'B3-1':['B','開始按鈕'],'B3-2':['B','兩個計時器（先不要啟用）'],
 'C1-1':['C','建立六個全域變數'],'C1-2':['C','App 打開時：全部變地洞'],'C2-1':['C','抽地鼠（一）：全部變回地洞'],
 'C2-2':['C','抽地鼠（二）：遊戲中才抽號碼'],'C2-3':['C','抽地鼠（三）：抽到幾號就冒出來'],'C2-4':['C','抽地鼠（四）：九個按鈕全部打開'],
 'D1-1':['D','點擊：兩層「如果」'],'D1-2':['D','點擊：加分並顯示'],'D1-3':['D','點擊：打中就關掉按鈕'],'D1-4':['D','複製成九個按鈕'],
 'E1-1':['E','按下開始：開狀態、開計時、關按鈕'],'E1-2':['E','重玩要歸零'],'E2-1':['E','每秒倒數一次'],'E2-2':['E','時間到：關計時、關狀態、開按鈕'],
 'F1-1':['F','V2 用圖片：hole.png 和 mole.png'],'F2-1':['F','加九個計時器與九個時間變數'],'F2-2':['F','計時器1（一）：抽秒數或減一'],'F2-3':['F','計時器1（二）：減到零就翻面'],
 'F2-4':['F','複製成九個計時器'],'F3-1':['F','V2 開始按鈕：打開十個計時器'],'F3-2':['F','V2 點擊：看圖像判斷'],'F3-3':['F','V2 時間到：關掉十個計時器']
};
const V2START='F2-1';
/* 地洞、地鼠圖片（跟助手頁同一套畫法） */
function drawPNG(mole){
 const c=document.createElement('canvas');c.width=c.height=200;const x=c.getContext('2d');
 x.fillStyle='#7cab2e';x.fillRect(0,0,200,200);
 x.fillStyle='#5b3a1e';x.beginPath();x.ellipse(100,150,80,26,0,0,7);x.fill();
 x.fillStyle='#2a1a0c';x.beginPath();x.ellipse(100,152,64,18,0,0,7);x.fill();
 if(mole){
  x.save();x.beginPath();x.rect(0,0,200,152);x.clip();
  x.fillStyle='#8a5a32';x.beginPath();x.moveTo(48,160);x.bezierCurveTo(40,40,160,40,152,160);x.closePath();x.fill();
  x.fillStyle='#c79466';x.beginPath();x.ellipse(100,118,36,28,0,0,7);x.fill();
  x.fillStyle='#fff';[[80,88],[120,88]].forEach(([a,b])=>{x.beginPath();x.arc(a,b,11,0,7);x.fill()});
  x.fillStyle='#1d1d1d';[[82,90],[118,90]].forEach(([a,b])=>{x.beginPath();x.arc(a,b,6,0,7);x.fill()});
  x.fillStyle='#e8758a';x.beginPath();x.ellipse(100,108,10,7,0,0,7);x.fill();
  x.fillStyle='#fff';x.fillRect(93,124,6,11);x.fillRect(101,124,6,11);x.restore();
  x.fillStyle='#5b3a1e';x.beginPath();x.ellipse(100,156,82,14,0,0,Math.PI);x.fill();
 }
 return c.toDataURL('image/png');
}
const IMG={'hole.png':drawPNG(false),'mole.png':drawPNG(true)};
const ORDER=Object.keys(PAGEINFO);

/* ============ 設計師：元件與屬性 ============ */
const CT={
 Screen:{zh:'Screen',ic:'▣'},
 HorizontalArrangement:{zh:'水平配置',en:'HorizontalArrangement',ic:'▤',box:1,cat:'介面配置'},
 Label:{zh:'標籤',en:'Label',ic:'A',cat:'使用者介面'},
 Button:{zh:'按鈕',en:'Button',ic:'▭',cat:'使用者介面'},
 Clock:{zh:'計時器',en:'Clock',ic:'⏱',nv:1,cat:'感測器'}
};
const COLORS=['預設 Default','無 None','黃色 Yellow','橙色 Orange','紅色 Red','白色 White','綠色 Green'];
const CSSC={'黃色 Yellow':'#ffeb3b','橙色 Orange':'#ff9800','紅色 Red':'#f44336','白色 White':'#fff','綠色 Green':'#4caf50'};
const SIZES=['自動 Automatic','填滿 Fill parent','100 像素'];
const ALIGN=['左 Left : 1','居中 Center : 3','右 Right : 2'];
/* [屬性代號, 中文, 種類, 選項] */
const PROPS={
 Screen:[['AlignHorizontal','水平對齊','sel',ALIGN],['BackgroundColor','背景顏色','sel',COLORS],['Title','標題','text']],
 HorizontalArrangement:[['AlignHorizontal','水平對齊','sel',ALIGN],['BackgroundColor','背景顏色','sel',COLORS],['Height','高度','sel',SIZES],['Width','寬度','sel',SIZES]],
 Label:[['BackgroundColor','背景顏色','sel',COLORS],['FontSize','字體大小','text'],['Text','文字','text'],['TextColor','文字顏色','sel',COLORS],['Width','寬度','sel',SIZES]],
 Button:[['BackgroundColor','背景顏色','sel',COLORS],['Enabled','啟用','chk'],['FontSize','字體大小','text'],['Height','高度','sel',SIZES],['Width','寬度','sel',SIZES],['Image','圖像','sel',['無 None']],['Text','文字','text']],
 Clock:[['TimerAlwaysFires','持續計時','chk'],['TimerEnabled','啟用計時','chk'],['TimerInterval','計時間隔','text']]
};
const PEN={AlignHorizontal:'AlignHorizontal',BackgroundColor:'BackgroundColor',Title:'Title',Height:'Height',Width:'Width',FontSize:'FontSize',Text:'Text',TextColor:'TextColor',Enabled:'Enabled',Image:'Image',TimerAlwaysFires:'TimerAlwaysFires',TimerEnabled:'TimerEnabled',TimerInterval:'TimerInterval'};
function defaults(type,name){
 const d={AlignHorizontal:ALIGN[0],BackgroundColor:'預設 Default',Height:SIZES[0],Width:SIZES[0],FontSize:'14.0',TextColor:'預設 Default',Enabled:true,Image:'無 None',TimerAlwaysFires:true,TimerEnabled:true,TimerInterval:'1000'};
 if(type==='Screen')d.Title=name;
 if(type==='Label')d.Text=name+' 的文字';
 if(type==='Button'){d.Text=name+' 的文字';d.BackgroundColor='預設 Default'}
 if(type==='HorizontalArrangement')d.BackgroundColor='無 None';
 return d;
}
const PALETTE=[
 ['使用者介面',[['Button','按鈕','Button'],['','複選盒','CheckBox'],['','圖像','Image'],['Label','標籤','Label'],['','文字輸入盒','TextBox']]],
 ['介面配置',[['HorizontalArrangement','水平配置','HorizontalArrangement'],['','表格配置','TableArrangement'],['','垂直配置','VerticalArrangement']]],
 ['感測器',[['','加速度感測器','AccelerometerSensor'],['Clock','計時器','Clock'],['','位置感測器','LocationSensor']]]
];

let D;
function dReset(){D={c:{Screen1:{name:'Screen1',type:'Screen',parent:null,kids:[],p:defaults('Screen','Screen1')}},root:'Screen1',sel:['Screen1'],media:[]}}
function dAdd(type,parent,name){D.c[name]={name,type,parent,kids:[],p:defaults(type,name)};D.c[parent].kids.push(name);D.sel=[name]}
function dRename(o,n){const c=D.c[o];delete D.c[o];c.name=n;D.c[n]=c;c.kids.forEach(k=>D.c[k].parent=n);if(c.parent){const k=D.c[c.parent].kids;k[k.indexOf(o)]=n}D.sel=D.sel.map(x=>x===o?n:x)}

function renderPal(){
 $('#pal').innerHTML='<div class="ph">元件面板</div>'+PALETTE.map(([cat,items])=>`<div class="pcat"><b>${cat}</b>${items.map(([t,zh,en])=>`<div class="pit${t?'':' dim'}" ${t?`data-pal="${t}"`:''}><i>${t?CT[t].ic:'·'}</i>${zh} <small>${en}</small></div>`).join('')}</div>`).join('');
}
function vComp(n){
 const c=D.c[n],p=c.p,sel=D.sel.includes(n)?' sel':'';
 if(c.type==='HorizontalArrangement'){
  const bg=CSSC[p.BackgroundColor]||'transparent';
  return `<div class="vc v-ha${c.kids.length?'':' empty'}${p.Width===SIZES[1]?' fill':''}${p.AlignHorizontal===ALIGN[1]?' center':''}${sel}" data-v="${esc(n)}" style="background:${bg}">${c.kids.filter(k=>!CT[D.c[k].type].nv).map(vComp).join('')}</div>`;
 }
 if(c.type==='Label'){
  const fs=Math.max(10,Math.min(26,parseFloat(p.FontSize)||14));
  return `<span class="vc v-lb${sel}" data-v="${esc(n)}" style="color:${CSSC[p.TextColor]||'inherit'};font-size:${fs}px">${esc(p.Text)}</span>`;
 }
 if(c.type==='Button'){
  const fs=Math.max(10,Math.min(30,(parseFloat(p.FontSize)||14)*.62));
  const h=p.Height===SIZES[2]?'height:58px;':'';
  const im=IMG[p.Image];
  const bg=im?`background-image:url(${im});`:CSSC[p.BackgroundColor]?`background:${CSSC[p.BackgroundColor]};`:'';
  return `<div class="vc v-bt${im?' img':''}${p.Width===SIZES[1]?' fill':''}${sel}" data-v="${esc(n)}" style="${h}${bg}font-size:${fs}px;${p.Enabled?'':'opacity:.5;'}">${esc(p.Text)}</div>`;
 }
 return '';
}
function renderD(){
 const s=D.c.Screen1;
 $('#phone').innerHTML=`<div class="sb"></div><div class="tt vc${D.sel.includes('Screen1')?' sel':''}" data-v="Screen1">${esc(s.p.Title)}</div><div class="body${s.p.AlignHorizontal===ALIGN[1]?' center':''}" data-drop="Screen1">${s.kids.filter(k=>!CT[D.c[k].type].nv).map(vComp).join('')}</div>`;
 const nv=Object.values(D.c).filter(c=>CT[c.type].nv);
 $('#nonvis').innerHTML=nv.length?'非可視元件：'+nv.map(c=>`<span data-v="${esc(c.name)}">⏱ ${esc(c.name)}</span>`).join(''):'';
 const tn=(n,dep)=>{const c=D.c[n];return `<div class="tn${D.sel.includes(n)?' sel':''}" data-t="${esc(n)}" style="padding-left:${6+dep*16}px"><i>${CT[c.type].ic}</i>${esc(n)}</div>`+c.kids.map(k=>tn(k,dep+1)).join('')};
 $('#tree').innerHTML=tn('Screen1',0);
 $('#media').innerHTML=D.media.length?D.media.map(m=>`<span data-m="${m}"><img alt="" src="${IMG[m]}">${m}</span>`).join(''):'（還沒有素材）';
 renderProps();
}
function renderProps(){
 const sel=D.sel.filter(n=>D.c[n]);if(!sel.length){$('#props').innerHTML='';return}
 const c=D.c[sel[0]];
 $('#propHead').textContent=sel.length>1?`屬性（已選 ${sel.length} 個元件）`:`屬性：${c.name}（${CT[c.type].zh}）`;
 $('#props').innerHTML=PROPS[c.type].map(([k,zh,kind])=>{
  const v=c.p[k];let val;
  if(kind==='chk')val=`<span class="box">${v?'✓':''}</span>`;
  else if(k.includes('Color'))val=`${CSSC[v]?`<span class="sw" style="background:${CSSC[v]}"></span>`:''}${esc(v)} ▾`;
  else if(kind==='sel')val=esc(v)+' ▾';
  else val=esc(v);
  return `<div class="prow" data-p="${k}"><div class="pn">${zh} <small>${PEN[k]}</small></div><div class="pv${kind==='chk'?' chk':''}">${val}</div></div>`;
 }).join('');
}

/* ============ 程式設計：積木定義（照 App Inventor 的顏色） ============ */
const COL={ctl:'#B18E35',logic:'#77AB41',math:'#3F71B5',text:'#B32D5E',vari:'#D05F2D',ev:'#B18E35',set:'#266643',get:'#439970'};
const VARS=['遊戲狀態','地鼠','地洞','遊戲時間','顯示地鼠號碼','分數',...[1,2,3,4,5,6,7,8,9].map(n=>'地鼠時間'+n)];
const COMPS={
 Screen:['Screen1'],
 Button:['按鈕_地鼠1','按鈕_地鼠2','按鈕_地鼠3','按鈕_地鼠4','按鈕_地鼠5','按鈕_地鼠6','按鈕_地鼠7','按鈕_地鼠8','按鈕_地鼠9','按鈕_START',...[1,2,3,4,5,6,7,8,9].map(n=>'按鈕'+n)],
 Label:['標籤1','標籤_時間','標籤3','標籤_分數'],
 Clock:['計時器_遊戲時間','計時器_抽地鼠',...[1,2,3,4,5,6,7,8,9].map(n=>'計時器'+n)]
};
const BPROPS={Button:['文字','啟用','背景顏色','圖像'],Label:['文字','文字顏色'],Clock:['啟用計時','計時間隔']};
const EVN={Screen:'初始化',Button:'被點選',Clock:'計時'};
const ctypeOf=comp=>Object.keys(COMPS).find(t=>COMPS[t].includes(comp));
const opts=a=>()=>a.map(x=>[x,x]);
const varOpts=()=>[['　','_'],...VARS.map(v=>['全域 '+v,v])];
function defBlocks(){
 const B=Blockly.Blocks;
 B.ai_decl={init(){this.appendValueInput('VALUE').appendField('初始化全域變數').appendField(new Blockly.FieldTextInput('變數名'),'NAME').appendField('為');this.setColour(COL.vari)}};
 B.ai_get={init(){this.appendDummyInput().appendField('取得').appendField(new Blockly.FieldDropdown(varOpts),'VAR');this.setOutput(true);this.setColour(COL.vari)}};
 B.ai_set={init(){this.appendValueInput('VALUE').appendField('設置').appendField(new Blockly.FieldDropdown(varOpts),'VAR').appendField('為');this.setPreviousStatement(true);this.setNextStatement(true);this.setColour(COL.vari)}};
 B.ai_num={init(){this.appendDummyInput().appendField(new Blockly.FieldTextInput('0'),'NUM');this.setOutput(true);this.setColour(COL.math)}};
 B.ai_text={init(){this.appendDummyInput().appendField('“').appendField(new Blockly.FieldTextInput(''),'TEXT').appendField('”');this.setOutput(true);this.setColour(COL.text)}};
 B.ai_bool={init(){this.appendDummyInput().appendField(new Blockly.FieldDropdown([['真','真'],['假','假']]),'BOOL');this.setOutput(true);this.setColour(COL.logic)}};
 B.ai_compare={init(){this.appendValueInput('A');this.appendValueInput('B').appendField(new Blockly.FieldDropdown([['=','='],['≠','≠'],['<','<'],['≤','≤'],['>','>'],['≥','≥']]),'OP');this.setInputsInline(true);this.setOutput(true);this.setColour(COL.math)}};
 B.ai_arith={init(){this.appendValueInput('A');this.appendValueInput('B').appendField(new Blockly.FieldDropdown([['+','+'],['−','−']]),'OP');this.setInputsInline(true);this.setOutput(true);this.setColour(COL.math)}};
 B.ai_random={init(){this.appendValueInput('FROM').appendField('從');this.appendValueInput('TO').appendField('到');this.appendDummyInput().appendField('之間的隨機整數');this.setInputsInline(true);this.setOutput(true);this.setColour(COL.math)}};
 B.ai_if={init(){this.appendValueInput('COND').appendField('如果');this.appendStatementInput('DO').appendField('則');this.setPreviousStatement(true);this.setNextStatement(true);this.setColour(COL.ctl)}};
 B.ai_ifelse={init(){this.appendValueInput('COND').appendField('如果');this.appendStatementInput('DO').appendField('則');this.appendStatementInput('ELSE').appendField('否則');this.setPreviousStatement(true);this.setNextStatement(true);this.setColour(COL.ctl)}};
 for(const t of Object.keys(COMPS)){
  B['ai_ev_'+t]={init(){this.appendDummyInput().appendField('當').appendField(new Blockly.FieldDropdown(opts(COMPS[t])),'COMP').appendField('.'+EVN[t]);this.appendStatementInput('DO').appendField('執行');this.setColour(COL.ev)}};
  if(BPROPS[t]){
   B['ai_set_'+t]={init(){this.appendValueInput('VALUE').appendField('設').appendField(new Blockly.FieldDropdown(opts(COMPS[t])),'COMP').appendField('.').appendField(new Blockly.FieldDropdown(opts(BPROPS[t])),'PROP').appendField('為');this.setPreviousStatement(true);this.setNextStatement(true);this.setColour(COL.set)}};
   B['ai_get_'+t]={init(){this.appendDummyInput().appendField(new Blockly.FieldDropdown(opts(COMPS[t])),'COMP').appendField('.').appendField(new Blockly.FieldDropdown(opts(BPROPS[t])),'PROP');this.setOutput(true);this.setColour(COL.get)}};
  }
 }
}
const GETS={Button:['文字','圖像'],Label:['文字'],Clock:['啟用計時']};
function toolboxDef(v2){
 const b=(type,fields)=>({kind:'block',type,...(fields?{fields}:{})});
 const cats=[
  {kind:'category',name:'控制',colour:COL.ctl,contents:[b('ai_if'),b('ai_ifelse')]},
  {kind:'category',name:'邏輯',colour:COL.logic,contents:[b('ai_bool',{BOOL:'真'}),b('ai_bool',{BOOL:'假'})]},
  {kind:'category',name:'數學',colour:COL.math,contents:[b('ai_num'),b('ai_compare'),b('ai_arith',{OP:'+'}),b('ai_arith',{OP:'−'}),b('ai_random')]},
  {kind:'category',name:'文本',colour:COL.text,contents:[b('ai_text')]},
  {kind:'category',name:'變數',colour:COL.vari,contents:[b('ai_decl'),b('ai_get'),b('ai_set')]},
  {kind:'sep'}
 ];
 const N9=[1,2,3,4,5,6,7,8,9];
 const order=v2?['Screen1','標籤_時間','標籤_分數',...N9.map(n=>'按鈕'+n),'按鈕_START','計時器_遊戲時間',...N9.map(n=>'計時器'+n)]:['Screen1','標籤_時間','標籤_分數',...COMPS.Button.slice(0,9),'按鈕_START','計時器_遊戲時間','計時器_抽地鼠'];
 for(const n of order){
  const t=ctypeOf(n),cs=[b('ai_ev_'+t,{COMP:n})].filter(()=>EVN[t]);
  if(t==='Label')cs.length=0;
  (BPROPS[t]||[]).forEach(pr=>cs.push(b('ai_set_'+t,{COMP:n,PROP:pr})));
  (GETS[t]||[]).forEach(pr=>cs.push(b('ai_get_'+t,{COMP:n,PROP:pr})));
  cats.push({kind:'category',name:n,colour:t==='Screen'?COL.ev:COL.get,contents:cs});
 }
 return{kind:'categoryToolbox',contents:cats};
}
let ws;
function initBlockly(){
 defBlocks();
 const theme=Blockly.Theme.defineTheme('ai',{base:Blockly.Themes.Classic,fontStyle:{family:'"Noto Sans TC",system-ui,sans-serif',size:11,weight:'500'},componentStyles:{workspaceBackgroundColour:'#ffffff',toolboxBackgroundColour:'#f6f6f6',flyoutBackgroundColour:'#e9eef2',flyoutOpacity:.95}});
 ws=Blockly.inject('bw',{toolbox:MOB?undefined:toolboxDef(false),theme,renderer:'geras',media:'../../vendor/blockly/media/',sounds:false,trashcan:!MOB,
  zoom:{controls:true,wheel:false,pinch:true,startScale:MOB?.66:.8,maxScale:1.6,minScale:.25},
  move:{scrollbars:true,drag:true,wheel:true},grid:{spacing:24,length:2,colour:'#e6e6e6',snap:false}});
}

/* 積木說明文字（字幕用） */
function descOf(type,f){
 f=f||{};
 if(type.startsWith('ai_ev_'))return `當 ${f.COMP}.${EVN[type.slice(6)]}`;
 if(type.startsWith('ai_set_'))return `設 ${f.COMP}.${f.PROP} 為`;
 if(type.startsWith('ai_get_'))return `${f.COMP}.${f.PROP}`;
 return ({ai_decl:`初始化全域變數 ${f.NAME||''}`,ai_get:`取得 全域 ${f.VAR||''}`,ai_set:`設置 全域 ${f.VAR||''} 為`,ai_num:`數字 ${f.NUM}`,ai_text:`文字 “${f.TEXT||''}”`,ai_bool:f.BOOL||'真',
  ai_compare:`比較 ${f.OP||'='}`,ai_arith:`${f.OP||'+'}`,ai_random:'隨機整數',ai_if:'如果 則',ai_ifelse:'如果 則 否則'})[type]||type;
}
const blockFields=b=>{const o={};b.inputList.forEach(i=>i.fieldRow.forEach(fl=>{if(fl.name)o[fl.name]=fl.getValue()}));return o};
const descB=b=>descOf(b.type,blockFields(b));
const catOf=s=>s.type.match(/^ai_(ev|set|get)_/)?s.fields.COMP:({ai_decl:'變數',ai_get:'變數',ai_set:'變數',ai_num:'數學',ai_compare:'數學',ai_arith:'數學',ai_random:'數學',ai_text:'文本',ai_bool:'邏輯',ai_if:'控制',ai_ifelse:'控制'})[s.type];
const INL={DO:'則／執行',ELSE:'否則',VALUE:'為',COND:'如果',A:'左邊',B:'右邊',FROM:'從',TO:'到'};

/* ============ 動作時間軸 ============ */
const ALL=[];let CURP=null;
const page=(id,tab)=>{CURP=id;ALL.push({k:'page',p:id,tab})};
const A=o=>{o.p=CURP;ALL.push(o);return o};
/* 設計師動作 */
const sel=(c,say)=>A({k:'sel',c,say});
const prop=(c,pr,v,o={})=>A({k:'prop',c,pr,v,...o});
const add=(t,into,name,o={})=>A({k:'add',t,into,name,...o});
const ren=(c,to,o={})=>A({k:'ren',c,to,...o});
const multi=(cs,say)=>A({k:'multi',cs,say});
const look=(c,pr,say)=>A({k:'look',c,pr,say});
const tab=(v,say)=>A({k:'tab',v,say});
const media=(f,say)=>A({k:'media',f,say});
const clear=(keep,say)=>A({k:'clear',keep,say});
/* 積木動作 */
const S=(type,id,fields)=>({type,id,...(fields?{fields}:{})});
const blk=(s,to,o={})=>A({k:'blk',s,to,...o});
const dup=(src,from,toPre,to,set,o={})=>A({k:'dup',src,ren:[from,toPre],to,set,...o});
const IN=(id,inp)=>({in:[id,inp]}),NX=id=>({next:id}),XY=(x,y)=>({xy:[x,y]});
const M='按鈕_地鼠';

/* --- B 擺 --- */
page('B1-1','designer');
sel('Screen1','先點右邊「元件」清單裡的 <b>Screen1</b>，下面就會出現它的屬性');
prop('Screen1','Title','打地鼠',{say:'找到屬性 <b>標題 Title</b>，改成「打地鼠」'});
prop('Screen1','AlignHorizontal',ALIGN[1],{say:'<b>水平對齊 AlignHorizontal</b> 選「居中」，九宮格才會排在中間'});

page('B1-2','designer');
add('HorizontalArrangement','Screen1','水平配置1',{say:'打開「介面配置」，把 <b>水平配置</b> 拖到手機畫面上'});
prop('水平配置1','Width',SIZES[1],{say:'<b>寬度</b> 選「填滿」'});
prop('水平配置1','AlignHorizontal',ALIGN[1],{say:'<b>水平對齊</b> 選「居中」'});
prop('水平配置1','BackgroundColor','黃色 Yellow',{say:'<b>背景顏色</b> 選黃色'});
add('Label','水平配置1','標籤1',{say:'從「使用者介面」拖一個 <b>標籤</b> 放進黃色的水平配置裡'});
add('Label','水平配置1','標籤2',{fast:1,say:'再拖 3 個標籤進去（共 4 個）'});
add('Label','水平配置1','標籤3',{fast:1});add('Label','水平配置1','標籤4',{fast:1});
prop('標籤1','Text','時間：',{say:'第 1 個標籤的 <b>文字</b> 改成「時間：」'});
prop('標籤2','Text','30',{say:'第 2 個改成「30」'});
prop('標籤3','Text','　分數：',{say:'第 3 個改成「　分數：」（前面空一格全形空白）'});
prop('標籤4','Text','0',{say:'第 4 個改成「0」'});
ren('標籤2','標籤_時間',{say:'會被程式改的才要改名：選 標籤2 → 按 <b>重新命名</b> → 改成 <b>標籤_時間</b>'});
ren('標籤4','標籤_分數',{say:'標籤4 改名成 <b>標籤_分數</b>'});
prop('標籤_時間','TextColor','紅色 Red',{fast:1,say:'數字設成紅色比較醒目（可做可不做）'});
prop('標籤_分數','TextColor','紅色 Red',{fast:1});

page('B2-1','designer');
add('HorizontalArrangement','Screen1','水平配置2',{say:'拖第 1 排的 <b>水平配置</b>，放在資訊列下面'});
add('HorizontalArrangement','Screen1','水平配置3',{fast:1,say:'再拖第 2 排、第 3 排'});
add('HorizontalArrangement','Screen1','水平配置4',{fast:1});
multi(['水平配置2','水平配置3','水平配置4'],'按住 <b>Ctrl</b>（Mac 用 Cmd）一次選三個水平配置');
prop(['水平配置2','水平配置3','水平配置4'],'Width',SIZES[1],{say:'三個一起把 <b>寬度</b> 設成「填滿」'});

page('B2-2','designer');
for(let r=0;r<3;r++)for(let k=1;k<=3;k++){const n=r*3+k;add('Button','水平配置'+(r+2),'按鈕'+n,{fast:n>1,say:n===1?'從「使用者介面」拖 <b>按鈕</b> 放進第 1 排':n===2?'每排 3 個，一共 9 個按鈕':undefined})}
for(let n=1;n<=9;n++)ren('按鈕'+n,M+n,{fast:n>2,say:n===1?'照九宮格順序改名：按鈕1 → <b>按鈕_地鼠1</b>':n===2?'按鈕2 → <b>按鈕_地鼠2</b>，後面照順序改到 9':undefined});
const ALLB=[1,2,3,4,5,6,7,8,9].map(n=>M+n);
multi(ALLB,'按住 Ctrl 把 <b>9 個按鈕</b> 全部選起來，一次改屬性');
prop(ALLB,'Width',SIZES[1],{say:'<b>寬度</b>：填滿'});
prop(ALLB,'Height',SIZES[2],{say:'<b>高度</b>：100 像素'});
prop(ALLB,'FontSize','40',{say:'<b>字體大小</b>：40'});
prop(ALLB,'Text','🕳️',{say:'<b>文字</b>：貼上地洞 🕳️'});

page('B3-1','designer');
add('Button','Screen1','按鈕10',{say:'再拖一個 <b>按鈕</b>，放在九宮格下面'});
ren('按鈕10','按鈕_START',{say:'改名成 <b>按鈕_START</b>'});
prop('按鈕_START','Text','開始',{say:'<b>文字</b> 改成「開始」'});
prop('按鈕_START','Width',SIZES[1],{say:'<b>寬度</b>：填滿'});
prop('按鈕_START','BackgroundColor','橙色 Orange',{say:'<b>背景顏色</b>：橙色'});

page('B3-2','designer');
add('Clock','Screen1','計時器1',{say:'打開「感測器」，拖一個 <b>計時器</b> 到手機上；它會跑到下方「非可視元件」'});
add('Clock','Screen1','計時器2',{fast:1,say:'再拖第 2 個計時器'});
ren('計時器1','計時器_遊戲時間',{say:'第 1 個改名 <b>計時器_遊戲時間</b>'});
ren('計時器2','計時器_抽地鼠',{say:'第 2 個改名 <b>計時器_抽地鼠</b>'});
look('計時器_遊戲時間','TimerInterval','<b>計時間隔</b> 是 1000（毫秒 = 1 秒），不用改');
prop('計時器_遊戲時間','TimerEnabled',false,{say:'<b>啟用計時</b> 取消勾選：要等按開始才計時'});
prop('計時器_抽地鼠','TimerEnabled',false,{say:'計時器_抽地鼠 的 <b>啟用計時</b> 也取消勾選'});

/* --- C 抽 --- */
page('C1-1','blocks');
tab('blocks','右上角切到 <b>程式設計</b>');
const DECL=[['遊戲狀態','num','0'],['地鼠','text','🐭'],['地洞','text','🕳️'],['遊戲時間','num','30'],['顯示地鼠號碼','num','0'],['分數','num','0']];
DECL.forEach(([n,k,v],i)=>{
 const f=i>0;
 blk(S('ai_decl','v'+i,{NAME:n}),XY(20,20+i*46),{fast:f&&i>1,say:i===0?'「變數」抽屜拖出 <b>初始化全域變數</b>，名稱打「遊戲狀態」':`再拖一個，名稱打「${n}」`});
 if(k==='num')blk(S('ai_num','v'+i+'v',{NUM:v}),IN('v'+i,'VALUE'),{fast:f&&i>1,say:i===0?'「數學」拖出數字 0，接在「為」後面':`接上數字 ${v}`});
 else blk(S('ai_text','v'+i+'v',{TEXT:v}),IN('v'+i,'VALUE'),{fast:i>2,say:`「文本」拖出空白字串 “ ”，貼上 ${v}`});
});

const holeSet=(pre,n,to,o={})=>{blk(S('ai_set_Button',pre+n+':s',{COMP:M+n,PROP:'文字'}),to,o)};
page('C1-2','blocks');
blk(S('ai_ev_Screen','init',{COMP:'Screen1'}),XY(20,320),{say:'點左邊的 <b>Screen1</b>，拖出 <b>當 Screen1.初始化</b>'});
holeSet('i',1,IN('init','DO'),{say:'點 <b>按鈕_地鼠1</b>，拖出 <b>設 按鈕_地鼠1.文字 為</b>，放進「執行」'});
blk(S('ai_get','i1:g',{VAR:'地洞'}),IN('i1:s','VALUE'),{say:'「變數」拖出 <b>取得</b>，接上後下拉選「全域 地洞」'});
for(let n=2;n<=9;n++)dup('i1:s','i1:','i'+n+':',NX('i'+(n-1)+':s'),{['i'+n+':s']:{COMP:M+n}},{fast:n>3,say:n===2?'對那塊按右鍵 → <b>複製程式方塊</b>，接到下面，下拉改成 <b>按鈕_地鼠2</b>':n===3?'再複製，改成 3 號……一直做到 9 號':undefined});
blk(S('ai_set','i:t',{VAR:'遊戲時間'}),NX('i9:s'),{say:'接 <b>設置 全域 遊戲時間 為</b>'});
blk(S('ai_num','i:tv',{NUM:'30'}),IN('i:t','VALUE'),{say:'接上數字 30'});
blk(S('ai_set_Label','i:l',{COMP:'標籤_時間',PROP:'文字'}),NX('i:t'),{say:'點 標籤_時間，拖出 <b>設 標籤_時間.文字 為</b>'});
blk(S('ai_get','i:lv',{VAR:'遊戲時間'}),IN('i:l','VALUE'),{say:'接上 <b>取得 全域 遊戲時間</b>'});

const PX=560;
page('C2-1','blocks');
blk(S('ai_ev_Clock','pick',{COMP:'計時器_抽地鼠'}),XY(PX,20),{say:'點 <b>計時器_抽地鼠</b>，拖出 <b>當 計時器_抽地鼠.計時</b>'});
for(let n=1;n<=9;n++)dup('i'+n+':s','i'+n+':','p'+n+':',n===1?IN('pick','DO'):NX('p'+(n-1)+':s'),null,{fast:n>2,say:n===1?'把 Screen1.初始化 裡「設 按鈕_地鼠1.文字 為 地洞」<b>複製</b>一份放進來':n===2?'2～9 號也各複製一份（共 9 塊）':undefined});

page('C2-2','blocks');
blk(S('ai_if','pk:if'),NX('p9:s'),{say:'「控制」拖出 <b>如果 則</b>，接在 9 塊下面'});
blk(S('ai_compare','pk:c',{OP:'='}),IN('pk:if','COND'),{say:'「數學」拖出 <b>=</b>，接在「如果」後面'});
blk(S('ai_get','pk:cg',{VAR:'遊戲狀態'}),IN('pk:c','A'),{say:'左邊放 <b>取得 全域 遊戲狀態</b>'});
blk(S('ai_num','pk:cn',{NUM:'1'}),IN('pk:c','B'),{say:'右邊放數字 <b>1</b>'});
blk(S('ai_set','pk:r',{VAR:'顯示地鼠號碼'}),IN('pk:if','DO'),{say:'「則」裡面放 <b>設置 全域 顯示地鼠號碼 為</b>'});
blk(S('ai_random','pk:rr'),IN('pk:r','VALUE'),{say:'「數學」拖出 <b>隨機整數</b> 接上'});
blk(S('ai_num','pk:r1',{NUM:'1'}),IN('pk:rr','FROM'),{say:'「從」放 1'});
blk(S('ai_num','pk:r9',{NUM:'9'}),IN('pk:rr','TO'),{say:'「到」放 9'});

page('C2-3','blocks');
blk(S('ai_if','k1:if'),NX('pk:r'),{say:'抽號下面再放一個 <b>如果 則</b>'});
blk(S('ai_compare','k1:c',{OP:'='}),IN('k1:if','COND'),{say:'條件用 <b>=</b>'});
blk(S('ai_get','k1:cg',{VAR:'顯示地鼠號碼'}),IN('k1:c','A'),{say:'左邊：<b>取得 全域 顯示地鼠號碼</b>'});
blk(S('ai_num','k1:cn',{NUM:'1'}),IN('k1:c','B'),{say:'右邊：<b>1</b>'});
blk(S('ai_set_Button','k1:s',{COMP:M+'1',PROP:'文字'}),IN('k1:if','DO'),{say:'「則」放 <b>設 按鈕_地鼠1.文字 為</b>'});
blk(S('ai_get','k1:sg',{VAR:'地鼠'}),IN('k1:s','VALUE'),{say:'接上 <b>取得 全域 地鼠</b>'});
for(let n=2;n<=9;n++)dup('k1:if','k1:','k'+n+':',NX('k'+(n-1)+':if'),{['k'+n+':cn']:{NUM:String(n)},['k'+n+':s']:{COMP:M+n}},{fast:n>3,say:n===2?'複製整個「如果」接在下面，<b>改兩處</b>：數字改 2、按鈕改 按鈕_地鼠2':n===3?'3～9 號照做，每份都改數字和按鈕兩處':undefined});

page('C2-4','blocks');
blk(S('ai_set_Button','e1:s',{COMP:M+'1',PROP:'啟用'}),NX('k9:if'),{say:'在「如果 遊戲狀態 = 1」的最後，接 <b>設 按鈕_地鼠1.啟用 為</b>'});
blk(S('ai_bool','e1:v',{BOOL:'真'}),IN('e1:s','VALUE'),{say:'「邏輯」拖出 <b>真</b> 接上'});
for(let n=2;n<=9;n++)dup('e1:s','e1:','e'+n+':',NX('e'+(n-1)+':s'),{['e'+n+':s']:{COMP:M+n}},{fast:n>2,say:n===2?'複製，下拉改成 按鈕_地鼠2，一直做到 9':undefined});

/* --- D 打 --- */
const CX=n=>1160+((n-1)%2)*520, CY=n=>20+Math.floor((n-1)/2)*250;
page('D1-1','blocks');
blk(S('ai_ev_Button','c1:ev',{COMP:M+'1'}),XY(CX(1),CY(1)),{say:'點 <b>按鈕_地鼠1</b>，拖出 <b>當 按鈕_地鼠1.被點選</b>'});
blk(S('ai_if','c1:if'),IN('c1:ev','DO'),{say:'放一個 <b>如果 則</b>'});
blk(S('ai_compare','c1:c',{OP:'='}),IN('c1:if','COND'),{say:'條件 <b>=</b>'});
blk(S('ai_get','c1:cg',{VAR:'遊戲狀態'}),IN('c1:c','A'),{say:'第一問：<b>遊戲狀態</b>'});
blk(S('ai_num','c1:cn',{NUM:'1'}),IN('c1:c','B'),{say:'= <b>1</b>（遊戲中）'});
blk(S('ai_if','c1:if2'),IN('c1:if','DO'),{say:'在它的「則」裡面，<b>再放一個如果</b>'});
blk(S('ai_compare','c1:c2',{OP:'='}),IN('c1:if2','COND'),{say:'條件 <b>=</b>'});
blk(S('ai_get','c1:c2g',{VAR:'顯示地鼠號碼'}),IN('c1:c2','A'),{say:'第二問：<b>顯示地鼠號碼</b>'});
blk(S('ai_num','c1:c2n',{NUM:'1'}),IN('c1:c2','B'),{say:'= <b>1</b>（我是 1 號）'});

page('D1-2','blocks');
blk(S('ai_set','c1:sc',{VAR:'分數'}),IN('c1:if2','DO'),{say:'內層「則」放 <b>設置 全域 分數 為</b>'});
blk(S('ai_arith','c1:add',{OP:'+'}),IN('c1:sc','VALUE'),{say:'「數學」拖出 <b>+</b>'});
blk(S('ai_get','c1:ag',{VAR:'分數'}),IN('c1:add','A'),{say:'左邊 <b>取得 全域 分數</b>'});
blk(S('ai_num','c1:an',{NUM:'1'}),IN('c1:add','B'),{say:'右邊 <b>1</b>'});
blk(S('ai_set_Label','c1:sl',{COMP:'標籤_分數',PROP:'文字'}),NX('c1:sc'),{say:'下面接 <b>設 標籤_分數.文字 為</b>'});
blk(S('ai_get','c1:slg',{VAR:'分數'}),IN('c1:sl','VALUE'),{say:'接上 <b>取得 全域 分數</b>，畫面才會更新'});

page('D1-3','blocks');
blk(S('ai_set_Button','c1:off',{COMP:M+'1',PROP:'啟用'}),NX('c1:sl'),{say:'加分後接 <b>設 按鈕_地鼠1.啟用 為</b>'});
blk(S('ai_bool','c1:offv',{BOOL:'假'}),IN('c1:off','VALUE'),{say:'接上 <b>假</b>：打中就關掉，不能連點'});

page('D1-4','blocks');
for(let n=2;n<=9;n++)dup('c1:ev','c1:','c'+n+':',XY(CX(n),CY(n)),{['c'+n+':ev']:{COMP:M+n},['c'+n+':c2n']:{NUM:String(n)},['c'+n+':off']:{COMP:M+n}},{fast:n>2,say:n===2?'複製整個事件，<b>改三處</b>：事件的按鈕、比對的號碼、關掉的按鈕':'按鈕_地鼠'+n+'：一樣改三處'});

/* --- E 停 --- */
const SX=20,SY=760;
page('E1-1','blocks');
blk(S('ai_ev_Button','st:ev',{COMP:'按鈕_START'}),XY(SX,SY),{say:'點 <b>按鈕_START</b>，拖出 <b>當 按鈕_START.被點選</b>'});
blk(S('ai_set','st:s',{VAR:'遊戲狀態'}),IN('st:ev','DO'),{say:'<b>設置 全域 遊戲狀態 為</b>'});
blk(S('ai_num','st:sv',{NUM:'1'}),IN('st:s','VALUE'),{say:'接上 <b>1</b>：開狀態'});
blk(S('ai_set_Clock','st:t1',{COMP:'計時器_遊戲時間',PROP:'啟用計時'}),NX('st:s'),{say:'點 計時器_遊戲時間，拖出 <b>設 計時器_遊戲時間.啟用計時 為</b>'});
blk(S('ai_bool','st:t1v',{BOOL:'真'}),IN('st:t1','VALUE'),{say:'接上 <b>真</b>：開計時'});
blk(S('ai_set_Button','st:b',{COMP:'按鈕_START',PROP:'啟用'}),NX('st:t1'),{say:'<b>設 按鈕_START.啟用 為</b>'});
blk(S('ai_bool','st:bv',{BOOL:'假'}),IN('st:b','VALUE'),{say:'接上 <b>假</b>：關開始鈕，不能連按'});
blk(S('ai_set_Clock','st:t2',{COMP:'計時器_抽地鼠',PROP:'啟用計時'}),NX('st:b'),{say:'<b>設 計時器_抽地鼠.啟用計時 為</b>'});
blk(S('ai_bool','st:t2v',{BOOL:'真'}),IN('st:t2','VALUE'),{say:'接上 <b>真</b>'});

page('E1-2','blocks');
blk(S('ai_set','st:gt',{VAR:'遊戲時間'}),NX('st:t2'),{say:'最後加 <b>設置 全域 遊戲時間 為 30</b>'});
blk(S('ai_num','st:gtv',{NUM:'30'}),IN('st:gt','VALUE'),{say:'接上 30'});
blk(S('ai_set','st:sc',{VAR:'分數'}),NX('st:gt'),{say:'<b>設置 全域 分數 為 0</b>'});
blk(S('ai_num','st:scv',{NUM:'0'}),IN('st:sc','VALUE'),{say:'接上 0'});
blk(S('ai_set_Label','st:l1',{COMP:'標籤_時間',PROP:'文字'}),NX('st:sc'),{say:'更新 <b>標籤_時間</b>'});
blk(S('ai_get','st:l1v',{VAR:'遊戲時間'}),IN('st:l1','VALUE'),{say:'接上 取得 全域 遊戲時間'});
blk(S('ai_set_Label','st:l2',{COMP:'標籤_分數',PROP:'文字'}),NX('st:l1'),{say:'更新 <b>標籤_分數</b>'});
blk(S('ai_get','st:l2v',{VAR:'分數'}),IN('st:l2','VALUE'),{say:'接上 取得 全域 分數'});

const GX=20,GY=1180;
page('E2-1','blocks');
blk(S('ai_ev_Clock','gt:ev',{COMP:'計時器_遊戲時間'}),XY(GX,GY),{say:'點 <b>計時器_遊戲時間</b>，拖出 <b>當 計時器_遊戲時間.計時</b>'});
blk(S('ai_set','gt:s',{VAR:'遊戲時間'}),IN('gt:ev','DO'),{say:'<b>設置 全域 遊戲時間 為</b>'});
blk(S('ai_arith','gt:m',{OP:'−'}),IN('gt:s','VALUE'),{say:'「數學」拖出 <b>−</b>'});
blk(S('ai_get','gt:mg',{VAR:'遊戲時間'}),IN('gt:m','A'),{say:'左邊 <b>取得 全域 遊戲時間</b>'});
blk(S('ai_num','gt:mn',{NUM:'1'}),IN('gt:m','B'),{say:'右邊 <b>1</b>'});
blk(S('ai_set_Label','gt:l',{COMP:'標籤_時間',PROP:'文字'}),NX('gt:s'),{say:'接 <b>設 標籤_時間.文字 為</b>'});
blk(S('ai_get','gt:lv',{VAR:'遊戲時間'}),IN('gt:l','VALUE'),{say:'接上 取得 全域 遊戲時間'});

page('E2-2','blocks');
blk(S('ai_if','gt:if'),NX('gt:l'),{say:'接一個 <b>如果 則</b>'});
blk(S('ai_compare','gt:c',{OP:'≤'}),IN('gt:if','COND'),{say:'拖出 = 積木，<b>下拉改成 ≤</b>'});
blk(S('ai_get','gt:cg',{VAR:'遊戲時間'}),IN('gt:c','A'),{say:'左邊 <b>遊戲時間</b>'});
blk(S('ai_num','gt:cn',{NUM:'0'}),IN('gt:c','B'),{say:'右邊 <b>0</b>'});
blk(S('ai_set_Clock','gt:off',{COMP:'計時器_遊戲時間',PROP:'啟用計時'}),IN('gt:if','DO'),{say:'則：<b>設 計時器_遊戲時間.啟用計時 為</b>'});
blk(S('ai_bool','gt:offv',{BOOL:'假'}),IN('gt:off','VALUE'),{say:'<b>假</b>：關計時'});
blk(S('ai_set','gt:st',{VAR:'遊戲狀態'}),NX('gt:off'),{say:'<b>設置 全域 遊戲狀態 為</b>'});
blk(S('ai_num','gt:stv',{NUM:'0'}),IN('gt:st','VALUE'),{say:'<b>0</b>：關狀態'});
blk(S('ai_set_Button','gt:on',{COMP:'按鈕_START',PROP:'啟用'}),NX('gt:st'),{say:'<b>設 按鈕_START.啟用 為</b>'});
blk(S('ai_bool','gt:onv',{BOOL:'真'}),IN('gt:on','VALUE'),{say:'<b>真</b>：開按鈕，可以重玩'});

/* --- F 升：V2 進階版 --- */
const N9=[1,2,3,4,5,6,7,8,9];
page('F1-1','designer');
media('hole.png','右下角「素材 Media」按 <b>上傳檔案</b>，選 <b>hole.png</b>');
media('mole.png','再上傳 <b>mole.png</b>（檔名要一模一樣，小寫）');
N9.forEach(n=>ren(M+n,'按鈕'+n,{fast:n>2,say:n===1?'九個按鈕改名：按鈕_地鼠1 → <b>按鈕1</b>':n===2?'按鈕_地鼠2 → <b>按鈕2</b>，照順序改到 9':undefined}));
const B9=N9.map(n=>'按鈕'+n);
multi(B9,'按住 Ctrl 把 <b>9 個按鈕</b> 全部選起來');
prop(B9,'Image','hole.png',{say:'<b>圖像 Image</b> 選 hole.png'});
prop(B9,'Text','',{say:'<b>文字</b> 清空，不然字會蓋在圖片上'});

page('F2-1','designer');
N9.forEach(n=>add('Clock','Screen1','計時器'+n,{fast:n>1,say:n===1?'「感測器」再拖 <b>計時器</b>，一共拖 9 個（計時器1～9）':n===2?'計時器2～9 一樣拖進來':undefined}));
const C9=N9.map(n=>'計時器'+n);
multi(C9,'按住 Ctrl 選取 <b>計時器1～9</b>');
look(C9,'TimerInterval','<b>計時間隔</b> 都是 1000，不用改');
prop(C9,'TimerEnabled',false,{say:'<b>啟用計時</b> 取消勾選：按開始才打開'});
tab('blocks','切到 <b>程式設計</b>');
clear(['v3','v3v','v5','v5v'],'V2 是另一種寫法：建議先「另存專案」，再把基本版的積木刪掉，只留 <b>遊戲時間</b>、<b>分數</b> 兩個變數');
blk(S('ai_decl','m1:d',{NAME:'地鼠時間1'}),XY(20,300),{say:'拖出 <b>初始化全域變數</b>，名稱打「地鼠時間1」'});
blk(S('ai_num','m1:v',{NUM:'0'}),IN('m1:d','VALUE'),{say:'接上數字 0'});
for(let n=2;n<=9;n++)dup('m1:d','m1:','m'+n+':',XY(20,300+(n-1)*46),{['m'+n+':d']:{NAME:'地鼠時間'+n}},{fast:n>2,say:n===2?'右鍵 <b>複製</b>，名稱改成「地鼠時間2」，一直做到 9':undefined});

const TX=n=>560+((n-1)%2)*640,TY=n=>20+Math.floor((n-1)/2)*440;
page('F2-2','blocks');
blk(S('ai_ev_Clock','t1:ev',{COMP:'計時器1'}),XY(TX(1),TY(1)),{say:'點 <b>計時器1</b>，拖出 <b>當 計時器1.計時</b>'});
blk(S('ai_ifelse','t1:if'),IN('t1:ev','DO'),{say:'放 <b>如果 則 否則</b>（真的 App Inventor 要點「如果」左上的藍色齒輪，把「否則」拖進去）'});
blk(S('ai_compare','t1:c',{OP:'='}),IN('t1:if','COND'),{say:'條件用 <b>=</b>'});
blk(S('ai_get','t1:cg',{VAR:'地鼠時間1'}),IN('t1:c','A'),{say:'左邊 <b>取得 全域 地鼠時間1</b>'});
blk(S('ai_num','t1:cn',{NUM:'0'}),IN('t1:c','B'),{say:'右邊 <b>0</b>：還沒有秒數'});
blk(S('ai_set','t1:s',{VAR:'地鼠時間1'}),IN('t1:if','DO'),{say:'則：<b>設置 全域 地鼠時間1 為</b>'});
blk(S('ai_random','t1:r'),IN('t1:s','VALUE'),{say:'接 <b>隨機整數</b>：抽秒數'});
blk(S('ai_num','t1:r1',{NUM:'1'}),IN('t1:r','FROM'),{say:'從 <b>1</b>'});
blk(S('ai_num','t1:r3',{NUM:'3'}),IN('t1:r','TO'),{say:'到 <b>3</b>'});
blk(S('ai_set','t1:s2',{VAR:'地鼠時間1'}),IN('t1:if','ELSE'),{say:'否則：<b>設置 全域 地鼠時間1 為</b>'});
blk(S('ai_arith','t1:m',{OP:'−'}),IN('t1:s2','VALUE'),{say:'接 <b>−</b>：有秒數就減一'});
blk(S('ai_get','t1:mg',{VAR:'地鼠時間1'}),IN('t1:m','A'),{say:'左邊 <b>地鼠時間1</b>'});
blk(S('ai_num','t1:mn',{NUM:'1'}),IN('t1:m','B'),{say:'右邊 <b>1</b>'});

page('F2-3','blocks');
blk(S('ai_if','t1:if2'),NX('t1:s2'),{say:'在「否則」裡、減一下面，放 <b>如果 則</b>'});
blk(S('ai_compare','t1:c2',{OP:'='}),IN('t1:if2','COND'),{say:'條件 <b>=</b>'});
blk(S('ai_get','t1:c2g',{VAR:'地鼠時間1'}),IN('t1:c2','A'),{say:'左邊 <b>地鼠時間1</b>'});
blk(S('ai_num','t1:c2n',{NUM:'0'}),IN('t1:c2','B'),{say:'右邊 <b>0</b>：剛減到零'});
blk(S('ai_ifelse','t1:if3'),IN('t1:if2','DO'),{say:'則：再放一個 <b>如果 則 否則</b>'});
blk(S('ai_compare','t1:c3',{OP:'='}),IN('t1:if3','COND'),{say:'條件 <b>=</b>'});
blk(S('ai_get_Button','t1:c3g',{COMP:'按鈕1',PROP:'圖像'}),IN('t1:c3','A'),{say:'點 <b>按鈕1</b>，拖出 <b>按鈕1.圖像</b> 放左邊'});
blk(S('ai_text','t1:c3t',{TEXT:'hole.png'}),IN('t1:c3','B'),{say:'右邊放文字 <b>“hole.png”</b>'});
blk(S('ai_set_Button','t1:on',{COMP:'按鈕1',PROP:'圖像'}),IN('t1:if3','DO'),{say:'是地洞 → <b>設 按鈕1.圖像 為</b>'});
blk(S('ai_text','t1:onv',{TEXT:'mole.png'}),IN('t1:on','VALUE'),{say:'<b>“mole.png”</b>：冒出地鼠'});
blk(S('ai_set_Button','t1:off',{COMP:'按鈕1',PROP:'圖像'}),IN('t1:if3','ELSE'),{say:'否則 → <b>設 按鈕1.圖像 為</b>'});
blk(S('ai_text','t1:offv',{TEXT:'hole.png'}),IN('t1:off','VALUE'),{say:'<b>“hole.png”</b>：變回地洞'});

page('F2-4','blocks');
for(let n=2;n<=9;n++){const t='t'+n+':',v='地鼠時間'+n,b='按鈕'+n;
 dup('t1:ev','t1:',t,XY(TX(n),TY(n)),{[t+'ev']:{COMP:'計時器'+n},[t+'cg']:{VAR:v},[t+'s']:{VAR:v},[t+'s2']:{VAR:v},[t+'mg']:{VAR:v},[t+'c2g']:{VAR:v},[t+'c3g']:{COMP:b},[t+'on']:{COMP:b},[t+'off']:{COMP:b}},
  {fast:n>2,say:n===2?'複製整個 計時器1，<b>改 9 處</b>：事件 1 處、地鼠時間 5 處、按鈕 3 處，全部改成 2':'計時器'+n+'：一樣把 9 處都改成 '+n});}

page('F3-1','blocks');
blk(S('ai_ev_Button','s2:ev',{COMP:'按鈕_START'}),XY(20,760),{say:'點 <b>按鈕_START</b>，拖出 <b>當 按鈕_START.被點選</b>'});
blk(S('ai_set','s2:t',{VAR:'遊戲時間'}),IN('s2:ev','DO'),{say:'<b>設置 全域 遊戲時間 為 30</b>'});
blk(S('ai_num','s2:tv',{NUM:'30'}),IN('s2:t','VALUE'));
blk(S('ai_set','s2:s',{VAR:'分數'}),NX('s2:t'),{say:'<b>設置 全域 分數 為 0</b>'});
blk(S('ai_num','s2:sv',{NUM:'0'}),IN('s2:s','VALUE'));
blk(S('ai_set_Clock','s2:g',{COMP:'計時器_遊戲時間',PROP:'啟用計時'}),NX('s2:s'),{say:'<b>設 計時器_遊戲時間.啟用計時 為</b>'});
blk(S('ai_bool','s2:gv',{BOOL:'真'}),IN('s2:g','VALUE'),{say:'<b>真</b>'});
blk(S('ai_set_Clock','o1:s',{COMP:'計時器1',PROP:'啟用計時'}),NX('s2:g'),{say:'點 計時器1，<b>設 計時器1.啟用計時 為</b>'});
blk(S('ai_bool','o1:v',{BOOL:'真'}),IN('o1:s','VALUE'),{say:'<b>真</b>'});
for(let n=2;n<=9;n++)dup('o1:s','o1:','o'+n+':',NX('o'+(n-1)+':s'),{['o'+n+':s']:{COMP:'計時器'+n}},{fast:n>2,say:n===2?'複製，下拉改成 <b>計時器2</b>，一直做到 9（共開 10 個計時器）':undefined});

const KX=n=>1860+((n-1)%2)*560,KY=n=>20+Math.floor((n-1)/2)*250;
page('F3-2','blocks');
blk(S('ai_ev_Button','h1:ev',{COMP:'按鈕1'}),XY(KX(1),KY(1)),{say:'點 <b>按鈕1</b>，拖出 <b>當 按鈕1.被點選</b>'});
blk(S('ai_if','h1:if'),IN('h1:ev','DO'),{say:'放 <b>如果 則</b>'});
blk(S('ai_compare','h1:c',{OP:'='}),IN('h1:if','COND'),{say:'條件 <b>=</b>'});
blk(S('ai_get_Button','h1:cg',{COMP:'按鈕1',PROP:'圖像'}),IN('h1:c','A'),{say:'左邊 <b>按鈕1.圖像</b>'});
blk(S('ai_text','h1:ct',{TEXT:'mole.png'}),IN('h1:c','B'),{say:'右邊 <b>“mole.png”</b>：現在是地鼠嗎？'});
blk(S('ai_set','h1:sc',{VAR:'分數'}),IN('h1:if','DO'),{say:'則：<b>設置 全域 分數 為</b>'});
blk(S('ai_arith','h1:a',{OP:'+'}),IN('h1:sc','VALUE'),{say:'<b>+</b>'});
blk(S('ai_get','h1:ag',{VAR:'分數'}),IN('h1:a','A'),{say:'分數'});
blk(S('ai_num','h1:an',{NUM:'1'}),IN('h1:a','B'),{say:'加 <b>1</b>'});
blk(S('ai_set_Label','h1:l',{COMP:'標籤_分數',PROP:'文字'}),NX('h1:sc'),{say:'更新 <b>標籤_分數</b>（影片裡叫 標籤_計分）'});
blk(S('ai_get','h1:lv',{VAR:'分數'}),IN('h1:l','VALUE'));
blk(S('ai_set_Button','h1:im',{COMP:'按鈕1',PROP:'圖像'}),NX('h1:l'),{say:'<b>設 按鈕1.圖像 為</b>'});
blk(S('ai_text','h1:imv',{TEXT:'hole.png'}),IN('h1:im','VALUE'),{say:'<b>“hole.png”</b>：打中就變回地洞'});
blk(S('ai_set','h1:z',{VAR:'地鼠時間1'}),NX('h1:im'),{say:'<b>設置 全域 地鼠時間1 為</b>'});
blk(S('ai_num','h1:zv',{NUM:'0'}),IN('h1:z','VALUE'),{say:'<b>0</b>：下一秒重新抽秒數'});
for(let n=2;n<=9;n++){const h='h'+n+':';dup('h1:ev','h1:',h,XY(KX(n),KY(n)),{[h+'ev']:{COMP:'按鈕'+n},[h+'cg']:{COMP:'按鈕'+n},[h+'im']:{COMP:'按鈕'+n},[h+'z']:{VAR:'地鼠時間'+n}},{fast:n>2,say:n===2?'複製整個事件，<b>改 4 處</b>：事件、判斷、設圖、時間格子':'按鈕'+n+'：一樣改 4 處'})}

page('F3-3','blocks');
blk(S('ai_ev_Clock','g2:ev',{COMP:'計時器_遊戲時間'}),XY(20,1160),{say:'點 <b>計時器_遊戲時間</b>，拖出 <b>當 計時器_遊戲時間.計時</b>'});
blk(S('ai_set','g2:s',{VAR:'遊戲時間'}),IN('g2:ev','DO'),{say:'<b>設置 全域 遊戲時間 為</b>'});
blk(S('ai_arith','g2:m',{OP:'−'}),IN('g2:s','VALUE'),{say:'<b>−</b>'});
blk(S('ai_get','g2:mg',{VAR:'遊戲時間'}),IN('g2:m','A'));
blk(S('ai_num','g2:mn',{NUM:'1'}),IN('g2:m','B'),{say:'遊戲時間 − 1'});
blk(S('ai_set_Label','g2:l',{COMP:'標籤_時間',PROP:'文字'}),NX('g2:s'),{say:'更新 <b>標籤_時間</b>'});
blk(S('ai_get','g2:lv',{VAR:'遊戲時間'}),IN('g2:l','VALUE'));
blk(S('ai_if','g2:if'),NX('g2:l'),{say:'<b>如果 則</b>'});
blk(S('ai_compare','g2:c',{OP:'='}),IN('g2:if','COND'),{say:'條件 <b>=</b>'});
blk(S('ai_get','g2:cg',{VAR:'遊戲時間'}),IN('g2:c','A'),{say:'<b>遊戲時間</b>'});
blk(S('ai_num','g2:cn',{NUM:'0'}),IN('g2:c','B'),{say:'= <b>0</b>'});
blk(S('ai_set_Clock','g2:off',{COMP:'計時器_遊戲時間',PROP:'啟用計時'}),IN('g2:if','DO'),{say:'則：<b>設 計時器_遊戲時間.啟用計時 為</b>'});
blk(S('ai_bool','g2:offv',{BOOL:'假'}),IN('g2:off','VALUE'),{say:'<b>假</b>'});
blk(S('ai_set_Clock','q1:s',{COMP:'計時器1',PROP:'啟用計時'}),NX('g2:off'),{say:'<b>設 計時器1.啟用計時 為</b>'});
blk(S('ai_bool','q1:v',{BOOL:'假'}),IN('q1:s','VALUE'),{say:'<b>假</b>'});
for(let n=2;n<=9;n++)dup('q1:s','q1:','q'+n+':',NX('q'+(n-1)+':s'),{['q'+n+':s']:{COMP:'計時器'+n}},{fast:n>2,say:n===2?'複製，改成 <b>計時器2</b>，做到 9：開十個、關十個':undefined});

/* 每頁的範圍 */
const SEG={};ALL.forEach((a,i)=>{if(a.k==='page')SEG[a.p]={start:i,tab:a.tab,acts:[]};else SEG[a.p].acts.push(i)});

/* ============ 動畫工具 ============ */
let speed=1,abort=false,curFast=false;
const dur=ms=>abort?0:ms/speed*(curFast?.3:1);
const sleep=ms=>{const t=dur(ms);return t>0?new Promise(r=>setTimeout(r,t)):Promise.resolve()};
const cur=$('#cur');let cx=-100,cy=-100;
function curShow(on){cur.style.display=on?'block':'none'}
function curSet(x,y){cx=x;cy=y;cur.style.transform=`translate(${x-3}px,${y-2}px)`}
const ease=t=>t<.5?2*t*t:1-Math.pow(-2*t+2,2)/2;
function tween(ms,fn){const t=dur(ms);if(t<=0){fn(1);return Promise.resolve()}return new Promise(r=>{const t0=performance.now();const f=now=>{const k=Math.min(1,(now-t0)/t);fn(ease(k));if(k<1&&!abort)requestAnimationFrame(f);else{fn(1);r()}};requestAnimationFrame(f)})}
async function curTo(x,y,ms=550){curShow(true);const x0=cx<0?x-120:cx,y0=cy<0?y+80:cy;await tween(ms,k=>curSet(x0+(x-x0)*k,y0+(y-y0)*k))}
const center=el=>{const r=el.getBoundingClientRect();return[r.left+Math.min(r.width/2,60),r.top+r.height/2]};
async function curToEl(el,ms){if(!el)return;const[x,y]=center(el);await curTo(x,y,ms)}
async function click(){if(abort)return;cur.classList.add('down');const r=document.createElement('div');r.className='ripple';r.style.left=cx+'px';r.style.top=cy+'px';document.body.appendChild(r);setTimeout(()=>r.remove(),500);await sleep(160);cur.classList.remove('down')}
let rings=[];
function ring(el,pad=3){if(!el||abort)return null;const r=el.getBoundingClientRect();const d=document.createElement('div');d.className='ring';Object.assign(d.style,{left:r.left-pad+'px',top:r.top-pad+'px',width:r.width+pad*2+'px',height:r.height+pad*2+'px'});document.body.appendChild(d);rings.push(d);return d}
function clearRings(){rings.forEach(d=>d.remove());rings=[]}
function bubble(x,y,items,on){const b=document.createElement('div');b.className='bubble';b.innerHTML=items.map(t=>`<div class="${t===on?'on':''}">${esc(t)}</div>`).join('');document.body.appendChild(b);const w=b.offsetWidth,h=b.offsetHeight;b.style.left=Math.max(4,Math.min(innerWidth-w-4,x))+'px';b.style.top=Math.max(4,Math.min(innerHeight-h-4,y))+'px';return b}
function setCap(t,sub){if(t!==undefined)$('#capt').innerHTML=t;$('#caps').innerHTML=sub||''}

/* ============ 設計師動作 ============ */
const tEl=n=>document.querySelector(`[data-t="${CSS.escape(n)}"]`);
const vEl=n=>document.querySelector(`[data-v="${CSS.escape(n)}"]`);
const pEl=k=>document.querySelector(`[data-p="${k}"]`);
async function dSelect(names,inst){
 names=[].concat(names);
 if(D.sel.length===names.length&&names.every(n=>D.sel.includes(n)))return;
 if(inst){D.sel=names;renderD();return}
 D.sel=[];
 for(let i=0;i<names.length;i++){const el=tEl(names[i]);el&&el.scrollIntoView({block:'nearest'});await curToEl(tEl(names[i]),i?250:500);await click();D.sel.push(names[i]);renderD()}
}
async function dProp(a,inst){
 const names=[].concat(a.c);
 await dSelect(names,inst);
 const apply=v=>{names.forEach(n=>D.c[n].p[a.pr]=v);renderD()};
 if(inst){apply(a.v);return}
 const row=pEl(a.pr);row.scrollIntoView({block:'nearest'});
 const pv=()=>pEl(a.pr).querySelector('.pv');
 await curToEl(pv());ring(pv());await click();
 const def=PROPS[D.c[names[0]].type].find(x=>x[0]===a.pr);
 if(def[2]==='text'){
  const s=String(a.v);apply('');ring(pv());if(!s){setCap(undefined,'→ 把文字全部刪掉，留空白');await sleep(700)}
  for(let i=1;i<=[...s].length;i++){clearRings();apply([...s].slice(0,i).join(''));ring(pv());await sleep(110)}
 }else if(def[2]==='sel'){
  const r=pv().getBoundingClientRect();const b=bubble(r.left,r.bottom+2,a.pr==='Image'?['無 None',...D.media]:def[3],a.v);
  const it=[...b.children].find(d=>d.classList.contains('on'));await sleep(250);if(it){await curToEl(it,350);await click()}
  await sleep(250);b.remove();apply(a.v);
 }else{apply(a.v)}
 clearRings();names.slice(0,3).forEach(n=>ring(vEl(n),2));ring(pv());await sleep(700);
}
async function dAddA(a,inst){
 if(inst){dAdd(a.t,a.into,a.name);renderD();return}
 const pal=document.querySelector(`[data-pal="${a.t}"]`);pal.scrollIntoView({block:'nearest',inline:'nearest'});
 await curToEl(pal);ring(pal);await click();clearRings();
 const g=document.createElement('div');g.className='ghost';g.textContent=CT[a.t].zh;document.body.appendChild(g);
 const mv=()=>{g.style.left=cx+8+'px';g.style.top=cy+8+'px'};mv();
 const tgt=a.into==='Screen1'?(CT[a.t].nv?$('#nonvis'):document.querySelector('[data-drop="Screen1"]')):vEl(a.into);
 const r=tgt.getBoundingClientRect();
 const x=r.left+Math.min(r.width-10,r.width/2+20),y=a.into==='Screen1'&&!CT[a.t].nv?Math.min(r.bottom-14,r.top+12+D.c.Screen1.kids.length*44):r.top+r.height/2;
 const x0=cx,y0=cy;ring(tgt,2);
 await tween(750,k=>{curSet(x0+(x-x0)*k,y0+(y-y0)*k);mv()});
 await click();g.remove();clearRings();
 dAdd(a.t,a.into,a.name);renderD();ring(vEl(a.name),2);ring(tEl(a.name),1);await sleep(600);
}
async function dRen(a,inst){
 if(inst){dRename(a.c,a.to);renderD();return}
 await dSelect(a.c,false);
 await curToEl($('#renBtn'));ring($('#renBtn'));await click();clearRings();
 const r=$('#stage').getBoundingClientRect();const m=document.createElement('div');m.className='modal';
 m.innerHTML=`<b>重新命名元件</b>舊名稱：${esc(a.c)}<br>新名稱：<div class="in"></div><span class="ok">確定</span>`;
 document.body.appendChild(m);m.style.left=r.left+Math.max(8,(r.width-260)/2)+'px';m.style.top=r.top+60+'px';
 const inp=m.querySelector('.in');await curToEl(inp,350);ring(inp,2);
 const s=[...a.to];for(let i=1;i<=s.length;i++){inp.textContent=s.slice(0,i).join('');await sleep(90)}
 clearRings();await curToEl(m.querySelector('.ok'),350);await click();m.remove();
 dRename(a.c,a.to);renderD();ring(tEl(a.to),1);ring(vEl(a.to),2);await sleep(600);
}
async function dLook(a,inst){if(inst)return;await dSelect(a.c,false);const el=pEl(a.pr);el.scrollIntoView({block:'nearest'});await curToEl(el.querySelector('.pv'));ring(el.querySelector('.pv'));await sleep(1600)}

/* ============ 積木動作 ============ */
const W=()=>ws;
const toWs=(x,y)=>Blockly.utils.svgMath.screenToWsCoordinates(ws,new Blockly.utils.Coordinate(x,y));
const toScr=(x,y)=>Blockly.utils.svgMath.wsToScreenCoordinates(ws,new Blockly.utils.Coordinate(x,y));
const flush=async()=>{try{await Blockly.renderManagement.finishQueuedRenders()}catch(e){}};
function targetConn(to){
 if(to.in){const p=ws.getBlockById(to.in[0]);return p.getInput(to.in[1]).connection}
 if(to.next){return ws.getBlockById(to.next).nextConnection}
 return null;
}
function childConn(b){return b.outputConnection||b.previousConnection}
function viewRect(){const m=ws.getMetricsManager().getViewMetrics(true);return m}
function centerTo(x,y){const s=ws.scale,m=ws.getMetricsManager().getMetrics();ws.scroll(-(x*s-m.viewWidth/2),-(y*s-m.viewHeight/2))}
async function ensureVisible(x,y,inst){
 const v=viewRect();
 const L=MOB?.42:.62,O=MOB?.4:.25;
 if(x>v.left+v.width*.04&&x<v.left+v.width*L&&y>v.top+v.height*.06&&y<v.top+v.height*.7)return;
 const tx=x+v.width*O,ty=y+v.height*.22;
 const sx=v.left+v.width/2,sy=v.top+v.height/2;
 if(inst){centerTo(tx,ty);return}
 await tween(550,k=>centerTo(sx+(tx-sx)*k,sy+(ty-sy)*k));
}
function placeAndConnect(b,to){
 if(to.xy){b.moveTo(new Blockly.utils.Coordinate(to.xy[0],to.xy[1]));return}
 const pc=targetConn(to),cc=childConn(b);
 pc.connect(cc);
}
function makeBlock(state){const b=Blockly.serialization.blocks.append(state,ws,{recordUndo:false});return b}
function renameIds(st,from,to){if(!st||typeof st!=='object')return st;if(Array.isArray(st))return st.map(x=>renameIds(x,from,to));const o={};for(const[k,v]of Object.entries(st)){o[k]=k==='id'&&typeof v==='string'?v.replace(from,to):renameIds(v,from,to)}return o}
function applySet(set){if(!set)return;for(const[id,f]of Object.entries(set)){const b=ws.getBlockById(id);for(const[k,v]of Object.entries(f))b.getField(k).setValue(v)}}
function fieldEl(b,name){const f=b.getField(name);return f&&(f.getSvgRoot?f.getSvgRoot():null)}
async function animateField(b,name,val){
 const f=b.getField(name);if(!f||f.getValue()===val)return;
 await flush();const el=fieldEl(b,name);
 if(el){await curToEl(el,400);ring(el,3);await click()}
 const lab={VAR:'下拉選「全域 '+val+'」',COMP:'下拉改成「'+val+'」',PROP:'下拉改成「'+val+'」',OP:'下拉改成「'+val+'」',BOOL:'下拉改成「'+val+'」',NUM:'數字改成 '+val,TEXT:'貼上 '+val,NAME:'名稱打「'+val+'」'}[name]||val;
 setCap(undefined,'→ '+lab);
 if(f instanceof Blockly.FieldDropdown){
  const r=el.getBoundingClientRect();const items=f.getOptions(false).map(o=>o[0]).filter(t=>t!=='　');
  const shown=name==='VAR'?'全域 '+val:val;let k0=Math.max(0,items.indexOf(shown)-5);const bb=bubble(r.left,r.bottom+3,items.slice(k0,k0+12),shown);
  const it=[...bb.children].find(d=>d.classList.contains('on'));await sleep(250);if(it){await curToEl(it,320);await click()}await sleep(200);bb.remove();f.setValue(val);
 }else{
  const s=[...String(val)];f.setValue('');for(let i=1;i<=s.length;i++){f.setValue(s.slice(0,i).join(''));await sleep(120)}
 }
 await flush();clearRings();const e2=fieldEl(b,name);if(e2)ring(e2,3);await sleep(450);clearRings();
}
function pickFlyoutBlock(fly,spec){
 const list=fly.getWorkspace().getTopBlocks(true).filter(b=>b.type===spec.type);
 let best=null,bs=-1;for(const b of list){const f=blockFields(b);let s=0;for(const k in (spec.fields||{}))if(f[k]===spec.fields[k])s++;if(s>bs){bs=s;best=b}}
 return best;
}
async function dragTo(b,to,grab){
 await flush();
 let tx,ty;
 if(to.xy){[tx,ty]=to.xy}else{const pc=targetConn(to),cc=childConn(b);const xy=b.getRelativeToSurfaceXY();tx=pc.x-(cc.x-xy.x);ty=pc.y-(cc.y-xy.y)}
 const s=b.getRelativeToSurfaceXY();const tgtEl=to.xy?null:ws.getBlockById(to.in?to.in[0]:to.next);
 if(tgtEl&&!abort)ring(tgtEl.getSvgRoot(),2);
 await tween(850,k=>{const x=s.x+(tx-s.x)*k,y=s.y+(ty-s.y)*k;b.moveTo(new Blockly.utils.Coordinate(x,y));const sc=toScr(x+grab[0],y+grab[1]);curSet(sc.x,sc.y)});
 clearRings();
 if(!to.xy)placeAndConnect(b,to);
 await flush();
}
async function aBlk(a,inst){
 const want=a.s;
 if(inst){const b=makeBlock({type:want.type,id:want.id,fields:want.fields||{}});placeAndConnect(b,a.to);return}
 await flush();
 // 目標位置先捲進畫面
 let tp;if(a.to.xy)tp=a.to.xy;else{const pc=targetConn(a.to);tp=[pc.x,pc.y]}
 await ensureVisible(tp[0],tp[1]);
 if(MOB){
  // 手機沒有抽屜：積木從畫面左上角冒出來，再拖到位置
  await flush();const v=viewRect();const st=[v.left+8/ws.scale,v.top+8/ws.scale];
  setCap(undefined,'→ 從「'+esc(catOf(want))+'」抽屜拿出 <b>'+esc(descOf(want.type,want.fields))+'</b>');
  const b=makeBlock({type:want.type,id:want.id,fields:want.fields||{}});b.moveTo(new Blockly.utils.Coordinate(st[0],st[1]));await flush();
  ring(b.getSvgRoot(),3);const sc=toScr(st[0]+10,st[1]+8);await curTo(sc.x,sc.y,400);await sleep(250);clearRings();cur.classList.add('down');
  b.select&&b.select();await dragTo(b,a.to,[10,8]);cur.classList.remove('down');
  ring(b.getSvgRoot(),2);await sleep(300);clearRings();b.unselect&&b.unselect();
  return;
 }
 // 打開抽屜
 const tb=ws.getToolbox();const cat=catOf(want);const item=tb.getToolboxItems().find(i=>i.getName&&i.getName()===cat);
 const ce=item.getClickTarget?item.getClickTarget():item.getDiv();ce.scrollIntoView({block:'nearest'});
 await curToEl(ce);ring(ce,2);await click();clearRings();tb.setSelectedItem(item);await sleep(350);await flush();
 const fly=tb.getFlyout();const fb=pickFlyoutBlock(fly,want);
 const fr=fb.getSvgRoot().getBoundingClientRect();
 const gx=fr.left+Math.min(22,fr.width/3),gy=fr.top+Math.min(12,fr.height/2);
 ring(fb.getSvgRoot(),3);await curTo(gx,gy,450);await sleep(200);cur.classList.add('down');
 // 從抽屜拿出一塊
 const start=toWs(fr.left,fr.top);const f0=blockFields(fb);
 const b=makeBlock({type:want.type,id:want.id,fields:f0});b.moveTo(start);clearRings();tb.clearSelection();
 const gw=toWs(gx,gy);const grab=[gw.x-start.x,gw.y-start.y];
 b.select&&b.select();
 await dragTo(b,a.to,grab);cur.classList.remove('down');
 ring(b.getSvgRoot(),2);await sleep(300);clearRings();
 // 要改的欄位
 for(const[k,v]of Object.entries(want.fields||{}))if(f0[k]!==v)await animateField(b,k,v);
 b.unselect&&b.unselect();
}
async function aDup(a,inst){
 const src=ws.getBlockById(a.src);
 let st=Blockly.serialization.blocks.save(src,{addCoordinates:false,addNextBlocks:false,saveIds:true});
 st=renameIds(st,a.ren[0],a.ren[1]);
 if(inst){const b=makeBlock(st);placeAndConnect(b,a.to);applySet(a.set);return}
 await flush();
 const sr=src.getSvgRoot();
 { const xy=src.getRelativeToSurfaceXY();await ensureVisible(xy.x,xy.y) }
 const r=sr.getBoundingClientRect();
 await curTo(r.left+16,r.top+10);ring(sr,2);await click();
 const menu=bubble(cx+6,cy+6,['複製程式方塊 Duplicate','增加註解','收合方塊','停用方塊','刪除方塊'],'複製程式方塊 Duplicate');
 await sleep(300);await curToEl(menu.children[0],300);await click();menu.remove();clearRings();
 const sxy=src.getRelativeToSurfaceXY();
 const b=makeBlock(st);b.moveTo(new Blockly.utils.Coordinate(sxy.x+24,sxy.y+24));await flush();b.select&&b.select();
 const br=b.getSvgRoot().getBoundingClientRect();await curTo(br.left+16,br.top+10,300);cur.classList.add('down');
 const gw=toWs(br.left+16,br.top+10),bxy=b.getRelativeToSurfaceXY();
 let tp;if(a.to.xy)tp=a.to.xy;else{const pc=targetConn(a.to);tp=[pc.x,pc.y]}
 await ensureVisible(tp[0],tp[1]);
 await dragTo(b,a.to,[gw.x-bxy.x,gw.y-bxy.y]);cur.classList.remove('down');b.unselect&&b.unselect();
 if(a.set)for(const[id,f]of Object.entries(a.set)){const bb=ws.getBlockById(id);for(const[k,v]of Object.entries(f))await animateField(bb,k,v)}
}

/* ============ 素材、清除 ============ */
async function aMedia(a,inst){
 if(inst){if(!D.media.includes(a.f))D.media.push(a.f);renderD();return}
 const up=$('#upBtn');up.scrollIntoView({block:'nearest'});await curToEl(up);ring(up,2);await click();clearRings();
 const r=$('#stage').getBoundingClientRect();const m=document.createElement('div');m.className='modal';
 m.innerHTML=`<b>上傳檔案</b>選擇檔案：<div class="in"></div><span class="ok">確定</span>`;
 document.body.appendChild(m);m.style.left=r.left+Math.max(8,(r.width-260)/2)+'px';m.style.top=r.top+60+'px';
 const inp=m.querySelector('.in');await curToEl(inp,350);ring(inp,2);await click();
 inp.innerHTML=`<img alt="" src="${IMG[a.f]}" style="width:22px;height:22px;vertical-align:middle;border-radius:3px"> ${a.f}`;await sleep(500);
 clearRings();await curToEl(m.querySelector('.ok'),350);await click();m.remove();
 if(!D.media.includes(a.f))D.media.push(a.f);renderD();const el=document.querySelector(`[data-m="${a.f}"]`);ring(el,2);await sleep(700);
}
function clearInst(keep){ws.getTopBlocks(false).forEach(b=>{if(!keep.includes(b.id))b.dispose(false)})}
async function aClear(a,inst){
 if(inst){clearInst(a.keep);return}
 const del=ws.getTopBlocks(true).filter(b=>!a.keep.includes(b.id));
 setCap(undefined,'→ 選取積木，按鍵盤 Delete 刪掉（一共 '+del.length+' 組）');
 for(const b of del){const xy=b.getRelativeToSurfaceXY();await ensureVisible(xy.x,xy.y,true);await flush();const r=b.getSvgRoot().getBoundingClientRect();await curTo(r.left+14,r.top+10,curFast?150:220);ring(b.getSvgRoot(),2);await click();await sleep(120);clearRings();b.dispose(false,true)}
 await ensureVisible(20,200,false);await sleep(500);
}

/* ============ 切換工作區 ============ */
let tabNow='designer';
function setTab(v){tabNow=v;$('#designer').classList.toggle('on',v==='designer');$('#blocks').classList.toggle('on',v==='blocks');$('#tabD').setAttribute('aria-pressed',v==='designer');$('#tabB').setAttribute('aria-pressed',v==='blocks');if(v==='blocks'){Blockly.svgResize(ws)}}
async function aTab(a,inst){if(inst){setTab(a.v);return}const el=a.v==='blocks'?$('#tabB'):$('#tabD');await curToEl(el);ring(el,2);await click();clearRings();setTab(a.v);await sleep(500)}

async function run(a,inst){
 switch(a.k){
  case 'sel':if(!inst){D.sel=[];renderD()}return dSelect(a.c,inst);
  case 'prop':return dProp(a,inst);
  case 'add':return dAddA(a,inst);
  case 'ren':return dRen(a,inst);
  case 'multi':return dSelect(a.cs,inst);
  case 'look':return dLook(a,inst);
  case 'tab':return aTab(a,inst);
  case 'blk':return aBlk(a,inst);
  case 'dup':return aDup(a,inst);
  case 'media':return aMedia(a,inst);
  case 'clear':return aClear(a,inst);
 }
}
/* 瞬間版（重播用，一定要同步執行，順序才不會亂） */
function runInst(a){
 switch(a.k){
  case 'sel':D.sel=[a.c];break;
  case 'multi':D.sel=[...a.cs];break;
  case 'prop':{const ns=[].concat(a.c);D.sel=ns;ns.forEach(n=>D.c[n].p[a.pr]=a.v);break}
  case 'add':dAdd(a.t,a.into,a.name);break;
  case 'ren':D.sel=[a.c];dRename(a.c,a.to);break;
  case 'tab':setTab(a.v);break;
  case 'media':if(!D.media.includes(a.f))D.media.push(a.f);break;
  case 'clear':clearInst(a.keep);break;
  case 'blk':{const w=a.s;const b=makeBlock({type:w.type,id:w.id,fields:w.fields||{}});placeAndConnect(b,a.to);break}
  case 'dup':{const src=ws.getBlockById(a.src);let st=Blockly.serialization.blocks.save(src,{addCoordinates:false,addNextBlocks:false,saveIds:true});st=renameIds(st,a.ren[0],a.ren[1]);const b=makeBlock(st);placeAndConnect(b,a.to);applySet(a.set);break}
 }
}
function autoSay(a){
 if(a.say)return a.say;
 if(a.k==='blk')return `拖出 <b>${esc(descOf(a.s.type,a.s.fields))}</b>`;
 if(a.k==='dup')return '再複製一份';
 if(a.k==='add')return `再拖一個 ${CT[a.t].zh}`;
 if(a.k==='ren')return `${esc(a.c)} 改名成 <b>${esc(a.to)}</b>`;
 if(a.k==='prop'){const n=[].concat(a.c)[0];const d=PROPS[D.c[n]?D.c[n].type:'Screen'].find(x=>x[0]===a.pr);return `${esc(n)}：${d?d[1]:a.pr} 改成 ${esc(String(a.v))}`}
 return '';
}

/* ============ 播放控制 ============ */
let pid=null,seg=null,ai=0,playing=false,busy=null,mode='demo',tbV2=false;
function replayTo(n){
 dReset();
 Blockly.Events.disable();
 try{ws.clear();for(let i=0;i<n;i++){const a=ALL[i];if(a.k!=='page')runInst(a)}}finally{Blockly.Events.enable()}
 renderD();
}
async function waitIdle(){NR.stop();if(busy){abort=true;try{await busy}catch(e){}abort=false}}
function updUI(){
 const n=seg.acts.length;
 $('#capn').textContent=mode==='try'?'換我做':`動作 ${Math.min(ai+(playing?1:0),n)}／${n}`;
 $('#bar').style.width=(ai/n*100)+'%';
 $('#play').textContent=playing?'⏸ 暫停':(ai>=n?'⟲ 再看一次':'▶ 播放');
 $('#one').disabled=playing||ai>=n||mode==='try';
 $('#play').disabled=mode==='try';
 document.body.classList.toggle('playing',playing||!!busy);
 const k=ORDER.indexOf(pid);$('#prev').disabled=$('#lprev').disabled=k<=0;$('#next').disabled=$('#lnext').disabled=k>=ORDER.length-1;
 $('#try').hidden=seg.tab!=='blocks';
 $('#try').setAttribute('aria-pressed',mode==='try');$('#check').hidden=mode!=='try'||MOB;
}
async function openPage(id,autoplay){
 await waitIdle();playing=false;mode='demo';hideRes();hidePick();clearRings();curShow(false);
 if(!SEG[id])id=ORDER[0];
 pid=id;seg=SEG[id];ai=0;
 const[s,t]=PAGEINFO[id];document.documentElement.style.setProperty('--sc',getComputedStyle(document.documentElement).getPropertyValue('--s'+s));
 $('#lesson').style.setProperty('--sc',`var(--s${s})`);
 $('#pid').textContent=id;$('#ptitle').textContent=t;$('#psel').value=id;document.title=id+' '+t+'｜App Inventor 模擬器';
 try{history.replaceState(null,'',location.pathname+'?p='+id+(EMBED?'&embed=1':'')+chainQ())}catch(e){}
 const v2=ORDER.indexOf(id)>=ORDER.indexOf(V2START);if(v2!==tbV2){tbV2=v2;if(!MOB)ws.updateToolbox(toolboxDef(v2))}
 replayTo(seg.start);
 setTab(seg.tab);
 if(seg.tab==='blocks'){await flush();focusStart()}
 setCap('按 <b>▶ 播放</b> 看這一頁要做什麼；按 <b>⏭ 下一步</b> 可以一個動作一個動作慢慢看。');
 updUI();
 if(autoplay)setTimeout(()=>{if(pid===id&&!playing&&ai===0)play()},700);
}
function focusStart(){
 const a=ALL[seg.acts[0]];
 try{
  let p=null;
  if(a.k==='blk'||a.k==='dup'){if(a.to.xy)p=a.to.xy;else{const c=targetConn(a.to);p=[c.x,c.y]}}
  if(a.k==='dup'){const s=ws.getBlockById(a.src).getRelativeToSurfaceXY();p=[s.x,s.y]}
  if(a.k==='tab')p=[20,20];
  if(p){const v=viewRect();centerTo(p[0]+v.width*(MOB?.42:.3),p[1]+v.height*.3)}
 }catch(e){}
}
/* 旁白：有旁白稿（narration.js）就照稿唸，沒寫的動作不講話；沒有稿就唸字幕。
 * 講話跟動畫同時進行；下一句要講之前，先等上一句講完。 */
const SCRIPT=window.NARRATION||{};
let talking=null;
function speak(t){talking=NR.say(t);return talking}
function lineOf(k,a,cap){const sc=SCRIPT[pid];if(sc)return (sc.steps&&sc.steps[k])||'';return a.fast?'':cap}
async function doOne(){
 const k=ai,a=ALL[seg.acts[ai]];
 const cap=autoSay(a),line=lineOf(k,a,cap);
 busy=(async()=>{
  if(talking)await talking;// 上一句（或開場白）講完才開始
  if(abort)return;
  curFast=!!a.fast;setCap(cap);updUI();
  if(line){
   const t=speak(line);
   await Promise.race([t.started,sleep(2500)]);// 等聲音真的出來再動，線上語音會慢半拍
   await sleep(250);
  }else if(!a.fast)await sleep(550);
  await run(a,false);
  if(talking)await talking;// 這一句講完才走下一步
 })();
 try{await busy}catch(e){console.error(e)}
 busy=null;clearRings();curFast=false;ai++;
 updUI();
}
async function play(){
 if(playing)return;if(ai>=seg.acts.length){await openPage(pid,false)}
 playing=true;updUI();
 if(ai===0&&NR.on){setCap(`這一頁：<b>${esc(PAGEINFO[pid][1])}</b>`);speak((SCRIPT[pid]&&SCRIPT[pid].intro)||('這一頁，'+PAGEINFO[pid][1]))}
 while(playing&&ai<seg.acts.length&&!abort){await doOne();if(playing)await sleep(curFast?120:380)}
 playing=false;
 if(ai>=seg.acts.length)finish();
 updUI();
}
function stnLine(id,nx){const s=PAGEINFO[nx][0];return `${PAGEINFO[id][0]} 站完成了。接下來是${STN[s]||s+' 站'}。`}
/* 所有會唸的句子（產生音檔用：tools/gen-audio） */
function allLines(){const L=[];ORDER.forEach((id,i)=>{const sc=SCRIPT[id];if(sc){if(sc.intro)L.push(sc.intro);Object.values(sc.steps||{}).forEach(v=>{if(v)L.push(v)});if(sc.outro)L.push(sc.outro)}const nx=ORDER[i+1];if(nx&&PAGEINFO[nx][0]!==PAGEINFO[id][0])L.push(stnLine(id,nx))});return L}
async function finish(){
 const g=pid;if(talking)await talking;if(pid!==g||ai<seg.acts.length)return;
 curShow(false);
 /* 連播：同一站還有下一頁就直接接著播，不唸收尾 */
 const nx=ORDER[ORDER.indexOf(pid)+1];
 if(chainOn&&nx&&PAGEINFO[nx][0]===PAGEINFO[pid][0]){
  setCap(`接著看下一頁：<b>${esc(nx)} ${esc(PAGEINFO[nx][1])}</b>`);
  await sleep(1500);if(pid===g&&chainOn&&!playing&&!busy)openPage(nx,true);
  return;
 }
 /* 全自動：換站時說一句過場，再接下一站 */
 if(chainOn==='all'&&nx){
  const s=PAGEINFO[nx][0];
  setCap(`${esc(PAGEINFO[pid][0])} 站完成！接下來：<b>${esc(STN[s]||s+' 站')}</b>`);
  await speak(stnLine(pid,nx));
  await sleep(1200);if(pid===g&&chainOn==='all'&&!playing&&!busy)openPage(nx,true);
  return;
 }
 if(chainOn==='all'&&!nx){
  setCap('🎉 全部播完了！打地鼠從頭到尾都做完了。');
  speak((SCRIPT[pid]&&SCRIPT[pid].outro)||'全部完成了！');
  return;
 }
 setCap(seg.tab==='blocks'?'這一頁示範完了！到 App Inventor 照著做；也可以按 <b>✋ 換我做</b> 先在這裡自己拼一次。':'這一頁示範完了！到 App Inventor 照著做，做完再按 <b>下一頁</b>。');
 const sc=SCRIPT[pid];
 speak((sc&&sc.outro)||(seg.tab==='blocks'?'這一頁示範完了。換你到 App Inventor 照著做，也可以先按換我做，在這裡自己拼一次。':'這一頁示範完了。換你到 App Inventor 照著做。'));
}
$('#play').onclick=()=>{if(playing){playing=false;NR.stop();updUI()}else play()};
$('#one').onclick=async()=>{if(busy||ai>=seg.acts.length)return;await doOne();if(ai>=seg.acts.length)finish();updUI()};
$('#restart').onclick=()=>openPage(pid,false);
$('#spd').onclick=()=>{speed=speed===1?2:speed===2?.6:1;NR.setSpeed(speed);$('#spd').textContent=(speed===.6?'0.6':speed)+'×'};
function sndUI(st){
 const b=$('#snd');if(!b)return;
 b.hidden=st==='unsupported';
 b.textContent=st==='off'?'🔇':'🔊';
 b.setAttribute('aria-pressed',st!=='off');
 b.title=st==='off'?'語音旁白：關（按一下打開）':st==='novoice'?'這台電腦沒有中文語音，只顯示字幕':'語音旁白：開（按一下關掉）'+(NR.audioVoice?'\n聲音：雲哲（預先產生的音檔）':NR.voice?'\n聲音：'+NR.voice.name+(NR.isMale&&!NR.isMale()?'\n這台電腦沒有男聲，用 Edge 瀏覽器可以聽到男聲':''):'');
 b.classList.toggle('warn',st==='novoice'||st==='blocked');
 const n={novoice:'這台電腦找不到中文語音，只顯示字幕。',blocked:'先點一下畫面任何地方，就會有聲音。'}[st];
 if(n&&!playing)setCap(undefined,n);
}
function chainUI(){const b=$('#chn');b.setAttribute('aria-pressed',!!chainOn);b.textContent=chainOn==='all'?'⏩ 全自動':chainOn?'⏩ 連播本站':'⏩ 連播';b.title=chainOn==='all'?'全自動：一路播到最後一頁（按一下關掉）':chainOn?'連播：播完自動接下一頁，到這一站結束（再按一下變全自動）':'連播：關（按一下打開）'}
function chainQ(){return chainOn==='all'?'&chain=all':chainOn?'&chain=1':''}
$('#chn').onclick=()=>{chainOn=chainOn==='all'?false:chainOn?'all':'stn';chainUI();try{history.replaceState(null,'',location.pathname+'?p='+pid+(EMBED?'&embed=1':'')+chainQ())}catch(e){}};
chainUI();
$('#snd').onclick=()=>{NR.setOn(!NR.on)};
NR.onChange(sndUI);
$('#prev').onclick=$('#lprev').onclick=()=>{const k=ORDER.indexOf(pid);if(k>0)openPage(ORDER[k-1],true)};
$('#next').onclick=$('#lnext').onclick=()=>{const k=ORDER.indexOf(pid);if(k<ORDER.length-1)openPage(ORDER[k+1],true)};
$('#more').onclick=()=>{const d=document.querySelector('.dock');const o=d.classList.toggle('more');$('#more').setAttribute('aria-expanded',o);$('#more').textContent=o?'✕':'⋯'};
$('#psel').innerHTML=ORDER.map(id=>`<option value="${id}">${id} ${PAGEINFO[id][1]}</option>`).join('');
$('#psel').onchange=e=>openPage(e.target.value,true);
$('#tabD').onclick=()=>{if(!playing&&!busy)setTab('designer')};
$('#tabB').onclick=()=>{if(!playing&&!busy)setTab('blocks')};
if(EMBED){$('#closeBtn').hidden=false;$('#closeBtn').onclick=()=>parent.postMessage({sim:'close'},'*')}
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&EMBED)parent.postMessage({sim:'close'},'*');if(e.key===' '&&e.target===document.body){e.preventDefault();$('#play').click()}});

/* ============ 換我做 ============ */
function sig(b){if(!b)return '';const f=blockFields(b);let s=b.type+'('+Object.keys(f).sort().map(k=>k+'='+f[k]).join(',')+')';b.inputList.forEach(i=>{if(i.connection){const c=i.connection.targetBlock();s+='['+i.name+':'+chain(c)+']'}});return s}
function chain(b){let s='';while(b){s+=sig(b)+';';b=b.getNextBlock()}return s}
function wsSig(){return ws.getTopBlocks(false).map(chain).sort()}
function wsBag(){const m={};ws.getAllBlocks(false).forEach(b=>{const d=descB(b);m[d]=(m[d]||0)+1});return m}
let answer=null;
function hideRes(){$('#res').className='res';$('#res').innerHTML=''}
async function enterTry(){
 await waitIdle();playing=false;
 if(!answer||answer.p!==pid){
  replayTo(seg.acts[seg.acts.length-1]+1);await flush();
  answer={p:pid,sig:wsSig(),bag:wsBag()};
 }
 replayTo(seg.start);setTab('blocks');await flush();focusStart();
 mode='try';ai=0;curShow(false);hideRes();
 if(MOB){startPick();return}
 setCap('換你做：從左邊抽屜把這一頁的積木拖出來拼好（右鍵可以複製），拼完按 <b>✔ 檢查</b>。');
 updUI();
}
/* 手機版換我做：不用拖，按順序點出下一塊，點對了積木自己接上去 */
let PK=null;
const strip=h=>String(h).replace(/<[^>]+>/g,'');
const BC={ai_decl:COL.vari,ai_get:COL.vari,ai_set:COL.vari,ai_num:COL.math,ai_compare:COL.math,ai_arith:COL.math,ai_random:COL.math,ai_text:COL.text,ai_bool:COL.logic,ai_if:COL.ctl,ai_ifelse:COL.ctl};
const bcOf=t=>t.startsWith('ai_ev_')?COL.ev:t.startsWith('ai_set_')?COL.set:t.startsWith('ai_get_')?COL.get:BC[t]||'#888';
function pickGroups(){
 const G=[],pre=[];
 seg.acts.forEach(i=>{
  const a=ALL[i],last=G[G.length-1];
  const isB=a.k==='blk'||a.k==='dup';
  if(!isB||(a.fast&&!a.say&&last&&last.k===a.k)){(last?last.acts:pre).push(i);if(last&&isB)last.n++;return}
  const label=a.k==='blk'?descOf(a.s.type,a.s.fields):'📋 '+strip(autoSay(a));
  const col=a.k==='blk'?bcOf(a.s.type):'#777';
  G.push({k:a.k,label,col,acts:[i],n:1});
 });
 G.forEach(g=>{if(g.n>1&&g.k==='blk')g.label+=` ×${g.n}`});
 return{pre,G};
}
function hidePick(){$('#pick').hidden=true;PK=null}
function startPick(){
 const{pre,G}=pickGroups();
 Blockly.Events.disable();try{pre.forEach(i=>runInst(ALL[i]))}finally{Blockly.Events.enable()}
 PK={G,k:0,miss:0};
 setCap('換你做：下面四塊選一塊，<b>照順序</b>點出下一塊要放的積木。','點錯沒關係，再想想看');
 updUI();showPick();
}
function lastId(a){return a.k==='blk'?a.s.id:a.k==='dup'?a.src.replace(a.ren[0],a.ren[1]):null}
function showPick(){
 const{G,k}=PK;
 if(k>=G.length){
  $('#pick').hidden=true;mode='demo';ai=seg.acts.length;
  const el=$('#res');el.className='res show';el.innerHTML=`<h4>🎉 拼完了！</h4>${PK.miss?'點錯 '+PK.miss+' 次，':'一次都沒點錯，'}可以到 App Inventor 照做了。<br><button class="cb" data-x>關閉</button>`;
  setCap('這一頁拼完了！到 App Inventor 照著做，做完按 <b>›</b> 下一頁。');updUI();return;
 }
 const right=G[k];
 const others=[...new Set(G.slice(k+1).map(g=>g.label))].filter(l=>l!==right.label).sort(()=>Math.random()-.5).slice(0,3);
 const ch=[right.label,...others].sort(()=>Math.random()-.5);
 $('#pq').innerHTML=`下一塊是哪一個？<small>${k+1}／${G.length}</small>`;
 $('#pc').innerHTML=ch.map(l=>{const g=G.find(x=>x.label===l);return `<button style="--bc:${g.col}">${esc(l)}</button>`}).join('');
 $('#pick').hidden=false;
}
$('#pc').addEventListener('click',async e=>{
 const bt=e.target.closest('button');if(!bt||!PK)return;
 const g=PK.G[PK.k];
 if(bt.textContent!==g.label){PK.miss++;bt.classList.remove('no');void bt.offsetWidth;bt.classList.add('no');setCap(undefined,'不是這一塊喔，想想看接在哪裡');return}
 Blockly.Events.disable();try{g.acts.forEach(i=>runInst(ALL[i]))}finally{Blockly.Events.enable()}
 await flush();
 const id=lastId(ALL[g.acts[0]]),b=id&&ws.getBlockById(id);
 if(b){const xy=b.getRelativeToSurfaceXY(),rx=b.getRootBlock().getRelativeToSurfaceXY().x,v=viewRect();centerTo(rx+v.width*.45,xy.y+v.height*.15);await flush();ring(b.getSvgRoot(),3);setTimeout(clearRings,900)}
 setCap('✔ 對了：'+esc(strip(autoSay(ALL[g.acts[0]]))),'');
 PK.k++;showPick();
});
function check(){
 const now=wsSig(),bag=wsBag();
 const same=now.length===answer.sig.length&&now.every((s,i)=>s===answer.sig[i]);
 const miss=[],extra=[];
 for(const[k,v]of Object.entries(answer.bag)){const d=v-(bag[k]||0);if(d>0)miss.push(d>1?k+' ×'+d:k)}
 for(const[k,v]of Object.entries(bag)){const d=v-(answer.bag[k]||0);if(d>0)extra.push(d>1?k+' ×'+d:k)}
 const el=$('#res');
 if(same){el.className='res show';el.innerHTML='<h4>🎉 完全正確！</h4>跟示範拼的一模一樣，可以到 App Inventor 照做了。<br><button class="cb" data-x>關閉</button>'}
 else if(!miss.length&&!extra.length){el.className='res show bad';el.innerHTML='<h4>積木都對了，但有地方接錯位置</h4>檢查每塊是不是接在正確的「則」或「為」裡面、順序有沒有對。<br><button class="cb" data-x>知道了</button>'}
 else{el.className='res show bad';el.innerHTML=`<h4>還沒完成</h4>${miss.length?'<b>還少：</b><ul>'+miss.slice(0,6).map(t=>'<li>'+esc(t)+'</li>').join('')+(miss.length>6?`<li>…還有 ${miss.length-6} 種</li>`:'')+'</ul>':''}${extra.length?'<b>多出來或選錯的：</b><ul>'+extra.slice(0,5).map(t=>'<li>'+esc(t)+'</li>').join('')+'</ul>':''}<button class="cb" data-x>繼續拼</button>`}
}
$('#res').addEventListener('click',e=>{if(e.target.closest('[data-x]'))hideRes()});
$('#try').onclick=()=>{if(mode==='try')openPage(pid,false);else enterTry()};
$('#check').onclick=check;

/* ============ 啟動 ============ */
renderPal();initBlockly();dReset();renderD();
window.addEventListener('resize',()=>{Blockly.svgResize(ws);clearRings()});
const start=Q.get('p');
NR.setSpeed(speed);sndUI(NR.status());
openPage(ORDER.includes(start)?start:ORDER[0],chainOn!=='all'&&(EMBED||Q.has('play')||!!chainOn)).then(()=>{if(chainOn==='all')setCap('🎧 全自動語音教學：按 <b>▶ 播放</b> 開始，從頭講到尾，中間不用再點。','建議戴耳機；可以隨時按暫停。')});
window.SIM={allLines,ALL,SEG,ORDER,openPage,autoSay,replayTo,get ws(){return ws}};
})();
