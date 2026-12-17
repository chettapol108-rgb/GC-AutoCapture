// Run only when explicitly requested:
// cscript.exe //nologo //E:JScript tests\barcode-decode.test.js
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
// Load only the helpers, never the Illustrator entry point.
eval([readHelper("decodeLibre128"), readHelper("hasRequiredBarcodeFont"),
    readHelper("decodeBarcodeTextFrame")].join("\n"));
var CONFIG = { barcodeFontFamily: "Libre Barcode 128 Text", barcodeFontStyle: "Regular" };
function check(condition, message) { if (!condition) { throw new Error(message); } }
function glyphs(symbols) {
    var raw = "";
    for (var i = 0; i < symbols.length; i++) {
        raw += String.fromCharCode(symbols[i] <= 94 ? symbols[i] + 32 : symbols[i] + 100);
    }
    return raw;
}
function rejects(raw, reason) {
    var message = "";
    try { decodeLibre128(raw); } catch (error) { message = error.message; }
    check(message.indexOf(reason) >= 0, "Expected rejection: " + reason + "; got " + message);
}
// Fixed vectors include explicit checksums, independent of the decoder.
var result = decodeLibre128(glyphs([104, 33, 34, 35, 1, 106]));
check(result.text === "ABC" && result.checksum === 1 && result.startSet === "B" &&
    result.trace === "B" && result.symbols.join(",") === "104,33,34,35,1,106", "Code B result contract");
check(decodeLibre128(glyphs([103, 33, 64, 58, 106])).text === "A\u0000", "Code A control byte");
check(decodeLibre128(glyphs([104, 95, 96, 106])).text === "\u007F", "Code B DEL glyph");
check(decodeLibre128(glyphs([105, 0, 12, 34, 25, 106])).text === "001234", "Code C leading zeros");
check(decodeLibre128(glyphs([105, 0, 12, 34, 25, 106])).text ===
    decodeLibre128("\u00CD\u00C2,B9\u00CE").text, "Symbol zero alias");
result = decodeLibre128(glyphs([105, 12, 100, 33, 34, 37, 106]));
check(result.text === "12AB" && result.trace === "C > B", "Code switch C to B");
check(decodeLibre128(glyphs([103, 100, 65, 24, 106])).text === "a", "Code switch A to B");
check(decodeLibre128(glyphs([104, 101, 64, 24, 106])).text === "\u0000", "Code switch B to A");
check(decodeLibre128(glyphs([104, 99, 1, 102, 106])).text === "01", "Code switch B to C");
check(decodeLibre128(glyphs([105, 101, 64, 25, 106])).text === "\u0000", "Code switch C to A");
check(decodeLibre128(glyphs([103, 98, 65, 64, 8, 106])).text === "a\u0000", "SHIFT from A returns to A");
result = decodeLibre128(glyphs([104, 33, 98, 64, 34, 43, 106]));
check(result.text === "A\u0000B" && result.trace === "B > SHIFT", "SHIFT returns to original set");
check(decodeLibre128(glyphs([105, 102, 0, 12, 37, 106])).text === "\u001D0012", "FNC1 returns GS");
check(decodeLibre128(glyphs([104, 0, 1, 106])).text === " ", "Data space preserved");
check(decodeLibre128(glyphs([104, 50, 26, 0, 106])).text === "R:", "Space checksum preserved");
rejects(null, "required");
rejects("", "required");
rejects(glyphs([104, 0, 106]), "required");
rejects("ABC\u00CE", "Missing Start");
rejects(glyphs([104, 33, 34, 35, 1, 0]), "Missing Stop");
rejects(glyphs([104, 33, 34, 35, 2, 106]), "Checksum FAIL");
rejects(glyphs([104, 33, 104, 106]), "Checksum FAIL");
rejects(glyphs([104, 103, 1, 106]), "Unexpected Start/Stop");
rejects("\u00CC\u0000!\u00CE", "Unknown Libre glyph");
rejects(glyphs([104, 33, 98, 24, 106]), "SHIFT without");
rejects(glyphs([104, 98, 99, 91, 106]), "SHIFT must be followed");
rejects(glyphs([104, 96, 97, 106]), "FNC2/FNC3");
rejects(glyphs([104, 97, 98, 106]), "FNC2/FNC3");
rejects(glyphs([104, 100, 101, 106]), "FNC4");
rejects(glyphs([103, 101, 101, 106]), "FNC4");
function barcodeItem(name, raw) {
    var characters = [];
    for (var i = 0; i < raw.length; i++) {
        characters.push({ characterAttributes: { textFont: {
            family: "Libre Barcode 128 Text", style: "Regular" } } });
    }
    return { typename: "TextFrame", name: name, contents: raw,
        textRange: { characters: characters } };
}
function rejectsItem(item, reason) {
    var message = "";
    try { decodeBarcodeTextFrame(item); } catch (error) { message = error.message; }
    check(message.indexOf(reason) >= 0, "Expected TextFrame rejection: " + reason + "; got " + message);
}
var raw = glyphs([105, 0, 12, 34, 25, 106]);
var item = barcodeItem("N1-BC", raw);
check(decodeBarcodeTextFrame(item).text === "001234", "Decode named barcode TextFrame");
check(item.contents === raw && item.name === "N1-BC", "Preserve barcode object contents and name");
var names = ["N1_BC", "N1-bc", "N1_bc"];
for (var n = 0; n < names.length; n++) {
    check(decodeBarcodeTextFrame(barcodeItem(names[n], raw)).text === "001234", "Suffix " + names[n]);
}
rejectsItem(null, "TextFrame named with -BC or _BC");
item = barcodeItem("N1-BC", raw);
item.typename = "GroupItem";
rejectsItem(item, "TextFrame named with -BC or _BC");
rejectsItem(barcodeItem("N1", raw), "TextFrame named with -BC or _BC");
rejectsItem(barcodeItem("N1-BC-extra", raw), "TextFrame named with -BC or _BC");
rejectsItem(barcodeItem("N1-BC ", raw), "TextFrame named with -BC or _BC");
item = barcodeItem("N1-BC", raw);
item.textRange.characters[1].characterAttributes.textFont.family = "Arial";
rejectsItem(item, "on every character");
item = barcodeItem("N1-BC", raw);
item.textRange.characters[0].characterAttributes.textFont.style = "Bold";
rejectsItem(item, "on every character");
item = barcodeItem("N1-BC", raw);
item.textRange = null;
rejectsItem(item, "on every character");
rejectsItem(barcodeItem("N1-BC", ""), "on every character");
rejectsItem(barcodeItem("N1-BC", glyphs([104, 33, 34, 35, 2, 106])), "Checksum FAIL");
check(decodeBarcodeTextFrame(barcodeItem("N1-BC", glyphs([104, 50, 26, 0, 106]))).text === "R:",
    "TextFrame wrapper preserves space checksum");
WScript.Echo("PASS: Libre Barcode 128 decoder and named TextFrame fixtures");
