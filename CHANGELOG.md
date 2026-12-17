# Changelog / ประวัติการเปลี่ยนแปลง

Changes to GC-AutoCapture are recorded here, newest first. Each entry includes
an English description and a short Thai summary for everyone on the team.

สรุปสิ่งที่เพิ่ม ปรับ และแก้ไข โดยรายการล่าสุดอยู่ด้านบน

## Unreleased / ยังไม่ออกเวอร์ชัน

### Removed / ลบ

- Remove the retained `GC-AutoCapture-OID-Decode-DEV.js` copy before the user's commit. Make first-A1 and timing fixtures load the canonical main script only, remove the retired OID Content DEV fixture whose source is absent, and remove current DEV usage instructions while preserving historical records.
  - **ไทย:** ลบสำเนา DEV และจุดเรียกใช้ที่เกี่ยวข้อง เหลือชุดตรวจไฟล์หลักสำหรับเตรียม commit
  - **Validation (2026-12-17):** Not tested; static file/reference/diff review and `git diff --check` only. No script or mock execution; no commit or push performed.

### Fixed / แก้ไข

- Accept repeated matching A1 TextFrames inside a work Group when every anchor identifies the same single export frame. Remove the count-only rejection in both the main script and retained DEV copy. Reject any anchor outside all frames, inside overlapping frames, with unreadable bounds, or pointing to a different frame; keep every identifiable affected frame blocked.
  - **ไทย:** รองรับ N1-A1 หลายตัวใน Group ย่อยเมื่อทั้งหมดอยู่กรอบเดียวกัน พร้อมแยกเหตุผลเมื่อ A1 ระบุกรอบไม่ตรงกัน
  - **Validation (2026-12-17):** Not tested; inspected the supplied layer screenshot/error and reviewed source/diff only. Updated mock fixtures for repeated nested groups, mixed separators, contents/barcode fallback, differing frames and partially invalid anchors without execution. `git diff --check` passed; Illustrator positions, OIDs and image output remain unverified.

### Changed / เปลี่ยน

- Promote the first-A1 DEV implementation to the main script as version `1.3.0` after the user reported it was faster. Select the first matching `-A1`/`_A1` per work Group, do not inspect later anchor positions or retry them after a first-anchor failure, and retain `A1Mode=FIRST` in debug logs. Set both main and retained DEV versions to `1.3.0`; update current documentation, version history and mapping fixtures, and make the renamed `tests/first-a1.test.js` target the main script by default with optional `--dev` coverage.
  - **ไทย:** ใช้วิธี A1 ตัวแรกจาก DEV เป็นไฟล์หลัก v1.3.0 ตามผลความเร็วที่ผู้ใช้รายงาน พร้อมปรับเอกสารและชุดทดสอบ
  - **Validation (2026-12-17):** Not tested by the agent; user-reported speed improvement only, without recorded benchmark figures. Static source/diff/version/helper-reference review and `git diff --check` passed. Fixtures updated without execution; native Illustrator mapping, rendering and timing remain unverified by the agent. No commit or tag created.

- Use only the first matching A1 TextFrame in collection traversal order in the DEV copy for a speed comparison. Retain one anchor per Group and read only its bounds; do not fall back to later anchors if the first fails. Keep overlap rejection for that anchor and mark `MAP_GROUP_A1` with `A1Mode=FIRST`. Leave the main script's all-anchor validation unchanged.
  - **ไทย:** DEV ทดลองจับกรอบด้วย A1 ตัวแรก ไม่อ่านพิกัดตัวถัดไป พร้อมระบุโหมดใน log สำหรับเทียบเวลา
  - **Validation (2026-12-17):** Not tested; static source/diff/reference review and `git diff --check` only. Added first-A1 mock fixtures without execution. Main-script SHA256 checked before/after; native traversal order, timing and Illustrator image output remain unverified.

- Promote the Group/A1 implementation from OID Decode DEV to the canonical `GC-AutoCapture.js` at the user's acceptance of version `1.2.6`. Display `AutoCapture v1.2.6`, make group-planning fixtures load the main script, and update current usage, OID rules and version history. Retain the DEV copy as a development reference.
  - **ไทย:** รับ logic Group/A1 และ contents/decode เป็นไฟล์หลัก v1.2.6 พร้อมปรับคู่มือและจุดโหลดชุดทดสอบ
  - **Validation (2026-12-17):** Not tested by the agent; static source/diff, canonical-file/helper references and version review only. `git diff --check` passed. User acceptance is not an automated or Illustrator test result. No commit or tag created; Illustrator image output and performance remain unverified.

- Replace OID Decode DEV's document-wide sources with work groups under the exact `Name` layer. Map each text-bearing `N[digits]` Group by its matching `-A1`/`_A1` TextFrame center, then read unique valid OID contents inside that Group or decode its matching `-BC`/`_BC` fallback, including off-frame barcodes. Preserve duplicate Group identities, reject mapping/value conflicts and skip unmapped frames without renumbering. Remove obsolete OID Variable/Layer, positional barcode and scan-profiling helpers/configuration; retain metadata Variables and export state handling.
  - **ไทย:** DEV จับกรอบจาก A1 ของแต่ละ Group แล้วอ่าน OID เฉพาะใน Group รองรับชื่อ OID หายและ barcode นอกกรอบ พร้อมลบฟังก์ชันเก่าที่เลิกใช้
  - **Validation (2026-12-17):** Not tested; static source/diff/reference and helper-usage review only. Replaced group-planning fixtures and removed retired profiling fixtures without execution. New-file whitespace checks are clean; repository diff retains the pre-existing main-script log whitespace. Illustrator matching, native collections, rendering and performance remain unverified.

- Remove Name-marker collection and per-frame gating from OID Decode DEV. Resolve every detected frame directly through Layer `OID`, bound Variables and barcode decode, retaining OID matching, rejection rules and decoder font/checksum validation. Remove the unused marker collector; keep SKU-specific live-text refresh unchanged.
  - **ไทย:** DEV ไม่ค้นหรือจับคู่ Name marker ก่อนหา OID แล้ว ลดการอ่านพิกัดและตรวจฟอนต์ marker ซ้ำรายกรอบ
  - **Validation (2026-12-17):** Not tested; static source/diff/reference review only. Updated mock cases for all three sources without Name markers, absent Name layers, ignored marker font/overlap and numbering after barcode rejection, without execution. New-file whitespace checks are clean; `git diff --check` retains pre-existing main-script log whitespace. Illustrator speed and image output remain unverified.

- Reorder OID Decode DEV sources to Layer `OID`, then bound OID Variables, then barcode decode. Collect each source once on demand and skip Variable/barcode scans when earlier sources cover all eligible frames. Preserve positional matching and earlier-source empty/invalid/ambiguous decisions; record the actual successful source uniformly in session logs.
  - **ไทย:** Decode DEV อ่าน Layer OID ก่อน แล้ว Variable และ barcode เป็นขั้นสุดท้าย ช่วยหลีกเลี่ยงการสแกนทั้งเอกสารเมื่อมี OID อยู่แล้ว
  - **Validation (2026-12-16):** Not tested; static source/diff review only. Updated priority, lazy-scan, no-source and earlier-source rejection mock cases without running them. `git diff --check` retains the pre-existing main export-log trailing whitespace. Illustrator matching, output and speed remain unverified.

- Report debug step durations as `ElapsedSec` with three decimals in the main and OID Decode DEV scripts, marking durations strictly above the configured 1000 ms threshold with `***`. Add optional aggregated native-property timings, counts, errors and worst access locations for Decode DEV barcode traversal; emit summaries after scanning to keep debug file I/O out of API measurements. Retain OID validation.
  - **ไทย:** เวลา debug เป็นวินาทีพร้อมเครื่องหมายขั้นช้า และแยกเวลาอ่าน Illustrator API ระหว่างค้น barcode ใน Decode DEV
  - **Validation (2026-12-16):** Not tested; inspected the supplied log (15 barcode scans, 6.191–60.901 s; 59 match/decode calls, 0–0.011 s). Added/updated mock cases without execution. Static diff review only; `git diff --check` retains the pre-existing main export-log trailing whitespace. Native timing overhead and Illustrator output require verification.

### Added / เพิ่ม

- Create `GC-AutoCapture-OID-Decode-DEV.js` from the current main script. Prefer decoded contents of a single spatially matched TextFrame whose object name ends in `-BC`/`_BC`; validate every character's font, checksum and decoded OID format/length. Skip barcode failures, duplicates and overlaps with reasons; use the main Variable/Layer OID fallback only when no barcode candidate exists. Collect fallback Variables lazily, retain Name gating and log `Source=Barcode decode` for decoded exports.
  - **ไทย:** เพิ่มสำเนาทดลองหา OID จาก barcode ชื่อวัตถุท้าย BC ภายในกรอบ พร้อมตรวจข้อมูลและบันทึกแหล่งที่มา
  - **Validation (2026-12-16):** Not tested; static source/diff/reference review only. Added standalone mock fixtures without execution. Main script SHA256 checked before/after; `git diff --check` reports existing main export-log trailing whitespace. Illustrator decoded OIDs, native traversal, logs, rendering and performance remain unverified.

- Add the dormant `decodeBarcodeTextFrame(item)` entry point for TextFrames whose object names end in `-BC` or `_BC`, case-insensitively. Reuse the existing per-character font check before passing unchanged contents to `decodeLibre128`; reject ineligible objects and propagate decoding errors without changing the export flow.
  - **ไทย:** เตรียมจุดเรียก decode สำหรับชื่อวัตถุข้อความท้าย BC พร้อมตรวจฟอนต์ทุกอักขระก่อนถอดรหัส ยังไม่เรียกใช้ระหว่างส่งออก
  - **Validation (2026-12-16):** Not tested; static source/diff review only. Extended mock fixtures without execution. `git diff --check` still reports pre-existing trailing whitespace in the main script's export log line; Illustrator font access and decoded values remain unverified.

