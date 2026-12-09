/**
 * 教學進度檢核（共用版）：各教學網站的學生進度 → 老師的 Google 試算表
 *
 * 試算表裡的分頁：
 *   學生進度：原始資料，一位學生 × 一個課程 一列（老師後台讀這張）
 *   原始紀錄：每次勾完成／取消的流水帳
 *   <課程名稱>：給老師看的課程分頁（例如「打地鼠」），上方各班完成率，下方依班級、座號排好，班與班之間空一行
 *   名單：（選用）老師貼上的學生名單，用來找出還沒登入的人
 *   提醒名單：選單產生
 *
 * 放法：在試算表「擴充功能 → Apps Script」貼上本檔，填好下面三個設定，部署成網頁應用程式。
 * 詳細步驟見 repo 的「老師設定說明.md」。
 */
const CLIENT_ID = '請貼上 OAuth 用戶端 ID.apps.googleusercontent.com';
const STUDENT_DOMAIN = 'smail.ilc.edu.tw';         // 學生只接受這個網域的學校帳號
const TEACHERS = ['請填老師的 T-mail 帳號'];          // 可以看老師後台的帳號（可放多位）

const PROG = '學生進度', RAW = '原始紀錄', ROSTER = '名單', REMIND = '提醒名單';
const SYS = [PROG, RAW, ROSTER, REMIND];
const PH = ['課程', '班級', '座號', 'Email', '姓名', '最後更新', '總完成%', '完成頁數', '總頁數', '學習分鐘', '太快頁數', '目前所在頁', '各站進度', '已完成頁面'];
const RH = ['時間', '課程', '班級', '座號', 'Email', '姓名', '頁面', '動作', '停留秒數', '太快'];
const NAME_OK = /^[A-Za-z0-9一-鿿 _-]{1,20}$/;

/* ================= 接收學生進度 ================= */

function doPost(e) {
  try {
    const d = JSON.parse(e.postData.contents);
    if (d.action === 'report') return report_(d);
    const t = verify_(d.token, false);
    if (t.err) return out_({ ok: false, err: t.err });
    const s = d.summary || {};
    const course = String(s.course || '').trim(), cls = String(s.cls || '').trim(), seat = Number(s.seat);
    if (!NAME_OK.test(course)) return out_({ ok: false, err: 'course' });
    if (!NAME_OK.test(cls)) return out_({ ok: false, err: 'cls' });
    if (!(seat >= 1 && seat <= 99)) return out_({ ok: false, err: 'seat' });

    const lock = LockService.getScriptLock();
    lock.waitLock(20000);
    try {
      const ss = SpreadsheetApp.getActiveSpreadsheet(), now = new Date();
      const ps = sheet_(ss, PROG, PH);
      const row = [course, cls, seat, t.email, t.name, now, num_(s.pct), num_(s.done), num_(s.total), num_(s.minutes), num_(s.fast),
        String(s.current || '').slice(0, 20), String(s.stations || '').slice(0, 300), String(s.list || '').slice(0, 2000)];
      const n = ps.getLastRow() - 1;
      const keys = n > 0 ? ps.getRange(2, 1, n, 4).getValues().map(r => r[0] + '|' + String(r[3]).toLowerCase()) : [];
      const i = keys.indexOf(course + '|' + t.email.toLowerCase());
      if (i >= 0) ps.getRange(i + 2, 1, 1, row.length).setValues([row]); else ps.appendRow(row);

      const ev = Array.isArray(d.events) ? d.events.slice(0, 200) : [];
      if (ev.length) {
        const rs = sheet_(ss, RAW, RH);
        const rows = ev.map(x => [new Date(Number(x.at) || now), course, cls, seat, t.email, t.name, String(x.id || '').slice(0, 20),
          x.undo ? '取消完成' : '完成', num_(x.sec), x.fast ? '太快' : '']);
        rs.getRange(rs.getLastRow() + 1, 1, rows.length, RH.length).setValues(rows);
      }
      refreshCourse_(ss, course);
    } finally {
      lock.releaseLock();
    }
    return out_({ ok: true });
  } catch (err) {
    return out_({ ok: false, err: 'server' });
  }
}

function doGet() {
  return out_({ ok: true, msg: '教學進度檢核接收器運作中' });
}

