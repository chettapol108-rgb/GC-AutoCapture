// Run only when explicitly requested:
// cscript.exe //nologo //E:JScript tests\oid-decode.test.js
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
eval([readHelper("findNamedLayer"), readHelper("isFiniteNumber"),
    readHelper("decodeLibre128"), readHelper("hasRequiredBarcodeFont"), readHelper("decodeBarcodeTextFrame"),
    readHelper("collectNameWorkGroups"), readHelper("matchWorkGroupFrames"),
    readHelper("isValidOrderId"), readHelper("addUniqueOrderId"),
    readHelper("resolveWorkGroupOrderId"), readHelper("prepareExports")].join("\n"));
var CONFIG = { minOidLength: 14, maxOidLength: 19,
    barcodeFontFamily: "Libre Barcode 128 Text", barcodeFontStyle: "Regular" };
var steps = [];
function beginFilenameStep(step) { steps.push(step); return 0; }
function endFilenameStep() {}
function check(condition, message) { if (!condition) { throw new Error(message); } }
function container(type, name) { return { typename: type, name: name, pageItems: [], layers: [] }; }
function addLayer(parent, name) {
    var item = container("Layer", name); item.parent = parent; parent.layers.push(item); return item;
}
function addGroup(parent, name) {
    var item = container("GroupItem", name); item.parent = parent; parent.pageItems.push(item); return item;
}
function addText(parent, name, contents) {
    var characters = [];
    for (var i = 0; i < contents.length; i++) {
        characters.push({ characterAttributes: { textFont: {
            family: "Libre Barcode 128 Text", style: "Regular" } } });
    }
    var item = { typename: "TextFrame", name: name, contents: contents, parent: parent,
        geometricBounds: null, textRange: { characters: characters } };
    parent.pageItems.push(item); return item;
}
function anchor(parent, groupName, x, separator) {
    var item = addText(parent, groupName + (separator || "-") + "A1", "artwork");
    item.geometricBounds = [x, 60, x + 10, 40]; return item;
}
function makeFixture(count) {
    var doc = container("Document", "test.eps");
    doc.lookupCount = 0;
    doc.variables = { getByName: function () { doc.lookupCount++; throw new Error("Do not query OID Variables"); } };
    var layer = addLayer(doc, "Name");
    var outside = addLayer(doc, "Artwork");
    var frames = [];
    for (var i = 0; i < count; i++) { frames.push({ bounds: [i * 100, 100, (i + 1) * 100, 0] }); }
    return { doc: doc, layer: layer, outside: outside, frames: frames };
}
function prepare(f) {
    steps = [];
    var skipped = [], warnings = [];
    var exports = prepareExports(f.doc, f.frames, skipped, warnings);
    check(f.doc.lookupCount === 0, "No OID Variable lookup");
    return { exports: exports, skipped: skipped, warnings: warnings };
}
function expectSkip(f, fragment) {
    var result = prepare(f);
    check(result.exports.length === 0 && result.skipped.length === f.frames.length, "All affected frames must skip");
    var text = "";
    for (var i = 0; i < result.skipped.length; i++) { text += result.skipped[i].reason + "\n"; }
    text += result.warnings.join("\n");
    check(text.indexOf(fragment) >= 0, "Expected reason: " + fragment + "; got " + text);
}
function glyphs(symbols) {
    var raw = "";
    for (var i = 0; i < symbols.length; i++) {
        raw += String.fromCharCode(symbols[i] <= 94 ? symbols[i] + 32 : symbols[i] + 100);
    }
    return raw;
}
var oid = "00123456789012", other = "99123456789012";
var raw = glyphs([105, 0, 12, 34, 56, 78, 90, 12, 27, 106]);
var otherRaw = glyphs([105, 99, 12, 34, 56, 78, 90, 12, 23, 106]);
var badRaw = glyphs([105, 0, 12, 34, 56, 78, 90, 12, 28, 106]);
var f = makeFixture(2);
var g = addGroup(f.layer, "N99"); anchor(g, "N99", 120); addText(g, "", "  " + oid + "  ");
var g2 = addGroup(f.layer, "N1"); anchor(g2, "N1", 20, "_"); addText(g2, "N1_OID", other);
var result = prepare(f);
check(result.exports.length === 2 && result.exports[0].orderId === other && result.exports[1].orderId === oid,
    "A1 position, not N number or collection order, assigns frames");