- Add the dormant ES3 `decodeLibre128(raw)` helper to the main script, adapted from the local Libre Barcode decode trial. Validate framing and checksum; support Code Sets A/B/C, switches, SHIFT and FNC1, and reject unsupported FNC2/FNC3/FNC4. Keep the helper private and uncalled by the current export flow.
  - **ไทย:** เตรียมฟังก์ชันถอดข้อความ Libre Barcode 128 Text ไว้ใช้ภายหลัง พร้อมตรวจ checksum และเพิ่มกรณีทดสอบโดยยังไม่เรียกใช้ในงานส่งออก
  - **Validation (2026-12-16):** Not tested; static source/reference/diff review and `git diff --check` only. Decoder fixtures added without execution; encoded Illustrator text and printed scan quality remain unverified.

### Removed / ลบ

- Remove `GC-AutoCapture-OID-DEV.js`, its dedicated fallback mock suite and the debug suite's `--oid-dev` target. Remove current usage instructions while preserving historical records.
  - **ไทย:** ลบสำเนา OID DEV และจุดเรียกใช้งานที่เกี่ยวข้อง คงประวัติเดิมไว้
  - **Validation (2026-12-16):** Not tested; static file/reference review only.

### Changed / เปลี่ยน

- Apply the OID DEV multi-destination debug logger to `GC-AutoCapture.js`, including the fixed startup path, output-relative `logs/debugs`, history replay and independent write cursors. Make the debug mock suite target the main script by default and retain `--oid-dev` coverage.
  - **ไทย:** ไฟล์หลักเขียน debug ทั้ง path เดิมและ destination เหมือนสำเนา DEV แล้ว
  - **Validation (2026-12-16):** Not tested; static source/diff review and `git diff --check` only. Mock suite updated without execution; Illustrator log output remains unverified.

- Support multiple debug destinations in the OID DEV copy through `CONFIG.debugFolderPath`, retaining the fixed startup path and adding output-relative `logs/debugs` after START preflight. Replay startup history to new destinations, avoid duplicate writes on repeated START and isolate debug write failures per destination.
  - **ไทย:** สำเนา OID DEV เขียน debug ทั้ง path เดิมและ `<output>/logs/debugs` พร้อมประวัติตั้งแต่เปิดสคริปต์
  - **Validation (2026-12-16):** Not tested; static source/diff review and `git diff --check` only. Added mock cases without running them. Illustrator folder creation, network access and UTF-8 file output remain unverified.

### Added / เพิ่ม

- Create `GC-AutoCapture-OID-Content-DEV.js` directly from the main `GC-AutoCapture.js`. Match valid TextFrame contents first regardless of object name or binding, then lazily collect Variables once if needed and retain the main script's `OID` Layer fallback. Do not add a named-object OID source; preserve frame matching, ambiguity and empty-binding behavior.
  - **ไทย:** สร้างสำเนาจากไฟล์หลัก อ่าน contents ที่ผ่านเกณฑ์ OID ก่อนโดยไม่ใช้ชื่อวัตถุ และค้น Variable เฉพาะเมื่อจำเป็น
  - **Validation (2026-12-15):** Not tested; static source/diff review and `git diff --check` only. Added separate mock cases without running them. Illustrator matching, rendering and performance remain unverified.


### Changed / เปลี่ยน

- Move unnamed OID TextFrames to the first source in the OID DEV copy, followed by Variables, named OID TextFrames and the `OID` Layer. Collect Variables only once when a Name-eligible frame needs that source; log when no frame requires Variable fallback. Keep the frame-count lookup cap and retain ambiguity decisions from the first source.
  - **ไทย:** สลับข้อความไม่มีชื่อมาเป็นวิธีแรก และไม่ค้น Variable เมื่อไม่มีกรอบที่จำเป็นต้องใช้
  - **Validation (2026-12-15):** Not tested; static source/diff review only. Updated priority assertions and added mixed-source and skipped-lookup mock checks without running them. Real Illustrator timing, source selection and image output remain unverified.

### Changed / เปลี่ยน

- Limit OID DEV Variable lookups to the smaller of the detected frame count before skips and `CONFIG.maxOidWorkNumber`. Keep both name spellings and continue past missing names. Record the range in debug logs and `OIDVariableMax` in `JOB INFO`; other OID sources remain unrestricted by the Variable lookup range. Bindings numbered above that range are no longer searched.
  - **ไทย:** สำเนา DEV มี 6 กรอบจะค้นถึง N6 รวม 12 ชื่อ แทนค้นถึง N16 พร้อมแสดงขอบเขตใน log
  - **Validation (2026-12-15):** Not tested; static source and diff review only. Updated mock fixtures and added lookup-count, pre-skip frame count, config cap, zero-frame and beyond-range fallback cases without running them. Illustrator performance and output remain unverified.

### Added / เพิ่ม

- Extend the OID DEV copy with unnamed TextFrame contents as the third OID source, before the `OID` Layer. Scan nested document containers once on demand, consider only unnamed text with valid OID contents, and share value validation with the existing positional matcher. Preserve source priority, duplicate/overlap handling and earlier empty skips when no eligible unnamed text exists. Record `Source=Unnamed OID text` on successful fallback.
  - **ไทย:** สำเนา DEV อ่าน OID จากข้อความไม่มีชื่อทั่วเอกสารเป็นวิธีที่ 3 และเลื่อน Layer OID เป็นวิธีที่ 4 ตามคำขอ
  - **Validation (2026-12-15):** Not tested; static source/diff review only. Extended mock cases without running them. Real Illustrator matching, collection traversal, logs and JPG/PNG output remain unverified.

### Added / เพิ่ม

- Add `GC-AutoCapture-OID-DEV.js` as a standalone trial copy of the current script. Resolve OIDs in order from bound Variables, exact `N[digits]_OID`/`N[digits]-OID` TextFrame names anywhere in nested document containers, then the `OID` Layer. Advance only for absent or entirely empty candidates; preserve invalid, ambiguous and overlapping results. Log successful fallback sources and identify the trial in its window title without assigning a new release version.
  - **ไทย:** เพิ่มสำเนาทดลองให้อ่าน OID จากชื่อวัตถุที่คัดลอกมาโดยไม่ผูก Variable ใหม่ จับคู่ตามกรอบ และไปแหล่งถัดไปเมื่อไม่พบหรือมีแต่ค่าว่าง
  - **Validation (2026-12-15):** Not tested; static source and diff review only. Added standalone mock cases without running them. Copied Illustrator object names, bindings, native collections, JPG/PNG output and session logs still require manual verification.

### Changed / เปลี่ยน

- Promote the completed DEV script to `GC-AutoCapture.js` and set `CONFIG.uiVersion` to `1.2.6` at the user's request. Update README, version history and both standalone test loaders to the canonical filename. Preserve the development history below.
  - **ไทย:** ผู้ใช้ยืนยัน DEV พร้อมใช้ จึงเปลี่ยนกลับเป็น GC-AutoCapture.js เวอร์ชัน 1.2.6 พร้อมปรับจุดอ้างอิง
  - **Validation (2026-12-15):** Not tested by the agent; static source, filename/reference and diff review only. User acceptance does not imply an automated or Illustrator test run by the agent. No commit or tag created.

### Added / เพิ่ม

- Fit the configured export artboard in the window once per DEV job before changing its bounds for JPG export, controlled by `CONFIG.fitArtboardBeforeExport` (default true). Snapshot all document views' zoom and center points before mutation; independently restore both properties in `restoreDocumentState()` on success or failure. Record the fit step, redraw after fitting/restoring, and retain original errors alongside restoration errors.
  - **ไทย:** ไฟล์ DEV แสดง Fit Artboard ก่อนส่งออกแต่ละงาน พร้อมคืน zoom/ตำแหน่งมุมมองเดิมเมื่อจบหรือผิดพลาด
  - **Validation (2026-12-15):** Not tested; static source and diff review only. Added standalone mock cases for fit timing, config off, copied centers, fit/export failures, combined restoration errors and continuing to restore later views. Native Illustrator menu execution, visible fit and JPG rendering remain unverified.

### Fixed / แก้ไข

- Rebuild DEV TreeView items from the final selection when Select All or Uncheck All is pressed, instead of changing existing `item.text` labels. Preserve folder expansion flags; native scroll position may reset. The user reported stale markers after the previous `dialog.update()` change.
  - **ไทย:** สองปุ่มเลือก/ยกเลิกทั้งหมดสร้างรายการใหม่จากสถานะล่าสุดเพื่อแก้เครื่องหมายค้าง โดยคงสถานะพับโฟลเดอร์ แต่ scroll อาจกลับด้านบน
  - **Validation (2026-12-15):** Not tested; static source and diff review only. Added mock cases for rebuilt all-checked/all-unchecked labels and collapsed folders; native rendering in Illustrator remains unverified.

### Fixed / แก้ไข

- Request a guarded `dialog.update()` after DEV preview marks/counts change, only after the dialog is shown. Keep the existing tree, selection handler and focus; log redraw exceptions without undoing selection.
  - **ไทย:** เพิ่มการวาด Preview หลังเปลี่ยนสถานะเพื่อลดการรอ interact กับปุ่มอื่น พร้อมกัน callback ซ้ำระหว่าง redraw
  - **Validation (2026-12-15):** Not tested; static source and diff review only. Added manual cases for immediate marks/counts, repeated clicks, check/uncheck-all, and scroll/expansion retention. The reported delayed repaint still requires Illustrator verification.

### Changed / เปลี่ยน

- Replace the DEV preview's custom checkbox rows and scrollbar with a native ScriptUI TreeView so scrolling is handled by the control. Focus the tree on hover, preserve parent/source folder labels and expansion state, and toggle `[x]`/`[ ]` when selecting an EPS row. Update marks without rebuilding the tree during file toggles or check/uncheck-all. Native hierarchy controls replace the custom +/- buttons and `previewIndentWidth`; `previewVisibleRows` now sets approximate viewport height.
  - **ไทย:** เปลี่ยน Preview เป็น TreeView เพื่อใช้การเลื่อนของระบบ คลิกแถว EPS เพื่อสลับเครื่องหมายเลือก และใช้ปุ่มพับ/การเยื้องมาตรฐานแทน checkbox กับปุ่ม +/- เดิม
  - **Validation (2026-12-15):** Not tested; reviewed ScriptUI event limitations, source and diff only. Added mock tree population cases but did not run them. Hover focus, mouse-wheel scrolling, repeated file clicks and scroll retention need verification in Illustrator.

