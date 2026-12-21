/* 居家小管家：App Inventor 模擬器
 * 一條「動作時間軸」從 B1-1 做到 F2-6；每一頁是其中一段，每一頁屬於一個畫面（Screen1～Screen5）。
 * 打開某一頁時，先瞬間重播「同一個畫面」前面所有動作，再用游標動畫示範這一頁的動作。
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
const STN={B:'B 站，開，主畫面開門',C:'C 站，喝，喝水記錄',D:'D 站，泡，泡麵計時器',E:'E 站，抽，今日小任務',F:'F 站，買，待買清單'};
const $=s=>document.querySelector(s);
const NR=window.Narrate||{say:()=>Object.assign(Promise.resolve(),{started:Promise.resolve()}),stop(){},setOn(){},setSpeed(){},status:()=>'unsupported',onChange(){},on:false};
const esc=s=>String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

/* ============ 教學頁 ============ */
const PAGEINFO={
 'B1-1':['B','新專案與 Screen1'],'B1-2':['B','標題與說明標籤'],'B1-3':['B','四個功能按鈕'],'B1-4':['B','新增 Screen2～Screen5'],
 'B2-1':['B','按鈕開啟另一畫面'],'B2-2':['B','複製成四個按鈕'],
 'C1-1':['C','Screen2 的標題與杯數'],'C1-2':['C','兩個按鈕與回主畫面'],'C1-3':['C','對話框與微型資料庫'],
 'C2-1':['C','杯數變數與回主畫面'],'C2-2':['C','程序 showCups：顯示杯數'],'C2-3':['C','打開時讀出杯數'],
 'C2-4':['C','喝一杯：加一、存檔、顯示'],'C2-5':['C','喝滿 8 杯跳提醒'],'C2-6':['C','歸零'],
 'D1-1':['D','Screen3 的標題與剩餘時間'],'D1-2':['D','開始、停止與回主畫面'],'D1-3':['D','計時器、音效、對話框'],
 'D2-1':['D','sec 變數與開始泡麵'],'D2-2':['D','每秒減一並顯示'],'D2-3':['D','時間到：停、震動、提醒'],'D2-4':['D','停止與回主畫面'],
 'E1-1':['E','Screen4 的畫面'],'E2-1':['E','任務清單變數'],'E2-2':['E','抽任務：隨機選一個'],
 'F1-1':['F','Screen5：輸入框與加入按鈕'],'F1-2':['F','清單顯示器與其他元件'],
 'F2-1':['F','購物清單變數與讀檔'],'F2-2':['F','程序：儲存待買項目'],'F2-3':['F','加入清單（一）：沒輸入就提醒'],
 'F2-4':['F','加入清單（二）：加入並清空'],'F2-5':['F','點一下就刪除'],'F2-6':['F','清空全部']
};
const ORDER=Object.keys(PAGEINFO);
const ALLSCR=['Screen1','Screen2','Screen3','Screen4','Screen5'];

/* ============ 設計師：元件與屬性 ============ */
const CT={
 Screen:{zh:'Screen',ic:'▣'},
 HorizontalArrangement:{zh:'水平配置',en:'HorizontalArrangement',ic:'▤',box:1},
 Label:{zh:'標籤',en:'Label',ic:'A'},
 Button:{zh:'按鈕',en:'Button',ic:'▭'},
 TextBox:{zh:'文字輸入盒',en:'TextBox',ic:'⌨'},
 ListView:{zh:'清單顯示器',en:'ListView',ic:'☰'},
 Notifier:{zh:'對話框',en:'Notifier',ic:'⚠',nv:1},
 Clock:{zh:'計時器',en:'Clock',ic:'⏱',nv:1},
 Sound:{zh:'音效',en:'Sound',ic:'🔊',nv:1},
 TinyDB:{zh:'微型資料庫',en:'TinyDB',ic:'🗄',nv:1}
};
const COLORS=['預設 Default','無 None','藍色 Blue','黑色 Black','紅色 Red','白色 White','灰色 Gray'];
const CSSC={'藍色 Blue':'#2f56b5','黑色 Black':'#111','紅色 Red':'#f44336','白色 White':'#fff','灰色 Gray':'#9e9e9e'};
const WIDTHS=['自動 Automatic','填滿 Fill parent','200 像素'];
const HEIGHTS=['自動 Automatic','填滿 Fill parent','30 像素','300 像素'];
const ALIGN=['左 Left : 1','居中 Center : 3','右 Right : 2'];
/* [屬性代號, 中文, 種類, 選項] */
const PROPS={
 Screen:[['AlignHorizontal','水平對齊','sel',ALIGN],['Title','標題','text']],
 HorizontalArrangement:[['AlignHorizontal','水平對齊','sel',ALIGN],['Height','高度','sel',HEIGHTS],['Width','寬度','sel',WIDTHS]],
 Label:[['FontBold','粗體','chk'],['FontSize','字體大小','text'],['Height','高度','sel',HEIGHTS],['Text','文字','text'],['TextColor','文字顏色','sel',COLORS],['Width','寬度','sel',WIDTHS]],
 Button:[['Enabled','啟用','chk'],['FontSize','字體大小','text'],['Height','高度','sel',HEIGHTS],['Text','文字','text'],['Width','寬度','sel',WIDTHS]],
 TextBox:[['Hint','提示','text'],['Text','文字','text'],['Width','寬度','sel',WIDTHS]],
 ListView:[['Height','高度','sel',HEIGHTS],['TextSize','文字大小','text'],['Width','寬度','sel',WIDTHS]],
 Notifier:[['NotifierLength','通知長度','sel',['長 Long','短 Short']]],
 Clock:[['TimerAlwaysFires','持續計時','chk'],['TimerEnabled','啟用計時','chk'],['TimerInterval','計時間隔','text']],
 Sound:[['MinimumInterval','最小間隔','text'],['Source','來源','sel',['無 None']]],
 TinyDB:[['Namespace','命名空間','text']]
};
function defaults(type,name){
 const d={AlignHorizontal:ALIGN[0],Height:HEIGHTS[0],Width:WIDTHS[0],FontSize:'14.0',FontBold:false,TextColor:'預設 Default',Enabled:true,
  TimerAlwaysFires:true,TimerEnabled:true,TimerInterval:'1000',NotifierLength:'長 Long',MinimumInterval:'500',Source:'無 None',Namespace:'TinyDB1',Hint:'',TextSize:'22'};
 if(type==='Screen')d.Title=name;
 if(type==='Label')d.Text=name+' 的文字';
 if(type==='Button')d.Text=name+' 的文字';
 if(type==='TextBox'){d.Text='';d.Hint='Hint for '+name}
 return d;
}
const PALETTE=[
 ['使用者介面',[['Button','按鈕','Button'],['','複選盒','CheckBox'],['Label','標籤','Label'],['ListView','清單顯示器','ListView'],['Notifier','對話框','Notifier'],['TextBox','文字輸入盒','TextBox']]],
 ['介面配置',[['HorizontalArrangement','水平配置','HorizontalArrangement'],['','垂直配置','VerticalArrangement']]],
 ['多媒體',[['','播放器','Player'],['Sound','音效','Sound']]],
 ['感測器',[['Clock','計時器','Clock'],['','加速度感測器','AccelerometerSensor']]],
 ['資料儲存',[['','檔案管理員','File'],['TinyDB','微型資料庫','TinyDB']]]
];

/* 每個畫面有自己的設計師狀態 */
let D,SCR='Screen1',SCRLIST=['Screen1'];
function dReset(scr){D={c:{[scr]:{name:scr,type:'Screen',parent:null,kids:[],p:defaults('Screen',scr)}},root:scr,sel:[scr],media:[]}}
function dAdd(type,parent,name){D.c[name]={name,type,parent,kids:[],p:defaults(type,name)};D.c[parent].kids.push(name);D.sel=[name]}
function dRename(o,n){const c=D.c[o];delete D.c[o];c.name=n;D.c[n]=c;c.kids.forEach(k=>D.c[k].parent=n);if(c.parent){const k=D.c[c.parent].kids;k[k.indexOf(o)]=n}D.sel=D.sel.map(x=>x===o?n:x)}

