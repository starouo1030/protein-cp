# 蛋白 CP · HK（蛋白質性價比計算機 PWA）

專為香港超市及網購（HKTVmall、iHerb、Myprotein、Decathlon、百佳、惠康）設計的**一頁免滾動**手機離線 PWA，輸入包裝資料即刻算出**每克蛋白質價格（HK$/g）**，並對照香港五大分類市場基準。

## 功能特色

- **一頁免滾動單屏設計**：手機開啟後無需上下捲動即可完成輸入並看清所有指標（每克蛋白價錢、5 段香港基準尺、每 25g 成本、總蛋白、純度／濃度與熱量比）。
- **每份／每 100g 雙向智慧聯動**：兩格同時常駐免切換，最後輸入哪一格即以該格計算，另一格自動以灰字顯示推算參考值。
- **五大香港市場基準（2026年12月參考，門檻可自訂）**：獨立區分濃縮／混合乳清 (WPC)、分離／水解乳清 (WPI/WPH)、蛋清蛋白粉、植物蛋白粉與日常高蛋白食物，內建 25 款香港真實參考品一鍵試算。
- **超市細節防呆**：液體 (`ml/L`) 自動改顯蛋白濃度而非純度 %；日常食物提供罐頭瀝乾重提醒；售價內嵌外幣換算（HKD / USD / GBP / TWD / JPY）。
- **完全離線與設定備份**：支援 iOS / Android 加入主畫面離線使用，自訂門檻與匯率可匯出／匯入 JSON 備份。

## 本機開發與測試

```bash
npm install
npm run dev
npm run test
npm run build
```

## 免費部署到 HTTPS（出街逛超市安裝為手機 App）

- **GitHub Pages**：推送至 GitHub `main` 分支，於 Repo **Settings → Pages → Source** 選擇 **GitHub Actions**，即自動建置發佈至 HTTPS 網址。
- **Cloudflare Pages / Vercel / Netlify**：直連 Repo，Build Command 填 `npm run build`，Output Directory 填 `dist`。
- **手機安裝**：iPhone Safari 點「分享 → 加入主畫面」；Android Chrome 點「安裝應用程式」。

## 版權聲明

Copyright © 2026 staria. All Rights Reserved.  
本專案保留所有權利。未經作者書面授權，嚴禁任何形式之複製、修改、散佈、轉載或商業使用（詳見 [LICENSE](./LICENSE)）。