### Changed / เปลี่ยน

- Indent DEV preview expand/collapse buttons by `CONFIG.previewIndentWidth` (20 px per level, capped at 160 px). Replace the empty text spacer with a group whose minimum, preferred and maximum widths follow each reused row's depth.
  - **ไทย:** ขยับปุ่ม +/- ตามระดับโฟลเดอร์ให้คล้าย Tree โดยใช้ช่องว่างที่กำหนดขนาดแน่นอน
  - **Validation (2026-12-15):** Not tested; static source and diff review only. Nested-folder alignment after scrolling and collapse still requires Illustrator verification.

### Fixed / แก้ไข

- Reserve explicit text height for DEV preview folder labels and place the label/checkbox alternatives in a shared stack group. The supplied Illustrator screenshot showed expand buttons but no folder labels; the prior controls started with empty text and only their width was updated.
  - **ไทย:** แก้ layout ชื่อโฟลเดอร์ที่ว่างใน Preview โดยกำหนดความสูงข้อความและซ้อน label/checkbox ในพื้นที่เดียวกัน
  - **Validation (2026-12-15):** Not tested; screenshot and static source/diff review only. The screenshot confirms the prior symptom; the corrected layout still requires Illustrator verification.

### Changed / เปลี่ยน

- Show the immediate parent and source folder together in the DEV Batch preview root, with a trailing slash, for example `Work/EPS/`. Preserve child folder rows and selection keys.
  - **ไทย:** Preview ของไฟล์ DEV แสดงชื่อ parent/source/ ที่แถวต้นทาง
  - **Validation (2026-12-15):** Not tested; static source and diff review only. Added helper cases for parent labels, Thai/spaces and drive roots; Illustrator display remains unverified.

### Added / เพิ่ม

- In `GC-AutoCapture-EPS-Select-DEV.js`, replace the read-only Batch preview with indented, collapsible folder rows and native per-file checkboxes. Reuse `CONFIG.previewVisibleRows` controls with a scrollbar, seed checks from All/Range, switch to Manual on edits, and keep the queue in sorted path order. Add check/uncheck-all buttons, selected counts on START, preflight rejection of an empty selection, and `Selection=ALL/RANGE/MANUAL` in the session log. Freeze selection controls during export and preserve checks across START rescans; newly discovered files stay unchecked in Manual mode.
  - **ไทย:** ไฟล์ DEV ติ๊ก EPS รายไฟล์ พับโฟลเดอร์ เลื่อนรายการ และเลือก/ยกเลิกทั้งหมดได้ ปรับจากช่วงเป็นการเลือกเอง และส่งออกเฉพาะไฟล์ที่ติ๊ก
  - **Validation (2026-12-15):** Not tested; static source and diff review only. Added helper cases for manual checks, non-contiguous queues, duplicate basenames, range seeding, collapsed folders and changed file lists. ScriptUI rendering, scrolling, event handling and real export remain unverified.

### Changed / เปลี่ยน

- In `GC-AutoCapture-EPS-Select-DEV.js`, accept Batch START/END as either SKU or EPS filename with or without `.eps`, case-insensitively. Resolve filenames first, require a relative or full path for duplicate filenames, and preserve first/last SKU matching and inclusive path ordering. Update range labels and log fields; add standalone JScript helper checks.
  - **ไทย:** ไฟล์ DEV เลือกช่วงด้วย SKU หรือชื่อ EPS มี/ไม่มีนามสกุลได้ ใช้ path แยกชื่อซ้ำและคงกฎช่วง SKU เดิม
  - **Validation (2026-12-15):** Not tested; static source and diff review only. New helper checks have not been run; Illustrator UI and export remain unverified.

### Changed / เปลี่ยน

- Look up OID Variables by exact names from N1 through N16 using both `_OID` and `-OID`, instead of enumerating every document Variable. Configure the upper bound with `maxOidWorkNumber` and deduplicate bound TextFrames.
  - **ไทย:** ค้นชื่อ OID โดยตรงไม่เกิน N16 และยังอ่านค่าและจับคู่ตามตำแหน่งเดิม
  - **Validation (2026-12-14):** Not tested; static source and diff review only. Illustrator lookup speed and binding access remain unverified.

### Added / เพิ่ม

- Trace individual Illustrator collection and binding accesses inside `COLLECT_OID_VARIABLES`, including indices and errors, after a user log showed the step did not complete.
  - **ไทย:** เพิ่ม OIDVAR log เพื่อหาคำสั่งอ่าน Variable ที่ค้าง
  - **Validation (2026-12-14):** Not tested; static source and diff review only. The native call causing the stall remains unidentified.

### Changed / เปลี่ยน

- Add `CONFIG.redrawSkuPrefixes`, defaulting to `N017`, to gate explicit redraws after text refresh, before each JPG and after document restoration.
  - **ไทย:** เรียก redraw เฉพาะงานตระกูล N017 ตาม config
  - **Validation (2026-12-14):** Not tested; static source and diff review only. Rendering and performance in Illustrator remain unverified.

### Changed / เปลี่ยน

- Remove square-bracket DATE support from document filenames and Variable `DATE`. Accept `MMDD`, `MMDD(A)` and `MMDD-DD`; restore matching without spaces around the separators.
  - **ไทย:** ยกเลิกวันที่แบบ `1204[M]` ตามคำขอ และคงรูปแบบวันที่เดิมที่ใช้วงเล็บกลมหรือช่วงวัน
  - **Validation (2026-12-12):** Not tested; source and diff review only. Illustrator filename parsing remains unverified.

- Export JPGs and mixed PNGs directly under `<output>/<OID>/`, without creating a DATE folder. Keep DATE validation and DATE in image names and logs; keep session logs under `<output>/logs/sessions/`.
  - **ไทย:** ส่งภาพลงโฟลเดอร์ OID ใต้ปลายทางโดยตรง ไม่สร้างโฟลเดอร์วันที่ แต่ยังตรวจ DATE และใส่ DATE ในชื่อภาพกับ log
  - **Validation (2026-12-12):** Not tested; source and diff review only. Illustrator export and folder layout remain unverified.

- Show the exact `FC Frame Layer1` and `ART-Template` layers, including required parent layers, during JPG export for SKU `H016` and its hyphenated variants. Restore their original visibility after success or failure; retain existing visibility rules for other SKUs.
  - **ไทย:** งาน H016 เปิดสอง Layer ที่กำหนดระหว่างส่งออกและคืนสถานะเดิมเมื่อจบงาน
  - **Validation (2026-12-07):** Not tested; source and diff review only. Illustrator rendering and visibility restoration remain unverified.

- Set the displayed script version to `1.2.3` in the ScriptUI title, startup debug log and session log.
  - **ไทย:** ปรับเลขเวอร์ชันที่หน้าต่างและ log แสดงเป็น `1.2.3`
  - **Validation (2026-12-04):** Not tested; source and diff review only. Illustrator display and log output remain unverified.

- Accept OIDs with 14–19 characters after trimming outer whitespace from both bound Variable TextFrames and the `OID` Layer fallback. Configure the range through `CONFIG.minOidLength` and `CONFIG.maxOidLength`; explain `EmptyOID` caused by length in the session log and count rejected lengths in the `MATCH_FRAME_ITEMS` debug summary.
  - **ไทย:** รับ OID ยาว 14–19 ตัวจากทั้ง Variable และ Layer `OID` ปรับช่วงได้ใน CONFIG และบันทึกจำนวนที่ความยาวไม่ผ่านใน debug
  - **Validation (2026-12-04):** Not tested; static source and diff review only. Illustrator matching and JPG output remain unverified.

- Read OIDs from TextFrame contents in the `OID` Layer by frame position when no OID Variable is bound inside that frame. Keep a bound Variable's value first, reject ambiguous Layer matches, record each Layer fallback in the session log, and skip the unused Group search when the Layer exists.
  - **ไทย:** เมื่อ Variable OID ไม่ผูกวัตถุในกรอบ ให้อ่านข้อความใน Layer `OID` ตามพิกัดกรอบและบันทึกแหล่งที่ใช้
  - **Validation (2026-12-04):** Not tested; source and diff review only. Illustrator Layer matching and JPG output remain unverified.

### Fixed / แก้ไข

- Skip a frame when its bound `N*-OID` TextFrame or `OID` Layer TextFrame has empty contents and no valid OID in that frame. Keep a sole valid OID when empty TextFrames are also present, and log the skipped frame with its original number.
  - **ไทย:** ข้ามกรอบที่มี OID ว่างและไม่มีค่าใช้ได้ แทนการส่งภาพชื่อ `EmptyOID`; ถ้ามี OID ที่ถูกต้องหนึ่งค่ายังใช้ค่านั้น
  - **Validation (2026-12-07):** Not tested; source and diff review only. Illustrator export remains unverified.

- Continue reading other OID Variables when Illustrator reports an inaccessible variable or bound item, recording a warning and using `EmptyOID` for eligible frames without another valid match. A real `COLLECT_OID_VARIABLES` run failed with `No such element` before export.
  - **ไทย:** ข้าม Variable หรือ binding ที่อ่านไม่ได้พร้อมคำเตือน เพื่อให้กรอบที่ผ่านการตรวจยังส่งออกด้วย OID ที่พบหรือ `EmptyOID`
  - **Validation (2026-12-04):** Not tested; source and diff review only. The supplied logs identify the prior failure; Illustrator rerun remains pending.

### Added / เพิ่ม

- Add elapsed-millisecond debug milestones for the work shown under `Filename Generating...`, from the UI update and frame matching through document setup and live text refresh to the first JPG status update.
  - **ไทย:** แยกเวลาแต่ละงานย่อยของ `Filename Generating...` ใน debug log เพื่อหาขั้นที่ช้าหรือหยุด
  - **Validation (2026-12-04):** Not tested; static source and diff review only. Illustrator timing and debug file writes remain unverified.

### Changed / เปลี่ยน