check(result.exports[0].number === 1 && result.exports[1].number === 2 &&
    result.exports[1].workGroup === "N99" && result.exports[0].oidSource === "Group contents", "Export metadata");

f = makeFixture(1);
g = addGroup(addGroup(addLayer(f.layer, "Nested"), "Wrapper"), "N5");
var a = anchor(addGroup(g, "Artwork"), "N5", 20);
var plain = addText(g, "name lost", oid);
f.doc.pageItems.push(plain); f.layer.pageItems.push(a); g.pageItems.push(a);
result = prepare(f);
check(result.exports.length === 1 && result.exports[0].orderId === oid,
    "Nested groups/sublayers and flattened ancestor collections do not duplicate objects");

f = makeFixture(2);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20); addText(g, "", oid);
g2 = addGroup(f.layer, "N5"); anchor(g2, "N5", 120, "_"); addText(g2, "", other);
result = prepare(f);
check(result.exports.length === 2 && result.exports[0].orderId !== result.exports[1].orderId,
    "Duplicate group names retain independent ownership");

f = makeFixture(1);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20); var bc = addText(g, "N5_BC", raw);
result = prepare(f);
check(result.exports.length === 1 && result.exports[0].orderId === oid &&
    result.exports[0].oidSource === "Group barcode decode" && bc.contents === raw,
    "Matching BC decodes without reading its bounds or changing text");

f = makeFixture(1);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20); addText(g, "", oid);
addText(g, "N5-BC", badRaw).textRange = null;
check(prepare(f).exports[0].orderId === oid, "Valid contents bypass barcode font/checksum work");
addText(g, "another OID", oid);
check(prepare(f).exports.length === 1, "Repeated equal plain OIDs count once");
addText(g, "conflict", other);
expectSkip(f, "Conflicting OID contents");

f = makeFixture(1);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20); addText(g, "N5-BC", raw); addText(g, "N5_BC", raw);
check(prepare(f).exports.length === 1, "Repeated equal decoded OIDs count once");
g.pageItems.pop(); addText(g, "N5_BC", otherRaw);
expectSkip(f, "Conflicting decoded OIDs");

f = makeFixture(1);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20); addText(g, "N1-BC", raw);
expectSkip(f, "No valid OID contents or matching BC");
f = makeFixture(1);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20); addText(g, "N5-BC", badRaw);
expectSkip(f, "Checksum FAIL");
f = makeFixture(1);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20);
addText(g, "N5-BC", raw).textRange.characters[1].characterAttributes.textFont.family = "Arial";
expectSkip(f, "on every character");
f = makeFixture(1);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20); addText(g, "N5-BC", glyphs([104, 33, 34, 35, 1, 106]));
expectSkip(f, "Decoded OID format or length");

f = makeFixture(1);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20); addText(g, "", "1234567890123"); addText(g, "N5-BC", raw);
check(prepare(f).exports[0].orderId === oid, "Invalid plain OID length allows matching barcode fallback");
f = makeFixture(1);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20); addText(g, "", "ABC12345678901");
check(prepare(f).exports[0].orderId === "ABC12345678901", "Alphanumeric plain OID");

f = makeFixture(1);
addText(f.layer, "N5-A1", oid); addText(f.outside, "N5-BC", raw);
addText(addGroup(f.layer, "N5-extra"), "N5-A1", oid);
expectSkip(f, "No active Group N");
f = makeFixture(1);
addText(addLayer(f.doc, "OID"), "N1_OID", oid); addGroup(f.layer, "N1");
expectSkip(f, "No active Group N");
f = makeFixture(1);
f.layer.name = "NAME";
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20); addText(g, "", oid);
expectSkip(f, "Missing layer: Name");
f.layer.name = " Name "; expectSkip(f, "Missing layer: Name");

f = makeFixture(1);
g = addGroup(f.layer, "N5"); addText(g, "", oid); anchor(g, "N1", 20);
expectSkip(f, "Missing matching A1");
f = makeFixture(1);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 120); addText(g, "", oid);
expectSkip(f, "outside all export frames");
f = makeFixture(1);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20); anchor(g, "N5", 30, "_"); addText(g, "", oid);
result = prepare(f);
check(result.exports.length === 1 && result.exports[0].orderId === oid && result.warnings.length === 0,
    "Multiple A1 names use the first matching anchor");

