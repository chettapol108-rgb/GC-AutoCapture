# คลังสมองและ handoff — GC-AutoCapture

## Decode DEV อ่าน Layer OID ก่อน — 2026-12-16

- State / หมวด: S4 ลำดับแหล่ง OID และลดการสแกนทั้งเอกสาร
- หลักฐานก่อนแก้: prepareExports() ใช้ Barcode > Variable > Layer OID; log ล่าสุดมี scan 14 ครั้งรวม 403.417 วินาที โดย pageItems.length/index รวม 399.410 วินาที ผู้ใช้แสดง Layer OID ชั้นนอกและขอใช้ Layer > Variable > Barcode
- วิธีแก้: เปลี่ยนเฉพาะ Decode DEV ให้ Layer OID มาก่อน รวบรวม TextFrame ใน Layer ครั้งเดียวเมื่อกรอบผ่าน Name gate; Variable และ barcode เป็น lazy collections เมื่อ candidateCount เป็น 0 ในกรอบนั้น เพิ่ม debug SKIPPED เมื่อไม่ต้องค้น และ session OID SOURCE ตามแหล่งที่ใช้จริง ไม่เปลี่ยนวิธีค้น Group N/ขอบเขต scan หรือกฎจับคู่/ตรวจค่า
- กติกา: ไม่มี candidate จึงไปต่อ ค่าว่างใน Layer/Variable ยังข้าม ค่าผิด/กำกวมยังใช้ผล EmptyOID ตาม matcher เดิม ไม่เดาข้อมูลจากแหล่งถัดไป Barcode ผิดยังข้าม เมื่อทุก source ไม่มีวัตถุ คง EmptyOID พร้อมเหตุผลจาก Variable ห้ามใช้ผล barcode ว่างที่ไม่มี value มาเขียนทับ
- ผลตรวจจริง: Not tested; ตรวจ source/diff และ git diff --check เท่านั้น ปรับ tests/oid-decode.test.js ให้ตรวจ priority, collections ครั้งเดียว, Layer ครบไม่อ่าน Variable/barcode, Variable ครบไม่ scan barcode, earlier-source empty/invalid/ambiguous, mixed sources และไม่มี source โดยไม่รัน ชุดตรวจ diff ยังรายงาน trailing whitespace เดิมของ export log ในไฟล์หลัก
- งานค้าง: ตรวจด้วย EPS สำเนาที่มี OID Layer ชั้นนอกตรงตามรูป เทียบ OID ต่อกรอบ/แหล่งใน session log และเวลา scan รวมกรณี Layer มีข้อมูลไม่ครบ ค่าว่าง กำกวม และไม่มี Layer; ยังไม่ยืนยันภาพหรือความเร็ว ยังไม่ commit/push

## วินาทีและรายละเอียดขั้นค้น barcode — 2026-12-16

- State / หมวด: Diagnostics / ประสิทธิภาพการค้น OID ใน Decode DEV
- หลักฐานก่อนแก้: log แนบ Pasted text.txt เริ่ม 15:33:34 มี COLLECT_BARCODE_TEXT 15 ครั้ง รวม 430.416 วินาที ช่วง 6.191–60.901 วินาที; MATCH_FRAME_ITEMS/MATCH_FRAMES_AND_OID เป็นเวลาครอบขั้นเดียวกัน ห้ามบวกรวมซ้ำ MATCH_BARCODE_OID 59 ครั้งรวม 0.086 วินาที สูงสุด 0.011 วินาที การตรวจความยาวอยู่ในขั้นหลัง จึงไม่ใช่จุดช้าหลักตามหลักฐานนี้ ยังระบุ native property ต้นเหตุไม่ได้
- วิธีแก้: main และ Decode DEV เปลี่ยน ElapsedMs เป็น ElapsedSec ทศนิยม 3 ตำแหน่ง พร้อม *** เมื่อเกิน CONFIG.slowStepThresholdMs (1000); Decode DEV เพิ่ม CONFIG.barcodeScanTiming=true จับเวลาแยก pageItems, length, index, parent, typename, name และ layers ระหว่าง traversal พร้อมจำนวนครั้ง ข้อผิดพลาด และ path ของครั้งที่ช้าที่สุด สรุปหลัง scan เพื่อลดการเขียนเครือข่ายในลูป ไม่เปลี่ยนกฎ OID หรือวิธีจับคู่
- ผลตรวจจริง: Not tested; วิเคราะห์ log จริงและตรวจ source/diff เท่านั้น เพิ่ม tests/debug-timing.test.js และปรับ helper loader ของ tests/oid-decode.test.js โดยไม่รัน ไม่ส่งออกจริง git diff --check ยังมี trailing whitespace เดิมใน export log ของ GC-AutoCapture.js
- งานค้าง: รัน Decode DEV กับสำเนา EPS/output ทดสอบ แล้วดู BARCODE_SCAN SUMMARY/API เทียบ Access, Reads, ElapsedSec, MaxSec, SlowestAt และ Errors เพื่อระบุ native API ที่ช้า เวลาขั้นครอบรวมการเขียนสรุป debug แต่ API time ไม่รวมการเขียนไฟล์; timer และการเก็บสถิติมี overhead ปิด barcodeScanTiming เพื่อเทียบภายหลัง ยังไม่ยืนยันความเร็วหรือภาพ ยังไม่ commit/push

## ไฟล์หลักใช้ debug หลายปลายทาง — 2026-12-16

- State / หมวด: Startup diagnostics และการนำพฤติกรรม DEV มาใช้ในไฟล์หลัก
- หลักฐานก่อนแก้: GC-AutoCapture.js ยังใช้ startupLogFile ตัวเดียวและ debugFolderPath มีเพียง G: ต่างจาก OID DEV ที่เพิ่ม logs/debugs แล้ว ผู้ใช้ขอใช้กับไฟล์หลักด้วย
- วิธีแก้: นำเฉพาะ logging helpers, CONFIG.debugFolderPath และการเตรียมปลายทางหลัง START จาก OID DEV มาใช้ในไฟล์หลัก; ปรับ tests/debug-log.test.js ให้อ่านไฟล์หลักเป็นค่าเริ่มต้น และเลือก DEV ด้วย --oid-dev พร้อมปรับ README
- ผลตรวจจริง: Not tested; ตรวจ source/diff และ git diff --check เท่านั้น ไม่รันชุดทดสอบ สคริปต์ หรือ Illustrator
- งานค้าง: ตรวจไฟล์ debug ทั้ง G: และ output/logs/debugs ใน Illustrator รวมประวัติก่อน START, START ซ้ำ, เปลี่ยนปลายทาง และแต่ละ path เขียนไม่ได้ ใช้เอกสารสำเนาและ output ทดสอบแยก ยังไม่ commit/push

## OID DEV เพิ่ม debug ที่ destination — 2026-12-16

- State / หมวด: Startup diagnostics และตำแหน่ง log หลัง START
- หลักฐานก่อนแก้: CONFIG.debugFolderPath เป็น array ที่มี path G: แต่ setStartupLogFolder() สร้าง File เดียวและ flushStartupLog() ลบข้อความหลังเขียน ทำให้ยังไม่รองรับหลาย path หรือ replay ให้ destination ใหม่
- วิธีแก้: เพิ่ม "logs/debugs" ใน array อ้างอิง output จริงหลัง START ตรวจข้อมูลเบื้องต้นและเตรียม logs/sessions; path เต็มยังเริ่มเขียนทันที เก็บประวัติและ cursor แยกปลายทาง ป้องกัน path ซ้ำ/START ซ้ำ พร้อมปิดไฟล์ใน finally เมื่อเขียนผิดพลาด ถ้าเปลี่ยน destination หยุดส่งเหตุการณ์ใหม่ไป output เก่า แต่ replay ประวัติทั้งสคริปต์ไป output ใหม่
- ผลตรวจจริง: Not tested; ตรวจ source/diff และ git diff --check เท่านั้น เพิ่ม tests/debug-log.test.js โดยไม่รัน ไม่มีการส่งออกจริง
- งานค้าง: ตรวจใน Illustrator ด้วย output ทดสอบ แยกกรณี G: ใช้ไม่ได้, destination ใช้ไม่ได้, START ซ้ำ, เปลี่ยน destination และ Cancel ก่อน START; ตรวจ UTF-8 และประวัติครบทั้งสองที่ การเก็บประวัติใช้หน่วยความจำตามปริมาณ debug จนปิดสคริปต์ ยังไม่ commit/push

## ยกเลิก DATE แบบวงเล็บเหลี่ยม — 2026-12-12

- **State/หมวด:** S2 อ่านชื่อเอกสารและ DATE; ย้อนพฤติกรรมการตรวจรูปแบบวันที่
- **หลักฐานก่อนแก้:** ผู้ใช้ขอยกเลิกการรองรับ `[]`; รายการก่อนหน้าเพิ่ม `MMDD[A]` ใน `isJobDatePattern()` ข้อความผิดพลาด README และ CHANGELOG
- **วิธีแก้:** รับเฉพาะ `MMDD`, `MMDD(A)` และ `MMDD-DD` อีกครั้ง พร้อมลบคำอธิบายและกรณีตรวจ `[]` ออกจาก README และรายการ Unreleased ใน CHANGELOG; คงบันทึก handoff เดิมเป็นประวัติ
- **ผลตรวจจริง:** Not tested; ตรวจ source และ diff เท่านั้น ไม่ได้รันชุดทดสอบหรือ Illustrator
- **งานค้าง:** ตรวจใน Illustrator ด้วย EPS สำเนาว่า `1204(M)-SP-N003-01.eps` ผ่าน และ `1204[M]-SP-N003-01.eps` ไม่ผ่านเมื่อไม่มี Variable DATE ที่ใช้ได้

## รับวันที่แบบวงเล็บเหลี่ยมในชื่อ Job — 2026-12-07

- **State/หมวด:** S2 อ่านชื่อเอกสารและ DATE; ตรวจข้อมูลก่อนส่งออก
- **หลักฐานก่อนแก้:** ผู้ใช้แจ้งว่าไฟล์ที่ขึ้นต้น `1204[M]` ได้ข้อผิดพลาดไม่พบ pattern filename; `isJobDatePattern()` รับเฉพาะรหัสกะใน `()` จึงปฏิเสธ `[]`
- **วิธีแก้:** ให้ตัวตรวจ DATE รับ `MMDD[A]` จากชื่อเอกสารและ Variable `DATE` โดยยังตรวจวันที่จริงด้วย `validateJobDate()` และคงข้อความ DATE ต้นฉบับในชื่อ JPG/log; โฟลเดอร์วันที่ใช้ `MMDD`
- **ผลตรวจจริง:** Not tested; ตรวจ source และ diff เท่านั้น ไม่ได้รันชุดทดสอบหรือ Illustrator
- **งานค้าง:** ลอง EPS สำเนา `1204[M]-SP-N003-01.eps` ใน Illustrator พร้อม DATE จาก Variable และกรณีวันที่ไม่จริง; ตรวจ Status, log, ชื่อ JPG และโฟลเดอร์วันที่

## เปิด Layer เฉพาะ H016 ระหว่างส่งออก — 2026-12-07

- **State/หมวด:** S5 ตั้งค่า visibility ก่อนส่งออก และ S6 คืนสถานะเอกสาร
- **หลักฐานก่อนแก้:** `collectBorderLayers()` และ `collectFrameNamedItems()` ทำให้ `FC Frame Layer1` ถูกซ่อน ส่วน `ART-Template` ไม่มีข้อกำหนดให้เปิด; ผู้ใช้ระบุว่าภาพ H016 ต้องเห็นทั้งสอง Layer
- **วิธีแก้:** เมื่อ SKU เป็น `H016` หรือขึ้นต้น `H016-` เก็บ visibility ของ Layer ชื่อเต็มทั้งสองและ Layer แม่ แล้วเปิดหลังขั้นซ่อนทั่วไป; คืนค่าเดิมผ่าน `restoreDocumentState()` แม้ส่งออกล้มเหลว SKU อื่นใช้กฎเดิม
- **ผลตรวจจริง:** Not tested; ตรวจ source และ diff เท่านั้น ไม่ได้รันชุดทดสอบหรือ Illustrator
- **งานค้าง:** ส่งออก EPS สำเนา H016 ในโฟลเดอร์แยก ตรวจภาพ, visibility เดิมของ Layer แม่/ลูก, กรณี export ผิดพลาด และ SKU อื่น

## ข้ามกรอบที่มี OID ว่าง — 2026-12-07

- **State/หมวด:** S4 จับคู่ OID และกำหนดรายการส่งออก
- **หลักฐานก่อนแก้:** ผู้ใช้พบว่า N010 มี `Nx-OID` ที่ `contents` ว่าง แต่ได้ JPG ชื่อ `EmptyOID`; `findOrderIdAtPosition()` คืน `EmptyOID` และ `prepareExports()` ยังเพิ่มกรอบในรายการส่งออก
- **วิธีแก้:** นับ TextFrame OID ที่ค่าเป็นว่างหลังตัดช่องว่างหัวท้าย หากไม่มี OID ที่ใช้ได้และมีค่าว่างในแหล่งที่เลือก ให้บันทึกกรอบเป็น `SKIPPED` พร้อมเหตุผล โดยคงเลขกรอบเดิมและยังใช้ OID ที่ถูกต้องหนึ่งค่าเมื่ออยู่ร่วมกับค่าว่าง
- **ผลตรวจจริง:** Not tested; ตรวจ source และ diff เท่านั้น ไม่ได้รันชุดทดสอบหรือ Illustrator
- **งานค้าง:** ใช้ EPS สำเนาของ N010 และโฟลเดอร์ทดสอบแยก ตรวจกรอบที่ OID ว่าง, ว่างร่วมกับค่าถูกต้อง, ไม่มี binding, Layer `OID` ว่าง, ชื่อ JPG และ `SKIPPED` ใน log

## เลือกช่วง Batch ด้วย SKU (2026-11-26)

- **State/หมวด:** S1 ค้นหาและเลือก EPS; UI และการเลือกคิว
- **หลักฐานก่อนแก้:** `findEpsBoundary()` เทียบชื่อ EPS ทั้งชื่อและฟ้องเมื่อชื่อซ้ำในหลาย Subfolder; ช่อง START/END ระบุชื่อไฟล์
- **วิธีแก้:** ให้ช่อง START SKU / END SKU เทียบ SKU จาก `getSku()` และ `parseSkuForLog()` แบบไม่แยกตัวพิมพ์เล็กใหญ่; START เลือกไฟล์แรกและ END เลือกไฟล์สุดท้ายที่ตรงกันตามลำดับ path
- **ผลตรวจจริง:** Not tested; ตรวจ source และ diff เท่านั้น ยังไม่ได้รันชุดทดสอบหรือเปิดใน Illustrator
- **งานค้าง:** ตรวจ ScriptUI กับไฟล์ตัวอย่างทั้ง SKU ซ้ำ ขอบเขตว่าง ตัวพิมพ์เล็ก/ใหญ่ และช่วงกลับด้าน

## เพิ่มกฎกรอบ 001 จาก N1-OID (2026-11-23)

- **State/หมวด:** S4 ตรวจข้อมูล Job; การจับคู่ Name marker และ OID
- **หลักฐานก่อนแก้:** `prepareExports()` ยอมรับ Type `N1-OID` เป็น Name marker อยู่แล้ว แต่เมื่อมี Layer/Group `OID` แยก จะยังต้องหา OID จากที่นั้น จึงไม่สามารถใช้ค่าใน `N1-OID` แทนได้
- **วิธีแก้:** หากกรอบ 001 ไม่มี Type ชื่อลงท้าย `-BC`/`_BC` ให้ตรวจ Type `N1-OID`/`N1_OID` ใน Layer `Name`/`NAME` ที่มีจุดกึ่งกลางในกรอบ ใช้ `contents` เมื่อเป็น OID ที่ถูกต้อง และข้ามพร้อมเหตุผลเมื่อซ้ำ อยู่ในกรอบซ้อน หรือค่าไม่ถูกต้อง
- **ผลตรวจจริง:** Not tested; ตรวจเฉพาะ source และ diff ยังไม่ได้รันชุดทดสอบหรือส่งออกผ่าน Illustrator
- **งานค้าง:** ลองไฟล์สำเนาจริงทั้งกรณีมี/ไม่มี Layer `OID`, ค่า OID ว่าง/ผิดรูปแบบ, ชื่อซ้ำ และกรอบซ้อน เพื่อตรวจภาพกับ log

เอกสารนี้บันทึกสถานะการทำงาน จุดวินิจฉัยปัญหา และวิธีแก้ที่ตรวจสอบย้อนกลับได้สำหรับ `GC-AutoCaputre.js` ใช้ [README.md](README.md) เป็นคู่มือพฤติกรรมปัจจุบัน และ [CHANGELOG.md](CHANGELOG.md) เป็นประวัติการเปลี่ยนแปลง การเปลี่ยนโค้ดหรือเอกสารใน working copy ยังไม่ถือว่าเป็นผลทดสอบ

## ภาพรวม state ปัจจุบัน

ชื่อในคอลัมน์ State เป็นชื่อใช้อ้างอิงใน handoff; ข้อความ `Current Step` และคำใน log ระบุแยกไว้ตามที่โค้ดใช้จริง

| State | จุดเข้า / หลักฐาน | สิ่งที่ต้องส่งต่อเมื่อหยุดหรือผิดพลาด |
| --- | --- | --- |
| S0 รอเลือกงาน | `showCaptureDialog()` แสดง Single/Batch; `Current Step: WAITING ...` แล้ว `รอเริ่มงาน` | โหมด, EPS ที่เปิดอยู่, source/destination ที่เลือก; การปิดหน้าต่างก่อน START ไม่มี log |
| S1 ค้นหาและเลือก EPS | Batch ใช้ `collectEpsFiles()` และ `getBatchFileSelection()`; UI แสดงจำนวนและ `[x]`/`[ ]` | path ต้นทาง, จำนวนที่พบ/เลือก, Select all หรือ Select range, START/END SKU, ข้อความ error หากไม่พบ SKU หรือลำดับกลับด้าน |
| S2 ตรวจปลายทาง | START ตรวจ source และ destination แล้ว `ensureOutputFolder()` | path ที่เลือกและ path `.AutoCapture` จริง; หากไม่ผ่าน UI แสดงข้อผิดพลาดและยังไม่สร้าง log |
| S3 เริ่มรอบและเปิด Job | `runSelection()` สร้าง log ใน `logs/sessions`; `RUN START`, `DISCOVERED`, `JOB START`, `BEFORE`/`AFTER` ของ `OPEN_EPS`; UI `Opening EPS...` | path log, โหมด, ลำดับ Job ในชุดที่เลือก, source EPS, เปิดอยู่เดิมหรือเปิดโดยสคริปต์ |
| S4 ตรวจข้อมูล Job | `getDocumentInfo()`, `executeJob()`, `findFrameContainer()`, `collectFrames()`, `prepareExports()`; UI `Filename Generating...`; log `JOB INFO`, `SKIPPED` | SKU/format/sequence, container กรอบ, จำนวน Frames/Planned/Skipped, เหตุผลและพิกัดของแต่ละกรอบที่ข้าม |
| S5 ส่งออกภาพ | `exportFrames()` และ `exportMixedGroups()`; UI `Exporting .jpg n/total` หรือ `Exporting mixed .png n/total`; log `EXPORTED`, `MIXED`, `MOVED` หลังแต่ละขั้นสำเร็จ | Frame, Work, OID, bounds, path JPG/PNG, ช่วงกรอบ, path JPG หลังย้าย; ไฟล์อยู่ใต้โฟลเดอร์ `OID` ของปลายทาง |
| S6 คืนสถานะและจบ Job | `finally` เรียก `restoreDocumentState()`; `JOB END` เป็น `SUCCESS`, `ALL_SKIPPED` หรือ `FAILED`; UI `Export Success !` เมื่อ `executeJob()` คืนผล | Artboard bounds/active index และ visibility ที่คืนได้หรือคืนไม่ได้, จำนวน Exported/Skipped/Not exported, การปิด EPS ที่สคริปต์เปิด |
| S7 จบรอบหรือผิดพลาด | log `RUN END` หรือ `ALERT ERROR`; UI `JOB DONE` หรือ `เกิดข้อผิดพลาด` | จำนวน Job ที่สำเร็จ/ผิดพลาด, path log, first error, ไฟล์ที่ส่งออกสำเร็จก่อนหน้า, เอกสารที่ active หลัง Batch |