- Run the pre-export Name text rotation only for SKU prefixes listed in `CONFIG.textRefreshSkuPrefixes`, initially `N017`. Match complete hyphen-separated prefixes so other SKUs skip the rotation, and record the decision in the session log.
  - **ไทย:** หมุนรีเฟรชข้อความเฉพาะ SKU ขึ้นต้นด้วย `N017`; เพิ่ม prefix อื่นใน CONFIG ได้ภายหลัง
  - **Validation (2026-12-04):** Not tested; static source and diff review only. Illustrator timing, text rendering and lock restoration remain unverified.

- Resolve export OIDs only from Illustrator Variables named `N` plus digits and `-OID` or `_OID`, using the bound TextFrame's position inside each frame. Keep the Name marker gate, export eligible frames with `EmptyOID` when no unique valid variable value exists, and warn when an unused `OID` Layer or Group remains.
  - **ไทย:** จับ OID จาก Variable ตามตำแหน่งข้อความในกรอบ โดยไม่เทียบเลข `N` กับเลขกรอบ; หากหาไม่ได้ให้ส่งออกด้วย `EmptyOID` และเตือนให้ลบ Layer/Group `OID`
  - **Validation (2026-12-04):** Not tested; static source and diff review only. Illustrator Variable bindings, JPG output and log messages remain unverified.

### Fixed / แก้ไข

- Temporarily unlock locked `Name`/`NAME` text and its parent groups/layers for the pre-export rotation, then restore each original lock even when rotation fails.
  - **ไทย:** ปลดล็อกข้อความและชั้นแม่ที่จำเป็นชั่วคราวเพื่อหมุนรีเฟรช แล้วคืนสถานะล็อกเดิมทุกครั้ง
  - **Validation (2026-11-26):** Not tested; source and diff review only. Illustrator lock restoration and rendering remain unverified.

- Limit the live text rotation refresh to text inside layers or groups named `Name` or `NAME`, including nested groups and layers.
  - **ไทย:** หมุนรีเฟรชเฉพาะข้อความภายใน Layer/Group `Name` หรือ `NAME` ไม่แตะข้อความในส่วนอื่นของเอกสาร
  - **Validation (2026-11-26):** Not tested; source and diff review only. Illustrator rendering remains unverified.

- Skip live text on locked or hidden objects and ancestor layers/groups during the pre-export rotation refresh; log the skipped count so Illustrator can continue exporting editable artwork.
  - **ไทย:** ข้ามข้อความที่แก้ไม่ได้บนวัตถุหรือ Layer/Group ที่ล็อกหรือซ่อน พร้อมบันทึกจำนวนใน log แทนการหยุด export ด้วยข้อผิดพลาด `target layer cannot be modified`
  - **Validation (2026-11-26):** Not tested; source and diff review only. Illustrator behavior remains unverified.

- Refresh live text frames by rotating them 180 degrees and back, then redraw before JPG export to update text stroke rendering.
  - **ไทย:** กระตุ้นให้ Illustrator คำนวณ stroke ของ live text ใหม่ก่อนส่งออก โดยหมุนข้อความกลับตำแหน่งเดิมและวาดหน้าจอใหม่
  - **Validation (2026-11-26):** Not tested; source and diff review only. Illustrator rendering remains unverified.

### Changed / เปลี่ยน

- Select Batch range boundaries by SKU instead of EPS filename. Match case-insensitively, use the first matching file for START and the last for END, and keep inclusive path ordering.
  - **ไทย:** เลือกช่วง Batch ด้วย SKU โดยไม่แยกตัวพิมพ์เล็กใหญ่; SKU ซ้ำใช้ไฟล์แรกเป็นจุดเริ่มและไฟล์สุดท้ายเป็นจุดจบ
  - **Validation (2026-11-26):** Not tested; source and diff review only. Illustrator ScriptUI behavior remains unverified.

- Replace the batch installer with a PowerShell updater and keep the batch file as a launcher. Stage the versioned script and an elevated updater copy on Desktop before requesting UAC, then remove known AutoCapture script names and move the new file into each Illustrator `en_US/Scripts` folder. Preserve staged files on failure.
  - **ไทย:** เปลี่ยนตัวทำงานหลักเป็น PowerShell โดยพักไฟล์บน Desktop ก่อนขอสิทธิ์ Administrator และเก็บสำเนาไว้หากติดตั้งไม่สำเร็จ
  - **Validation (2026-11-23):** Not tested; PowerShell parser and diff review only. UAC, NAS access and Illustrator installation remain unverified.

- Export frame 001 using a valid `N1-OID` or `N1_OID` Type value in `Name` when that frame has no `-BC`/`_BC` Type marker, including documents with a separate `OID` Layer or Group. Skip duplicate, invalid, or overlapping candidates with a specific reason.
  - **ไทย:** กรอบ 001 ที่ไม่มี BC marker ใช้ค่า `N1-OID`/`N1_OID` ใน Name ส่งออกได้ และแจ้งเหตุผลเมื่อค่าไม่ชัดเจน
  - **Validation (2026-11-23):** Not tested; source and diff review only. Illustrator behavior remains unverified.

### Fixed / แก้ไข

- Parse `MMDD-DD` as a same-month DATE range before reading filename SHOP. Accept only `SP`, `TT`, and `ALL` as filename SHOP values; preserve the range in the UI, log, and JPG name while using its first day for the output folder.
  - **ไทย:** อ่าน `1121-22` เป็นช่วงวันที่ 21–22 และแสดง DATE ตามชื่อไฟล์ โดยไม่อ่าน `22` เป็น SHOP
  - **Validation (2026-11-23):** Not tested; source and diff review only. Illustrator behavior remains unverified.

- Restore detailed `MODE`, `START`, `NAME` and `UI` debug milestones in the current script. Defer document-name parsing until START and skip `dialog.update()` before showing the dialog.
  - **ไทย:** คืนจุดตรวจ debug และเลื่อนการอ่านชื่อเอกสารไปหลังกด START เพื่อติดตามอาการค้าง
  - **Validation (2026-11-21):** Not tested; static source and diff review only. Illustrator startup and export remain unverified.

### Changed / เปลี่ยน

- Include the configured program name and version as `<name> Version <version>` in the startup debug log and export session log.
  - **ไทย:** เพิ่มชื่อโปรแกรมและเวอร์ชันแบบสั้นในบรรทัดเริ่มต้นของ log ทั้งสองชนิด
  - **Validation (2026-11-23):** Not tested; static source and diff review only. Illustrator log output remains unverified.

- Accept 14–18 digit-only IDs as fallback OIDs from numbered `N` Groups in `Name` when no `OID` Layer or Group exists. Keep the matching length and digit requirement for alphanumeric IDs.
  - **ไทย:** รองรับ OID ตัวเลขล้วน 14–18 ตัวใน Group `N` ของ `Name` เมื่อไม่มี Layer/Group `OID`
  - **Validation (2026-11-21):** Not tested; static source and diff review only. Illustrator matching and JPG output remain unverified.

- Hide Layer and Group objects whose names contain `Frame` during JPG export, then restore each original visibility even when export fails.
  - **ไทย:** ซ่อน Layer/Group ที่มีคำว่า Frame ระหว่างส่งออกและคืนค่าการแสดงเดิม
  - **Validation (2026-11-21):** Not tested; static source and diff review only. Illustrator visibility and rendered images remain unverified.

### Fixed / แก้ไข

- Restore token-based SKU parsing in the current script and show the complete SKU before the final sequence. Accept `N017-01-S-01`, `N017-24-MIX-01`, and `PRE-FLX-0001-01`; remove the separate TYPE display.
  - **ไทย:** ให้ SKU รวม S/M/L/MIX และ PRE ตามชื่อไฟล์จริง แยกเฉพาะเลขลำดับท้าย
  - **Validation (2026-11-21):** Not tested; static source and diff review only. Illustrator output remains unverified.

### Changed / เปลี่ยน

- Treat every validated code segment before the final two-digit sequence as SKU. Accept `N017-01-S-01`, `N017-24-MIX-01`, and `PRE-FLX-0001-01`; include PRE in SKU and remove the separate TYPE field.
  - **ไทย:** รวมรหัส `S/M/L/MIX` และ `PRE` ใน SKU ตามชื่อจริง และแยกเฉพาะเลขลำดับท้าย
  - **Validation (2026-11-21):** Not tested; static source and diff review only. Illustrator output names and UI remain unverified.

- Defer active document name access and filename parsing until START, so the initial dialog and mode switching can complete when that access stalls. Log each operation separately.
  - **ไทย:** เปิดหน้าต่างและสลับโหมดโดยยังไม่อ่านชื่อเอกสาร แล้วแยกจุดตรวจเมื่อกด START
  - **Validation (2026-11-21):** Not tested; static source and diff review only. The cause of the Illustrator stall remains unverified.

- Skip `dialog.update()` during initial mode setup before the dialog is shown; retain updates after opening and add diagnostic milestones around mode setup and UI refresh.
  - **ไทย:** แยกจุด log ตอนตั้งโหมดและไม่บังคับวาดหน้าต่างก่อนเปิด เพื่อช่วยหาจุดค้าง
  - **Validation (2026-11-21):** Not tested; static source and diff review only. Illustrator dialog behavior remains unverified.

- Write startup diagnostics immediately to the configured `G:/047-Pearl/Work/Design/SITKA/autoCapture_Debugger` folder, independent of the selected output folder.
  - **ไทย:** ย้าย debug log ไปโฟลเดอร์ที่กำหนดบนไดรฟ์ G เพื่อบันทึกก่อนเปิดหน้าต่าง
  - **Validation (2026-11-21):** Not tested; static source and diff review only. Access to G: and Illustrator logging remain unverified.

- Write buffered startup diagnostics to `<output>/log/debugger/` after START prepares the output folder. A hang before that point cannot produce this log because the destination is not yet known.
  - **ไทย:** ย้าย debug log ไปโฟลเดอร์ปลายทาง โดยเริ่มเขียนหลังกด START และเตรียมปลายทางสำเร็จ
  - **Validation (2026-11-21):** Not tested; static source and diff review only.

- Allow Single Mode to use the active Illustrator document regardless of its filename extension. Batch discovery continues to select EPS files.
  - **ไทย:** ใช้ Single Mode กับเอกสารที่เปิดอยู่ได้ทุกนามสกุล
  - **Validation (2026-11-21):** Not tested; static source and diff review only. Illustrator export remains unverified.

