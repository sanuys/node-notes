# 🧩 Nodes-Notes

> **เว็บจดโน้ตสไตล์ Google Keep ที่ลากโน้ตหลายๆ อันมาเชื่อมกันเป็น Node Graph ได้ — เชื่อม Idea เข้าด้วยกัน และคำนวณลำดับ Workflow ว่าโปรเจกต์ควรเริ่มจากตรงไหน**

Nodes-Notes เป็นแอปพลิเคชันแบบ **Local-First SPA** ที่ผสานความเร็วของการจดโน้ตแบบ Google Keep เข้ากับอิสระของการจัดวาง Node Canvas และระบบวิเคราะห์ Dependency Graph (DAG) เพื่อให้คำตอบทันทีว่า *"งานชิ้นไหนเริ่มทำได้ทันที (Start Here)"* และ *"เส้นทางไหนสำคัญที่สุด (Critical Path)"*

---

## ✨ 3 มุมมองที่ซิงก์ข้อมูลชุดเดียวกัน (3 Synchronized Views)

| มุมมอง | บทบาทหลัก | ความสามารถสำคัญ |
| :--- | :--- | :--- |
| 📝 **Keep View (Quick Capture Grid)** | จดเร็ว คัดแยกเร็ว | ช่อง "จดโน้ต..." ด้านบน, Masonry Grid, ปักหมุด (Pin), สีโน้ต 10 เฉดสไตล์ Keep, Checklist, Labels, Archive/Trash |
| 🕸️ **Canvas View (Node-Link Idea Board)** | เชื่อมโยง Idea แบบภาพ | พื้นที่ 2D ไม่จำกัด (`@xyflow/react`), ลากเชื่อมเส้นแบบมีประเภท (`depends_on`, `relates_to`, `evolves_into`), Cluster Frames, Auto-Layout (`@dagrejs/dagre`) |
| 🧭 **Workflow View (Action Plan)** | วางแผนลำดับเริ่มโปรเจกต์ | คำนวณ **Start Here** (`in-degree = 0`), **#1 Recommended First Step** (เรียงตามจำนวนงานลูกที่ปลดล็อก), **Critical Path**, เตือน Circular Dependency และ Export เป็น `TODO.md` |

---

## 🛠️ Tech Stack

- **Core UI:** Vite 6 + React 19 + TypeScript (Strict Mode)
- **Canvas & Layout:** `@xyflow/react` + `@dagrejs/dagre`
- **State & Undo/Redo:** `zustand` + `zundo`
- **Local-First Persistence:** `dexie` (IndexedDB) ผ่าน `NoteStorageAdapter` (พร้อมสลับ/ซิงก์ Cloud ในอนาคต)
- **Icons:** `lucide-react`
- **Core Graph Engine:** Zero-dependency TypeScript (`src/core/graph/workflowAnalyzer.ts`) ทดสอบได้โดยตรงด้วย `node --test` (Node.js v26+)

---

## 📂 โครงสร้างโฟลเดอร์ (Directory Map)

```text
d:\Projects\node-notes\
├── ARCHITECTURE_AND_PRD.md        # เอกสารสถาปัตยกรรมระบบ, สูตรคำนวณ DAG และ Roadmap
├── TODO.md                        # รายการงานแบ่งตาม Phase สำหรับคุยงานกับ Agent
├── README.md                      # ภาพรวมโปรเจกต์และวิธีเริ่มต้นใช้งาน
├── docs/
│   └── MODERN_WEB_STANDARDS.md    # มาตรฐาน Web Platform & Fallback Checklist
├── index.html                     # HTML5 entry (<meta color-scheme>, #a11y-announcer)
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── types/                     # Domain types (NoteNode, NoteEdge, WorkflowAnalysis)
    ├── core/                      # Pure business logic (Zero external dependencies)
    │   ├── graph/                 # workflowAnalyzer.ts + workflowAnalyzer.test.ts
    │   ├── export/                # markdownExporter.ts (Export TODO.md)
    │   └── storage/               # storageAdapter.ts (Local-First / Cloud contract)
    ├── lib/                       # Web Platform utilities (View Transitions, Dialog, Live Region)
    ├── styles/                    # Cascade @layers, light-dark() tokens, Popover/Dialog styles
    ├── store/                     # Unified workspace store types & contracts
    └── features/                  # 3 Views + Modal Editor modules (keep-grid, node-canvas, workflow-planner, note-editor)
```

---

## 🚀 คำสั่งเริ่มต้นใช้งาน (Quickstart)

> **หมายเหตุ:** ใน Phase 0 (โครงสร้างและ Core Engine) ยังไม่จำเป็นต้องติดตั้ง `npm` ก็สามารถรันชุดทดสอบของ Workflow Engine ได้ทันทีด้วย Node.js v26+

```powershell
# 1. ทดสอบ Core Workflow Engine (ทำงานได้ทันทีโดยไม่ต้องลง node_modules)
npm run test:core
# หรือ: node --test src/core/graph/workflowAnalyzer.test.ts

# 2. ติดตั้ง Dependencies สำหรับพัฒนา Phase 1 UI
npm install

# 3. รัน Dev Server & Typecheck
npm run typecheck
npm run dev
```

---

## 📚 เอกสารที่เกี่ยวข้อง
- [ARCHITECTURE_AND_PRD.md](./ARCHITECTURE_AND_PRD.md) — รายละเอียดสถาปัตยกรรม, Data Model, และอัลกอริทึมวิเคราะห์ Workflow
- [TODO.md](./TODO.md) — แผนงานพัฒนาแยกตาม Phase 0–3
- [docs/MODERN_WEB_STANDARDS.md](./docs/MODERN_WEB_STANDARDS.md) — มาตรฐาน HTML/CSS/Overlay/Accessibility ที่ใช้ในโปรเจกต์