Batch พยายามทำ Job ถัดไปหลังข้อผิดพลาดราย Job แต่หยุดเมื่อเขียน log ล้มเหลว ส่วนการยกเลิกก่อน START ไม่สร้าง log และไม่เริ่ม export การแสดง `JOB DONE` ใน UI คือจบรอบการประมวลผล จึงต้องอ่าน `JOB END`/`RUN END` และจำนวน error ใน log เพื่อสรุปผลจริง

## หมวดปัญหาและจุดตรวจ

| หมวด | อาการ / หลักฐานที่ควรเก็บ | จุดตรวจและแนวแก้ |
| --- | --- | --- |
| UI และการเลือกคิว | ปุ่ม/รายการ EPS ผิด, จำนวนที่เลือกไม่ตรง, START/END หาไม่พบ | S0–S2; ตรวจโหมด, path, SKU ซ้ำข้าม subfolder, ลำดับ path; ดู `showCaptureDialog()`, `getBatchFileSelection()` |
| ชื่อไฟล์และ SKU | `SKU: undefined`, ไม่พบ SKU, JPG ชื่อผิด | S4; เก็บชื่อ EPS เต็มและ `JOB INFO`; ดู `getSku()`, `getDocumentInfo()`, `parseSkuForLog()`, `createOutputFile()` |
| กรอบและลำดับ | ไม่พบกรอบ, กรอบเล็กถูกนับ, เลขท้ายไม่ตรง | S4; เก็บชื่อ container, height, bounds และลำดับ `Frame`; ดู `findFrameContainer()`, `collectFrames()` และเกณฑ์ `minFrameHeightCm` |
| Name/OID และฟอนต์ | `SKIPPED`, `EmptyOID`, กรอบซ้อน, barcode font ผิด | S4; เก็บชื่อ/contents/ชนิดวัตถุ, bounds ของ marker และ OID, เหตุผล `SKIPPED`; ดู `prepareExports()` |
| JPG และปลายทาง | export ล้มเหลว, path ผิด, ชื่อซ้ำ | S2/S5; เก็บ destination, OID, output path, DPI/quality, กรอบที่ล้มเหลว; ดู `ensureOutputFolder()`, `createOutputFile()`, `exportFrames()` |
| Log และการกู้ผล | log สร้าง/เขียนไม่ได้, สรุปไม่ตรง, งานหยุดกลางคิว | S3–S7; เก็บ log เต็มและภาพสุดท้ายที่มี `EXPORTED`; ดู `createLog()`, `appendLog()`, `runSelectionWithLog()` |
| สถานะ Illustrator | Artboard/visibility ไม่คืน, EPS ปิดไม่สำเร็จ | S5–S7; เก็บค่าก่อน/หลัง, error ทั้ง export และ restore; ดู `restoreDocumentState()` และ `finally` ในคิว |

## บันทึกวิธีแก้ที่มีหลักฐาน

รายการนี้สรุปจาก `CHANGELOG.md` ใน working copy วันที่ 2026-11-10 สถานะ validation ของแต่ละกรณีเป็นผลที่บันทึกไว้ใน changelog ณ เวลานั้น ไม่ใช่ผลทดสอบของเอกสารนี้

| ID / State | ปัญหา | วิธีแก้ที่บันทึกไว้ | สถานะหลักฐาน |
| --- | --- | --- | --- |
| KB-001 / S1 | คำสั่ง ScriptUI สำหรับ Batch เสียรูป และการเลือกช่วงไม่ตรงคู่มือ | ซ่อมคำสั่ง UI; ค่าเริ่มต้น Select all, Select some เปิดช่วง, รายชื่อ EPS เลือกข้อความได้ | `CHANGELOG.md` Fixed 2026-11-10: Not tested; รอตรวจ ScriptUI ใน Illustrator |
| KB-002 / S4 | `JOB INFO` แสดง `SKU: undefined` สำหรับ `1106(M)-SP-N012-03-01.eps` | อ่าน SKU 4 ตัวจาก identifier ที่ตรวจแล้ว | `CHANGELOG.md` Fixed 2026-11-09: มี log ของอาการเดิม; การรันซ้ำใน Illustrator ยังรออยู่ |
| KB-003 / S4 | OID ว่างหนึ่งรายการทำให้จับคู่กรอบที่มี OID จริงไม่ได้ | เลือก OID ที่มีค่าเพียงหนึ่งรายการก่อน placeholder ว่าง; คง `EmptyOID` เมื่อมีแต่ OID ว่างหนึ่งรายการ | `CHANGELOG.md` Fixed 2026-11-06: Not tested; ยังรอตรวจ export จริง |
| KB-004 / S4 | Rectangle เตี้ยไม่ควรกินลำดับกรอบ | กรอง PathItem เส้นปิด 4 จุดที่สูงกว่า `minFrameHeightCm` ก่อนเรียงและกำหนดเลข | `CHANGELOG.md` Fixed 2026-11-06: Not tested; ยังรอตรวจ Illustrator |
| KB-005 / S5–S6 | Artboard ที่ active อาจไม่ตรงกับกรอบส่งออก และการคืนค่าบางส่วนอาจล้มเหลว | เลือก Artboard ที่ปรับขอบก่อน export; คืน bounds, visibility และ active index แยกกัน พร้อมรวม error | `CHANGELOG.md` Fixed: ไม่มีผลตรวจใหม่เฉพาะรายการนี้ใน working copy; ต้องยืนยันใน Illustrator |

### KB-006 — แยกภาพตาม DATE ของแต่ละ EPS

- วันที่ / สถานะ: 2026-11-11; แก้แล้วรอตรวจ
- State / หมวด: S4–S5; JPG และปลายทาง
- อาการและวิธีทำซ้ำ: Batch ที่มี `1112(M)` และ `1113(N)` เคยส่ง JPG ลงโฟลเดอร์ OID ใต้ output เดียวกัน ไม่มีโฟลเดอร์วันที่ของแต่ละไฟล์
- หลักฐานก่อนแก้: `exportFrames()` เดิมเรียก `ensureOrderFolder(folder, orderId)` โดย `folder` เป็น destination กลาง; `getDocumentInfo()` อ่าน DATE จากชื่อ EPS อยู่แล้ว
- สาเหตุที่ยืนยัน: ขั้นตอนสร้าง path JPG ไม่ได้นำ DATE มาใช้
- วิธีแก้: `executeJob()` ตรวจ DATE แบบ MMDD กับปีปัจจุบันของเครื่อง แล้ว `ensureDateFolder()` สร้าง `YYYY-MM-DD` ก่อนส่งต่อให้ `exportFrames()` แยก OID; DATE ขาดหรือผิดพลาดทำให้ Job นั้นล้มเหลวและบันทึก error
- ผลหลังแก้: ตรวจ source และ diff แล้ว; ยังไม่มีผลส่งออกจริง
- Validation: Not tested; ไม่ได้รันชุดทดสอบหรือ Illustrator ตามข้อกำหนด repository
- งานค้าง / วิธีตรวจต่อ: ส่งออก Batch สองวันที่และวันผิดรูปแบบในโฟลเดอร์ทดสอบแยก ตรวจ path JPG, log, การทำ Job ถัดไป และการคืนสถานะเอกสาร
- อ้างอิง: `CHANGELOG.md` Unreleased / Added

### KB-007 — เขียนทับ JPG เมื่อส่งออกชื่อซ้ำ

- วันที่ / สถานะ: 2026-11-12; แก้แล้วรอตรวจ
- State / หมวด: S5; JPG และปลายทาง
- อาการและวิธีทำซ้ำ: ส่งออก EPS เดิมไปปลายทางเดิมซ้ำ ได้ JPG ชื่อใหม่ต่อท้าย `_02`, `_03` แทนการแทนที่ไฟล์ชื่อเดิม
- หลักฐานก่อนแก้: `createOutputFile()` วนตรวจ `file.exists` แล้วเติมเลขท้าย; README ระบุการเติม `_02`, `_03` สำหรับ JPG
- สาเหตุที่ยืนยัน: ขั้นตอนสร้าง path JPG เลี่ยงชื่อที่มีอยู่ก่อนเรียก `doc.exportFile()`
- วิธีแก้: ให้ `createOutputFile()` คืน path ชื่อมาตรฐานเดิมเสมอ เพื่อให้ Illustrator ส่งออกทับ JPG ชื่อซ้ำ; การเปลี่ยน log ภายหลังบันทึกใน KB-008
- ผลหลังแก้: ตรวจ source และ diff แล้ว; ยังไม่มีผลส่งออกจริง
- Validation: Not tested; ไม่ได้รันชุดทดสอบหรือ Illustrator ตามข้อกำหนด repository
- งานค้าง / วิธีตรวจต่อ: ใช้ EPS ตัวอย่างและโฟลเดอร์ทดสอบแยก ส่งออกซ้ำ ตรวจ JPG path เดิมถูกเขียนทับ ไม่มี JPG `_02` ใหม่ และตรวจ log ตาม KB-008
- อ้างอิง: `CHANGELOG.md` Unreleased / Changed

### KB-008 — ย้าย session log และยกเลิกเลขท้าย

- วันที่ / สถานะ: 2026-11-12; แก้แล้วรอตรวจ
- State / หมวด: S3–S7; Log และการกู้ผล
- อาการและวิธีทำซ้ำ: log อยู่ที่โฟลเดอร์ผลลัพธ์โดยตรง เป็น `.txt` และชื่อซ้ำในวินาทีเดียวกันถูกเติม `_02`
- หลักฐานก่อนแก้: `createUniqueLogFile()` สร้าง path `.txt` และวนตรวจ `file.exists`; `createLog()` ส่ง output root ให้ helper นี้
- สาเหตุที่ยืนยัน: path และนามสกุล log ถูกกำหนดใน helper เดิม และมีลูปหลบชื่อซ้ำ
- วิธีแก้: `createLog()` สร้าง `logs/sessions` ใต้โฟลเดอร์ผลลัพธ์ เปิดไฟล์ `.log` แบบ `w` เมื่อเริ่มรอบ แล้วเขียนรายการถัดไปแบบ append; ชื่อชนในวินาทีเดียวกันเขียนทับ log เดิม
- ผลหลังแก้: ตรวจ source และ diff แล้ว; ยังไม่มีผลสร้างโฟลเดอร์หรือ log จริงใน Illustrator
- Validation: Not tested; ไม่ได้รันชุดทดสอบหรือ Illustrator ตามข้อกำหนด repository
- งานค้าง / วิธีตรวจต่อ: ตรวจ path, UTF-8, การเขียนทับ log ในวินาทีเดียวกัน และการหยุดเมื่อสร้างโฟลเดอร์หรือ log ไม่สำเร็จด้วยปลายทางทดสอบแยก
- อ้างอิง: `CHANGELOG.md` Unreleased / Changed

### KB-009 — อัปเดตสคริปต์จาก NAS ไปยัง Illustrator หลายปี

- วันที่ / สถานะ: 2026-11-14; เพิ่มตัวอัปเดตแล้วรอตรวจบนเครื่องจริง

- State / หมวด: ก่อน S0; การติดตั้งและอัปเดตสคริปต์

- อาการและวิธีทำซ้ำ: แต่ละเครื่องมีโฟลเดอร์ `Adobe Illustrator 20xx` ต่างปีกัน จึงต้องคัดลอก `GC-AutoCaputre.js` จาก NAS ไปยัง `Presets\en_US\Scripts` ด้วยมือ

- หลักฐานก่อนแก้: ผู้ใช้ระบุ source `G:\004 Program\illustrator-Stuff\Auto Capture\GC-AutoCaputre.js` และปลายทางที่ปีเปลี่ยนตามเครื่อง; repository เดิมไม่มี updater

- วิธีแก้: เพิ่ม `updater/Update-Illustrator-Script.bat` ให้ตรวจ source, ค้นหา Illustrator 20xx ทุกโฟลเดอร์ใต้ `%ProgramFiles%\Adobe`, คัดลอกไฟล์ไปยังแต่ละ `en_US\Scripts` และสรุปผลสำเร็จ/ล้มเหลว ไม่สร้าง preset ภาษาอื่นโดยเดา

- ผลหลังแก้: ตรวจเนื้อหา `.bat` และ diff แล้ว; ยังไม่มีผลคัดลอกจาก NAS หรือเปิด Illustrator จริง

- Validation: Not tested; ไม่ได้เรียกไฟล์ `.bat` หรือชุดทดสอบตามข้อกำหนด repository

- งานค้าง / วิธีตรวจต่อ: รันบนเครื่องที่เชื่อม `G:` ใน Command Prompt แบบ Administrator หลังปิด Illustrator ตรวจทุกปลายทางที่ติดตั้ง และเปิด Illustrator ใหม่เพื่อดูเมนู File > Scripts; หาก elevated session ไม่เห็น `G:` ให้ใช้ UNC path ที่เข้าถึงได้

- อ้างอิง: `CHANGELOG.md` Unreleased / Added

### KB-010 — ระบุสาเหตุเมื่อตัวอัปเดตล้มเหลว

- วันที่ / สถานะ: 2026-11-14; ปรับข้อความวินิจฉัยแล้วรอตรวจบนเครื่องจริง
- State / หมวด: ก่อน S0; การติดตั้งและอัปเดตสคริปต์
- อาการและหลักฐานก่อนแก้: ผู้ใช้ต้องการทราบเหตุผลที่ fail; ตัวอัปเดตเดิมซ่อนผล `mkdir` และ `copy` ด้วยการส่ง output ไป `nul` และรายงานเพียงว่าไม่พบ source หรือคัดลอกไม่สำเร็จ
- วิธีแก้: แยกข้อความเมื่อ `G:` ใช้ไม่ได้, โฟลเดอร์/ไฟล์ต้นทางหาย, Adobe หรือ `en_US` ไม่พบ และแสดงข้อความของ Windows จาก `mkdir`/`copy` โดยตรงก่อนบรรทัด `[ERROR]`
- ผลหลังแก้ / Validation: Not tested; ตรวจเนื้อหาและ diff เท่านั้น ยังไม่ได้เรียก `.bat`
- งานค้าง / วิธีตรวจต่อ: ลองแต่ละกรณีบนเครื่องทดสอบ รวมกรณีเปิดด้วย Administrator แล้วไม่เห็น `G:`, สิทธิ์เขียนไม่พอ และ NAS หลุดระหว่างคัดลอก
- อ้างอิง: `CHANGELOG.md` Unreleased / Changed

### KB-011 — ไล่ขั้นตอนส่งออกจาก session log

- วันที่ / สถานะ: 2026-11-14; เพิ่มจุดบันทึกแล้วรอตรวจใน Illustrator
- State / หมวด: S3–S7; Log และการกู้ผล, Name/OID, JPG และสถานะ Illustrator
- หลักฐานก่อนแก้: log ตัวอย่าง `MASTER_20261114_085853.log` แสดง `BEFORE | READ_XML_FILE` ตามด้วย `RUN ERROR` จึงเห็นจุดล้มเหลว; log ของสคริปต์นี้เดิมบันทึก `JOB INFO`, `EXPORTED`, `SKIPPED` และ `ERROR` แต่ไม่มี `BEFORE`/`AFTER` รอบขั้นตอนสำคัญ และชื่อ log ในวินาทีเดียวกันถูกเขียนทับ
- วิธีแก้: ใน `GC-AutoCapture.js` เพิ่มเวลาแบบมิลลิวินาที, `BEFORE`/`AFTER` พร้อมระยะเวลาและ Job/Step, `MATCH` รายกรอบ, การบันทึกผลคืนสถานะ และเลขท้ายชื่อ log เมื่อซ้ำ; เก็บเหตุการณ์หนึ่งบรรทัดเพื่อค้นย้อนหลัง
- ผลหลังแก้ / Validation: Not tested; ตรวจเนื้อหาและ diff เท่านั้น ยังไม่มี log จาก Illustrator หลังแก้
- งานค้าง / วิธีตรวจต่อ: ทดสอบด้วยสำเนา EPS และปลายทางแยกเมื่อผู้ใช้สั่ง ตรวจ Job สำเร็จ, กรอบที่ข้าม, เปิด EPS/ส่งออก/คืนสถานะผิดพลาด, log เขียนไม่ได้ และการเริ่มสองรอบในวินาทีเดียวกัน
- อ้างอิง: `CHANGELOG.md` Unreleased / Added

### KB-012 — แยก Job ใน session log

- วันที่ / สถานะ: 2026-11-14; ปรับรูปแบบ log แล้วรอตรวจใน Illustrator
- State / หมวด: S3–S7; Log และการกู้ผล
- หลักฐานก่อนแก้: หลังเปลี่ยนเหตุการณ์ log เป็นหนึ่งบรรทัด `JOB END` กับ `JOB START` ถัดไปอยู่ติดกัน ทำให้แยกขอบเขต Job ด้วยสายตายาก
- วิธีแก้: `appendLog()` รับจำนวนบรรทัดว่าง และ `runSelectionWithLog()` เว้นสองบรรทัดก่อน `JOB START` ตั้งแต่ Job ที่สอง โดยยังเขียนและปิด log ในรอบเดียว
- ผลหลังแก้ / Validation: Not tested; ตรวจเนื้อหาและ diff เท่านั้น ยังไม่มี log ที่รันจาก Illustrator หลังแก้
- งานค้าง / วิธีตรวจต่อ: เมื่อผู้ใช้สั่งทดสอบ ให้รัน Batch หลาย Job แล้วตรวจช่องว่างก่อน Job ที่สองและถัดไป รวมกรณี Job แรกผิดพลาด
- อ้างอิง: `CHANGELOG.md` Unreleased / Changed

### KB-013 — ไม่มี pattern DATE ในชื่อ EPS

- วันที่ / สถานะ: 2026-11-16; แก้แล้วรอตรวจใน Illustrator
- State / หมวด: S4–S5; ชื่อไฟล์และ SKU, JPG และปลายทาง, Log และการกู้ผล
- อาการและวิธีทำซ้ำ: เปิด EPS ที่มี SKU แต่ไม่มี DATE ต้นชื่อ เช่น `N012-03-01.eps`; Job เดิมหยุดก่อนส่งออก
- หลักฐานก่อนแก้: `getDocumentInfo()` คืน DATE ว่าง และ `getJobDateFolderName()` โยนข้อผิดพลาดก่อน `JOB INFO`
- วิธีแก้: เก็บสถานะว่าพบ pattern DATE หรือไม่; เมื่อไม่พบให้แสดง DATE `0000`, ส่ง JPG ไปยัง `0000/OID` และบันทึก `WARNING` ว่าไม่พบ pattern วันที่ ส่วน DATE ที่ตรง pattern แต่เป็นวันที่ไม่จริงยังคงเป็นข้อผิดพลาด
- ผลหลังแก้ / Validation: Not tested; ตรวจ source และ diff เท่านั้น ไม่มีชุดทดสอบใน working tree และยังไม่ได้ส่งออกใน Illustrator
- งานค้าง / วิธีตรวจต่อ: ใช้สำเนา EPS ที่ไม่มี DATE และมี DATE ไม่จริงกับโฟลเดอร์ทดสอบแยก ตรวจค่าใน UI, path JPG, ข้อความ `WARNING`/`ERROR` ใน log และผล Batch ถัดไป
- อ้างอิง: `CHANGELOG.md` Unreleased / Fixed

