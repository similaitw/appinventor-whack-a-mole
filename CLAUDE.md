# 專案：打地鼠 App Inventor 助手
給國中學生用的 App Inventor 打地鼠（宜蘭縣資訊科技競賽 APP 組比賽版九宮格）分段教學網頁：口訣「想、擺、抽、打、停、升」，含 V2 九計時器進階版，A1-1 起一頁一個概念，可開成置頂浮動視窗邊看邊做。

## 技術
- 檔案依「組別／題目」分層：根目錄 index.html 是入口；game/whack-a-mole/（APP 遊戲組・打地鼠）、life/home-helper/（生活應用組・居家小管家）各放 index.html＋sim.html＋sim.js；根目錄共用 teacher.html（老師後台）、config.js、vendor/、privacy.html。vercel.json 把舊網址（/?c=、/sim.html、/life/…）轉到新位置。新題目照這個分層加資料夾，並在入口與 teacher.html 的 COURSE_PATH 登記
- 純 HTML／CSS／JS：學生助手置頂浮動用 Document Picture-in-Picture；左側目錄是資料夾樹（站 › 小節 › 頁）
- sim.html＋sim.js：App Inventor 模擬器（設計師＋Blockly 程式設計），B1-1～F3-3 每頁的動態示範與「換我做」檢查（F2-1 起是 V2：先刪基本版積木，工具箱換成 按鈕1～9、計時器1～9）。sim.js 裡是一條動作時間軸（page() 分段），打開某頁時先瞬間重播前面的動作；index.html 的 SIMP 要跟 sim.js 的 PAGEINFO 一致。Blockly 放在 vendor/blockly（v13，自帶不用 CDN）
- A～F 每站一色（.sA～.sF 的 --sc），兩頁一致
- 進度：學生頁 localStorage；登入學校 Google 帳號（@smail.ilc.edu.tw，Google Identity Services）後送到 Apps Script（apps-script/Code.gs），寫入老師試算表：原始資料「學生進度」＋每個課程一個分頁（依班級、座號排序）；學生填班級（?c= 自動帶入）與座號；課程名稱是 index.html 的 COURSE
- 設定步驟見「老師設定說明.md」
- life/home-helper/：第二組題目「居家小管家」（生活應用組，5 個 Screen：主畫面、喝水記錄、泡麵計時器、今日小任務、待買清單），口訣「想、開、喝、泡、抽、買」。life/index.html＋life/sim.html＋life/sim.js 是同一套做法的複製版（模擬器支援多畫面：每頁屬於一個 Screen，只重播同畫面的動作），共用 ../../config.js、../../vendor；配色深藍＋珊瑚橘（每個題目配色要不同）；課程名稱「居家小管家」，teacher.html 的 COURSE_PATH 決定班級連結指向哪個資料夾
- 部署：GitHub main → Vercel 自動部署；分支有預覽網址

## 規則
- 介面文字繁體中文、台灣用語
- 手機 400px 寬不能橫向捲動
- 不放學生姓名、帳號、照片；老師姓名視需要拿掉
- API 金鑰只放 Vercel 環境變數，不進 repo（OAuth 用戶端 ID 與 Apps Script 網址可公開）
- 學生 Email、姓名只存在老師的試算表，不進 repo

## 工作方式
- 大改動先列計畫，確認後再動手
- 每完成一件事就 commit，訊息用中文
- 改完截圖檢查電腦版和手機版
- 不 force push main
