// Run only when explicitly requested:
// cscript.exe //nologo //E:JScript tests\view-state.test.js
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
eval([readHelper("copyBounds"), readHelper("getFrameContainerVisibility"),
    readHelper("setFrameContainerVisibility"), readHelper("captureExportViews"),
    readHelper("restoreDocumentState"), readHelper("exportFrames")].join("\n"));
var CONFIG = { fitArtboardBeforeExport: true, exportArtboardIndex: 0, redrawSkuPrefixes: [] };
var ExportType = { JPEG: "JPEG" };
var activeDoc = null;
var menuCalls = 0;
var exportCalls = 0;
var failFit = false;
var failExport = false;
var failRestore = false;
var app = {
    redraw: function () {},
    executeMenuCommand: function (command) {
        check(command === "fitin", "Wrong menu command");
        check(activeDoc.activeIndex === 0, "Fit must use configured export artboard");
        check(activeDoc.artboards[0].artboardRect[2] === 500, "Fit must precede frame clipping");
        menuCalls++;
        activeDoc.views[0].zoom = 0.5;
        activeDoc.views[0].centerPoint = [250, 250];
        if (failFit) { throw new Error("FIT_FAILURE"); }
    }
};
function check(condition, message) { if (!condition) { throw new Error(message); } }
function beginFilenameStep() { return 0; }
function endFilenameStep() {}
function collectBorderLayers() {}
function collectFrameNamedItems() {}
function collectH016VisibleLayers() {}
function createExportOptions() { return {}; }
function matchesSkuPrefix() { return false; }
function shouldRefreshLiveText() { return false; }
function appendLog() {}
function ensureOrderFolder(folder) { return folder; }
function createOutputFile() { return { fsName: "mock.jpg" }; }
function exportMixedGroups() {}
function makeDoc() {
    var doc = { layers: [], views: [{ zoom: 2, centerPoint: [12, 34] }], activeIndex: 1 };
    doc.artboards = [{ artboardRect: [0, 500, 500, 0] }];
    doc.artboards.getActiveArtboardIndex = function () { return doc.activeIndex; };
    doc.artboards.setActiveArtboardIndex = function (index) {
        if (failRestore && index === 1) { throw new Error("RESTORE_FAILURE"); }
        doc.activeIndex = index;
    };
    doc.activate = function () { activeDoc = doc; };
    doc.exportFile = function () {
        exportCalls++;
        check(!CONFIG.fitArtboardBeforeExport || menuCalls === 1, "Export must follow fit");
        if (failExport) { throw new Error("EXPORT_FAILURE"); }
    };
    return doc;
}
function runCase(fitFailure, exportFailure, restoreFailure, enabled) {
    failFit = fitFailure;
    failExport = exportFailure;
    failRestore = restoreFailure;
    menuCalls = 0;
    exportCalls = 0;
    CONFIG.fitArtboardBeforeExport = enabled;
    var doc = makeDoc();
    var layer = { typename: "Layer", visible: true };
    var error = "";
    try {
        exportFrames(doc, layer, [{ bounds: [10, 90, 80, 10], frame: 1, number: "001", orderId: "123" }],
            {}, "1215", "N018", { exported: 0 }, function () {});
    } catch (caught) { error = caught.message; }
    check(doc.artboards[0].artboardRect[2] === 500 && layer.visible, "Document state was not restored");
    check(doc.views[0].zoom === 2 && doc.views[0].centerPoint.join(",") === "12,34", "View was not restored");
    check(menuCalls === (enabled ? 1 : 0), "Fit config was ignored");
    check(exportCalls === (fitFailure ? 0 : 1), "Unexpected export after fit failure");
    check(!fitFailure || error.indexOf("FIT_FAILURE") >= 0, "Original fit error lost");
    check(!exportFailure || error.indexOf("EXPORT_FAILURE") >= 0, "Original export error lost");
    check(!restoreFailure || error.indexOf("RESTORE_FAILURE") >= 0, "Restoration error lost");
    check(fitFailure || exportFailure || restoreFailure || !error, "Unexpected error: " + error);
}
try {
    runCase(false, false, false, true);
    runCase(true, false, false, true);
    runCase(false, true, false, true);
    runCase(false, true, true, true);
    runCase(false, false, false, false);
    failRestore = false;
    var doc = makeDoc();
    var views = captureExportViews(doc);
    doc.views[0].centerPoint[0] = 99;
    check(views[0].center[0] === 12, "Snapshot must copy center coordinates");
    var secondView = { zoom: 0.1, centerPoint: [0, 0] };
    var errors = restoreDocumentState(doc, { typename: "Layer", visible: false }, {
        bounds: [0, 500, 500, 0], frameVisible: true, borderLayers: [], frameItems: [],
        h016VisibleLayers: [], activeArtboardIndex: 1, redrawEnabled: false, viewFitApplied: true,
        viewStates: [{ view: null, zoom: 1, center: [0, 0] }, { view: secondView, zoom: 3, center: [7, 8] }]
    });
    check(errors.length === 2, "Zoom and center restoration must be attempted independently");
    check(secondView.zoom === 3 && secondView.centerPoint.join(",") === "7,8", "Later views must still restore");
    WScript.Echo("PASS: Fit Artboard timing, config, restoration and failure paths");
} catch (error) {
    WScript.Echo("FAIL: " + error.message);
    WScript.Quit(1);
}