### KB-014 — เติมเดือนและวันปัจจุบันในโฟลเดอร์สำรอง

- วันที่ / สถานะ: 2026-11-16; แก้แล้วรอตรวจใน Illustrator
- State / หมวด: S4–S5; JPG และปลายทาง, Log และการกู้ผล
- หลักฐานก่อนแก้: KB-013 ใช้ `getJobDateFolderName()` คืน `0000` เมื่อไม่พบ pattern DATE จึงไม่มีเดือนและวันในชื่อโฟลเดอร์
- วิธีแก้: คืน `0000-MM-DD` โดยอ่านเดือนและวันจากเวลาเครื่องขณะเริ่ม Job; ใช้วันเดียวกันใน path JPG และข้อความ `WARNING` ของ log ค่า DATE ใน UI ยังคงเป็น `0000`
- ผลหลังแก้ / Validation: Not tested; ตรวจ source และ diff เท่านั้น ยังไม่ได้ส่งออกใน Illustrator
- งานค้าง / วิธีตรวจต่อ: ส่งออก EPS ที่ไม่มี DATE ในโฟลเดอร์ทดสอบ ตรวจชื่อโฟลเดอร์และ `WARNING` เทียบกับวันปัจจุบันของเครื่อง รวมกรณีข้ามเที่ยงคืนระหว่าง Job
- อ้างอิง: KB-013 และ `CHANGELOG.md` Unreleased / Fixed

### KB-015 — อ่าน OID จาก Group ใน Name เมื่อไม่มี OID container

- วันที่ / สถานะ: 2026-11-16; แก้แล้วรอตรวจใน Illustrator
- State / หมวด: S4; Name/OID และการจับคู่กรอบ
- หลักฐานก่อนแก้: `prepareExports()` ข้ามทุกกรอบทันทีเมื่อไม่พบ Layer `OID` และไม่ค้น Group `OID` หรือ Type ภายใน Group `N[ตัวเลข]` ของ Layer `Name`
- วิธีแก้: รองรับ Group `OID` เป็นแหล่งหลัก และเมื่อไม่มีทั้ง Layer/Group `OID` ให้หา Type ใน Group `N[ตัวเลข]` ที่อยู่ในกรอบเดียวกัน เลือก `N[เลข]-OID`/`N[เลข]_OID` ก่อน Type รหัสผสม 14–18 ตัว; กรณีขาด ผิดรูป หรือกำกวมบันทึกเหตุผลที่ข้าม
- ผลหลังแก้ / Validation: Not tested; ตรวจ source และ diff เท่านั้น ยังไม่ได้รันใน Illustrator
- งานค้าง / วิธีตรวจต่อ: ใช้ EPS สำเนาและโฟลเดอร์แยกตรวจทั้งสองรูปแบบ, กรอบซ้อน, หลาย candidate, ค่า OID ว่าง และ Group `OID` ที่มีอยู่จริง
- อ้างอิง: `CHANGELOG.md` Unreleased / Added

### KB-016 — ยกเลิกโฟลเดอร์วันที่ของ JPG

- วันที่ / สถานะ: 2026-11-17; แก้แล้วรอตรวจใน Illustrator
- State / หมวด: S4–S5; JPG และปลายทาง
- อาการและวิธีทำซ้ำ: ส่งออก EPS แล้ว JPG อยู่ใต้ `YYYY-MM-DD/OID` หรือ `0000-MM-DD/OID` แทนที่จะอยู่ใต้ OID ของ output folder โดยตรง
- หลักฐานก่อนแก้: `executeJob()` เรียก `getJobDateFolderName()` และ `ensureDateFolder()` แล้วส่ง date folder ให้ `exportFrames()` ซึ่งสร้าง OID folder ต่อจาก path นั้น
- สาเหตุที่ยืนยันจากโค้ด: date folder ถูกแทรกเป็น parent ของ OID folder ก่อนส่งออกทุก Job ที่มีภาพ
- วิธีแก้: `executeJob()` ส่ง output folder ให้ `exportFrames()` โดยตรงและยังเรียก `validateJobDate()` เพื่อรักษาการตรวจ DATE; คำเตือนเมื่อไม่พบ DATE ไม่ระบุโฟลเดอร์วันที่อีกต่อไป
- ผลหลังแก้ / Validation: Not tested; ตรวจ source และ diff เท่านั้น ยังไม่ได้รันชุดทดสอบหรือส่งออกใน Illustrator
- งานค้าง / วิธีตรวจต่อ: ใช้ EPS สำเนาที่มี DATE ต่างกัน ไม่มี DATE และมี DATE ไม่จริงกับปลายทางทดสอบแยก ตรวจ JPG ใต้ `<output>/<OID>/`, ไม่มีโฟลเดอร์วันที่ใหม่, ข้อความ log และการทำ Batch ต่อเมื่อ DATE ไม่จริง
- อ้างอิง: `CHANGELOG.md` Unreleased / Changed; ย้อนการจัด path ใน KB-006, KB-013 และ KB-014 โดยคงการตรวจ DATE

### KB-017 — รวมกรอบ OID เดียวกันเป็น PNG

- วันที่ / สถานะ: 2026-11-17; แก้แล้วรอตรวจใน Illustrator
- State / หมวด: S5–S6; JPG และปลายทาง, Log และการกู้ผล, สถานะ Illustrator
- หลักฐานก่อนแก้: `exportFrames()` ส่งออก JPG ทีละกรอบใต้ `<output>/<OID>/` และไม่มีขั้นตอนรวมภาพหรือย้าย JPG; `prepareExports()` ให้เลขกรอบและ OID ที่ผ่านการจับคู่แล้ว
- วิธีแก้: หลังส่งออกและคืนสถานะเอกสาร ให้หา run ที่เลขกรอบต่อเนื่องและ OID เดียวกันอย่างน้อยสองกรอบ สร้างเอกสาร Illustrator ชั่วคราวเพื่อวาง JPG ชิดกันตามลำดับ ส่งออก PNG24 ที่สเกล DPI เดิม ปิดเอกสารชั่วคราวและกลับไปเอกสารต้นทาง แล้วคัดลอกและลบ JPG ต้นทางเพื่อย้ายเข้า `Individual Image` หลัง PNG สำเร็จ ใช้ `Mixed-01`, `Mixed-02` เมื่อ OID เดียวกันมีหลาย run
- ผลหลังแก้ / Validation: Not tested; ตรวจโค้ดและ diff เท่านั้น ไม่ได้รันชุดทดสอบหรือส่งออกจริง และ `tests/` ไม่อยู่ใน working tree
- งานค้าง / วิธีตรวจต่อ: ใช้ EPS สำเนาและ output แยก ตรวจคู่ 005–006, กลุ่มสามกรอบ, OID เดิมสอง run, กรอบข้าม, `EmptyOID`, ความสูงต่างกัน, ขนาดพิกเซลและรอยต่อ PNG, การย้าย JPG, การรันซ้ำ, log และการกลับไปเอกสารเดิมหลัง PNG หรือการย้ายผิดพลาด
- อ้างอิง: `CHANGELOG.md` Unreleased / Added

### KB-018 — ตั้งชื่อและเวอร์ชันหน้าต่าง ScriptUI

- วันที่ / สถานะ: 2026-11-17; แก้แล้วรอตรวจใน Illustrator
- State / หมวด: S0; UI และการเลือกคิว
- หลักฐานก่อนแก้: `showCaptureDialog()` กำหนด `AutoCapture v1.0.3` ตรงในคำสั่งสร้าง `Window` จึงต้องแก้ในส่วน UI ทุกครั้งที่เปลี่ยนชื่อหรือเวอร์ชัน
- วิธีแก้: เพิ่ม `CONFIG.uiTitle` และ `CONFIG.uiVersion` ที่ต้น `GC-AutoCapture.js`; นำสองค่ามาประกอบเป็น `<title> v<version>` เมื่อสร้างหน้าต่าง
- ผลหลังแก้ / Validation: Not tested; ตรวจ source และ diff เท่านั้น ยังไม่ได้เปิด ScriptUI ใน Illustrator
- งานค้าง / วิธีตรวจต่อ: เปิดสคริปต์ใน Illustrator แล้วตรวจชื่อหน้าต่างด้วยค่าเริ่มต้นและหลังแก้สองค่าใน CONFIG
- อ้างอิง: `CHANGELOG.md` Unreleased / Changed

### KB-019 — เพิ่ม DATE หน้าชื่อไฟล์ภาพส่งออก

- วันที่ / สถานะ: 2026-11-17; แก้แล้วรอตรวจใน Illustrator
- State / หมวด: S4–S5; ชื่อไฟล์และ SKU, JPG และปลายทาง
- อาการและหลักฐานก่อนแก้: `getDocumentInfo()` อ่าน DATE จากชื่อ EPS แล้ว แต่ `createOutputFile()` และ `exportMixedGroups()` ประกอบชื่อ JPG/PNG โดยเริ่มจาก SKU จึงไม่มี DATE ในชื่อภาพ
- วิธีแก้: ส่ง `info.date` ผ่าน `exportFrames()` ไปยังจุดสร้างชื่อ JPG และ PNG ภาพรวม แล้วนำ DATE ไว้หน้าสุด; เมื่อไม่มี pattern ใช้ค่า `0000` ที่ parser กำหนดอยู่แล้ว
- ผลหลังแก้ / Validation: Not tested; ตรวจ source และ diff เท่านั้น ยังไม่มีไฟล์ภาพจาก Illustrator หลังแก้
- งานค้าง / วิธีตรวจต่อ: ส่งออก EPS สำเนาที่มี DATE พร้อมรหัสกะและที่ไม่มี DATE ในปลายทางทดสอบแยก ตรวจชื่อ JPG, PNG ภาพรวม, JPG ใน `Individual Image` และ path ใน log
- อ้างอิง: `CHANGELOG.md` Unreleased / Changed

### KB-020 — เปิด ScriptUI ค้างระหว่างเปลี่ยน EPS

- วันที่ / สถานะ: 2026-11-19; แก้แล้วรอตรวจใน Illustrator
- State / หมวด: S0–S3; UI และการเลือกคิว
- อาการและหลักฐานก่อนแก้: `showCaptureDialog()` ใช้ `Window("dialog", ...)` ซึ่งบล็อกการทำงานใน Illustrator และ `openMode.enabled` ถูกกำหนดจาก EPS ที่ active เพียงตอนสร้างหน้าต่าง
- วิธีแก้: ใช้ `palette` ใน persistent engine, เปิดหน้าต่างเดิมเมื่อเรียกสคริปต์ซ้ำ, เปิดให้เลือก Single Mode ได้หลังเปิด EPS ใหม่ และอ่าน `app.activeDocument` ใหม่เมื่อกลับมาที่หน้าต่างและเมื่อกด START
- ผลหลังแก้ / Validation: Not tested; ตรวจ source และ diff เท่านั้น ใน working copy ไม่มีโฟลเดอร์ `tests` จึงไม่ได้เพิ่มกรณี mock และไม่ได้รันชุดทดสอบ
- งานค้าง / วิธีตรวจต่อ: เปิด palette ใน Illustrator, ปิด EPS เดิมและเปิด EPS ใหม่, ตรวจ Diagnostic และ START ว่าใช้ไฟล์ใหม่; ลองกรณีไม่มีเอกสาร, ไฟล์ที่ไม่ใช่ EPS, เรียกสคริปต์ซ้ำ และปิด palette โดยไม่สร้าง log
- อ้างอิง: `CHANGELOG.md` Unreleased / Changed

### KB-021 — อ่าน SKU FLX และประเภทงาน PRE

- วันที่ / สถานะ: 2026-11-19; แก้แล้วรอตรวจใน Illustrator
- State / หมวด: S4–S5; ชื่อไฟล์และ SKU, UI และ log
- อาการและหลักฐานก่อนแก้: `1117-ALL-PRE-FLX-0001-01.eps` ไม่ผ่าน `getSku()` เพราะรับ SKU เป็นตัวอักษรหนึ่งตัวกับเลขสามหลัก; `parseSkuForLog()` ไม่รองรับ format ตัวเลขสี่หลัก และ UI/log ยังไม่มีช่องประเภทงาน
- วิธีแก้: ให้ `getSku()` รับท้ายชื่อ `FLX-` ตามด้วย format สี่หลักและลำดับสองหลัก; ให้ `parseSkuForLog()` แยก `FLX`, `0001`, `01`; อ่าน `PRE` หลัง SHOP เป็น `jobType` เมื่อมี และแสดง `TYPE: -` เมื่องานไม่มีประเภท; ไม่ใส่ TYPE ในชื่อภาพ
- ผลหลังแก้ / Validation: Not tested; ตรวจ source และ diff เท่านั้น ยังไม่ได้เปิด ScriptUI หรือส่งออกภาพใน Illustrator และไม่มีโฟลเดอร์ `tests` ใน working copy
- งานค้าง / วิธีตรวจต่อ: ใช้ EPS สำเนาและปลายทางทดสอบแยก ตรวจชื่อที่มี/ไม่มี `PRE`, งาน SKU เดิม, ค่า UI/`JOB INFO`, ชื่อ JPG/PNG และชื่อผิดรูปแบบตามรายการใน README
- อ้างอิง: `CHANGELOG.md` Unreleased / Added

### KB-022 — ปุ่มใน palette ไม่ตอบสนอง

- วันที่ / สถานะ: 2026-11-19; แก้จุดเสี่ยงแล้วรอตรวจใน Illustrator
- State / หมวด: S0–S3; UI และการเลือกคิว
- อาการและหลักฐานก่อนแก้: ผู้ใช้พบว่า START ใน Single Mode และ Browse ปลายทางกดใช้งานไม่ได้หลังเปลี่ยน ScriptUI เป็น `palette`; โค้ดเรียก `dialog.update()` จาก `onActivate`, `Window.find()` คืนหน้าต่างเดิมเมื่อเรียกสคริปต์ซ้ำ และ Browse ส่ง argument สองตัวให้ `Folder.selectDialog()`
- สาเหตุที่ยืนยัน: `Window.find()` ทำให้ callback ของหน้าต่างเดิมค้างใน persistent engine; `Folder.selectDialog()` รองรับเพียง prompt ตามเอกสาร API ส่วนการที่ `onActivate` รบกวน click เป็นสมมติฐานจากลำดับ callback และพฤติกรรม `Window.update()`
- วิธีแก้: ปิด palette ที่ยังเปิดเมื่อเรียกสคริปต์ซ้ำแล้วสร้างใหม่; เอา `onActivate` ที่เรียก `dialog.update()` ออก; ใช้ `initial.selectDlg()` เมื่อมี Folder ตั้งต้น โดยยังอ่านเอกสาร active เมื่อเลือก Single Mode และกด START
- ผลหลังแก้ / Validation: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง / วิธีตรวจต่อ: เรียกสคริปต์ไฟล์ใหม่อีกครั้งใน Illustrator แล้วลอง Browse ปลายทาง, START ใน Single Mode และ Batch, ปิด/เปิด EPS ระหว่างรอบ และเรียกสคริปต์ซ้ำ หากยังไม่ตอบสนองให้เก็บอาการว่า radio button และปุ่ม Close กดได้หรือไม่
- อ้างอิง: `CHANGELOG.md` Unreleased / Fixed

### KB-023 — กลับมาใช้ dialog

- วันที่ / สถานะ: 2026-11-19; แก้แล้วรอตรวจใน Illustrator
- State / หมวด: S0–S3; UI และการเลือกคิว
- อาการและหลักฐานก่อนแก้: ผู้ใช้พบว่าปุ่ม START และ Browse ใช้งานไม่ได้หลังเปลี่ยนเป็น `palette` และขอให้กลับมาใช้ `dialog`
- วิธีแก้: ใช้ `Window("dialog", ...)` อีกครั้ง เอา `#targetengine` และการค้นหา palette เดิมออก; Single Mode กลับไปเลือกได้เมื่อมี EPS active ตอนเปิด dialog; คงการแก้ Folder picker ที่ใช้ `selectDlg()`
- ผลหลังแก้ / Validation: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง / วิธีตรวจต่อ: ปิด palette เดิมที่เปิดอยู่ใน Illustrator ก่อนเรียกสคริปต์ฉบับใหม่ ตรวจ START, Browse ปลายทาง, Batch และการปิด dialog แล้วเปิด EPS ใหม่
- อ้างอิง: `CHANGELOG.md` Unreleased / Changed; KB-020 และ KB-022 เป็นประวัติของ palette ที่ยกเลิกแล้ว

### KB-024 — จัดภาพตามโฟลเดอร์วันที่และ OID

- วันที่ / สถานะ: 2026-11-19; แก้แล้วรอตรวจใน Illustrator
- State / หมวด: S4–S5; DATE, ชื่อไฟล์และปลายทางภาพ
- อาการและหลักฐานก่อนแก้: `executeJob()` ส่ง output folder ตรงเข้า `exportFrames()` ทำให้ `ensureOrderFolder()` สร้าง `<output>/<OID>/` และ JPG/PNG ไม่มีโฟลเดอร์วันที่ แม้ `validateJobDate()` ตรวจ DATE แล้ว; DATE ที่หายยังส่งออกได้ด้วย `0000`
- วิธีแก้: ให้ `validateJobDate()` คืนชื่อ `YYYYMMDD` จาก `MMDD` ในชื่อ EPS และปีปัจจุบันของเครื่อง พร้อมปฏิเสธ DATE ที่ขาดหรือไม่ใช่วันที่จริง; `ensureDateFolder()` ใช้โฟลเดอร์วันที่เดิมหรือสร้างใหม่ก่อนส่ง `dateFolder` เข้า `exportFrames()` เพื่อให้ JPG, PNG ภาพรวม และ `Individual Image` อยู่ใต้ `<output>/<YYYYMMDD>/<OID>/` ตาม OID ที่จับคู่ไว้
- ผลหลังแก้ / Validation: Not tested; ตรวจ source และ diff เท่านั้น ไม่ได้รันชุดทดสอบหรือส่งออกใน Illustrator; `tests/` ไม่อยู่ใน working tree
- งานค้าง / วิธีตรวจต่อ: ใช้ EPS สำเนาและปลายทางแยก ทดสอบวันที่ต่างกัน, โฟลเดอร์วันที่/OID ที่มีอยู่และยังไม่มี, หลาย OID ในวันเดียวกัน, DATE หายหรือไม่จริง, JPG/PNG ภาพรวมและ JPG ใน `Individual Image`, log และการทำ Batch ต่อหลัง Job ผิดพลาด
- อ้างอิง: `CHANGELOG.md` Unreleased / Changed; เปลี่ยนกฎ path ล่าสุดใน KB-016 โดยคงประวัติเดิม

### KB-025 — ไม่สร้างโฟลเดอร์วันที่ซ้อนเมื่อเลือกโฟลเดอร์วันที่

- วันที่ / สถานะ: 2026-11-19; แก้แล้วรอตรวจใน Illustrator
- State / หมวด: S5; ปลายทางภาพ
- อาการและหลักฐานก่อนแก้: เมื่อเลือกปลายทางที่ลงท้ายด้วยวันที่ของ Job เช่น `.../20261118`, `ensureDateFolder()` สร้าง `new Folder(folder.fsName + "/" + dateName)` เสมอ จึงได้ `.../20261118/20261118/<OID>/`
- สาเหตุที่ยืนยันจากโค้ด: helper ตรวจเฉพาะโฟลเดอร์ลูก ไม่ตรวจชื่อโฟลเดอร์ปลายทางที่เลือก
- วิธีแก้: `ensureDateFolder()` คืน `folder` เดิมเมื่อ `folder.name` ตรงกับ `dateName`; เมื่อชื่อไม่ตรงจึงใช้หรือสร้างโฟลเดอร์วันที่ลูกก่อนแยก OID
- ผลหลังแก้ / Validation: Not tested; ตรวจ source และ diff เท่านั้น ไม่ได้รันชุดทดสอบหรือส่งออกใน Illustrator
- งานค้าง / วิธีตรวจต่อ: เลือกโฟลเดอร์วันที่ที่ตรงกับ Job เป็นปลายทางแล้วตรวจ JPG/PNG ใต้ `<selected>/<OID>/` โดยไม่มีวันที่ซ้อน; ตรวจการเลือกโฟลเดอร์แม่และกรณี Batch ที่มีหลายวันที่ด้วยโฟลเดอร์ทดสอบแยก
- อ้างอิง: `CHANGELOG.md` Unreleased / Changed; ต่อจาก KB-024

