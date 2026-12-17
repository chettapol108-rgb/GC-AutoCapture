#target illustrator

/**
 * GC-AutoCapture: export frame bounds from an active document or a folder of EPS files.
 * Keep this file standalone and ES3-compatible for Adobe ExtendScript.
 * Developer setup, behavior and manual checks are documented in README.md.
 * ส่งออกภาพ JPG ตามขอบเขตกรอบจากเอกสารที่เปิดอยู่หรือจาก Folder แบบ Batch
 * ใช้งานได้ด้วยไฟล์นี้ไฟล์เดียว โดยใช้ไวยากรณ์ ES3 ที่รองรับใน ExtendScript
 * ดูวิธีตั้งค่า แนวทางพัฒนาต่อ และรายการตรวจสอบก่อนส่งต่องานได้ที่ README.md
 */
(function () {
    // Retain history so destinations added after START receive startup events too.
    var startupLogFiles = [];
    var startupLogTime = new Date();
    var startupLogLines = [];
    function startupLog(message) {
        startupLogLines.push(new Date().toString() + " | " + message);
        flushStartupLog();
    }

    function beginFilenameStep(step) {
        startupLog("FILENAME | BEFORE | Step=" + step);
        return new Date().getTime();
    }

    function endFilenameStep(step, started, detail) {
        startupLog("FILENAME | AFTER | Step=" + step +
            " | " + formatElapsedDuration(new Date().getTime() - started) +
            (detail ? " | " + detail : ""));
    }

    function formatElapsedDuration(elapsed) {
        return "ElapsedSec=" + (elapsed / 1000).toFixed(3) +
            (elapsed > CONFIG.slowStepThresholdMs ? " | ***" : "");
    }

    function flushStartupLog() {
        for (var i = 0; i < startupLogFiles.length; i++) {
            var target = startupLogFiles[i];
            if (!target.active || target.nextLine >= startupLogLines.length) { continue; }
            try {
                var file = target.file;
                file.encoding = "UTF-8";
                if (file.open("a")) {
                    try {
                        while (target.nextLine < startupLogLines.length) {
                            if (!file.writeln(startupLogLines[target.nextLine])) { break; }
                            target.nextLine++;
                        }
                    } finally {
                        file.close();
                    }
                }
            } catch (logError) {}
        }
    }

    function setStartupLogFolders(destination) {
        var paths = CONFIG.debugFolderPath;
        if (typeof paths === "string") { paths = [paths]; }
        for (var j = 0; j < startupLogFiles.length; j++) {
            if (startupLogFiles[j].outputRelative) { startupLogFiles[j].active = false; }
        }
        for (var i = 0; i < paths.length; i++) {
            var path = paths[i];
            if (!path) { continue; }
            var outputRelative = !/^([A-Za-z]:[\\\/]|[\\\/])/.test(path);
            if (outputRelative) {
                if (!destination) { continue; }
                path = destination.fsName + "/" + path;
            }
            setStartupLogFolder(path, outputRelative);
        }
    }

    function setStartupLogFolder(path, outputRelative) {
        try {
            var debugFolder = new Folder(path);
            if (!debugFolder.exists && !debugFolder.create()) { return; }
            var file = new File(debugFolder.fsName + "/AutoCapture_Debug_" +
                formatDateTime(startupLogTime, true) + ".log");
            for (var i = 0; i < startupLogFiles.length; i++) {
                if (startupLogFiles[i].file.fsName.toLowerCase() === file.fsName.toLowerCase()) {
                    startupLogFiles[i].active = true;
                    flushStartupLog();
                    return;
                }
            }
            startupLogFiles.push({ file: file, nextLine: 0, active: true, outputRelative: outputRelative });
            flushStartupLog();
        } catch (logError) {}
    }

    // Change project defaults here. Illustrator uses 72 points per inch.
    // รวมค่าที่นักพัฒนาปรับได้ไว้ที่นี่ โดย Illustrator ใช้หน่วยพื้นฐาน 72 points ต่อหนึ่งนิ้ว
    var CONFIG = {
        // Flag debug durations strictly above this threshold; display seconds.
        slowStepThresholdMs: 1000,
        // Absolute paths start immediately; relative paths resolve under output after START.
        debugFolderPath: ["G:/047-Pearl/Work/Design/SITKA/autoCapture_Debugger", "logs/debugs"],
        // ชื่อและเวอร์ชันที่แสดงบนแถบชื่อหน้าต่าง ScriptUI
        uiTitle: "AutoCapture",
        uiVersion: "1.3.0",
        // Approximate viewport height in rows; native TreeView controls scrolling.
        previewVisibleRows: 8,
        fitArtboardBeforeExport: true,
        // ชื่อ Layer หรือ Group กรอบ เทียบชื่อเต็มโดยไม่แยกตัวพิมพ์และตัดช่องว่างหัวท้าย
        frameLayerNames: ["CutLine"],
        h016VisibleLayerNames: ["FC Frame Layer1", "ART-Template"],
        // ความสูงขั้นต่ำของกรอบเป็นเซนติเมตร (Illustrator API คืนค่า height เป็น points)
        minFrameHeightCm: 0.5,
        // DPI เป้าหมาย: ค่า 72 ให้สเกล 100% หากต้องการภาพละเอียดขึ้นให้ปรับค่านี้
        targetDPI: 120,
        // คุณภาพ JPG ตั้งได้ในช่วง 0–100
        jpegQuality: 100,
        // จำนวนหลักขั้นต่ำของลำดับกรอบ เช่นกรอบที่ 12 จะได้ 012
        fileNumberDigits: 3,
        // ช่วงจำนวนตัวอักษรของ OID ที่ยอมรับ ปรับได้เมื่อรูปแบบงานเปลี่ยน
        minOidLength: 14,
        maxOidLength: 19,
        // ลำดับ Artboard ที่ใช้ส่งออก เริ่มนับจาก 0 และต้องมีอยู่ในเอกสาร
        exportArtboardIndex: 0,
        // ชื่อ Folder ที่ใช้เก็บ JPG และ log จริง หากเลือก Folder อื่นจะสร้าง Folder นี้ภายใน
        // outputFolderName: ".AutoCapture",
        outputFolderName: "",
        // Font required when decoding the matching -BC / _BC TextFrame in a work group.
        barcodeFontFamily: "Libre Barcode 128 Text",
        barcodeFontStyle: "Regular",
        // Refresh live Name text only for these SKU prefixes. Add more as needed.
        textRefreshSkuPrefixes: ["N017"],
        // Explicit redraws apply to these SKU families only; [] disables them.
        redrawSkuPrefixes: [],
        // ความกว้างของช่อง path ใน ScriptUI
        uiWidth: 520
    };

    setStartupLogFolders(null);
    startupLog("01 Script started | " + CONFIG.uiTitle + " Version " + CONFIG.uiVersion);

    function normalizeFrameContainerName(name) {
        // Use an ES3-compatible expression instead of String.trim().
        return String(name).replace(/^\s+|\s+$/g, "").toLowerCase();
    }

    function isFrameContainerName(name) {
        var normalizedName = normalizeFrameContainerName(name);
        for (var i = 0; i < CONFIG.frameLayerNames.length; i++) {
            if (normalizedName === normalizeFrameContainerName(CONFIG.frameLayerNames[i])) {
                return true;
            }
        }
        return false;
    }

    function findFrameContainerIn(container) {
        if (isFrameContainerName(container.name)) {
            return container;
        }
        var layers = container.layers || [];
        for (var i = 0; i < layers.length; i++) {
            var nestedLayer = findFrameContainerIn(layers[i]);
            if (nestedLayer) {
                return nestedLayer;
            }
        }
        var items = container.pageItems || [];
        for (var j = 0; j < items.length; j++) {
            var item = items[j];
            if (item.parent && item.parent !== container) {
                continue;
            }
            if (item.typename === "GroupItem") {
                var nestedGroup = findFrameContainerIn(item);
                if (nestedGroup) {
                    return nestedGroup;
                }
            }
        }
        return null;
    }

    function findFrameContainer(doc) {
        // Use only the first matching Layer or Group found in document order.
        // ใช้ Layer หรือ Group แรกที่ชื่อตรง และไม่รวมกรอบจากหลาย container
        for (var i = 0; i < doc.layers.length; i++) {
            var container = findFrameContainerIn(doc.layers[i]);
            if (container) {
                return container;
            }
        }
        return null;
    }


    // แปลงเกณฑ์ cm เป็น points ก่อนเทียบกับความสูงจาก Illustrator
    function isRectangleFrame(item) {
        var recHeight = item.height;
        return item.typename === "PathItem" && item.closed === true &&
            item.pathPoints && item.pathPoints.length === 4 &&
            isFiniteNumber(recHeight) && recHeight > CONFIG.minFrameHeightCm * 72 / 2.54;
    }

    function collectRectangleFrames(container, frames, sourceIndex) {
        var items = container.pageItems || [];
        for (var i = 0; i < items.length; i++) {
            var item = items[i];
            // Illustrator Layer.pageItems may expose descendants as well.
            if (item.parent && item.parent !== container) {
                continue;
            }
            if (isRectangleFrame(item)) {
                frames.push({
                    bounds: copyBounds(item.geometricBounds),
                    sourceIndex: sourceIndex.value++
                });
            } else if (item.typename === "GroupItem") {
                collectRectangleFrames(item, frames, sourceIndex);
            }
        }
        var layers = container.layers || [];
        for (var j = 0; j < layers.length; j++) {
            collectRectangleFrames(layers[j], frames, sourceIndex);
        }
    }

    // รวบรวมพิกัดกรอบไว้ก่อนเปลี่ยน Artboard แล้วเรียงลำดับสำหรับตั้งชื่อไฟล์
    function collectFrames(container) {
        var frames = [];
        collectRectangleFrames(container, frames, { value: 0 });
        frames.sort(function (a, b) {
            // Bounds are [left, top, right, bottom]. Break ties explicitly:
            // older ExtendScript engines do not guarantee a stable sort.
            // Sort rows by Y top to bottom, then frames by X left to right.
            // หาก X และ Y เท่ากัน ให้ใช้ลำดับเดิมเพื่อให้ผลคงที่บน ExtendScript รุ่นเก่า
            return (b.bounds[1] - a.bounds[1]) || (a.bounds[0] - b.bounds[0]) ||
                (a.sourceIndex - b.sourceIndex);
        });
        return frames;
    }

    function getFrameContainerVisibility(container) {
        return container.typename === "Layer" ? container.visible : !container.hidden;
    }

    function setFrameContainerVisibility(container, visible) {
        if (container.typename === "Layer") {
            container.visible = visible;
        } else {
            container.hidden = !visible;
        }
    }

    function isFiniteNumber(value) {
        return typeof value === "number" && isFinite(value);
    }

    // สร้างอาร์เรย์พิกัดชุดใหม่ เพื่อเก็บค่าแยกจากอาร์เรย์ที่อ่านจาก Illustrator
    function copyBounds(bounds) {
        return [bounds[0], bounds[1], bounds[2], bounds[3]];
    }

    // ใช้โฟลเดอร์ของเอกสารเป็นจุดเริ่มต้นในหน้าต่างเลือกปลายทาง
    function getDefaultFolder(doc) {
        try {
            return doc.path;
        } catch (error) {
            // Unsaved documents may have no path; they can still be exported.
            // เอกสารที่ยังไม่บันทึกอาจอ่าน path ไม่ได้ จึงใช้ Documents แทน
            return Folder.myDocuments;
        }
    }

    // สร้างตัวเลือก JPG โดยแปลง DPI เป็นเปอร์เซ็นต์สเกล และตัดภาพตาม Artboard
    function createExportOptions() {
        var options = new ExportOptionsJPEG();
        var scale = (CONFIG.targetDPI / 72) * 100;
        options.antiAliasing = true;
        options.filterAppearance = true;
        options.qualitySetting = CONFIG.jpegQuality;
        options.horizontalScale = scale;
        options.verticalScale = scale;
        options.artBoardClipping = true;
        return options;
    }

    function findNamedLayer(layers, name) {
        for (var i = 0; i < layers.length; i++) {
            if (layers[i].name === name) {
                return layers[i];
            }
            var nested = findNamedLayer(layers[i].layers || [], name);
            if (nested) {
                return nested;
            }
        }
        return null;
    }

    function getSku(documentName) {
        // Match the code at the end of the filename, preserving all SKU tokens.
        // The last two-digit token is the file sequence when present.
        var name = String(documentName);
        var dot = name.lastIndexOf(".");
        var tokens = (dot > 0 ? name.substring(0, dot) : name).split("-");
        var last = tokens.length - 1;
        if (last >= 3 && /^PRE$/i.test(tokens[last - 3]) && /^FLX$/i.test(tokens[last - 2]) &&
                /^\d{4}$/.test(tokens[last - 1]) && /^\d{2}$/.test(tokens[last])) {
            return tokens.slice(last - 3).join("-");
        }
        if (last >= 3 && /^[A-Z]\d{3}$/i.test(tokens[last - 3]) &&
                /^\d{2}$/.test(tokens[last - 2]) && /^(?:S|M|L|MIX)$/i.test(tokens[last - 1]) &&
                /^\d{2}$/.test(tokens[last])) {
            return tokens.slice(last - 3).join("-");
        }
        if (last >= 2 && /^PRE$/i.test(tokens[last - 2]) && /^FLX$/i.test(tokens[last - 1]) &&
                /^\d{4}$/.test(tokens[last])) {
            return tokens.slice(last - 2).join("-");
        }
        if (last >= 2 && /^[A-Z]\d{3}$/i.test(tokens[last - 2]) &&
                /^\d{2}$/.test(tokens[last - 1]) && /^(?:S|M|L|MIX)$/i.test(tokens[last])) {
            return tokens.slice(last - 2).join("-");
        }
        if (last >= 2 && /^FLX$/i.test(tokens[last - 2]) &&
                /^\d{4}$/.test(tokens[last - 1]) && /^\d{2}$/.test(tokens[last])) {
            return tokens.slice(last - 2).join("-");
        }
        if (last >= 2 && /^[A-Z]\d{3}$/i.test(tokens[last - 2]) &&
                /^(?:[A-Z]\d{0,2}|\d{1,3})$/i.test(tokens[last - 1]) &&
                /^\d{2}$/.test(tokens[last])) {
            return tokens.slice(last - 2).join("-");
        }
        if (last >= 1 && /^FLX$/i.test(tokens[last - 1]) && /^\d{4}$/.test(tokens[last])) {
            return tokens.slice(last - 1).join("-");
        }
        if (last >= 1 && /^[A-Z]\d{3}$/i.test(tokens[last - 1]) &&
                /^(?:[A-Z]\d{0,2}|\d{2})$/i.test(tokens[last])) {
            return tokens.slice(last - 1).join("-");
        }
        return /^[A-Z]\d{3}$/i.test(tokens[last]) ? tokens[last] : "";
    }

    function getDocumentInfo(documentName) {
        startupLog("NAME | Before removing extension; length=" + String(documentName).length);
        var filename = String(documentName).replace(/\.[^.]+$/, "");
        startupLog("NAME | Before finding SKU");
        var identifier = getSku(documentName);
        startupLog("NAME | After finding SKU; before parsing SKU fields");
        var skuInfo = parseSkuForLog(identifier);
        startupLog("NAME | After parsing SKU fields; before splitting prefix");
        var prefix = identifier ? filename.substring(0, filename.length - identifier.length).replace(/-$/, "") : filename;
        var parts = prefix ? prefix.split("-") : [];
        startupLog("NAME | After splitting prefix; before reading DATE and SHOP");
        var date = parts.length > 0 ? parts[0] : "";
        var shopIndex = 1;
        if (/^\d{4}$/.test(date) && parts.length > 1 && /^\d{2}$/.test(parts[1])) {
            date += "-" + parts[1];
            shopIndex = 2;
        }
        var datePatternFound = isJobDatePattern(date);
        if (!datePatternFound) {
            date = "0000";
        }
        var shop = datePatternFound && parts.length > shopIndex && /^(?:SP|TT|ALL)$/i.test(parts[shopIndex]) ?
            parts[shopIndex] : "";
        startupLog("NAME | After reading DATE and SHOP");
        return { filename: filename, date: date, shop: shop, sku: skuInfo.sku,
            datePatternFound: datePatternFound, fileSequence: skuInfo.sequence,
            identifier: identifier };
    }

    function readTextVariable(doc, name) {
        var variables = doc.variables || [];
        var found = null;
        for (var i = 0; i < variables.length; i++) {
            if (variables[i].name !== name) {
                continue;
            }
            if (found) {
                throw new Error("พบ Variable " + name + " ซ้ำในเอกสาร");
            }
            found = variables[i];
        }
        if (!found) {
            return "";
        }
        var items = found.pageItems || [];
        var value = "";
        for (var j = 0; j < items.length; j++) {
            if (items[j].typename !== "TextFrame") {
                throw new Error("Variable " + name + " ต้องผูกกับ TextFrame");
            }
            var text = String(items[j].contents || "").replace(/^\s+|\s+$/g, "");
            if (text && value && text !== value) {
                throw new Error("Variable " + name + " มีข้อความไม่ตรงกันหลายรายการ");
            }
            if (text) {
                value = text;
            }
        }
        return value;
    }

    function hasValidJobDate(info, currentDate) {
        try {
            validateJobDate(info.date, currentDate, info.datePatternFound);
            return true;
        } catch (error) {
            return false;
        }
    }

    // ตรวจสอบ Filename Pattern: DATE แบบ MMDD, MMDD(A) หรือ MMDD-DD
    function isJobDatePattern(dateText) {
        return /^\d{4}(?:\([A-Z]\)|-\d{2})?$/i.test(dateText || "");
    }

    function getJobInfo(doc, currentDate) {
        var filenameInfo = getDocumentInfo(doc.name);
        if (filenameInfo.identifier && hasValidJobDate(filenameInfo, currentDate)) {
            filenameInfo.metadataSource = "Document filename";
            return filenameInfo;
        }

        var fn = filenameInfo.identifier ? "" : readTextVariable(doc, "FN");
        var fnInfo = fn ? getDocumentInfo(fn) : null;
        var filenameDateValid = hasValidJobDate(filenameInfo, currentDate);
        var info = filenameInfo.identifier ? filenameInfo :
            (fnInfo && fnInfo.identifier ? fnInfo : filenameInfo);
        var source = info === filenameInfo ? "Document filename" : "Variable FN";
        if (info !== filenameInfo && filenameDateValid) {
            info.date = filenameInfo.date;
            info.datePatternFound = true;
            source += ", Document filename DATE";
        }
        var date = filenameDateValid ? "" : readTextVariable(doc, "DATE");
        var shop = readTextVariable(doc, "SHOP");
        if (!filenameDateValid) {
            var variableDate = { date: date,
                datePatternFound: isJobDatePattern(date) };
            if (date && hasValidJobDate(variableDate, currentDate)) {
                info.date = date;
                info.datePatternFound = true;
                source += ", Variable DATE";
            } else if (hasValidJobDate(info, currentDate)) {
                source += ", Variable FN DATE";
            } else if (date) {
                info.date = date;
                info.datePatternFound = variableDate.datePatternFound;
                source += ", Variable DATE (invalid)";
            }
        }
        if (shop) {
            info.shop = shop;
            source += ", Variable SHOP";
        }
        info.metadataSource = source;
        return info;
    }

    // Decode core used by the matching barcode OID source in each work group.
    // Decode encoded TextFrame.contents, not barcode pixels or outlined paths.
    // Glyph mapping: https://github.com/graphicore/librebarcode/blob/master/app/lib/code128Encoder/encoder.mjs
    function decodeLibre128(raw) {
        var symbols = [];
        var i, code, value;
        if (typeof raw !== "string" || raw.length < 4) {
            throw new Error("Start, data, checksum and Stop are required.");
        }
        // Do not trim: a space is symbol 0 and may be data or the checksum.
        for (i = 0; i < raw.length; i++) {
            code = raw.charCodeAt(i);
            if (code >= 32 && code <= 126) {
                value = code - 32;
            } else if (code === 194) {
                value = 0;
            } else if (code >= 195 && code <= 206) {
                value = code - 100;
            } else {
                throw new Error("Unknown Libre glyph U+" +
                    ("0000" + code.toString(16).toUpperCase()).slice(-4) +
                    " at character " + (i + 1));
            }
            symbols.push(value);
        }
        if (symbols[0] < 103 || symbols[0] > 105) {
            throw new Error("Missing Start A/B/C.");
        }
        if (symbols[symbols.length - 1] !== 106) {
            throw new Error("Missing Stop symbol.");
        }
        var sum = symbols[0];
        for (i = 1; i < symbols.length - 2; i++) {
            if (symbols[i] > 102) {
                throw new Error("Unexpected Start/Stop inside data.");
            }
            sum = (sum + symbols[i] * i) % 103;
        }
        var actual = symbols[symbols.length - 2];
        if (actual !== sum % 103) {
            throw new Error("Checksum FAIL: expected " + (sum % 103) + ", found " + actual);
        }
        var set = symbols[0] === 103 ? "A" : (symbols[0] === 104 ? "B" : "C");
        var startSet = set;
        var trace = [set];
        var out = "";
        var shifted = false;
        for (i = 1; i < symbols.length - 2; i++) {
            value = symbols[i];
            if (shifted) {
                if (value > 95) {
                    throw new Error("SHIFT must be followed by an A/B data symbol.");
                }
                var usedSet = set === "A" ? "B" : "A";
                out += String.fromCharCode(usedSet === "A" ?
                    (value < 64 ? value + 32 : value - 64) : value + 32);
                shifted = false;
            } else if (set === "C") {
                if (value <= 99) {
                    out += (value < 10 ? "0" : "") + value;
                } else if (value === 100 || value === 101) {
                    set = value === 100 ? "B" : "A";
                    trace.push(set);
                } else if (value === 102) {
                    out += String.fromCharCode(29);
                }
            } else if (value <= 95) {
                out += String.fromCharCode(set === "A" ?
                    (value < 64 ? value + 32 : value - 64) : value + 32);
            } else if (value === 99) {
                set = "C";
                trace.push(set);
            } else if ((set === "A" && value === 100) || (set === "B" && value === 101)) {
                set = set === "A" ? "B" : "A";
                trace.push(set);
            } else if (value === 98) {
                shifted = true;
                trace.push("SHIFT");
            } else if (value === 102) {
                out += String.fromCharCode(29);
            } else if (value === 96 || value === 97) {
                throw new Error("FNC2/FNC3 are not supported.");
            } else {
                throw new Error("FNC4 extended bytes are not supported.");
            }
        }
        if (shifted) {
            throw new Error("SHIFT without a following data symbol.");
        }
        return { text: out, checksum: actual, startSet: startSet,
            trace: trace.join(" > "), symbols: symbols };
    }

    function hasRequiredBarcodeFont(item) {
        var characters;
        try {
            characters = item.textRange.characters;
            if (!characters || characters.length === 0) {
                return false;
            }
            // Check every character so a mixed-font barcode cannot pass.
            for (var i = 0; i < characters.length; i++) {
                var font = characters[i].characterAttributes.textFont;
                if (!font || font.family !== CONFIG.barcodeFontFamily ||
                        font.style !== CONFIG.barcodeFontStyle) {
                    return false;
                }
            }
        } catch (error) {
            return false;
        }
        return true;
    }

    // Entry point for TextFrames named with -BC / _BC, case-insensitively.
    // Return decoded data without changing contents; callers must handle errors.
    function decodeBarcodeTextFrame(item) {
        if (!item || item.typename !== "TextFrame" || !/[-_]bc$/i.test(String(item.name || ""))) {
            throw new Error("Barcode decoder requires a TextFrame named with -BC or _BC.");
        }
        if (!hasRequiredBarcodeFont(item)) {
            throw new Error("Barcode decoder requires " + CONFIG.barcodeFontFamily + " " +
                CONFIG.barcodeFontStyle + " on every character.");
        }
        return decodeLibre128(item.contents);
    }

    // Traverse Name once. Nested N groups own their own text; duplicate names stay separate records.
    function collectNameWorkGroups(container, groups, owner) {
        var items = container.pageItems || [];
        var count = items.length;
        for (var i = 0; i < count; i++) {
            var item = items[i];
            var parent = item.parent;
            if (parent && parent !== container) { continue; }
            var type = item.typename;
            if (type === "GroupItem") {
                var name = String(item.name || "");
                var nextOwner = owner;
                if (/^N[0-9]+$/.test(name)) {
                    nextOwner = { name: name, textCount: 0, texts: [], anchors: [], barcodes: [] };
                    groups.push(nextOwner);
                }
                collectNameWorkGroups(item, groups, nextOwner);
            } else if (type === "TextFrame" && owner) {
                owner.textCount++;
                var textName = String(item.name || "").toUpperCase();
                if (owner.anchors.length === 0 &&
                        (textName === owner.name + "-A1" || textName === owner.name + "_A1")) {
                    // Retain the first matching A1 in traversal order only.
                    owner.anchors.push(item);
                }
                if (/[-_]BC$/.test(textName)) {
                    if (textName === owner.name + "-BC" || textName === owner.name + "_BC") {
                        owner.barcodes.push(item);
                    }
                } else {
                    owner.texts.push(item);
                }
            }
        }
        var layers = container.layers || [];
        var layerCount = layers.length;
        for (var j = 0; j < layerCount; j++) {
            collectNameWorkGroups(layers[j], groups, owner);
        }
    }

    function matchWorkGroupFrames(group, frames) {
        var indexes = [];
        if (group.anchors.length === 0) {
            return { indexes: indexes, reason: "Missing matching A1 TextFrame" };
        }
        var reason = "";
        try {
            // Later A1 positions are intentionally not read or cross-checked.
            var bounds = group.anchors[0].geometricBounds;
            var x = (bounds[0] + bounds[2]) / 2;
            var y = (bounds[1] + bounds[3]) / 2;
            if (!isFiniteNumber(x) || !isFiniteNumber(y)) {
                throw new Error("Invalid geometricBounds");
            }
            for (var f = 0; f < frames.length; f++) {
                var frame = frames[f].bounds;
                if (x >= frame[0] && x < frame[2] && y <= frame[1] && y > frame[3]) {
                    indexes.push(f);
                }
            }
            if (indexes.length === 0) { reason = "A1 center outside all export frames"; }
            else if (indexes.length > 1) { reason = "A1 center in overlapping frames"; }
        } catch (boundsError) {
            reason = "Cannot read A1 position: " + String(boundsError.message || boundsError);
        }
        return { indexes: indexes, reason: reason };
    }

    function isValidOrderId(value) {
        return value.length >= CONFIG.minOidLength && value.length <= CONFIG.maxOidLength &&
            /^[A-Z0-9]*[0-9][A-Z0-9]*$/i.test(value);
    }

    function addUniqueOrderId(values, value) {
        for (var i = 0; i < values.length; i++) {
            if (values[i] === value) { return; }
        }
        values.push(value);
    }

    function resolveWorkGroupOrderId(group) {
        var values = [];
        for (var i = 0; i < group.texts.length; i++) {
            var value = String(group.texts[i].contents || "").replace(/^\s+|\s+$/g, "");
            if (isValidOrderId(value)) { addUniqueOrderId(values, value); }
        }
        if (values.length > 1) { return { reason: "Conflicting OID contents in group" }; }
        if (values.length === 1) { return { value: values[0], source: "Group contents" }; }
        if (group.barcodes.length === 0) { return { reason: "No valid OID contents or matching BC TextFrame" }; }
        for (var b = 0; b < group.barcodes.length; b++) {
            var decoded = decodeBarcodeTextFrame(group.barcodes[b]);
            if (!isValidOrderId(decoded.text)) {
                return { reason: "Decoded OID format or length outside configured rules" };
            }
            addUniqueOrderId(values, decoded.text);
        }
        if (values.length > 1) { return { reason: "Conflicting decoded OIDs in group" }; }
        return { value: values[0], source: "Group barcode decode" };
    }

    function prepareExports(doc, frames, skippedFrames, warnings) {
        skippedFrames = skippedFrames || [];
        warnings = warnings || [];
        var stepStarted = beginFilenameStep("FIND_MATCH_SOURCES");
        var nameLayer = findNamedLayer(doc.layers, "Name");
        endFilenameStep("FIND_MATCH_SOURCES", stepStarted, "NameLayer=" + (nameLayer ? "YES" : "NO"));
        var exports = [];
        if (!nameLayer) {
            for (var missing = 0; missing < frames.length; missing++) {
                skippedFrames.push({ bounds: frames[missing].bounds, frame: missing + 1,
                    number: missing + 1, reason: "Missing layer: Name (exact name required)" });
            }
            return exports;
        }
        stepStarted = beginFilenameStep("COLLECT_NAME_WORK_GROUPS");
        var groups = [];
        collectNameWorkGroups(nameLayer, groups, null);
        endFilenameStep("COLLECT_NAME_WORK_GROUPS", stepStarted, "Groups=" + groups.length);

        stepStarted = beginFilenameStep("MAP_GROUP_A1");
        var routes = [];
        for (var f = 0; f < frames.length; f++) { routes.push([]); }
        var active = 0;
        for (var g = 0; g < groups.length; g++) {
            var group = groups[g];
            if (group.textCount === 0) { continue; }
            active++;
            var match = matchWorkGroupFrames(group, frames);
            if (match.reason) {
                warnings.push("GROUP SKIPPED | Group=" + group.name + " | Reason=" + match.reason);
            }
            for (var m = 0; m < match.indexes.length; m++) {
                routes[match.indexes[m]].push({ group: group, reason: match.reason });
            }
        }
        endFilenameStep("MAP_GROUP_A1", stepStarted, "ActiveGroups=" + active + " | A1Mode=FIRST");

        stepStarted = beginFilenameStep("MATCH_FRAME_ITEMS");
        for (var i = 0; i < frames.length; i++) {
            var reason = "";
            var order = null;
            var route = routes[i];
            if (route.length === 0) { reason = "No active Group N matched by A1"; }
            else if (route.length > 1) { reason = "Multiple work groups map to this frame"; }
            else if (route[0].reason) { reason = "Group=" + route[0].group.name + " | " + route[0].reason; }
            else {
                try {
                    order = resolveWorkGroupOrderId(route[0].group);
                    if (order.reason) { reason = "Group=" + route[0].group.name + " | " + order.reason; }
                } catch (oidError) {
                    reason = "Group=" + route[0].group.name + " | OID read/decode failed: " +
                        String(oidError.message || oidError);
                }
            }
            if (reason) {
                skippedFrames.push({ bounds: frames[i].bounds, frame: i + 1, number: i + 1, reason: reason });
                continue;
            }
            exports.push({ bounds: frames[i].bounds, frame: i + 1, number: i + 1,
                orderId: order.value, oidSource: order.source, workGroup: route[0].group.name });
        }
        endFilenameStep("MATCH_FRAME_ITEMS", stepStarted,
            "Planned=" + exports.length + " | Skipped=" + skippedFrames.length);
        return exports;
    }

    function padNumber(number, digits) {
        var text = String(number);
        while (text.length < digits) {
            text = "0" + text;
        }
        return text;
    }

    function validateJobDate(dateText, currentDate, datePatternFound) {
        if (!datePatternFound) {
            throw new Error("ไม่พบ DATE แบบ MMDD, MMDD(A) หรือ MMDD-DD จากชื่อเอกสารหรือ Variable: " + (dateText || "-"));
        }
        if (!isJobDatePattern(dateText)) {
            throw new Error("ไม่พบ DATE แบบ MMDD, MMDD(A) หรือ MMDD-DD จากชื่อเอกสารหรือ Variable: " + (dateText || "-"));
        }
        var month = Number(dateText.substring(0, 2));
        var day = Number(dateText.substring(2, 4));
        var year = currentDate.getFullYear();
        var date = new Date(year, month - 1, day);
        if (date.getFullYear() !== year || date.getMonth() !== month - 1 || date.getDate() !== day) {
            throw new Error("DATE จากชื่อเอกสารหรือ Variable ไม่ใช่วันที่จริง: " + dateText);
        }
        if (dateText.length === 7 && dateText.charAt(4) === "-") {
            var endDay = Number(dateText.substring(5, 7));
            var endDate = new Date(year, month - 1, endDay);
            if (endDay < day || endDate.getFullYear() !== year ||
                    endDate.getMonth() !== month - 1 || endDate.getDate() !== endDay) {
                throw new Error("DATE ช่วงวันที่ไม่ถูกต้อง: " + dateText);
            }
        }
    }

    function ensureOrderFolder(folder, orderId) {
        // orderId ผ่านการตรวจใน prepareExports() แล้ว และคงเป็น string เพื่อรักษาศูนย์นำหน้า
        var destination = new Folder(folder.fsName + "/" + orderId);
        if (!destination.exists && !destination.create()) {
            throw new Error("สร้าง Folder สำหรับ OID: " + orderId + " ไม่สำเร็จ: " +
                destination.fsName + " " + destination.error);
        }
        if (!destination.exists) {
            throw new Error("ไม่พบ Folder สำหรับ OID: " + orderId + ": " + destination.fsName);
        }
        return destination;
    }

    // DATE จากชื่อ EPS นำหน้าชื่อ JPG; เวลาส่งออกบันทึกใน log และชื่อซ้ำใช้ path เดิม
    function createOutputFile(folder, date, sku, frame) {
        var stem = folder + "/" + date + "-" + sku + "-" + frame.orderId + "-" +
            padNumber(frame.number, CONFIG.fileNumberDigits);
        return new File(stem + ".jpg");
    }

    function collectMixedGroups(frames) {
        var groups = [];
        var counts = {};
        var i = 0;
        while (i < frames.length) {
            var start = i;
            var orderId = frames[i].orderId;
            i++;
            while (i < frames.length && frames[i].orderId === orderId &&
                    frames[i].frame === frames[i - 1].frame + 1) {
                i++;
            }
            // EmptyOID does not establish that two work items have the same order.
            if (i - start < 2 || orderId === "EmptyOID") {
                continue;
            }
            var members = [];
            for (var j = start; j < i; j++) {
                members.push(frames[j]);
            }
            groups.push({ orderId: orderId, frames: members });
            counts[orderId] = (counts[orderId] || 0) + 1;
        }
        var seen = {};
        for (var g = 0; g < groups.length; g++) {
            var id = groups[g].orderId;
            seen[id] = (seen[id] || 0) + 1;
            groups[g].suffix = counts[id] > 1 ? "-" + padNumber(seen[id], 2) : "";
        }
        return groups;
    }

    function ensureIndividualFolder(orderFolder) {
        var folder = new Folder(orderFolder.fsName + "/Individual Image");
        if (!folder.exists && !folder.create()) {
            throw new Error("สร้าง Folder Individual Image ไม่สำเร็จ: " + folder.fsName + " " + folder.error);
        }
        if (!folder.exists) {
            throw new Error("ไม่พบ Folder Individual Image: " + folder.fsName);
        }
        return folder;
    }

    function exportMixedImage(sourceDoc, group, outputFile) {
        var width = 0;
        var height = 0;
        var i;
        for (i = 0; i < group.frames.length; i++) {
            var bounds = group.frames[i].bounds;
            width += bounds[2] - bounds[0];
            height = Math.max(height, bounds[1] - bounds[3]);
        }
        var mixedDoc = null;
        var exportError = null;
        var cleanupErrors = [];
        try {
            mixedDoc = app.documents.add(DocumentColorSpace.RGB, width, height);
            mixedDoc.artboards[0].artboardRect = [0, height, width, 0];
            var left = 0;
            for (i = 0; i < group.frames.length; i++) {
                var frame = group.frames[i];
                var frameWidth = frame.bounds[2] - frame.bounds[0];
                var frameHeight = frame.bounds[1] - frame.bounds[3];
                var placed = mixedDoc.placedItems.add();
                placed.file = frame.outputFile;
                placed.width = frameWidth;
                placed.height = frameHeight;
                placed.position = [left, height];
                left += frameWidth;
            }
            var options = new ExportOptionsPNG24();
            var scale = (CONFIG.targetDPI / 72) * 100;
            options.antiAliasing = true;
            options.artBoardClipping = true;
            options.horizontalScale = scale;
            options.verticalScale = scale;
            options.transparency = false;
            options.matte = true;
            mixedDoc.exportFile(outputFile, ExportType.PNG24, options);
        } catch (error) {
            exportError = error;
        } finally {
            if (mixedDoc) {
                try {
                    mixedDoc.close(SaveOptions.DONOTSAVECHANGES);
                } catch (closeError) {
                    cleanupErrors.push("ปิดเอกสารภาพรวม: " + closeError.message);
                }
            }
            try {
                sourceDoc.activate();
            } catch (activateError) {
                cleanupErrors.push("กลับไปเอกสารต้นฉบับ: " + activateError.message);
            }
        }
        if (exportError || cleanupErrors.length > 0) {
            throw new Error((exportError ? exportError.message : "") +
                (cleanupErrors.length > 0 ? " | " + cleanupErrors.join(" | ") : ""));
        }
    }

    function exportMixedGroups(doc, frames, folder, date, sku, log, updateStatus) {
        var groups = collectMixedGroups(frames);
        for (var g = 0; g < groups.length; g++) {
            var group = groups[g];
            var orderFolder = ensureOrderFolder(folder, group.orderId);
            var outputFile = new File(orderFolder.fsName + "/" + date + "-" + sku + "-" + group.orderId +
                "-Mixed" + group.suffix + ".png");
            updateStatus("Exporting mixed .png " + (g + 1) + "/" + groups.length);
            exportMixedImage(doc, group, outputFile);
            appendLog(log, "MIXED | OID: " + group.orderId + " | Frames=" +
                group.frames[0].frame + "-" + group.frames[group.frames.length - 1].frame +
                " | Output File: " + outputFile.fsName);
            var individualFolder = ensureIndividualFolder(orderFolder);
            for (var i = 0; i < group.frames.length; i++) {
                var source = group.frames[i].outputFile;
                var target = new File(individualFolder.fsName + "/" + source.name);
                if (!source.copy(target) || !target.exists) {
                    throw new Error("ย้าย JPG ไป Individual Image ไม่สำเร็จ: " + source.fsName + " " + source.error);
                }
                if (!source.remove()) {
                    throw new Error("ลบ JPG ต้นทางหลังคัดลอกไม่สำเร็จ: " + source.fsName + " " + source.error);
                }
                appendLog(log, "MOVED | OID: " + group.orderId + " | JPG: " + target.fsName);
            }
        }
    }

    function formatDateTime(date, compact) {
        var day = padNumber(date.getFullYear(), 4) + (compact ? "" : "-") +
            padNumber(date.getMonth() + 1, 2) + (compact ? "" : "-") + padNumber(date.getDate(), 2);
        var time = padNumber(date.getHours(), 2) + (compact ? "" : ":") +
            padNumber(date.getMinutes(), 2) + (compact ? "" : ":") + padNumber(date.getSeconds(), 2);
        return day + (compact ? "_" : " ") + time;
    }

    function appendLog(log, message, date) {
        try {
            log.file.encoding = "UTF-8";
            if (!log.file.open("a")) {
                throw new Error("เปิด log ไม่สำเร็จ: " + log.file.fsName + " " + log.file.error);
            }
            var writeError = null;
            try {
                if (!log.file.writeln("[" + formatDateTime(date || new Date(), false) + "] " + message)) {
                    throw new Error("เขียน log ไม่สำเร็จ: " + log.file.fsName + " " + log.file.error);
                }
            } catch (error) {
                writeError = error;
            }
            var closed = log.file.close();
            if (writeError) {
                throw writeError;
            }
            if (!closed) {
                throw new Error("ปิด log ไม่สำเร็จ: " + log.file.fsName + " " + log.file.error);
            }
        } catch (logError) {
            log.failed = true;
            throw logError;
        }
    }

    function parseSkuForLog(sku) {
        var tokens = sku.split("-");
        var last = tokens.length - 1;
        if (last > 0 && /^\d{2}$/.test(tokens[last])) {
            return { sku: tokens.slice(0, last).join("-"), sequence: tokens[last] };
        }
        return { sku: sku, sequence: "" };
    }

    // เก็บ Border ทุกชั้น รวม sublayer ก่อนเริ่มเปลี่ยน visibility
    function collectBorderLayers(layers, states) {
        for (var i = 0; i < layers.length; i++) {
            var layer = layers[i];
            if (layer.name === "Border" || layer.name === "FC Frame Layer1") {
                states.push({ layer: layer, visible: layer.visible });
            }
            if (layer.layers && layer.layers.length > 0) {
                collectBorderLayers(layer.layers, states);
            }
        }
    }

    function collectFrameNamedItems(container, frameContainer, states) {
        if (container !== frameContainer && /Frame/i.test(String(container.name || ""))) {
            states.push({ item: container, visible: getFrameContainerVisibility(container) });
        }
        var layers = container.layers || [];
        for (var i = 0; i < layers.length; i++) {
            collectFrameNamedItems(layers[i], frameContainer, states);
        }
        var items = container.pageItems || [];
        for (var j = 0; j < items.length; j++) {
            if (items[j].parent === container && items[j].typename === "GroupItem") {
                collectFrameNamedItems(items[j], frameContainer, states);
            }
        }
    }

    function addLayerWithParents(layer, states) {
        if (layer.parent && layer.parent.typename === "Layer") {
            addLayerWithParents(layer.parent, states);
        }
        for (var i = 0; i < states.length; i++) {
            if (states[i].layer === layer) {
                return;
            }
        }
        states.push({ layer: layer, visible: layer.visible });
    }

    function collectH016VisibleLayers(layers, states) {
        for (var i = 0; i < layers.length; i++) {
            var layer = layers[i];
            for (var j = 0; j < CONFIG.h016VisibleLayerNames.length; j++) {
                if (layer.name === CONFIG.h016VisibleLayerNames[j]) {
                    addLayerWithParents(layer, states);
                    break;
                }
            }
            if (layer.layers && layer.layers.length > 0) {
                collectH016VisibleLayers(layer.layers, states);
            }
        }
    }

    function captureExportViews(doc) {
        var states = [];
        for (var i = 0; i < doc.views.length; i++) {
            var view = doc.views[i];
            var center = view.centerPoint;
            states.push({ view: view, zoom: view.zoom, center: [center[0], center[1]] });
        }
        if (states.length === 0) { throw new Error("ไม่พบมุมมองสำหรับ Fit Artboard in Window"); }
        return states;
    }

    // คืนสถานะที่เก็บไว้ก่อนส่งออก และส่งรายการข้อผิดพลาดกลับให้ผู้เรียกจัดการ
    function restoreDocumentState(doc, frameContainer, state) {
        var errors = [];
        // Attempt every restoration even if an earlier one fails.
        // แยก try/catch เพื่อให้ยังพยายามคืนค่าอื่นต่อ แม้การคืนค่าก่อนหน้าจะล้มเหลว
        // คืนขอบเขตเดิมของ Artboard ที่ใช้ส่งออก
        try {
            doc.artboards[CONFIG.exportArtboardIndex].artboardRect = state.bounds;
        } catch (boundsError) {
            errors.push("Artboard: " + boundsError.message);
        }
        try {
            // คืนการแสดงหรือซ่อน Layer/Group ให้ตรงกับสถานะก่อนรัน
            setFrameContainerVisibility(frameContainer, state.frameVisible);
        } catch (visibilityError) {
            errors.push("Frame container: " + visibilityError.message);
        }
        for (var i = 0; i < state.borderLayers.length; i++) {
            try {
                state.borderLayers[i].layer.visible = state.borderLayers[i].visible;
            } catch (borderError) {
                errors.push("Border: " + borderError.message);
            }
        }
        for (var j = 0; j < state.frameItems.length; j++) {
            try {
                setFrameContainerVisibility(state.frameItems[j].item, state.frameItems[j].visible);
            } catch (frameError) {
                errors.push("Frame name: " + frameError.message);
            }
        }
        for (var k = state.h016VisibleLayers.length - 1; k >= 0; k--) {
            try {
                state.h016VisibleLayers[k].layer.visible = state.h016VisibleLayers[k].visible;
            } catch (h016Error) {
                errors.push("H016 layer: " + h016Error.message);
            }
        }
        try {
            // กลับไปเลือก Artboard ที่ผู้ใช้เลือกไว้ก่อนส่งออก
            doc.artboards.setActiveArtboardIndex(state.activeArtboardIndex);
        } catch (activeArtboardError) {
            errors.push("Active artboard: " + activeArtboardError.message);
        }
        if (state.viewFitApplied) {
            for (var v = 0; v < state.viewStates.length; v++) {
                var viewState = state.viewStates[v];
                try {
                    viewState.view.zoom = viewState.zoom;
                } catch (zoomError) {
                    errors.push("View zoom[" + v + "]: " + zoomError.message);
                }
                try {
                    viewState.view.centerPoint = [viewState.center[0], viewState.center[1]];
                } catch (centerError) {
                    errors.push("View center[" + v + "]: " + centerError.message);
                }
            }
        }
        try {
            // ให้หน้าจอ Illustrator แสดงสถานะหลังคืนค่า
            if (state.redrawEnabled || state.viewFitApplied) {
                app.redraw();
            }
        } catch (redrawError) {
            errors.push("Redraw: " + redrawError.message);
        }
        return errors;
    }

    function isNameTextFrame(textFrame) {
        var item = textFrame.parent;
        while (item && (item.typename === "GroupItem" || item.typename === "Layer")) {
            if (item.name === "Name" || item.name === "NAME") {
                return true;
            }
            item = item.parent;
        }
        return false;
    }

    function isVisibleTextFrame(textFrame) {
        var item = textFrame;
        while (item && (item.typename === "TextFrame" || item.typename === "GroupItem" ||
                item.typename === "Layer")) {
            if (item.typename === "Layer" ? !item.visible : item.hidden) {
                return false;
            }
            item = item.parent;
        }
        return true;
    }

    function rotateLiveText(textFrame) {
        var ancestors = [];
        var item = textFrame;
        while (item && (item.typename === "TextFrame" || item.typename === "GroupItem" ||
                item.typename === "Layer")) {
            ancestors.push(item);
            item = item.parent;
        }
        var unlocked = [];
        var rotated = false;
        var refreshError = null;
        var restoreErrors = [];
        try {
            // Unlock parents first so the TextFrame itself can be transformed.
            for (var i = ancestors.length - 1; i >= 0; i--) {
                if (ancestors[i].locked) {
                    unlocked.push(ancestors[i]);
                    ancestors[i].locked = false;
                }
            }
            try {
                textFrame.rotate(180, true, false, false, false);
                rotated = true;
            } finally {
                if (rotated) {
                    textFrame.rotate(-180, true, false, false, false);
                }
            }
        } catch (error) {
            refreshError = error;
        } finally {
            // Restore only locks that were present before this TextFrame.
            for (var j = unlocked.length - 1; j >= 0; j--) {
                try {
                    unlocked[j].locked = true;
                } catch (restoreError) {
                    restoreErrors.push(String(restoreError.message || restoreError));
                }
            }
        }
        if (restoreErrors.length > 0) {
            throw new Error((refreshError ? String(refreshError.message || refreshError) + " | " : "") +
                "คืนสถานะล็อกข้อความไม่สำเร็จ: " + restoreErrors.join(" | "));
        }
        if (refreshError) {
            if (!rotated && /target layer cannot be modified/i.test(
                    String(refreshError.message || refreshError))) {
                return false;
            }
            throw refreshError;
        }
        return true;
    }

    function shouldRefreshLiveText(sku) {
        return matchesSkuPrefix(sku, CONFIG.textRefreshSkuPrefixes);
    }

    function matchesSkuPrefix(sku, prefixes) {
        var name = String(sku || "").toUpperCase();
        for (var i = 0; i < prefixes.length; i++) {
            var prefix = String(prefixes[i] || "").replace(/^\s+|\s+$/g, "").toUpperCase();
            if (prefix && (name === prefix || name.indexOf(prefix + "-") === 0)) {
                return true;
            }
        }
        return false;
    }

    function refreshLiveText(doc, redrawEnabled) {
        // Refresh live text only inside a Name/NAME layer or group.
        var textFrames = doc.textFrames;
        var skipped = 0;
        for (var i = 0; i < textFrames.length; i++) {
            var textFrame = textFrames[i];
            if (!isNameTextFrame(textFrame)) {
                continue;
            }
            if (!isVisibleTextFrame(textFrame) || !rotateLiveText(textFrame)) {
                skipped++;
            }
        }
        if (redrawEnabled) {
            app.redraw();
        }
        return skipped;
    }

    // ส่งออกทีละกรอบ โดยเก็บสถานะเอกสารและคืนค่าผ่าน finally เสมอเมื่อเริ่มเปลี่ยนสถานะ
    function exportFrames(doc, frameContainer, frames, folder, date, sku, log, updateStatus) {
        var stepStarted = beginFilenameStep("SNAPSHOT_EXPORT_STATE");
        var artboard = doc.artboards[CONFIG.exportArtboardIndex];
        // เก็บค่าก่อนแก้เอกสาร เพื่อใช้ทั้งเมื่อส่งออกสำเร็จและเมื่อเกิดข้อผิดพลาด
        var state = {
            bounds: copyBounds(artboard.artboardRect),
            frameVisible: getFrameContainerVisibility(frameContainer),
            activeArtboardIndex: doc.artboards.getActiveArtboardIndex(),
            redrawEnabled: matchesSkuPrefix(sku, CONFIG.redrawSkuPrefixes),
            viewStates: CONFIG.fitArtboardBeforeExport ? captureExportViews(doc) : [],
            viewFitApplied: false,
            borderLayers: [],
            frameItems: [],
            h016VisibleLayers: []
        };
        collectBorderLayers(doc.layers, state.borderLayers);
        for (var layerIndex = 0; layerIndex < doc.layers.length; layerIndex++) {
            collectFrameNamedItems(doc.layers[layerIndex], frameContainer, state.frameItems);
        }
        if (/^H016(?:-|$)/i.test(sku)) {
            collectH016VisibleLayers(doc.layers, state.h016VisibleLayers);
        }
        endFilenameStep("SNAPSHOT_EXPORT_STATE", stepStarted,
            "BorderLayers=" + state.borderLayers.length + " | FrameItems=" + state.frameItems.length);
        var options = createExportOptions();
        var exportError = null;
        var restoreErrors = [];

        try {
            // JPEG clipping uses the active artboard. Always select the board
            // whose bounds we resize, then restore the user's selection.
            // การตัดขอบ JPG อิง Artboard ที่ active จึงต้องเลือกตัวเดียวกับที่ปรับขอบเขต
            stepStarted = beginFilenameStep("SELECT_EXPORT_ARTBOARD");
            doc.artboards.setActiveArtboardIndex(CONFIG.exportArtboardIndex);
            endFilenameStep("SELECT_EXPORT_ARTBOARD", stepStarted);
            if (CONFIG.fitArtboardBeforeExport) {
                stepStarted = beginFilenameStep("FIT_ARTBOARD_IN_WINDOW");
                updateStatus("Fit Artboard in Window...");
                doc.activate();
                // Mark before the command: even a partially failed fit must restore the view.
                state.viewFitApplied = true;
                app.executeMenuCommand("fitin");
                app.redraw();
                appendLog(log, "VIEW | Fit Artboard in Window | Artboard=" + CONFIG.exportArtboardIndex);
                endFilenameStep("FIT_ARTBOARD_IN_WINDOW", stepStarted);
            }
            stepStarted = beginFilenameStep("REFRESH_LIVE_TEXT");
            if (shouldRefreshLiveText(sku)) {
                var skippedText = refreshLiveText(doc, state.redrawEnabled);
                appendLog(log, "TEXT REFRESH | SKU=" + sku + " | Status=ENABLED");
                if (skippedText > 0) {
                    appendLog(log, "WARNING | Skipped Name/NAME live text refresh for " + skippedText +
                        " hidden or unmodifiable TextFrame(s)");
                }
                endFilenameStep("REFRESH_LIVE_TEXT", stepStarted,
                    "Status=ENABLED | SkippedText=" + skippedText);
            } else {
                appendLog(log, "TEXT REFRESH | SKU=" + sku + " | Status=SKIPPED");
                endFilenameStep("REFRESH_LIVE_TEXT", stepStarted, "Status=SKIPPED");
            }
            // ซ่อน Layer หรือ Group กรอบ เพื่อไม่ให้เส้นกรอบติดไปในภาพที่ส่งออก
            stepStarted = beginFilenameStep("HIDE_EXPORT_LAYERS");
            setFrameContainerVisibility(frameContainer, false);
            for (var b = 0; b < state.borderLayers.length; b++) {
                state.borderLayers[b].layer.visible = false;
            }
            for (var f = state.frameItems.length - 1; f >= 0; f--) {
                setFrameContainerVisibility(state.frameItems[f].item, false);
            }
            for (var h = 0; h < state.h016VisibleLayers.length; h++) {
                state.h016VisibleLayers[h].layer.visible = true;
            }
            endFilenameStep("HIDE_EXPORT_LAYERS", stepStarted);
            for (var i = 0; i < frames.length; i++) {
                if (i === 0) {
                    stepStarted = beginFilenameStep("SHOW_FIRST_EXPORT_STATUS");
                }
                updateStatus("Exporting .jpg " + (i + 1) + "/" + frames.length);
                if (i === 0) {
                    endFilenameStep("SHOW_FIRST_EXPORT_STATUS", stepStarted);
                }
                var orderFolder = ensureOrderFolder(folder, frames[i].orderId);
                var outputFile = createOutputFile(orderFolder, date, sku, frames[i]);
                // ย้ายและปรับขนาด Artboard ให้พอดีกับกรอบก่อนส่งออกแต่ละภาพ
                artboard.artboardRect = frames[i].bounds;
                // Refresh Illustrator before rendering each frame for export.
                if (state.redrawEnabled) {
                    app.redraw();
                }
                doc.exportFile(outputFile, ExportType.JPEG, options);
                frames[i].outputFile = outputFile;
                log.exported++;
                // Record completion time after Illustrator has written this JPEG.
                appendLog(log, "EXPORTED | Frame[" + frames[i].frame +"]" + " | Work=" + frames[i].number +
                    " | OID: " + frames[i].orderId + "\n" +
                    " | Output File: " + outputFile.fsName + "\n" +
                    " | X=" + frames[i].bounds[0] + "\n" +
                    " | Y=" + frames[i].bounds[1] + "\n" +
                    " | Bounds=" + frames[i].bounds.join(","));
            }
        } catch (error) {
            exportError = new Error((typeof i === "number" && i < frames.length ?
                "Frame[" + frames[i].frame +"]" + " | Work=" + frames[i].number + " OID: " + frames[i].orderId + ": " : "") + error.message);
        } finally {
            restoreErrors = restoreDocumentState(doc, frameContainer, state);
        }

        // Preserve the export failure if cleanup also fails. Show success only
        // after restoration has completed without errors.
        // เก็บทั้งข้อผิดพลาดการส่งออกและการคืนสถานะ เพื่อไม่ให้ข้อมูลข้อผิดพลาดเดิมหายไป
        // จะแจ้งว่าสำเร็จได้ต่อเมื่อส่งออกและคืนสถานะครบโดยไม่มีข้อผิดพลาด
        var messages = [];
        if (exportError) {
            messages.push(exportError.message);
        }
        if (restoreErrors.length > 0) {
            messages.push("คืนสถานะเอกสารไม่ครบ:\n" + restoreErrors.join("\n"));
        }
        if (messages.length > 0) {
            throw new Error(messages.join("\n"));
        }
        exportMixedGroups(doc, frames, folder, date, sku, log, updateStatus);
    }

    function executeJob(doc, folder, log, job, info, updateStatus, currentDate) {
        var stepStarted = beginFilenameStep("FIND_FRAME_CONTAINER");
        var frameContainer = findFrameContainer(doc);
        if (!frameContainer) {
            throw new Error("ไม่พบ Layer หรือ Group ที่ชื่อ " + CONFIG.frameLayerNames.join(" หรือ ") + " ในไฟล์นี้");
        }
        endFilenameStep("FIND_FRAME_CONTAINER", stepStarted, "Container=" + frameContainer.name);

        stepStarted = beginFilenameStep("COLLECT_FRAMES");
        var frames = collectFrames(frameContainer);
        if (frames.length === 0) {
            throw new Error("ไม่พบ Rectangle ที่มี Height มากกว่า " + CONFIG.minFrameHeightCm +
                " cm สำหรับใช้เป็นกรอบใน '" + frameContainer.name + "'");
        }
        endFilenameStep("COLLECT_FRAMES", stepStarted, "Frames=" + frames.length);

        stepStarted = beginFilenameStep("VALIDATE_JOB");
        var sku = info.identifier;
        if (!sku) {
            throw new Error("\nไม่พบรหัส SKU จากชื่อเอกสารหรือ Variable FN\nตัวอย่าง N012.eps, N017-01-S-01.eps, N017-24-MIX-01.eps หรือ PRE-FLX-0001-01.eps");
        }
        validateJobDate(info.date, currentDate, info.datePatternFound);
        endFilenameStep("VALIDATE_JOB", stepStarted, "SKU=" + sku + " | DATE=" + info.date);
        var totalFrames = frames.length;
        var skippedFrames = [];
        var warnings = [];
        stepStarted = beginFilenameStep("MATCH_FRAMES_AND_OID");
        frames = prepareExports(doc, frames, skippedFrames, warnings);
        endFilenameStep("MATCH_FRAMES_AND_OID", stepStarted,
            "Planned=" + frames.length + " | Skipped=" + skippedFrames.length);
        var skipped = totalFrames - frames.length;
        job.total = totalFrames;
        job.planned = frames.length;
        job.skipped = skipped;
        log.skipped += skipped;
        stepStarted = beginFilenameStep("WRITE_JOB_LOG");
        appendLog(log, "JOB INFO || Source: " + (info.metadataSource || "Document filename") +
            " | FN: " + info.filename + " | DATE: " + (info.date || "-") +
            " | SHOP: " + (info.shop || "-") +
            " | SKU: " + info.sku +
            (info.fileSequence ? " | " + info.fileSequence : "") +
            " || DPI=" + CONFIG.targetDPI + " | JPEG quality=" + CONFIG.jpegQuality +
            " | Frames=" + totalFrames + " | Planned=" + frames.length + " | Skipped=" + skipped);
        for (var w = 0; w < warnings.length; w++) {
            appendLog(log, "WARNING | " + warnings[w]);
        }
        for (var s = 0; s < skippedFrames.length; s++) {
            var entry = skippedFrames[s];
            appendLog(log, "SKIPPED | Frame[" + entry.frame +"]" + " | Work=" +
                (entry.number === undefined || entry.number === null ? "-" : entry.number) +
                " | Reason=" + entry.reason + "\n" +
                " | X=" + entry.bounds[0] + "\n" +
                " | Y=" + entry.bounds[1] + "\n" +
                " | Bounds=" + entry.bounds.join(","));
        }
        for (var o = 0; o < frames.length; o++) {
            if (frames[o].oidSource) {
                appendLog(log, "OID SOURCE | Frame[" + frames[o].frame + "] | Source=" +
                    frames[o].oidSource + " | Group=" + frames[o].workGroup + " | OID=" + frames[o].orderId);
            }
        }
        endFilenameStep("WRITE_JOB_LOG", stepStarted,
            "Warnings=" + warnings.length + " | Skipped=" + skippedFrames.length);
        if (frames.length > 0) {
            exportFrames(doc, frameContainer, frames, folder, info.date, sku, log, updateStatus);
        } else {
            startupLog("FILENAME | DONE | Planned=0");
        }
        return frames.length > 0 ? "SUCCESS" : "ALL_SKIPPED";
    }

    function ensureLogFolder(folder) {
        var logsFolder = new Folder(folder.fsName + "/logs");
        if (!logsFolder.exists && !logsFolder.create()) {
            throw new Error("สร้าง Folder logs ไม่สำเร็จ: " + logsFolder.fsName + " " + logsFolder.error);
        }
        if (!logsFolder.exists) {
            throw new Error("ไม่พบ Folder logs: " + logsFolder.fsName);
        }
        var sessionsFolder = new Folder(logsFolder.fsName + "/sessions");
        if (!sessionsFolder.exists && !sessionsFolder.create()) {
            throw new Error("สร้าง Folder sessions ไม่สำเร็จ: " + sessionsFolder.fsName + " " + sessionsFolder.error);
        }
        if (!sessionsFolder.exists) {
            throw new Error("ไม่พบ Folder sessions: " + sessionsFolder.fsName);
        }
        return sessionsFolder;
    }

    function createLogFile(folder, prefix) {
        var started = new Date();
        var stem = folder + "/" + prefix + formatDateTime(started, true);
        return new File(stem + ".log");
    }

    function createLog(folder, mode) {
        var logFolder = ensureLogFolder(folder);
        var log = { file: createLogFile(logFolder, "AutoCapture_Log_"), exported: 0, skipped: 0, failed: false };
        log.file.encoding = "UTF-8";
        // A second run in the same second starts a fresh log at the same path.
        if (!log.file.open("w")) {
            throw new Error("สร้าง log ไม่สำเร็จ: " + log.file.fsName + " " + log.file.error);
        }
        if (!log.file.close()) {
            throw new Error("ปิด log ไม่สำเร็จ: " + log.file.fsName + " " + log.file.error);
        }
        appendLog(log, "START | " + CONFIG.uiTitle + " Version " + CONFIG.uiVersion +
            " | [Mode] " + mode + " | Output=" + folder.fsName +
            " | Times use the computer's local timezone");
        return log;
    }

    function collectEpsFiles(folder, result) {
        var entries = folder.getFiles();
        for (var i = 0; i < entries.length; i++) {
            if (entries[i] instanceof Folder) {
                collectEpsFiles(entries[i], result);
            } else if (entries[i] instanceof File && /\.eps$/i.test(entries[i].name)) {
                result.push(entries[i]);
            }
        }
    }

    function sortFilesByPath(files) {
        files.sort(function (a, b) {
            var left = String(a.fsName).toLowerCase();
            var right = String(b.fsName).toLowerCase();
            return left < right ? -1 : (left > right ? 1 : 0);
        });
    }

    function normalizeBatchFilename(value) {
        return String(value).replace(/^\s+|\s+$/g, "").replace(/\\/g, "/")
            .replace(/\.eps$/i, "").toLowerCase();
    }

    function findBatchBoundary(files, input, useLast, folder) {
        var sku = String(input).replace(/^\s+|\s+$/g, "").toLowerCase();
        if (!sku) {
            return { index: -1, error: "" };
        }
        var filename = normalizeBatchFilename(input);
        var hasPath = /[\\\/]/.test(sku);
        var relativePath = normalizeBatchFilename(String(folder.fsName).replace(/[\\\/]$/, "") + "/" + sku);
        var fileIndex = -1;
        // Resolve filenames before SKU so a full filename selects one exact file.
        for (var f = 0; f < files.length; f++) {
            var path = normalizeBatchFilename(files[f].fsName);
            var name = normalizeBatchFilename(String(files[f].fsName).replace(/^.*[\\\/]/, ""));
            if ((hasPath && (path === filename || path === relativePath)) ||
                    (!hasPath && name === filename)) {
                if (fileIndex >= 0) {
                    return { index: -1, error: "!!! ERROR !!! ชื่อไฟล์ EPS ซ้ำ: " + input +
                        " กรุณาระบุ path จาก Folder ต้นทางหรือ full path" };
                }
                fileIndex = f;
            }
        }
        if (fileIndex >= 0) { return { index: fileIndex, error: "" }; }
        // An explicit filename/path must not silently fall back to SKU matching.
        if (hasPath || /\.eps$/i.test(sku)) {
            return { index: -1, error: "!!! ERROR !!! ไม่พบไฟล์ EPS: " + input };
        }
        var index = -1;
        for (var i = 0; i < files.length; i++) {
            var identifier = getSku(files[i].name);
            if (identifier && parseSkuForLog(identifier).sku.toLowerCase() === sku) {
                if (!useLast) { return { index: i, error: "" }; }
                index = i;
            }
        }
        return { index: index, error: index < 0 ? "!!! ERROR !!! ไม่พบ SKU หรือชื่อไฟล์ EPS: " + input : "" };
    }

    function getBatchFileSelection(folder, startSku, endSku) {
        var files = [];
        collectEpsFiles(folder, files);
        sortFilesByPath(files);
        var start = findBatchBoundary(files, startSku, false, folder);
        var end = findBatchBoundary(files, endSku, true, folder);
        var error = start.error || end.error;
        if (!error && start.index >= 0 && end.index >= 0 && start.index > end.index) {
            error = "START อยู่หลัง END ตามลำดับ path";
        }
        var selected = [];
        var first = -1;
        var last = -1;
        if (!error) {
            first = start.index < 0 ? 0 : start.index;
            last = end.index < 0 ? files.length - 1 : end.index;
            for (var i = first; i <= last; i++) {
                selected.push(files[i]);
            }
        }
        return { files: selected, allFiles: files, total: files.length,
            first: first, last: last, error: error };
    }

    function getBatchFileKey(file) {
        return "$" + String(file.fsName).replace(/\\/g, "/").toLowerCase();
    }

    function getBatchChecks(batch) {
        var checks = {};
        for (var i = 0; i < batch.files.length; i++) {
            checks[getBatchFileKey(batch.files[i])] = true;
        }
        return checks;
    }

    function applyBatchChecks(batch, checks) {
        var selected = [];
        for (var i = 0; i < batch.allFiles.length; i++) {
            if (checks[getBatchFileKey(batch.allFiles[i])] === true) {
                selected.push(batch.allFiles[i]);
            }
        }
        return { files: selected, allFiles: batch.allFiles, total: batch.total,
            first: -1, last: -1, error: batch.error || "" };
    }

    function appendEpsPreviewRows(node, depth, collapsed, rows) {
        rows.push({ node: node, depth: depth });
        if (!node.isFolder || collapsed[node.key] === true) { return; }
        for (var i = 0; i < node.children.length; i++) {
            appendEpsPreviewRows(node.children[i], depth + 1, collapsed, rows);
        }
    }

    function getEpsPreviewRows(folder, batch, collapsed) {
        var pathParts = String(folder.fsName).replace(/\\/g, "/").replace(/\/+$/, "").split("/");
        var rootName = pathParts.slice(-2).join("/") || folder.name || folder.fsName;
        var root = { name: rootName, key: "$", isFolder: true, children: [] };
        for (var i = 0; i < batch.allFiles.length; i++) {
            var relative = String(batch.allFiles[i].fsName).substring(String(folder.fsName).length);
            var parts = relative.replace(/^[\\\/]+/, "").split(/[\\\/]/);
            var parent = root;
            for (var p = 0; p < parts.length - 1; p++) {
                var childFolder = null;
                for (var j = 0; j < parent.children.length; j++) {
                    if (parent.children[j].isFolder && parent.children[j].name === parts[p]) {
                        childFolder = parent.children[j];
                        break;
                    }
                }
                if (!childFolder) {
                    childFolder = { name: parts[p], key: parent.key + "/" + parts[p],
                        isFolder: true, children: [] };
                    parent.children.push(childFolder);
                }
                parent = childFolder;
            }
            parent.children.push({ name: parts[parts.length - 1], isFolder: false,
                file: batch.allFiles[i] });
        }
        var rows = [];
        appendEpsPreviewRows(root, 0, collapsed, rows);
        return rows;
    }

    function populateEpsPreviewTree(tree, rows, checks, collapsed) {
        var parents = [tree];
        var folders = [];
        var files = [];
        for (var i = 0; i < rows.length; i++) {
            var node = rows[i].node;
            var text = node.isFolder ? node.name + "/" :
                (checks[getBatchFileKey(node.file)] === true ? "[x] " : "[ ] ") + node.name;
            var item = parents[rows[i].depth].add(node.isFolder ? "node" : "item", text);
            item.previewNode = node;
            if (node.isFolder) {
                parents[rows[i].depth + 1] = item;
                folders.push(item);
            } else {
                files.push(item);
            }
        }
        // Restore parents last so a collapsed parent stays collapsed.
        for (var f = folders.length - 1; f >= 0; f--) {
            folders[f].expanded = collapsed[folders[f].previewNode.key] !== true;
        }
        return files;
    }

    function getDocumentPath(doc) {
        try {
            return String(doc.fullName.fsName).toLowerCase();
        } catch (error) {
            return "";
        }
    }

    function findOpenDocument(file) {
        var path = String(file.fsName).toLowerCase();
        for (var i = 0; i < app.documents.length; i++) {
            if (getDocumentPath(app.documents[i]) === path) {
                return app.documents[i];
            }
        }
        return null;
    }

    function setUiError(label, message) {
        label.text = message;
        try {
            label.graphics.foregroundColor = label.graphics.newPen(label.graphics.PenType.SOLID_COLOR,
                [0.8, 0, 0], 1);
        } catch (colorError) {}
    }

    function ensureOutputFolder(selectedFolder) {
        var destination = selectedFolder;
        if (CONFIG.outputFolderName && String(selectedFolder.name) !== CONFIG.outputFolderName) {
            destination = new Folder(selectedFolder.fsName + "/" + CONFIG.outputFolderName);
            if (!destination.exists && !destination.create()) {
                throw new Error("สร้าง Folder ปลายทางไม่สำเร็จ: " + destination.fsName + " " + destination.error);
            }
        }
        if (!destination.exists) {
            throw new Error("Folder ปลายทางไม่มีอยู่จริง: " + destination.fsName);
        }
        return destination;
    }


    function showCaptureDialog() {
        startupLog("02 Before creating dialog");
        var dialog = new Window("dialog", CONFIG.uiTitle + " v" + CONFIG.uiVersion);
        startupLog("03 Dialog created");
        dialog.orientation = "column";
        dialog.alignChildren = "fill";

        var modePanel = dialog.add("panel", undefined, "Mode Selection");
        modePanel.orientation = "column";
        modePanel.alignChildren = "left";
        var openMode = modePanel.add("radiobutton", undefined, "Single Mode: ใช้งานกับไฟล์ที่กำลังเปิด");
        var batchMode = modePanel.add("radiobutton", undefined, "Batch Mode: ใช้งานกับหลายไฟล์ => เลือก Folder ต้นทาง");
        startupLog("04 Before checking open documents");
        var hasOpenDocument = app.documents.length > 0;
        startupLog("05 After checking open documents; present=" + hasOpenDocument);
        openMode.value = hasOpenDocument;
        batchMode.value = !openMode.value;
        openMode.enabled = hasOpenDocument;

        var sourcePanel = dialog.add("panel", undefined, "Folder ต้นทาง");
        sourcePanel.orientation = "column";
        sourcePanel.alignChildren = "fill";
        var sourcePathGroup = sourcePanel.add("group");
        sourcePathGroup.orientation = "row";
        sourcePathGroup.alignChildren = ["fill", "center"];
        var sourcePath = sourcePathGroup.add("edittext", undefined, "");
        sourcePath.preferredSize.width = CONFIG.uiWidth;
        var sourceBrowse = sourcePathGroup.add("button", undefined, "Browse...");
        var sourceSelection = sourcePanel.add("group");
        sourceSelection.orientation = "row";
        var selectAll = sourceSelection.add("radiobutton", undefined, "ไฟล์ทั้งหมด");
        var selectSome = sourceSelection.add("radiobutton", undefined, "กรอกช่วงไฟล์...");
        var selectManual = sourceSelection.add("radiobutton", undefined, "[ ] คลิกเลือกไฟล์...");
        selectAll.value = true;
        selectSome.value = false;

        var rangePanel = dialog.add("panel", undefined, "โปรดระบุ: `SKU` หรือ `ชื่อไฟล์ EPS` (กรอกเพียงแบบใดแบบหนึ่ง)");
        // var rangePanel = dialog.add("panel", undefined, "");
        rangePanel.orientation = "row";
        rangePanel.alignChildren = ["left", "center"];
        rangePanel.add("statictext", undefined, "START: ");
        var startSku = rangePanel.add("edittext", undefined, "");
        startSku.preferredSize.width = 190;
        startSku.helpTip = "SKU หรือชื่อไฟล์ EPS; ถ้าชื่อซ้ำให้ระบุ path จาก Folder ต้นทางหรือ full path";
        rangePanel.add("statictext", undefined, "END: ");
        var endSku = rangePanel.add("edittext", undefined, "");
        endSku.preferredSize.width = 190;
        endSku.helpTip = startSku.helpTip;
        var fileCount = dialog.add("statictext", undefined, "จำนวน EPS ที่พบ: - | จำนวนที่ถูกเลือก: -");
        fileCount.characters = 80;
        var fileListPanel = dialog.add("panel", undefined, "Preview EPS — คลิกเลือกไฟล์ที่จะส่งออก");
        fileListPanel.orientation = "column";
        fileListPanel.alignChildren = "fill";
        var previewButtons = fileListPanel.add("group");
        var checkAllButton = previewButtons.add("button", undefined, "เลือกทั้งหมด");
        var uncheckAllButton = previewButtons.add("button", undefined, "ไม่เลือกทั้งหมด");
        // Native TreeView owns wheel scrolling; ScriptUI groups expose no wheel event.
        var previewTree = fileListPanel.add("treeview", undefined, []);
        var previewRowCount = Math.max(1, Math.floor(CONFIG.previewVisibleRows));
        previewTree.preferredSize = [CONFIG.uiWidth + 80, previewRowCount * 26];
        previewTree.helpTip = "หมุนล้อเมาส์เพื่อเลื่อน; คลิก EPS เพื่อเลือก/ไม่เลือก [x]/[ ]";
        var previewBatch = null;
        var previewFolder = null;
        var previewSource = "";
        var batchChecks = {};
        var collapsedFolders = {};
        var previewRendering = false;
        var previewFileItems = [];

        var destinationPanel = dialog.add("panel", undefined, "Folder ปลายทาง (Output และ Log)");
        destinationPanel.orientation = "row";
        destinationPanel.alignChildren = ["fill", "center"];
        var destinationPath = destinationPanel.add("edittext", undefined, "");
        destinationPath.preferredSize.width = CONFIG.uiWidth;
        var destinationBrowse = destinationPanel.add("button", undefined, "Browse...");

        var status = dialog.add("statictext", undefined, "*** กรุณาระบุ <Folder ปลายทาง> ก่อนเริ่มทำงาน ***");
        status.characters = 80;
        var diagnostic = dialog.add("panel", undefined, "STATUS - Diagnostic");
        diagnostic.orientation = "column";
        diagnostic.alignChildren = "left";
        var jobLabel = diagnostic.add("statictext", undefined, "Job: -");
        jobLabel.characters = 20;
        var fnLabel = diagnostic.add("statictext", undefined, "FN: -");
        fnLabel.characters = 70;
        var metadataRow = diagnostic.add("group");
        metadataRow.orientation = "row";
        var dateLabel = metadataRow.add("statictext", undefined, "DATE: -");
        dateLabel.preferredSize.width = 110;
        var shopLabel = metadataRow.add("statictext", undefined, "SHOP: -");
        shopLabel.preferredSize.width = 170;
        var skuLabel = metadataRow.add("statictext", undefined, "SKU: -");
        skuLabel.preferredSize.width = 250;
        var numberLabel = diagnostic.add("statictext", undefined, "No.: -");
        numberLabel.preferredSize.width = CONFIG.uiWidth + 80;
        var stepLabel = diagnostic.add("statictext", undefined, "Current Step: WAITING ...");
        stepLabel.preferredSize.width = CONFIG.uiWidth + 80;
        var buttons = dialog.add("group");
        buttons.alignment = "right";
        var startButton = buttons.add("button", undefined, "START");
        var cancelButton = buttons.add("button", undefined, "Cancel", { name: "cancel" });

        var currentInfo = null;
        var currentJob = "-";
        var dialogShown = false;
        function showDiagnostic(info, jobName, step) {
            currentInfo = info;
            currentJob = jobName;
            var sku = info && info.identifier ? info.sku : "";
            var sequence = info && info.fileSequence ? " - " + info.fileSequence : "";
            jobLabel.text = "Job: " + (jobName || "-");
            fnLabel.text = "FN: " + (info && info.filename ? info.filename : "-");
            dateLabel.text = "DATE: " + (info && info.date ? info.date : "-");
            shopLabel.text = "SHOP: " + (info && info.shop ? info.shop : "-");
            skuLabel.text = "SKU: " + (sku || "-");
            numberLabel.text = "No.: " + (sku ? sku + sequence : "-");
            stepLabel.text = "Current Step: " + step;
            if (dialogShown) {
                startupLog("UI | Before dialog.update; step=" + step);
                try { dialog.update(); } catch (updateError) {}
                startupLog("UI | After dialog.update; step=" + step);
            }
        }

        function updateMode() {
            startupLog("MODE | Before setting panels");
            sourcePanel.enabled = batchMode.value;
            rangePanel.enabled = batchMode.value && selectSome.value;
            fileListPanel.enabled = batchMode.value;
            startupLog("MODE | Before updating file count");
            updateFileCount();
            startupLog("MODE | Before updating diagnostic");
            showDiagnostic(null,
                openMode.value && hasOpenDocument ? "1/1" : "-", "รอเริ่มงาน");
            startupLog("MODE | After updating diagnostic");
        }
        function updatePreviewCounts() {
            checkAllButton.enabled = previewBatch !== null;
            uncheckAllButton.enabled = previewBatch !== null;
            if (previewBatch) {
                fileCount.text = "จำนวน EPS ที่พบ: " + previewBatch.total + " | จำนวนที่ถูกเลือก: " +
                    (previewBatch.error ? "- (" + previewBatch.error + ")" : previewBatch.files.length);
            }
            startButton.text = batchMode.value ? "START (" +
                (previewBatch && !previewBatch.error ? previewBatch.files.length : 0) + "x)" : "START";
            // Flush changed marks/counts without rebuilding the native tree or moving focus.
            // Updating the dialog can dispatch events; suppress selection callbacks during it.
            if (dialogShown && !previewRendering) {
                previewRendering = true;
                try {
                    dialog.update();
                } catch (previewUpdateError) {
                    startupLog("UI | WARN | Preview update failed: " + previewUpdateError.message);
                } finally {
                    previewRendering = false;
                }
            }
        }
        function updatePreviewChecks() {
            for (var i = 0; i < previewFileItems.length; i++) {
                var item = previewFileItems[i];
                item.text = (batchChecks[getBatchFileKey(item.previewNode.file)] === true ? "[x] " : "[ ] ") +
                    item.previewNode.name;
            }
            updatePreviewCounts();
        }
        function refreshPreview() {
            previewRendering = true;
            try {
                previewTree.removeAll();
                previewFileItems = [];
                if (previewBatch && previewFolder) {
                    // Keep collapsed descendants in the native tree so expansion needs no rebuild.
                    var rows = getEpsPreviewRows(previewFolder, previewBatch, {});
                    previewFileItems = populateEpsPreviewTree(previewTree, rows, batchChecks, collapsedFolders);
                }
            } finally {
                previewRendering = false;
            }
            updatePreviewCounts();
        }
        previewTree.onChange = function () {
            if (previewRendering || !fileListPanel.enabled) { return; }
            var item = previewTree.selection;
            if (!item || !item.previewNode || item.previewNode.isFolder || !previewBatch || previewBatch.error) { return; }
            var key = getBatchFileKey(item.previewNode.file);
            batchChecks[key] = batchChecks[key] !== true;
            selectAll.value = false;
            selectSome.value = false;
            selectManual.value = true;
            rangePanel.enabled = false;
            previewBatch = applyBatchChecks(previewBatch, batchChecks);
            // Clear only the highlight, allowing another click on the same EPS to toggle it.
            // Do not rebuild the tree here: native scroll position must survive each toggle.
            previewRendering = true;
            try { previewTree.selection = null; } finally { previewRendering = false; }
            updatePreviewChecks();
        };
        previewTree.onExpand = function (item) {
            if (!previewRendering && item.previewNode) { collapsedFolders[item.previewNode.key] = false; }
        };
        previewTree.onCollapse = function (item) {
            if (!previewRendering && item.previewNode) { collapsedFolders[item.previewNode.key] = true; }
        };
        previewTree.addEventListener("mouseover", function () {
            if (batchMode.value && fileListPanel.enabled && !previewTree.active) {
                previewTree.active = true;
            }
        });
        function selectPreviewFiles(checked) {
            if (!previewBatch) { return; }
            batchChecks = checked ? getBatchChecks({ files: previewBatch.allFiles }) : {};
            selectAll.value = false;
            selectSome.value = false;
            selectManual.value = true;
            rangePanel.enabled = false;
            previewBatch.error = "";
            previewBatch = applyBatchChecks(previewBatch, batchChecks);
            // Bulk item.text edits can leave native TreeView labels stale in Illustrator.
            // Recreate labels from the final checks; preserve expansion state via collapsedFolders.
            refreshPreview();
        }
        checkAllButton.onClick = function () { selectPreviewFiles(true); };
        uncheckAllButton.onClick = function () { selectPreviewFiles(false); };
        function updateFileCount() {
            previewBatch = null;
            previewFolder = null;
            if (!batchMode.value || !sourcePath.text) {
                fileCount.text = "จำนวน EPS ที่พบ: - | จำนวนที่ถูกเลือก: -";
                refreshPreview();
                return null;
            }
            var folder = new Folder(sourcePath.text);
            if (!folder.exists) {
                fileCount.text = "จำนวน EPS ที่พบ: - | Folder ต้นทางไม่ถูกต้อง";
                refreshPreview();
                return null;
            }
            try {
                var sourceKey = getBatchFileKey(folder);
                if (previewSource !== sourceKey) {
                    previewSource = sourceKey;
                    batchChecks = {};
                    collapsedFolders = {};
                    selectAll.value = true;
                    selectSome.value = false;
                    selectManual.value = false;
                    rangePanel.enabled = false;
                }
                var batch = getBatchFileSelection(folder,
                    selectSome.value ? startSku.text : "", selectSome.value ? endSku.text : "");
                if (selectManual.value) {
                    batch = applyBatchChecks(batch, batchChecks);
                } else {
                    batchChecks = getBatchChecks(batch);
                }
                previewBatch = batch;
                previewFolder = folder;
                refreshPreview();
                return batch;
            } catch (scanError) {
                fileCount.text = "ค้นหา EPS ไม่สำเร็จ: " + scanError.message;
                refreshPreview();
                return { error: scanError.message };
            }
        }
        openMode.onClick = updateMode;
        batchMode.onClick = updateMode;
        function updateSourceSelection() {
            rangePanel.enabled = batchMode.value && selectSome.value;
            updateFileCount();
        }
        selectAll.onClick = updateSourceSelection;
        selectSome.onClick = updateSourceSelection;
        selectManual.onClick = updateSourceSelection;
        sourcePath.onChange = updateFileCount;
        startSku.onChange = updateFileCount;
        endSku.onChange = updateFileCount;
        startupLog("06 Before initial mode update");
        updateMode();
        startupLog("07 After initial mode update");

        sourceBrowse.onClick = function () {
            var selected = Folder.selectDialog("เลือก Folder ที่ต้องการค้นหา EPS รวม Subfolder");
            if (selected) {
                sourcePath.text = selected.fsName;
                updateFileCount();
            }
        };
        destinationBrowse.onClick = function () {
            var initial = null;
            if (destinationPath.text) {
                initial = new Folder(destinationPath.text);
            } else if (app.documents.length > 0) {
                initial = getDefaultFolder(app.activeDocument);
            }
            var promptText = "เลือก Folder ปลายทางสำหรับ Output และ Log";
            var selected = initial && initial.exists ? initial.selectDlg(promptText) :
                Folder.selectDialog(promptText);
            if (selected) {
                destinationPath.text = selected.fsName;
            }
        };
        startButton.onClick = function () {
            var selectedDestination = new Folder(destinationPath.text);
            if (!destinationPath.text || !selectedDestination.exists) {
                setUiError(status, "กรุณาเลือก Folder ปลายทางที่มีอยู่จริง");
                return;
            }
            var source = null;
            var batchFiles = null;
            if (batchMode.value) {
                source = new Folder(sourcePath.text);
                if (!sourcePath.text || !source.exists) {
                    setUiError(status, "กรุณาเลือก Folder ต้นทางที่มีอยู่จริงสำหรับ Batch");
                    return;
                }
                batchFiles = updateFileCount();
                if (!batchFiles || batchFiles.error) {
                    setUiError(status, batchFiles ? batchFiles.error : "ค้นหา EPS ไม่สำเร็จ");
                    return;
                }
                if (batchFiles.files.length === 0) {
                    setUiError(status, "กรุณาเลือก EPS อย่างน้อย 1 ไฟล์ก่อนเริ่มงาน");
                    return;
                }
            } else if (app.documents.length === 0) {
                setUiError(status, "ไม่พบเอกสารที่เปิดอยู่ใน Illustrator");
                return;
            }
            var destination = null;
            try {
                destination = ensureOutputFolder(selectedDestination);
                ensureLogFolder(destination);
                setStartupLogFolders(destination);
            } catch (folderError) {
                setUiError(status, folderError.message);
                return;
            }
            var selection = {
                mode: batchMode.value ? "BATCH" : "ACTIVE_EPS",
                source: source,
                batchFiles: batchFiles,
                startSku: selectSome.value ? startSku.text : "",
                endSku: selectSome.value ? endSku.text : "",
                batchSelectionMode: selectManual.value ? "MANUAL" : (selectSome.value ? "RANGE" : "ALL"),
                destination: destination,
                document: batchMode.value ? null : app.activeDocument,
                updateStatus: showDiagnostic
            };
            startButton.enabled = false;
            cancelButton.enabled = false;
            sourcePanel.enabled = false;
            rangePanel.enabled = false;
            fileListPanel.enabled = false;
            destinationPanel.enabled = false;
            modePanel.enabled = false;
            try {
                var initialInfo = null;
                if (selection.document) {
                    startupLog("START | Before reading active document name");
                    var documentName = selection.document.name;
                    startupLog("START | After reading active document name; before parsing");
                    initialInfo = getDocumentInfo(documentName);
                    startupLog("START | After parsing active document name");
                }
                showDiagnostic(initialInfo, selection.document ? "1/1" : "-", "เริ่มประมวลผล");
                var summary = runSelection(selection);
                showDiagnostic(currentInfo, currentJob, "Job เสร็จสิ้น");
                status.text = "ส่งออกเสร็จสิ้น";
                alert(summary);
            } catch (error) {
                stepLabel.text = "Current Step: เกิดข้อผิดพลาด";
                setUiError(status, error.message);
                alert("เกิดข้อผิดพลาด: " + error.message);
            } finally {
                startButton.enabled = true;
                cancelButton.enabled = true;
                cancelButton.text = "Close";
                sourcePanel.enabled = batchMode.value;
                rangePanel.enabled = batchMode.value && selectSome.value;
                fileListPanel.enabled = batchMode.value;
                destinationPanel.enabled = true;
                modePanel.enabled = true;
                try { dialog.update(); } catch (updateError) {}
            }
        };
        cancelButton.onClick = function () { dialog.close(0); };
        startupLog("08 Before showing dialog");
        dialogShown = true;
        dialog.show();
        startupLog("09 Dialog closed");
    }

    function runSelectionWithLog(selection, log) {
        var files = [];
        var completed = 0;
        var failed = 0;
        var firstError = "";
        var fatalLogError = null;
        var originalDocument = app.documents.length > 0 ? app.activeDocument : null;

        if (selection.mode === "ACTIVE_EPS") {
            files.push(selection.document);
        } else {
            files = selection.batchFiles.files;
            appendLog(log, "DISCOVERED | Source=" + selection.source.fsName +
                " | EPS files=" + selection.batchFiles.total + " | Selected=" + files.length +
                " | Selection=" + selection.batchSelectionMode +
                " | START=" + (selection.startSku || "-") + " | END=" + (selection.endSku || "-"));
            if (files.length === 0) {
                failed = 1;
                firstError = "ไม่พบไฟล์ EPS ใน Folder หรือ Subfolder ที่เลือก";
                appendLog(log, "ERROR | " + firstError);
            }
        }

        for (var i = 0; i < files.length; i++) {
            var doc = null;
            var openedByScript = false;
            var sourceName = selection.mode === "ACTIVE_EPS" ? files[i].name : files[i].fsName;
            if (selection.mode === "ACTIVE_EPS") {
                try { sourceName = files[i].fullName.fsName; } catch (unsavedError) {}
            }
            var info = getDocumentInfo(files[i].name);
            var jobPosition = (i + 1) + "/" + files.length;
            var job = { total: 0, planned: 0, skipped: 0, exportedStart: log.exported };
            var jobStatus = "FAILED";
            try {
                selection.updateStatus(info, jobPosition, selection.mode === "ACTIVE_EPS" ? "Using active document..." : "Opening EPS...");
                appendLog(log,
                    "\n====================\n" +
                    " | JOB START | Source=" + sourceName+
                    "\n====================\n");
                if (selection.mode === "ACTIVE_EPS") {
                    doc = files[i];
                } else {
                    doc = findOpenDocument(files[i]);
                    if (!doc) {
                        doc = app.open(files[i]);
                        openedByScript = true;
                    } else {
                        doc.activate();
                    }
                }
                var jobDate = new Date();
                info = getJobInfo(doc, jobDate);
                startupLog("FILENAME | JOB START | FN=" + info.filename + " | Job=" + jobPosition);
                var filenameStepStarted = beginFilenameStep("SHOW_FILENAME_STATUS");
                selection.updateStatus(info, jobPosition, "Filename Generating...");
                endFilenameStep("SHOW_FILENAME_STATUS", filenameStepStarted);
                jobStatus = executeJob(doc, selection.destination, log, job, info, function (step) {
                    selection.updateStatus(info, jobPosition, step);
                }, jobDate);
                completed++;
                selection.updateStatus(info, jobPosition, "Export Success !");
            } catch (jobError) {
                if (log.failed) {
                    fatalLogError = jobError;
                } else {
                    failed++;
                    if (!firstError) {
                        firstError = sourceName + ": " + jobError.message;
                    }
                    try {
                        appendLog(log, "ERROR | Source=" + sourceName + " | " + jobError.message);
                    } catch (errorLogError) {
                        fatalLogError = errorLogError;
                    }
                }
            } finally {
                if (openedByScript && doc) {
                    try {
                        doc.close(SaveOptions.DONOTSAVECHANGES);
                    } catch (closeError) {
                        failed++;
                        if (!firstError) {
                            firstError = sourceName + ": ปิด EPS ไม่สำเร็จ: " + closeError.message;
                        }
                        if (!log.failed) {
                            try {
                                appendLog(log, "ERROR | Source=" + sourceName + " | Close failed: " + closeError.message);
                            } catch (closeLogError) {
                                fatalLogError = closeLogError;
                            }
                        }
                        jobStatus = "FAILED";
                    }
                }
            }
            if (fatalLogError || log.failed) {
                break;
            }
            try {
                appendLog(log,
                    "\n====================\n" +
                    " | JOB END | " +
                    "   Status=" + jobStatus + " | Source=" + sourceName +
                    " | Frames=" + job.total + " | Exported=" + (log.exported - job.exportedStart) +
                    " | Skipped=" + job.skipped + " | Not exported=" +
                    (job.planned - (log.exported - job.exportedStart))+
                    "\n====================\n");
            } catch (jobLogError) {
                fatalLogError = jobLogError;
                break;
            }
        }

        if (originalDocument) {
            try {
                originalDocument.activate();
            } catch (activateError) {
                failed++;
                if (!firstError) {
                    firstError = "คืนเอกสารเดิมไม่สำเร็จ: " + activateError.message;
                }
                if (!log.failed) {
                    appendLog(log, "ERROR | Restore active document: " + activateError.message);
                }
            }
        }
        if (fatalLogError) {
            throw fatalLogError;
        }
        appendLog(log, "END | Status=" + (failed > 0 ? "FAILED" : "SUCCESS") +
            " | Jobs=" + files.length + " | Completed=" + completed + " | Failed=" + failed +
            " | Exported=" + log.exported + " | Skipped=" + log.skipped);

        if (failed > 0) {
            throw new Error("พบข้อผิดพลาด " + failed + " รายการ\n" + firstError + "\nLog: " + log.file.fsName);
        }
        return "Export เสร็จสิ้น\nJobs: " + completed + "\nJPG: " + log.exported + "\nข้าม: " + log.skipped +
            "\nปลายทาง: " + selection.destination.fsName + "\nLog: " + log.file.fsName;
    }

    function runSelection(selection) {
        var log = createLog(selection.destination, selection.mode);
        try {
            return runSelectionWithLog(selection, log);
        } catch (error) {
            var message = error.message;
            if (!log.failed) {
                try {
                    appendLog(log, "ALERT ERROR | " + message);
                } catch (logError) {
                    message += "\nเขียน log เพิ่มเติมไม่สำเร็จ: " + logError.message;
                }
            }
            if (message.indexOf(log.file.fsName) < 0) {
                message += "\nLog: " + log.file.fsName;
            }
            throw new Error(message);
        }
    }

    // Destination is selected before processing so runtime errors can refer to
    // the single UTF-8 log for this run.
    try {
        showCaptureDialog();
    } catch (error) {
        startupLog("ERROR | " + error.message);
        alert("เกิดข้อผิดพลาด: " + error.message);
    }
}());
