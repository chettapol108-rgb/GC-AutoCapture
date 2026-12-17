// Run only when explicitly requested:
// cscript.exe //nologo //E:JScript tests\first-a1.test.js
var fso = new ActiveXObject("Scripting.FileSystemObject");
var root = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName));
var stream = new ActiveXObject("ADODB.Stream");
stream.Type = 2;
stream.Charset = "utf-8";
stream.Open();
stream.LoadFromFile(root + "\\GC-AutoCapture.js");
var source = stream.ReadText();
stream.Close();
function readHelper(name) {
    var start = source.indexOf("    function " + name + "(");
    var end = source.indexOf("\n    function ", start + 1);
    if (start < 0 || end < 0) { throw new Error("Missing helper: " + name); }
    return source.substring(start, end);
}
eval([readHelper("collectNameWorkGroups"), readHelper("matchWorkGroupFrames"),
    readHelper("isFiniteNumber")].join("\n"));
function check(condition, message) { if (!condition) { throw new Error(message); } }
function group(parent, name) {
    var item = { typename: "GroupItem", name: name, parent: parent, pageItems: [] };
    parent.pageItems.push(item);
    return item;
}
function text(parent, name, bounds, contents) {
    var item = { typename: "TextFrame", name: name, parent: parent,
        geometricBounds: bounds, contents: contents || "" };
    parent.pageItems.push(item);
    return item;
}
var frames = [{ bounds: [0, 100, 100, 0] }, { bounds: [100, 100, 200, 0] }];
var layer = { pageItems: [], layers: [] };
var work = group(layer, "N5");
text(work, "N1-A1", [120, 60, 130, 40]);
var first = text(group(work, "1"), "N5_A1", [20, 60, 30, 40]);
var later = text(group(work, "1"), "N5-A1", null);
var order = text(work, "", null, "00123456789012");
var barcode = text(work, "N5-BC", null);
var records = [];
collectNameWorkGroups(layer, records, null);
check(records.length === 1 && records[0].anchors.length === 1 && records[0].anchors[0] === first,
    "Keep the first matching nested A1 in collection traversal order");
check(records[0].texts[records[0].texts.length - 1] === order && records[0].barcodes[0] === barcode,
    "Continue collecting OID text and barcode after the first A1");
var result = matchWorkGroupFrames(records[0], frames);
check(result.reason === "" && result.indexes.join(",") === "0", "Map the selected anchor");

result = matchWorkGroupFrames({ anchors: [first, later] }, frames);
check(result.reason === "" && result.indexes.join(",") === "0", "Ignore unreadable later A1 bounds");
later.geometricBounds = [120, 60, 130, 40];
result = matchWorkGroupFrames({ anchors: [first, later] }, frames);
check(result.reason === "" && result.indexes.join(",") === "0", "Ignore later A1 in another frame");
result = matchWorkGroupFrames({ anchors: [later, first] }, frames);
check(result.reason === "" && result.indexes.join(",") === "1", "Traversal order selects the first anchor");

later.geometricBounds = [220, 60, 230, 40];
result = matchWorkGroupFrames({ anchors: [later, first] }, frames);
check(result.reason === "A1 center outside all export frames" && result.indexes.length === 0,
    "An outside first A1 does not fall back to a later valid A1");
later.geometricBounds = null;
result = matchWorkGroupFrames({ anchors: [later, first] }, frames);
check(result.reason.indexOf("Cannot read A1 position") === 0 && result.indexes.length === 0,
    "Unreadable first A1 does not fall back");
result = matchWorkGroupFrames({ anchors: [] }, frames);
check(result.reason === "Missing matching A1 TextFrame", "Missing A1 remains a rejection");

first.geometricBounds = [70, 60, 80, 40];
result = matchWorkGroupFrames({ anchors: [first] },
    [{ bounds: [0, 100, 100, 0] }, { bounds: [50, 100, 150, 0] }]);
check(result.reason === "A1 center in overlapping frames" && result.indexes.length === 2,
    "The first A1 must still identify exactly one frame");
first.geometricBounds = [95, 60, 105, 40];
result = matchWorkGroupFrames({ anchors: [first] }, frames);
check(result.reason === "" && result.indexes.join(",") === "1", "Keep shared-edge ownership");
WScript.Echo("PASS: first-A1 traversal and mapping fixtures");