### Added / เพิ่ม

- Add milestones inside `getDocumentInfo()` after a real Illustrator debug log showed that reading the document name completed but filename parsing did not.
  - **ไทย:** เพิ่มจุดติดตามภายในขั้นแยกชื่อเอกสารเพื่อระบุจุดค้างถัดไป
  - **Validation (2026-11-21):** Not tested. The user-provided log confirms the prior stall boundary; the new milestones remain unverified.

- Store startup diagnostics under `Desktop/log/debugger/` using `AutoCapture_Debug_YYYYMMDD_hhmmss.log` for each start time; starts in the same second append to the same file.
  - **ไทย:** แยก debug log ตามเวลาเริ่มในโฟลเดอร์ debugger บน Desktop
  - **Validation (2026-11-21):** Not tested; source and diff review only. Folder creation and logging in Illustrator remain unverified.

- Append startup milestones to `AI_DEBUG.log` on the Desktop before the dialog opens, to help locate a startup hang. Logging is best effort and independent of the export session log.
  - **ไทย:** เพิ่ม log ตรวจจุดค้างก่อนเปิดหน้าต่าง แม้ยังไม่ได้กด START
  - **Validation (2026-11-21):** Not tested; static source and diff review only. Illustrator startup and Desktop log writing remain unverified.

These changes describe the local working copy updated on 2026-11-03.
They have not been committed or assigned a release version.
SKU frame inference, Border visibility, flexible job names and export logs passed twenty-one Windows JScript mock integration test groups.
Actual export in Illustrator 28.6.0 passed for the open `1028(M)-TT-N012-16-01.eps` job:
four JPGs exported and visually checked, four empty positions skipped, document
state restored and the source EPS file hash unchanged.
The new native log and timestamp-free JPG names also passed a repeat Illustrator
export at the current 96 DPI setting (four 268x749 images, four skipped positions).
The historical checks above predate the new ScriptUI queue; ScriptUI validation
is paused at the user's request and has not been run.
Contributors and commit/PR references must be filled in when the work is committed.

รายการด้านล่างเป็นงานที่แก้ไว้ในเครื่อง ยังไม่ออกเวอร์ชัน ผลทดสอบเดิมของ job N012-16 เป็นประวัติก่อนเพิ่ม ScriptUI ซึ่งยังพักการทดสอบตามคำขอของผู้ใช้

### Added / เพิ่ม

- Recover DATE, SHOP and FN metadata from text-bound Illustrator Variables when
  the EPS filename has an invalid date or missing SKU. Keep valid filename
  values, reject ambiguous variable bindings, and record metadata sources in
  `JOB INFO` before export.
  - **ไทย:** ใช้ Variable ที่ผูกกับ TextFrame ช่วยกู้ข้อมูลเมื่อชื่อ EPS อ่าน DATE หรือ SKU ไม่ได้ พร้อมบันทึกที่มาและข้ามข้อมูลกำกวม
  - **Validation (2026-11-20):** Not tested. Static source and diff review only;
    Illustrator Variable bindings, UI values and output names remain unverified.

- Recognize `FLX` as the SKU in trailing `FLX-0001-01` identifiers, with a
  four-digit format and two-digit sequence. Read optional `PRE` after SHOP as
  the job type; show `TYPE: -` when absent and record TYPE in `JOB INFO`.
  Keep PRE out of JPG and mixed PNG filenames and preserve legacy SKU parsing.
  - **ไทย:** รองรับงาน FLX ที่มีรหัสรูปแบบ 4 หลัก โดย PRE เป็นประเภทงานที่ไม่บังคับและไม่อยู่ในชื่อภาพ
  - **Validation (2026-11-19):** Not tested. Static source and diff review only;
    Illustrator status, log output and image names remain unverified.

- Export adjacent, consecutively numbered frames with the same valid OID as a
  left-to-right PNG24 image at the configured DPI. Keep one `Mixed.png` per OID,
  or number separate runs `Mixed-01.png`, `Mixed-02.png`; move their JPGs to the
  OID's `Individual Image` folder only after the PNG succeeds.
  - **ไทย:** รวมกรอบเลขต่อเนื่องที่มี OID เดียวกันเป็น PNG และย้าย JPG แยกเข้า Individual Image หลังรวมสำเร็จ
  - **Validation (2026-11-17):** Not tested. Static source and diff review only;
    PNG dimensions, image seams and Illustrator document cleanup remain unverified.

- When no `OID` Layer or Group exists, find OID Type objects inside numbered
  `N` Groups in `Name`. Prefer a matching `N3-OID`/`N3_OID` Type's contents;
  otherwise accept a unique 14–18 character alphanumeric ID in the same frame.
  Skip missing, invalid, or ambiguous matches with a log reason.
  - **ไทย:** เมื่อไม่มี Layer/Group `OID` ให้อ่าน OID จาก Type ใน Group `N` ตามเลขใน `Name` และข้ามกรอบที่ข้อมูลกำกวม
  - **Validation (2026-11-16):** Not tested. Static source and diff review only;
    Illustrator matching and JPG export remain unverified.

- Record millisecond, single-line `BEFORE`/`AFTER` events for each job's open,
  validation, frame matching, JPG export and document restoration, with elapsed
  time and per-frame `MATCH` decisions. Include job and step in error records and
  preserve same-second session logs using numbered filenames.
  - **ไทย:** เพิ่มจุดติดตามก่อน/หลังแต่ละขั้นและผลจับคู่รายกรอบ เพื่อไล่จุดที่หยุดจาก log ได้ พร้อมรักษา log รอบก่อนเมื่อชื่อซ้ำ
  - **Validation (2026-11-14):** Not tested. Static source and diff review only;
    Illustrator behavior and log output remain unverified.

- Add `updater/Update-Illustrator-Script.bat` to copy `GC-AutoCaputre.js` from the
  mapped NAS drive to every installed Illustrator 20xx `en_US/Scripts` folder.
  Report missing source, missing preset folders and copy failures per version.
  - **ไทย:** เพิ่มไฟล์อัปเดตสคริปต์จาก NAS ไปยัง Illustrator ทุกปีที่ติดตั้ง พร้อมแจ้งผลแต่ละเครื่อง
  - **Validation (2026-11-14):** Not tested. Static batch source and diff review
    only; NAS access, Administrator permissions and Illustrator menu refresh
    remain unverified.

- Route each EPS job's JPGs to a `YYYY-MM-DD/OID` folder under the selected output
  folder, using its `MMDD` filename prefix and the current local year. Reject
  missing or impossible dates for that job while later Batch jobs continue; keep
  the round log in the output root.
  - **ไทย:** แยกภาพตามวันที่ของ EPS แต่ละไฟล์ก่อนแยก OID และบันทึกข้อผิดพลาดเมื่อ DATE ใช้ไม่ได้
  - **Validation (2026-11-11):** Not tested. Static source and diff review only;
    Illustrator export and folder creation remain unverified.

- Add `HANDOFF.md` as a state map and issue knowledge base with evidence,
  resolution history, pending Illustrator checks and a reusable handoff template.
  - **ไทย:** เพิ่มคลังสมองสำหรับส่งต่อ state ปัญหา วิธีแก้ หลักฐาน และงานที่ยังต้องตรวจ
  - **Validation (2026-11-10):** Not tested. Documentation and diff review only.

- Add Select all and Select some radio buttons to the Batch source folder panel.
  Default to Select all and gray out the entire Optional range panel. Select some
  enables START EPS and END EPS; switching back ignores their retained values
  and includes all discovered EPS files.
  - **ไทย:** เลือกทุกไฟล์เป็นค่าเริ่มต้น และเปิดช่องช่วงไฟล์ทั้ง panel เมื่อเลือก Select some เท่านั้น
  - **Validation (2026-11-10):** Not tested. Static source and diff review only;
    Illustrator ScriptUI interaction remains unverified.

- Show every discovered Batch EPS in a scrollable, read-only text list. Indent
  folders by level and draw `├─` / `└─` only on EPS files under the same folder.
  Users can drag to select and copy filenames directly in the list. Mark files
  inside the optional START EPS / END EPS range and refresh on selection changes.
  - **ไทย:** เยื้องชื่อ Folder ตามระดับ และใช้เส้นกิ่งเฉพาะไฟล์ EPS ใต้ Folder เดียวกัน พร้อมลากเมาส์คัดลอกได้
  - **Validation (2026-11-10):** Not tested. Static source and diff review only;
    Illustrator ScriptUI selection and scrolling remain unverified.

- Show the total EPS count in a selected Batch source folder and its subfolders.
  Allow optional inclusive START EPS and END EPS filenames to select a range in
  sorted path order; show the selected count and reject missing, duplicate or
  reversed boundaries before export. Keep START available after each run so the
  same ScriptUI dialog can process another selection with a new log.
  - **ไทย:** แสดงจำนวน EPS ทั้งหมดและจำนวนในช่วงที่เลือก กำหนดไฟล์เริ่ม/จบได้ และกด START รอบใหม่ในหน้าต่างเดิมได้
  - **Validation (2026-11-09):** Not tested. Static source and diff review only;
    Illustrator ScriptUI and Batch export remain unverified.

- Parse the open or queued EPS filename into string fields for FN, DATE, SHOP,
  SKU, format and sequence. Show Job, FN, DATE, SHOP, combined SKU and No., and
  the current step in a persistent ScriptUI diagnostic panel. Record FN, DATE
  and SHOP in the job log; keep existing JPG naming rules.
  - **ไทย:** แยกค่าชื่อ EPS และแสดงสถานะ Job ปัจจุบันใน ScriptUI พร้อมบันทึก FN, DATE และ SHOP ใน log
  - **Validation (2026-11-09):** Not tested. Static source and diff review only;
    Illustrator UI and export remain unverified.


- Accept named Group items in the `Name` layer as positional markers, including
  nested Groups. Use each Group's geometric center like a Type marker; keep OID
  matching limited to TextFrames. Unnamed Groups are traversed for nested markers.
  - **ไทย:** ใช้ Group ที่ตั้งชื่อไว้ใน `Name` เป็นจุดระบุตำแหน่งได้ แม้งานถูกแปลงเป็นเส้นแล้ว
  - **Validation (2026-11-05):** Not tested. Static source and diff review only;
    Illustrator export and mock tests have not been run for this change.

