# SASA 數字易經車牌分析系統 V1.0

## 專案內容
- `index.html`：網頁介面
- `styles.css`：RWD 手機／電腦版樣式
- `app.js`：SASA 車牌轉換與磁場分析核心
- `manifest.webmanifest`：PWA 安裝資訊
- `service-worker.js`：離線快取
- `assets/`：PWA 圖示

## 部署到 GitHub Pages 或 Netlify
1. 將整個資料夾內容上傳至 GitHub repository 根目錄。
2. Netlify 選擇 **Add new site → Import an existing project**。
3. 選擇 GitHub repository。
4. Build command 留空；Publish directory 填 `.`。
5. Deploy。部署後必須使用 HTTPS 網址才能安裝 PWA。

## 手機安裝
- Android Chrome：開啟網站 → 瀏覽器選單 →「安裝應用程式」或「新增至主畫面」。
- iPhone Safari：開啟網站 → 分享 →「加入主畫面」。
- Windows Edge／Chrome：網址列的安裝圖示，或瀏覽器選單中的「安裝此網站為應用程式」。
- macOS Chrome／Edge：瀏覽器選單中的安裝選項（依瀏覽器版本而異）。

## 演算法規格摘要
- 字母：A=1 至 N=14；O=16、P=15；Q=17 至 Z=26。
- 字母數值以原車牌順序直接串接，不補前導 0（例如 C=3）。
- 中間的 5 刪除；最前面的 5 保留；最後面的 5 保留並承接前一有效磁場。
- 相鄰兩碼採滑動拆解。
- 00 為伏位並重置承接；其他含 0 組合承接前一有效磁場；若第一組即含 0，伏位起算。
- 開頭 5 所在的首組為伏位。
- 64 組對照表及兩種指定磁場組合，詳見 `app.js`。

## 重要測試提醒
正式公開前，請由 SASA 再確認以下邊界案例：
1. 「5 開頭」在車牌字母轉換串接後，若並非整串第一碼，是否仍應按整串位置判定。
2. 「5 結尾」遇到前一組為特殊承接值時，是否照樣承接該組結果。
3. 主磁場為並列時，副磁場採第二高次數（本版如此實作）。
4. 組合分析只檢查「天醫＋延年」與「生氣＋天醫」兩組是否同時出現，不判斷先後順序。

本系統依 SASA 數字易經規則提供數字磁場參考，不代表對行車安全或人生結果的保證。
