# 🧩 Nodes-Notes

> **เว็บจดโน้ตสไตล์ Google Keep ที่ลากโน้ตหลายๆ อันมาเชื่อมกันเป็น Node Graph ได้ — เชื่อม Idea เข้าด้วยกัน และคำนวณลำดับ Workflow ว่าโปรเจกต์ควรเริ่มจากตรงไหน**

**Nodes-Notes** เป็นแอปพลิเคชันแบบ **Local-First PWA** ที่ผสานความเร็วของการจดโน้ตแบบ Google Keep เข้ากับ Node Canvas 2 มิติ (`@xyflow/react`) และเครื่องมือวิเคราะห์ Dependency Graph (DAG) เพื่อให้คำตอบทันทีว่า *"งานชิ้นไหนเริ่มทำได้ทันที (Start Here)"*, *"เส้นไหนเชื่อมจากโหนดไหนไปโหนดไหน"* และ *"สายงานไหนสำคัญที่สุด (Critical Path)"* โดยข้อมูลทั้งหมดจัดเก็บแบบออฟไลน์ใน **IndexedDB** บนเครื่องผู้ใช้

---

## 📸 ตัวอย่างการใช้งานจริง (Live Walkthrough)

### 1. จดโน้ตด่วนและคัดแยกในมุมมอง Keep (`Keep View`)
ใช้ **Quick Capture Bar** ด้านบนเพื่อสร้างโน้ตข้อความหรือเช็กลิสต์ได้ทันที พร้อมระบบปักหมุด (Pin), สีโน้ต 10 เฉด, ตัวกรองตามสถานะ (`ไอเดีย`, `ต้องทำ`, `กำลังทำ`, `เสร็จแล้ว`), ป้ายกำกับ (`#Labels`), คลังเก็บ (Archive) และถังขยะ (Trash)

![Keep Grid View](./docs/screenshots/01-keep-view.png)

### 2. เชื่อมความสัมพันธ์ระหว่างโน้ตบนกระดาน 2 มิติ (`Canvas View`)
สลับมาที่ **Canvas** เพื่อจัดกลุ่มด้วย Cluster Frames ลากเชื่อมเส้นจาก **จุดออกด้านขวา (OUT — สีส้ม)** ไปยัง **จุดรับเข้าด้านซ้าย (IN — สีฟ้า)** พร้อมเลือกชนิดความสัมพันธ์ (`depends_on`, `relates_to`, `evolves_into`):
- คลิกหรือนำเมาส์ไปชี้ที่การ์ดเพื่อดูเส้นทาง **`ต้นทาง → ปลายทาง`**, ป้าย **`📥 ปลายทางที่รับต่อ` / `📤 ต้นทางที่ส่งมา`**, และตัวนับ `← เข้า / ออก →`
- ในแถบ **โน้ตที่เลือก** ด้านบน มีชิป **รับจาก (In)** และ **เชื่อมต่อไป (Out)** สำหรับคลิกกระโดดไปยังโน้ตต้นทาง/ปลายทาง หรือกด **จัดเรียง LR / TB** (`@dagrejs/dagre`) อัตโนมัติ

![Node Canvas View](./docs/screenshots/02-canvas-view.png)

### 3. วิเคราะห์ลำดับเริ่มงานและส่งออก `TODO.md` (`Workflow View`)
มุมมอง **Workflow Planner** คำนวณกราฟความสัมพันธ์แบบเรียลไทม์:
- แนะนำ **`#1 Recommended Start Here`** (งานที่ไม่มีเงื่อนไขขวางกั้นและปลดล็อกงานถัดไปมากที่สุด)
- จัดกลุ่มลำดับขั้นตาม Wave (**Stage 1, Stage 2, ...**) พร้อมคำนวณ **🔥 Critical Path** และเตือน **Circular Dependency** อัตโนมัติ
- กด **Copy TODO.md** หรือ **Download TODO.md** เพื่อนำไปวางใช้งานต่อได้ทันที

![Workflow Planner View](./docs/screenshots/03-workflow-view.png)

