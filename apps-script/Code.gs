/**
 * 打地鼠助手：學生進度 → 老師的 Google 試算表（每班一個分頁）
 * 放法：在試算表「擴充功能 → Apps Script」貼上本檔，填好 CLIENT_ID，部署成網頁應用程式。
 * 詳細步驟見 repo 的「老師設定說明.md」。
 */
const CLIENT_ID = '請貼上 OAuth 用戶端 ID.apps.googleusercontent.com';
const DOMAIN = 'smail.ilc.edu.tw';           // 學生只接受這個網域的學校帳號
const TEACHERS = ['請填老師的 Google 帳號 Email'];  // 可以看老師網頁的帳號（可放多位）
const HEAD = ['Email', '姓名', '最後更新', '總完成%', 'A想%', 'B擺%', 'C抽%', 'D打%', 'E停%', 'F升%',
  '完成頁數', '學習分鐘', '太快頁數', '目前所在頁', '已完成頁面'];
const LOG = '完成紀錄';
const REMIND = '提醒名單';
const OVERVIEW = '班級總覽';
const ROSTER = '名單';
const SYS = [LOG, REMIND, OVERVIEW, ROSTER];
const STATIONS = ['A 想', 'B 擺', 'C 抽', 'D 打', 'E 停', 'F 升'];

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.action === 'report') {
      const tt = verify_(d.token, true);
      if (tt.err) return out_({ ok: false, err: tt.err });
      if (TEACHERS.map(x => x.toLowerCase()).indexOf(tt.email.toLowerCase()) < 0) return out_({ ok: false, err: 'teacher' });
      return out_({ ok: true, data: collect_(SpreadsheetApp.getActiveSpreadsheet()) });
    }
    const t = verify_(d.token);
    if (t.err) return out_({ ok: false, err: t.err });
    const s = d.summary || {};
    const cls = String(s.cls || '').trim().slice(0, 12);
    if (!/^[A-Za-z0-9一-鿿_-]+$/.test(cls)) return out_({ ok: false, err: 'cls' });

    const lock = LockService.getScriptLock();
    lock.waitLock(15000);
    try {
      const ss = SpreadsheetApp.getActiveSpreadsheet();
      const sh = sheet_(ss, cls, HEAD);
      const now = new Date();
      const sec = s.sec || {};
      const row = [t.email, t.name, now, num_(s.pct), num_(sec.A), num_(sec.B), num_(sec.C), num_(sec.D), num_(sec.E), num_(sec.F),
        num_(s.done), num_(s.minutes), num_(s.fast), String(s.current || '').slice(0, 20), String(s.list || '').slice(0, 1000)];
      const emails = sh.getRange(2, 1, Math.max(sh.getLastRow() - 1, 1), 1).getValues().map(r => r[0]);
      const i = emails.indexOf(t.email);
      if (i >= 0) sh.getRange(i + 2, 1, 1, row.length).setValues([row]);
      else sh.appendRow(row);

      const ev = Array.isArray(d.events) ? d.events.slice(0, 200) : [];
      if (ev.length) {
        const lg = sheet_(ss, LOG, ['時間', '班級', 'Email', '姓名', '頁面', '動作', '停留秒數', '太快']);
        const rows = ev.map(x => [new Date(Number(x.at) || now), cls, t.email, t.name, String(x.id || '').slice(0, 20),
          x.undo ? '取消完成' : '完成', num_(x.sec), x.fast ? '太快' : '']);
        lg.getRange(lg.getLastRow() + 1, 1, rows.length, rows[0].length).setValues(rows);
      }
    } finally {
      lock.releaseLock();
    }
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, err: 'server' });
  }
}

function doGet() {
  return out_({ ok: true, msg: '打地鼠助手進度接收器運作中' });
}

