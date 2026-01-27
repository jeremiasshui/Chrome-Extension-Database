# System Design Document (SDD)
# Chrome Extension Database - Skills 模組化架構

## 1. 系統架構

### 1.1 Skills 架構總覽

```mermaid
graph TB
    subgraph Orchestrator Layer
        OR[Core Orchestrator]
        Q[Task Queue]
        OR --> Q
    end
    
    subgraph Skills Layer
        subgraph Collect Skills
            C1[collect.page]
            C2[collect.facebook]
            C3[collect.crawler]
        end
        
        subgraph Screenshot Skills
            S1[screenshot.capture]
            S2[screenshot.upload]
            S3[ocr.extract]
        end
        
        subgraph Text Skills
            T1[text.correct]
            T2[text.polish]
            T3[text.summarize]
        end
        
        subgraph Classify Skills
            CL1[classify.url]
            CL2[classify.topic]
        end
        
        subgraph Sync Skills
            SY1[sync.notion]
            SY2[sync.sheets]
        end
    end
    
    Q --> C1 & C2 & C3
    Q --> S1 & S2 & S3
    Q --> T1 & T2 & T3
    Q --> CL1 & CL2
    Q --> SY1 & SY2
```

### 1.2 Skill 標準介面

```typescript
interface Skill {
  id: string;           // e.g., "text.correct"
  version: string;      // e.g., "1.0.0"
  execute(input: SkillInput): Promise<SkillOutput>;
  validate(input: SkillInput): boolean;
}

interface SkillInput {
  data: any;            // 該 Skill 需要的最小資料
  options?: object;     // 可選配置
}

interface SkillOutput {
  success: boolean;
  data?: any;
  error?: string;
  metadata?: {
    executionTime: number;
    tokensUsed?: number;
  };
}
```

---

## 2. 目錄結構 (Skills 架構)

```
Chrome Extension_Database/
├── manifest.json
├── core/
│   ├── orchestrator.js      # 核心調度器
│   ├── queue.js             # 任務佇列
│   └── registry.js          # Skill 註冊表
├── skills/
│   ├── collect/
│   │   ├── page.skill.js
│   │   ├── facebook.skill.js
│   │   ├── instagram.skill.js
│   │   ├── threads.skill.js
│   │   └── crawler.skill.js   # 深度爬蟲
│   ├── screenshot/
│   │   ├── capture.skill.js
│   │   └── upload.skill.js
│   ├── ocr/
│   │   └── extract.skill.js   # OCR 文字辨識
│   ├── text/
│   │   ├── correct.skill.js   # 錯字修正
│   │   ├── polish.skill.js    # 修辭潤飾
│   │   └── summarize.skill.js
│   ├── classify/
│   │   ├── url.skill.js
│   │   ├── keyword.skill.js
│   │   └── topic.skill.js     # 主題拆分
│   └── sync/
│       ├── notion.skill.js
│       ├── sheets.skill.js
│       └── drive.skill.js
├── popup/
├── background/
├── options/
├── docs/
└── README.md
```

---

## 3. 完整資料模型

### 3.1 CollectedItem (22+ 欄位)