/** 向 Google 驗證登入憑證；學生必須是學校網域 */
function verify_(token, teacher) {
  if (!token) return { err: 'token' };
  const r = UrlFetchApp.fetch('https://oauth2.googleapis.com/tokeninfo?id_token=' + encodeURIComponent(token), { muteHttpExceptions: true });
  if (r.getResponseCode() !== 200) return { err: 'token' };
  const p = JSON.parse(r.getContentText());
  if (p.aud !== CLIENT_ID) return { err: 'aud' };
  if (String(p.email_verified) !== 'true') return { err: 'domain' };
  if (!teacher && p.hd !== STUDENT_DOMAIN) return { err: 'domain' };
  if (Number(p.exp) * 1000 < Date.now()) return { err: 'expired' };
  return { email: p.email, name: p.name || '' };
}

/* ================= 老師後台資料 ================= */

function report_(d) {
  const t = verify_(d.token, true);
  if (t.err) return out_({ ok: false, err: t.err });
  if (TEACHERS.map(x => x.toLowerCase().trim()).indexOf(t.email.toLowerCase()) < 0) return out_({ ok: false, err: 'teacher' });
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  return out_({ ok: true, data: { rows: progRows_(ss), roster: roster_(ss), rules: rules_(), at: Date.now() } });
}

function progRows_(ss) {
  const ps = ss.getSheetByName(PROG);
  if (!ps || ps.getLastRow() < 2) return [];
  return ps.getRange(2, 1, ps.getLastRow() - 1, PH.length).getValues().filter(v => v[0] && v[3]).map(v => ({
    course: String(v[0]), cls: String(v[1]), seat: Number(v[2]) || 0, email: String(v[3]), name: String(v[4] || ''),
    last: v[5] instanceof Date ? v[5].getTime() : 0, pct: Number(v[6]) || 0, done: Number(v[7]) || 0, total: Number(v[8]) || 0,
    minutes: Number(v[9]) || 0, fast: Number(v[10]) || 0, current: String(v[11] || ''), stations: String(v[12] || ''), list: String(v[13] || '')
  }));
}

function roster_(ss) {
  const ro = ss.getSheetByName(ROSTER);
  if (!ro || ro.getLastRow() < 2) return [];
  return ro.getRange(2, 1, ro.getLastRow() - 1, 4).getValues().filter(v => v[0] && v[3]).map(v => ({
    cls: String(v[0]), seat: Number(v[1]) || 0, name: String(v[2] || ''), email: String(v[3]).trim()
  }));
}

/* ================= 課程分頁（給老師看） ================= */

function status_(s, r) {
  const why = [];
  if (s.miss) return '還沒登入';
  const idle = s.last ? Math.floor((Date.now() - s.last) / 86400000) : 999;
  if (s.pct >= 100) why.push('全部完成');
  else if (s.pct < r.pass) why.push('低於 ' + r.pass + '%');
  if (s.fast >= r.fast) why.push('太快 ' + s.fast + ' 頁');
  if (idle >= r.days && s.pct < 100) why.push(idle + ' 天沒進度');
  return why.join('、');
}
const needs_ = (s, r) => s.miss || s.pct < r.pass || s.fast >= r.fast || (s.pct < 100 && s.last && (Date.now() - s.last) / 86400000 >= r.days);
const clsSort_ = (a, b) => String(a.cls).localeCompare(String(b.cls), 'zh-Hant', { numeric: true }) || (a.seat || 99) - (b.seat || 99);

function courseRows_(ss, course) {
  const rows = progRows_(ss).filter(x => x.course === course);
  const seen = {};
  rows.forEach(x => seen[x.email.toLowerCase()] = true);
  const classes = {};
  rows.forEach(x => classes[x.cls] = true);
  roster_(ss).forEach(m => {
    if (classes[m.cls] && !seen[m.email.toLowerCase()]) rows.push({ course, cls: m.cls, seat: m.seat, email: m.email, name: m.name, pct: 0, fast: 0, minutes: 0, last: 0, stations: '', miss: true });
  });
  return rows.sort(clsSort_);
}

