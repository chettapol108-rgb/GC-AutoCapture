// Run only when explicitly requested:
// cscript.exe //nologo //E:JScript tests\debug-timing.test.js
var fso = new ActiveXObject("Scripting.FileSystemObject");
var root = fso.GetParentFolderName(fso.GetParentFolderName(WScript.ScriptFullName));
function loadSource(name) {
    var stream = new ActiveXObject("ADODB.Stream");
    stream.Type = 2;
    stream.Charset = "utf-8";
    stream.Open();
    stream.LoadFromFile(root + "\\" + name);
    var text = stream.ReadText();
    stream.Close();
    return text;
}
function readHelper(source, name) {
    var start = source.indexOf("    function " + name + "(");
    var end = source.indexOf("\n    function ", start + 1);
    if (start < 0 || end < 0) { throw new Error("Missing helper: " + name); }
    return source.substring(start, end);
}
function check(condition, message) { if (!condition) { throw new Error(message); } }
var source = loadSource("GC-AutoCapture.js");
eval([readHelper(source, "formatElapsedDuration"), readHelper(source, "endFilenameStep")].join("\n"));
var CONFIG = { slowStepThresholdMs: 1000 };
var logs = [];
function startupLog(message) { logs.push(message); }
check(formatElapsedDuration(0) === "ElapsedSec=0.000", "Zero seconds");
check(formatElapsedDuration(999) === "ElapsedSec=0.999", "Below threshold");
check(formatElapsedDuration(1000) === "ElapsedSec=1.000", "Exactly one second must not be flagged");
check(formatElapsedDuration(1001) === "ElapsedSec=1.001 | ***", "Above threshold must be flagged");
check(formatElapsedDuration(60901) === "ElapsedSec=60.901 | ***", "Long duration must retain milliseconds");
var NativeDate = Date;
var clock = 0;
var tick = 1501;
Date = function () {
    this.getTime = function () { var value = clock; clock += tick; return value; };
};
try {
    endFilenameStep("SLOW", -2000, "Frame=2");
    check(logs[0] === "FILENAME | AFTER | Step=SLOW | ElapsedSec=2.000 | *** | Frame=2",
        "Step logs must preserve step and detail");
} finally {
    Date = NativeDate;
}
WScript.Echo("PASS: elapsed seconds diagnostics");