```javascript
{
  // ═══════ 識別資訊 ═══════
  id: "crawl-1704067200-abc123",
  collectedAt: "2026-01-01T23:00:00+08:00",
  
  // ═══════ 來源資訊 ═══════
  source: {
    platform: "crawler",           // page|facebook|instagram|threads|crawler|share
    url: "https://blog.com/post/1",
    parentUrl: "https://blog.com", // 父頁面 (爬蟲追溯)
    domain: "blog.com",
    crawlDepth: 1                  // 爬蟲深度層級
  },
  
  // ═══════ 分類資訊 ═══════
  classification: {
    group: "科技",                 // 主分類
    topic: "AI 工具",              // 細分主題
    topics: ["AI", "效率工具"],    // 多主題 (同頁拆分)
    confidence: 0.92,
    method: "keyword"
  },
  
  // ═══════ 內容資訊 (多版本) ═══════
  content: {
    title: "標題",
    raw: "原始內容文字...",         // 未處理
    corrected: "修正後內容...",     // text.correct 處理後
    polished: "潤飾後內容...",      // text.polish 處理後
    summary: "自動摘要...",         // text.summarize 處理後
    language: "zh-TW"
  },
  
  // ═══════ 作者資訊 ═══════
  author: {
    name: "王小明",
    handle: "@xiaoming",
    profileUrl: "https://..."
  },
  
  // ═══════ 媒體資訊 ═══════
  media: {
    thumbnail: "https://...",
    images: ["url1", "url2"],
    videos: ["url1"],
    screenshot: {
      imageUrl: "https://drive.google.com/...",   // 圖片連結
      ocrText: "OCR 辨識出的文字...",             // OCR 原始結果
      ocrCorrected: "OCR 修正後文字...",          // OCR 經 text.correct
      type: "fullpage"
    }
  },
  
  // ═══════ 互動數據 ═══════
  engagement: {
    likes: 1234,
    comments: 56,
    shares: 78,
    views: 10000
  },
  
  // ═══════ 標籤 ═══════
  tags: ["科技", "AI"],
  autoTags: ["效率", "工具"],
  
  // ═══════ 同步狀態 ═══════
  syncStatus: {
    notion: { synced: false, syncedAt: null, pageId: null },
    sheets: { synced: false, syncedAt: null, rowIndex: null }
  },
  
  // ═══════ 用戶資訊 ═══════
  userNotes: "",
  status: "pending",
  starred: false,
  
  // ═══════ Skills 處理記錄 ═══════
  skillsLog: [
    { skill: "collect.crawler", status: "success", time: 1200 },
    { skill: "text.correct", status: "success", time: 300 },
    { skill: "ocr.extract", status: "skipped", reason: "no screenshot" }
  ]
}
```

---

## 4. Skills 詳細設計

### 4.1 collect.crawler (深度爬蟲)

```javascript
// skills/collect/crawler.skill.js

const CrawlerSkill = {
  id: "collect.crawler",
  version: "1.0.0",
  
  defaultOptions: {
    maxDepth: 2,
    maxPages: 50,
    sameDomainOnly: true,
    delay: 1000,
    excludePatterns: [/login/, /logout/, /\#/, /\.pdf$/]
  },
  
  async execute(input) {
    const { startUrl, options } = input;
    const visited = new Set();
    const results = [];
    
    await this.crawl(startUrl, 0, visited, results, options);
    
    return {
      success: true,
      data: {
        pages: results,
        stats: {
          totalCrawled: results.length,
          startUrl: startUrl
        }
      }
    };
  },
  
  async crawl(url, depth, visited, results, options) {
    if (depth > options.maxDepth) return;
    if (visited.has(url)) return;
    if (results.length >= options.maxPages) return;
    
    visited.add(url);
    
    // 擷取頁面內容
    const pageData = await this.fetchPage(url);
    pageData.source.crawlDepth = depth;
    pageData.source.parentUrl = depth > 0 ? url : null;
    results.push(pageData);
    
    // 取得頁面中的連結
    const links = this.extractLinks(pageData.html, url, options);
    
    // 遞迴爬取
    for (const link of links) {
      await this.delay(options.delay);
      await this.crawl(link, depth + 1, visited, results, options);
    }
  }
};
```

### 4.2 ocr.extract (OCR 文字辨識)

```javascript
// skills/ocr/extract.skill.js

const OcrSkill = {
  id: "ocr.extract",
  version: "1.0.0",
  
  // 使用 Tesseract.js 或 Google Cloud Vision
  async execute(input) {
    const { imageBlob, language = 'chi_tra+eng' } = input;
    
    try {
      // Option 1: Tesseract.js (本地)
      const result = await Tesseract.recognize(imageBlob, language);
      
      return {
        success: true,
        data: {
          text: result.data.text,
          confidence: result.data.confidence,
          blocks: result.data.blocks  // 文字區塊資訊
        }
      };
    } catch (error) {
      return { success: false, error: error.message };
    }
  }
};
```

