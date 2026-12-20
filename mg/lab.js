"use strict";
// Previews from verified MG runs on the demo worker.
const samples = {
  "ota": {
    "spice": ".subckt ota VDD VSS INN INP OUT VB\nXM1 N1 INN TAIL VSS nfet_03v3 W=2u L=1u\nXM2 OUT INP TAIL VSS nfet_03v3 W=2u L=1u\nXM3 N1 N1 VDD VDD pfet_03v3 W=4u L=1u\nXM4 OUT N1 VDD VDD pfet_03v3 W=4u L=1u\nXM5 TAIL VB VSS VSS nfet_03v3 W=2u L=1u\n.ends ota",
    "state": "done",
    "message": "Professional + Hybrid \u00b7 Physical checks passed.",
    "checks": [
      true,
      true,
      true,
      true,
      true
    ],
    "devices": 5,
    "profile": "professional",
    "placement": "hybrid",
    "routing": "unified",
    "centroids": 2,
    "size": [
      18.0,
      29.52
    ],
    "area": 531.36,
    "wire": 142.96,
    "capacitance": 38.9701,
    "elapsed": 13.9,
    "archive": "mg-ota-gf180mcuD.zip"
  },
  "inv": {
    "spice": ".subckt inv IN OUT VDD VSS\nXM1 OUT IN VSS VSS nfet_03v3 W=2u L=0.5u nf=2\nXM2 OUT IN VDD VDD pfet_03v3 W=4u L=0.5u nf=2\n.ends inv",
    "state": "done",
    "message": "Professional + Hybrid \u00b7 Physical checks passed.",
    "checks": [
      true,
      true,
      true,
      true,
      true
    ],
    "devices": 2,
    "profile": "professional",
    "placement": "hybrid",
    "routing": "unified",
    "centroids": 0,
    "size": [
      20.6,
      20.6
    ],
    "area": 424.36,
    "wire": 73.68,
    "capacitance": 14.5532,
    "elapsed": 12.9,
    "archive": "mg-inv-gf180mcuD.zip"
  }
};
const API = "https://huda.tailab2252.ts.net/mg-demo/api";
const el = id => document.getElementById(id);
const editor = el("spice");
const maxSource = 64 * 1024;
const pic = el("layout");
const names = ["Magic DRC", "KLayout DRC", "LVS", "PEX extraction", "Connectivity"];
let scale = 1;
let busy = false;
let original = "ota";

function zoom(factor) {
  scale = Math.min(5, Math.max(1, factor));
  pic.style.width = scale * 100 + "%";
  pic.style.height = scale * 100 + "%";
  const pane = el("canvas");
  pane.scrollLeft = (pane.scrollWidth - pane.clientWidth) / 2;
  pane.scrollTop = (pane.scrollHeight - pane.clientHeight) / 2;
}
el("plus").onclick = () => zoom(scale * 1.5);
el("minus").onclick = () => zoom(scale / 1.5);
el("fit").onclick = () => zoom(1);

// The opaque job handle stays in this tab. A new input invalidates the old download.
let activeJob = null;
let exampleArchive = null;
let expiryTimer;
const zipButton = el("download");
const downloadNote = el("downloadNote");

function setDownload(job, note, archive = null) {
  clearTimeout(expiryTimer);
  activeJob = job;
  exampleArchive = archive;
  zipButton.disabled = !job && !archive;
  zipButton.textContent = "Download ZIP";
  downloadNote.textContent = note;
  if (job) {
    expiryTimer = setTimeout(() => setDownload(null, "Download expired. Run the layout again."), 600000);
  }
}

