# Product Requirements Document (PRD)
# Chrome Extension Database - 模組化 Skills 架構

## 1. 產品概述

### 1.1 產品願景
採用 **模組化 Skills 架構** 的 Chrome 擴充功能，每個功能都是獨立的 Skill 模組，減少 token 消耗與上下文讀取，支援網頁爬蟲、OCR 文字辨識、智能修辭校正。

### 1.2 核心設計理念 - Skills Architecture

```
┌─────────────────────────────────────────────────────────┐
│                    Core Orchestrator                     │
│              (調度器 - 只負責路由與協調)                   │
├─────────────────────────────────────────────────────────┤
│  Skill 1   │  Skill 2   │  Skill 3   │  Skill 4  │ ... │
│  收集器    │  OCR辨識   │  修辭校正   │  分類器   │      │
└─────────────────────────────────────────────────────────┘
```

**每個 Skill 特性:**
- ✅ 單一職責 (Single Responsibility)
- ✅ 獨立執行 (不依賴其他 Skill 狀態)
- ✅ 標準輸入/輸出格式
- ✅ 可獨立測試與更新
- ✅ 最小化上下文 (只傳遞必要資料)

---

## 2. Skills 清單

### 2.1 收集類 Skills

| Skill ID | 名稱 | 輸入 | 輸出 | 說明 |
|----------|------|------|------|------|
| `collect.page` | 網頁收集 | URL | PageData | 擷取單一頁面內容 |
| `collect.facebook` | FB 收集 | DOM | PostData | Facebook 貼文 |
| `collect.instagram` | IG 收集 | DOM | PostData | Instagram 內容 |
| `collect.threads` | Threads 收集 | DOM | ThreadData | Threads 串 |
| `collect.crawler` | **深度爬蟲** | URL, depth | PageData[] | 遞迴爬取所有連結 |

### 2.2 截圖類 Skills

| Skill ID | 名稱 | 輸入 | 輸出 | 說明 |
|----------|------|------|------|------|
| `screenshot.capture` | 截圖擷取 | TabId, Type | ImageBlob | 擷取畫面 |
| `screenshot.upload` | 截圖上傳 | ImageBlob | DriveURL | 上傳到 Drive |
| `ocr.extract` | **OCR 辨識** | ImageBlob | ExtractedText | 圖片轉文字 |

### 2.3 文字處理 Skills

| Skill ID | 名稱 | 輸入 | 輸出 | 說明 |
|----------|------|------|------|------|
| `text.correct` | **錯字修正** | RawText | CorrectedText | 自動修正錯字 |
| `text.polish` | **修辭潤飾** | Text | PolishedText | 改善文句流暢度 |
| `text.summarize` | 摘要生成 | LongText | Summary | 生成摘要 |

### 2.4 分類類 Skills

| Skill ID | 名稱 | 輸入 | 輸出 | 說明 |
|----------|------|------|------|------|
| `classify.url` | URL 分類 | URL | Category | 根據 URL 分類 |
| `classify.keyword` | 關鍵字分類 | Text | Category | 根據內容分類 |
| `classify.topic` | **主題拆分** | Content | Topic[] | 拆分多主題 |
| `classify.similar` | 相似識別 | Items[] | Groups[] | 識別相似內容 |

### 2.5 同步類 Skills

| Skill ID | 名稱 | 輸入 | 輸出 | 說明 |
|----------|------|------|------|------|
| `sync.notion` | Notion 同步 | Item | NotionPage | 同步到 Notion |
| `sync.sheets` | Sheets 同步 | Item | RowIndex | 同步到 Sheets |
| `sync.drive` | Drive 上傳 | File | DriveURL | 上傳檔案 |

---

## 3. 資料欄位設計 (更新版)

### 3.1 Google Sheets 欄位結構 (22 欄)