### 4.3 text.correct (錯字修正)

```javascript
// skills/text/correct.skill.js

const TextCorrectSkill = {
  id: "text.correct",
  version: "1.0.0",
  
  // 常見錯字對照表
  corrections: {
    "在說": "再說", "以經": "已經", "在見": "再見",
    "那裏": "那裡", "這裏": "這裡", "復雜": "複雜",
    "帳號": "帳號", "登入": "登入", "連結": "連結"
  },
  
  // 標點符號修正
  punctuation: {
    "。。": "。", "，，": "，", "！！": "！",
    "??": "？", "!!": "！"
  },
  
  async execute(input) {
    const { text } = input;
    let corrected = text;
    const changes = [];
    
    // 套用錯字修正
    for (const [wrong, right] of Object.entries(this.corrections)) {
      if (corrected.includes(wrong)) {
        changes.push({ from: wrong, to: right });
        corrected = corrected.replaceAll(wrong, right);
      }
    }
    
    // 套用標點修正
    for (const [wrong, right] of Object.entries(this.punctuation)) {
      corrected = corrected.replaceAll(wrong, right);
    }
    
    // 移除多餘空格
    corrected = corrected.replace(/\s+/g, ' ').trim();
    
    return {
      success: true,
      data: {
        original: text,
        corrected: corrected,
        changes: changes,
        changeCount: changes.length
      }
    };
  }
};
```

### 4.4 text.polish (修辭潤飾)

```javascript
// skills/text/polish.skill.js

const TextPolishSkill = {
  id: "text.polish",
  version: "1.0.0",
  
  // 可呼叫 LLM API 進行潤飾，或使用規則
  async execute(input) {
    const { text, mode = 'basic' } = input;
    
    if (mode === 'basic') {
      // 基本規則處理
      return this.basicPolish(text);
    } else if (mode === 'ai') {
      // AI 潤飾 (需要 API)
      return this.aiPolish(text);
    }
  },
  
  basicPolish(text) {
    let polished = text;
    
    // 移除冗餘詞
    const redundant = ["然後就是說", "就是那個", "其實就是"];
    for (const r of redundant) {
      polished = polished.replaceAll(r, "");
    }
    
    // 統一格式
    polished = polished
      .replace(/\n{3,}/g, '\n\n')  // 最多兩個換行
      .replace(/\s{2,}/g, ' ');     // 最多一個空格
    
    return {
      success: true,
      data: { polished }
    };
  }
};
```

### 4.5 classify.topic (主題拆分)

```javascript
// skills/classify/topic.skill.js

const TopicSplitSkill = {
  id: "classify.topic",
  version: "1.0.0",
  
  // 分隔符偵測
  separators: [
    /^#{1,3}\s+/gm,           // Markdown 標題
    /^[\d]+\.\s+/gm,          // 數字列表
    /^[-*]\s+/gm,             // 符號列表
    /\n{2,}/g                  // 空行分隔
  ],
  
  async execute(input) {
    const { content, title } = input;
    
    // 偵測內容區塊
    const blocks = this.detectBlocks(content);
    
    // 為每個區塊分類主題
    const topics = blocks.map(block => ({
      content: block.text,
      topic: this.classifyBlock(block.text),
      startIndex: block.start,
      endIndex: block.end
    }));
    
    return {
      success: true,
      data: {
        originalTitle: title,
        topicCount: topics.length,
        topics: topics
      }
    };
  },
  
  detectBlocks(content) {
    // 使用標題/列表/空行分割內容區塊
    const blocks = [];
    // ... 區塊偵測邏輯
    return blocks;
  },
  
  classifyBlock(text) {
    // 使用 classify.keyword Skill
    // 返回該區塊的主題標籤
  }
};
```

