# 🧩 System Architecture & PRD: Nodes-Notes

> **Product Brief:** *"เว็บจดโน้ตเหมือน Google Keep แต่สามารถลากโน้ตหลายๆ อันมาเชื่อมกันและเอาไว้เชื่อม Idea เข้ามาไว้ด้วยกันและวางแผน workflow ว่าโปรเจ็คควรเริ่มจากตรงไหน"*

เอกสารฉบับนี้กำหนดสถาปัตยกรรมระบบ (System Architecture), โมเดลข้อมูลกลาง (Unified Data Model), อัลกอริทึมวิเคราะห์ลำดับงาน (Workflow Planning Engine), มาตรฐาน Web Platform และแผนการพัฒนาเป็นเฟสสำหรับ **Nodes-Notes**

---

## 1. ภาพรวมผลิตภัณฑ์และคุณค่าหลัก (Product Vision & Core Value)

เครื่องมือจดบันทึกทั่วไป (เช่น Google Keep) เก่งเรื่อง **ความเร็วในการจดและจัดหมวดหมู่แบบ Grid** แต่ขาดความสามารถในการเชื่อมโยงความสัมพันธ์ระหว่างไอเดียหลายๆ ชิ้น ในทางกลับกัน เครื่องมือ Flowchart/Canvas ทั่วไปมักเริ่มต้นช้า ไม่เหมาะกับการจดบันทึกประจำวัน และไม่ช่วยคำนวณว่า **"เมื่อเชื่อมไอเดียทั้งหมดแล้ว ควรลงมือทำอันไหนก่อนเป็นอันดับแรก"**

**Nodes-Notes** แก้ปัญหานี้ด้วยการรวม **3 มุมมองบนข้อมูลชุดเดียวกัน (Single Source of Truth)**:
1. **📝 Keep View (Quick Capture Grid):** จดไอเดียทันทีแบบไร้แรงเสียดทาน, ปักหมุด, เปลี่ยนสี, ทำ Checklist และติด Label
2. **🕸️ Canvas View (Node-Link Idea Board):** ลากโน้ตใบเดียวกันมาวางบนผืนผ้าใบ 2D เพื่อลากเส้นเชื่อมความสัมพันธ์ (`depends_on`, `relates_to`, `evolves_into`) และจัดกลุ่มเป็น Cluster
3. **🧭 Workflow View (Action Plan):** แปลงความสัมพันธ์ `depends_on` ให้เป็นแผนการทำงานเป็นขั้น (Stages), ชี้จุด **Start Here** พร้อมคะแนนความสำคัญจากการปลดล็อกงานอื่น, แสดง **Critical Path**, เตือนวงจรวนซ้ำ (Cycle) และส่งออกเป็น `TODO.md` ได้ทันที

---

## 2. สถาปัตยกรรมระบบ (System Architecture)

```mermaid
flowchart TD
    subgraph Views["🖥️ Client Views (3 Synchronized Views)"]
        Keep["📝 Keep View\n(Quick Capture & Masonry Grid)"]
        Canvas["🕸️ Canvas View\n(React Flow + Dagre Layout)"]
        Workflow["🧭 Workflow View\n(Stages, Start Here, Critical Path)"]
        Editor["✏️ Note Editor Modal\n(Native Dialog + Popover Controls)"]
    end

    subgraph State["⚡ Unified Reactive State"]
        Store["Zustand Store + Zundo Undo/Redo\n(Notes, Edges, Groups, Active View)"]
    end

    subgraph Core["🧠 Pure Core Engine (Zero Dependencies)"]
        Analyzer["workflowAnalyzer.ts\n(Kahn Stages, Unlock Impact, Critical Path, Cycle Detect)"]
        Exporter["markdownExporter.ts\n(TODO.md Generator)"]
        Adapter["storageAdapter.ts\n(Persistence Contract)"]
    end

    subgraph Persistence["💾 Storage Layer (Local-First)"]
        IDB["Dexie / IndexedDB\n(Local Boards & Snapshots)"]
        Cloud["Future Cloud Sync\n(Optional OAuth / JSON Backup)"]
    end

    Keep --> Store
    Canvas --> Store
    Workflow --> Store
    Editor --> Store

    Store --> Analyzer
    Store --> Exporter
    Store --> Adapter
    Adapter --> IDB
    Adapter -.-> Cloud
```

---

## 3. โมเดลข้อมูลกลาง (Unified Data Model)