| Col | 欄位名稱 | 資料來源 | 說明 |
|-----|----------|----------|------|
| A | ID | `id` | 唯一識別碼 |
| B | 收集時間 | `collectedAt` | ISO 時間戳 |
| C | 來源平台 | `source.platform` | FB/IG/Threads/Web/Crawler |
| D | 來源頁面 | `source.parentUrl` | **父頁面 URL (爬蟲來源)** |
| E | 分類群組 | `classification.group` | 智能分類 |
| F | 主題標籤 | `classification.topic` | **拆分後的主題** |
| G | 標題 | `content.title` | 標題 |
| H | 原始內容 | `content.raw` | **原始未修正內容** |
| I | 修正內容 | `content.corrected` | **錯字修正後** |
| J | 潤飾內容 | `content.polished` | **修辭潤飾後** |
| K | 作者 | `author.name` | 作者名稱 |
| L | 原始連結 | `source.url` | 原始 URL |
| M | 截圖-圖片 | `media.screenshot.url` | **截圖圖片連結** |
| N | 截圖-OCR文字 | `media.screenshot.ocrText` | **OCR 辨識文字** |
| O | 縮圖 | `media.thumbnail` | 預覽縮圖 |
| P | 按讚數 | `engagement.likes` | 數字 |
| Q | 留言數 | `engagement.comments` | 數字 |
| R | 分享數 | `engagement.shares` | 數字 |
| S | 標籤 | `tags` | 逗號分隔 |
| T | 已同步Notion | `syncStatus.notion` | TRUE/FALSE |
| U | 備註 | `userNotes` | 用戶筆記 |
| V | 狀態 | `status` | pending/read/archived |

### 3.2 Notion Database 欄位 (22 Properties)

| Property | Type | 說明 |
|----------|------|------|
| 標題 | Title | 內容標題 |
| 來源平台 | Select | 來源類型 |
| **來源頁面** | URL | 父頁面 URL (爬蟲追溯) |
| 分類群組 | Select | 智能分類 |
| **主題** | Multi-select | 拆分後的主題標籤 |
| **原始內容** | Rich text | 未修正內容 |
| **修正內容** | Rich text | 錯字修正後 |
| **潤飾內容** | Rich text | 修辭改善後 |
| 作者 | Text | 作者名稱 |
| 原始連結 | URL | 頁面 URL |
| **截圖圖片** | Files | 截圖檔案 |
| **截圖OCR** | Rich text | OCR 辨識文字 |
| 縮圖 | Files | 預覽圖 |
| 按讚數 | Number | 互動數據 |
| 留言數 | Number | |
| 分享數 | Number | |
| 標籤 | Multi-select | 用戶標籤 |
| 收集時間 | Date | |
| 同步時間 | Date | |
| 備註 | Rich text | |
| 狀態 | Status | |
| 星號 | Checkbox | |

---

## 4. 深度爬蟲功能

### 4.1 爬蟲模式

```
┌─────────────────────────────────────────┐
│           Source Page (入口頁)           │
│  https://example.com/article            │
└─────────────────┬───────────────────────┘
                  │ 發現連結
         ┌────────┼────────┐
         ▼        ▼        ▼
     ┌───────┐┌───────┐┌───────┐
     │Link A ││Link B ││Link C │  ← 第1層
     └───┬───┘└───┬───┘└───┬───┘
         │        │        │
         ▼        ▼        ▼
     ┌───────┐┌───────┐┌───────┐
     │Sub    ││Sub    ││Sub    │  ← 第2層 (可配置深度)
     └───────┘└───────┘└───────┘
```

### 4.2 爬蟲設定

| 設定 | 預設值 | 說明 |
|------|--------|------|
| 最大深度 | 2 | 連結追蹤層數 |
| 同網域限制 | true | 只爬同網域連結 |
| 最大頁數 | 50 | 最多爬取頁數 |
| 排除 Pattern | `[login, logout, #]` | 排除的 URL 模式 |
| 延遲間隔 | 1000ms | 請求間隔 |

