# 專案：打地鼠 App Inventor 助手
給國中學生用的 App Inventor 打地鼠（宜蘭縣資訊科技競賽 APP 組比賽版九宮格）分段教學網頁：口訣「想、擺、抽、打、停、升」，含 V2 九計時器進階版，A1-1 起一頁一個概念，可開成置頂浮動視窗邊看邊做。

## 技術
- 純 HTML／CSS／JS，單檔 index.html（置頂浮動用 Document Picture-in-Picture，Chrome／Edge）
- 部署：GitHub main → Vercel 自動部署；分支有預覽網址

## 規則
- 介面文字繁體中文、台灣用語
- 手機 400px 寬不能橫向捲動
- 不放學生姓名、帳號、照片；老師姓名視需要拿掉
- API 金鑰只放 Vercel 環境變數，不進 repo

## 工作方式
- 大改動先列計畫，確認後再動手
- 每完成一件事就 commit，訊息用中文
- 改完截圖檢查電腦版和手機版
- 不 force push main