### 4. แนะนำการเชื่อมไอเดียอัตโนมัติแบบออฟไลน์ (`Smart Idea Linker`)
กดปุ่ม **เชื่อมไอเดีย** บนแถบด้านบนเพื่อวิเคราะห์โน้ตที่ยังไม่เชื่อมกันด้วย `Intl.Segmenter('th')` + IDF-weighted overlap + ป้ายกำกับร่วม + กลุ่มเดียวกัน พร้อมแนะนำทิศทาง (`depends_on` / `evolves_into` / `relates_to`) และกด **เชื่อมเลย** ในคลิกเดียว (ทำงานในเบราว์เซอร์ 100% ไม่ส่งข้อมูลออกนอกเครื่อง)

![Smart Idea Linker Popover](./docs/screenshots/04-idea-linker.png)

---

## ✨ ความสามารถหลัก (Features)

| มุมมอง / เครื่องมือ | บทบาทหลัก | ความสามารถสำคัญ |
| :--- | :--- | :--- |
| 📝 **Keep View** | จดเร็ว คัดแยกเร็ว | Quick Capture Bar, ปักหมุด (Pin), สีโน้ต 10 เฉด, Checklist, Labels, Archive/Trash, Filter Bar |
| 🕸️ **Canvas View** | เชื่อมโยง Idea แบบภาพ | `@xyflow/react` + `@dagrejs/dagre` Auto-Layout (`LR`/`TB`), Cluster Frames (`NodeResizer`), ป้ายเส้นทาง `ต้นทาง → ปลายทาง` และชิป **รับจาก (In)** / **เชื่อมต่อไป (Out)** |
| 🧭 **Workflow View** | วางแผนลำดับเริ่มโปรเจกต์ | คำนวณ **Start Here**, **#1 Recommended**, Execution Stages, **Critical Path**, Cycle Warning และ Export `TODO.md` |
| ✨ **Smart Idea Linker** | จับคู่โน้ตที่เกี่ยวข้อง | ตัดคำภาษาไทย-อังกฤษแบบ Local-First ด้วย `Intl.Segmenter('th')` + IDF scoring (bounded top-K) |
| 🗂️ **Multi-Board & Backup** | แยกโปรเจกต์ & สำรองข้อมูล | สลับ/สร้าง/เปลี่ยนชื่อ/ลบหลายบอร์ด, Export & Import JSON (`schemaVersion: 1`) พร้อม Deep Schema Validation |
| 📴 **Offline PWA** | ใช้งานได้แม้ไม่มีอินเทอร์เน็ต | `manifest.webmanifest` + Service Worker (`public/sw.js`) แคช App Shell และ Assets แบบ same-origin |

---

## ⌨️ คีย์ลัดการใช้งาน (Keyboard Shortcuts)

> คีย์ลัดจะหยุดทำงานอัตโนมัติขณะพิมพ์ในช่องข้อความ หรือขณะเปิดหน้าต่างแก้ไขโน้ต (`<dialog open>`)

| คีย์ลัด | คำสั่ง |
| :--- | :--- |
| `N` | สร้างโน้ตใหม่และเปิดหน้าต่างแก้ไขทันที |
| `1` / `2` / `3` | สลับมุมมอง **Keep** / **Canvas** / **Workflow** |
| `/` | โฟกัสช่องค้นหาโน้ต, เนื้อหา หรือป้ายกำกับ |
| `?` | เปิดหน้าต่างสรุปคีย์ลัดการใช้งาน |
| `Ctrl + Z` / `Cmd + Z` | ย้อนกลับ (Undo) |
| `Ctrl + Shift + Z` / `Ctrl + Y` | ทำซ้ำ (Redo) |

---

