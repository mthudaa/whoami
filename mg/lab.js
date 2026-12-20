"use strict";
// The résumé dialog already provides its own navigation.
const resumeDialog = window.frameElement?.closest("#mg-dialog");
if (resumeDialog) {
  document.querySelector("header").hidden = true;
  document.addEventListener("keydown", event => {
    if (event.key === "Escape" && !event.defaultPrevented && !document.querySelector("dialog[open]")) {
      event.preventDefault();
      resumeDialog.close();
    }
  });
}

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
const profiles = {
  "gf180mcuD": {
    "routed": {
      "nfet_03v3": [
        "nmos",
        [
          "d",
          "g",
          "s",
          "b"
        ]
      ],
      "pfet_03v3": [
        "pmos",
        [
          "d",
          "g",
          "s",
          "b"
        ]
      ],
      "ppolyf_u": [
        "res",
        [
          "p",
          "n",
          "body"
        ]
      ],
      "ppolyf_u_1k": [
        "res",
        [
          "p",
          "n",
          "body"
        ]
      ],
      "cap_mim_2f0_m4m5_noshield": [
        "cap",
        [
          "p",
          "n"
        ]
      ],
      "cap_mim_1f0_m2m3_noshield": [
        "cap",
        [
          "p",
          "n"
        ]
      ],
      "cap_mim_1f5_m2m3_noshield": [
        "cap",
        [
          "p",
          "n"
        ]
      ],
      "cap_mim_2f0_m2m3_noshield": [
        "cap",
        [
          "p",
          "n"
        ]
      ],
      "pnp_10p00x10p00": [
        "bjt",
        [
          "c",
          "b",
          "e"
        ]
      ],
      "pnp_05p00x05p00": [
        "bjt",
        [
          "c",
          "b",
          "e"
        ]
      ],
      "pnp_10p00x00p42": [
        "bjt",
        [
          "c",
          "b",
          "e"
        ]
      ],
      "pnp_05p00x00p42": [
        "bjt",
        [
          "c",
          "b",
          "e"
        ]
      ],
      "npn_10p00x10p00": [
        "bjt",
        [
          "c",
          "b",
          "e",
          "s"
        ]
      ],
      "npn_05p00x05p00": [
        "bjt",
        [
          "c",
          "b",
          "e",
          "s"
        ]
      ],
      "npn_00p54x16p00": [
        "bjt",
        [
          "c",
          "b",
          "e",
          "s"
        ]
      ],
      "npn_00p54x08p00": [
        "bjt",
        [
          "c",
          "b",
          "e",
          "s"
        ]
      ],
      "npn_00p54x04p00": [
        "bjt",
        [
          "c",
          "b",
          "e",
          "s"
        ]
      ],
      "npn_00p54x02p00": [
        "bjt",
        [
          "c",
          "b",
          "e",
          "s"
        ]
      ]
    },
    "native": {
      "diode_n": "diode_nd2ps_03v3",
      "diode_p": "diode_pd2nw_03v3",
      "nmos_hv": "nfet_06v0",
      "pmos_hv": "pfet_06v0",
      "moscap_n": "cap_nmos_03v3",
      "moscap_p": "cap_pmos_03v3",
      "varactor_n": "cap_nmos_03v3_b",
      "varactor_p": "cap_pmos_03v3_b",
      "diff_res_n": "nplus_u",
      "diff_res_p": "pplus_u",
      "metal_res": "rm3"
    },
    "planar": [
      "mom_cap",
      "spiral",
      "differential_inductor",
      "center_tapped_inductor",
      "transformer",
      "balun",
      "transmission_line",
      "coupled_line",
      "loop_antenna"
    ]
  },
  "sky130A": {
    "routed": {
      "sky130_fd_pr__nfet_01v8": [
        "nmos",
        [
          "d",
          "g",
          "s",
          "b"
        ]
      ],
      "sky130_fd_pr__pfet_01v8": [
        "pmos",
        [
          "d",
          "g",
          "s",
          "b"
        ]
      ],
      "sky130_fd_pr__res_xhigh_po_1p41": [
        "res",
        [
          "p",
          "n",
          "body"
        ]
      ],
      "sky130_fd_pr__res_xhigh_po_2p85": [
        "res",
        [
          "p",
          "n",
          "body"
        ]
      ],
      "sky130_fd_pr__res_xhigh_po_5p73": [
        "res",
        [
          "p",
          "n",
          "body"
        ]
      ],
      "sky130_fd_pr__cap_mim_m3_1": [
        "cap",
        [
          "p",
          "n"
        ]
      ],
      "sky130_fd_pr__pnp_05v5_W3p40L3p40": [
        "bjt",
        [
          "c",
          "b",
          "e"
        ]
      ],
      "sky130_fd_pr__pnp_05v5_W0p68L0p68": [
        "bjt",
        [
          "c",
          "b",
          "e"
        ]
      ]
    },
    "native": {
      "diode_n": "sky130_fd_pr__diode_pw2nd_05v5",
      "diode_p": "sky130_fd_pr__diode_pd2nw_05v5",
      "nmos_hv": "sky130_fd_pr__nfet_g5v0d10v5",
      "pmos_hv": "sky130_fd_pr__pfet_g5v0d10v5",
      "nmos_lvt": "sky130_fd_pr__nfet_01v8_lvt",
      "pmos_lvt": "sky130_fd_pr__pfet_01v8_lvt",
      "moscap_n": "sky130_fd_pr__nfet_01v8",
      "moscap_p": "sky130_fd_pr__pfet_01v8",
      "varactor_lvt": "sky130_fd_pr__cap_var_lvt",
      "varactor_hvt": "sky130_fd_pr__cap_var_hvt",
      "diff_res_n": "sky130_fd_pr__res_generic_nd",
      "diff_res_p": "sky130_fd_pr__res_generic_pd",
      "metal_res": "sky130_fd_pr__res_generic_m3",
      "poly_0p35": "sky130_fd_pr__res_xhigh_po_0p35",
      "poly_0p69": "sky130_fd_pr__res_xhigh_po_0p69",
      "npn": "sky130_fd_pr__npn_05v5_W1p00L1p00"
    },
    "planar": [
      "mom_cap",
      "spiral",
      "differential_inductor",
      "center_tapped_inductor",
      "transformer",
      "balun",
      "transmission_line",
      "coupled_line",
      "loop_antenna"
    ]
  },
  "ihp-sg13g2": {
    "routed": {
      "sg13_lv_nmos": [
        "nmos",
        [
          "d",
          "g",
          "s",
          "b"
        ]
      ],
      "sg13_lv_pmos": [
        "pmos",
        [
          "d",
          "g",
          "s",
          "b"
        ]
      ],
      "rsil": [
        "res",
        [
          "1",
          "2",
          "bn"
        ]
      ],
      "rppd": [
        "res",
        [
          "1",
          "2",
          "bn"
        ]
      ],
      "rhigh": [
        "res",
        [
          "1",
          "2",
          "bn"
        ]
      ],
      "cap_cmim": [
        "cap",
        [
          "plus",
          "minus"
        ]
      ],
      "npn13G2": [
        "bjt",
        [
          "c",
          "b",
          "e",
          "bn"
        ]
      ],
      "npn13G2l": [
        "bjt",
        [
          "c",
          "b",
          "e",
          "bn"
        ]
      ],
      "npn13G2v": [
        "bjt",
        [
          "c",
          "b",
          "e",
          "bn"
        ]
      ],
      "pnpMPA": [
        "bjt",
        [
          "c",
          "b",
          "e"
        ]
      ]
    },
    "native": {
      "nmos_lv": "sg13_lv_nmos",
      "nmos_hv": "sg13_hv_nmos",
      "pmos_lv": "sg13_lv_pmos",
      "pmos_hv": "sg13_hv_pmos"
    },
    "planar": [
      "mom_cap",
      "spiral",
      "differential_inductor",
      "center_tapped_inductor",
      "transformer",
      "balun",
      "transmission_line",
      "coupled_line",
      "loop_antenna"
    ]
  },
  "ihp-sg13cmos5l": {
    "routed": {
      "sg13_lv_nmos": [
        "nmos",
        [
          "d",
          "g",
          "s",
          "b"
        ]
      ],
      "sg13_lv_pmos": [
        "pmos",
        [
          "d",
          "g",
          "s",
          "b"
        ]
      ],
      "rsil": [
        "res",
        [
          "1",
          "2",
          "bn"
        ]
      ],
      "rppd": [
        "res",
        [
          "1",
          "2",
          "bn"
        ]
      ],
      "rhigh": [
        "res",
        [
          "1",
          "2",
          "bn"
        ]
      ],
      "cap_cmomf": [
        "cap",
        [
          "plus",
          "minus"
        ]
      ],
      "pnpMPA": [
        "bjt",
        [
          "c",
          "b",
          "e"
        ]
      ]
    },
    "native": {
      "nmos_lv": "sg13_lv_nmos",
      "nmos_hv": "sg13_hv_nmos",
      "pmos_lv": "sg13_lv_pmos",
      "pmos_hv": "sg13_hv_pmos"
    },
    "planar": [
      "mom_cap",
      "spiral",
      "differential_inductor",
      "center_tapped_inductor",
      "transformer",
      "balun",
      "transmission_line",
      "coupled_line",
      "loop_antenna"
    ]
  }
};
const maxSource = 256 * 1024;
const names = ["Magic DRC", "KLayout DRC", "LVS", "PEX extraction", "Connectivity"];
let busy = false;