/** 向 Google 驗證學生的登入憑證，並檢查是學校網域 */
function verify_(token, anyDomain) {
  if (!token) return { err: 'token' };
  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return { err: 'token' };
  const p = JSON.parse(r.getContentText());
  if (p.aud !== CLIENT_ID) return { err: 'aud' };
  if (String(p.email_verified) !== 'true' || (!anyDomain && p.hd !== DOMAIN)) return { err: 'domain' };
  if (Number(p.exp) * 1000 < Date.now()) return { err: 'expired' };
  return { email: p.email, name: p.name || '' };
}

function sheet_(ss, name, head) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#eef4df');
    sh.setFrozenRows(1);
    if (SYS.indexOf(name) < 0) formatClass_(sh);
  }
  return sh;
}

function num_(v) { const n = Number(v); return isFinite(n) ? n : ''; }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }

/* ================= 老師用的選單、篩選、提醒 ================= */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('🐭 打地鼠助手')
    .addItem('產生提醒名單與班級總覽', 'buildReminders')
    .addItem('整理全部班級（篩選與顏色）', 'formatAll')
    .addSeparator()
    .addItem('建立學生名單分頁（找出沒登入的人）', 'makeRoster')
    .addItem('設定提醒標準', 'setRules')
    .addToUi();
}

function rules_() {
  const p = PropertiesService.getDocumentProperties();
  return { pass: Number(p.getProperty('pass') || 60), fast: Number(p.getProperty('fast') || 3), days: Number(p.getProperty('days') || 7) };
}

function setRules() {
  const ui = SpreadsheetApp.getUi(), r = rules_();
  const ask = (q, def) => { const a = ui.prompt('設定提醒標準', q + '（目前：' + def + '）', ui.ButtonSet.OK_CANCEL);
    if (a.getSelectedButton() !== ui.Button.OK) return null; const n = Number(a.getResponseText()); return isFinite(n) && a.getResponseText() !== '' ? n : def; };
  const pass = ask('完成度低於幾 % 要提醒？', r.pass); if (pass === null) return;
  const fast = ask('「太快完成」達幾頁要提醒？', r.fast); if (fast === null) return;
  const days = ask('幾天沒有進度要提醒？', r.days); if (days === null) return;
  PropertiesService.getDocumentProperties().setProperties({ pass: String(pass), fast: String(fast), days: String(days) });
  formatAll();
  ui.alert('已更新：完成度低於 ' + pass + '%、太快 ' + fast + ' 頁以上、' + days + ' 天沒進度，都會列入提醒。');
}

/** 每班分頁：篩選＋顏色（完成度紅黃綠、太快標紅、太久沒進度變灰） */
function formatClass_(sh) {
  const r = rules_(), n = Math.max(sh.getLastRow(), 2), w = HEAD.length;
  if (sh.getFilter()) sh.getFilter().remove();
  sh.getRange(1, 1, n, w).createFilter();
  const D = sh.getRange('D2:D'), M = sh.getRange('M2:M'), ALL = sh.getRange(2, 1, 999, w), SECS = sh.getRange('E2:J');
  const R = () => SpreadsheetApp.newConditionalFormatRule();
  sh.setConditionalFormatRules([
    R().whenFormulaSatisfied('=AND($C2<>"",TODAY()-$C2>' + r.days + ')').setFontColor('#9e9e9e').setRanges([ALL]).build(),
    R().whenNumberGreaterThanOrEqualTo(100).setBackground('#cfe8b0').setRanges([D]).build(),
    R().whenNumberLessThan(r.pass).setBackground('#f8d7d0').setRanges([D]).build(),
    R().whenNumberBetween(r.pass, 99.99).setBackground('#fff1c2').setRanges([D]).build(),
    R().whenNumberGreaterThanOrEqualTo(r.fast).setBackground('#e57368').setFontColor('#ffffff').setRanges([M]).build(),
    R().whenNumberGreaterThan(0).setBackground('#f8d7d0').setRanges([M]).build(),
    R().whenNumberGreaterThanOrEqualTo(100).setFontColor('#4d7317').setRanges([SECS]).build(),
    R().whenNumberEqualTo(0).setFontColor('#c0392b').setRanges([SECS]).build()
  ]);
  sh.getRange('C2:C').setNumberFormat('m/d hh:mm');
  sh.autoResizeColumns(1, 14);
}