ข้อมูลทุกอย่างถูกเก็บเป็น Snapshot ของ `Board` เพื่อรองรับทั้งโหมด Grid, Node Canvas และ Workflow Analyzer โดยไม่ต้องแปลงโครงสร้างซ้ำซ้อน:

- **`Board`**: `{ id, title, description?, notes, edges, groups, activeView, createdAt, updatedAt }`
- **`NoteNode`**:
  - Identity & Content: `id`, `title`, `body`, `checklist: ChecklistItem[]`, `labels: string[]`
  - Keep Metadata: `color: NoteColor` (10 เฉดสี), `pinned`, `archived`, `trashed`
  - Canvas Metadata: `position: { x, y }`, `groupId?: string`
  - Workflow Metadata: `status: 'idea' | 'todo' | 'in_progress' | 'done'`, `effortMinutes?: number`
  - Timestamps: `createdAt`, `updatedAt`
- **`NoteEdge`**:
  - `id`, `sourceId`, `targetId`, `relation: EdgeRelation`, `label?`
  - ความหมายของ **`EdgeRelation`**:
    1. **`depends_on`** (`sourceId` ต้องทำ/คิดให้เสร็จก่อน `targetId` — ใช้คำนวณ Workflow & Blocking)
    2. **`relates_to`** (เชื่อมไอเดียที่เกี่ยวข้องกัน — **ไม่บล็อก** ลำดับ Workflow)
    3. **`evolves_into`** (แตกไอเดียจากโน้ตเดิมไปสู่แนวคิดใหม่ — **ไม่บล็อก** ลำดับ Workflow แต่ใช้อ้างอิงที่มา)
- **`NoteGroup`**: `{ id, title, color, position, width, height }` สำหรับทำ Cluster Frame บน Canvas

---

## 4. อัลกอริทึมวางแผน Workflow (Workflow Planning Engine)

Engine หลักอยู่ที่ [`src/core/graph/workflowAnalyzer.ts`](./src/core/graph/workflowAnalyzer.ts) โดยทำงานเป็น Pure Function ไม่มี side effects และไม่มี external dependencies:

1. **การคัดกรอง (Active & Incomplete Subgraph):**
   - คัดโน้ตที่ `!archived && !trashed` เป็น Active Notes
   - เส้นเชื่อมที่มีผลต่อการบล็อกคือ `relation === 'depends_on'` ระหว่าง Active Notes ที่ยังไม่ `done` เท่านั้น (หาก Prerequisite มีสถานะ `done` แล้ว ถือว่าปลดล็อกแล้ว)