### KB-026 — อ่าน Variable เมื่อชื่อ EPS ให้ DATE หรือ SKU ไม่ได้

- วันที่ / สถานะ: 2026-11-20; แก้แล้วรอตรวจใน Illustrator
- State / หมวด: S4–S5; ข้อมูล Job และการตั้งชื่อภาพ
- อาการและหลักฐานก่อนแก้: `getDocumentInfo()` อ่านจาก `doc.name` เท่านั้น; เมื่อชื่อ EPS ขาด SKU หรือ DATE ไม่ถูกต้อง `executeJob()` โยนข้อผิดพลาด แม้ในเอกสารมี Variables `FN`, `DATE`, `SHOP` ที่ผูกกับ TextFrame อยู่
- วิธีแก้: เพิ่ม `readTextVariable()` เพื่ออ่าน `Variable.pageItems` และ `TextFrame.contents` โดยตรวจชื่อ Variable ซ้ำและข้อความที่ขัดกัน; `getJobInfo()` ใช้ค่า Variable เฉพาะเมื่อ DATE หรือ SKU จากชื่อ EPS ใช้ไม่ได้ รักษาส่วนของชื่อ EPS ที่ยังถูกต้อง และระบุแหล่งข้อมูลใน `JOB INFO`
- ผลหลังแก้ / Validation: Not tested; ตรวจ source และ diff เท่านั้น ไม่ได้รันชุดทดสอบหรือ Illustrator
- งานค้าง / วิธีตรวจต่อ: ใช้ EPS สำเนาที่ชื่อขาด DATE/ขาด SKU แต่ Variable ถูกต้อง, ค่า Variable ไม่จริง/ว่าง/ซ้ำ และ TextFrame ที่ผูกหลายตัวมีข้อความต่างกัน; ตรวจ Status, log, ชื่อ JPG, โฟลเดอร์วันที่ และการทำ Job ถัดไปใน Batch
- อ้างอิง: `CHANGELOG.md` Unreleased / Added

### KB-027 — จัด DATE, SHOP และ SKU ใน Status บรรทัดเดียว

- วันที่ / สถานะ: 2026-11-21; แก้แล้วรอตรวจใน Illustrator
- State / หมวด: S0–S7; UI และการเลือกคิว
- หลักฐานก่อนแก้: `showCaptureDialog()` เพิ่ม `dateLabel`, `shopLabel` และ `skuLabel` ลงใน `diagnostic` ที่มี `orientation = "column"` โดยตรง จึงแสดงแยกบรรทัด
- วิธีแก้: เพิ่ม `metadataRow` แบบ `row` สำหรับสามช่อง และกำหนดความกว้างแต่ละช่องเพื่อรองรับค่าระหว่าง Batch
- ผลหลังแก้ / Validation: Not tested; ตรวจ source และ diff เท่านั้น ไม่ได้เปิด ScriptUI ใน Illustrator
- งานค้าง / วิธีตรวจต่อ: เปิด ScriptUI ใน Illustrator และตรวจ DATE, SHOP, SKU ทั้งค่าเริ่มต้นและค่าจาก EPS หลายแบบ โดยเฉพาะ SKU แบบ FLX และ SHOP ที่ยาว ว่าไม่ถูกตัดหรือทำให้หน้าต่างล้น
- อ้างอิง: `CHANGELOG.md` Unreleased / Changed

### KB-028 — เปลี่ยน updater ให้ใช้ไฟล์ AutoCapture ที่มีเวอร์ชัน

- วันที่ / สถานะ: 2026-11-23; แก้แล้วรอตรวจบนเครื่องจริง
- State / หมวด: ก่อน S0; การติดตั้งและอัปเดตสคริปต์
- หลักฐานก่อนแก้: updater อ้างไฟล์ NAS ชื่อคงที่ `GC-AutoCaputre.js` และคัดลอกทับด้วยชื่อเดิม แต่ไฟล์ส่งมอบบนไดรฟ์ G ใช้ชื่อ `GC-AutoCapture vX.X.X.js`
- วิธีแก้: หาไฟล์ชื่อมีเวอร์ชันหนึ่งไฟล์ในโฟลเดอร์เดียวกับ updater, คัดลอกไปพักในโฟลเดอร์ชั่วคราวบน Desktop, ตรวจสิทธิ์ Administrator ก่อนลบเฉพาะชื่อ AutoCapture เดิมที่รู้จัก แล้ว `move` ไฟล์ที่พักเข้า Illustrator โดยคงชื่อเวอร์ชัน; หากมีไฟล์ต้นทางศูนย์หรือหลายไฟล์ ให้หยุดก่อนแก้ปลายทาง
- ผลหลังแก้ / Validation: ผู้ใช้รัน updater แบบ batch จริงแล้วพบ `Access is denied` ตอนย้ายไฟล์จาก Desktop เข้า `Program Files`; ตรวจ ACL พบว่า Users มีสิทธิ์ ReadAndExecute ส่วน Administrators มี FullControl และไฟล์เวอร์ชันยังอยู่บน Desktop การตรวจสิทธิ์ก่อนลบใน batch ยังไม่ได้รัน
- งานค้าง / วิธีตรวจต่อ: ใช้แนวทาง PowerShell ใน KB-029 แล้วตรวจบนเครื่องจริง
- อ้างอิง: `CHANGELOG.md` Unreleased / Changed

### KB-029 — ย้าย updater ไปทำงานด้วย PowerShell

- วันที่ / สถานะ: 2026-11-23; แก้แล้วรอตรวจบนเครื่องจริง
- State / หมวด: ก่อน S0; การติดตั้งและอัปเดตสคริปต์
- หลักฐานก่อนแก้: batch updater ย้ายไฟล์จาก Desktop เข้า `Program Files` ไม่สำเร็จเมื่อไม่ได้รันด้วยสิทธิ์ Administrator และไดรฟ์ `G:` ที่ mapped อาจไม่ปรากฏในหน้าต่างที่ยกระดับสิทธิ์
- วิธีแก้: เพิ่ม `updater/Update-Illustrator-Script.ps1` เป็นตัวทำงานหลักและคง `.bat` เป็นตัวเรียก คัดลอกไฟล์เวอร์ชันและ PowerShell updater ไปพักบน Desktop ก่อนขอ UAC เพื่อให้ elevated process ใช้ไฟล์บน Desktop แทน `G:` จากนั้นลบเฉพาะชื่อ AutoCapture เดิมและ `Move-Item` ไฟล์ใหม่เข้า Illustrator
- ผลหลังแก้ / Validation: ตรวจ PowerShell parser และ diff ผ่าน; ไม่ได้รัน UAC หรือการติดตั้งจริง
- งานค้าง / วิธีตรวจต่อ: เรียก `.ps1` หรือ `.bat` จากโฟลเดอร์เดียวกับไฟล์เวอร์ชันบน `G:` แล้วอนุมัติ UAC ตรวจผลทุก Illustrator, โฟลเดอร์ชั่วคราวบน Desktop และเมนู File > Scripts หลังเปิดใหม่; ลองไม่อนุมัติ UAC และกรณีย้ายไม่สำเร็จเพื่อยืนยันว่าสำเนายังอยู่
- อ้างอิง: `CHANGELOG.md` Unreleased / Changed

## งานค้างและจุดตรวจรอบถัดไป

- ตัวอัปเดต NAS ใน KB-009 ยังต้องตรวจบนเครื่องที่มี `G:` และ Illustrator จริง โดยปิด Illustrator ก่อน แล้วตรวจไฟล์ปลายทางและเมนูหลังเปิดใหม่

- ScriptUI Batch, รายการ EPS ที่คัดลอกได้, ช่วง START/END, จำนวนที่เลือก และข้อความ Current Step ยังไม่มีผลทดสอบ Illustrator สำหรับการแก้ไขล่าสุดใน working copy
- การแก้ `SKU: undefined`, OID placeholder, เกณฑ์กรอบ และภาพ JPG หลังการเปลี่ยนแปลงล่าสุดยังต้องตรวจด้วย EPS ตัวอย่างและโฟลเดอร์ทดสอบแยก เมื่อผู้ใช้สั่งให้ทดสอบ
- การเขียนทับ JPG ชื่อซ้ำตาม KB-007 ยังต้องตรวจใน Illustrator ด้วยปลายทางทดสอบแยก เมื่อผู้ใช้สั่งให้ทดสอบ
- session log ใน `logs/sessions` ตาม KB-008 ยังต้องตรวจใน Illustrator เมื่อผู้ใช้สั่งให้ทดสอบ
- หากพบปัญหาใหม่ ให้บันทึกอาการกับหลักฐานก่อนแก้ และเพิ่มผลตรวจจริงหลังแก้ ห้ามเปลี่ยนสถานะจาก “รอตรวจ” เป็น “ผ่าน” โดยอาศัยผลทดสอบเก่า

## แบบฟอร์ม handoff ทุกครั้งที่แก้ปัญหา

เพิ่มแถวในหมวดปัญหาเมื่อพบรูปแบบใหม่ แล้วเพิ่มรายการใหม่ท้ายหัวข้อนี้โดยไม่ลบประวัติเดิม ใช้หนึ่งรายการต่อหนึ่งอาการ/วิธีแก้ หากอาการเดิมกลับมาให้เพิ่มรายการใหม่และอ้าง ID เดิม

```markdown
### KB-XXX — [ชื่ออาการสั้น ๆ]

- วันที่ / สถานะ: YYYY-MM-DD; พบ / กำลังแก้ / แก้แล้วรอตรวจ / ยืนยันแล้ว
- State / หมวด: Sx; [หมวดจากตาราง]
- อาการและวิธีทำซ้ำ: [EPS, โหมด, การตั้งค่า, ขั้นตอน, ข้อความ UI/log]
- หลักฐานก่อนแก้: [บรรทัด log, path หรือภาพตัวอย่างที่ตรวจได้; ไม่ใส่ข้อมูลส่วนตัวลง repo]
- สาเหตุที่ยืนยัน: [ข้อเท็จจริงจากโค้ดหรือการทดสอบ; ถ้ายังไม่ยืนยันให้เขียนว่า “สมมติฐาน”]
- วิธีแก้: [ไฟล์/function และเหตุผล]
- ผลหลังแก้: [ผลที่สังเกตจริง, จำนวน exported/skipped/failed, path log]
- Validation: [คำสั่ง/Illustrator รุ่น/ไฟล์ตัวอย่างและผล หรือ Not tested]
- งานค้าง / วิธีตรวจต่อ: [รายการเฉพาะที่ยังต้องพิสูจน์]
- อ้างอิง: [CHANGELOG, issue, commit/PR เฉพาะที่มีจริง]
```

เมื่อส่งต่องาน ระบุ state ล่าสุดของแต่ละ Job ที่ค้าง, ID ปัญหา, สิ่งที่เปลี่ยน, ผลตรวจจริง และขั้นตอนถัดไปในคำตอบหรือ PR จากนั้นอัปเดต `CHANGELOG.md` สำหรับการเปลี่ยนแปลงที่มีนัยสำคัญตามรูปแบบของทีม
## การติดตามอาการค้างก่อนเปิดหน้าต่าง — 2026-11-21

- State / หมวด: เริ่มสคริปต์ก่อนแสดง ScriptUI; ผู้ใช้แจ้งว่าค้างกับบางไฟล์ก่อนเห็นหน้าต่าง
- หลักฐานก่อนแก้: session log สร้างหลังกด START จึงไม่มีข้อมูลช่วงเริ่มต้น; สคริปต์อ่านชื่อ active document และอัปเดต UI ก่อน `dialog.show()`
- วิธีแก้: เพิ่ม `AI_DEBUG.log` บน Desktop แบบ append พร้อมจุดก่อนและหลังสร้างหน้าต่าง อ่านเอกสาร อัปเดตโหมด และแสดง dialog; หากเขียนไม่ได้ให้ทำงานต่อ
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: เรียกสคริปต์กับไฟล์ที่มีอาการใน Illustrator แล้วดูหมายเลขล่าสุดใน log; ตรวจการสร้าง log บน Desktop และการแสดง dialog จริง

## เปลี่ยนตำแหน่ง debug log — 2026-11-21

- State / หมวด: การติดตามก่อนเปิด ScriptUI; เดิมเขียนรวมที่ `Desktop/AI_DEBUG.log`
- วิธีแก้: สร้าง `Desktop/log/debugger/` และเขียน `AutoCapture_Debug_YYYYMMDD_hhmmss.log` ตามเวลาเริ่ม; การเริ่มในวินาทีเดียวกันเขียนต่อไฟล์เดิม
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: ตรวจการสร้างโฟลเดอร์ ชื่อไฟล์ และบรรทัดล่าสุดกับ EPS ที่ค้างใน Illustrator

## Single Mode ไม่จำกัดนามสกุล — 2026-11-21

- State / หมวด: เลือกเอกสาร active; เดิมตรวจ `.eps` ทั้งตอนเปิด dialog และกด START
- วิธีแก้: ตรวจเพียงว่ามีเอกสารเปิดอยู่ และปรับข้อความสถานะกับแหล่ง metadata; Batch ยังค้นหา EPS
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น ไม่มีชุดทดสอบใน working copy
- งานค้าง: ตรวจ Single Mode กับเอกสาร AI และ EPS รวมกรณีไม่มีเอกสารและชื่อหรือ Variables ไม่มี DATE/SKU ใน Illustrator

## Debug log ใต้ output — 2026-11-21

- State / หมวด: ตำแหน่ง startup debug log; เดิมเขียนบน Desktop ก่อนเลือกปลายทาง
- วิธีแก้: เก็บเหตุการณ์ในหน่วยความจำและเขียนใต้ `<output>/log/debugger/` หลัง START เตรียมปลายทางสำเร็จ; session log ปัจจุบันอยู่ใต้ `<output>/logs/sessions`
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: ตรวจการเขียน log และเปลี่ยนปลายทางใน Illustrator; อาการค้างก่อนเลือกปลายทางจะไม่มี debug log ให้ตรวจ

## Debug log ที่โฟลเดอร์กำหนด — 2026-11-21

- State / หมวด: ติดตามอาการค้างก่อน dialog; การรอ output path ทำให้ไม่สามารถเขียน log ก่อนค้าง
- วิธีแก้: กำหนด `CONFIG.debugFolderPath` เป็น `G:/047-Pearl/Work/Design/SITKA/autoCapture_Debugger` และเริ่มเขียนทันที
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: ตรวจการเข้าถึง G: และบรรทัดล่าสุดของ debug log ใน Illustrator โดยเฉพาะไฟล์ที่ค้าง

## แยกจุดค้างระหว่างตั้งค่าโหมด — 2026-11-21

- State / หมวด: ก่อนแสดง ScriptUI; log เดิมคร่อม `updateMode()` ทั้งฟังก์ชัน
- หลักฐานก่อนแก้: `updateMode()` เรียก `showDiagnostic()` ซึ่งเรียก `dialog.update()` ก่อน `dialog.show()`; log `06`–`07` แยกจุดค้างไม่ได้
- วิธีแก้: ข้าม `dialog.update()` ก่อนแสดง dialog และเพิ่ม log `MODE` รอบการตั้ง panel, จำนวนไฟล์, ชื่อเอกสาร และ Diagnostic พร้อม log `UI` รอบการวาดหน้าต่างหลังเปิด
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: เปิดไฟล์ที่เคยค้างใน Illustrator, ดูบรรทัดสุดท้ายใน debug log และสลับ Single/Batch เพื่อตรวจ panel, สถานะ และปุ่ม START

## ค้างระหว่างอ่านชื่อเอกสารใน initial mode — 2026-11-21

- State / หมวด: `updateMode()` ก่อนเปิด dialog
- หลักฐานก่อนแก้: debug log จาก Illustrator หยุดที่ `MODE | Before reading document name`; บรรทัดถัดไปรวม `app.activeDocument.name` กับ `getDocumentInfo()` จึงยังแยกสาเหตุสองส่วนไม่ได้
- วิธีแก้: เลื่อนการอ่านและแยกชื่อไปหลังกด START พร้อม log ก่อนและหลังแต่ละส่วน; `updateMode()` แสดงข้อมูลว่างจนเริ่มงาน
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: เปิดไฟล์เดิม ตรวจ dialog และการสลับโหมด จากนั้นกด START ในปลายทางทดสอบและดูบรรทัด `START` ล่าสุด

## ค้างใน getDocumentInfo — 2026-11-21

- State / หมวด: START หลังอ่านชื่อเอกสาร
- หลักฐานก่อนแก้: log ผู้ใช้หยุดที่ `START | After reading active document name; before parsing` จึงยืนยันว่าการอ่าน `selection.document.name` ผ่านแล้ว แต่ `getDocumentInfo()` ยังไม่คืนค่า
- วิธีแก้: เพิ่มจุด `NAME` คร่อมการตัดนามสกุล หา SKU แยก SKU และ DATE/SHOP
- ผลตรวจ: Not tested; log เป็นหลักฐานก่อนแก้ ยังไม่ได้รันสคริปต์ที่เพิ่มจุดติดตาม
- งานค้าง: ใช้ไฟล์ที่มีอาการตรวจบรรทัด `NAME` ล่าสุด แล้วแก้เฉพาะขั้นที่ค้าง

## ค้างใน getSku — 2026-11-21

- State / หมวด: แยก SKU จากชื่อเอกสารหลัง START
- หลักฐานก่อนแก้: log ผู้ใช้หยุดที่ `NAME | Before finding SKU` สำหรับชื่อยาว 27 ตัวอักษร; จึงอยู่ใน `getSku()` แต่ยังไม่ทราบคำสั่งย่อยที่ค้าง
- วิธีแก้: แยกชื่อเป็น token จากท้ายและตรวจแต่ละ token ด้วยรูปแบบสั้น โดยรองรับ FLX, SKU เดี่ยว, format และ sequence ตามเดิม
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: เรียกสคริปต์กับไฟล์เดิม แล้วตรวจว่า log ผ่าน `NAME | After finding SKU`; ตรวจชื่อ JPG และข้อมูล UI ใน Illustrator

## SKU รวมรหัสท้ายและ PRE — 2026-11-21

- State / หมวด: แยกชื่อไฟล์และแสดง SKU
- หลักฐานก่อนแก้: ผู้ใช้ระบุว่า `N017-01-S`, `N017-24-MIX` และ `PRE-FLX-0001` เป็น SKU เต็ม; การแยก `format` หรือ `TYPE: PRE` ผิดความหมาย
- วิธีแก้: รับรูปแบบเหล่านี้ใน `getSku()` และแยกเฉพาะเลขลำดับท้ายใน `parseSkuForLog()`; เอา TYPE ออกจาก UI และ JOB INFO
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: ตรวจชื่อไฟล์ทั้งสามแบบ รวมรูปแบบเก่า ใน Illustrator พร้อมค่า Status, JOB INFO, JPG และ PNG
## คืนกฎ SKU เต็มใน working copy — 2026-11-21