// The opaque job handle stays in this tab. A new input invalidates the old download.
let activeJob = null;
let exampleArchive = null;
let expiryTimer;
let pendingArchive;

// Preview and manual download share one request per live result. Failed requests
// are retryable, and handles never appear in URLs or persistent storage.
function getArchive() {
  if (pendingArchive) return pendingArchive;
  const job = activeJob;
  const response = exampleArchive
    ? fetch("examples/" + exampleArchive, {signal: AbortSignal.timeout(30000)})
    : request({job, download:"zip"}, 120000);
  const loading = response.then(async res => {
    if (job && job === activeJob && res.status === 404)
      setDownload(null, "Download expired. Run the layout again.");
    if (!res.ok || (job && res.headers.get("Content-Type") !== "application/zip"))
      throw Error("Archive unavailable");
    return res.blob();
  }).catch(error => {
    if (pendingArchive === loading) pendingArchive = null;
    throw error;
  });
  pendingArchive = loading;
  return loading;
}
const zipButton = el("download");
const downloadNote = el("downloadNote");

function setDownload(job, note, archive = null) {
  clearTimeout(expiryTimer);
  pendingArchive = null;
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
  const cell = editor.value.match(/^\.(?:device|centroid) (\w+)/m)?.[1] || editor.value.match(/^\s*\.subckt\s+([A-Za-z][A-Za-z0-9_]{0,23})\b/im)?.[1] || "design";
  const link = document.createElement("a");
  link.download = "mg-" + cell + suffix;
  link.href = URL.createObjectURL(blob);
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

el("saveSource").onclick = () => {
  const circuit = flow.value === "circuit";
  saveBlob(new Blob([editor.value], {type:"text/plain;charset=utf-8"}), circuit ? ".spice" : ".mg");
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
    const archive = await getArchive();
    if (job !== activeJob) return;
    saveBlob(archive, "-" + processSelect.value + ".zip");
    downloadNote.textContent = "Download started. Open the GDS in KLayout.";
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
  if (sample && processSelect.value === "gf180mcuD" && el("well").value === "auto" && data === samples[sample] && editor.value === data.spice) {
    setDownload(null, "Download the verified example directly. No live run needed.", data.archive);
  } else if (job && data.state === "done" && data.downloadable) {
    setDownload(job, "GDS, SPICE, extracted network, preview and checks · Available for 10 minutes.");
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
  el("checks").replaceChildren(...(data.checkLabels || names).map((name, i) => {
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
  el("placeholder").textContent = data.message || "Run layout to preview your design.";
  layoutViewer.show({
    image: sample ? sample + ".png" : data.image ? "data:image/png;base64," + data.image : null,
    archive: activeJob || exampleArchive ? getArchive() : null,
    pdk: processSelect.value
  });
}

function count() {
  const lines = editor.value.split("\n");
  const n = lines.length;
  const devices = lines.filter(line => /^\s*x/i.test(line)).length;
  el("lines").textContent = Array.from({length:n}, (_,i) => i+1).join("\n");
  el("count").textContent = editor.value.length > maxSource
    ? "Over 256 KiB"
    : flow.value !== "circuit" ? "Generator input" : devices + (devices === 1 ? " instance" : " instances") + " · " + n + " lines";
  el("lines").scrollTop = editor.scrollTop;
}
const processSelect = el("pdk");
const flow = el("flow");
const library = el("example");
const drafts = new Map();
let current = "";
let template = "";
function requestText() {
  const pdk = processSelect.value;
  return (pdk === "gf180mcuD" ? "" : ".pdk " + pdk + "\n")
    + (flow.value === "circuit" && el("well").value === "dnwell" ? ".isolation dnwell\n" : "")
    + editor.value;
}
function updateLabels() {
  const mode = flow.value;
  el("sourceTitle").textContent = mode === "circuit" ? "Netlist" : "Generator request";
  el("modeTag").textContent = {circuit:"Professional + Hybrid",device:"RC + 27 °C sweep",centroid:"Matched array"}[mode];
  el("saveSource").textContent = mode === "circuit" ? "Save SPICE" : "Save request";
  el("run").textContent = {circuit:"Generate →",device:"Characterize →",centroid:"Build array →"}[mode];
  el("wellLabel").hidden = mode !== "circuit";
  el("well").disabled = processSelect.value === "ihp-sg13cmos5l";
  el("process").textContent = processSelect.selectedOptions[0].textContent;
}
function preset(kind) {
  const g2 = processSelect.value === "ihp-sg13g2";
  if (kind === "mom_cap") return "fingers=12 width_um=" + (g2 ? 2 : 1) + " spacing_um=" + (g2 ? 2 : 1) + " length_um=30";
  if (kind.endsWith("_line")) return "length_um=200 width_um=6 spacing_um=3";
  if (profiles[processSelect.value].planar.includes(kind))
    return "outer_um=160 shape=octagon width_um=" + (g2 ? 4 : 6) + " spacing_um=" + (g2 ? 3 : 2) + (kind === "loop_antenna" ? "" : " turns=3");
  if (kind === "npn") return "";
  if (kind.startsWith("poly_")) return "length_um=6";
  if (processSelect.value.startsWith("ihp")) return "width_um=1 length_um=" + (kind.endsWith("_hv") ? 0.5 : 0.18);
  return "width_um=2 length_um=" + (kind.includes("res") ? 6 : 1);
}
function circuit(key) {
  const pdk = processSelect.value;
  const gf = pdk === "gf180mcuD";
  const sky = pdk === "sky130A";
  const ihp = pdk.startsWith("ihp");
  const models = profiles[pdk].routed;
  const model = type => Object.keys(models).find(m => models[m][0] === type);
  if (key === "custom") return "";
  if (samples[key]) {
    let deck = samples[key].spice.replaceAll("nfet_03v3", model("nmos")).replaceAll("pfet_03v3", model("pmos"));
    if (ihp) deck = deck.replaceAll("nf=", "ng=");
    return sky ? deck.replace(/(\d)u\b/g, "$1") : deck;
  }
  function passive(m) {
    const cap = models[m][0] === "cap";
    if (gf) return cap ? "c_width=5u c_length=5u" : "r_width=1u r_length=4u";
    if (sky) return cap ? "w=5 l=5" : "w=" + m.split("_").pop().replace("p",".") + " l=5";
    return cap ? "w=4u l=4u" : "w=1u l=4u";
  }
  if (key === "rc") {
    const r = model("res"), c = model("cap");
    return [".subckt rc_filter VIN VOUT VSS","XR1 VIN VOUT VSS "+r+" "+passive(r),
      "XC1 VOUT VSS "+c+" "+passive(c)+" m=4",".ends rc_filter"].join("\n");
  }
  const [family, pins] = models[key];
  if (family === "pmos") return circuit("inv");
  const letter = {nmos:"M",pmos:"M",cap:"C",res:"R",bjt:"Q"}[family];
  const extra = {npn13G2:"we=70n le=0.9u",npn13G2l:"we=70n le=1u",npn13G2v:"we=120n le=1u",pnpMPA:"a=2p p=6u"};
  const params = letter === "M" ? (sky ? "w=2 l=0.5" : "w=2u l=0.5u") : letter === "Q" ? extra[key] || "" : passive(key);
  const nodes = {nmos:"OUT IN VSS VSS",pmos:"OUT IN VDD VDD",res:"P N VSS",cap:"P VSS",bjt:pins.length===4 ? "C B E VSS" : "VSS B E"}[family];
  const ports = [...new Set(nodes.split(" "))].join(" ");
  return [".subckt unit "+ports, ("X"+letter+"1 "+nodes+" "+key+" "+params).trim(),".ends unit"].join("\n");
}
function selectTemplate(reset=false) {
  if (current && !reset) drafts.set(current, editor.value);
  const pdk = processSelect.value, mode = flow.value, key = library.value;
  current = [pdk,mode,key].join("/");
  const catalog = profiles[pdk];
  let hint;
  if (mode === "device") {
    template = (".device "+key+" "+preset(key)).trim();
    hint = "Edit dimensions in µm on one line. " + (catalog.native[key] || "Planar RC and terminal checks only. No EM simulation.");
  } else if (mode === "centroid") {
    const family = catalog.routed[key][0];
    template = ".centroid "+family+" model="+key+" counts=4,4"+(family==="res" ? " connection=parallel" : "");
    hint = "Edit counts per group. Optional width_um and length_um set the unit size." +
      (family==="cap" ? " Automatic 2D grid. To set the grid, try counts=8,8 rows=4 cols=4." : "") +
      (family==="res" ? " Connections include parallel, matched and series." : "");
  } else {
    template = circuit(key);
    hint = "Edit the flat subcircuit. Use m=4 for four parallel passive units. " +
      (pdk==="sky130A" ? "Use dimensions in µm." : pdk.startsWith("ihp") ? "Use ng for MOS fingers." : "Use nf for MOS fingers.");
  }
  if (mode === "circuit" && catalog.routed[key]?.[0] === "bjt") {
    hint = "Experimental BJT layout. Some fixed cells fail DRC, LVS or RC extraction. Downloads require passing checks.";
  }
  if (key.includes("_m2m3_")) hint = "GF180 MIM option A uses verification deck F. " + hint;
  if (mode === "circuit" && catalog.routed[key]?.[0] === "pmos") hint = "The inverter provides a substrate ground for the PMOS. " + hint;
  el("help").textContent = hint;
  editor.value = reset ? template : drafts.get(current) ?? template;
  updateLabels();
  refreshEditor();
}
function refreshEditor() {
  el("validation").hidden = true;
  count();
  const key = library.value;
  const saved = processSelect.value==="gf180mcuD" && el("well").value==="auto" &&
    flow.value==="circuit" && samples[key] && editor.value===samples[key].spice;
  show(saved ? samples[key] : {}, saved ? key : null);
}
function rebuild() {
  const catalog = profiles[processSelect.value];
  library.replaceChildren();
  function group(label, items) {
    const group = document.createElement("optgroup");
    group.label = label;
    for (const [value, text] of items) group.append(new Option(text, value));
    library.append(group);
  }
  if (flow.value==="circuit") {
    el("libraryTitle").textContent = "Circuit or primitive";
    group("Circuits", [["ota","5T OTA"],["inv","Inverter"],["rc","RC filter · 4 parallel capacitors"],["custom","Custom SPICE"]]);
    for (const type of ["nmos","pmos","cap","res","bjt"]) {
      const items = Object.entries(catalog.routed).filter(([,v]) => v[0]===type);
      group(type.toUpperCase(), items.map(([k]) => [k,k]));
    }
  } else if (flow.value==="device") {
    el("libraryTitle").textContent = "Standalone device";
    group("Native", Object.entries(catalog.native).map(([k,v])=>[k,k+" · "+v]));
    group("Planar", catalog.planar.map(k=>[k,k.replaceAll("_"," ")]));
  } else {
    el("libraryTitle").textContent = "Array unit";
    group("Matched devices",Object.entries(catalog.routed).filter(([,v])=>v[0]!=="bjt").map(([k])=>[k,k]));
  }
  el("well").value="auto";
  selectTemplate();
  displayCatalog();
}
const pinOrder = {
  diode_n:"A K", diode_p:"A K SUB", metal_res:"P N", npn:"C B E",
  mom_cap:"P N SUB", spiral:"P N", differential_inductor:"P N", center_tapped_inductor:"P N CT",
  transformer:"P1 P2 S1 S2", balun:"P1 P2 S1 S2 CT", transmission_line:"GND IN OUT",
  coupled_line:"GND IN1 OUT1 IN2 OUT2", loop_antenna:"P N"
};
function devicePins(kind) {
  if (pinOrder[kind]) return pinOrder[kind];
  if (/^(moscap|varactor)/.test(kind)) return "G S B";
  if (/^(diff_res|poly_)/.test(kind)) return "P N B";
  return "D G S B";
}
function displayCatalog() {
  const catalog = profiles[processSelect.value];
  const search = el("modelSearch").value.trim().toLowerCase();
  const items = [];
  const group = el("modelGroup").value;
  for (const [model, [family, pins]] of Object.entries(catalog.routed)) {
    const modes = family === "bjt" ? ["circuit"] : ["circuit", "centroid"];
    items.push([model, family === "bjt" ? "BJT · experimental" : family.toUpperCase(), pins.join(" ").toUpperCase(), model, modes]);
  }
  for (const [kind, model] of Object.entries(catalog.native))
    items.push([model, kind, devicePins(kind), kind, ["device"]]);
  for (const kind of catalog.planar)
    items.push([kind, "Planar", devicePins(kind), kind, ["device"]]);
  const body = el("modelList");
  body.replaceChildren();
  for (const [model, type, pins, key, modes] of items) {
    if (group && !modes.includes(group)) continue;
    if (!(model+" "+type+" "+pins+" "+model.replaceAll("_"," ")).toLowerCase().includes(search)) continue;
    const row = document.createElement("tr");
    for (const value of [model, type, pins]) {
      const td = document.createElement("td");
      td.textContent = value;
      row.append(td);
    }
    const controls = document.createElement("td");
    for (const mode of modes) {
      const button = document.createElement("button");
      button.textContent = {circuit:"SPICE",centroid:"Array",device:"Device"}[mode];
      button.disabled = busy;
      button.setAttribute("aria-label", "Load "+model+" "+button.textContent+" example");
      button.onclick = () => {
        if (busy) return;
        flow.value = mode;
        rebuild();
        library.value = key;
        selectTemplate();
        document.querySelector(".selectors").scrollIntoView({block:"start"});
        editor.focus({preventScroll:true});
      };
      controls.append(button);
    }
    row.append(controls);
    body.append(row);
  }
  const pdk = processSelect.selectedOptions[0].textContent;
  el("catalogTitle").textContent = pdk + " device models";
  el("modelCount").textContent = body.childElementCount + " of " + items.length + " entries";
}
el("modelSearch").oninput = displayCatalog;
el("modelGroup").onchange = displayCatalog;

processSelect.onchange = flow.onchange = rebuild;
library.onchange = () => selectTemplate();
el("well").onchange = refreshEditor;
editor.oninput = refreshEditor;
editor.onscroll = () => { el("lines").scrollTop = editor.scrollTop; };
el("reset").onclick = () => selectTemplate(true);
rebuild();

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
function request(payload, timeoutMs = 15000) {
  return fetch(API, {method:"POST", headers:{"Content-Type":"application/json"},
    credentials:"omit", body:JSON.stringify(payload), signal:AbortSignal.timeout(timeoutMs)});
}

async function post(payload) {
  const r = await request(payload);
  const body = await r.json();
  if (!r.ok) throw new Error(body.error || "Request failed.");
  return body;
}

async function run(validateOnly = false) {
  if (busy) return;
  if (requestText().length > maxSource || /[^\x00-\x7f]/.test(editor.value)) {
    show({state:"invalid",message:"Use ASCII SPICE up to 256 KiB. Your text has been kept in the editor."});
    editor.focus();
    return;
  }
  if (!editor.value.trim()) {
    show({state:"invalid",message:"Paste a SPICE subcircuit or load an example."});
    editor.focus();
    return;
  }
  const consent = el("reviewConsent");
  if (/^\s*\.(?:pdk|isolation)\b/im.test(editor.value)) {
    show({state:"invalid", message:"Select the process and isolation above. Remove .pdk or .isolation from the editor."});
    return;
  }
  if (!consent.checked) {
    consent.setCustomValidity("Please agree to private design review before submitting.");
    consent.focus();
    consent.reportValidity();
    return;
  }
  consent.setCustomValidity("");
  const validation = el("validation");
  validation.hidden = true;
  busy = true;
  displayCatalog();
  editor.readOnly = true;
  for (const id of ["example","reset","run","validate","reviewConsent","pdk","flow","well"]) el(id).disabled = true;
  el("run").textContent = "Checking SPICE…";
  if (!validateOnly) show({message:"Validating your subcircuit…"});
  try {
    const payload = {spice:requestText(), review:"private-review-v1"};
    if (validateOnly) {
      const result = await post({...payload, validate:true});
      if (result.state !== "validated") throw Error("Validation unavailable.");
      const label = result.devices === 1 ? "device" : "devices";
      validation.textContent = "Input valid · " + result.pdk + " · " + result.devices + " " + label
        + ". Physical checks run during generation.";
      validation.classList.remove("error");
      validation.hidden = false;
      return;
    }
    const {job} = await post(payload);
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
    if (validateOnly) {
      validation.textContent = msg;
      validation.classList.add("error");
      validation.hidden = false;
    } else {
      show({state:"invalid",message:msg});
    }
  } finally {
    busy = false;
    displayCatalog();
    editor.readOnly = false;
    for (const id of ["example","reset","run","validate","reviewConsent","pdk","flow","well"]) el(id).disabled = false;
    updateLabels();
    health();
  }
}
el("reviewConsent").onchange = event => event.target.setCustomValidity("");
el("validate").onclick = () => run(true);
el("run").onclick = () => run();
editor.onkeydown = e => {
  if ((e.ctrlKey || e.metaKey) && e.key === "Enter") run();
};
health();