function classSheets_(ss) {
  return ss.getSheets().filter(s => SYS.indexOf(s.getName()) < 0 && s.getRange(1, 1).getValue() === 'Email');
}

function formatAll() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const list = classSheets_(ss);
  list.forEach(formatClass_);
  ss.toast('已整理 ' + list.length + ' 個班級分頁', '打地鼠助手', 4);
}

function makeRoster() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(ROSTER);
  if (!sh) {
    sh = sheet_(ss, ROSTER, ['班級', 'Email', '座號', '姓名']);
    sh.getRange('F1').setValue('把各班學生的學校 Email 貼進來（可從 Classroom「成員」或校務系統複製）。產生提醒名單時，沒出現在班級分頁的人會列為「還沒登入過」。');
  }
  ss.setActiveSheet(sh);
}

/** 產生「提醒名單」與「班級總覽」 */
function buildReminders() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), r = rules_(), now = Date.now();
  const rows = [], seen = {}, ov = [];
  classSheets_(ss).forEach(sh => {
    const cls = sh.getName(), vals = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, HEAD.length).getValues() : [];
    let sum = 0, done = 0, low = 0, fast = 0;
    vals.forEach(v => {
      if (!v[0]) return;
      seen[String(v[0]).toLowerCase()] = true;
      const pct = Number(v[3]) || 0, f = Number(v[12]) || 0, last = v[2] instanceof Date ? v[2].getTime() : 0;
      const idle = last ? Math.floor((now - last) / 86400000) : 999;
      sum += pct; if (pct >= 100) done++; if (pct < r.pass) low++; if (f >= r.fast) fast++;
      const why = [];
      if (pct < r.pass) why.push('完成度 ' + pct + '%（低於 ' + r.pass + '%）');
      else if (pct < 100) why.push('還沒全部完成（' + pct + '%）');
      if (f >= r.fast) why.push('太快完成 ' + f + ' 頁');
      if (idle >= r.days && pct < 100) why.push(idle + ' 天沒有進度');
      if (!why.length) return;
      const todo = STATIONS.filter((s, k) => (Number(v[4 + k]) || 0) < 100);
      const name = v[1] || v[0];
      let msg = name + ' 同學：你的打地鼠進度目前 ' + pct + '%';
      if (todo.length) msg += '，還沒完成：' + todo.join('、');
      if (f >= r.fast) msg += '。有 ' + f + ' 頁停留太短就勾完成，請回去把內容看完、實際做一次';
      msg += '。加油！';
      rows.push([cls, v[0], v[1], pct, f, v[2], why.join('；'), msg, pct < r.pass || f >= r.fast ? 1 : 2]);
    });
    ov.push([cls, vals.filter(v => v[0]).length, vals.length ? Math.round(sum / vals.length) : 0, done, low, fast]);
  });
  const ro = ss.getSheetByName(ROSTER);
  let missing = {};
  if (ro && ro.getLastRow() > 1) {
    ro.getRange(2, 1, ro.getLastRow() - 1, 4).getValues().forEach(v => {
      const em = String(v[1] || '').trim();
      if (!em || seen[em.toLowerCase()]) return;
      const cls = String(v[0] || '');
      missing[cls] = (missing[cls] || 0) + 1;
      const name = v[3] || em;
      rows.push([cls, em, v[3] || '', 0, 0, '', '還沒登入過助手', name + ' 同學：還沒看到你的打地鼠進度，請從班級連結進入助手，按「紀錄」用學校帳號登入。', 0]);
    });
  }
  rows.sort((a, b) => String(a[0]).localeCompare(String(b[0])) || a[8] - b[8] || a[3] - b[3]);

  const sh = ss.getSheetByName(REMIND) || ss.insertSheet(REMIND);
  sh.clear(); sh.clearConditionalFormatRules(); if (sh.getFilter()) sh.getFilter().remove();
  const H = ['班級', 'Email', '姓名', '總完成%', '太快頁數', '最後更新', '原因', '可以貼給學生的提醒'];
  sh.getRange(1, 1, 1, H.length).setValues([H]).setFontWeight('bold').setBackground('#fff1c2');
  sh.setFrozenRows(1);
  if (rows.length) {
    sh.getRange(2, 1, rows.length, H.length).setValues(rows.map(x => x.slice(0, 8)));
    sh.getRange(1, 1, rows.length + 1, H.length).createFilter();
    sh.getRange('F2:F').setNumberFormat('m/d hh:mm');
    const R = () => SpreadsheetApp.newConditionalFormatRule(), all = sh.getRange(2, 1, rows.length, H.length);
    sh.setConditionalFormatRules([
      R().whenFormulaSatisfied('=$G2="還沒登入過助手"').setBackground('#e0e0e0').setRanges([all]).build(),
      R().whenFormulaSatisfied('=OR($D2<' + r.pass + ',$E2>=' + r.fast + ')').setBackground('#f8d7d0').setRanges([all]).build()
    ]);
  }
  sh.setColumnWidth(7, 260); sh.setColumnWidth(8, 420); sh.getRange('H:H').setWrap(true);
  sh.getRange(rows.length + 3, 1).setValue('產生時間：' + Utilities.formatDate(new Date(), 'Asia/Taipei', 'yyyy/M/d HH:mm') + '｜標準：完成度低於 ' + r.pass + '%、太快 ' + r.fast + ' 頁以上、' + r.days + ' 天沒進度（選單「設定提醒標準」可改）').setFontColor('#777777');

  const os = ss.getSheetByName(OVERVIEW) || ss.insertSheet(OVERVIEW);
  os.clear();
  const OH = ['班級', '登入人數', '平均完成%', '全部完成', '低於標準', '太快完成', '還沒登入'];
  os.getRange(1, 1, 1, OH.length).setValues([OH]).setFontWeight('bold').setBackground('#eef4df');
  if (ov.length) os.getRange(2, 1, ov.length, OH.length).setValues(ov.map(x => x.concat([missing[x[0]] || 0])));
  os.setFrozenRows(1);
  ss.setActiveSheet(sh);
  ss.toast('需要提醒 ' + rows.length + ' 人', '打地鼠助手', 5);
}