function refreshCourse_(ss, course) {
  const r = rules_(), rows = courseRows_(ss, course);
  const name = SYS.indexOf(course) >= 0 ? '課程-' + course : course;
  const sh = ss.getSheetByName(name) || ss.insertSheet(name);
  if (sh.getFilter()) sh.getFilter().remove();
  sh.clear(); sh.clearConditionalFormatRules();

  const byCls = {};
  rows.forEach(x => (byCls[x.cls] = byCls[x.cls] || []).push(x));
  const clsList = Object.keys(byCls).sort((a, b) => a.localeCompare(b, 'zh-Hant', { numeric: true }));

  sh.getRange(1, 1).setValue(course + '｜各班完成情況').setFontSize(14).setFontWeight('bold');
  sh.getRange(1, 4).setValue('更新：' + Utilities.formatDate(new Date(), 'Asia/Taipei', 'M/d HH:mm') + '｜標準：低於 ' + r.pass + '%、太快 ' + r.fast + ' 頁、' + r.days + ' 天沒進度').setFontColor('#777777');
  const SH = ['班級', '登入人數', '平均完成%', '全部完成', '低於標準', '太快完成', '還沒登入'];
  sh.getRange(2, 1, 1, SH.length).setValues([SH]).setFontWeight('bold').setBackground('#eef4df');
  const sum = clsList.map(c => {
    const l = byCls[c].filter(x => !x.miss);
    return [c, l.length, l.length ? Math.round(l.reduce((a, x) => a + x.pct, 0) / l.length) : 0, l.filter(x => x.pct >= 100).length,
      l.filter(x => x.pct < r.pass).length, l.filter(x => x.fast >= r.fast).length, byCls[c].filter(x => x.miss).length];
  });
  if (sum.length) sh.getRange(3, 1, sum.length, SH.length).setValues(sum);

  const hr = 3 + Math.max(sum.length, 1) + 1;
  const H = ['班級', '座號', '姓名', 'Email', '總完成%', '各站進度', '太快頁數', '學習分鐘', '最後更新', '狀態'];
  sh.getRange(hr, 1, 1, H.length).setValues([H]).setFontWeight('bold').setBackground('#fff1c2');
  const out = [];
  clsList.forEach((c, k) => {
    if (k) out.push(['', '', '', '', '', '', '', '', '', '']);
    byCls[c].forEach(x => out.push([x.cls, x.seat || '', x.name, x.email, x.miss ? '' : x.pct, x.stations.replace(/\|/g, '　'),
      x.miss ? '' : x.fast, x.miss ? '' : x.minutes, x.last ? new Date(x.last) : '', status_(x, r)]));
  });
  if (out.length) {
    sh.getRange(hr + 1, 1, out.length, H.length).setValues(out);
    sh.getRange(hr, 1, out.length + 1, H.length).createFilter();
    sh.getRange(hr + 1, 9, out.length, 1).setNumberFormat('m/d hh:mm');
    const R = () => SpreadsheetApp.newConditionalFormatRule(), body = sh.getRange(hr + 1, 1, out.length, H.length);
    const P = sh.getRange(hr + 1, 5, out.length, 1), F = sh.getRange(hr + 1, 7, out.length, 1);
    sh.setConditionalFormatRules([
      R().whenFormulaSatisfied('=$J' + (hr + 1) + '="還沒登入"').setBackground('#e6e6e6').setFontColor('#777777').setRanges([body]).build(),
      R().whenNumberGreaterThanOrEqualTo(100).setBackground('#cfe8b0').setRanges([P]).build(),
      R().whenNumberLessThan(r.pass).setBackground('#f8d7d0').setRanges([P]).build(),
      R().whenNumberBetween(r.pass, 99.99).setBackground('#fff1c2').setRanges([P]).build(),
      R().whenNumberGreaterThanOrEqualTo(r.fast).setBackground('#e57368').setFontColor('#ffffff').setRanges([F]).build()
    ]);
  }
  sh.setFrozenRows(hr);
  sh.setColumnWidth(4, 210); sh.setColumnWidth(6, 330); sh.setColumnWidth(10, 200);
}

/* ================= 老師用的選單 ================= */

function onOpen() {
  SpreadsheetApp.getUi().createMenu('📋 進度檢核')
    .addItem('重新整理所有課程分頁', 'refreshAll')
    .addItem('產生提醒名單（目前這個課程分頁）', 'buildReminders')
    .addSeparator()
    .addItem('建立學生名單分頁（找出沒登入的人）', 'makeRoster')
    .addItem('設定提醒標準', 'setRules')
    .addToUi();
}

function courses_(ss) {
  const set = {};
  progRows_(ss).forEach(x => set[x.course] = true);
  return Object.keys(set);
}

function refreshAll() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), list = courses_(ss);
  list.forEach(c => refreshCourse_(ss, c));
  ss.toast('已整理 ' + list.length + ' 個課程分頁', '進度檢核', 4);
}

