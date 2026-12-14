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
    // Buffer events if the configured debug folder cannot be written immediately.
    var startupLogFile = null;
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
            " | ElapsedMs=" + (new Date().getTime() - started) +
            (detail ? " | " + detail : ""));
    }

    function flushStartupLog() {
        if (!startupLogFile || startupLogLines.length === 0) { return; }
        try {
            var file = startupLogFile;
            file.encoding = "UTF-8";
            if (file.open("a")) {
                while (startupLogLines.length > 0) {
                    if (!file.writeln(startupLogLines[0])) { break; }
                    startupLogLines.shift();
                }
                file.close();
            }
        } catch (logError) {}
    }

    function setStartupLogFolder(path) {
        try {
            var debugFolder = new Folder(path);
            if (!debugFolder.exists && !debugFolder.create()) { return; }
            startupLogFile = new File(debugFolder.fsName + "/AutoCapture_Debug_" +
                formatDateTime(startupLogTime, true) + ".log");
            flushStartupLog();
        } catch (logError) {}
    }

    // Change project defaults here. Illustrator uses 72 points per inch.
    // รวมค่าที่นักพัฒนาปรับได้ไว้ที่นี่ โดย Illustrator ใช้หน่วยพื้นฐาน 72 points ต่อหนึ่งนิ้ว
    var CONFIG = {
        // Fixed destination for diagnostics before the output folder is selected.
        debugFolderPath: "G:/047-Pearl/Work/Design/SITKA/autoCapture_Debugger",
        // ชื่อและเวอร์ชันที่แสดงบนแถบชื่อหน้าต่าง ScriptUI
        uiTitle: "AutoCapture",
        uiVersion: "1.2.4",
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
        maxOidWorkNumber: 16,
        // ลำดับ Artboard ที่ใช้ส่งออก เริ่มนับจาก 0 และต้องมีอยู่ในเอกสาร
        exportArtboardIndex: 0,
        // ชื่อ Folder ที่ใช้เก็บ JPG และ log จริง หากเลือก Folder อื่นจะสร้าง Folder นี้ภายใน
        // outputFolderName: ".AutoCapture",
        outputFolderName: "",
        // Font required for Type markers whose object names end in -BC or _BC.
        barcodeFontFamily: "Libre Barcode 128 Text",
        barcodeFontStyle: "Regular",
        // Refresh live Name text only for these SKU prefixes. Add more as needed.
        textRefreshSkuPrefixes: ["N017"],
        // Explicit redraws apply to these SKU families only; [] disables them.
        redrawSkuPrefixes: [],
        // ความกว้างของช่อง path ใน ScriptUI
        uiWidth: 520
    };

    setStartupLogFolder(CONFIG.debugFolderPath);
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

    function findNamedLayer(layers, name, alternateName) {
        for (var i = 0; i < layers.length; i++) {
            if (layers[i].name === name || (alternateName && layers[i].name === alternateName)) {
                return layers[i];
            }
            var nested = findNamedLayer(layers[i].layers || [], name, alternateName);
            if (nested) {
                return nested;
            }
        }
        return null;
    }

    // Walk stacking order from top to bottom, including grouped Type objects.
    function collectNameMarkers(container, result) {
        var items = container.pageItems || [];
        for (var i = 0; i < items.length; i++) {
            var item = items[i];
            if (item.parent && item.parent !== container) {
                continue;
            }
            if (item.typename === "TextFrame") {
                result.push(item);
            } else if (item.typename === "GroupItem") {
                // A named group can mark outlined artwork; still inspect nested Type objects.
                if (String(item.name || "").replace(/^\s+|\s+$/g, "") !== "") {
                    result.push(item);
                }
                collectNameMarkers(item, result);
            }
        }
        var layers = container.layers || [];
        for (var j = 0; j < layers.length; j++) {
            collectNameMarkers(layers[j], result);
        }
    }

    function findNamedGroup(container, name) {
        var items = container.pageItems || [];
        for (var i = 0; i < items.length; i++) {
            var item = items[i];
            if (item.parent && item.parent !== container) {
                continue;
            }
            if (item.typename === "GroupItem") {
                if (item.name === name) {
                    return item;
                }
                var nested = findNamedGroup(item, name);
                if (nested) {
                    return nested;
                }
            }
        }
        var layers = container.layers || [];
        for (var j = 0; j < layers.length; j++) {
            var nestedLayer = findNamedGroup(layers[j], name);
            if (nestedLayer) {
                return nestedLayer;
            }
        }
        return null;
    }

    function collectOidVariableItems(doc, result, warnings) {
        var variables;
        try {
            startupLog("OIDVAR | BEFORE | doc.variables");
            variables = doc.variables;
            startupLog("OIDVAR | AFTER | doc.variables");
        } catch (countError) {
            startupLog("OIDVAR | ERROR | collection | " + String(countError.message || countError));
            warnings.push("อ่านรายการ OID Variable ไม่สำเร็จ: " + String(countError.message || countError));
            return;
        }
        // Look up both spellings; missing numbers do not end the search.
        for (var i = 0; i < CONFIG.maxOidWorkNumber * 2; i++) {
            var variable;
            var name = "N" + (Math.floor(i / 2) + 1) + (i % 2 === 0 ? "_OID" : "-OID");
            try {
                startupLog("OIDVAR | BEFORE | getByName | Name=" + name);
                variable = variables.getByName(name);
                startupLog("OIDVAR | AFTER | getByName | Name=" + name);
            } catch (variableError) {
                startupLog("OIDVAR | LOOKUP FAILED | Name=" + name + " | " +
                    String(variableError.message || variableError));
                continue;
            }
            var items;
            var itemCount;
            try {
                startupLog("OIDVAR | BEFORE | variable.pageItems | Index=" + i + " | Name=" + name);
                items = variable.pageItems || [];
                startupLog("OIDVAR | AFTER | variable.pageItems; BEFORE | items.length | Index=" + i);
                itemCount = items.length;
                startupLog("OIDVAR | AFTER | items.length | Index=" + i + " | Count=" + itemCount);
            } catch (bindingError) {
                startupLog("OIDVAR | ERROR | binding | Index=" + i + " | " +
                    String(bindingError.message || bindingError));
                warnings.push("อ่านวัตถุที่ผูกกับ Variable " + name + " ไม่สำเร็จ: " +
                    String(bindingError.message || bindingError));
                continue;
            }
            for (var j = 0; j < itemCount; j++) {
                try {
                    startupLog("OIDVAR | BEFORE | items[index] | VariableIndex=" + i + " | ItemIndex=" + j);
                    var item = items[j];
                    startupLog("OIDVAR | AFTER | items[index]; BEFORE | item.typename | VariableIndex=" + i + " | ItemIndex=" + j);
                    var itemType = item.typename;
                    startupLog("OIDVAR | AFTER | item.typename | VariableIndex=" + i + " | ItemIndex=" + j + " | Type=" + itemType);
                    if (itemType === "TextFrame") {
                        var duplicate = false;
                        for (var existing = 0; existing < result.length; existing++) {
                            if (result[existing] === item) {
                                duplicate = true;
                                break;
                            }
                        }
                        if (!duplicate) { result.push(item); }
                    }
                } catch (itemError) {
                    startupLog("OIDVAR | ERROR | item | VariableIndex=" + i + " | ItemIndex=" + j +
                        " | " + String(itemError.message || itemError));
                    warnings.push("อ่านวัตถุลำดับ " + j + " ของ Variable " + name +
                        " ไม่สำเร็จ: " + String(itemError.message || itemError));
                }
            }
        }
    }

    function collectOidLayerTextFrames(container, result) {
        var items = container.pageItems || [];
        for (var i = 0; i < items.length; i++) {
            var item = items[i];
            if (item.parent && item.parent !== container) {
                continue;
            }
            if (item.typename === "TextFrame") {
                result.push(item);
            } else if (item.typename === "GroupItem") {
                collectOidLayerTextFrames(item, result);
            }
        }
        var layers = container.layers || [];
        for (var j = 0; j < layers.length; j++) {
            collectOidLayerTextFrames(layers[j], result);
        }
    }

    function findOrderIdAtPosition(frameIndex, frames, items, source) {
        var selected = "";
        var validCount = 0;
        var invalidFormatCount = 0;
        var invalidLengthCount = 0;
        var emptyCount = 0;
        var overlappingCount = 0;
        for (var i = 0; i < items.length; i++) {
            if (!containsItemCenter(frames[frameIndex].bounds, items[i])) {
                continue;
            }
            var overlapping = false;
            for (var j = 0; j < frames.length; j++) {
                if (j !== frameIndex && containsItemCenter(frames[j].bounds, items[i])) {
                    overlapping = true;
                    break;
                }
            }
            if (overlapping) {
                overlappingCount++;
                continue;
            }
            var value = String(items[i].contents || "").replace(/^\s+|\s+$/g, "");
            if (value === "") {
                emptyCount++;
            } else if (!/^[A-Z0-9]*[0-9][A-Z0-9]*$/i.test(value)) {
                invalidFormatCount++;
            } else if (value.length < CONFIG.minOidLength || value.length > CONFIG.maxOidLength) {
                invalidLengthCount++;
            } else {
                selected = value;
                validCount++;
            }
        }
        if (validCount === 1) {
            return { value: selected, candidateCount: validCount + emptyCount + invalidFormatCount +
                invalidLengthCount + overlappingCount, emptyCount: emptyCount, validCount: validCount,
                lengthRejected: invalidLengthCount };
        }
        if (validCount > 1) {
            return { value: "EmptyOID", candidateCount: validCount + emptyCount + invalidFormatCount +
                invalidLengthCount + overlappingCount, emptyCount: emptyCount, validCount: validCount,
                lengthRejected: invalidLengthCount,
                reason: "Ambiguous " + source + " at export position" };
        }
        return { value: "EmptyOID", candidateCount: emptyCount + invalidFormatCount + invalidLengthCount +
            overlappingCount, emptyCount: emptyCount, validCount: validCount,
            lengthRejected: invalidLengthCount,
            reason: overlappingCount > 0 ? source + " in overlapping frames" :
                invalidLengthCount > 0 ? "OID length outside " + CONFIG.minOidLength + "-" +
                    CONFIG.maxOidLength + " from " + source : invalidFormatCount > 0 ?
                "Invalid or empty " + source + " at export position" :
                "No " + source + " at export position" };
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

    function containsItemCenter(bounds, item) {
        var itemBounds = item.geometricBounds;
        var x = (itemBounds[0] + itemBounds[2]) / 2;
        var y = (itemBounds[1] + itemBounds[3]) / 2;
        // Shared edges belong to the frame on the right / below.
        return x >= bounds[0] && x < bounds[2] && y <= bounds[1] && y > bounds[3];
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

    function prepareExports(doc, frames, skippedFrames, warnings) {
        var stepStarted = beginFilenameStep("FIND_MATCH_SOURCES");
        var nameLayer = findNamedLayer(doc.layers, "Name", "NAME");
        var oidLayer = findNamedLayer(doc.layers, "OID");
        var oidGroup = null;
        var names = [];
        var oidItems = [];
        var oidLayerItems = null;
        var invalidOidLengths = 0;
        var exports = [];
        skippedFrames = skippedFrames || [];
        warnings = warnings || [];
        if (!oidLayer) {
            for (var groupIndex = 0; groupIndex < doc.layers.length; groupIndex++) {
                oidGroup = findNamedGroup(doc.layers[groupIndex], "OID");
                if (oidGroup) {
                    break;
                }
            }
        }
        if (oidGroup) {
            warnings.push("พบ Group OID กรุณาลบออก");
        }
        endFilenameStep("FIND_MATCH_SOURCES", stepStarted,
            "NameLayer=" + (nameLayer ? nameLayer.name : "-") +
            " | OIDLayer=" + (oidLayer ? "YES" : "NO") +
            " | OIDGroup=" + (oidGroup ? "YES" : "NO"));
        if (!nameLayer) {
            for (var missing = 0; missing < frames.length; missing++) {
                skippedFrames.push({ bounds: frames[missing].bounds, frame: missing + 1,
                    reason: "Missing layer: Name" });
            }
            return exports;
        }
        stepStarted = beginFilenameStep("COLLECT_NAME_MARKERS");
        collectNameMarkers(nameLayer, names);
        endFilenameStep("COLLECT_NAME_MARKERS", stepStarted, "Markers=" + names.length);
        stepStarted = beginFilenameStep("COLLECT_OID_VARIABLES");
        collectOidVariableItems(doc, oidItems, warnings);
        endFilenameStep("COLLECT_OID_VARIABLES", stepStarted,
            "TextFrames=" + oidItems.length + " | Warnings=" + warnings.length);
        stepStarted = beginFilenameStep("MATCH_FRAME_ITEMS");
        for (var i = 0; i < frames.length; i++) {
            var number = i + 1;
            var hasName = false;
            var ambiguousName = false;
            var invalidBarcodeFont = false;
            for (var j = 0; j < names.length; j++) {
                if (!containsItemCenter(frames[i].bounds, names[j])) {
                    continue;
                }
                hasName = true;
                if (/[-_]bc$/i.test(String(names[j].name || ""))) {
                    if (names[j].typename === "TextFrame" && !hasRequiredBarcodeFont(names[j])) {
                        invalidBarcodeFont = true;
                    }
                }
                // A marker inside overlapping frames cannot identify one export.
                for (var k = 0; k < frames.length; k++) {
                    if (k !== i && containsItemCenter(frames[k].bounds, names[j])) {
                        ambiguousName = true;
                    }
                }
            }
            if (ambiguousName || !hasName || invalidBarcodeFont) {
                skippedFrames.push({ bounds: frames[i].bounds, frame: i + 1, number: number,
                    reason: ambiguousName ? "Name marker in overlapping frames" :
                        !hasName ? "No Name marker at export position" :
                        "Name barcode marker requires Libre Barcode 128 Text Regular" });
                continue;
            }

            var order = findOrderIdAtPosition(i, frames, oidItems, "OID variable");
            var orderSource = "OID variable";
            if (order.candidateCount === 0 && oidLayer) {
                if (oidLayerItems === null) {
                    var layerStarted = beginFilenameStep("COLLECT_OID_LAYER_TEXT");
                    oidLayerItems = [];
                    collectOidLayerTextFrames(oidLayer, oidLayerItems);
                    endFilenameStep("COLLECT_OID_LAYER_TEXT", layerStarted,
                        "TextFrames=" + oidLayerItems.length);
                }
                order = findOrderIdAtPosition(i, frames, oidLayerItems, "Layer OID");
                orderSource = "Layer OID";
                if (order.value !== "EmptyOID") {
                    order.source = "Layer OID";
                }
            }
            invalidOidLengths += order.lengthRejected;
            if (order.validCount === 0 && order.emptyCount > 0) {
                skippedFrames.push({ bounds: frames[i].bounds, frame: i + 1, number: number,
                    reason: "Empty " + orderSource + " at export position" });
                continue;
            }
            exports.push({ bounds: frames[i].bounds, frame: i + 1, number: number,
                orderId: order.value, oidReason: order.reason, oidSource: order.source });
        }
        endFilenameStep("MATCH_FRAME_ITEMS", stepStarted,
            "Planned=" + exports.length + " | Skipped=" + skippedFrames.length +
            " | OIDLength=" + CONFIG.minOidLength + "-" + CONFIG.maxOidLength +
            " | InvalidOIDLength=" + invalidOidLengths);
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
        try {
            // ให้หน้าจอ Illustrator แสดงสถานะหลังคืนค่า
            if (state.redrawEnabled) {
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
                    " | OID: " + frames[i].orderId + " | \nOutput File: " + outputFile.fsName +
                    " | X=" + frames[i].bounds[0] + " | Y=" + frames[i].bounds[1] +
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
                " | Reason=" + entry.reason + " | X=" + entry.bounds[0] +
                " | Y=" + entry.bounds[1] + " | Bounds=" + entry.bounds.join(","));
        }
        for (var o = 0; o < frames.length; o++) {
            if (frames[o].oidReason) {
                appendLog(log, "WARNING | Frame[" + frames[o].frame + "] | OID=EmptyOID | Reason=" +
                    frames[o].oidReason);
            } else if (frames[o].oidSource === "Layer OID") {
                appendLog(log, "OID FALLBACK | Frame[" + frames[o].frame + "] | Source=Layer OID | OID=" +
                    frames[o].orderId);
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

    function findSkuBoundary(files, input, useLast) {
        var sku = String(input).replace(/^\s+|\s+$/g, "").toLowerCase();
        if (!sku) {
            return { index: -1, error: "" };
        }
        var index = -1;
        for (var i = 0; i < files.length; i++) {
            var identifier = getSku(files[i].name);
            if (identifier && parseSkuForLog(identifier).sku.toLowerCase() === sku) {
                if (!useLast) { return { index: i, error: "" }; }
                index = i;
            }
        }
        return { index: index, error: index < 0 ? "!!! ERROR !!! ไม่พบ SKU: " + input : "" };
    }

    function getBatchFileSelection(folder, startSku, endSku) {
        var files = [];
        collectEpsFiles(folder, files);
        sortFilesByPath(files);
        var start = findSkuBoundary(files, startSku, false);
        var end = findSkuBoundary(files, endSku, true);
        var error = start.error || end.error;
        if (!error && start.index >= 0 && end.index >= 0 && start.index > end.index) {
            error = "START SKU อยู่หลัง END SKU ตามลำดับ path";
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

    function appendEpsTreeLines(node, depth, lines) {
        for (var i = 0; i < node.children.length; i++) {
            var child = node.children[i];
            var indent = new Array(depth + 2).join("    ");
            if (child.isFolder) {
                lines.push(indent + child.name + "/");
                appendEpsTreeLines(child, depth + 1, lines);
            } else {
                var lastFile = true;
                for (var j = i + 1; j < node.children.length; j++) {
                    if (!node.children[j].isFolder) {
                        lastFile = false;
                        break;
                    }
                }
                lines.push(indent + (lastFile ? "└─ " : "├─ ") + child.mark + child.name);
            }
        }
    }

    function getEpsTreeText(folder, batch) {
        var root = { name: folder.name || folder.fsName, isFolder: true, children: [] };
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
                    childFolder = { name: parts[p], isFolder: true, children: [] };
                    parent.children.push(childFolder);
                }
                parent = childFolder;
            }
            var inRange = !batch.error && i >= batch.first && i <= batch.last;
            parent.children.push({ name: parts[parts.length - 1], isFolder: false,
                mark: inRange ? "[x] " : "[ ] " });
        }
        var lines = [root.name + "/"];
        appendEpsTreeLines(root, 0, lines);
        return lines.join("\r\n");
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
        var selectAll = sourceSelection.add("radiobutton", undefined, "ทุกไฟล์");
        var selectSome = sourceSelection.add("radiobutton", undefined, "เลือกช่วงไฟล์...");
        selectAll.value = true;
        selectSome.value = false;

        var rangePanel = dialog.add("panel", undefined, "โปรดระบุ:  SKU <เริ่มต้น>   ,   SKU <สุดท้าย>");
        // var rangePanel = dialog.add("panel", undefined, "");
        rangePanel.orientation = "row";
        rangePanel.alignChildren = ["left", "center"];
        rangePanel.add("statictext", undefined, "START SKU: ");
        var startSku = rangePanel.add("edittext", undefined, "");
        startSku.preferredSize.width = 190;
        rangePanel.add("statictext", undefined, "END SKU: ");
        var endSku = rangePanel.add("edittext", undefined, "");
        endSku.preferredSize.width = 190;
        var fileCount = dialog.add("statictext", undefined, "จำนวน EPS ที่พบ: - | จำนวนที่ถูกเลือก: -");
        fileCount.characters = 80;
        var fileListPanel = dialog.add("panel", undefined,
            "List ไฟล์ที่พบ (ลากเมาส์เลือกข้อความได้)  |  [x] = ถูกเลือก, [ ] = ไม่เลือก");
        fileListPanel.orientation = "column";
        fileListPanel.alignChildren = "fill";
        var fileList = fileListPanel.add("edittext", undefined, "",
            { multiline: true, scrollable: true, readonly: true });
        fileList.preferredSize = [CONFIG.uiWidth + 80, 220];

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
        function updateFileCount() {
            if (!batchMode.value || !sourcePath.text) {
                fileCount.text = "จำนวน EPS ที่พบ: - | จำนวนที่ถูกเลือก: -";
                fileList.text = "";
                return null;
            }
            var folder = new Folder(sourcePath.text);
            if (!folder.exists) {
                fileCount.text = "จำนวน EPS ที่พบ: - | Folder ต้นทางไม่ถูกต้อง";
                fileList.text = "";
                return null;
            }
            try {
                var batch = getBatchFileSelection(folder,
                    selectSome.value ? startSku.text : "", selectSome.value ? endSku.text : "");
                fileCount.text = "จำนวน EPS ที่พบ: " + batch.total + " | จำนวนที่ถูกเลือก: " +
                    (batch.error ? "- (" + batch.error + ")" : batch.files.length);
                fileList.text = getEpsTreeText(folder, batch);
                return batch;
            } catch (scanError) {
                fileCount.text = "ค้นหา EPS ไม่สำเร็จ: " + scanError.message;
                fileList.text = "";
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
            } else if (app.documents.length === 0) {
                setUiError(status, "ไม่พบเอกสารที่เปิดอยู่ใน Illustrator");
                return;
            }
            var destination = null;
            try {
                destination = ensureOutputFolder(selectedDestination);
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
                destination: destination,
                document: batchMode.value ? null : app.activeDocument,
                updateStatus: showDiagnostic
            };
            startButton.enabled = false;
            cancelButton.enabled = false;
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
                " | START SKU=" + (selection.startSku || "-") + " | END SKU=" + (selection.endSku || "-"));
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