- Add configurable `CONFIG.outputFolderName` with `.AutoCapture` as the default.
  Use a selected folder directly when its name matches; otherwise create and use
  an `.AutoCapture` child folder for JPG, per-job logs and the batch log. Preserve
  an existing JPG by adding `_02`, `_03` and later suffixes to duplicate names.
  - **ไทย:** บังคับให้ผลลัพธ์อยู่ใน Folder `.AutoCapture` ที่ปรับชื่อได้ และเติมเลขท้ายเมื่อชื่อ JPG ซ้ำแทนการเขียนทับ
  - **Validation (2026-11-03):** Not tested. Static source and diff review only;
    test files are absent. Folder creation and duplicate JPG export in Illustrator
    remain unverified.

- Add a ScriptUI dialog directly inside `GC-AutoCaputre.js` with explicit modes
  for the currently active EPS or a batch source folder. Batch mode recursively
  discovers EPS files in all subfolders. Require an existing destination folder
  for JPG and log output before processing can start.
  - **ไทย:** เพิ่ม ScriptUI สำหรับ EPS ที่เปิดอยู่หรือ Batch จาก Folder/Subfolder และบังคับเลือก Folder ปลายทางก่อนเริ่ม
- Write a UTF-8 `AutoCapture_Batch_*.txt` summary in the output folder alongside
  existing per-job logs. Create it before document validation or opening queued
  files so runtime errors are recorded before an Error Alert. Preserve previous
  logs and continue with later jobs after a per-job failure. This two-log format
  is superseded by the single-log change under Changed below.
  Reuse already-open EPS documents. Open one queued EPS at a time, finish its
  export and close it without saving before opening the next file. Keep documents
  that were already open and restore the previously active document after the queue.
  - **ไทย:** เปิด EPS จากคิวครั้งละไฟล์ ส่งออกเสร็จแล้วปิดโดยไม่บันทึกก่อนเปิด Job ถัดไป และไม่ปิดเอกสารที่ผู้ใช้เปิดไว้ก่อน
  - **Validation (2026-11-02):** Not tested. Static source and diff review only;
    test files are absent. ScriptUI interaction, recursive discovery, sequential
    open/close behavior and EPS/JPG rendering in Illustrator remain unverified.

- Write a UTF-8 `AutoCapture_Log_yyyymmdd_HHMMSS.txt` beside exported JPGs.
  Record source, SKU, destination, settings, each completed image's local date/time,
  work number, OID, file and bounds, skipped-frame reasons, errors and final counts.
  Preserve partial progress and same-second logs; stop if logging fails.
  - **ไทย:** เพิ่ม log รายรอบพร้อมเวลาที่ส่งออกแต่ละภาพเสร็จ เหตุผลที่ข้าม และสรุปผลย้อนหลัง
- Accept job names with month/day (`MMDD`) and SKU as the minimum, such as
  `1028-N012-16.eps`. Shift `(M)`/`(N)`, platform and set number are optional.
  Preserve the complete SKU and original set suffix: `N012-16-01` stays `N012-16-01`
  in exported JPG filenames and log references. Do not add a set if absent.
  - **ไทย:** ไม่บังคับช่วงเวลา Platform หรือเลขชุดในชื่อ EPS

- Hide every layer named `Border`, including sublayers, during export and restore
  each layer's original visibility after success or failure. Missing Border layers
  do not prevent export.
  - **ไทย:** ซ่อน `Border` ระหว่างส่งออก แล้วคืนค่าการแสดงเดิมหลังจบงานหรือเกิดข้อผิดพลาด
  - **Validation:** All eight mock integration test groups passed; coverage includes visible, hidden, nested,
    duplicate and absent Border layers, cancellation and export failure.
- Add `CONFIG.skuFrameRules` to infer trailing export bounds from the last
  frame's right edge, with per-SKU count, expected total, size, gap, and vertical offset.
  Configure `N012` to append one same-size adjacent frame by default. Match complete
  case-insensitive SKU tokens in document names, without creating document paths.
  - **ไทย:** เติมภาพท้ายของ `N012` จากขอบขวากรอบล่าสุด และเตรียมค่าปรับสำหรับ SKU อื่น
  - **User action:** Verify N012 dimensions against the actual artwork; set
    `expectedFrameCount` when known to avoid extra exports in already complete files.
  - **Validation:** Seven mock integration test groups passed via
    `powershell.exe -NoProfile -File .\tests\run-tests.ps1`; Illustrator rendering not tested.
- Accept a top-level frame layer named `Layout` as well as `กรอบ`. Use the first
  matching layer in document order, without combining layers.
  - **ไทย:** ใช้ชั้นงานชื่อ `Layout` หรือ `กรอบ` ได้ โดยใช้ชั้นแรกที่พบ
- Centralize export settings in `CONFIG`: frame layer names, DPI, JPEG quality,
  filename number width, and the artboard used for export.
  - **ไทย:** รวมค่าตั้งไว้จุดเดียว ให้ทีมปรับงานได้ง่ายขึ้น
- Add usage instructions, configuration notes, and handoff checks in `README.md`.
  - **ไทย:** เพิ่มคู่มือใช้งานและรายการตรวจงานก่อนส่งต่อ
- Add this bilingual changelog and a reusable team entry template.
  - **ไทย:** เพิ่มประวัติการเปลี่ยนแปลงสองภาษาและแบบฟอร์มสำหรับทีม

### Changed / ปรับปรุง

- Show DATE, SHOP and SKU on one row in the ScriptUI diagnostic panel while
  keeping TYPE and No. on their own rows.
  - **ไทย:** จัด DATE, SHOP และ SKU ให้อยู่บรรทัดเดียวกันในแผงสถานะ
  - **Validation (2026-11-21):** Not tested. Static source and diff review only;
    ScriptUI layout in Illustrator remains unverified.

- Route each job's JPGs and mixed PNGs to `<YYYYMMDD>/<OID>/` under the output
  folder. Derive the date from the EPS `MMDD` and the computer's current year;
  use the selected output folder directly when its name already matches the
  job date. Otherwise reuse or create a date child folder, then route by OID.
  Reject jobs with missing or impossible dates while later Batch jobs continue.
  - **ไทย:** ใช้โฟลเดอร์วันที่ที่เลือกอยู่แล้วโดยไม่สร้างซ้อน จากนั้นแยกภาพตาม OID; หากยังไม่มีโฟลเดอร์วันที่จึงสร้างเพิ่ม
  - **Validation (2026-11-19):** Not tested. Static source and diff review only;
    Illustrator folder creation, OID routing and image export remain unverified.

- Restore the ScriptUI `dialog` window and remove the persistent palette engine.
  Close the dialog before changing Illustrator documents, then launch the script
  again for the new active EPS. Keep the corrected output folder picker.
  - **ไทย:** กลับมาใช้หน้าต่าง dialog; เปลี่ยนไฟล์ใน Illustrator หลังปิดหน้าต่างแล้วเปิดสคริปต์ใหม่
  - **Validation (2026-11-19):** Not tested. Static source and diff review only;
    Illustrator button behavior and export remain unverified.

- Keep the ScriptUI window open as a modeless palette while users close and open
  Illustrator documents. Single Mode reads the current active EPS when START is
  pressed; reopening the script raises the existing palette. Superseded by the
  dialog restoration above.
  - **ไทย:** เปิดหน้าต่างค้างไว้ระหว่างเปลี่ยน EPS ได้ และกด START กับไฟล์ที่ active ล่าสุด
  - **Validation (2026-11-19):** Not tested. Static source and diff review only;
    Illustrator palette behavior and export remain unverified.

- Prefix JPG and mixed PNG filenames with the DATE parsed from the EPS name,
  including its optional shift code; use `0000` when the DATE pattern is absent.
  - **ไทย:** เพิ่ม DATE หน้าสุดของชื่อ JPG และ PNG ภาพรวม โดยใช้ `0000` เมื่อชื่อ EPS ไม่มี DATE
  - **Validation (2026-11-17):** Not tested. Static source and diff review only;
    Illustrator export and image names remain unverified.

- Move the ScriptUI window title and version into `CONFIG.uiTitle` and
  `CONFIG.uiVersion`; the dialog displays them as `<title> v<version>`.
  - **ไทย:** ปรับชื่อและเวอร์ชันบนหน้าต่างได้จาก CONFIG ต้นไฟล์
  - **Validation (2026-11-17):** Not tested. Static source and diff review only;
    Illustrator ScriptUI display remains unverified.

- Export JPGs directly to the `OID` folder under the configured output folder,
  without creating a date-pattern folder. Keep DATE display, validation and the
  missing-DATE warning; keep session logs in `logs/sessions`.
  - **ไทย:** ยกเลิกโฟลเดอร์วันที่ของ JPG และส่งออกลงโฟลเดอร์ OID ใต้ปลายทางโดยตรง
  - **Validation (2026-11-17):** Not tested. Static source and diff review only;
    Illustrator export and folder creation remain unverified.

- Separate consecutive jobs in the session log with two blank lines before the
  next `JOB START`, while keeping each event on a single timestamped line.
  - **ไทย:** เว้นสองบรรทัดระหว่าง Job ใน log เพื่อให้ไล่อ่านแต่ละงานได้ง่ายขึ้น
  - **Validation (2026-11-14):** Not tested. Static source and diff review only;
    Illustrator log output remains unverified.

- Show specific updater failures for an unavailable mapped drive, missing NAS
  folder or file, and missing Adobe/preset folders. Keep Windows error messages
  visible when folder creation or copying fails.
  - **ไทย:** ตัวอัปเดตแจ้งจุดที่หาไม่พบ และแสดงสาเหตุจาก Windows เมื่อเขียนไฟล์ไม่ได้
  - **Validation (2026-11-14):** Not tested. Static batch source and diff review
    only; NAS and protected Program Files paths remain unverified.

