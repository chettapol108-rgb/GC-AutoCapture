// Windows Script Host JScript. Run only when testing is explicitly requested:
// cscript.exe //nologo //E:JScript tests\batch-range.test.js
var fso = new ActiveXObject("Scripting.FileSystemObject");
var root = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName));
var stream = new ActiveXObject("ADODB.Stream");
stream.Type = 2;
stream.Charset = "utf-8";
stream.Open();
stream.LoadFromFile(root + "\\GC-AutoCapture.js");
var source = stream.ReadText();
stream.Close();

// Load only the named helpers, never the Illustrator entry point or exports.
function readHelper(name) {
    var start = source.indexOf("    function " + name + "(");
    if (start < 0) { throw new Error("Missing helper: " + name); }
    var end = source.indexOf("\n    function ", start + 1);
    if (end < 0) { throw new Error("Missing next helper after: " + name); }
    return source.substring(start, end);
}
eval([readHelper("getSku"), readHelper("parseSkuForLog"),
    readHelper("sortFilesByPath"), readHelper("normalizeBatchFilename"),
    readHelper("findBatchBoundary"), readHelper("getBatchFileSelection"),
    readHelper("getBatchFileKey"), readHelper("getBatchChecks"),
    readHelper("applyBatchChecks"), readHelper("appendEpsPreviewRows"),
    readHelper("getEpsPreviewRows"), readHelper("populateEpsPreviewTree")].join("\n"));

var fixtures = [];
function collectEpsFiles(folder, result) {
    for (var i = 0; i < fixtures.length; i++) { result.push(fixtures[i]); }
}
function file(path) {
    return { fsName: "C:\\jobs\\" + path, name: path.replace(/^.*[\\\/]/, "") };
}
function check(condition, message) {
    if (!condition) { throw new Error(message); }
}
function mockTreeItem(type, text) {
    return { type: type, text: text, items: [], add: function (childType, childText) {
        var item = mockTreeItem(childType, childText);
        this.items.push(item);
        return item;
    } };
}
var folder = { fsName: "C:\\jobs" };
function range(start, end) { return getBatchFileSelection(folder, start, end); }
function expectRange(start, end, first, last) {
    var result = range(start, end);
    check(!result.error, result.error);
    check(result.first === first && result.last === last, "Wrong bounds: " + start + " / " + end);
    check(result.files.length === last - first + 1, "Wrong queue size");
}
function expectError(start, end) {
    var result = range(start, end);
    check(result.error && result.files.length === 0, "Expected rejection: " + start + " / " + end);
}