- State / หมวด: parser SKU, Status และ JOB INFO
- หลักฐานก่อนแก้: working copy ยังใช้ regex ทั้งชื่อ, แยก format และ TYPE; ไม่รับตัวอย่าง `N017-01-S-01` หรือ `N017-24-MIX-01`
- วิธีแก้: ตรวจ token ท้ายชื่อ, เก็บ SKU ทุกส่วนก่อนเลขลำดับท้าย, รวม PRE ใน SKU และนำ TYPE ออกจากการแสดงผล
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: ตรวจชื่อ JPG/PNG, Status และ JOB INFO กับไฟล์จริงใน Illustrator
## ซ่อน Layer/Group ชื่อมี Frame ระหว่าง export — 2026-11-21

- State / หมวด: export JPG และคืน visibility
- หลักฐานก่อนแก้: โค้ดซ่อนเฉพาะกรอบที่เลือกและ Layer Border; Layer/Group อื่นที่ชื่อมี Frame ยังติดไปในภาพ
- วิธีแก้: เก็บ visibility ของ Layer/Group ที่ชื่อมี `Frame` ทุกระดับก่อน export ซ่อนระหว่างส่งออก และคืนค่าแต่ละรายการใน `restoreDocumentState()`
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: ตรวจภาพ JPG และ visibility ก่อน/หลัง export สำเร็จและผิดพลาดใน Illustrator

## รองรับ OID ตัวเลขล้วนใน Group N — 2026-11-21

- State / หมวด: การจับคู่ OID ทางสำรองจาก Layer `Name`/`NAME`
- หลักฐานก่อนแก้: `collectNameOrderIds()` รับรหัสทั่วไปยาว 14–18 ตัวเฉพาะเมื่อมีทั้งอักษรอังกฤษและตัวเลข ทำให้รหัสตัวเลขล้วนถูกข้าม
- วิธีแก้: รับรหัสตัวเลขล้วนหรืออักษรอังกฤษผสมตัวเลขยาว 14–18 ตัวจาก Name หรือ contents ของ Type ใน Group `N[ตัวเลข]`; ยังคงให้ Type ชื่อ `N3-OID`/`N3_OID` มีลำดับก่อน
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น ชุดทดสอบ `tests/` ไม่มีใน working copy
- งานค้าง: ตรวจการจับคู่และชื่อ JPG กับ OID ตัวเลขล้วน 14 และ 18 ตัวใน Illustrator รวมกรณีข้อมูลซ้ำหรืออยู่นอกช่วง
## คืนจุดติดตาม debugger — 2026-11-21

- State / หมวด: startup และการอ่านชื่อเอกสาร; working copy มีเพียง log 01–09 และอ่านชื่อก่อนเปิด dialog
- หลักฐานก่อนแก้: log ผู้ใช้ก่อนหน้าแสดงว่าหยุดใน `getSku()` และจุด MODE/START/NAME ที่เคยเพิ่มหายจากไฟล์ปัจจุบัน
- วิธีแก้: คืน log MODE, START, NAME และ UI; เลื่อนการอ่านชื่อไปหลังกด START และข้าม `dialog.update()` ก่อนแสดง dialog
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: ตรวจ log, การสลับโหมด และการส่งออกจากไฟล์ที่เคยค้างใน Illustrator

## ระบุชื่อโปรแกรมและเวอร์ชันใน log — 2026-11-23

- State / หมวด: startup และ S3; Log และการกู้ผล
- หลักฐานก่อนแก้: debug log บรรทัด `01 Script started` และ session log บรรทัด `START` ไม่มีชื่อโปรแกรมหรือเวอร์ชัน แม้มีค่าใน `CONFIG.uiTitle` และ `CONFIG.uiVersion`
- วิธีแก้: เพิ่มชื่อจาก `CONFIG.uiTitle` และเวอร์ชันจาก `CONFIG.uiVersion` เป็น `<name> Version <version>` ในบรรทัดเริ่มต้นของ log ทั้งสองชนิด
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: เปิด Illustrator แล้วตรวจบรรทัดเริ่มต้นของ debug log และ session log จากการส่งออกในปลายทางทดสอบ

## อ่าน DATE แบบช่วงวันและ SHOP จากชื่อไฟล์ — 2026-11-23

- State / หมวด: การแยก DATE และ SHOP จากชื่อ EPS หรือ FN
- หลักฐานก่อนแก้: `getDocumentInfo()` แยกชื่อด้วย `-` แล้วอ่าน token ที่สองเป็น SHOP ทำให้ `1121-22` ถูกอ่านเป็น DATE `1121` และ SHOP `22`
- วิธีแก้: รวม token วันที่และวันปลายทางก่อนอ่าน SHOP; รับ SHOP จากชื่อไฟล์เฉพาะ `SP`, `TT`, `ALL`; ตรวจว่าช่วงวันเรียงลำดับและอยู่ในเดือนเดียวกัน; แสดงและใช้ DATE เต็มใน log และชื่อภาพ โดยเลือกโฟลเดอร์จากวันแรก
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: ตรวจ `1121-22-SP-...`, `1121-22-TT-...`, `1121-22-ALL-...` และช่วงวันไม่ถูกต้องใน Illustrator จริง

## รีเฟรช stroke ของ live text ก่อน export — 2026-11-26

- State / หมวด: การแสดงผลข้อความและการส่งออก JPG
- หลักฐานก่อนแก้: `exportFrames()` เรียก `app.redraw()` ก่อนแต่ละ JPG แต่ไม่มีการ transform `TextFrame` เพื่อให้ Illustrator คำนวณ stroke ใหม่
- วิธีแก้: วน `doc.textFrames` ทุกตัว หมุน 180° แล้วหมุนกลับ -180° ก่อนซ่อนกรอบและส่งออก เรียก `app.redraw()` หลังหมุนครบ และคงการ redraw ก่อนแต่ละ JPG; หากหมุนกลับไม่สำเร็จจะแจ้งข้อผิดพลาดแทนการรายงานว่าส่งออกสำเร็จ
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: ใช้สำเนา EPS ที่มี live text พร้อม stroke ตรวจภาพ JPG, ตำแหน่งข้อความ และสถานะเอกสารหลังส่งออกใน Illustrator จริง รวมกรณี TextFrame ที่ล็อกหรือซ่อน

## ข้อผิดพลาด target layer cannot be modified ระหว่างรีเฟรชข้อความ — 2026-11-26

- State / หมวด: การรีเฟรช live text ก่อนส่งออก JPG
- หลักฐานก่อนแก้: `refreshLiveText()` หมุน `doc.textFrames` ทุกตัวโดยไม่ตรวจสถานะล็อกหรือซ่อนของวัตถุและ Layer/Group แม่; Illustrator อาจปฏิเสธการหมุนด้วยข้อความ `target layer cannot be modified`
- วิธีแก้: ตรวจสถานะของ TextFrame และ Layer/Group แม่ก่อนหมุน และจับข้อผิดพลาด `target layer cannot be modified` จากการหมุนครั้งแรก ข้ามตัวที่แก้ไม่ได้และบันทึกจำนวนใน session log; ข้อความที่แก้ไขได้ยังหมุนกลับและ redraw ตามเดิม
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: ตรวจใน Illustrator ด้วย EPS สำเนาที่มีข้อความบน Layer/Group ที่ล็อกหรือซ่อน ตรวจ warning ใน log, JPG และสถานะล็อก/การมองเห็นหลังส่งออก

## จำกัดการหมุน live text ใน Name/NAME — 2026-11-26

- State / หมวด: ขอบเขตการรีเฟรชข้อความก่อนส่งออก JPG
- หลักฐานก่อนแก้: `refreshLiveText()` วนและพยายามหมุน `TextFrame` ทุกตัวในเอกสาร รวมข้อความนอก Layer/Group `Name`/`NAME`
- วิธีแก้: ตรวจ parent chain ของแต่ละ `TextFrame` แล้วหมุนเฉพาะตัวที่อยู่ใต้ Layer หรือ Group ชื่อ `Name`/`NAME`; คงการข้ามข้อความที่แก้ไม่ได้และ `app.redraw()` เมื่อไม่พบข้อความในขอบเขตนี้
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: ตรวจใน Illustrator ด้วยไฟล์ที่มีข้อความทั้งภายในและภายนอก Name/NAME รวม nested group, Layer ที่ล็อก และเอกสารที่ไม่มีข้อความใน Name/NAME

## ปลดล็อก Name/NAME ชั่วคราวเพื่อหมุน live text — 2026-11-26

- State / หมวด: การคืนสถานะล็อกของข้อความและ Layer/Group แม่ระหว่างรีเฟรชก่อน JPG
- หลักฐานก่อนแก้: `refreshLiveText()` ข้าม TextFrame ภายใน `Name`/`NAME` เมื่อวัตถุหรือชั้นแม่ถูกล็อก ทำให้ stroke ของข้อความเหล่านั้นไม่ได้รับการกระตุ้นให้คำนวณใหม่
- วิธีแก้: เดิน parent chain ของแต่ละ TextFrame ปลดล็อกจากชั้นนอกเข้าชั้นในเฉพาะรายการที่ล็อกอยู่ หมุน 180° และกลับ -180° แล้วคืนล็อกจากชั้นในออกชั้นนอกผ่าน `finally`; ข้อผิดพลาดในการหมุนกลับหรือคืนล็อกจะหยุด export และแสดงรายละเอียด
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: ตรวจใน Illustrator ด้วย EPS สำเนาที่มี Name/NAME และ Group ซ้อนที่ล็อก, TextFrame ล็อก, ข้อความซ่อน และการหมุน/คืนล็อกที่ผิดพลาด ตรวจภาพ JPG, log และสถานะล็อกก่อนกับหลังส่งออก

## จับ OID จาก Illustrator Variable ตามกรอบ — 2026-12-04

- State / หมวด: การตรวจชิ้นงานใน `Name`/`NAME` และการจับคู่ OID ก่อนส่งออก
- หลักฐานก่อนแก้: `prepareExports()` อ่าน OID จาก Layer/Group `OID` หรือ Type ใน Group `N...` และกรอบ 001 มีทางพิเศษจากชื่อ Type; ยังไม่อ่าน Variable `N[ตัวเลข]-OID`/`N[ตัวเลข]_OID`
- วิธีแก้: คงการตรวจ Name marker เป็นด่านแรก แล้วเลือกค่า `contents` ของ TextFrame ที่ผูกกับ Variable ชื่อรูปแบบดังกล่าวตามจุดกึ่งกลางในกรอบ โดยไม่เทียบเลข `N` กับเลขกรอบ; ค่าไม่พบ ผิดรูป หรือกำกวมส่งออกด้วย `EmptyOID`; Layer/Group `OID` ไม่ใช้จับคู่และบันทึกคำเตือนให้ลบ
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น ชุดทดสอบ `tests/` ไม่มีใน working copy
- งานค้าง: ตรวจ Variable binding, กรอบซ้อน, ค่า OID ซ้ำ/ว่าง, ชื่อ JPG, คำเตือนใน log และผลภาพจริงใน Illustrator ด้วยไฟล์สำเนา

## จำกัดการหมุนข้อความตาม SKU — 2026-12-04

- State / หมวด: การรีเฟรช live text ก่อนส่งออก JPG
- หลักฐานก่อนแก้: `exportFrames()` เรียก `refreshLiveText()` สำหรับทุก SKU แม้ปัญหา stroke ที่รายงานเกิดกับกลุ่ม `N017`; หน้าต่างอาจค้างที่ `Filename Generating...` ระหว่างงานเตรียมส่งออกนี้
- วิธีแก้: เพิ่ม `CONFIG.textRefreshSkuPrefixes` ค่าเริ่มต้น `["N017"]` และตรวจ prefix ตามขอบเขต token ก่อนหมุน TextFrame ใน `Name`/`NAME`; SKU อื่นข้ามการหมุนแต่ยัง redraw ก่อนแต่ละ JPG พร้อมบันทึก `TEXT REFRESH` ใน log
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: ส่งออกไฟล์ตัวอย่าง `N017` และ SKU อื่นใน Illustrator ตรวจเวลา ภาพ stroke, log `ENABLED`/`SKIPPED` และสถานะล็อกหลังส่งออก; ลองเพิ่ม prefix ใน CONFIG

## แยกเวลา debug ขั้น Filename Generating — 2026-12-04

- State / หมวด: การวิเคราะห์เวลาตั้งแต่ UI แสดง `Filename Generating...` จนก่อน JPG แรก
- หลักฐานก่อนแก้: UI ใช้ข้อความเดียวครอบการเลือกกรอบ ตรวจ DATE/SKU จับ OID เขียน log เตรียม Artboard/Layer และรีเฟรชข้อความ จึงไม่รู้ว่าขั้นใดช้า
- วิธีแก้: บันทึก `FILENAME | BEFORE`/`AFTER` พร้อม `Step` และ `ElapsedMs` ใน debug log เดิม แยกงาน UI, หา/เก็บกรอบ, ตรวจข้อมูล, จับคู่, เขียน log, เตรียมโฟลเดอร์, snapshot, เลือก Artboard, รีเฟรชข้อความ, ซ่อน Layer และอัปเดตสถานะก่อน JPG แรก
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: รันใน Illustrator ด้วย N017 และ SKU อื่น ตรวจ `ElapsedMs`, บรรทัดสุดท้ายเมื่อค้าง และผลกระทบของการเขียน debug log ไปยัง path ที่กำหนด

## Variable OID อ่าน binding ไม่ได้ — 2026-12-04

- State / หมวด: `COLLECT_OID_VARIABLES`; การอ่าน Illustrator Variable ก่อนจับคู่ OID
- หลักฐานก่อนแก้: debug log ของ `1203-ALL-L007-C-01.eps` หยุดหลัง `FILENAME | BEFORE | Step=COLLECT_OID_VARIABLES` เวลา 15:53:18; session log บันทึก `ERROR | ... | No such element` เวลา 15:53:19 ส่วน `09 Dialog closed` เวลา 15:53:29 เป็นเหตุการณ์หลังข้อผิดพลาด จึงไม่ใช่เวลาอ่าน OID 11 วินาที
- วิธีแก้: จับข้อผิดพลาดขณะเข้าถึง collection, Variable และวัตถุที่ผูกเป็นรายรายการ บันทึกคำเตือนแล้วอ่านรายการอื่นต่อ; กรอบที่ผ่าน Name marker แต่ไม่มี OID ใช้ `EmptyOID`
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น ไม่ได้รันไฟล์เดิมใน Illustrator
- งานค้าง: เปิด EPS สำเนาที่เคยผิดพลาด ตรวจ `COLLECT_OID_VARIABLES | AFTER`, คำเตือนใน session log, ชื่อ JPG `EmptyOID` และการจับคู่จาก Variable อื่นที่ยังอ่านได้

## อ่าน OID จาก Layer เมื่อ Variable ไม่ผูกวัตถุ — 2026-12-04

- State / หมวด: การจับคู่ OID ทางสำรองตามตำแหน่งกรอบ
- หลักฐานก่อนแก้: ไฟล์จริงมี Layer `OID` และ TextFrame ที่แสดงเลข OID แต่ Variable `N[ตัวเลข]-OID` ไม่ได้ผูกกับวัตถุ; โค้ดเดิมจึงเลือก `EmptyOID` แม้มีค่าใน Layer
- วิธีแก้: หลังผ่าน Name marker ให้ใช้ OID Variable ที่ผูกกับ TextFrame ในกรอบก่อน หากไม่มี candidate จึงเก็บ TextFrame จาก Layer `OID` รวม Group/sublayer และอ่าน `contents` ตามจุดกึ่งกลาง; ค่าซ้ำหรือกรอบซ้อนใช้ `EmptyOID`; บันทึก `OID FALLBACK` เมื่อใช้ค่า Layer และไม่ค้น Group `OID` ทั้งเอกสารเมื่อพบ Layer แล้ว
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: ใช้ EPS สำเนาที่ Variable ไม่ผูกวัตถุ, Layer `OID` มีค่าเดียว/หลายค่า/ค่าว่าง, Group ซ้อน และกรอบซ้อน ตรวจชื่อ JPG, log และเวลาของ `COLLECT_OID_LAYER_TEXT` ใน Illustrator จริง

## กำหนดช่วงความยาว OID จาก CONFIG — 2026-12-04

- State / หมวด: การตรวจค่า OID ก่อนตั้งชื่อภาพ และ debug ขั้น `Filename Generating...`
- หลักฐานก่อนแก้: `findOrderIdAtPosition()` รับอักษรอังกฤษกับตัวเลขที่มีตัวเลขอย่างน้อยหนึ่งตัว แต่ยังไม่จำกัดความยาว จึงยอมรับ OID สั้นหรือยาวเกินช่วงที่ใช้ปัจจุบัน; debug ไม่แสดงช่วงที่ใช้ตรวจ
- วิธีแก้: เพิ่ม `CONFIG.minOidLength=14` และ `CONFIG.maxOidLength=19` ใช้ตรวจทั้ง TextFrame ที่ผูก Variable และ TextFrame ใน Layer `OID` หลังตัดช่องว่างหัวท้าย; ถ้าไม่มีค่า OID ที่ผ่านจะใช้ `EmptyOID` พร้อมเหตุผลใน session log และเพิ่ม `OIDLength`/`InvalidOIDLength` ใน debug `MATCH_FRAME_ITEMS | AFTER`
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น ยังไม่ได้รันชุดทดสอบหรือส่งออกจริง
- งานค้าง: ใช้ EPS สำเนาทดสอบค่า 13, 14, 18, 19, 20 ตัวจากทั้งสองแหล่ง รวมศูนย์นำหน้า ค่าไม่ถูกต้องร่วมกับค่าที่ถูกต้อง และการเปลี่ยนช่วงใน CONFIG; ตรวจชื่อ JPG, session log และ debug log ใน Illustrator จริง

## ปรับเวอร์ชันที่สคริปต์แสดงเป็น 1.2.3 — 2026-12-04

- State / หมวด: เลขเวอร์ชันในหน้าต่าง ScriptUI, debug log และ session log
- หลักฐานก่อนแก้: `version-history.txt` ระบุ `v1.2.3` และผู้ใช้ยืนยันให้ใช้เวอร์ชันนี้ แต่ `CONFIG.uiVersion` ในสคริปต์ยังเป็น `1.2.2`
- วิธีแก้: เปลี่ยน `CONFIG.uiVersion` เป็น `1.2.3` และปรับตัวอย่างเวอร์ชันใน README ให้ตรงกัน
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: เปิดสคริปต์ใน Illustrator แล้วตรวจชื่อหน้าต่างและบรรทัดเริ่มต้นของ debug/session log ว่าแสดง `1.2.3`

## ส่งออกโดยไม่สร้างโฟลเดอร์วันที่ — 2026-12-12

- State / หมวด: S4–S5; การตรวจ DATE และเส้นทาง JPG/PNG
- หลักฐานก่อนแก้: `executeJob()` เรียก `ensureDateFolder()` แล้วส่งโฟลเดอร์ `YYYYMMDD` ให้ `exportFrames()` ซึ่งสร้างโฟลเดอร์ OID ต่ออีกชั้น; README ระบุ path `<YYYYMMDD>/<OID>/`
- วิธีแก้: คง `validateJobDate()` สำหรับตรวจ DATE แต่ส่งโฟลเดอร์ปลายทางหลักให้ `exportFrames()` โดยตรง เพื่อให้ JPG และ PNG อยู่ใต้ `<output>/<OID>/`; เอาการสร้างโฟลเดอร์ DATE และ debug step `PREPARE_DATE_FOLDER` ออก ปรับ README และ CHANGELOG ให้ตรงกัน
- ผลตรวจจริง: ตรวจ source และ diff; Not tested ตามข้อกำหนด repository จึงยังไม่มีผลยืนยันการสร้างไฟล์ใน Illustrator
- งานค้าง: ใช้สำเนา EPS และโฟลเดอร์ทดสอบแยก ตรวจ Single/Batch ที่มี DATE ต่างกัน, OID เดียวกันข้ามวัน, PNG และ `Individual Image`, log, DATE ที่ไม่ถูกต้อง และการคืนสถานะใน Illustrator จริง
## จำกัด redraw ตาม SKU — 2026-12-14