/** 給老師網頁的資料：每班學生進度＋名單中還沒登入的人＋提醒標準 */
function collect_(ss) {
  const classes = classSheets_(ss).map(sh => {
    const vals = sh.getLastRow() > 1 ? sh.getRange(2, 1, sh.getLastRow() - 1, HEAD.length).getValues() : [];
    return { cls: sh.getName(), students: vals.filter(v => v[0]).map(v => ({
      email: v[0], name: v[1], last: v[2] instanceof Date ? v[2].getTime() : 0, pct: Number(v[3]) || 0,
      sec: [4, 5, 6, 7, 8, 9].map(k => Number(v[k]) || 0), done: Number(v[10]) || 0, minutes: Number(v[11]) || 0,
      fast: Number(v[12]) || 0, current: v[13], list: v[14] })) };
  });
  const seen = {};
  classes.forEach(c => c.students.forEach(s => seen[String(s.email).toLowerCase()] = true));
  const missing = [], ro = ss.getSheetByName(ROSTER);
  if (ro && ro.getLastRow() > 1) ro.getRange(2, 1, ro.getLastRow() - 1, 4).getValues().forEach(v => {
    const em = String(v[1] || '').trim();
    if (em && !seen[em.toLowerCase()]) missing.push({ cls: String(v[0] || ''), email: em, seat: v[2], name: v[3] || '' });
  });
  return { classes, missing, rules: rules_(), at: Date.now() };
}