function renderPal(){
 $('#pal').innerHTML='<div class="ph">元件面板</div>'+PALETTE.map(([cat,items])=>`<div class="pcat"><b>${cat}</b>${items.map(([t,zh,en])=>`<div class="pit${t?'':' dim'}" ${t?`data-pal="${t}"`:''}><i>${t?CT[t].ic:'·'}</i>${zh} <small>${en}</small></div>`).join('')}</div>`).join('');
}
const wcss=p=>p.Width===WIDTHS[1]?' fill':'';
function vComp(n){
 const c=D.c[n],p=c.p,sel=D.sel.includes(n)?' sel':'';
 const w=p.Width===WIDTHS[2]?'width:66%;':'';
 if(c.type==='HorizontalArrangement'){
  return `<div class="vc v-ha${c.kids.length?'':' empty'}${wcss(p)}${sel}" data-v="${esc(n)}">${c.kids.map(vComp).join('')}</div>`;
 }
 if(c.type==='Label'){
  const fs=Math.max(10,Math.min(28,(parseFloat(p.FontSize)||14)));
  const h=p.Height===HEIGHTS[2]?'height:22px;':'';
  return `<span class="vc v-lb${sel}" data-v="${esc(n)}" style="${h}${w}color:${CSSC[p.TextColor]||'inherit'};font-size:${fs}px;font-weight:${p.FontBold?900:400}">${esc(p.Text)}</span>`;
 }
 if(c.type==='Button'){
  const fs=Math.max(10,Math.min(24,(parseFloat(p.FontSize)||14)));
  return `<div class="vc v-bt${wcss(p)}${sel}" data-v="${esc(n)}" style="${w}font-size:${fs}px;${p.Enabled?'':'opacity:.5;'}">${esc(p.Text)}</div>`;
 }
 if(c.type==='TextBox'){
  return `<div class="vc v-tx${wcss(p)}${sel}" data-v="${esc(n)}" style="${w}">${p.Text?esc(p.Text):`<span class="hint">${esc(p.Hint)}</span>`}</div>`;
 }
 if(c.type==='ListView'){
  const h=p.Height===HEIGHTS[3]?'height:170px;':p.Height===HEIGHTS[1]?'flex:1;':'';
  return `<div class="vc v-lv${wcss(p)}${sel}" data-v="${esc(n)}" style="${h}"><div>（清單顯示器）</div></div>`;
 }
 return '';
}
function renderD(){
 const s=D.c[D.root];
 $('#phone').innerHTML=`<div class="sb"></div><div class="tt vc${D.sel.includes(D.root)?' sel':''}" data-v="${esc(D.root)}">${esc(s.p.Title)}</div><div class="body${s.p.AlignHorizontal===ALIGN[1]?' center':''}" data-drop="${esc(D.root)}">${s.kids.filter(k=>!CT[D.c[k].type].nv).map(vComp).join('')}</div>`;
 const nv=Object.values(D.c).filter(c=>CT[c.type].nv);
 $('#nonvis').innerHTML=nv.length?'非可視元件：'+nv.map(c=>`<span data-v="${esc(c.name)}">${CT[c.type].ic} ${esc(c.name)}</span>`).join(''):'';
 const tn=(n,dep)=>{const c=D.c[n];return `<div class="tn${D.sel.includes(n)?' sel':''}" data-t="${esc(n)}" style="padding-left:${6+dep*16}px"><i>${CT[c.type].ic}</i>${esc(n)}</div>`+c.kids.map(k=>tn(k,dep+1)).join('')};
 $('#tree').innerHTML=tn(D.root,0);
 $('#scrBtn').textContent=SCR+' ▾';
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
  return `<div class="prow" data-p="${k}"><div class="pn">${zh} <small>${k}</small></div><div class="pv${kind==='chk'?' chk':''}">${val}</div></div>`;
 }).join('');
}