- State / หมวด: เตรียม export, ส่งออก JPG และคืนสถานะ
- หลักฐานก่อนแก้: `app.redraw()` ก่อน JPG ทุกรูปและหลังคืนสถานะทำงานกับทุก SKU; หลัง refresh ข้อความก็เรียก redraw โดยไม่มี config แยก
- วิธีแก้: เพิ่ม `CONFIG.redrawSkuPrefixes: ["N017"]` และใช้เงื่อนไขเดียวกันกับ redraw ทั้งสามจุด โดยรับ N017 และ N017-...; แยกจาก config refresh ข้อความ
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: ตรวจเวลาทำงานและภาพ JPG ใน Illustrator สำหรับ N017 และ SKU อื่น รวมกรณีส่งออกผิดพลาด
## ค้างใน COLLECT_OID_VARIABLES — 2026-12-14

- State / หมวด: รวบรวม TextFrame จาก Illustrator Variables
- หลักฐานก่อนแก้: log ผู้ใช้แสดง COLLECT_NAME_MARKERS ใช้ 16 ms ได้ 336 markers แล้วหยุดที่ BEFORE ของ COLLECT_OID_VARIABLES
- วิธีแก้: เพิ่ม OIDVAR ก่อน/หลังอ่าน collection, length, Variable, name, pageItems และชนิด binding รวม log เมื่อเกิด exception
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น ยังไม่ยืนยันว่าสาเหตุอยู่ที่ API ใด
- งานค้าง: เรียกกับไฟล์เดิมและดู OIDVAR ล่าสุด; การเขียน log ละเอียดบน G: อาจเพิ่มเวลา จึงยังใช้เทียบประสิทธิภาพตรง ๆ ไม่ได้
## ค้น OID ด้วยชื่อเต็ม N1–N16 — 2026-12-14

- State / หมวด: COLLECT_OID_VARIABLES
- หลักฐานก่อนแก้: ผู้ใช้กำหนดจำนวนชิ้นงานสูงสุด 16 และชื่อ Variable สองแบบ; โค้ดเดิมไล่ collection ทั้งหมด
- วิธีแก้: ใช้ getByName กับชื่อเต็มทั้งสองแบบจนถึง CONFIG.maxOidWorkNumber (16), ข้ามชื่อที่ค้นไม่ได้ และไม่เก็บ TextFrame เดิมซ้ำ
- ผลตรวจ: Not tested; ตรวจ source และ diff เท่านั้น
- งานค้าง: ตรวจความเร็ว lookup และ variable.pageItems ใน Illustrator รวมชื่อที่หาย ชื่อแบบขีดกลาง และกรณีมีทั้งสองชื่อ

## เตรียมสำเนาทดลองเลือก EPS รายไฟล์ — 2026-12-15

- State / หมวด: เตรียมไฟล์พัฒนาสำหรับ Batch Preview; ยังไม่ได้เพิ่ม feature
- หลักฐานก่อนแก้: Preview ปัจจุบันสร้างข้อความ Tree ใน edittext แบบ readonly; [x]/[ ] เป็นข้อความแสดงสถานะ ไม่ใช่ checkbox ที่คลิกได้ และ GC-AutoCapture.js มีการแก้ไขใน working copy อยู่แล้ว
- วิธีดำเนินการ: สร้าง GC-AutoCapture-EPS-Select-DEV.js โดยคัดลอกไฟล์ GC-AutoCapture.js ปัจจุบันทั้งไฟล์ รวมการแก้ไขในเครื่อง เพื่อใช้เป็นจุดเริ่มทดลอง feature แยกไฟล์
- ผลตรวจจริง: SHA256 ของสำเนาตรงกับไฟล์ต้นทางหลังคัดลอก; ตรวจ diff และ git diff --check; Not tested ไม่ได้เรียกสคริปต์ ชุดทดสอบ หรือ Illustrator
- งานค้าง: ออกแบบและเพิ่มการเลือก EPS รายไฟล์ใน Tree Preview ของสำเนา แล้วตรวจ ScriptUI และคิว Batch ใน Illustrator ด้วยไฟล์ตัวอย่างและโฟลเดอร์ทดสอบแยก

## DEV รองรับช่วงจาก SKU และชื่อ EPS — 2026-12-15

- State / หมวด: Batch range validation ก่อนเริ่มคิว ใน GC-AutoCapture-EPS-Select-DEV.js
- หลักฐานก่อนแก้: findSkuBoundary() ค้นเฉพาะ SKU จาก getSku()/parseSkuForLog(); UI และ log ระบุ START SKU/END SKU แม้ผู้ใช้ต้องการกรอกชื่อ EPS ด้วย สถานะ Git ก่อนเริ่มงานแสดง GC-AutoCapture.js ถูกลบอยู่แล้ว จึงรักษาสถานะนั้น
- วิธีแก้: ใช้ findBatchBoundary() ค้นชื่อไฟล์ก่อน SKU เทียบแบบไม่แยกตัวพิมพ์เล็กใหญ่ ตัดช่องว่างหัวท้ายและ .eps; ชื่อไฟล์ซ้ำให้ระบุ relative/full path ไม่เดาเลือกเอง ส่วน SKU ซ้ำยังใช้แรก/สุดท้าย; คงลำดับ path และขอบเขตรวมต้นท้าย ปรับ UI/log และเพิ่ม tests/batch-range.test.js กับกรณีตรวจใน README
- ผลตรวจจริง: ตรวจ source และ diff พร้อม git diff --check; Not tested ไม่ได้เรียกสคริปต์ ชุดทดสอบ หรือ Illustrator
- งานค้าง: รัน helper checks เมื่อได้รับคำสั่งทดสอบ และตรวจการกรอกสองรูปแบบผสมกัน ชื่อซ้ำ path ช่วงผิด และ Preview/คิวจริงใน Illustrator ด้วยสำเนาและปลายทางทดสอบแยก; feature ติ๊กเลือก EPS รายไฟล์ยังไม่ได้เพิ่ม

## DEV ติ๊กเลือก EPS ใน Preview — 2026-12-15

- State / หมวด: Batch Preview, selection state และคิวก่อน export
- หลักฐานก่อนแก้: Preview เป็น edittext readonly ที่สร้าง [x]/[ ] จาก first/last ของช่วง; START ค้นช่วงใหม่ทุกครั้งจึงยังเลือกไฟล์แบบไม่ต่อเนื่องไม่ได้
- วิธีแก้: เปลี่ยนเป็นแถว checkbox จริง เยื้องโฟลเดอร์พร้อมปุ่ม +/- และแถบเลื่อน ใช้ CONFIG.previewVisibleRows (8) แถวสลับข้อมูล; แยก batchChecks ด้วย full path เพื่อรักษาการเลือกข้ามโฟลเดอร์ รวมชื่อไฟล์ซ้ำ; เก็บสถานะพับแยกจากการเลือก; seed จาก All/Range แล้วเปลี่ยนเป็น Manual เมื่อแก้ติ๊ก มีเลือก/ยกเลิกทั้งหมดและจำนวนบน START
- การรักษา state: START ค้นไฟล์ใหม่แล้วกรองด้วย checks ใน Manual โดยไม่เลือกไฟล์ใหม่เอง; เปลี่ยน Folder ต้นทางเริ่มเลือกทั้งหมด; สลับ Single/Batch ของ Folder เดิมเก็บ checks; กันคิวว่างก่อนสร้างโฟลเดอร์ปลายทาง/log; ปิด controls เลือกไฟล์และโหมดระหว่าง export แล้วเปิดกลับใน finally บันทึก Selection ใน log
- ผลตรวจจริง: ตรวจ source, diff และ git diff --check เท่านั้น; Not tested ไม่ได้เรียกชุดทดสอบ สคริปต์ หรือส่งออกใน Illustrator เพิ่ม helper cases ใน tests/batch-range.test.js แต่ยังไม่ได้รัน
- งานค้าง: ตรวจ ScriptUI จริงเรื่องขนาดหน้าต่าง แถว checkbox ชื่อยาว/ไทย tooltip การเลื่อนและพับหลายระดับ การ seed จากช่วง การเปลี่ยน mode/source และการจำ checks หลัง START; ตรวจคิวไม่ต่อเนื่อง เลือกว่างและยกเลิกไม่สร้าง log รวมการคืน controls เมื่อ export ผิดพลาดด้วย EPS สำเนาและปลายทางทดสอบแยก; Preview ใหม่ไม่มีการลากคัดลอกข้อความแบบ edittext เดิม

## DEV แสดง parent folder ใน Preview — 2026-12-15

- State / หมวด: ชื่อแถวต้นทางของ Batch Preview
- หลักฐานก่อนแก้: getEpsPreviewRows() ใช้ folder.name เป็นชื่อ root จึงเห็นเฉพาะโฟลเดอร์ต้นทางโดยไม่มีชื่อ parent
- วิธีแก้: อ่านสองส่วนท้ายของ folder.fsName เป็น parent/source แล้วใช้การเติม / ของ folderLabel เดิม เช่น G:\Work\EPS แสดง Work/EPS/; คง key และข้อมูลไฟล์เดิม เพิ่ม helper cases สำหรับ parent, ชื่อไทย/ช่องว่าง และ drive root
- ผลตรวจจริง: ตรวจ source และ diff พร้อม git diff --check; Not tested ไม่ได้รันชุดทดสอบ สคริปต์ หรือ Illustrator
- งานค้าง: ตรวจชื่อและ / ที่แถว root รวมการตัดข้อความเมื่อชื่อยาวใน Illustrator จริง

## DEV ชื่อโฟลเดอร์ไม่แสดงข้างปุ่มพับ — 2026-12-15

- State / หมวด: ScriptUI Preview row layout
- หลักฐานก่อนแก้: ภาพจากผู้ใช้มีปุ่ม - สองแถวโดยไม่มีชื่อโฟลเดอร์ ส่วน checkbox ของ EPS แสดงปกติ; folderLabel ถูกสร้างด้วยข้อความว่าง และ paintPreviewRows() ปรับเฉพาะความกว้าง ไม่กำหนดความสูง ขณะเดียวกัน label และ checkbox อยู่เรียงต่อกันใน row
- วิธีแก้: สร้าง label ด้วย placeholder และ preferredSize ที่มีความสูง 20 ตั้งแต่ต้น จัด label กับ checkbox ใน group แบบ stack เพื่อใช้พื้นที่เดียวกัน คงความสูงขณะสลับข้อมูลด้วยการเลื่อน และกำหนดขนาด indent/content ให้ชัดเจน
- ผลตรวจจริง: ตรวจภาพอาการเดิม source และ diff พร้อม git diff --check; Not tested ยังไม่ได้เปิด Illustrator หรือรันชุดทดสอบ จึงยังไม่ยืนยันผลแก้จากหน้าจอจริง
- งานค้าง: เปิด DEV รอบใหม่ ตรวจ root/subfolder พร้อม / จากทั้ง Single/Batch การเลื่อนสลับ folder/file พับ/ขยาย และสถานะติ๊กตามกรณีใน README

## DEV เยื้องปุ่ม +/- ตามระดับ Tree — 2026-12-15

- State / หมวด: Preview row indentation
- หลักฐานก่อนแก้: ช่อง indent เป็น statictext ว่างและกำหนดเพียง preferredSize; ภาพก่อนหน้าปุ่มพับของสองระดับแสดงชิดแนวเดียวกัน ผู้ใช้ขอให้ปุ่มเยื้องแบบ Tree
- วิธีแก้: เปลี่ยน spacer เป็น group กำหนด minimumSize/preferredSize/maximumSize ตาม depth ของแถวที่นำกลับมาใช้ เพิ่ม CONFIG.previewIndentWidth=20 และคงเพดาน 160 px
- ผลตรวจจริง: ตรวจ source และ diff พร้อม git diff --check; Not tested ไม่ได้เรียกชุดทดสอบ สคริปต์ หรือ Illustrator
- งานค้าง: ตรวจแนวปุ่ม root/subfolder/ระดับลึกเป็น 0/20/40 px รวมเลื่อน พับ/ขยาย และสถานะติ๊กตามกรณีใน README

## DEV ใช้ native TreeView สำหรับล้อเมาส์ — 2026-12-15