---

## 5. Orchestrator (調度器)

### 5.1 Pipeline 定義

```javascript
// core/orchestrator.js

const PIPELINES = {
  // 基本收集流程
  'collect-basic': [
    'collect.page',
    'classify.url',
    'classify.keyword'
  ],
  
  // 帶截圖的收集
  'collect-with-screenshot': [
    'collect.page',
    'screenshot.capture',
    'screenshot.upload',
    'ocr.extract',
    'text.correct',      // 修正 OCR 文字
    'classify.url'
  ],
  
  // 完整處理流程
  'collect-full': [
    'collect.page',
    'text.correct',
    'text.polish',
    'classify.url',
    'classify.keyword',
    'classify.topic'
  ],
  
  // 深度爬蟲流程
  'crawl-deep': [
    'collect.crawler',
    { forEach: 'pages', run: [
      'text.correct',
      'text.polish',
      'classify.topic'
    ]}
  ]
};
```

### 5.2 執行流程

```mermaid
sequenceDiagram
    participant U as User
    participant O as Orchestrator
    participant Q as Queue
    participant S as Skills
    participant ST as Storage
    
    U->>O: 請求收集
    O->>O: 選擇 Pipeline
    O->>Q: 加入任務
    
    loop 每個 Skill
        Q->>S: 執行 Skill
        S->>S: 處理 (最小上下文)
        S->>Q: 回傳結果
        Q->>Q: 更新任務狀態
    end
    
    Q->>ST: 儲存結果
    Q->>O: Pipeline 完成
    O->>U: 通知完成
```

---

## 6. Google Sheets 欄位對照 (22欄)

| Col | 欄位 | 資料路徑 |
|-----|------|----------|
| A | ID | `id` |
| B | 收集時間 | `collectedAt` |
| C | 來源平台 | `source.platform` |
| D | **來源頁面** | `source.parentUrl` |
| E | 分類群組 | `classification.group` |
| F | **主題** | `classification.topic` |
| G | 標題 | `content.title` |
| H | **原始內容** | `content.raw` |
| I | **修正內容** | `content.corrected` |
| J | **潤飾內容** | `content.polished` |
| K | 作者 | `author.name` |
| L | 原始連結 | `source.url` |
| M | **截圖圖片** | `media.screenshot.imageUrl` |
| N | **截圖OCR** | `media.screenshot.ocrText` |
| O | 縮圖 | `media.thumbnail` |
| P | 按讚 | `engagement.likes` |
| Q | 留言 | `engagement.comments` |
| R | 分享 | `engagement.shares` |
| S | 標籤 | `tags` |
| T | 同步Notion | `syncStatus.notion.synced` |
| U | 備註 | `userNotes` |
| V | 狀態 | `status` |

---

## 7. 錯誤處理策略

### 7.1 Skill 級別錯誤隔離

```javascript
// 每個 Skill 獨立錯誤處理
const result = await skill.execute(input);

if (!result.success) {
  // 記錄錯誤但繼續流程
  item.skillsLog.push({
    skill: skill.id,
    status: 'failed',
    error: result.error
  });
  
  // 決定是否可跳過
  if (skill.required) {
    throw new PipelineError(skill.id, result.error);
  }
  // 可選 Skill 失敗，繼續執行
}
```

### 7.2 重試機制

```javascript
const RETRY_CONFIG = {
  maxRetries: 3,
  backoff: [1000, 2000, 4000],  // 指數退避
  retryableErrors: ['NETWORK_ERROR', 'RATE_LIMIT']
};
```

---

## 8. 效能優化

| 策略 | 說明 |
|------|------|
| 最小上下文 | 每個 Skill 只接收必要資料 |
| 平行執行 | 無依賴的 Skills 可並行 |
| 快取 | 分類結果、常見錯字表快取 |
| 批次處理 | 多筆資料批次同步 |
| 延遲載入 | Skills 按需載入 |