- Store each UTF-8 session log under `logs/sessions` in the output folder with
  a `.log` extension. Use the timestamped filename directly; a second run in
  the same second overwrites that log instead of adding a numbered suffix.
  Stop with an error if the folders or log cannot be created or written.
  - **ไทย:** ย้าย log ไป `logs/sessions` เป็นไฟล์ `.log` และยกเลิกเลขท้ายชื่อซ้ำ
  - **Validation (2026-11-12):** Not tested. Static source and diff review only;
    folder creation and same-second logging in Illustrator remain unverified.

- Export a repeated JPG to the same filename and let Illustrator overwrite the
  existing image. The then-existing numbered log suffix rule is superseded by
  the session log change above.
  - **ไทย:** ส่งออก JPG ชื่อซ้ำทับไฟล์เดิมทันที; กฎเลขท้าย log ถูกยกเลิกในรายการด้านบน
  - **Validation (2026-11-12):** Not tested. Static source and diff review only;
    repeated export in Illustrator remains unverified.

- Show the current Batch Job as its position within the selected EPS range over
  the selected count, starting at 1 when START EPS selects a later file.
  Give the Current Step label enough width for updated status text.
  - **ไทย:** ช่อง Job แสดงลำดับไฟล์ที่กำลังรันเทียบกับ EPS ที่เลือก และขยายช่อง Current Step เพื่อไม่ให้ข้อความถูกตัด
  - **Validation (2026-11-10):** Not tested. Static source and diff review only;
    Illustrator ScriptUI rendering remains unverified.

- Require every character of a `Name`/`NAME` Type marker whose object name ends
  in `-BC` or `_BC` (case-insensitive) to use Libre Barcode 128 Text Regular.
  Skip its frame with a log reason when the font is wrong or cannot be checked;
  other Type and Group markers keep their existing rules.
  - **ไทย:** Type marker ชื่อท้าย BC ต้องใช้ฟอนต์บาร์โค้ดที่กำหนดทุกตัวอักษร มิฉะนั้นข้ามกรอบและบันทึกเหตุผล
  - **Validation (2026-11-09):** Not tested. Static source and diff review only;
    Illustrator font detection and JPG export remain unverified.

- Sort export frames by their top Y coordinate from top to bottom, then by left
  X from left to right when Y matches, so numbering proceeds one row at a time.
  Keep collection order only when both coordinates match. Include each frame's
  top-left X/Y in exported and skipped log entries.
  - **ไทย:** เรียงกรอบจากแถวบนลงล่าง และจากซ้ายไปขวาในแถวเดียวกัน พร้อมบันทึก X/Y ใน log
  - **Validation (2026-11-07):** Not tested. Static source and diff review only;
    Illustrator export and the absent mock test suite remain unverified.

- Use each export frame's original left-to-right position as the JPG suffix and
  `Work` log value. Keep a Type object in `Name` as a positional marker, but do
  not parse or validate digits after `N` in its object name. A skipped frame does
  not renumber later frames; OID matching remains positional.
  - **ไทย:** เลขท้าย JPG และ `Work` ใช้ลำดับกรอบเดิม ชื่อ Type ใน `Name` ไม่ต้องมีเลขหลัง `N` แต่ยังต้องมี Type อยู่ในกรอบ
  - **Validation (2026-11-04):** Not tested. Static source and diff review only;
    Illustrator export and filename behavior remain unverified.

- Write one UTF-8 `AutoCapture_Log_YYYYMMDD_HHMMSS.txt` per run for both open EPS
  and Batch modes. Include queue events, per-job settings, exported and skipped
  frames, errors, per-job results and final totals in that file. Preserve existing
  logs with numbered suffixes and stop the queue if log writing fails.
  - **ไทย:** รวม log ทั้งรอบและรายละเอียดทุก Job ไว้ไฟล์เดียวต่อการกดเริ่มส่งออก
  - **Validation (2026-11-04):** Not tested. Static source and diff review only;
    Illustrator interaction and export remain unverified.

- Match each OID TextFrame to the export frame containing its geometric center
  instead of building bottom-to-top OID slots and indexing them by work number.
  Require one unambiguous OID TextFrame per frame, and accept work marker Names
  with either a hyphen or underscore, such as `N1-BC` and `N1_BC`.
  - **ไทย:** จับคู่ OID ตามตำแหน่งในกรอบโดยตรง ไม่ใช้ลำดับช่อง และรองรับชื่อชิ้นงานทั้ง `N1-BC` กับ `N1_BC`
  - **Validation (2026-11-02):** Not tested. Test files are absent; static source
    and diff review only. Illustrator position matching remains pending.

- Parse the trailing job identifier as a four-character alphanumeric SKU, a
  one-to-three-character alphanumeric format code and a required two-digit
  sequence. Do not require or validate a month/day prefix. For example,
  `1102(M)-SP-L007-N02-01.eps` is parsed as `SKU=L007`, `Format=N02` and
  `Sequence=01`.
  - **ไทย:** แยก SKU 4 ตัว รหัสรูปแบบ 1–3 ตัว และลำดับที่เลข 2 หลัก โดยไม่บังคับหรือตรวจเดือน/วันในชื่อไฟล์
  - **Validation (2026-11-02):** Not tested. Static source and diff review only;
    test files are absent. Illustrator validation remains pending.

- Match frame Layer/Group names case-insensitively after trimming leading and
  trailing whitespace from both document names and `CONFIG.frameLayerNames`.
  Keep full-name matching, internal whitespace, punctuation and first-container
  selection unchanged. Other layer-name rules are unaffected.
  - **ไทย:** ชื่อกรอบรองรับตัวพิมพ์เล็ก–ใหญ่และช่องว่างหัวท้าย เช่น `CUTLINE` และ ` cutline ` โดยยังเทียบชื่อเต็ม
  - **Validation (2026-11-02):** Not tested. Static source and diff review only;
    test files are absent. Added manual matching cases to README; Illustrator
    validation remains pending.

- Remove `CONFIG.skuFrameRules`, `appendSkuFrames()` and its call. Detect export
  frames only from the first container matching `CONFIG.frameLayerNames`, using
  the existing closed four-point PathItem filter with `height > 1` pt.
  All SKUs, including `N012`, now require actual frames for every export area.
  - **ไทย:** ยกเลิกการเติมกรอบทางขวาตาม SKU ใช้เฉพาะ Rectangle สูงกว่า 1 pt ที่พบจริงใน container ตามรายชื่อที่ตั้งไว้
  - **Validation (2026-11-02):** Not tested. Static source and diff review only;
    test files remain absent from the working tree. Actual Illustrator frame
    detection and export remain unverified for this change.

- Find the first Layer or Group, including nested containers, whose name matches
  `CONFIG.frameLayerNames`. Collect closed four-point Rectangle paths with
  `height > 1` from that container and its nested Groups/sublayers, and preserve
  Layer or Group visibility while exporting.
  - **ไทย:** หา Layer/Group ชื่อกรอบรวมระดับซ้อน และใช้เฉพาะ Rectangle เส้นปิด 4 จุดที่สูงกว่า 1 pt พร้อมคืนสถานะการแสดงเดิม
  - **Validation (2026-10-30):** Automated tests could not be run because the test files are absent from the current working tree. Illustrator export remains unverified.
- Separate the trailing set component from the SKU in the per-job log header;
  for example, write `SKU=N012-11, Set=01` for the filename SKU `N012-11-01`.
  Keep JPG filenames and SKU matching unchanged, and omit Set when absent.
  - **ไทย:** แยกเลขชุดท้ายออกจาก SKU ในหัว log โดยไม่เปลี่ยนชื่อ JPG หรือกฎจับคู่ SKU
  - **Validation (2026-10-30):** Automated tests and Illustrator export were not run.
- Accept numeric and ASCII alphanumeric Order IDs containing at least one digit,
  such as `123456` and `ABC123`. Export a matched work item with `EmptyOID` in
  the JPG filename when its OID slot is empty or invalid instead of skipping it.
  - **ไทย:** รองรับ OID แบบตัวเลขและอักษรอังกฤษผสมตัวเลข และใช้ `EmptyOID` เพื่อส่งออกภาพต่อเมื่อช่อง OID ว่างหรือไม่ถูกต้อง
  - **Validation (2026-10-30):** Automated tests were not run because the test
    files are absent from the current working tree. Illustrator export remains unverified.
- Export as `[SKU with original set suffix]-[Order ID]-[work number].jpg`,
  using hyphens between all filename parts; move export timestamps into the log.
  Extract `N012-03-01` from job names such as `1028(M)-TT-N012-03-01.eps`.
  Read work numbers from Type object Names such as `N3-BC` in the `Name` layer
  at each export position, and pair with Type object Names in `OID`, counting
  bottom to top. Fall back to Type contents when the OID Name is empty, matching
  the Layers panel display in the real EPS. Preserve empty OID slots and long numeric IDs as strings.
  Skip missing or ambiguous metadata; report exported and skipped counts.
  Read local completion time separately after each successful image export.
  - **ไทย:** ใช้ชื่อ SKU, เลขออเดอร์ และลำดับชิ้นงานอย่างน้อย 3 หลัก โดยย้ายเวลาไปไว้ใน log และข้ามกรอบที่จับคู่ข้อมูลไม่ได้
  - **Validation:** Twenty-one Windows JScript mock integration test groups passed,
    covering spatial matching, grouped stacking order, missing values, skipped
    numbering, long IDs, leading zeros, overlapping frames and year rollover.
- Split the script into focused helper functions within a private scope, retaining
  ES3 syntax for Adobe ExtendScript. Add English and Thai code comments.
  - **ไทย:** จัดระเบียบโค้ดและเพิ่มคำอธิบาย เพื่อให้ทีมแก้ไขต่อได้ง่าย

### Fixed / แก้ไข

- Parse trailing SKU tokens individually instead of matching the whole filename with one regular expression. The user's Illustrator log stopped inside `getSku()` for a 27-character document name.
  - **ไทย:** เปลี่ยนการอ่าน SKU ท้ายชื่อเป็นการตรวจแต่ละส่วน เพื่อลดจุดค้างที่พบ
  - **Validation (2026-11-21):** Not tested; static source and diff review only. Illustrator rerun and output names remain unverified.