- State / หมวด: Preview scrolling และวิธีเลือก EPS
- หลักฐานก่อนแก้: custom group มีเพียง scrollbar.onChanging/onChange จึงรับการลาก scrollbar; ตรวจ ScriptUI event reference และ Adobe Community แล้วไม่พบ wheel event สำหรับ group (https://extendscript.docsforadobe.dev/user-interface-tools/event-handling/ และ https://community.adobe.com/questions-652/script-code-which-will-enable-value-changing-by-mouse-click-and-scroll-797732)
- วิธีแก้: เปลี่ยน viewport เป็น native TreeView เพื่อใช้การเลื่อนของ control และตั้ง focus เมื่อ mouseover; คง parent/source/ และ state การพับ; ใช้เครื่องหมาย [x]/[ ] แทน native checkbox โดยเลือกแถว EPS เพื่อสลับ แล้วล้าง highlight เพื่อคลิกแถวเดิมซ้ำได้ แยกการอัปเดตเครื่องหมายกับการ rebuild เพื่อไม่ reset ตำแหน่งเมื่อแก้การเลือก
- ผลต่อ UI/config: ใช้การเยื้อง/ปุ่มพับของ native tree แทน +/- ที่วาดเอง เอา previewIndentWidth ออก; previewVisibleRows กำหนดความสูงโดยประมาณ ไม่ใช่จำนวน control ที่นำกลับมาใช้; คง All/Range/Manual และคิวแบบ full path เดิม
- ผลตรวจจริง: ตรวจ source และ diff พร้อม git diff --check; Not tested ไม่ได้รันชุดทดสอบ สคริปต์ หรือ Illustrator เพิ่ม mock cases ของ populateEpsPreviewTree สำหรับ hierarchy, เครื่องหมาย, ชื่อซ้ำ และ expanded state แล้วแต่ยังไม่ได้รัน
- งานค้าง: ตรวจ hover แล้ว wheel ขึ้น/ลงโดยไม่คลิกก่อน เลื่อนขณะชี้ไฟล์/โฟลเดอร์ การคลิก EPS เดิมซ้ำ การพับซ้อน การเลือกทั้งหมด/ยกเลิก และตำแหน่ง scroll หลังเปลี่ยนการเลือกใน Illustrator จริง; การ navigate ไปยัง EPS ด้วย keyboard ก็สลับการเลือกผ่าน onChange ด้วย

## DEV ขอ redraw หลังเปลี่ยนเครื่องหมายและจำนวน — 2026-12-15

- State / หมวด: TreeView interaction และการวาด Preview
- หลักฐานก่อนแก้: ผู้ใช้แจ้งว่ารายการไม่อัปเดตจน interact กับปุ่มอื่น; ตรวจ source พบ updatePreviewChecks()/updatePreviewCounts() เปลี่ยน text แต่ไม่เรียก dialog.update() ขณะที่ showDiagnostic() มีคำสั่งนี้อยู่แล้ว ยังไม่มีหลักฐาน runtime ว่าอาการเกิดจาก repaint หรือการส่ง event ช้า
- วิธีแก้: หลังอัปเดตจำนวนเรียก dialog.update() เฉพาะ dialogShown และไม่ได้อยู่ใน previewRendering; ยก previewRendering ระหว่าง update กัน callback ย้อนเข้าซ้ำ และคืน flag ผ่าน finally แม้ redraw ผิดพลาด โดยบันทึก warning ใน debug; คง onChange และวิธีสลับการเลือกเดิม
- ผลตรวจจริง: ตรวจ source และ diff พร้อม git diff --check; Not tested ไม่ได้รันชุดทดสอบ สคริปต์ หรือ Illustrator เพิ่มกรณีตรวจ UI ใน README; ไม่ rebuild TreeView และไม่ย้าย focus ในเส้นทาง redraw ที่เพิ่ม
- งานค้าง: เปิด DEV ใหม่ ตรวจคลิก EPS แล้วเครื่องหมาย/จำนวน/START เปลี่ยนทันที คลิกไฟล์เดิมซ้ำเปลี่ยนครั้งเดียวต่อคลิก เลือก/ยกเลิกทั้งหมดและตำแหน่ง scroll/สถานะพับ รวมการเริ่ม dialog ทั้ง Single/Batch ใน Illustrator จริง หากยังช้าต้องเก็บหลักฐานลำดับ event เพิ่ม

## DEV เครื่องหมายค้างหลังกดเลือก/ยกเลิกทั้งหมด — 2026-12-15

- State / หมวด: bulk selection และ native TreeView labels
- หลักฐานก่อนแก้: ผู้ใช้แจ้ง [x]/[ ] ค้างเมื่อกดสองปุ่มหลังเพิ่ม dialog.update(); selectPreviewFiles() เปลี่ยน batchChecks และคิวแล้ว แต่เรียก updatePreviewChecks() เพื่อแก้ item.text เดิมเท่านั้น ยังไม่มีผล runtime ยืนยันค่า state/count
- วิธีแก้: ให้ selectPreviewFiles() เรียก refreshPreview() สร้าง TreeView items ด้วยเครื่องหมายจาก batchChecks สุดท้ายโดยตรง คง previewRendering guard และ collapsedFolders เดิม; เส้นทางคลิกไฟล์รายตัวคงเดิม
- ผลตรวจจริง: ตรวจ source และ diff พร้อม git diff --check; Not tested ไม่ได้รันชุดทดสอบ สคริปต์ หรือ Illustrator เพิ่ม mock cases ของเครื่องหมายทุกไฟล์หลังสร้างใหม่แบบเลือกทั้งหมด/ยกเลิกทั้งหมดและสถานะพับแล้วแต่ยังไม่ได้รัน
- ข้อจำกัด/งานค้าง: native scroll อาจกลับด้านบนหลังสองปุ่ม; ตรวจเครื่องหมายและจำนวนทุกไฟล์หลังสลับสองปุ่ม รวมโฟลเดอร์ที่พับ ชื่อซ้ำ และ START หลังยกเลิกทั้งหมดใน Illustrator จริง; หากยังไม่เปลี่ยนต้องตรวจ event และไฟล์สคริปต์ที่เปิดจริงเพิ่มเติม

## DEV Fit Artboard ก่อนเริ่มส่งออก — 2026-12-15

- State / หมวด: เตรียมหน้าจอก่อน export และ snapshot/restore มุมมอง
- หลักฐานก่อนแก้: exportFrames() เลือก export artboard แล้วรีเฟรช/ซ่อน Layer และปรับขอบเขตรายกรอบ โดยไม่มีคำสั่ง Fit และ snapshot ไม่มี zoom/centerPoint
- วิธีแก้: เพิ่ม CONFIG.fitArtboardBeforeExport=true และ captureExportViews() สำเนา zoom/center ของ doc.views ทั้งหมดก่อนเริ่มเปลี่ยนเอกสาร; หลังเลือก artboard ใช้ executeMenuCommand("fitin") และ redraw หนึ่งครั้งก่อนเปลี่ยนขอบเขตเป็นกรอบ JPG บันทึกขั้น FIT_ARTBOARD_IN_WINDOW และ VIEW ใน log; ไม่หยุดรอการยืนยัน
- การคืน state: ตั้ง viewFitApplied ก่อนคำสั่งเมนูเพื่อคืนค่าหาก Fit ผิดพลาดบางส่วน; restoreDocumentState() พยายามคืน zoom และ center แยกกันของทุก view หลังคืน artboard แล้ว redraw แม้ SKU ไม่เปิด redraw รายภาพ คง finally และการรวม original/restoration errors เดิม
- ผลตรวจจริง: ตรวจ source และ diff พร้อม git diff --check; Not tested ไม่ได้รันสคริปต์ ชุดทดสอบ หรือ Illustrator เพิ่ม tests/view-state.test.js สำหรับ exportFrames จริงกับ mock API ครอบคลุมสำเร็จ fit/export ล้มเหลว คืน artboard ล้มเหลวพร้อม export error ปิด config สำเนาพิกัด และการคืน view ถัดไปเมื่อ view แรกผิดพลาด แต่ยังไม่ได้รัน
- งานค้าง: ตรวจคำสั่ง fitin และภาพที่เห็นก่อน JPG แรกใน Single/Batch รวมเอกสารหลายหน้าต่าง การคืนมุมมอง/active artboard และภาพ JPG ใน Illustrator ด้วยสำเนาและปลายทางทดสอบแยก

## รับไฟล์ DEV เป็น GC-AutoCapture.js เวอร์ชัน 1.2.6 — 2026-12-15

- State / หมวด: ชื่อไฟล์ส่งมอบและเลขเวอร์ชัน
- หลักฐานก่อนแก้: ผู้ใช้ยืนยันไฟล์ DEV สำเร็จและกำหนด 1.2.6 พร้อมขอชื่อไฟล์เดิม; ไฟล์จริงก่อนแยกสำเนาชื่อ GC-AutoCapture.js (ต่างจากชื่อสะกดเก่าใน AGENTS.md) ปัจจุบันไฟล์ต้นชื่อนี้ไม่มีใน working tree และ DEV ยังแสดง 1.2.5
- วิธีแก้: ย้าย GC-AutoCapture-EPS-Select-DEV.js กลับเป็น GC-AutoCapture.js แล้วตั้ง CONFIG.uiVersion=1.2.6 ปรับ README, version-history.txt และ test loaders ทั้งสองให้ใช้ชื่อหลัก คงประวัติ DEV ใน HANDOFF/CHANGELOG เดิมไว้
- ผลตรวจจริง: ตรวจ source ชื่อไฟล์ จุดอ้างอิงและ diff พร้อม git diff --check; Not tested โดย agent ไม่ได้เรียกสคริปต์ ชุดทดสอบ หรือ Illustrator การยืนยันพร้อมใช้เป็นคำยืนยันของผู้ใช้ ไม่ใช่ผลทดสอบใหม่ของ agent
- งานค้าง: ไม่มีการ commit/push/tag หรือติดตั้งลง Illustrator ในงานนี้; การตรวจ runtime ที่ระบุไว้ก่อนหน้ายังไม่มีผลรันจาก agent สำหรับเวอร์ชัน 1.2.6

## สำเนา OID DEV อ่านวัตถุที่คัดลอกโดยไม่ผูก Variable — 2026-12-15

- State / หมวด: S4 การจับคู่ Name/OID; สำเนาสำหรับผู้ใช้ทดสอบ
- หลักฐานก่อนแก้: ผู้ใช้รายงานลบงานกรอบ 2–6 แล้ว copy N1 มาวางโดยไม่ผูก Variable ใหม่ ได้ EmptyOID ทั้งที่ยังมี contents; โค้ดหลักเก็บเฉพาะ Variable bindings และ fallback Layer OID จึงไม่เก็บ TextFrame ชื่อ N1_OID ที่ไม่มี binding นอก Layer OID
- วิธีแก้: สร้าง GC-AutoCapture-OID-DEV.js จาก working copy ปัจจุบัน แสดง AutoCapture OID DEV v1.2.6; เพิ่มแหล่งชื่อวัตถุ N[digits]_OID/N[digits]-OID รวม Group/sublayer ทั่วเอกสารระหว่าง Variable กับ Layer OID เก็บรายการแบบ lazy ครั้งเดียวต่อ Job และใช้ helper ตำแหน่ง/เกณฑ์ OID เดิม ไม่เทียบเลข N กับเลขกรอบ
- กติกาทดลอง: ไปแหล่งถัดไปเฉพาะเมื่อไม่มี candidate หรือทุก candidate ว่าง หากแหล่งก่อนผิดรูปแบบ/ความยาว/กำกวม/ซ้อนให้คงผลเดิม; ค่าว่างเดิมยังทำให้ข้ามเมื่อแหล่งถัดไปไม่มีวัตถุ ใช้ Variable ที่ถูกต้องก่อนสำเนาชื่อ OID เสมอ บันทึก Source=Named OID text หรือ Layer OID เมื่อ fallback สำเร็จ
- ผลตรวจจริง: Not tested; ตรวจ source และ diff พร้อม git diff --check เท่านั้น เพิ่ม tests/oid-fallback.test.js โดยยังไม่รัน ไม่เรียกสคริปต์หรือ export จริง; เทียบ SHA256 ของไฟล์หลักก่อน/หลังเพื่อยืนยันว่าไม่ได้แก้ไฟล์หลักในงานนี้
- งานค้าง: ผู้ใช้ทดสอบสำเนาใน Illustrator กับเคสกรอบ 1–6 และ binding ว่างค้างอยู่ ตรวจชื่อจริงหลัง copy ตำแหน่ง contents, log และ PNG รวมกรอบ OID เดียวกัน ใช้เอกสารสำเนาและปลายทางแยก ยังไม่ commit/push หรือติดตั้งสำเนา

## OID DEV เพิ่มข้อความไม่มีชื่อเป็นวิธีที่ 3 — 2026-12-15

- State / หมวด: S4 การจับคู่ OID จาก contents โดยไม่ผูก Variable และไม่มีชื่อวัตถุ
- หลักฐานก่อนแก้: สำเนา DEV รองรับ Variable, ชื่อวัตถุ OID และ Layer OID แต่ TextFrame ไม่มีชื่อที่อยู่นอก Layer OID ไม่อยู่ในรายการค้นหา ผู้ใช้ขอรองรับและระบุให้เป็นวิธีที่ 3
- วิธีแก้: เพิ่ม unnamed candidate collection แบบ lazy ต่อ Job ทั่วเอกสาร รวม Group/sublayer; รับเฉพาะ TextFrame ที่ name ว่างหรือมีแต่ whitespace และ contents ผ่านเกณฑ์ OID ใช้ getOidValueStatus() ร่วมกับ matcher เดิมเพื่อรักษากฎรูปแบบและความยาว ตั้งลำดับ Variable > Named OID text > Unnamed OID text > Layer OID
- กติกา: หาก source ก่อนหน้าไม่มีหรือทุกค่าว่างจึงค้นต่อ วิธีไม่มีชื่อไม่นับข้อความทั่วไปหรือค่าผิดเกณฑ์ และรักษา empty skip เดิมเมื่อไม่พบ candidate; valid หลายรายการยังเป็น EmptyOID แม้ค่าเท่ากัน ไม่มี fallback ไป Layer เมื่อกำกวม/ซ้อน บันทึก Source=Unnamed OID text เมื่อใช้ค่าสำเร็จ
- ผลตรวจจริง: Not tested; ตรวจ source และ diff พร้อม git diff --check เท่านั้น เพิ่ม mock cases สำหรับไม่มีชื่อใน Group/sublayer นอก OID, whitespace, ตำแหน่งและเลขกรอบ, ลำดับ source, ordinary text, duplicate, overlapping, empty skip และ Name gate โดยไม่รันชุดทดสอบหรือ Illustrator
- งานค้าง: ตรวจใน Illustrator ด้วยเอกสารสำเนาและ output แยก โดยเฉพาะข้อความบาร์โค้ดที่อาจผ่านเกณฑ์เดียวกับ OID, ลำดับที่ 3 ก่อน Layer OID, source ใน log และ JPG/PNG จริง ยังไม่ commit/push

## OID DEV จำกัดการค้น Variable ตามจำนวนกรอบ — 2026-12-15

- State / หมวด: S4 ประสิทธิภาพการค้น OID Variable
- หลักฐานก่อนแก้: collectFrames() เก็บ frames.length และบันทึก Frames แล้ว แต่ collectOidVariableItems() ยังวน maxOidWorkNumber * 2 เสมอ ทำให้ไฟล์มี 6 กรอบยังค้น 32 ชื่อ ผู้ใช้รับทราบข้อจำกัดกรณีเลข Variable เกินจำนวนกรอบและขอทดลองปรับ
- วิธีแก้: ส่ง frames.length ก่อนข้ามกรอบเข้า helper และใช้ Math.min(frameCount, CONFIG.maxOidWorkNumber) เป็นเพดานเลข N คงทั้ง _OID/-OID และการข้ามชื่อที่หาไม่พบ เพิ่ม OIDVAR RANGE พร้อม Frames/MaxWorkNumber/LookupNames ใน debug และ OIDVariableMax ใน JOB INFO
- ผลตรวจจริง: Not tested; ตรวจ source/diff และ git diff --check เท่านั้น ปรับ fixtures เดิมให้ทดสอบ source priority ด้วย binding ภายในช่วง และเพิ่มกรณี 6 กรอบ/12 lookup, ข้าม 5 กรอบยังค้นถึง N6, เกิน 16 กรอบ, custom config, ศูนย์กรอบ และ N12 ในไฟล์กรอบเดียวโดยไม่รันชุดทดสอบหรือ Illustrator
- ข้อจำกัด/งานค้าง: Variable เลขเกินจำนวนกรอบไม่ถูกค้น แม้อยู่ในกรอบที่ส่งออก อาจใช้ fallback ชื่อวัตถุ/ไม่มีชื่อ/Layer OID ได้เฉพาะเมื่อพบข้อมูลตรงเงื่อนไข ตรวจความเร็วจริง log และภาพด้วยไฟล์สำเนาและปลายทางแยก ยังไม่ commit/push

## OID DEV ย้ายข้อความไม่มีชื่อมาเป็นวิธีแรก — 2026-12-15

- State / หมวด: S4 ลำดับแหล่ง OID และการเลื่อนค้น Variable เมื่อจำเป็น
- หลักฐานก่อนแก้: prepareExports() รวบรวม Variable ก่อนตรวจกรอบและเลือก Variable > Named > Unnamed > Layer OID ผู้ใช้ขอย้ายวิธีที่ 3 มาเป็นวิธีที่ 1
- วิธีแก้: ใช้ลำดับ Unnamed OID text > OID Variable > Named OID text > Layer OID หลังตรวจ Name marker เดิม; เปลี่ยน oidItems เป็น lazy collection รวบรวมครั้งเดียวเมื่อมีกรอบต้องใช้วิธีที่ 2 หากทุกกรอบไม่ต้องค้น Variable บันทึก OIDVAR SKIPPED คง frame-count cap เดิมและ OIDVariableMax เป็นเพดานใน session log
- พฤติกรรม: unnamed ที่ผ่านเกณฑ์หนึ่งรายการมีสิทธิ์ก่อน Variable/ชื่อ OID แม้ค่าต่างกัน; หลายรายการยังเป็นกำกวมและไม่เลื่อนไป source อื่น ข้อความไม่มีชื่อที่ผิดเกณฑ์ไม่นับเป็น candidate ตามเดิม
- ผลตรวจจริง: Not tested; ตรวจ source/diff และ git diff --check เท่านั้น ปรับ assertions ลำดับและเพิ่มกรณี unnamed ไม่อ่าน Variable, กำกวมไม่อ่าน Variable และ mixed-source หลายกรอบรวบรวม Variable ครั้งเดียว โดยไม่รันชุดทดสอบหรือ Illustrator
- งานค้าง: ตรวจ source/OID ใน log เมื่อ unnamed ต่างจาก binding, ข้อความบาร์โค้ดที่ผ่านเกณฑ์, ความเร็วจริงและ JPG/PNG ใน Illustrator ใช้สำเนาและ output แยก ยังไม่ commit/push

## สำเนาใหม่จากไฟล์หลัก อ่าน OID contents ก่อน — 2026-12-15

- State / หมวด: S4 จับคู่ OID และลดการค้นแหล่งข้อมูลที่ไม่จำเป็น
- หลักฐานก่อนแก้: ผู้ใช้รายงาน OID DEV ช้ามาก ขอสำเนาใหม่ ยกเลิกแหล่งชื่อวัตถุ OID และใช้ contents ที่ผ่านเกณฑ์ก่อน ต่อมายืนยันให้สร้างจากไฟล์หลัก; ยังไม่มีหลักฐานระบุ API ที่เป็นสาเหตุความช้า
- วิธีแก้: คัดลอก GC-AutoCapture.js เป็น GC-AutoCapture-OID-Content-DEV.js; เพิ่มตัวกรอง contents โดยไม่อ่านชื่อวัตถุใน collector เดิม รวม Group/sublayer เก็บครั้งเดียวเมื่อกรอบผ่าน Name gate; ใช้ OID contents > Variable > Layer OID ไม่มี named-object source; Variable คงช่วง N1–N16 จากไฟล์หลักแต่ย้ายมาอ่านแบบ lazy ครั้งเดียวเมื่อจำเป็น ตั้งชื่อหน้าต่างแยกโดยคงเลขเวอร์ชันจากไฟล์หลัก
- พฤติกรรม: ใช้เกณฑ์รูปแบบ/ความยาวและตำแหน่งกรอบเดิม กำกวมหรือกรอบซ้อนไม่ fallback; empty binding และ Layer fallback คงกฎไฟล์หลัก ไม่ยก frame-count cap หรือกฎ fallback จาก OID DEV มาใช้
- ผลตรวจจริง: Not tested ตามคำขอ ไม่รันสคริปต์ ชุดทดสอบ หรือ Illustrator; ตรวจ source/diff และ git diff --check เพิ่ม tests/oid-content.test.js โดยยังไม่รัน เทียบ SHA256 ของไฟล์หลักและ OID DEV เดิมก่อน/หลัง
- งานค้าง: ตรวจความเร็วจริงและ source/OID ใน log ด้วยสำเนา EPS/ปลายทางแยก โดยเฉพาะบาร์โค้ดหรือข้อความอื่นที่ผ่านเกณฑ์ร่วมกัน รวม JPG/PNG และการคืนสถานะ ยังไม่ commit/push

## ลบ OID DEV และเตรียม Libre Barcode decoder — 2026-12-16

- State / หมวด: helper สำหรับใช้งานอนาคต และเลิกใช้สำเนาทดลอง OID
- หลักฐานก่อนแก้: มี GC-AutoCapture-OID-DEV.js กับ tests/oid-fallback.test.js และ debug mock target --oid-dev; ไฟล์หลักมีเพียงการตรวจฟอนต์ barcode ยังไม่มี decoder พบตัวอย่าง decodeLibre128 ใน Libre_Barcode_128_Decode_Test.jsx ที่เปิดอยู่ใน IDE
- วิธีแก้: ลบสำเนาและ suite เฉพาะ DEV ปรับ debug suite ให้ใช้ไฟล์หลัก ลบคำแนะนำ DEV ปัจจุบันใน README โดยเก็บประวัติใน CHANGELOG/HANDOFF; เพิ่ม decodeLibre128(raw) ภายใน IIFE ของไฟล์หลัก ใช้ glyph mapping จาก Libre Barcode encoder ตรวจ Start/Stop และ modulo-103 checksum รองรับ A/B/C, switching, SHIFT และ FNC1 (ASCII GS) ปฏิเสธ FNC2/FNC3/FNC4 และข้อมูลผิดผ่าน Error
- การเชื่อมต่อ: helper รับ string ตรง ๆ ไม่ trim ไม่เข้าถึง Illustrator DOM ไม่ตรวจฟอนต์และยังไม่มี production caller; ไม่เปลี่ยนวิธีเลือก OID หรือเพิ่มขั้นตอนใน export
- ผลตรวจจริง: Not tested; ตรวจเนื้อหา แหล่ง glyph mapping จุดอ้างอิง และ diff เท่านั้น เพิ่ม tests/barcode-decode.test.js โดยไม่รัน; git diff --check ยังพบ trailing whitespace เดิมในบรรทัด log ของไฟล์หลัก
- งานค้าง: เมื่อได้รับคำสั่งให้ทดสอบจึงรัน decoder fixtures และตรวจ TextFrame ที่ encode จริงใน Illustrator ก่อนนำไปใช้กับ OID; ยังไม่ยืนยันภาพ barcode หรือคุณภาพการสแกน ยังไม่ commit/push

## กำหนดจุดเรียก decode สำหรับ TextFrame ชื่อท้าย BC — 2026-12-16

- State / หมวด: helper สำหรับใช้งานอนาคต / ตรวจคุณสมบัติวัตถุ barcode
- หลักฐานก่อนแก้: decodeLibre128(raw) รับ string โดยไม่รู้ชื่อหรือฟอนต์ของวัตถุ ผู้ใช้ยืนยันว่า -BC / _BC หมายถึงชื่อ TextFrame เช่น N1-BC ไม่ใช่ชื่อ Layer; prepareExports() ตรวจ suffix และฟอนต์ของ Name marker อยู่แล้ว
- วิธีแก้: เพิ่ม decodeBarcodeTextFrame(item) ตรวจ typename เป็น TextFrame และชื่อท้าย -BC / _BC แบบไม่แยกตัวพิมพ์ ใช้ hasRequiredBarcodeFont() ตรวจทุกอักขระตาม CONFIG ก่อนส่ง contents โดยไม่ trim เข้า core; throw Error เมื่อคุณสมบัติไม่ผ่านและส่งต่อ Error จาก core ไม่แก้ข้อความหรือชื่อวัตถุ
- การเชื่อมต่อ: helper อยู่ใน IIFE และยังไม่ถูกเรียกจาก prepareExports() หรือลูปส่งออกตามคำขอเดิมที่เตรียมไว้ใช้ในอนาคต; ไม่เปลี่ยนกฎเลือก OID
- ผลตรวจจริง: Not tested; ตรวจ source/diff และจุดเรียกเท่านั้น เพิ่มกรณี mock ของชื่อทั้งสองแบบ ตัวพิมพ์เล็ก ชื่อ/ชนิดผิด ฟอนต์ผสม สไตล์ผิด อ่านฟอนต์ไม่ได้ ค่าว่าง checksum ผิดและการคงข้อความ โดยไม่รัน; git diff --check ยังพบ trailing whitespace เดิมในบรรทัด export log
- งานค้าง: เมื่อได้รับคำสั่งให้ทดสอบจึงรัน tests/barcode-decode.test.js และตรวจ TextFrame จริงใน Illustrator ก่อนเชื่อมเข้าขั้นตอนใช้งาน ยังไม่ยืนยันผล decode จากไฟล์งานจริงและไม่ commit/push

## สำเนาทดลองหา OID จาก barcode decode ภายในกรอบ — 2026-12-16

- State / หมวด: S4 การจับคู่ OID / สำเนาทดลองใช้ decoder
- หลักฐานก่อนแก้: ไฟล์หลักมี decodeLibre128() และ decodeBarcodeTextFrame() แต่ยังไม่ถูกเรียกจาก prepareExports(); ผู้ใช้ขอสร้างสำเนาเพื่อหา OID จาก barcode ภายในกรอบ โดยยืนยันก่อนหน้าว่า suffix BC เป็นชื่อวัตถุ TextFrame
- วิธีแก้: สร้าง GC-AutoCapture-OID-Decode-DEV.js จากไฟล์หลัก ตั้ง uiTitle แยกและคง uiVersion; เพิ่ม collector TextFrame ชื่อท้าย -BC/_BC รวม Group/sublayer แบบ parent-aware และเก็บครั้งเดียวหลัง Name gate; จับคู่ด้วยจุดกึ่งกลางตามกฎขอบเดิม ตรวจจำนวน candidate และกรอบซ้อนก่อน decode แล้วตรวจ format/ความยาว OID โดยไม่ trim หรือแปลงเป็น number
- พฤติกรรม: หนึ่ง barcode ที่ valid เป็นแหล่งแรกก่อน Variable/Layer OID; ไม่มี barcode ในกรอบจึงรวบรวม Variable แบบ lazy ครั้งเดียวและใช้ fallback ตามไฟล์หลัก; barcode ผิดฟอนต์/checksum/decode/format/length หรือหลายวัตถุ/กรอบซ้อนให้ข้ามพร้อมเหตุผล ไม่เดา OID จากแหล่งอื่น ยังคง Name gate, เลขกรอบเดิม, การส่งออกและ restore; ไม่แก้ contents ของ TextFrame
- Log: เพิ่มขั้น COLLECT_BARCODE_TEXT / MATCH_BARCODE_OID ใน debug และ OID SOURCE พร้อม Source=Barcode decode สำหรับรายการที่สำเร็จ เหตุผลข้ามอยู่ใน SKIPPED เดิม
- ผลตรวจจริง: Not tested; ไม่รันสคริปต์ ชุดทดสอบ หรือ Illustrator ตรวจ source/diff และจุดอ้างอิง เพิ่ม tests/oid-decode.test.js สำหรับ decode จริงผ่าน mock, nested/flattened collections, ศูนย์นำหน้า, priority, mixed fallback, ชื่อ Layer ไม่ใช่ชื่อวัตถุ, checksum/ฟอนต์/format/length ผิด, หลาย barcode, กรอบซ้อน, ขอบร่วม, barcode นอกกรอบ, empty-binding, Name gate และเลขกรอบไม่เลื่อน โดยยังไม่รัน; ตรวจ SHA256 ไฟล์หลักก่อน/หลัง; git diff --check ยังพบ trailing whitespace เดิมของไฟล์หลัก
- งานค้าง: เมื่อได้รับคำสั่งให้ทดสอบจึงรัน mock และตรวจสำเนา EPS/ปลายทางแยกใน Illustrator เพื่อยืนยัน OID จริง source/reason ใน log, collections, ความเร็ว, JPG/PNG และการคืนสถานะ ยังไม่ commit/push

## ยกเลิก Name marker ใน OID Decode DEV — 2026-12-17

- State / หมวด: S4 เตรียมแผนส่งออก / ลดการตรวจวัตถุซ้ำรายกรอบ
- หลักฐานก่อนแก้: prepareExports() ค้น Layer Name/NAME เรียก collectNameMarkers() แล้วทุกกรอบไล่ marker ทั้งหมด อ่าน geometricBounds ตรวจกรอบซ้อนและฟอนต์ BC ก่อนหา OID; ผู้ใช้ยืนยันทุกไฟล์มี Layer Name และสั่งยกเลิกการหา Name marker
- วิธีแก้: เฉพาะ GC-AutoCapture-OID-Decode-DEV.js ลบ collector ที่ไม่ใช้แล้ว การค้น Layer Name สำหรับ marker และเงื่อนไข hasName/ambiguousName/invalidBarcodeFont พร้อมขั้น COLLECT_NAME_MARKERS ทุกกรอบเข้าสู่ Layer OID → Variable → Barcode decode โดยตรง
- พฤติกรรม: ไม่ข้ามกรอบเพราะ marker หาย/ฟอนต์ผิด/อยู่ในกรอบซ้อนอีกต่อไป ยังคงกฎ candidate, empty/invalid/ambiguous OID, การจับตำแหน่งและกรอบซ้อนของ OID, เลขกรอบเดิม และตรวจฟอนต์/checksum เมื่อใช้ barcode decode; barcode scan ยังรวม Layer Name และ refresh live text ของ SKU ที่ตั้งไว้ยังคงเดิม
- ผลตรวจจริง: Not tested; ไม่รันสคริปต์ ชุดทดสอบ หรือ Illustrator ตรวจ source/diff/จุดอ้างอิงและ whitespace ของไฟล์ DEV กับ tests/oid-decode.test.js เพิ่ม/ปรับ mock ครบทั้งสามแหล่งเมื่อไม่มี marker, ไม่มี Layer Name, ฟอนต์ marker ผิด, marker ซ้อน และเลขกรอบหลัง barcode ผิด โดยยังไม่รัน; git diff --check ยังพบ trailing whitespace เดิมใน log ของไฟล์หลัก
- งานค้าง: ต้องวัดเวลาจริงและตรวจแผน OID/จำนวนกรอบ/ภาพส่งออกใน Illustrator โดยใช้สำเนาและปลายทางทดสอบแยก ยังไม่ยืนยันว่าความช้าส่วนอื่นหายไป ไม่ commit/push

## Decode DEV ใช้ Group N และ A1 จับกรอบ — 2026-12-17

- State / หมวด: S4 จับคู่ชิ้นงานกับกรอบและหา OID / ลดขอบเขตค้นและลบโค้ดที่เลิกใช้
- หลักฐานก่อนแก้: DEV ใช้ Layer OID → Variable → barcode ทั้งเอกสาร; ผู้ใช้ยืนยัน Layer Name ชื่อตรงตัว มี Group N[ตัวเลข] ที่มี TextFrame หมายถึงมีชิ้นงาน เลข N ไม่ตรงเลขกรอบเสมอ แต่ TextFrame N[เลข Group]-A1 หรือ _A1 อยู่ในกรอบเสมอ หนึ่ง Group ต่อหนึ่งกรอบ และ BC ใช้เลขตรง Group; ไม่มีข้อความอื่นใน Group ที่ผ่านเกณฑ์ OID โดยตรง
- วิธีแก้: รวบรวม Group/TextFrame เฉพาะใต้ Layer Name ครั้งเดียว แยก Group ชื่อซ้ำด้วย record วัตถุและใช้ Group N ใกล้ที่สุดเป็นเจ้าของข้อความเมื่อซ้อน; เก็บเฉพาะ A1/BC ที่เลขตรง Group อ่านพิกัด A1 ครั้งเดียวแล้วเทียบกรอบด้วยตัวเลขที่เก็บไว้ อ่าน contents ที่ไม่ใช่ BC ภายใน Group ก่อน ไม่พึ่งชื่อ OID/binding แล้ว decode BC ที่ตรงชื่อเมื่อไม่มีค่าผ่านเกณฑ์
- กติกา: ค่าซ้ำเหมือนกันนับครั้งเดียว ค่าต่างกันข้าม; A1 ต้องหนึ่งตัวและระบุกรอบเดียว กรอบไม่มีชิ้นงานหรือหลาย Group ชี้กรอบเดียวข้ามพร้อมเหตุผล Group ที่ A1 ผิดมี WARNING ระบุชื่อและเหตุผล กรอบที่ระบุได้ถูกบล็อกไว้ ไม่เดาจับจาก N/Group bounds/ตำแหน่ง BC; ไม่ส่งออก EmptyOID และไม่เลื่อนเลขกรอบเมื่อข้าม
- Cleanup: ลบ findNamedGroup, collectOidVariableItems, collectOidLayerTextFrames, findOrderIdAtPosition, containsItemCenter, readBarcodeScanProperty, logBarcodeScanProfile, collectBarcodeTextFrames, findDecodedOrderIdAtPosition พร้อม maxOidWorkNumber/barcodeScanTiming ใน DEV; คง readTextVariable/getJobInfo สำหรับ DATE/SKU และ helpers ที่ยังใช้ใน UI/ส่งออก/restore; ลบสาขา log EmptyOID ที่ไม่มี caller เส้นทางใหม่
- Log: ขั้น COLLECT_NAME_WORK_GROUPS และ MAP_GROUP_A1 แทนการค้นเก่า; OID SOURCE ระบุ Group contents หรือ Group barcode decode พร้อม Group; ยังคงเวลาขั้นรวมและ debug หลายปลายทาง ไม่มี profiler อ่าน native properties รายครั้งแล้ว
- ผลตรวจจริง: Not tested; ไม่รัน script/tests/Illustrator ตรวจ source/diff/จุดอ้างอิงและ helper ที่ไม่มีการอ้างถึง ปรับ tests/oid-decode.test.js สำหรับการจับกรอบสองรูปแบบชื่อ A1, ลำดับ N ไม่ตรงกรอบ, OID ไม่มีชื่อ, ข้อมูลซ้ำ/ขัดกัน, BC นอกกรอบ/เลขผิด/ฟอนต์หรือ checksum ผิด, กรอบว่าง/ซ้อน, Group ชื่อซ้ำ/ซ้อน, ขอบร่วม, อ่านข้อมูลผิดพลาด และเลขกรอบไม่เลื่อน โดยยังไม่รัน; tests/debug-timing.test.js คงการตรวจเวลาแต่เอากรณี profiler เก่าออก ตรวจ hash ไฟล์หลักและ whitespace ไฟล์ใหม่ ชุด git diff --check ยังมี trailing whitespace เดิมใน log ของไฟล์หลัก
- งานค้าง: ตรวจ EPS สำเนาใน Illustrator ให้ยืนยัน Layer/Group structure จริง จำนวนกรอบ/OID/source/reason, API collection traversal, เวลา, JPG/PNG และการคืนสถานะ โดยใช้ output แยก ยังไม่ commit/push

## รับ Group/A1 เป็นไฟล์หลัก v1.2.6 — 2026-12-17

- State / หมวด: ไฟล์ส่งมอบและเวอร์ชัน / รับ logic จาก DEV
- หลักฐานก่อนแก้: ผู้ใช้ระบุว่าพร้อมเป็น version 1.2.6; DEV ใช้ Group/A1 กับ contents/BC แล้ว แต่ไฟล์หลักยังใช้ Name marker และ OID Variable/Layer OID แบบเดิม แม้แสดงเลข 1.2.6 เช่นกัน
- วิธีแก้: นำ source DEV ล่าสุดมาเป็น GC-AutoCapture.js ตั้ง uiTitle=AutoCapture และคง uiVersion=1.2.6 เก็บสำเนา DEV อ้างอิงไว้; ให้ tests/oid-decode.test.js โหลดไฟล์หลัก ปรับ README ส่วนการใช้งาน กฎ OID/helpers/decode/manual checks และ version-history.txt ใต้ v1.2.6 ตามพฤติกรรมที่รับไว้ ไม่เปลี่ยนชื่อไฟล์หลักเป็น .jsx
- พฤติกรรมไฟล์หลัก: Layer Name ชื่อตรงตัว → Group N ที่มี TextFrame → N-A1/N_A1 จับกรอบ → contents ใน Group → N-BC/N_BC decode สำรอง; ไม่ใช้ OID Variable/Layer OID อีก ส่วน metadata Variables, UI/export/restore คงจาก DEV ที่รับไว้
- ผลตรวจจริง: Not tested โดย agent; ตรวจ source/diff จุดอ้างอิง helper/ไฟล์หลักและเลขเวอร์ชันเท่านั้น git diff --check ผ่าน การรับเวอร์ชันจากผู้ใช้ไม่ใช่ผลรัน automated tests หรือ Illustrator ในรอบนี้ ไม่มี commit/tag/push
- งานค้าง: ยืนยันภาพและเวลาใน Illustrator ตาม checklist ปัจจุบันด้วยสำเนา EPS/output แยก และรันชุดทดสอบเมื่อผู้ใช้สั่ง ยังไม่มีผลทดสอบรอบใหม่

## A1 หลายตัวใน Group ย่อยของชิ้นงานเดียว — 2026-12-17

- State / หมวด: S4 จับกรอบจาก A1 / เงื่อนไขกำกวมเข้มเกินโครงสร้างจริง
- หลักฐานก่อนแก้: ผู้ใช้ส่งภาพ Name > N1 > Group ย่อยชื่อ 1 หลายชุด แต่ละชุดมี N1-A1 และ log SKIPPED Frame[1] Reason=Group=N1 | Multiple matching A1 TextFrames; matchWorkGroupFrames() ปฏิเสธทันทีเมื่อ anchors.length > 1 ก่อนตรวจว่าทั้งหมดอยู่กรอบเดียวกันหรือไม่ ภาพ Layer ยังไม่ยืนยันตำแหน่งบนหน้ากระดาษ
- วิธีแก้: main และ DEV ยกเลิกการปฏิเสธตามจำนวน A1 นับจำนวนกรอบที่จุดกลางของ A1 แต่ละตัวอยู่ภายใน พร้อมเก็บกรอบที่พบแบบไม่ซ้ำ ยอมรับเมื่อทุก A1 จับได้หนึ่งกรอบและเป็นกรอบเดียวกันทั้งหมด; อ่าน bounds หนึ่งครั้งต่อตัวตามเดิม
- กติกา: A1 ตัวใดอยู่นอกทุกกรอบ อยู่ในกรอบซ้อน หรืออ่านพิกัดไม่ได้ให้ข้าม Group แม้ตัวอื่นถูกต้อง; ถ้าแต่ละ A1 ชี้คนละกรอบใช้เหตุผล A1 TextFrames point to different frames กรอบที่ระบุได้ทั้งหมดถูกบล็อกไว้ ไม่เลือก A1 ตัวแรกหรือเดาจาก Group name; กฎ OID และหนึ่ง Group ต่อหนึ่งกรอบคงเดิม
- ผลตรวจจริง: Not tested; ตรวจภาพ/log ที่ผู้ใช้ส่ง source และ diff เท่านั้น ปรับ/เพิ่ม fixtures ของหลาย A1 ใน Group ย่อยชื่อ 1, -A1/_A1 ร่วมกัน, contents/BC สำรอง, คนละกรอบ, บางตัวอยู่นอกกรอบทั้งสองลำดับ, พิกัดอ่านไม่ได้ และกรอบซ้อน โดยไม่รันสคริปต์ ชุดทดสอบ หรือ Illustrator; git diff --check ผ่าน
- งานค้าง: เปิด EPS สำเนาเพื่อยืนยันตำแหน่ง A1 ทุกตัวในไฟล์ที่รายงาน หากอยู่กรอบเดียวต้องเตรียมส่งออกได้ แล้วตรวจ OID/source และภาพจริงด้วย output แยก ยังไม่ commit/push

## DEV ทดลอง A1 ตัวแรก — 2026-12-17

- State / หมวด: S4 จับกรอบ / ทดลองลด native bounds reads
- หลักฐานก่อนแก้: DEV เก็บ A1 ทุกตัวและอ่าน geometricBounds/เทียบกรอบทุกตัวเช่นเดียวกับ main ผู้ใช้ขอให้ DEV ใช้ตัวแรกที่พบเพื่อทดสอบความไว
- วิธีแก้: เฉพาะ DEV เก็บ matching A1 ตัวแรกต่อ Group ตามลำดับ pageItems แบบเดินลง Group ย่อย แล้ว matchWorkGroupFrames() อ่าน group.anchors[0] เท่านั้น ลดลูป anchor/การสะสมกรอบข้ามหลาย A1; MAP_GROUP_A1 ระบุ A1Mode=FIRST ยังเดินโครงสร้างต่อเพื่อหา OID contents/BC
- พฤติกรรม: ไม่ตรวจ A1 ตัวหลังแม้ชี้คนละกรอบหรือพิกัดผิด แต่ตัวแรกต้องจับได้กรอบเดียว หากตัวแรกผิดให้ข้ามโดยไม่ลองตัวอื่น คงกฎขอบร่วม กรอบซ้อน OID และ export/restore; ไฟล์หลักยังตรวจทุก A1
- ผลตรวจจริง: Not tested; ตรวจ source/diff และจุดอ้างอิงเท่านั้น เพิ่ม tests/first-a1-dev.test.js สำหรับ traversal, การเก็บข้อมูลหลัง A1, การไม่อ่านตัวหลัง, first failure ไม่ fallback, กรอบซ้อน และขอบร่วม โดยไม่รัน; ตรวจ SHA256 ไฟล์หลักก่อน/หลังและ git diff --check
- งานค้าง: ผู้ใช้เทียบเวลา MAP_GROUP_A1 และเวลารวมกับ main ด้วย EPS สำเนา/output แยก ตรวจว่า A1 ตัวแรกตามลำดับ collection ระบุกรอบถูกต้อง ยังไม่ยืนยันความเร็วหรือภาพใน Illustrator และไม่ commit/push

## ใช้ first-A1 เป็นไฟล์หลัก v1.3.0 — 2026-12-17

- State / หมวด: ส่งมอบเวอร์ชัน / รับผลทดลองความเร็วจากผู้ใช้
- หลักฐานก่อนแก้: main v1.2.6 ตรวจพิกัด A1 ทุกตัว ส่วน DEV ใช้ตัวแรกและระบุ A1Mode=FIRST; ผู้ใช้รายงานว่า DEV เร็วกว่าและสั่งเปลี่ยนเป็น 1.3.0 ไม่มีตัวเลข benchmark แนบในข้อความนี้
- วิธีแก้: นำ DEV first-A1 มาเป็น GC-AutoCapture.js ชื่อหน้าต่าง AutoCapture v1.3.0 และปรับเลขสำเนา DEV เป็น 1.3.0 คง Group/contents/BC, export และ restore ตามเดิม; อัปเดต README/version-history พร้อมเก็บประวัติ 1.2.6 เดิม
- กติกา: A1 ตัวแรกตามลำดับ pageItems/Group traversal เป็นตัวจับกรอบเพียงตัวเดียว ไม่อ่านพิกัด A1 ถัดไปแม้ผิดหรือชี้คนละกรอบ หากตัวแรกผิดให้ข้ามโดยไม่ลองตัวอื่น ยังปฏิเสธกรอบซ้อนของตัวแรกและหลาย Group ชี้กรอบเดียวกัน
- ชุดทดสอบ: ปรับ tests/oid-decode.test.js ให้ยอมรับ later-anchor errors/conflicts และคง first-anchor rejection; เปลี่ยนชื่อ first-a1-dev.test.js เป็น first-a1.test.js โหลด main โดยค่าเริ่มต้นและเลือก DEV ด้วย --dev โดยไม่รัน
- ผลตรวจจริง: Not tested โดย agent; ความเร็วอ้างตามรายงานผู้ใช้ ตรวจ source/diff/version/จุดอ้างอิง helper และ git diff --check เท่านั้น ไม่มีผลทดสอบ automated หรือ Illustrator ใหม่ ไม่มี commit/tag/push
- งานค้าง: รันชุดทดสอบเมื่อผู้ใช้สั่ง และตรวจภาพ/OID/กรอบที่เลือกใน Illustrator ด้วยสำเนา EPS/output แยก โดยเฉพาะกรณี A1 ตัวแรกผิดแต่ตัวหลังถูกต้อง

## ลบสำเนา DEV ก่อนผู้ใช้ commit — 2026-12-17

- State / หมวด: เตรียมส่งมอบ / ลบไฟล์ทดลองและจุดอ้างอิงที่เลิกใช้
- หลักฐานก่อนแก้: ผู้ใช้สั่งลบ dev ก่อน commit; มี GC-AutoCapture-OID-Decode-DEV.js เป็น untracked file, first-a1.test.js มี --dev และ debug-timing.test.js โหลดสำเนา DEV; oid-content.test.js เป็น suite เก่าที่โหลด GC-AutoCapture-OID-Content-DEV.js ซึ่งไม่มีใน working tree
- วิธีแก้: ลบสำเนา Decode DEV และ suite OID Content DEV ที่กำพร้า ปรับ first-a1/timing fixtures ให้โหลด GC-AutoCapture.js โดยตรง ลบคำแนะนำเรียก DEV ปัจจุบันใน README โดยคงประวัติใน CHANGELOG/HANDOFF
- ผลตรวจจริง: Not tested; ตรวจรายการไฟล์ จุดอ้างอิงและ diff พร้อม git diff --check เท่านั้น ไม่รัน script/tests/Illustrator ไม่แก้ logic ไฟล์หลักและไม่ commit/stage/push
- งานค้าง: ผู้ใช้ดำเนินการ commit; ผลรันชุดทดสอบและภาพ/เวลาใน Illustrator ยังเป็นข้อจำกัดที่บันทึกไว้เดิม