2. **การจัดลำดับขั้นการทำงาน (Kahn's Topological Sort → Execution Stages):**
   - จัดกลุ่มโน้ตที่ยังไม่เสร็จเป็น `Stage 0, Stage 1, Stage 2, ...`
   - โน้ตที่มีจำนวน Prerequisite ที่ยังไม่เสร็จเท่ากับ `0` จะอยู่ใน **Stage 0 (Start Here)**
3. **การแนะนำจุดเริ่มต้นอันดับ 1 (`recommendedFirstId` & Downstream Unlock Impact):**
   - สำหรับโน้ตทุกตัวใน `Start Here` ระบบคำนวณ `unlocksCount` ด้วยการทำ BFS/DFS นับจำนวนโน้ตที่ยังไม่เสร็จทั้งหมดที่จะถูกปลดล็อกต่อๆ ไปในกราฟ
   - เรียงลำดับคำแนะนำตาม: `unlocksCount` (มากไปน้อย) → `pinned` (`true` ก่อน) → `createdAt` (เก่าก่อน)
4. **การหาสายงานวิกฤต (Critical Path DP):**
   - คำนวณบน Topological Order ของโหนดที่ไม่อยู่ในวงจร โดยใช้ `effortMinutes ?? 1` เป็นน้ำหนัก (หากเท่ากันให้นับจำนวนโหนดที่ยาวกว่า) เพื่อชี้สายโซ่ที่กำหนดระยะเวลาโปรเจกต์ทั้งหมด
5. **การตรวจจับวงจรวนซ้ำ (Cycle Detection) & Isolated Ideas:**
   - โน้ตที่เหลือจากการทำ Kahn's Sort จะถูกระบุใน `cycleNodeIds` และเส้นเชื่อมระหว่างกันใน `cycleEdgeIds` เพื่อให้ผู้ใช้แก้ Dependency loop โดยไม่ทำให้ Stage ที่ไม่เกี่ยวข้องพัง
   - โน้ตที่ไม่มีเส้นเชื่อมเลย (ทั้ง `depends_on`, `relates_to`, `evolves_into`) จะถูกแยกเป็น `isolatedIdeaIds` เพื่อเตือนให้ผู้ใช้ลองเชื่อมเข้ากับแผนงาน

---

## 5. มาตรฐาน Web Platform & UI/UX Architecture

โปรเจกต์นี้ออกแบบ UI ตามแนวทาง Web Standards สมัยใหม่ (รายละเอียดครบใน [`docs/MODERN_WEB_STANDARDS.md`](./docs/MODERN_WEB_STANDARDS.md)):
- **Light/Dark Theme:** ใช้ `<meta name="color-scheme" content="light dark">`, `:root { color-scheme: light dark; }`, ฟังก์ชัน `light-dark()` พร้อม fallback ผ่าน `@media (prefers-color-scheme: dark)`
- **Native Modals (`<dialog>`):** หน้าแก้ไขโน้ตใช้ `<dialog>` + `showModal()`, `closedby="any"` (พร้อม pointerdown/up fallback สำหรับ Safari), `overscroll-behavior: contain` และ `<form method="dialog">`
- **Viewport-Aware Popovers:** ตัวเลือกสี, Labels และเมนู "Connect to…" ใช้ `popover="auto"` ร่วมกับ CSS Anchor Positioning (`position-area`, `position-try-fallbacks`) แบบ Progressive Enhancement ผ่าน `@supports`
- **Same-Document View Transitions:** สลับระหว่าง Keep ↔ Canvas ↔ Workflow ด้วย `document.startViewTransition()` พร้อมเช็ก `prefers-reduced-motion: reduce` และจัดการ Focus Routing หลังเปลี่ยนมุมมอง
- **Accessible Dragging & Linking:** รองรับการลากด้วย Pointer Events (`setPointerCapture`, `touch-action: none`) ควบคู่กับการขยับด้วยคีย์บอร์ด (Arrow Keys), ปุ่มเมนูเชื่อมโน้ตแบบไม่ใช้การลาก (WCAG 2.5.7) และ `aria-live="polite"`

---

## 6. ขอบเขตโมดูล (Module Boundaries)

- `src/types/` — Shared interfaces และ Union types (ห้ามมี runtime dependency)
- `src/core/` — Pure algorithms (`workflowAnalyzer`, `markdownExporter`, `storageAdapter`) ที่ทดสอบได้ทันทีด้วย Node Test Runner
- `src/lib/` — Browser platform wrappers (`webPlatform.ts`)
- `src/styles/` — CSS Cascade Layers (`layers.css`, `tokens.css`, `overlays.css`)
- `src/store/` — Zustand state contract (`workspaceStore.types.ts`)
- `src/features/` — Vertical slices สำหรับ `keep-grid`, `node-canvas`, `workflow-planner`, `note-editor`

---

## 7. แผนพัฒนา 4 เฟส (4-Phase Roadmap)

- **Phase 0: Architecture & Core Foundation** *(เสร็จสิ้น)*
  - วางโครงสร้างโฟลเดอร์, เอกสาร PRD/Standards, CSS Tokens/Layers, Domain Types และ Core DAG Workflow Engine พร้อม Unit Tests
- **Phase 1: Core MVP (3 Synchronized Views)**
  - ติดตั้ง Dependencies (`npm install`) และสร้าง `workspaceStore` (Zustand + Zundo + Dexie)
  - สร้าง Keep Grid (Quick Capture, Pinned/Other, 10 Colors, Checklist, `<dialog>` Editor)
  - สร้าง Node Canvas (`@xyflow/react`, Custom Note Node, Typed Edge Selector)
  - สร้าง Workflow View (Start Here Card, Stages Board, Critical Path Highlight, Export `TODO.md`)
- **Phase 2: Layout, Clusters & Polish**
  - Auto-layout ด้วย `@dagrejs/dagre`, Cluster Frames (`NoteGroup`), ค้นหา/กรองตาม Label/Color/Status, Keyboard Shortcuts และ JSON Backup/Restore
- **Phase 3: Multi-Board Sync & Extensions**
  - Multi-board switcher, PWA Offline Support, และระบบแนะนำการเชื่อมไอเดียอัจฉริยะ (Optional AI Idea Linker)