try {
    fixtures = [file("b\\1215-ALL-N017-01-S-02.eps"),
        file("a\\1215-ALL-N017-01-S-01.eps"), file("c\\1215-ALL-N018-01.eps")];
    expectRange("", "", 0, 2);
    expectRange(" n017-01-s ", "N017-01-S", 0, 1);
    expectRange("1215-ALL-N017-01-S-02.eps", "1215-ALL-N017-01-S-02", 1, 1);
    expectRange(" 1215-all-n017-01-s-02.EPS ", "N018", 1, 2);
    expectRange("N017-01-S", "1215-ALL-N017-01-S-01", 0, 0);
    expectRange("b/1215-ALL-N017-01-S-02", "", 1, 2);
    expectRange("C:\\jobs\\b\\1215-ALL-N017-01-S-02.EPS", "", 1, 2);
    expectError("N018", "N017-01-S");
    expectError("missing.eps", "");
    expectError("missing", "");
    expectError("1215-ALL-N017-01-S-02.ai", "");
    expectError("wrong/1215-ALL-N017-01-S-02", "");

    // Duplicate basenames require a path; SKU duplicates retain first/last rules.
    fixtures.push(file("d\\1215-ALL-N017-01-S-01.eps"));
    expectError("1215-ALL-N017-01-S-01", "");
    expectError("", "1215-ALL-N017-01-S-01.eps");
    expectRange("N017-01-S", "N017-01-S", 0, 3);
    expectRange("d\\1215-ALL-N017-01-S-01.eps", "", 3, 3);

    // A basename that is also a SKU takes precedence over the SKU family.
    fixtures = [file("a\\N003.eps"), file("b\\1215-ALL-N003-01.eps")];
    expectRange("N003", "N003", 0, 0);

    // Manual selection uses full paths and keeps non-contiguous path order.
    fixtures = [file("c\\same.eps"), file("a\\same.eps"), file("b\\middle.eps")];
    var batch = range("", "");
    var checks = {};
    checks[getBatchFileKey(fixtures[0])] = true;
    checks[getBatchFileKey(fixtures[1])] = true;
    var manual = applyBatchChecks(batch, checks);
    check(manual.files.length === 2, "Manual selection lost a duplicate basename");
    check(manual.files[0].fsName === fixtures[1].fsName &&
        manual.files[1].fsName === fixtures[0].fsName, "Manual queue must follow sorted paths");
    check(applyBatchChecks(batch, {}).files.length === 0, "Uncheck all must not select every file");
    check(applyBatchChecks(batch, getBatchChecks(batch)).files.length === 3, "Check all failed");
    var selectedKey = getBatchFileKey(fixtures[1]);
    checks = getBatchChecks(manual);
    checks[selectedKey] = false;
    check(applyBatchChecks(batch, checks).files.length === 1, "Unchecking one path changed other files");

    var collapsed = {};
    var rows = getEpsPreviewRows(folder, batch, collapsed);
    check(rows.length === 7 && rows[0].node.isFolder, "Preview must include root, folders and files");
    check(rows[0].node.name === "C:/jobs", "Preview root must include its parent");
    var tree = mockTreeItem("treeview", "");
    var nativeFiles = populateEpsPreviewTree(tree, rows, getBatchChecks(manual), { "$": true });
    check(tree.items.length === 1 && tree.items[0].text === "C:/jobs/", "Native tree root label is incorrect");
    check(tree.items[0].items.length === 3 && tree.items[0].items[0].text === "a/",
        "Native folders must remain nested under the source");
    check(nativeFiles.length === 3 && nativeFiles[0].text === "[x] same.eps" &&
        nativeFiles[1].text === "[ ] middle.eps" && nativeFiles[2].text === "[x] same.eps",
        "Native tree checkmarks must follow full-path selection");
    check(tree.items[0].expanded === false && tree.items[0].items[0].expanded === true,
        "Native tree must retain hidden descendants and expansion state");
    var bulkTree = mockTreeItem("treeview", "");
    var bulkItems = populateEpsPreviewTree(bulkTree, rows, getBatchChecks(batch), { "$": true });
    for (var bulkIndex = 0; bulkIndex < bulkItems.length; bulkIndex++) {
        check(bulkItems[bulkIndex].text.substring(0, 4) === "[x] ", "Rebuilt Select All labels must be checked");
    }
    bulkTree = mockTreeItem("treeview", "");
    bulkItems = populateEpsPreviewTree(bulkTree, rows, {}, { "$": true });
    for (bulkIndex = 0; bulkIndex < bulkItems.length; bulkIndex++) {
        check(bulkItems[bulkIndex].text.substring(0, 4) === "[ ] ", "Rebuilt Uncheck All labels must be unchecked");
    }
    check(bulkTree.items[0].expanded === false, "Bulk rebuild must retain collapsed folders");
    var emptyBatch = { allFiles: [] };
    check(getEpsPreviewRows({ fsName: "G:\\Work\\EPS", name: "EPS" }, emptyBatch, {})[0].node.name + "/" ===
        "Work/EPS/", "Preview must display parent/source with a trailing slash");
    check(getEpsPreviewRows({ fsName: "G:/งาน ไทย/EPS/", name: "EPS" }, emptyBatch, {})[0].node.name ===
        "งาน ไทย/EPS", "Preview must preserve Thai parent names and spaces");
    check(getEpsPreviewRows({ fsName: "G:\\", name: "" }, emptyBatch, {})[0].node.name + "/" ===
        "G:/", "Drive root must keep one trailing slash");
    collapsed[rows[1].node.key] = true;
    check(getEpsPreviewRows(folder, batch, collapsed).length === 6, "Folder collapse did not hide its file");
    check(applyBatchChecks(batch, checks).files.length === 1, "Collapse must not change selection");
    collapsed["$"] = true;
    check(getEpsPreviewRows(folder, batch, collapsed).length === 1, "Root collapse must hide descendants");
    fixtures.push(file("d\\new.eps"));
    check(applyBatchChecks(range("", ""), checks).files.length === 1,
        "Rescan must not automatically select new files in manual mode");
    fixtures = [file("b\\middle.eps")];
    check(applyBatchChecks(range("", ""), checks).files.length === 0,
        "Removed checked files must not remain in queue");

    fixtures = [file("a\\1215-ALL-N017-01-S-01.eps"),
        file("b\\1215-ALL-N017-01-S-02.eps"), file("c\\1215-ALL-N018-01.eps")];
    var seededRange = range("N017-01-S", "N017-01-S");
    checks = getBatchChecks(seededRange);
    checks[getBatchFileKey(fixtures[1])] = false;
    manual = applyBatchChecks(seededRange, checks);
    check(manual.files.length === 1 && manual.files[0].fsName === fixtures[0].fsName,
        "Editing a range must preserve its checks and exclude outside files");
    fixtures = [];
    check(range("", "").files.length === 0, "Empty source must stay empty");
    expectError("N003", "");
    WScript.Echo("PASS: Batch boundaries, manual checks and preview tree");
} catch (error) {
    WScript.Echo("FAIL: " + error.message);
    WScript.Quit(1);
}