function saveBlob(blob, suffix) {
  const cell = editor.value.match(/^\s*\.subckt\s+([A-Za-z][A-Za-z0-9_]{0,23})\b/im)?.[1] || "design";
  const link = document.createElement("a");
  link.download = "mg-" + cell + suffix;
  link.href = URL.createObjectURL(blob);
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

el("saveSource").onclick = () => {
  saveBlob(new Blob([editor.value], {type:"text/plain;charset=utf-8"}), ".spice");
};
zipButton.onclick = async () => {
  if (exampleArchive) {
    // Same-origin example files stay available when the compute host is offline.
    const link = document.createElement("a");
    link.href = "examples/" + exampleArchive;
    link.download = exampleArchive;
    document.body.append(link);
    link.click();
    link.remove();
    return;
  }
  const job = activeJob;
  if (!job) return;
  zipButton.disabled = true;
  zipButton.textContent = "Downloading…";
  try {
    const response = await request({job, download:"zip"});
    if (job !== activeJob) return;
    if (response.status === 404) {
      setDownload(null, "Download expired. Run the layout again.");
      return;
    }
    if (!response.ok || response.headers.get("Content-Type") !== "application/zip") {
      throw new Error("Archive unavailable");
    }
    const archive = await response.blob();
    if (job !== activeJob) return;
    saveBlob(archive, "-gf180mcuD.zip");
    downloadNote.textContent = "Download started. Open demo.gds in KLayout.";
  } catch {
    if (job === activeJob) downloadNote.textContent = "Download failed. Try again before the job expires.";
  } finally {
    if (job === activeJob) {
      zipButton.disabled = false;
      zipButton.textContent = "Download ZIP";
    }
  }
};

function show(data, sample, job) {
  el("saveSource").disabled = !editor.value.trim();
  if (sample && data === samples[sample] && editor.value === data.spice) {
    setDownload(null, "Download the verified example directly. No live run needed.", data.archive);
  } else if (job && data.state === "done" && data.downloadable) {
    setDownload(job, "GDS, SPICE, PEX, preview and checks · Available for 10 minutes after completion.");
  } else if (job && data.state === "done") {
    setDownload(null, "This run has no downloadable archive.");
  } else {
    setDownload(null, "Run the edited circuit to download its verified ZIP, or select a saved example.");
  }
  const ok = data.state === "done";
  const error = ["invalid", "failed"].includes(data.state);
  el("message").textContent = data.message || "Run the current netlist to see the checks.";
  if (data.centroids > 0) {
    el("message").textContent += " Common-centroid groups detected · " + data.centroids;
  }
  el("message").className = error ? "error" : "";
  el("duration").textContent = data.elapsed ? data.devices + " devices · " + data.elapsed + " s" : "";
  el("badge").textContent = sample ? "Saved example" : ok ? "Live result" : error ? "Check required" : "Awaiting result";
  el("badge").className = error ? "error" : ok ? "ok" : "";
  el("checks").replaceChildren(...names.map((name, i) => {
    const item = document.createElement("span");
    item.className = data.checks ? data.checks[i] ? "pass" : "failed" : "";
    item.textContent = name;
    item.setAttribute("aria-label", name + (data.checks?.[i] ? " passed" : " unverified"));
    return item;
  }));
  const metric = (v, unit) => Number.isFinite(v) ? v.toFixed(2) + " " + unit : "—";
  el("area").textContent = metric(data.area, "µm²");
  el("wire").textContent = metric(data.wire, "µm");
  el("cap").textContent = metric(data.capacitance, "fF");
  pic.hidden = !sample && !data.image;
  el("placeholder").hidden = !pic.hidden;
  el("placeholder").textContent = data.message || "Run layout to preview your design.";
  document.querySelector(".zoom").hidden = pic.hidden;
  if (!pic.hidden) {
    pic.src = sample ? sample + ".png" : "data:image/png;base64," + data.image;
    zoom(1);
  } else {
    pic.removeAttribute("src");
  }
}

function count() {
  const lines = editor.value.split("\n");
  const n = lines.length;
  const devices = lines.filter(line => /^\s*x/i.test(line)).length;
  el("lines").textContent = Array.from({length:n}, (_,i) => i+1).join("\n");
  el("count").textContent = editor.value.length > maxSource
    ? "Over 64 KiB"
    : devices + (devices === 1 ? " device" : " devices") + " · " + n + " lines";
  el("lines").scrollTop = editor.scrollTop;
}
function load(key) {
  if (key !== "custom") original = key;
  el("example").value = key;
  editor.value = samples[key]?.spice || "";
  count();
  show(samples[key] || {}, samples[key] ? key : null);
}
el("example").onchange = event => load(event.target.value);
editor.oninput = () => {
  count();
  el("example").value = "custom";
  show({});
};
editor.onscroll = () => { el("lines").scrollTop = editor.scrollTop; };
el("reset").onclick = () => load(original);
load("ota");

async function health() {
  const node = el("health");
  try {
    const r = await fetch(API, {signal: AbortSignal.timeout(7000), credentials:"omit"});
    if (!r.ok || (await r.json()).status !== "online") throw Error();
    node.className = "online";
    node.textContent = "Worker online";
  } catch {
    node.className = "";
    node.textContent = "Worker unreachable · saved examples available";
  }
}
function request(payload) {
  return fetch(API, {method:"POST", headers:{"Content-Type":"application/json"},
    credentials:"omit", body:JSON.stringify(payload), signal:AbortSignal.timeout(15000)});
}

async function post(payload) {
  const r = await request(payload);
  const body = await r.json();
  if (!r.ok) throw new Error(body.error || "Request failed.");
  return body;
}

async function run() {
  if (busy) return;
  if (editor.value.length > maxSource || /[^\x00-\x7f]/.test(editor.value)) {
    show({state:"invalid",message:"Use ASCII SPICE up to 64 KiB. Your text has been kept in the editor."});
    editor.focus();
    return;
  }
  if (!editor.value.trim()) {
    show({state:"invalid",message:"Paste a SPICE subcircuit or load an example."});
    editor.focus();
    return;
  }
  const consent = el("reviewConsent");
  if (!consent.checked) {
    consent.setCustomValidity("Please agree to private design review before submitting.");
    consent.reportValidity();
    return;
  }
  consent.setCustomValidity("");
  busy = true;
  editor.readOnly = true;
  for (const id of ["example","reset","run","reviewConsent"]) el(id).disabled = true;
  el("run").textContent = "Checking SPICE…";
  show({message:"Validating your subcircuit…"});
  try {
    const {job} = await post({spice:editor.value, review:"private-review-v1"});
    if (!job) throw Error("The worker could not accept this job.");
    const start = Date.now();
    while (Date.now()-start < 18*60000) {
      await new Promise(resolve => setTimeout(resolve, 2500));
      const result = await post({job});
      if (!["queued","running"].includes(result.state)) {
        show(result, null, job);
        return;
      }
      const status = result.state === "queued" ? "Waiting in queue" : "Checking netlist, layout and extraction";
      const message = status + " · " + Math.round((Date.now()-start)/1000) + " s";
      el("run").textContent = result.state === "queued" ? "Queued…" : "Running…";
      el("placeholder").textContent = message;
      el("message").textContent = message;
    }
    throw Error("The job did not finish in time.");
  } catch (error) {
    const msg = error instanceof TypeError || error instanceof SyntaxError || error.name === "TimeoutError"
      ? "Cannot reach the demo worker. Please try again later." : error.message;
    show({state:"invalid",message:msg});
  } finally {
    busy = false;
    editor.readOnly = false;
    for (const id of ["example","reset","run","reviewConsent"]) el(id).disabled = false;
    el("run").textContent = "Run layout →";
    health();
  }
}
el("reviewConsent").onchange = event => event.target.setCustomValidity("");
el("run").onclick = run;
editor.onkeydown = e => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") run();
};
health();
