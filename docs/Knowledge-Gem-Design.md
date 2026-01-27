# PRD/SDD Knowledge Gem System
# 專案標準化知識庫

## 概述

這是一個可重用的「知識寶石」(Knowledge Gem) 系統，整合了業界最佳實踐的 PRD/SDD 標準，
讓每個新專案都能依循這些規格進行規劃和設計。

---

## 📁 Knowledge Gem 結構

```
.agent/
├── gems/
│   └── prd-sdd-standards/
│       ├── gem.config.yaml           # Gem 配置
│       ├── templates/
│       │   ├── PRD-template.md       # PRD 模板
│       │   ├── SDD-template.md       # SDD 模板
│       │   ├── ADR-template.md       # 架構決策記錄模板
│       │   └── RFC-template.md       # RFC 提案模板
│       ├── checklists/
│       │   ├── prd-checklist.md      # PRD 檢查清單
│       │   ├── sdd-checklist.md      # SDD 檢查清單
│       │   └── quality-checklist.md  # 品質檢查清單
│       ├── standards/
│       │   ├── google-aips.md        # Google AIPs 精華
│       │   ├── design-doc-guide.md   # Google Design Doc 結構
│       │   ├── c4-model.md           # C4 架構圖指南
│       │   ├── iso-25010-quality.md  # ISO 25010 品質模型
│       │   └── ieee-standards.md     # IEEE 830/1016 摘要
│       ├── workflows/
│       │   └── new-project.md        # 新專案工作流程
│       └── questionnaire/
│           └── project-questions.md  # 專案需求問卷
└── workflows/
    └── start-project.md              # 啟動專案的 workflow
```

---

## 使用方式

當您開始新專案時，只需說：

```
/start-project
```

系統會自動：
1. 詢問您專案相關問題
2. 根據標準生成 PRD
3. 生成 SDD 架構文件
4. 建立專案結構

---

## 資源可及性報告

### ✅ 可直接存取的資源

| 資源 | URL | 狀態 |
|------|-----|------|
| Google AIPs | aip.dev | ✅ 可存取 |
| Google API Design Guide | cloud.google.com/apis/design | ✅ 可存取 |
| Google Engineering Practices | google.github.io/eng-practices | ✅ 可存取 |
| Google Tech Writing | developers.google.com/tech-writing | ✅ 可存取 |
| Amazon Working Backwards | workingbackwards.com | ✅ 可存取 |
| Azure Architecture Center | learn.microsoft.com/azure/architecture | ✅ 可存取 |
| C4 Model | c4model.com | ✅ 可存取 |
| ADR | adr.github.io | ✅ 可存取 |
| arc42 | arc42.org | ✅ 可存取 |
| designdocs.dev | designdocs.dev | ✅ 可存取 |
| React RFCs | github.com/reactjs/rfcs | ✅ 可存取 |
| Rust RFCs | github.com/rust-lang/rfcs | ✅ 可存取 |
| Kubernetes KEPs | github.com/kubernetes/enhancements | ✅ 可存取 |
| Design Docs at Google (Malte Ubl) | industrialempathy.com | ✅ 可存取 |

### ⚠️ 需要您提供的資源

| 資源 | 原因 | 建議格式 |
|------|------|----------|
| **IEEE 830-1998** (SRS 標準) | 需付費購買 | PDF |
| **IEEE 1016-2009** (SDD 標準) | 需付費購買 | PDF |
| **ISO/IEC 25010** | 網站阻擋 (406 錯誤) | PDF |
| Maven 課程內容 | 付費課程 | 筆記/PDF |
| Axton YouTube 影片筆記 | 影片需手動整理 | 筆記 |
| Nick Saraev 影片筆記 | 影片需手動整理 | 筆記 |

---

## 下一步

請提供以下資料，我會整合進 Knowledge Gem：

1. **IEEE 830-1998 PDF** 或相關筆記
2. **IEEE 1016-2009 PDF** 或相關筆記  
3. **ISO/IEC 25010** 品質模型資料
4. **Maven 課程** 的重點筆記
5. **Axton YouTube** 的 MAPS 框架筆記
6. **Nick Saraev** 的 Agentic Workflows 筆記
