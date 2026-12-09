# 現有 Codebase 精準微調 Prompt（1-Shot 後第二輪優化）

請在現有 codebase 上進行以下 5 項精準視覺與敘事微調，**務必保留所有已正常運作的優點**（包括統一建築網格對齊、Preloader 絲線連接與加速收尾、`overflow-x: clip` 正常 sticky、`µm` 單位大小寫、Section 5 零尾頁空滾與零 Console Error）：

### 1. Header 視覺風格統一（`src/components/Header.tsx`）
- **左上角品牌字樣**：目前純細黑體 `STRATA` 與全站多線條建築風格不搭；請改用輕量 **`Monoton`** 字體（搭配極細 `1px` 線框立方體微標）呼應品牌基因。
- **右上角語言切換（`繁 / EN`）**：移除目前笨重的實心黑底方塊，改為與全站 Architectural Wireframe 一致的極簡設計（例如輕量純文字配 `1px solid #111111` 底線標示當前語言），降低視覺鈍重感。

### 2. Hero 強化 Studio Name 焦點與收緊 Sub-heading 位置（`src/three/HeroPrinterGroup.ts`、`src/three/StrataWordmark3D.ts`、`src/App.tsx`）
- **建立線條主次（Figure-Ground Hierarchy）**：將打印機龍門架、料盤與底板的線條顏色調淡為建築草圖石墨灰（`#8A8A8A`–`#9A9A9A`），唯獨正在被逐層打印出的 **`STRATA` 立體字維持高對比深黑 `#111111` 實線**，讓視線第一時間鎖定工作室名稱（同時微調 `S / R / A` 線條筆畫交界處，減少雜亂感）。
- **收緊整體比例與 Sub-heading 位置**：將 Hero 3D 打印機整體縮放約 **80%–85%** 並略為上移，讓底部的簡短副標題（`專注客製化小型精密 3D 物件 — 逐層構築・職人手修`）**自然緊貼於打印底板正下方安全留白處**，不要被推到螢幕最底邊緣與主體脫節。

### 3. 強化「正在打印與加工一粒 Cube」，而非純展示一粒 Cube（`src/three/RubiksCubeAssembly.ts`、`src/three/SandingToolsGroup.ts`、`src/three/StageController.ts`）
- **Section 2（Slicing）加入明確的「打印／切片中」線索**：不要只讓拆開的扭計骰凌空浮在畫面中。請在組件正下方加入極簡線框打印底板與建構空間四角參考線，並於逐層生成高度加上一層清晰的**水平切片掃描框（Active Z-Slice Plane）與正在掃描當前層輪廓的噴頭／刀路軌跡線**，隨 `PARM` 鎖定由底向上一層層「印」出拆件，讓畫面明確傳達「3D 打印切片成形」。
- **Section 3（Refining）改為特寫代表性拆件**：不要再展示整顆 27 塊巨型扭計骰（會令打磨工具顯得過小、不像手工精修）。請改為**特寫 1–3 顆代表性獨立打印件（例如 1 顆角塊＋1 顆邊塊）**穩固置中於帶刻度工作墊上，適度放大細目砂紙塊與修邊銼刀的比例，確保工具精準貼合方塊外表面法線偏移（零穿模），一眼即可讀出「小型工作室手工打磨打印件」。

### 4. Section 5 品牌 Logo 與 `STRATA` 間距修正（`src/three/StageController.ts`、`src/three/StrataWordmark3D.ts`）
- 保留目前極具設計感的同心線彩色扭計骰 Logo，但**拉開左側傾側扭計骰 Logo 與右側 `STRATA` 之間的水平間距**，徹底消除扭計骰右下角輕微重疊到 `S` 字左緣的問題。

### 5. 移除預設藍色 Focus 框（`src/index.css`、`src/components/LeftNavRail.tsx`）
- 覆寫瀏覽器預設藍色 focus outline（例如點擊左側導覽 `— 02 切片設定` 時出現的藍框），全站 `:focus-visible` 統一改為符合黑白建築風格的 `1px solid #111111`（`outline-offset: 2px`）。

完成後請執行 `npm run build` 確認零 TypeScript / Vite 編譯錯誤，並保持全站 30–40 秒流暢節奏與 0 Console Error。
