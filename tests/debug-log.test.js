// Run only when explicitly requested:
// cscript.exe //nologo //E:JScript tests\debug-log.test.js
var fso = new ActiveXObject("Scripting.FileSystemObject");
var root = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName));
var stream = new ActiveXObject("ADODB.Stream");
stream.Type = 2;
stream.Charset = "utf-8";
stream.Open();
var scriptName = "GC-AutoCapture.js";
stream.LoadFromFile(root + "\\" + scriptName);
var source = stream.ReadText();
stream.Close();
var start = source.indexOf("    var startupLogFiles =");
var end = source.indexOf("    // Change project defaults here.", start);
if (start < 0 || end < 0) { throw new Error("Missing debug helpers"); }
eval(source.substring(start, end));
var folders = {};
var files = {};
var failedFolder = "";
var failedOpen = "";
var failedWrite = "";
var throwWrite = "";
var CONFIG = { debugFolderPath: ["G:/debug", "logs/debugs"] };
function check(condition, message) { if (!condition) { throw new Error(message); } }
function formatDateTime() { return "20261216_120000"; }
function key(path) { return String(path).replace(/\\/g, "/").toLowerCase(); }
function Folder(path) {
    this.fsName = key(path);
    this.exists = folders[this.fsName] === true;
    this.create = function () {
        if (this.fsName === failedFolder) { return false; }
        var parent = this.fsName.substring(0, this.fsName.lastIndexOf("/"));
        if (!folders[parent]) { return false; }
        folders[this.fsName] = true;
        this.exists = true;
        return true;
    };
}
function File(path) {
    this.fsName = key(path);
    this.open = function (mode) {
        check(mode === "a" && this.encoding === "UTF-8", "Must append UTF-8");
        if (this.fsName === failedOpen) { return false; }
        if (!files[this.fsName]) { files[this.fsName] = { lines: [], closes: 0 }; }
        return true;
    };
    this.writeln = function (line) {
        if (this.fsName === throwWrite) { throw new Error("WRITE_FAILURE"); }
        if (this.fsName === failedWrite) { return false; }
        files[this.fsName].lines.push(line);
        return true;
    };
    this.close = function () { files[this.fsName].closes++; };
}
function reset() {
    startupLogFiles = [];
    startupLogLines = [];
    folders = { "g:": true, "c:": true, "c:/out": true, "c:/out/logs": true,
        "c:/other": true, "c:/other/logs": true };
    files = {};
    failedFolder = failedOpen = failedWrite = throwWrite = "";
    CONFIG.debugFolderPath = ["G:/debug", "logs/debugs"];
}
var suffix = "/AutoCapture_Debug_20261216_120000.log";
var fixed = key("G:/debug" + suffix);
var local = key("C:/out/logs/debugs" + suffix);
try {
    reset();
    setStartupLogFolders(null);
    startupLog("before START");
    check(files[fixed].lines.length === 1, "Fixed path must receive startup event");
    check(!folders["c:/out/logs/debugs"], "Cancel before START must not create local debug folder");
    setStartupLogFolders(new Folder("C:/out"));
    check(files[local].lines[0] === files[fixed].lines[0], "Replay must preserve startup timestamp");
    startupLog("after START");
    setStartupLogFolders(new Folder("C:/out"));
    check(files[fixed].lines.length === 2 && files[local].lines.length === 2, "START must not duplicate history");
    CONFIG.debugFolderPath.push("g:\\debug");
    setStartupLogFolders(new Folder("C:/out"));
    startupLog("third");
    check(files[fixed].lines.length === 3, "Equivalent paths must not duplicate output");
    setStartupLogFolders(new Folder("C:/other"));
    startupLog("other destination");
    check(files[local].lines.length === 3, "Previous destination must stop receiving new events");
    check(files[key("C:/other/logs/debugs" + suffix)].lines.length === 4, "New destination must receive history");

    reset();
    failedFolder = "g:/debug";
    setStartupLogFolders(null);
    startupLog("network unavailable");
    setStartupLogFolders(new Folder("C:/out"));
    check(files[local].lines.length === 1, "Missing fixed folder must not block local debug");

    reset();
    failedOpen = fixed;
    setStartupLogFolders(null);
    startupLog("pending");
    setStartupLogFolders(new Folder("C:/out"));
    check(files[local].lines.length === 1, "Open failure must not block another destination");
    failedOpen = "";
    startupLog("recovered");
    check(files[fixed].lines.length === 2 && files[local].lines.length === 2, "Recovery must flush only its backlog");
    failedWrite = fixed;
    startupLog("write returned false");
    failedWrite = "";
    startupLog("write retried");
    check(files[fixed].lines.length === 4 && files[local].lines.length === 4, "Retry writes independently");
    var closes = files[fixed].closes;
    throwWrite = fixed;
    startupLog("write threw");
    check(files[fixed].closes === closes + 1 && files[local].lines.length === 5, "Close on error and continue others");
    throwWrite = "";
    flushStartupLog();
    check(files[fixed].lines.length === 5, "Thrown write must retain pending event");

    reset();
    failedFolder = "c:/out/logs/debugs";
    setStartupLogFolders(null);
    startupLog("startup");
    setStartupLogFolders(new Folder("C:/out"));
    startupLog("local unavailable");
    check(files[fixed].lines.length === 2 && !files[local], "Local failure must preserve fixed logging");
    failedFolder = "";
    setStartupLogFolders(new Folder("C:/out"));
    check(files[local].lines.length === 2, "Folder recovery must replay history");

    reset();
    CONFIG.debugFolderPath = "G:/debug";
    setStartupLogFolders(null);
    startupLog("legacy string");
    check(files[fixed].lines.length === 1, "String config must remain supported");
    WScript.Echo("PASS: multi-destination debug logging | " + scriptName);
} catch (error) {
    WScript.Echo("FAIL: " + error.message);
    WScript.Quit(1);
}