/* ============ 程式設計：積木定義（照 App Inventor 的顏色） ============ */
const COL={ctl:'#B18E35',logic:'#77AB41',math:'#3F71B5',text:'#B32D5E',list:'#5B9BD5',vari:'#D05F2D',proc:'#7C5385',ev:'#B18E35',set:'#266643',get:'#439970',call:'#7C5385'};
const VARS=['杯數','sec','任務清單','購物清單'];
const PROCS=['showCups','儲存待買項目'];
const SCOMPS={
 Screen1:['Screen1','btn喝水','btn泡麵','btn小任務','btn待買清單'],
 Screen2:['Screen2','lbl喝水杯數','btn喝水','btn歸零','btn主畫面','Notifier1','TinyDB1'],
 Screen3:['Screen3','lbl剩餘時間','btn開始泡麵','btn停止','btn主畫面','Clock1','Notifier1','Sound1'],
 Screen4:['Screen4','btn抽任務','btn主畫面','Notifier1'],
 Screen5:['Screen5','txt輸入項目','btn加入清單','lv待買清單','btn清空','btn主畫面','Notifier1','TinyDB1']
};
const typeOfComp=n=>/^Screen/.test(n)?'Screen':/^lbl/.test(n)?'Label':/^btn/.test(n)?'Button':/^txt/.test(n)?'TextBox':/^lv/.test(n)?'ListView':n.replace(/\d+$/,'');
const COMPS={};Object.values(SCOMPS).flat().forEach(n=>{const t=typeOfComp(n);(COMPS[t]=COMPS[t]||[]);if(!COMPS[t].includes(n))COMPS[t].push(n)});
const BPROPS={Label:['文字'],Button:['文字','啟用'],Clock:['啟用計時'],TextBox:['文字'],ListView:['元素']};
const GETS={TextBox:['文字'],ListView:['選中項索引']};
const EVN={Screen:'初始化',Button:'被點選',Clock:'計時',ListView:'選擇完成'};
/* 元件方法：[型態, 代號, 中文, 有無回傳, [[輸入名, 標籤]...]] */
const METHODS=[
 ['TinyDB','get','取得數值',1,[['TAG','標籤'],['DEF','無標籤時之回傳值']]],
 ['TinyDB','store','儲存數值',0,[['TAG','標籤'],['VAL','儲存值']]],
 ['Notifier','alert','顯示警告訊息',0,[['MSG','通知']]],
 ['Sound','vibrate','震動',0,[['MS','毫秒數']]]
];
const ctypeOf=comp=>typeOfComp(comp);
const opts=a=>()=>a.map(x=>[x,x]);
const varOpts=()=>[['　','_'],...VARS.map(v=>['全域 '+v,v])];
const RIGHT=(Blockly.inputs&&Blockly.inputs.Align&&Blockly.inputs.Align.RIGHT)||Blockly.ALIGN_RIGHT;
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
 B.ai_if={init(){this.appendValueInput('COND').appendField('如果');this.appendStatementInput('DO').appendField('則');this.setPreviousStatement(true);this.setNextStatement(true);this.setColour(COL.ctl)}};
 B.ai_ifelse={init(){this.appendValueInput('COND').appendField('如果');this.appendStatementInput('DO').appendField('則');this.appendStatementInput('ELSE').appendField('否則');this.setPreviousStatement(true);this.setNextStatement(true);this.setColour(COL.ctl)}};
 B.ai_open={init(){this.appendValueInput('NAME').appendField('開啟另一畫面　畫面名稱');this.setPreviousStatement(true);this.setNextStatement(true);this.setColour(COL.ctl)}};
 B.ai_close={init(){this.appendDummyInput().appendField('關閉畫面');this.setPreviousStatement(true);this.setNextStatement(true);this.setColour(COL.ctl)}};
 B.ai_isempty={init(){this.appendValueInput('V').appendField('是否為空');this.setOutput(true);this.setColour(COL.text)}};
 B.ai_list_empty={init(){this.appendDummyInput().appendField('建立空清單');this.setOutput(true);this.setColour(COL.list)}};
 B.ai_list_add={init(){this.appendValueInput('LIST').setAlign(RIGHT).appendField('增加清單項目　清單');this.appendValueInput('ITEM').setAlign(RIGHT).appendField('項目');this.setInputsInline(false);this.setPreviousStatement(true);this.setNextStatement(true);this.setColour(COL.list)}};
 B.ai_list_remove={init(){this.appendValueInput('LIST').setAlign(RIGHT).appendField('刪除清單');this.appendValueInput('INDEX').setAlign(RIGHT).appendField('中的第');this.appendDummyInput().setAlign(RIGHT).appendField('個項目');this.setInputsInline(false);this.setPreviousStatement(true);this.setNextStatement(true);this.setColour(COL.list)}};
 B.ai_list_pick={init(){this.appendValueInput('LIST').appendField('隨機選取清單項目　清單');this.setOutput(true);this.setColour(COL.list)}};
 const multi=(label,col)=>({init(){this.n=2;this.setOutput(true);this.setColour(col);this.setInputsInline(false);this.upd()},
  upd(){let i=0;while(this.getInput('ADD'+i)){this.removeInput('ADD'+i);i++}for(let k=0;k<this.n;k++){const inp=this.appendValueInput('ADD'+k);if(k===0)inp.appendField(label)}},
  saveExtraState(){return{n:this.n}},loadExtraState(s){this.n=(s&&s.n)||2;this.upd()}});
 B.ai_join=multi('合併文字',COL.text);
 B.ai_list_make=multi('建立清單',COL.list);
 B.ai_proc_def={init(){this.appendDummyInput().appendField('定義程序').appendField(new Blockly.FieldTextInput('procedure'),'NAME');this.appendStatementInput('DO').appendField('執行');this.setColour(COL.proc)}};
 B.ai_proc_call={init(){this.appendDummyInput().appendField('呼叫').appendField(new Blockly.FieldDropdown(opts(PROCS)),'PROC');this.setPreviousStatement(true);this.setNextStatement(true);this.setColour(COL.proc)}};
 for(const t of Object.keys(COMPS)){
  if(EVN[t])B['ai_ev_'+t]={init(){this.appendDummyInput().appendField('當').appendField(new Blockly.FieldDropdown(opts(COMPS[t])),'COMP').appendField('.'+EVN[t]);this.appendStatementInput('DO').appendField('執行');this.setColour(COL.ev)}};
  if(BPROPS[t])B['ai_set_'+t]={init(){this.appendValueInput('VALUE').appendField('設').appendField(new Blockly.FieldDropdown(opts(COMPS[t])),'COMP').appendField('.').appendField(new Blockly.FieldDropdown(opts(BPROPS[t])),'PROP').appendField('為');this.setPreviousStatement(true);this.setNextStatement(true);this.setColour(COL.set)}};
  if(GETS[t])B['ai_get_'+t]={init(){this.appendDummyInput().appendField(new Blockly.FieldDropdown(opts(COMPS[t])),'COMP').appendField('.').appendField(new Blockly.FieldDropdown(opts(GETS[t])),'PROP');this.setOutput(true);this.setColour(COL.get)}};
 }
 for(const[t,code,zh,out,ins] of METHODS){
  B['ai_m_'+t+'_'+code]={init(){
   this.appendDummyInput().appendField('呼叫').appendField(new Blockly.FieldDropdown(opts(COMPS[t])),'COMP').appendField('.'+zh);
   ins.forEach(([nm,lb])=>this.appendValueInput(nm).setAlign(RIGHT).appendField(lb));
   this.setInputsInline(false);
   if(out)this.setOutput(true);else{this.setPreviousStatement(true);this.setNextStatement(true)}
   this.setColour(COL.call)}};
 }
}
function toolboxDef(scr){
 const b=(type,fields,extra)=>({kind:'block',type,...(fields?{fields}:{}),...(extra?{extraState:extra}:{})});
 const cats=[
  {kind:'category',name:'控制',colour:COL.ctl,contents:[b('ai_if'),b('ai_ifelse'),b('ai_open'),b('ai_close')]},
  {kind:'category',name:'邏輯',colour:COL.logic,contents:[b('ai_bool',{BOOL:'真'}),b('ai_bool',{BOOL:'假'})]},
  {kind:'category',name:'數學',colour:COL.math,contents:[b('ai_num'),b('ai_compare'),b('ai_arith',{OP:'+'}),b('ai_arith',{OP:'−'})]},
  {kind:'category',name:'文本',colour:COL.text,contents:[b('ai_text'),b('ai_join',null,{n:2}),b('ai_join',null,{n:3}),b('ai_isempty')]},
  {kind:'category',name:'清單',colour:COL.list,contents:[b('ai_list_empty'),b('ai_list_make',null,{n:2}),b('ai_list_make',null,{n:5}),b('ai_list_add'),b('ai_list_remove'),b('ai_list_pick')]},
  {kind:'category',name:'變數',colour:COL.vari,contents:[b('ai_decl'),b('ai_get'),b('ai_set')]},
  {kind:'category',name:'程序',colour:COL.proc,contents:[b('ai_proc_def'),...(scr==='Screen2'?[b('ai_proc_call',{PROC:'showCups'})]:scr==='Screen5'?[b('ai_proc_call',{PROC:'儲存待買項目'})]:[])]},
  {kind:'sep'}
 ];
 for(const n of SCOMPS[scr]){
  const t=ctypeOf(n),cs=[];
  if(EVN[t])cs.push(b('ai_ev_'+t,{COMP:n}));
  METHODS.filter(m=>m[0]===t).forEach(m=>cs.push(b('ai_m_'+t+'_'+m[1],{COMP:n})));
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
 ws=Blockly.inject('bw',{toolbox:MOB?undefined:toolboxDef('Screen1'),theme,renderer:'geras',media:'../../vendor/blockly/media/',sounds:false,trashcan:!MOB,
  zoom:{controls:true,wheel:false,pinch:true,startScale:MOB?.66:.8,maxScale:1.6,minScale:.25},
  move:{scrollbars:true,drag:true,wheel:true},grid:{spacing:24,length:2,colour:'#e6e6e6',snap:false}});
}

/* 積木說明文字（字幕用） */
function descOf(type,f,extra){
 f=f||{};
 if(type.startsWith('ai_ev_'))return `當 ${f.COMP}.${EVN[type.slice(6)]}`;
 if(type.startsWith('ai_set_'))return `設 ${f.COMP}.${f.PROP} 為`;
 if(type.startsWith('ai_get_'))return `${f.COMP}.${f.PROP}`;
 if(type.startsWith('ai_m_')){const m=METHODS.find(x=>'ai_m_'+x[0]+'_'+x[1]===type);return `呼叫 ${f.COMP}.${m[2]}`}
 return ({ai_decl:`初始化全域變數 ${f.NAME||''}`,ai_get:`取得 全域 ${f.VAR||''}`,ai_set:`設置 全域 ${f.VAR||''} 為`,ai_num:`數字 ${f.NUM}`,ai_text:`文字 “${f.TEXT||''}”`,ai_bool:f.BOOL||'真',
  ai_compare:`比較 ${f.OP||'='}`,ai_arith:`${f.OP||'+'}`,ai_if:'如果 則',ai_ifelse:'如果 則 否則',ai_open:'開啟另一畫面',ai_close:'關閉畫面',ai_isempty:'是否為空',
  ai_list_empty:'建立空清單',ai_list_add:'增加清單項目',ai_list_remove:'刪除清單項目',ai_list_pick:'隨機選取清單項目',
  ai_join:`合併文字（${(extra&&extra.n)||2} 格）`,ai_list_make:`建立清單（${(extra&&extra.n)||2} 格）`,ai_proc_def:`定義程序 ${f.NAME||''}`,ai_proc_call:`呼叫 ${f.PROC||''}`})[type]||type;
}
const blockFields=b=>{const o={};b.inputList.forEach(i=>i.fieldRow.forEach(fl=>{if(fl.name)o[fl.name]=fl.getValue()}));return o};
const descB=b=>descOf(b.type,blockFields(b),b.n?{n:b.n}:null);
const CATS={ai_decl:'變數',ai_get:'變數',ai_set:'變數',ai_num:'數學',ai_compare:'數學',ai_arith:'數學',ai_text:'文本',ai_join:'文本',ai_isempty:'文本',ai_bool:'邏輯',ai_if:'控制',ai_ifelse:'控制',ai_open:'控制',ai_close:'控制',
 ai_list_empty:'清單',ai_list_make:'清單',ai_list_add:'清單',ai_list_remove:'清單',ai_list_pick:'清單',ai_proc_def:'程序',ai_proc_call:'程序'};
const catOf=s=>s.type.match(/^ai_(ev|set|get|m)_/)?s.fields.COMP:CATS[s.type];

/* ============ 動作時間軸 ============ */
const ALL=[];let CURP=null,CURS='Screen1';
const page=(id,tab,scr)=>{CURP=id;CURS=scr;ALL.push({k:'page',p:id,tab,scr})};
const A=o=>{o.p=CURP;o.scr=CURS;ALL.push(o);return o};
/* 設計師動作 */
const sel=(c,say)=>A({k:'sel',c,say});
const prop=(c,pr,v,o={})=>A({k:'prop',c,pr,v,...o});
const add=(t,into,name,o={})=>A({k:'add',t,into,name,...o});
const ren=(c,to,o={})=>A({k:'ren',c,to,...o});
const multi=(cs,say)=>A({k:'multi',cs,say});
const look=(c,pr,say)=>A({k:'look',c,pr,say});
const tab=(v,say)=>A({k:'tab',v,say});
const addscr=(name,o={})=>A({k:'addscr',name,...o});
const goscr=(name,say)=>A({k:'scr',name,say});
/* 積木動作 */
const S=(type,id,fields,extra)=>({type,id,...(fields?{fields}:{}),...(extra?{extra}:{})});
const blk=(s,to,o={})=>A({k:'blk',s,to,...o});
const dup=(src,from,toPre,to,set,o={})=>A({k:'dup',src,ren:[from,toPre],to,set,...o});
const IN=(id,inp)=>({in:[id,inp]}),NX=id=>({next:id}),XY=(x,y)=>({xy:[x,y]});
/* 常用：加元件後改名 */
const addRen=(t,into,tmp,name,o={})=>{add(t,into,tmp,{say:o.say,fast:o.fast});ren(tmp,name,{say:o.rsay,fast:o.fast})};
/* 回主畫面按鈕：當 btn主畫面.被點選 → 關閉畫面 */
const homeBlk=(pre,x,y,o={})=>{blk(S('ai_ev_Button',pre+'ev',{COMP:'btn主畫面'}),XY(x,y),{say:o.say||'點 <b>btn主畫面</b>，拖出 <b>當 btn主畫面.被點選</b>'});blk(S('ai_close',pre+'cl'),IN(pre+'ev','DO'),{say:'「控制」拖出 <b>關閉畫面</b>：回到上一個畫面（主畫面）'})};

/* --- B 開：Screen1 主畫面 --- */
page('B1-1','designer','Screen1');
sel('Screen1','新專案 <b>HomeHelper</b> 建好後，點右邊「元件」裡的 <b>Screen1</b>');
prop('Screen1','Title','居家小管家',{say:'<b>標題 Title</b> 改成「居家小管家」'});
prop('Screen1','AlignHorizontal',ALIGN[1],{say:'<b>水平對齊</b> 選「居中」，元件都排在中間'});

page('B1-2','designer','Screen1');
addRen('Label','Screen1','標籤1','lblApp',{say:'拖一個 <b>標籤</b> 到手機上',rsay:'按 <b>重新命名</b>，改成 <b>lblApp</b>（lbl＝標籤）'});
prop('lblApp','Text','居家小管家',{say:'<b>文字</b>：居家小管家'});
prop('lblApp','FontSize','24',{say:'<b>字體大小</b>：24'});
prop('lblApp','FontBold',true,{say:'勾選 <b>粗體</b>'});
addRen('Label','Screen1','標籤2','lblSub',{say:'再拖一個標籤',rsay:'改名 <b>lblSub</b>'});
prop('lblSub','Text','請選擇功能',{say:'<b>文字</b>：請選擇功能'});
addRen('Label','Screen1','標籤3','gap0',{say:'再拖一個標籤當「空白間隔」',rsay:'改名 <b>gap0</b>（gap＝空隙）'});
prop('gap0','Text','',{say:'<b>文字</b> 清空'});
prop('gap0','Height',HEIGHTS[2],{say:'<b>高度</b>：30 像素，撐出一段空白'});

page('B1-3','designer','Screen1');
[['btn喝水','喝水記錄'],['btn泡麵','泡麵計時器'],['btn小任務','今日小任務'],['btn待買清單','待買清單']].forEach(([n,t],i)=>{
 addRen('Button','Screen1','按鈕'+(i+1),n,{fast:i>0,say:i===0?'拖一個 <b>按鈕</b> 到 gap0 下面':i===1?'再拖三個按鈕，一樣改名、改文字':undefined,rsay:i===0?'改名 <b>btn喝水</b>（btn＝按鈕）':undefined});
 prop(n,'Text',t,{fast:i>0,say:i===0?'<b>文字</b>：喝水記錄':undefined});
});
const MB=['btn喝水','btn泡麵','btn小任務','btn待買清單'];
multi(MB,'按住 <b>Ctrl</b>（Mac 用 Cmd）把四個按鈕都選起來');
prop(MB,'Width',WIDTHS[2],{say:'<b>寬度</b>：200 像素，四個一樣寬比較整齊'});

page('B1-4','designer','Screen1');
[2,3,4,5].forEach(n=>addscr('Screen'+n,{fast:n>3,say:n===2?'上方按 <b>新增螢幕</b>，名稱用預設的 <b>Screen2</b>':n===3?'再新增 Screen3、Screen4、Screen5（名稱不要改）':undefined}));

page('B2-1','blocks','Screen1');
tab('blocks','右上角切到 <b>程式設計</b>');
blk(S('ai_ev_Button','o1:ev',{COMP:'btn喝水'}),XY(20,20),{say:'點左邊 <b>btn喝水</b>，拖出 <b>當 btn喝水.被點選</b>'});
blk(S('ai_open','o1:op'),IN('o1:ev','DO'),{say:'「控制」拖出 <b>開啟另一畫面 畫面名稱</b>，放進「執行」'});
blk(S('ai_text','o1:t',{TEXT:'Screen2'}),IN('o1:op','NAME'),{say:'「文本」拖出 “ ”，打 <b>Screen2</b>（大小寫要一樣）'});

page('B2-2','blocks','Screen1');
[['btn泡麵','Screen3'],['btn小任務','Screen4'],['btn待買清單','Screen5']].forEach(([b,s],i)=>{const n=i+2;
 dup('o1:ev','o1:','o'+n+':',XY(20,20+(n-1)*90),{['o'+n+':ev']:{COMP:b},['o'+n+':t']:{TEXT:s}},{fast:i>0,say:i===0?'右鍵 <b>複製程式方塊</b>，改兩處：按鈕改 <b>btn泡麵</b>、畫面改 <b>Screen3</b>':`${b} → ${s}：一樣改兩處`});
});

/* --- C 喝：Screen2 喝水記錄 --- */
const titleLbl=(scr,txt)=>{
 addRen('Label',scr,'標籤1','lblTitle',{say:'拖一個 <b>標籤</b>',rsay:'改名 <b>lblTitle</b>'});
 prop('lblTitle','Text',txt,{say:`<b>文字</b>：${txt}`});
 prop('lblTitle','FontSize','20',{fast:1,say:'字體 20、粗體、藍色'});prop('lblTitle','FontBold',true,{fast:1});prop('lblTitle','TextColor','藍色 Blue',{fast:1});
};
page('C1-1','designer','Screen2');
goscr('Screen2','上方畫面清單切到 <b>Screen2</b>（每個畫面有自己的設計師和程式）');
prop('Screen2','Title','喝水記錄',{say:'Screen2 的 <b>標題</b>：喝水記錄'});
prop('Screen2','AlignHorizontal',ALIGN[1],{say:'<b>水平對齊</b>：居中'});
titleLbl('Screen2','喝水記錄');
addRen('Label','Screen2','標籤2','lbl喝水杯數',{say:'再拖一個標籤，用來顯示杯數',rsay:'改名 <b>lbl喝水杯數</b>（程式會改它）'});
prop('lbl喝水杯數','Text','今天喝了 0 杯水',{say:'<b>文字</b>：今天喝了 0 杯水'});
prop('lbl喝水杯數','FontSize','18',{say:'<b>字體大小</b>：18'});

page('C1-2','designer','Screen2');
addRen('HorizontalArrangement','Screen2','水平配置1','haWater',{say:'「介面配置」拖 <b>水平配置</b>',rsay:'改名 <b>haWater</b>（ha＝水平配置）'});
prop('haWater','Width',WIDTHS[1],{say:'<b>寬度</b>：填滿'});
addRen('Button','haWater','按鈕1','btn喝水',{say:'拖一個 <b>按鈕</b> 放進 haWater 裡',rsay:'改名 <b>btn喝水</b>'});
prop('btn喝水','Text','喝了一杯',{say:'<b>文字</b>：喝了一杯'});
addRen('Button','haWater','按鈕2','btn歸零',{say:'再拖一個按鈕放進 haWater',rsay:'改名 <b>btn歸零</b>'});
prop('btn歸零','Text','歸零',{say:'<b>文字</b>：歸零'});
multi(['btn喝水','btn歸零'],'兩個按鈕一起選');
prop(['btn喝水','btn歸零'],'Width',WIDTHS[1],{say:'<b>寬度</b>：填滿，兩個平分一整排'});
addRen('Label','Screen2','標籤3','gap1',{say:'拖一個標籤當間隔',rsay:'改名 <b>gap1</b>'});
prop('gap1','Text','',{fast:1,say:'文字清空、高度 30 像素'});prop('gap1','Height',HEIGHTS[2],{fast:1});
addRen('Button','Screen2','按鈕3','btn主畫面',{say:'最下面拖一個按鈕',rsay:'改名 <b>btn主畫面</b>'});
prop('btn主畫面','Text','回主畫面',{say:'<b>文字</b>：回主畫面'});

page('C1-3','designer','Screen2');
add('Notifier','Screen2','Notifier1',{say:'「使用者介面」拖 <b>對話框 Notifier</b>：用來跳出提醒，會放在「非可視元件」'});
add('TinyDB','Screen2','TinyDB1',{say:'「資料儲存」拖 <b>微型資料庫 TinyDB</b>：把杯數存在手機裡，關掉 App 也不會不見'});
look('TinyDB1','Namespace','<b>命名空間</b> 用預設的 TinyDB1，不用改');

page('C2-1','blocks','Screen2');
tab('blocks','切到 <b>程式設計</b>（現在是 Screen2 的積木）');
blk(S('ai_decl','w:d',{NAME:'杯數'}),XY(20,20),{say:'「變數」拖出 <b>初始化全域變數</b>，名稱打「杯數」'});
blk(S('ai_num','w:dv',{NUM:'0'}),IN('w:d','VALUE'),{say:'接上數字 <b>0</b>'});
homeBlk('w:h',380,20);

page('C2-2','blocks','Screen2');
blk(S('ai_proc_def','w:p',{NAME:'showCups'}),XY(20,330),{say:'「程序」拖出 <b>定義程序</b>，名稱打 <b>showCups</b>（顯示杯數）'});
blk(S('ai_set_Label','w:ps',{COMP:'lbl喝水杯數',PROP:'文字'}),IN('w:p','DO'),{say:'點 lbl喝水杯數，拖出 <b>設 lbl喝水杯數.文字 為</b>'});
blk(S('ai_join','w:pj',null,{n:3}),IN('w:ps','VALUE'),{say:'「文本」拖出 <b>合併文字</b>（三格版；真的 App Inventor 要點藍色齒輪多加一格）'});
blk(S('ai_text','w:pj0',{TEXT:'今天喝了 '}),IN('w:pj','ADD0'),{say:'第 1 格：“今天喝了 ”'});
blk(S('ai_get','w:pj1',{VAR:'杯數'}),IN('w:pj','ADD1'),{say:'第 2 格：<b>取得 全域 杯數</b>'});
blk(S('ai_text','w:pj2',{TEXT:' 杯水'}),IN('w:pj','ADD2'),{say:'第 3 格：“ 杯水”'});

page('C2-3','blocks','Screen2');
blk(S('ai_ev_Screen','w:i',{COMP:'Screen2'}),XY(20,140),{say:'點 <b>Screen2</b>，拖出 <b>當 Screen2.初始化</b>（打開這個畫面時執行一次）'});
blk(S('ai_set','w:is',{VAR:'杯數'}),IN('w:i','DO'),{say:'<b>設置 全域 杯數 為</b>'});
blk(S('ai_m_TinyDB_get','w:ig',{COMP:'TinyDB1'}),IN('w:is','VALUE'),{say:'點 TinyDB1，拖出 <b>呼叫 TinyDB1.取得數值</b>'});
blk(S('ai_text','w:igt',{TEXT:'cups'}),IN('w:ig','TAG'),{say:'<b>標籤</b>：“cups”（像抽屜的名字）'});
blk(S('ai_num','w:igd',{NUM:'0'}),IN('w:ig','DEF'),{say:'<b>無標籤時之回傳值</b>：0（第一次打開還沒存過）'});
blk(S('ai_proc_call','w:ic',{PROC:'showCups'}),NX('w:is'),{say:'「程序」拖出 <b>呼叫 showCups</b>，把杯數顯示出來'});

page('C2-4','blocks','Screen2');
blk(S('ai_ev_Button','w:a',{COMP:'btn喝水'}),XY(660,20),{say:'點 <b>btn喝水</b>，拖出 <b>當 btn喝水.被點選</b>'});
blk(S('ai_set','w:as',{VAR:'杯數'}),IN('w:a','DO'),{say:'<b>設置 全域 杯數 為</b>'});
blk(S('ai_arith','w:aa',{OP:'+'}),IN('w:as','VALUE'),{say:'「數學」拖出 <b>+</b>'});
blk(S('ai_get','w:aag',{VAR:'杯數'}),IN('w:aa','A'),{say:'左邊 <b>取得 全域 杯數</b>'});
blk(S('ai_num','w:aan',{NUM:'1'}),IN('w:aa','B'),{say:'右邊 <b>1</b>'});
blk(S('ai_m_TinyDB_store','w:ast',{COMP:'TinyDB1'}),NX('w:as'),{say:'點 TinyDB1，拖出 <b>呼叫 TinyDB1.儲存數值</b>'});
blk(S('ai_text','w:astt',{TEXT:'cups'}),IN('w:ast','TAG'),{say:'<b>標籤</b>：“cups”（要跟讀的時候一模一樣）'});
blk(S('ai_get','w:astv',{VAR:'杯數'}),IN('w:ast','VAL'),{say:'<b>儲存值</b>：取得 全域 杯數'});
blk(S('ai_proc_call','w:ac',{PROC:'showCups'}),NX('w:ast'),{say:'<b>呼叫 showCups</b>：更新畫面'});

page('C2-5','blocks','Screen2');
blk(S('ai_if','w:af'),NX('w:ac'),{say:'「控制」拖出 <b>如果 則</b>，接在最下面'});
blk(S('ai_compare','w:afc',{OP:'='}),IN('w:af','COND'),{say:'條件用 <b>=</b>'});
blk(S('ai_get','w:afg',{VAR:'杯數'}),IN('w:afc','A'),{say:'左邊 <b>取得 全域 杯數</b>'});
blk(S('ai_num','w:afn',{NUM:'8'}),IN('w:afc','B'),{say:'右邊 <b>8</b>'});
blk(S('ai_m_Notifier_alert','w:afm',{COMP:'Notifier1'}),IN('w:af','DO'),{say:'點 Notifier1，拖出 <b>呼叫 Notifier1.顯示警告訊息</b>'});
blk(S('ai_text','w:afmt',{TEXT:'今天的喝水目標達成！'}),IN('w:afm','MSG'),{say:'<b>通知</b>：“今天的喝水目標達成！”'});

page('C2-6','blocks','Screen2');
blk(S('ai_ev_Button','w:z',{COMP:'btn歸零'}),XY(660,440),{say:'點 <b>btn歸零</b>，拖出 <b>當 btn歸零.被點選</b>'});
blk(S('ai_set','w:zs',{VAR:'杯數'}),IN('w:z','DO'),{say:'<b>設置 全域 杯數 為</b>'});
blk(S('ai_num','w:zsv',{NUM:'0'}),IN('w:zs','VALUE'),{say:'<b>0</b>'});
dup('w:ast','w:ast','w:zst',NX('w:zs'),null,{say:'把「呼叫 TinyDB1.儲存數值」<b>複製</b>一份接上：歸零也要存檔'});
blk(S('ai_proc_call','w:zc',{PROC:'showCups'}),NX('w:zst'),{say:'<b>呼叫 showCups</b>'});

/* --- D 泡：Screen3 泡麵計時器 --- */
page('D1-1','designer','Screen3');
goscr('Screen3','上方畫面清單切到 <b>Screen3</b>');
prop('Screen3','Title','泡麵計時器',{say:'<b>標題</b>：泡麵計時器'});
prop('Screen3','AlignHorizontal',ALIGN[1],{say:'<b>水平對齊</b>：居中'});
titleLbl('Screen3','泡麵計時器');
addRen('Label','Screen3','標籤2','lbl剩餘時間',{say:'再拖一個標籤顯示倒數',rsay:'改名 <b>lbl剩餘時間</b>'});
prop('lbl剩餘時間','Text','還剩 180 秒',{say:'<b>文字</b>：還剩 180 秒'});
prop('lbl剩餘時間','FontSize','28',{say:'字體 28、粗體，大大的看得清楚'});prop('lbl剩餘時間','FontBold',true,{fast:1});

page('D1-2','designer','Screen3');
addRen('HorizontalArrangement','Screen3','水平配置1','haNoodle',{say:'拖 <b>水平配置</b>',rsay:'改名 <b>haNoodle</b>'});
prop('haNoodle','Width',WIDTHS[1],{say:'<b>寬度</b>：填滿'});
addRen('Button','haNoodle','按鈕1','btn開始泡麵',{say:'放一個按鈕進去',rsay:'改名 <b>btn開始泡麵</b>'});
prop('btn開始泡麵','Text','開始泡麵',{say:'<b>文字</b>：開始泡麵'});
addRen('Button','haNoodle','按鈕2','btn停止',{say:'再放一個按鈕',rsay:'改名 <b>btn停止</b>'});
prop('btn停止','Text','停止',{say:'<b>文字</b>：停止'});
multi(['btn開始泡麵','btn停止'],'兩個按鈕一起選');
prop(['btn開始泡麵','btn停止'],'Width',WIDTHS[1],{say:'<b>寬度</b>：填滿'});
addRen('Label','Screen3','標籤3','gap1',{fast:1,say:'跟 Screen2 一樣：gap1（空白、高 30）'});
prop('gap1','Text','',{fast:1});prop('gap1','Height',HEIGHTS[2],{fast:1});
addRen('Button','Screen3','按鈕3','btn主畫面',{fast:1,say:'btn主畫面（文字：回主畫面）'});prop('btn主畫面','Text','回主畫面',{fast:1});

page('D1-3','designer','Screen3');
add('Notifier','Screen3','Notifier1',{say:'拖 <b>對話框 Notifier</b>'});
add('Clock','Screen3','Clock1',{say:'「感測器」拖 <b>計時器 Clock</b>'});
look('Clock1','TimerInterval','<b>計時間隔</b> 1000 毫秒＝1 秒，不用改');
prop('Clock1','TimerEnabled',false,{say:'<b>啟用計時</b> 取消勾選：按「開始泡麵」才開始倒數'});
add('Sound','Screen3','Sound1',{say:'「多媒體」拖 <b>音效 Sound</b>：時間到讓手機震動'});

page('D2-1','blocks','Screen3');
tab('blocks','切到 <b>程式設計</b>');
blk(S('ai_decl','n:d',{NAME:'sec'}),XY(20,20),{say:'<b>初始化全域變數</b>，名稱打「sec」（秒）'});
blk(S('ai_num','n:dv',{NUM:'180'}),IN('n:d','VALUE'),{say:'接上 <b>180</b>（3 分鐘）'});
blk(S('ai_ev_Button','n:s',{COMP:'btn開始泡麵'}),XY(20,110),{say:'點 <b>btn開始泡麵</b>，拖出 <b>當 btn開始泡麵.被點選</b>'});
blk(S('ai_set','n:ss',{VAR:'sec'}),IN('n:s','DO'),{say:'<b>設置 全域 sec 為 180</b>：每次開始都從 180 秒算'});
blk(S('ai_num','n:ssv',{NUM:'180'}),IN('n:ss','VALUE'));
blk(S('ai_set_Label','n:sl',{COMP:'lbl剩餘時間',PROP:'文字'}),NX('n:ss'),{say:'<b>設 lbl剩餘時間.文字 為</b>'});
blk(S('ai_join','n:slj',null,{n:3}),IN('n:sl','VALUE'),{say:'<b>合併文字</b>（三格）'});
blk(S('ai_text','n:slj0',{TEXT:'還剩 '}),IN('n:slj','ADD0'),{say:'“還剩 ”'});
blk(S('ai_get','n:slj1',{VAR:'sec'}),IN('n:slj','ADD1'),{say:'<b>取得 全域 sec</b>'});
blk(S('ai_text','n:slj2',{TEXT:' 秒'}),IN('n:slj','ADD2'),{say:'“ 秒”'});
blk(S('ai_set_Clock','n:sc',{COMP:'Clock1',PROP:'啟用計時'}),NX('n:sl'),{say:'點 Clock1，拖出 <b>設 Clock1.啟用計時 為</b>'});
blk(S('ai_bool','n:scv',{BOOL:'真'}),IN('n:sc','VALUE'),{say:'<b>真</b>：開始倒數'});

page('D2-2','blocks','Screen3');
blk(S('ai_ev_Clock','n:t',{COMP:'Clock1'}),XY(620,20),{say:'點 <b>Clock1</b>，拖出 <b>當 Clock1.計時</b>（每 1 秒執行一次）'});
blk(S('ai_set','n:ts',{VAR:'sec'}),IN('n:t','DO'),{say:'<b>設置 全域 sec 為</b>'});
blk(S('ai_arith','n:tm',{OP:'−'}),IN('n:ts','VALUE'),{say:'「數學」拖出 <b>−</b>'});
blk(S('ai_get','n:tmg',{VAR:'sec'}),IN('n:tm','A'),{say:'左邊 <b>取得 全域 sec</b>'});
blk(S('ai_num','n:tmn',{NUM:'1'}),IN('n:tm','B'),{say:'右邊 <b>1</b>'});
dup('n:sl','n:sl','n:tl',NX('n:ts'),null,{say:'把「設 lbl剩餘時間.文字 為 合併文字…」<b>複製</b>一份接上'});

page('D2-3','blocks','Screen3');
blk(S('ai_if','n:tf'),NX('n:tl'),{say:'接 <b>如果 則</b>'});
blk(S('ai_compare','n:tfc',{OP:'≤'}),IN('n:tf','COND'),{say:'拖出 = 積木，<b>下拉改成 ≤</b>'});
blk(S('ai_get','n:tfg',{VAR:'sec'}),IN('n:tfc','A'),{say:'左邊 <b>sec</b>'});
blk(S('ai_num','n:tfn',{NUM:'0'}),IN('n:tfc','B'),{say:'右邊 <b>0</b>'});
blk(S('ai_set_Clock','n:tfo',{COMP:'Clock1',PROP:'啟用計時'}),IN('n:tf','DO'),{say:'則：<b>設 Clock1.啟用計時 為</b>'});
blk(S('ai_bool','n:tfov',{BOOL:'假'}),IN('n:tfo','VALUE'),{say:'<b>假</b>：停止倒數'});
blk(S('ai_m_Sound_vibrate','n:tfv',{COMP:'Sound1'}),NX('n:tfo'),{say:'點 Sound1，拖出 <b>呼叫 Sound1.震動</b>'});
blk(S('ai_num','n:tfvm',{NUM:'1000'}),IN('n:tfv','MS'),{say:'<b>毫秒數</b>：1000（震 1 秒）'});
blk(S('ai_m_Notifier_alert','n:tfa',{COMP:'Notifier1'}),NX('n:tfv'),{say:'<b>呼叫 Notifier1.顯示警告訊息</b>'});
blk(S('ai_text','n:tfat',{TEXT:'泡麵好了，開動！'}),IN('n:tfa','MSG'),{say:'<b>通知</b>：“泡麵好了，開動！”'});

page('D2-4','blocks','Screen3');
blk(S('ai_ev_Button','n:p',{COMP:'btn停止'}),XY(20,420),{say:'點 <b>btn停止</b>，拖出 <b>當 btn停止.被點選</b>'});
blk(S('ai_set_Clock','n:po',{COMP:'Clock1',PROP:'啟用計時'}),IN('n:p','DO'),{say:'<b>設 Clock1.啟用計時 為 假</b>'});
blk(S('ai_bool','n:pov',{BOOL:'假'}),IN('n:po','VALUE'));
blk(S('ai_set','n:ps',{VAR:'sec'}),NX('n:po'),{say:'<b>設置 全域 sec 為 180</b>'});
blk(S('ai_num','n:psv',{NUM:'180'}),IN('n:ps','VALUE'));
blk(S('ai_set_Label','n:pl',{COMP:'lbl剩餘時間',PROP:'文字'}),NX('n:ps'),{say:'<b>設 lbl剩餘時間.文字 為</b>'});
blk(S('ai_text','n:plt',{TEXT:'還剩 180 秒'}),IN('n:pl','VALUE'),{say:'“還剩 180 秒”'});
blk(S('ai_ev_Button','n:hev',{COMP:'btn主畫面'}),XY(20,620),{say:'拖出 <b>當 btn主畫面.被點選</b>'});
blk(S('ai_set_Clock','n:ho',{COMP:'Clock1',PROP:'啟用計時'}),IN('n:hev','DO'),{say:'先 <b>設 Clock1.啟用計時 為 假</b>：離開前把計時器關掉'});
blk(S('ai_bool','n:hov',{BOOL:'假'}),IN('n:ho','VALUE'));
blk(S('ai_close','n:hcl'),NX('n:ho'),{say:'再 <b>關閉畫面</b>'});

/* --- E 抽：Screen4 今日小任務 --- */
page('E1-1','designer','Screen4');
goscr('Screen4','上方畫面清單切到 <b>Screen4</b>');
prop('Screen4','Title','今日小任務',{say:'<b>標題</b>：今日小任務'});
prop('Screen4','AlignHorizontal',ALIGN[1],{say:'<b>水平對齊</b>：居中'});
titleLbl('Screen4','今日小任務');
addRen('Label','Screen4','標籤2','lblHint',{say:'再拖一個標籤',rsay:'改名 <b>lblHint</b>（提示）'});
prop('lblHint','Text','按下按鈕，抽出今天要做的家事',{say:'<b>文字</b>：按下按鈕，抽出今天要做的家事'});
addRen('Label','Screen4','標籤3','gap0',{fast:1,say:'gap0：空白、高 30'});prop('gap0','Text','',{fast:1});prop('gap0','Height',HEIGHTS[2],{fast:1});
addRen('Button','Screen4','按鈕1','btn抽任務',{say:'拖一個按鈕',rsay:'改名 <b>btn抽任務</b>'});
prop('btn抽任務','Text','抽任務',{say:'<b>文字</b>：抽任務'});prop('btn抽任務','Width',WIDTHS[2],{fast:1,say:'寬度 200 像素'});
addRen('Label','Screen4','標籤4','gap1',{fast:1,say:'gap1：空白、高 30'});prop('gap1','Text','',{fast:1});prop('gap1','Height',HEIGHTS[2],{fast:1});
addRen('Button','Screen4','按鈕2','btn主畫面',{fast:1,say:'btn主畫面（回主畫面）'});prop('btn主畫面','Text','回主畫面',{fast:1});
add('Notifier','Screen4','Notifier1',{say:'拖 <b>對話框 Notifier</b>：抽到的任務用對話框顯示'});

page('E2-1','blocks','Screen4');
tab('blocks','切到 <b>程式設計</b>');
blk(S('ai_decl','k:d',{NAME:'任務清單'}),XY(20,20),{say:'<b>初始化全域變數</b>，名稱「任務清單」'});
blk(S('ai_list_make','k:l',null,{n:5}),IN('k:d','VALUE'),{say:'「清單」拖出 <b>建立清單</b>（點齒輪加到 5 格）'});
['倒垃圾','澆花','摺衣服','擦桌子','整理書桌'].forEach((t,i)=>blk(S('ai_text','k:l'+i,{TEXT:t}),IN('k:l','ADD'+i),{fast:i>1,say:i===0?'每一格放一個文字：“倒垃圾”':i===1?'“澆花”、“摺衣服”、“擦桌子”、“整理書桌”':undefined}));
homeBlk('k:h',420,20);

page('E2-2','blocks','Screen4');
blk(S('ai_ev_Button','k:e',{COMP:'btn抽任務'}),XY(20,300),{say:'點 <b>btn抽任務</b>，拖出 <b>當 btn抽任務.被點選</b>'});
blk(S('ai_m_Notifier_alert','k:a',{COMP:'Notifier1'}),IN('k:e','DO'),{say:'<b>呼叫 Notifier1.顯示警告訊息</b>'});
blk(S('ai_join','k:j',null,{n:2}),IN('k:a','MSG'),{say:'<b>通知</b> 接 <b>合併文字</b>（兩格）'});
blk(S('ai_text','k:j0',{TEXT:'今天的小任務：'}),IN('k:j','ADD0'),{say:'第 1 格：“今天的小任務：”'});
blk(S('ai_list_pick','k:p'),IN('k:j','ADD1'),{say:'第 2 格：「清單」拖出 <b>隨機選取清單項目</b>'});
blk(S('ai_get','k:pg',{VAR:'任務清單'}),IN('k:p','LIST'),{say:'清單：<b>取得 全域 任務清單</b>'});

/* --- F 買：Screen5 待買清單 --- */
page('F1-1','designer','Screen5');
goscr('Screen5','上方畫面清單切到 <b>Screen5</b>');
prop('Screen5','Title','待買清單',{say:'<b>標題</b>：待買清單'});
titleLbl('Screen5','待買清單');
addRen('HorizontalArrangement','Screen5','水平配置1','haShop',{say:'拖 <b>水平配置</b>',rsay:'改名 <b>haShop</b>'});
prop('haShop','Width',WIDTHS[1],{say:'<b>寬度</b>：填滿'});
addRen('TextBox','haShop','文字輸入盒1','txt輸入項目',{say:'「使用者介面」拖 <b>文字輸入盒</b> 放進 haShop',rsay:'改名 <b>txt輸入項目</b>（txt＝文字輸入盒）'});
prop('txt輸入項目','Hint','輸入要買的東西',{say:'<b>提示 Hint</b>：輸入要買的東西（灰色小字）'});
prop('txt輸入項目','Width',WIDTHS[1],{say:'<b>寬度</b>：填滿'});
addRen('Button','haShop','按鈕1','btn加入清單',{say:'在輸入盒右邊放一個按鈕',rsay:'改名 <b>btn加入清單</b>'});
prop('btn加入清單','Text','加入',{say:'<b>文字</b>：加入'});

page('F1-2','designer','Screen5');
addRen('ListView','Screen5','清單顯示器1','lv待買清單',{say:'「使用者介面」拖 <b>清單顯示器 ListView</b>',rsay:'改名 <b>lv待買清單</b>（lv＝清單顯示器）'});
prop('lv待買清單','Height',HEIGHTS[3],{say:'<b>高度</b>：300 像素'});
prop('lv待買清單','Width',WIDTHS[1],{say:'<b>寬度</b>：填滿'});
addRen('Button','Screen5','按鈕2','btn清空',{say:'下面拖一個按鈕',rsay:'改名 <b>btn清空</b>'});
prop('btn清空','Text','清空',{say:'<b>文字</b>：清空'});
addRen('Label','Screen5','標籤2','gap1',{fast:1,say:'gap1：空白、高 30'});prop('gap1','Text','',{fast:1});prop('gap1','Height',HEIGHTS[2],{fast:1});
addRen('Button','Screen5','按鈕3','btn主畫面',{fast:1,say:'btn主畫面（回主畫面）'});prop('btn主畫面','Text','回主畫面',{fast:1});
add('Notifier','Screen5','Notifier1',{say:'拖 <b>對話框</b>'});
add('TinyDB','Screen5','TinyDB1',{say:'拖 <b>微型資料庫</b>：清單也要存起來'});

page('F2-1','blocks','Screen5');
tab('blocks','切到 <b>程式設計</b>');
blk(S('ai_decl','s:d',{NAME:'購物清單'}),XY(20,20),{say:'<b>初始化全域變數</b>，名稱「購物清單」'});
blk(S('ai_list_empty','s:dv'),IN('s:d','VALUE'),{say:'「清單」拖出 <b>建立空清單</b> 接上'});
homeBlk('s:h',420,20);
blk(S('ai_ev_Screen','s:i',{COMP:'Screen5'}),XY(20,110),{say:'點 Screen5，拖出 <b>當 Screen5.初始化</b>'});
blk(S('ai_set','s:is',{VAR:'購物清單'}),IN('s:i','DO'),{say:'<b>設置 全域 購物清單 為</b>'});
blk(S('ai_m_TinyDB_get','s:ig',{COMP:'TinyDB1'}),IN('s:is','VALUE'),{say:'<b>呼叫 TinyDB1.取得數值</b>'});
blk(S('ai_text','s:igt',{TEXT:'shop'}),IN('s:ig','TAG'),{say:'<b>標籤</b>：“shop”'});
blk(S('ai_list_empty','s:igd'),IN('s:ig','DEF'),{say:'<b>無標籤時之回傳值</b>：建立空清單（還沒存過就是空的）'});
blk(S('ai_set_ListView','s:il',{COMP:'lv待買清單',PROP:'元素'}),NX('s:is'),{say:'點 lv待買清單，拖出 <b>設 lv待買清單.元素 為</b>'});
blk(S('ai_get','s:ilv',{VAR:'購物清單'}),IN('s:il','VALUE'),{say:'接 <b>取得 全域 購物清單</b>：清單顯示在畫面上'});

page('F2-2','blocks','Screen5');
blk(S('ai_proc_def','s:p',{NAME:'儲存待買項目'}),XY(20,330),{say:'「程序」拖出 <b>定義程序</b>，名稱「儲存待買項目」'});
blk(S('ai_m_TinyDB_store','s:ps',{COMP:'TinyDB1'}),IN('s:p','DO'),{say:'<b>呼叫 TinyDB1.儲存數值</b>'});
blk(S('ai_text','s:pst',{TEXT:'shop'}),IN('s:ps','TAG'),{say:'<b>標籤</b>：“shop”'});
blk(S('ai_get','s:psv',{VAR:'購物清單'}),IN('s:ps','VAL'),{say:'<b>儲存值</b>：取得 全域 購物清單'});
dup('s:il','s:il','s:pl',NX('s:ps'),null,{say:'把「設 lv待買清單.元素 為 購物清單」<b>複製</b>一份接上：存完就更新畫面'});

page('F2-3','blocks','Screen5');
blk(S('ai_ev_Button','s:a',{COMP:'btn加入清單'}),XY(700,20),{say:'點 <b>btn加入清單</b>，拖出 <b>當 btn加入清單.被點選</b>'});
blk(S('ai_ifelse','s:af'),IN('s:a','DO'),{say:'放 <b>如果 則 否則</b>（點齒輪把「否則」拖進去）'});
blk(S('ai_isempty','s:afe'),IN('s:af','COND'),{say:'「文本」拖出 <b>是否為空</b>'});
blk(S('ai_get_TextBox','s:afet',{COMP:'txt輸入項目',PROP:'文字'}),IN('s:afe','V'),{say:'點 txt輸入項目，拖出 <b>txt輸入項目.文字</b>'});
blk(S('ai_m_Notifier_alert','s:afm',{COMP:'Notifier1'}),IN('s:af','DO'),{say:'則（沒打字）：<b>呼叫 Notifier1.顯示警告訊息</b>'});
blk(S('ai_text','s:afmt',{TEXT:'請先輸入要買的東西'}),IN('s:afm','MSG'),{say:'“請先輸入要買的東西”'});

page('F2-4','blocks','Screen5');
blk(S('ai_list_add','s:ad'),IN('s:af','ELSE'),{say:'否則：「清單」拖出 <b>增加清單項目</b>'});
blk(S('ai_get','s:adl',{VAR:'購物清單'}),IN('s:ad','LIST'),{say:'清單：<b>取得 全域 購物清單</b>'});
blk(S('ai_get_TextBox','s:adi',{COMP:'txt輸入項目',PROP:'文字'}),IN('s:ad','ITEM'),{say:'項目：<b>txt輸入項目.文字</b>'});
blk(S('ai_proc_call','s:adc',{PROC:'儲存待買項目'}),NX('s:ad'),{say:'<b>呼叫 儲存待買項目</b>：存檔並更新畫面'});
blk(S('ai_set_TextBox','s:adt',{COMP:'txt輸入項目',PROP:'文字'}),NX('s:adc'),{say:'<b>設 txt輸入項目.文字 為</b>'});
blk(S('ai_text','s:adtv',{TEXT:''}),IN('s:adt','VALUE'),{say:'空白文字 “ ”：輸入框清乾淨，方便打下一個'});

page('F2-5','blocks','Screen5');
blk(S('ai_ev_ListView','s:r',{COMP:'lv待買清單'}),XY(700,360),{say:'點 lv待買清單，拖出 <b>當 lv待買清單.選擇完成</b>（點了清單裡的某一項）'});
blk(S('ai_list_remove','s:rr'),IN('s:r','DO'),{say:'「清單」拖出 <b>刪除清單 中的第 個項目</b>'});
blk(S('ai_get','s:rrl',{VAR:'購物清單'}),IN('s:rr','LIST'),{say:'清單：<b>取得 全域 購物清單</b>'});
blk(S('ai_get_ListView','s:rri',{COMP:'lv待買清單',PROP:'選中項索引'}),IN('s:rr','INDEX'),{say:'第幾個：<b>lv待買清單.選中項索引</b>（點到第幾項）'});
blk(S('ai_proc_call','s:rc',{PROC:'儲存待買項目'}),NX('s:rr'),{say:'<b>呼叫 儲存待買項目</b>'});

page('F2-6','blocks','Screen5');
blk(S('ai_ev_Button','s:c',{COMP:'btn清空'}),XY(700,560),{say:'點 <b>btn清空</b>，拖出 <b>當 btn清空.被點選</b>'});
blk(S('ai_set','s:cs',{VAR:'購物清單'}),IN('s:c','DO'),{say:'<b>設置 全域 購物清單 為</b>'});
blk(S('ai_list_empty','s:csv'),IN('s:cs','VALUE'),{say:'<b>建立空清單</b>'});
blk(S('ai_proc_call','s:cc',{PROC:'儲存待買項目'}),NX('s:cs'),{say:'<b>呼叫 儲存待買項目</b>'});

/* 每頁的範圍 */
const SEG={};ALL.forEach((a,i)=>{if(a.k==='page')SEG[a.p]={start:i,tab:a.tab,scr:a.scr,acts:[]};else SEG[a.p].acts.push(i)});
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
 const isRoot=a.into===D.root;const tgt=CT[a.t].nv?$('#nonvis'):isRoot?document.querySelector(`[data-drop="${CSS.escape(D.root)}"]`):vEl(a.into);
 const r=tgt.getBoundingClientRect();
 const x=r.left+Math.min(r.width-10,r.width/2+20),y=isRoot&&!CT[a.t].nv?Math.min(r.bottom-14,r.top+12+D.c[D.root].kids.filter(k=>!CT[D.c[k].type].nv).length*34):r.top+r.height/2;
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
 let best=null,bs=-1;for(const b of list){const f=blockFields(b);let s=0;for(const k in (spec.fields||{}))if(f[k]===spec.fields[k])s++;if(spec.extra&&b.n===spec.extra.n)s+=5;if(s>bs){bs=s;best=b}}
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
 if(inst){const b=makeBlock({type:want.type,id:want.id,fields:want.fields||{},...(want.extra?{extraState:want.extra}:{})});placeAndConnect(b,a.to);return}
 await flush();
 // 目標位置先捲進畫面
 let tp;if(a.to.xy)tp=a.to.xy;else{const pc=targetConn(a.to);tp=[pc.x,pc.y]}
 await ensureVisible(tp[0],tp[1]);
 if(MOB){
  // 手機沒有抽屜：積木從畫面左上角冒出來，再拖到位置
  await flush();const v=viewRect();const st=[v.left+8/ws.scale,v.top+8/ws.scale];
  setCap(undefined,'→ 從「'+esc(catOf(want))+'」抽屜拿出 <b>'+esc(descOf(want.type,want.fields,want.extra))+'</b>');
  const b=makeBlock({type:want.type,id:want.id,fields:want.fields||{},...(want.extra?{extraState:want.extra}:{})});b.moveTo(new Blockly.utils.Coordinate(st[0],st[1]));await flush();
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
 const b=makeBlock({type:want.type,id:want.id,fields:f0,...(want.extra?{extraState:want.extra}:{})});b.moveTo(start);clearRings();tb.clearSelection();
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

/* ============ 新增螢幕、切換螢幕 ============ */
async function aAddScr(a,inst){
 if(inst){if(!SCRLIST.includes(a.name))SCRLIST.push(a.name);return}
 const up=$('#addScr');await curToEl(up);ring(up,2);await click();clearRings();
 const r=$('#stage').getBoundingClientRect();const m=document.createElement('div');m.className='modal';
 m.innerHTML=`<b>新增螢幕</b>螢幕名稱：<div class="in"></div><span class="ok">確定</span>`;
 document.body.appendChild(m);m.style.left=r.left+Math.max(8,(r.width-260)/2)+'px';m.style.top=r.top+60+'px';
 const inp=m.querySelector('.in');ring(inp,2);inp.textContent=a.name;await curToEl(inp,350);await sleep(500);
 clearRings();await curToEl(m.querySelector('.ok'),350);await click();m.remove();
 if(!SCRLIST.includes(a.name))SCRLIST.push(a.name);
 const sb=$('#scrBtn');const rr=sb.getBoundingClientRect();const bb=bubble(rr.left,rr.bottom+2,SCRLIST,a.name);ring(sb,2);await sleep(900);bb.remove();clearRings();
}
async function aScr(a,inst){
 if(inst)return;
 const sb=$('#scrBtn');sb.textContent='Screen1 ▾';await curToEl(sb);ring(sb,2);await click();
 const r=sb.getBoundingClientRect();const b=bubble(r.left,r.bottom+2,ALLSCR,a.name);const it=[...b.children].find(d=>d.classList.contains('on'));
 await sleep(300);if(it){await curToEl(it,350);await click()}await sleep(200);b.remove();clearRings();sb.textContent=a.name+' ▾';ring(sb,2);ring($('#phone'),2);await sleep(700);clearRings();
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
  case 'addscr':return aAddScr(a,inst);
  case 'scr':return aScr(a,inst);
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
  case 'addscr':if(!SCRLIST.includes(a.name))SCRLIST.push(a.name);break;
  case 'blk':{const w=a.s;const b=makeBlock({type:w.type,id:w.id,fields:w.fields||{},...(w.extra?{extraState:w.extra}:{})});placeAndConnect(b,a.to);break}
  case 'dup':{const src=ws.getBlockById(a.src);let st=Blockly.serialization.blocks.save(src,{addCoordinates:false,addNextBlocks:false,saveIds:true});st=renameIds(st,a.ren[0],a.ren[1]);const b=makeBlock(st);placeAndConnect(b,a.to);applySet(a.set);break}
 }
}
function autoSay(a){
 if(a.say)return a.say;
 if(a.k==='blk')return `拖出 <b>${esc(descOf(a.s.type,a.s.fields,a.s.extra))}</b>`;
 if(a.k==='dup')return '再複製一份';
 if(a.k==='add')return `再拖一個 ${CT[a.t].zh}`;
 if(a.k==='ren')return `${esc(a.c)} 改名成 <b>${esc(a.to)}</b>`;
 if(a.k==='prop'){const n=[].concat(a.c)[0];const d=PROPS[D.c[n]?D.c[n].type:'Screen'].find(x=>x[0]===a.pr);return `${esc(n)}：${d?d[1]:a.pr} 改成 ${esc(String(a.v))}`}
 return '';
}

/* ============ 播放控制 ============ */
let pid=null,seg=null,ai=0,playing=false,busy=null,mode='demo',tbScr=null;
function replayTo(n){
 SCR=seg.scr;dReset(SCR);SCRLIST=SCR==='Screen1'?['Screen1']:ALLSCR.slice();
 Blockly.Events.disable();
 try{ws.clear();for(let i=0;i<n;i++){const a=ALL[i];if(a.k!=='page'&&a.scr===SCR)runInst(a)}}finally{Blockly.Events.enable()}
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
 if(seg.scr!==tbScr){tbScr=seg.scr;if(!MOB)ws.updateToolbox(toolboxDef(seg.scr))}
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
  setCap('🎉 全部播完了！居家小管家五個畫面都做完了。');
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
const CATC={變數:COL.vari,數學:COL.math,文本:COL.text,邏輯:COL.logic,控制:COL.ctl,清單:COL.list,程序:COL.proc};
const bcOf=t=>t.startsWith('ai_ev_')?COL.ev:t.startsWith('ai_set_')?COL.set:t.startsWith('ai_get_')?COL.get:t.startsWith('ai_m_')?COL.call:CATC[CATS[t]]||'#888';
function pickGroups(){
 const G=[],pre=[];
 seg.acts.forEach(i=>{
  const a=ALL[i],last=G[G.length-1];
  const isB=a.k==='blk'||a.k==='dup';
  if(!isB||(a.fast&&!a.say&&last&&last.k===a.k)){(last?last.acts:pre).push(i);if(last&&isB)last.n++;return}
  const label=a.k==='blk'?descOf(a.s.type,a.s.fields,a.s.extra):'📋 '+strip(autoSay(a));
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
renderPal();initBlockly();dReset('Screen1');renderD();
window.addEventListener('resize',()=>{Blockly.svgResize(ws);clearRings()});
const start=Q.get('p');
NR.setSpeed(speed);sndUI(NR.status());
openPage(ORDER.includes(start)?start:ORDER[0],chainOn!=='all'&&(EMBED||Q.has('play')||!!chainOn)).then(()=>{if(chainOn==='all')setCap('🎧 全自動語音教學：按 <b>▶ 播放</b> 開始，從頭講到尾，中間不用再點。','建議戴耳機；可以隨時按暫停。')});

window.SIM={allLines,ALL,SEG,ORDER,autoSay,replayTo,openPage,get ws(){return ws},set speed(v){speed=v}};
})();