### 4.3 多主題拆分

當一個頁面包含多個不同主題時：
- 每個主題獨立儲存為一筆記錄
- 共享相同的 `source.parentUrl` (來源頁面)
- 不同的 `classification.topic` (主題標籤)

**範例:**
```
來源頁面: https://blog.com/weekly-digest

生成記錄 1: { topic: "AI 新聞", parentUrl: "above" }
生成記錄 2: { topic: "美食推薦", parentUrl: "above" }
生成記錄 3: { topic: "旅遊攻略", parentUrl: "above" }
```

---

## 5. 截圖與 OCR 流程

### 5.1 截圖完整流程

```
User Click → screenshot.capture → screenshot.upload (Drive)
                    ↓
              ImageBlob
                    ↓
              ocr.extract → text.correct → text.polish
                    ↓              ↓            ↓
              ocrText      correctedText  polishedText
```

### 5.2 欄位儲存

| 欄位 | 內容 |
|------|------|
| 截圖-圖片 | Google Drive 連結 (可預覽) |
| 截圖-OCR文字 | OCR 辨識出的原始文字 |
| 修正內容 | 經過 `text.correct` 處理後 |
| 潤飾內容 | 經過 `text.polish` 處理後 |

---

## 6. 文字處理 Pipeline

### 6.1 處理流程

```
Raw Text (原始文字)
    ↓
┌───────────────────┐
│ text.correct      │ ← 錯字修正 Skill
│ - 同音字          │
│ - 拼寫錯誤        │
│ - 標點符號        │
└─────────┬─────────┘
          ↓
Corrected Text (修正文字)
          ↓
┌───────────────────┐
│ text.polish       │ ← 修辭潤飾 Skill
│ - 語句通順        │
│ - 贅字刪除        │
│ - 格式統一        │
└─────────┬─────────┘
          ↓
Polished Text (潤飾文字)
```

### 6.2 錯字修正規則範例

```javascript
const CORRECTION_RULES = {
  // 常見錯字
  "在說": "再說",
  "的話": "地話", // 視情況
  "以經": "已經",
  
  // 標點修正
  "。。": "。",
  "，，": "，",
  
  // 空格處理
  "  ": " "
};
```

---

## 7. Skills 架構優勢

### 7.1 減少 Token 消耗

| 傳統方式 | Skills 方式 |
|----------|-------------|
| 每次傳送完整上下文 | 只傳送該 Skill 所需資料 |
| 單體大 Prompt | 多個小型專精 Prompt |
| 錯誤時重跑全部 | 只重跑出錯的 Skill |

### 7.2 錯誤隔離

```
如果 text.correct 出錯:
- ❌ 傳統: 整個流程失敗
- ✅ Skills: 只標記該 Skill 失敗，其他繼續
```

### 7.3 版本管理

- 每個 Skill 獨立版本號
- 可單獨更新某個 Skill
- A/B 測試容易

---

## 8. 使用者故事

### 故事 1: 深度爬蟲收集
> 我在一個技術部落格首頁，想要收集該頁面連結到的所有文章內容，並按主題分類儲存。

### 故事 2: 截圖 OCR 並修正
> 我截取一個含有文字的圖片，系統自動 OCR 辨識，並修正可能的錯字錯誤。

### 故事 3: 多主題來源追溯
> 我收集了 100 筆資料，想要快速找出所有來自同一個來源頁面的不同主題內容。

---

## 9. 里程碑

| 階段 | 內容 | Skills |
|------|------|--------|
| MVP | 基本收集 | collect.*, sync.* |
| v1.0 | OCR 整合 | screenshot.*, ocr.* |
| v1.1 | 文字修正 | text.correct, text.polish |
| v1.2 | 深度爬蟲 | collect.crawler, classify.topic |
| v2.0 | AI 增強 | 所有 Skills 支援 AI 模式 |