f = makeFixture(1);
g = addGroup(f.layer, "N1");
for (var copy = 0; copy < 4; copy++) {
    var child = addGroup(g, "1");
    anchor(child, "N1", 10 + copy * 20, copy % 2 === 0 ? "-" : "_");
    addText(child, "", oid);
}
result = prepare(f);
check(result.exports.length === 1 && result.exports[0].workGroup === "N1" &&
    result.exports[0].orderId === oid && result.skipped.length === 0,
    "Repeated child groups with N1-A1 TextFrames in one frame are one work item");

f = makeFixture(1);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20); anchor(g, "N5", 30, "_");
addText(g, "N5-BC", raw);
result = prepare(f);
check(result.exports.length === 1 && result.exports[0].oidSource === "Group barcode decode" &&
    result.exports[0].orderId === oid, "Multiple same-frame anchors also support off-frame barcode fallback");

f = makeFixture(2);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20); anchor(g, "N5", 120, "_"); addText(g, "", oid);
result = prepare(f);
check(result.exports.length === 1 && result.exports[0].number === 1 && result.skipped[0].frame === 2,
    "A later A1 in a different frame does not change the first A1 assignment");

f = makeFixture(1);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20); anchor(g, "N5", 120, "_"); addText(g, "", oid);
check(prepare(f).exports.length === 1, "Ignore an outside later A1");
g.pageItems.reverse();
expectSkip(f, "outside all export frames");

f = makeFixture(1);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20); anchor(g, "N5", 30, "_").geometricBounds = null;
addText(g, "", oid);
check(prepare(f).exports.length === 1, "Ignore unreadable later A1 bounds");

f = makeFixture(1); f.frames.push({ bounds: [50, 100, 150, 0] });
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20); anchor(g, "N5", 70, "_"); addText(g, "", oid);
result = prepare(f);
check(result.exports.length === 1 && result.exports[0].number === 1 && result.skipped[0].frame === 2,
    "Ignore an overlapping later A1");

f = makeFixture(1);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20).geometricBounds = null; addText(g, "", oid);
expectSkip(f, "Cannot read A1 position");

f = makeFixture(1); f.frames.push({ bounds: [50, 100, 150, 0] });
g = addGroup(f.layer, "N5"); anchor(g, "N5", 70); addText(g, "", oid);
expectSkip(f, "A1 center in overlapping frames");
f = makeFixture(1);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20); addText(g, "", oid);
g2 = addGroup(f.layer, "N6"); anchor(g2, "N6", 30); addText(g2, "", oid);
expectSkip(f, "Multiple work groups");

f = makeFixture(2);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 95); addText(g, "", oid);
result = prepare(f);
check(result.exports.length === 1 && result.exports[0].number === 2 && result.skipped[0].frame === 1,
    "Shared vertical edge belongs to right frame; empty frame does not shift numbering");
f = makeFixture(1); f.frames.push({ bounds: [0, 0, 100, -100] });
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20).geometricBounds = [20, 10, 30, -10]; addText(g, "", oid);
check(prepare(f).exports[0].number === 2, "Shared horizontal edge belongs to lower frame");

f = makeFixture(2);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20); addText(g, "N5-BC", badRaw);
g2 = addGroup(f.layer, "N6"); anchor(g2, "N6", 120); addText(g2, "", oid);
result = prepare(f);
check(result.exports.length === 1 && result.exports[0].number === 2 && result.skipped.length === 1,
    "One group failure preserves later frame numbers and planning");
f = makeFixture(1);
g = addGroup(f.layer, "N5"); anchor(g, "N5", 20);
addText(g, "", oid).contents = { toString: function () { throw new Error("READ_FAILURE"); } };
expectSkip(f, "READ_FAILURE");

f = makeFixture(1);
g = addGroup(f.layer, "N5");
g2 = addGroup(g, "N6"); anchor(g2, "N6", 20); addText(g2, "", oid);
check(prepare(f).exports[0].workGroup === "N6", "Nearest matching N group owns nested work text");
WScript.Echo("PASS: group contents, A1 mapping and barcode fallback fixtures");