- Rebuild the persistent ScriptUI palette when the script is launched again, so
  edited callbacks replace the old window. Remove the palette activation refresh
  that called `Window.update()` while focus was moving to its controls. Use
  `Folder.selectDlg()` to preselect the output folder as the API requires.
  - **ไทย:** แก้ปุ่ม START และ Browse ที่ไม่ตอบสนองหลังเปลี่ยนเป็น palette และให้เปิดหน้าต่างใหม่เมื่อเรียกสคริปต์ซ้ำ
  - **Validation (2026-11-19):** Not tested. Static source and diff review only;
    button interaction and export still need Illustrator verification.


- Continue exporting an EPS whose filename has no DATE pattern by displaying
  `0000` and using `0000-MM-DD` as its folder, with the current machine month and
  day. Record a warning with the folder name in the session log;
  dates that match the pattern but are impossible still fail validation.
  - **ไทย:** ชื่อ EPS ที่ไม่มีรูปแบบวันที่แสดง `0000` และใช้โฟลเดอร์ `0000-MM-DD` ตามวันปัจจุบัน พร้อมบันทึกคำเตือนใน log
  - **Validation (2026-11-16):** Not tested. Static source and diff review only;
    Illustrator export and log output remain unverified.

- Reserve enough width for the DATE, SHOP, SKU and No. diagnostic labels so
  values from each Batch EPS filename remain visible when the status updates.
  - **ไทย:** ขยายช่องข้อมูลชื่อไฟล์ใน Status ให้แสดงค่าระหว่าง Batch ได้ครบ
  - **Validation (2026-11-10):** Not tested. Static source and diff review only;
    Illustrator ScriptUI rendering remains unverified.

- Repair malformed ScriptUI statements in the local working copy and restore
  the documented Batch controls: Select all by default, Select some for the
  Optional range, and the directly copyable EPS list.
  - **ไทย:** ซ่อมโค้ดหน้าต่าง Batch ที่มีข้อความแทรกกลางคำสั่ง และให้ตัวเลือกกับรายชื่อไฟล์ตรงตามคู่มือ
  - **Validation (2026-11-10):** Not tested. Static source and diff review only;
    Illustrator ScriptUI interaction remains unverified.

- Derive the four-character SKU directly from the validated job identifier
  instead of a regex capture. A real Illustrator log for
  `1106(M)-SP-N012-03-01.eps` showed `SKU: undefined | 03 | 01` even though JPG
  filenames used `N012-03-01` correctly.
  - **ไทย:** แก้ SKU ใน `JOB INFO` ไม่ให้เป็น `undefined` โดยอ่าน `N012` จากรหัสที่ตรวจผ่านแล้ว
  - **Validation (2026-11-09):** Not tested. Static source and diff review only;
    the user-provided log shows the original failure, and Illustrator rerun is pending.


- Accept a format code without a sequence in document names, such as `N003-A`
  or `N003-R1`, alongside the three existing SKU forms. Interpret a lone two-digit
  suffix as the sequence. Keep numeric format codes when a sequence follows for
  existing jobs such as `N012-11-01`.
  - **ไทย:** รองรับชื่อ SKU-รหัสรูปแบบโดยไม่มีลำดับ และแยก `N003-01` เป็นลำดับตามเดิม
  - **Validation (2026-11-07):** Not tested. Static source and diff review only;
    mock tests are absent and Illustrator export remains unverified.

- Accept trailing document identifiers in all three forms: `SKU`, `SKU-SS`, and
  `SKU-F-SS`. Require the SKU to be one English letter followed by three digits;
  keep optional format and sequence parts in JPG names and log them only when present.
  - **ไทย:** ชื่อ EPS ใช้ SKU อย่างเดียว, SKU-ลำดับ หรือ SKU-รหัสรูปแบบ-ลำดับได้ โดย SKU ต้องเป็นอักษรอังกฤษตามด้วยเลข 3 หลัก
  - **Validation (2026-11-06):** Not tested. Static source and diff review only;
    mock tests are absent and Illustrator export remains unverified.

- Prefer the single populated OID TextFrame within a frame when empty OID
  TextFrames are also present. Keep `EmptyOID` for a lone empty TextFrame and
  skip frames with multiple populated OIDs, multiple empty OIDs without a
  populated OID, or overlapping selected OIDs.
  - **ไทย:** กรอบที่มี OID จริงหนึ่งอันและ TextFrame ว่างจะเลือก OID จริงแทนการข้าม
  - **Validation (2026-11-06):** Not tested. Static source and diff review only;
    Illustrator export remains unverified and mock test files are absent.

- Recognize `NAME` as well as `Name` when selecting the work-marker layer,
  including nested layers. Use the first matching layer in document order.
  - **ไทย:** ตรวจ marker ใน Layer `NAME` ได้ด้วย และใช้ Layer แรกที่พบเมื่อมีทั้งสองชื่อ
  - **Validation (2026-11-06):** Not tested. Static source and diff review only;
    Illustrator export has not been run and mock test files are absent.

- Count only closed four-point Rectangles taller than the configurable
  `minFrameHeightCm` (default 0.5 cm) as export frames. Convert the threshold to
  Illustrator points before comparing height. Exclude shorter or equal-height
  paths before sorting and numbering, so they do not consume frame positions.
  - **ไทย:** ใช้เกณฑ์ความสูงกรอบ 0.5 cm; กรอบที่สูงไม่เกินเกณฑ์ไม่กินเลขลำดับ
  - **Validation (2026-11-06):** Not tested. Static source and diff review only;
    the test files are absent and Illustrator export with the new threshold has not been run.

- Preserve the complete output number when it exceeds the configured digit width,
  instead of truncating it and potentially reusing an earlier filename.
  - **ไทย:** เลขท้ายชื่อภาพไม่ถูกตัดเมื่อมีภาพจำนวนมาก ลดโอกาสชื่อซ้ำ
- Select the artboard being resized before JPEG export, then restore the previously
  active artboard along with the frame layer visibility and artboard bounds.
  - **ไทย:** ใช้หน้ากระดาษให้ตรงกับกรอบภาพ แล้วคืนค่าที่ใช้ก่อนเริ่มงาน
- Attempt each document restoration independently and report both export and
  restoration errors. Report success only after restoration completes without errors.
  - **ไทย:** พยายามคืนค่าทุกส่วน และแจ้งหากส่งออกหรือคืนค่าไม่สำเร็จ
- Use the Documents folder as the initial destination when the document has no
  saved path.
  - **ไทย:** งานที่ยังไม่เคยบันทึกสามารถเปิดหน้าต่างเลือกที่เก็บภาพได้
- Keep the original collection order when frames share the same left coordinate.
  - **ไทย:** กรอบที่อยู่แนวซ้ายตรงกันจะได้ลำดับภาพคงที่

## Initial development / เริ่มพัฒนา — 2026-10-28

These are development commits, not a tagged release. Names below are the Git
author names recorded on each commit.

เป็นประวัติเริ่มต้นจาก Git ยังไม่มีการระบุเวอร์ชันเผยแพร่

### Added / เพิ่ม

- Create the repository and the initial project title in `README.md`.
  - **ไทย:** สร้างพื้นที่เก็บโปรเจกต์และชื่อโครงการ
  - **Contributor:** chettapol108-rgb
  - **Reference:** [76ad9f0 — Initial commit](https://github.com/chettapol108-rgb/GC-AutoCapture/commit/76ad9f0d03001f1d5c1fff797ecdb9d4947743c1)
- Add the initial Illustrator script in `GC-AutoCaputre.js` to export JPG images
  from paths in the `กรอบ` layer, ordered from left to right, with a destination
  folder picker and numbered filenames. The commit describes the code as unfinished.
  - **ไทย:** เพิ่มสคริปต์ส่งออกภาพตามกรอบจากซ้ายไปขวา เป็นงานเริ่มต้นที่ยังไม่เสร็จ
  - **Contributor:** GC.Design2
  - **Reference:** [7285050 — Initial Code - not finish](https://github.com/chettapol108-rgb/GC-AutoCapture/commit/7285050eacf30d1214acd64dfb338d4603fb3f83)

## Team update guide / วิธีบันทึกสำหรับทีม

1. Add an entry under **Unreleased** with each meaningful change. Describe what
   users will notice, including any action they need to take.
   **ไทย:** แก้อะไรให้บันทึกไว้ พร้อมบอกว่าผู้ใช้ต้องทำอะไรเพิ่มไหม
2. Use **Added**, **Changed**, **Fixed**, **Removed**, or **Known issues** as needed.
   Write the English explanation first, then one short Thai sentence in plain language.
   **ไทย:** เลือกหมวดให้ตรง เขียนอังกฤษแล้วสรุปไทยสั้น ๆ เลี่ยงศัพท์เทคนิค
3. Record the contributor's name and a commit or PR link for each change or related
   group of changes. Use Git/PR history to confirm authorship; do not guess.
   **ไทย:** ใส่ชื่อผู้แก้และลิงก์งาน เพื่อย้อนดูรายละเอียดและสอบถามได้
4. Record actual validation results. Say **Not tested** if no check was run, and
   describe known limitations that affect users.
   **ไทย:** บอกว่าตรวจอะไรแล้ว หากยังไม่ได้ทดสอบให้ระบุตามจริง
5. When releasing, move the completed entries to a heading such as
   `## [version] — YYYY-MM-DD`, using the actual version and release date.
   Keep unfinished work under **Unreleased** and preserve older entries.
   **ไทย:** เมื่อออกเวอร์ชัน ให้ย้ายเฉพาะงานที่พร้อมไปไว้ใต้เลขเวอร์ชันและวันที่จริง

### Copyable entry / แบบฟอร์มสำหรับคัดลอก

Place this entry under the appropriate category in **Unreleased**. Replace every
placeholder before merging; use **Not tested** where applicable.

คัดลอกไปใส่หมวดที่เหมาะสมด้านบน แล้วกรอกข้อมูลให้ครบก่อนรวมงาน

```markdown
- **English:** [What changed and how it affects users.]
  - **ไทย:** [สรุปสั้น ๆ ว่าผู้ใช้ได้อะไรหรือควรรู้อะไร]
  - **Contributor:** [Name or GitHub username]
  - **Reference:** [Commit or PR link]
  - **Validation:** [Checks performed and results, or Not tested]
  - **User action:** [Required steps, or None]
```