function rules_() {
  const p = PropertiesService.getDocumentProperties();
  return { pass: Number(p.getProperty('pass') || 60), fast: Number(p.getProperty('fast') || 3), days: Number(p.getProperty('days') || 7) };
}

function setRules() {
  const ui = SpreadsheetApp.getUi(), r = rules_();
  const ask = (q, def) => { const a = ui.prompt('設定提醒標準', q + '（目前：' + def + '）', ui.ButtonSet.OK_CANCEL);
    if (a.getSelectedButton() !== ui.Button.OK) return null; const t = a.getResponseText().trim(), n = Number(t); return t !== '' && isFinite(n) ? n : def; };
  const pass = ask('完成度低於幾 % 要提醒？', r.pass); if (pass === null) return;
  const fast = ask('「太快完成」達幾頁要提醒？', r.fast); if (fast === null) return;
  const days = ask('幾天沒有進度要提醒？', r.days); if (days === null) return;
  PropertiesService.getDocumentProperties().setProperties({ pass: String(pass), fast: String(fast), days: String(days) });
  refreshAll();
  ui.alert('已更新：完成度低於 ' + pass + '%、太快 ' + fast + ' 頁以上、' + days + ' 天沒進度，都會列入提醒。');
}

function makeRoster() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  const sh = sheet_(ss, ROSTER, ['班級', '座號', '姓名', 'Email']);
  sh.getRange('F1').setValue('把各班學生貼進來（可從 Classroom「成員」或校務系統複製）。課程分頁和老師後台會把沒登入的人標成「還沒登入」。');
  ss.setActiveSheet(sh);
}

function buildReminders() {
  const ss = SpreadsheetApp.getActiveSpreadsheet(), ui = SpreadsheetApp.getUi(), r = rules_();
  let course = ss.getActiveSheet().getName().replace(/^課程-/, '');
  if (courses_(ss).indexOf(course) < 0) {
    const a = ui.prompt('產生提醒名單', '要產生哪個課程？（' + courses_(ss).join('、') + '）', ui.ButtonSet.OK_CANCEL);
    if (a.getSelectedButton() !== ui.Button.OK) return;
    course = a.getResponseText().trim();
  }
  const list = courseRows_(ss, course).filter(x => needs_(x, r));
  const sh = ss.getSheetByName(REMIND) || ss.insertSheet(REMIND);
  if (sh.getFilter()) sh.getFilter().remove();
  sh.clear();
  const H = ['班級', '座號', '姓名', '總完成%', '狀態', '可以貼給學生的提醒'];
  sh.getRange(1, 1).setValue(course + '｜提醒名單（' + list.length + ' 人）').setFontWeight('bold').setFontSize(14);
  sh.getRange(2, 1, 1, H.length).setValues([H]).setFontWeight('bold').setBackground('#fff1c2');
  if (list.length) {
    sh.getRange(3, 1, list.length, H.length).setValues(list.map(x => [x.cls, x.seat || '', x.name, x.miss ? '' : x.pct, status_(x, r), msg_(x, r, course)]));
    sh.getRange(2, 1, list.length + 1, H.length).createFilter();
  }
  sh.setColumnWidth(5, 200); sh.setColumnWidth(6, 460); sh.getRange('F:F').setWrap(true);
  ss.setActiveSheet(sh);
  ss.toast('需要提醒 ' + list.length + ' 人', '進度檢核', 5);
}

function msg_(x, r, course) {
  const who = (x.name || x.email) + ' 同學';
  if (x.miss) return who + '：還沒看到你的「' + course + '」進度，請從班級連結進入，按「紀錄」用學校帳號登入。';
  const todo = x.stations.split('|').filter(t => t && Number(t.split(':')[1]) < 100).map(t => t.split(':')[0]);
  let m = who + '：你的「' + course + '」進度目前 ' + x.pct + '%';
  if (todo.length) m += '，還沒完成：' + todo.join('、');
  if (x.fast >= r.fast) m += '。有 ' + x.fast + ' 頁停留太短就勾完成，請回去把內容看完、實際做一次';
  return m + '。加油！';
}

/* ================= 工具 ================= */

function sheet_(ss, name, head) {
  let sh = ss.getSheetByName(name);
  if (!sh) {
    sh = ss.insertSheet(name);
    sh.getRange(1, 1, 1, head.length).setValues([head]).setFontWeight('bold').setBackground('#eef4df');
    sh.setFrozenRows(1);
  }
  return sh;
}
function num_(v) { const n = Number(v); return isFinite(n) ? n : ''; }
function out_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
