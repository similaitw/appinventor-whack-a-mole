/* 打地鼠助手：雲端紀錄設定（學生頁 index.html 與老師頁 teacher.html 共用）
 * clientId：Google Cloud「OAuth 用戶端 ID」（網頁應用程式），公開也沒關係
 * endpoint：Apps Script 部署成網頁應用程式後的網址（…/exec）
 * domain：學生學校帳號網域
 * 兩個都留空時，學生頁只存本機進度，老師頁顯示示範資料。設定步驟見「老師設定說明.md」。
 */
window.WHACK_CFG = {
  clientId: '292040258658-jubp6djtac4utunb3s1m8u69lh1uj7pk.apps.googleusercontent.com',
  endpoint: '',
  domain: 'smail.ilc.edu.tw'
};
