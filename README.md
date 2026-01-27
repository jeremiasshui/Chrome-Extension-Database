# 📦 Content Collector - Chrome Extension

一個強大的 Chrome 擴充功能，用於收集和整理網頁內容並同步到 Notion 和 Google Sheets。

## ✨ 功能特色

- 🔗 **一鍵收集** - 快速擷取任何網頁內容
- 📘 **Facebook 支援** - 擷取貼文、作者、互動數據
- 📸 **Instagram 支援** - 收集貼文和 Reels
- 🧵 **Threads 支援** - 擷取連續貼文串
- 📓 **Notion 同步** - 推送到 Notion Database
- 📊 **Google Sheets 同步** - 備份到試算表

## 🚀 快速開始

### 安裝

1. 下載或 clone 此專案
2. 開啟 Chrome，前往 `chrome://extensions/`
3. 啟用「開發人員模式」
4. 點擊「載入未封裝項目」
5. 選擇專案資料夾

### 配置

1. 點擊擴充功能圖示
2. 進入設定頁面
3. 配置 Notion API Token 和 Database ID
4. 配置 Google Sheets 試算表 ID

## 📁 專案結構

```
Chrome Extension_Database/
├── manifest.json           # MV3 配置
├── popup/                  # 彈出視窗介面
├── background/             # 背景服務
├── content/                # 內容腳本
├── options/                # 設定頁面
├── lib/                    # 共用函式庫
├── assets/                 # 靜態資源
└── docs/                   # 文件
```

## 📝 文件

- [PRD - 產品需求文件](docs/PRD.md)
- [SDD - 系統設計文件](docs/SDD.md)

## 🔧 開發

### 需求

- Chrome 88+
- Manifest V3

### 本地開發

1. 在 Chrome 載入擴充功能
2. 修改程式碼後點擊「重新載入」
3. 使用 Chrome DevTools 除錯

## 📄 License

MIT