## 🛡️ Security & Local-First Design
- **Deep JSON Import Guard (`snapshotValidator.ts`):** ตรวจขนาดไฟล์สูงสุด `5 MB`, จำกัดจำนวนโน้ต/กลุ่ม/เส้นเชื่อม, ตรวจชนิดตัวแปร/enum/ค่าพิกัด `Number.isFinite`, ป้องกันคีย์ `__proto__` / `constructor` / `prototype` และตัวคั่น `:` ใน ID
- **Non-Destructive Board Import (`dexieStorageAdapter.ts`):** หากนำเข้าไฟล์ `.json` ที่มี `board.id` ชนกับบอร์ดเดิมที่มีอยู่ใน IndexedDB ระบบจะสร้าง ID ใหม่ให้โดยอัตโนมัติเพื่อไม่ให้เขียนทับข้อมูลเดิม
- **Bounded Compute & Safe Export:** จำกัดจำนวนโน้ตตั้งต้นใน `suggestIdeaLinks` (`MAX_SUGGESTION_CANDIDATE_NOTES = 250`), ใช้ `Object.create(null)` กับ `blockedByMap`, และล้างอักขระขึ้นบรรทัดใหม่/ควบคุมก่อนสร้าง `TODO.md`
- **PWA Cache & Browser Headers:** Service Worker ตรวจสอบ `response.type === 'basic'` และป้องกันการแคช HTML ทับไฟล์ assets พร้อมกำหนด Security Headers (`Content-Security-Policy` + `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `X-Content-Type-Options: nosniff`) ใน `public/_headers` และ `vite.config.ts` (`sourcemap: false`)

---

## 🛠️ Tech Stack

- **Core UI:** Vite 6 + React 19 + TypeScript 5.7 (Strict Mode)
- **Canvas & Layout:** `@xyflow/react` + `@dagrejs/dagre`
- **State & Undo/Redo:** `zustand` + `zundo`
- **Local-First Persistence:** `dexie` (IndexedDB) ผ่าน `NoteStorageAdapter`
- **Icons:** `lucide-react`
- **Unit Tests:** Built-in `node --test` (Node.js v26+ Native Type Stripping)

---

## 📂 โครงสร้างโปรเจกต์ (Directory Map)

```text
node-notes/
├── ARCHITECTURE_AND_PRD.md        # สถาปัตยกรรมระบบ, อัลกอริทึม DAG และ Roadmap
├── TODO.md                        # บันทึกรายการงานแต่ละ Phase
├── README.md                      # คู่มือและตัวอย่างการใช้งานพร้อมภาพหน้าจอ
├── docs/
│   ├── MODERN_WEB_STANDARDS.md    # มาตรฐาน HTML/CSS/Popover/Dialog/Accessibility
│   └── screenshots/               # ภาพหน้าจอตัวอย่างสำหรับ README
├── public/
│   ├── _headers                   # Security headers สำหรับ Static Host
│   ├── icon.svg                   # ไอคอนแอป PWA (Static SVG)
│   ├── manifest.webmanifest       # PWA Web App Manifest
│   └── sw.js                      # Service Worker (Offline App Shell Cache)
├── index.html
├── package.json
├── tsconfig.json
├── vite.config.ts
└── src/
    ├── types/                     # Domain types (NoteNode, NoteEdge, WorkflowAnalysis)
    ├── core/
    │   ├── export/                # markdownExporter.ts (Export TODO.md)
    │   ├── graph/                 # workflowAnalyzer.ts, ideaLinker.ts + tests
    │   └── storage/               # storageAdapter.ts, dexieStorageAdapter.ts, snapshotValidator.ts + test
    ├── lib/                       # View Transitions, Dialog fallback, Live Region, Shortcuts
    ├── styles/                    # Cascade @layers, light-dark() design tokens, overlays
    ├── store/                     # Zustand + Zundo store และ multi-board persistence
    └── features/                  # boards, data-transfer, idea-linker, keep-grid, node-canvas, note-editor, shortcuts, workflow-planner
```

---

## 🚀 คำสั่งเริ่มต้นใช้งาน (Quickstart)

```powershell
# 1. ติดตั้ง Dependencies
npm install

# 2. รันโหมดพัฒนา (Dev Server ที่ http://localhost:5173)
npm run dev

# 3. ตรวจสอบ TypeScript และรัน Unit Tests (Workflow, Idea Linker, Snapshot Validator)
npm run typecheck
npm run test:core

# 4. Build สำหรับ Production และพรีวิว PWA พร้อม Security Headers
npm run build
npm run preview
```

---

## 📚 เอกสารที่เกี่ยวข้อง
- [ARCHITECTURE_AND_PRD.md](./ARCHITECTURE_AND_PRD.md) — รายละเอียดสถาปัตยกรรม, Data Model และสูตรคำนวณ DAG
- [TODO.md](./TODO.md) — สรุปพัฒนาการและ Roadmap ของโปรเจกต์
- [docs/MODERN_WEB_STANDARDS.md](./docs/MODERN_WEB_STANDARDS.md) — มาตรฐาน HTML/CSS/Overlay/Accessibility ที่ใช้ตลอดทั้งโปรเจกต์
