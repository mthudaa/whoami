"use strict";

const layoutViewer = (() => {
  const get = id => document.getElementById(id);
  const canvas = get("layout"), ctx = canvas.getContext("2d");
  const frame = get("viewer"), dialog = get("wideView");
  const list = get("layerList"), ruler = get("ruler");
  const status = get("readout"), zoom = get("magnification");
  const pointers = new Map();
  let version = 0, worker, timer, photo, model, loading;
  let width, height, center, selected, hover, tap, queued = false;
  let measuring = false, marks = [], factor = 1;

  // Draw wells first, then devices, routing and pin markers. Unrecognised
  // layers remain selectable by their exact GDS layer/datatype pair.
  const colors = {
    well:"#456894", implant:"#b575ce", active:"#69dba4", poly:"#ff8269",
    contact:"#ffdf91", via:"#d5ecff", pin:"#ffffff", other:"#91a4bd"
  };
  const metals = ["#3eaffb","#48e4c1","#df9cfa","#ff9257","#f3cf53","#98baff","#ea7aa2"];
  function stack(pdk) {
    const order = new Map();
    function add(id, name, color) {
      order.set(typeof id === "number" ? id + "/0" : id, {name, color, order:order.size});
    }
    function wires(levels, vias) {
      levels.forEach((id, i) => {
        add(id, "Metal " + (i + 1), metals[i]);
        if (vias[i]) add(vias[i], "Via " + (i + 1), colors.via);
      });
    }
    if (pdk === "sky130A") {
      add("235/4", "Boundary", colors.other);
      add("64/18", "Deep N-well", colors.well);
      add("64/20", "N-well", colors.well);
      add("93/44", "N implant", colors.implant);
      add("94/20", "P implant", colors.implant);
      add("95/20", "Nitride cut", colors.other);
      add("89/44", "MIM plate", colors.other);
      add("65/20", "Diffusion", colors.active);
      add("65/44", "Tap", colors.active);
      add("66/20", "Poly", colors.poly);
      add("66/44", "Licon", colors.contact);
      add("67/20", "Local interconnect", "#a6acdc");
      add("67/44", "Mcon", colors.contact);
      wires([68,69,70,71,72].map(n => n + "/20"), [68,69,70,71].map(n => n + "/44"));
      add("70/16", "Metal 3 pin", colors.pin);
    } else if (pdk.startsWith("ihp-")) {
      add("189/4", "Boundary", colors.other);
      add(32, "N buried layer", colors.well);
      add(31, "N-well", colors.well);
      add(14, "P implant", colors.implant);
      add(1, "Active", colors.active);
      add(5, "Poly", colors.poly);
      add(6, "Contact", colors.contact);
      wires([8,10,30,50,67,126,134], [19,29,49,66,125,133]);
      add("30/2", "Metal 3 pin", colors.pin);
    } else {
      add(0, "Boundary", colors.other);
      add(12, "Deep N-well", colors.well);
      add(21, "N-well", colors.well);
      add(204, "P-well", colors.well);
      add(32, "N implant", colors.implant);
      add(31, "P implant", colors.implant);
      add("110/5", "Resistor marker", colors.other);
      add(75, "MIM plate", colors.other);
      add(22, "Diffusion", colors.active);
      add(30, "Poly", colors.poly);
      add(33, "Contact", colors.contact);
      wires([34,36,42,46,81], [35,38,40,41]);
      add("42/10", "Metal 3 pin + label", colors.pin);
    }
    return order;
  }

  function polygon(points, index, path) {
    const end = index + 1 + points[index] * 2;
    path.moveTo(points[index + 1], points[index + 2]);
    for (let i = index + 3; i < end; i += 2) path.lineTo(points[i], points[i + 1]);
    path.closePath();
    return end;
  }

  function configure(data, pdk) {
    const legend = stack(pdk);
    for (const layer of data.layers) {
      const info = legend.get(layer.id) || {name:"Layer", color:colors.other, order:-1};
      if (info.name === "Boundary") info.order = -1;
      Object.assign(layer, info, {visible:true, path:new Path2D()});
      if (!layer.points.length) Object.assign(layer, {name:"Labels", color:colors.pin, order:100});
      for (let i = 0; i < layer.points.length;) i = polygon(layer.points, i, layer.path);
    }
    data.layers.sort((a, b) => a.order - b.order);
    const actions = document.createElement("div");
    list.replaceChildren(actions);
    const layers = data.layers.slice().reverse();
    for (const name of ["All", "None", "Routing"]) {
      const button = document.createElement("button");
      button.textContent = name;
      button.onclick = () => {
        for (const layer of layers) {
          layer.visible = name === "All" || (name === "Routing" &&
            /^(Metal|Via|Contact|Licon|Mcon|Local|Labels)/.test(layer.name));
          layer.toggle.checked = layer.visible;
        }
        selected = null;
        draw();
      };
      actions.append(button);
    }
    for (const layer of layers) {
      const row = document.createElement("label"), toggle = document.createElement("input");
      const swatch = document.createElement("i"), id = document.createElement("small");
      id.textContent = layer.id;
      swatch.style.backgroundColor = layer.color;
      toggle.type = "checkbox";
      toggle.checked = true;
      layer.toggle = toggle;
      toggle.onchange = () => {
        layer.visible = toggle.checked;
        selected = null;
        draw();
      };
      row.append(toggle, swatch, layer.name, id);
      list.append(row);
    }
  }

  // World coordinates use the GDS origin and positive Y up. The raster
  // fallback uses image pixels and never exposes a physical scale.
  function bounds() {
    return model || {left:0, bottom:0, right:photo.naturalWidth, top:photo.naturalHeight};
  }
  function scale() {
    const b = bounds();
    return factor * Math.min((width - 36) / (b.right - b.left), (height - 56) / (b.top - b.bottom));
  }
  function world(p) {
    const s = scale();
    return {x:center.x + (p.x - width / 2) / s, y:center.y - (p.y - height / 2) / s};
  }
  function screen(p) {
    const s = scale();
    return {x:width / 2 + (p.x - center.x) * s, y:height / 2 - (p.y - center.y) * s};
  }
  const midpoint = (a,b) => ({x:(a.x + b.x) / 2, y:(a.y + b.y) / 2});
  const distance = (a,b) => Math.hypot(a.x - b.x, a.y - b.y);
  const fixed = n => Number(n.toFixed(3));
  function move(from, to, ratio = 1) {
    if (!center) return;
    const anchor = world(from);
    factor = Math.min(512, Math.max(0.25, factor * ratio));
    const after = world(to);
    center.x += anchor.x - after.x;
    center.y += anchor.y - after.y;
    hover = null;
    draw();
  }
  function fit() {
    if (!model && !photo) return;
    const b = bounds();
    center = {x:(b.left + b.right) / 2, y:(b.bottom + b.top) / 2};
    factor = 1;
    hover = null;
    draw();
  }
  function draw() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(render);
  }

  function paintLayers(s) {
    ctx.save();
    ctx.translate(width / 2, height / 2);
    ctx.scale(s, -s);
    ctx.translate(-center.x, -center.y);
    ctx.lineWidth = 0.85 / s;
    for (const layer of model.layers) {
      if (!layer.visible) continue;
      ctx.fillStyle = ctx.strokeStyle = layer.color;
      const marker = layer.color === colors.well || layer.color === colors.pin;
      ctx.globalAlpha = layer.order < 0 ? 0.09 : marker ? 0.25 : 0.58;
      ctx.fill(layer.path);
      ctx.globalAlpha = layer.order < 0 ? 0.3 : 0.92;
      ctx.stroke(layer.path);
    }
    if (selected) {
      ctx.globalAlpha = 1;
      ctx.strokeStyle = "#fff";
      ctx.lineWidth = 2 / s;
      ctx.stroke(selected.path);
    }
    ctx.restore();

    ctx.font = "bold 11px monospace";
    ctx.textAlign = "center";
    const placed = [];
    for (const layer of model.layers) {
      if (!layer.visible) continue;
      for (const label of layer.labels) {
        const {x,y} = screen(label);
        if (x < 0 || x > width || y < 0 || y > height || placed.length >= 150) continue;
        const w = ctx.measureText(label.name).width / 2 + 4;
        if (placed.some(p => Math.abs(p.x - x) < p.w + w && Math.abs(p.y - y) < 16)) continue;
        placed.push({x,y,w});
        ctx.fillStyle = "#05121ce6";
        ctx.fillRect(x - w, y - 8, 2 * w, 16);
        ctx.fillStyle = "#ecfffb";
        ctx.fillText(label.name, x, y + 4);
      }
    }
    const base = 10 ** Math.floor(Math.log10(80 / s));
    const units = ([5,2].find(n => n * base * s <= 80) || 1) * base;
    ctx.fillStyle = "#07121ccc";
    ctx.fillRect(6, height - 26, units * s + 80, 22);
    ctx.fillStyle = "#ceefe9";
    ctx.fillRect(14, height - 15, units * s, 2);
    ctx.textAlign = "left";
    ctx.font = "11px monospace";
    const caption = units < 0.1 ? fixed(units * 1000) + " nm" : fixed(units) + " µm";
    ctx.fillText(caption, 21 + units * s, height - 10);
  }

  function paintRuler() {
    if (!marks.length) return "Select the start point";
    const [a, b = hover || marks[0]] = marks;
    const start = screen(a), end = screen(b);
    ctx.strokeStyle = ctx.fillStyle = "#ffed82";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(start.x, start.y);
    ctx.lineTo(end.x, end.y);
    ctx.stroke();
    for (const p of [start,end]) {
      ctx.beginPath();
      ctx.arc(p.x, p.y, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    if (marks.length === 1 && !hover) return "Select the end point";
    return fixed(distance(a,b)) + " µm · Δx " + fixed(b.x-a.x) + " · Δy " + fixed(b.y-a.y);
  }

  function render() {
    queued = false;
    if (!center) return;
    const ratio = window.devicePixelRatio || 1;
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (width <= 36 || height <= 56) return;
    if (canvas.width !== Math.round(width * ratio)) canvas.width = Math.round(width * ratio);
    if (canvas.height !== Math.round(height * ratio)) canvas.height = Math.round(height * ratio);
    ctx.setTransform(ratio,0,0,ratio,0,0);
    ctx.clearRect(0,0,width,height);
    const s = scale();
    zoom.textContent = fixed(factor) + "×";
    if (!model) {
      const origin = screen({x:0,y:photo.naturalHeight});
      ctx.drawImage(photo, origin.x, origin.y, photo.naturalWidth * s, photo.naturalHeight * s);
      status.textContent = loading ? "Opening GDS…" : "Image only · Drag to pan";
      return;
    }
    paintLayers(s);
    if (measuring) status.textContent = paintRuler();
    else if (selected) status.textContent = selected.description;
    else status.textContent = "GDS · Drag to pan · Scroll or pinch to zoom";
  }

  function inspect(point) {
    selected = null;
    // Test in world coordinates, independent of the display pixel ratio.
    ctx.save();
    ctx.resetTransform();
    for (let i = model.layers.length - 1; i >= 0; i--) {
      const layer = model.layers[i];
      if (!layer.visible || !ctx.isPointInPath(layer.path, point.x, point.y)) continue;
      const pts = layer.points;
      for (let start = 0; start < pts.length;) {
        let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
        const end = start + 1 + 2 * pts[start];
        for (let j = start + 1; j < end; j += 2) {
          x0 = Math.min(x0, pts[j]); x1 = Math.max(x1, pts[j]);
          y0 = Math.min(y0, pts[j+1]); y1 = Math.max(y1, pts[j+1]);
        }
        if (point.x >= x0 && point.x <= x1 && point.y >= y0 && point.y <= y1) {
          const path = new Path2D();
          polygon(pts, start, path);
          if (ctx.isPointInPath(path, point.x, point.y)) {
            selected = {path, description:layer.name + " · " + layer.id + " · " +
              fixed(x1-x0) + " × " + fixed(y1-y0) + " µm"};
            break;
          }
        }
        start = end;
      }
      if (selected) break;
    }
    ctx.restore();
  }

  function toggleLayers(open) {
    list.hidden = !open;
    get("layers").setAttribute("aria-expanded", String(open));
  }
  function measure(on) {
    selected = null;
    marks = [];
    hover = null;
    measuring = on;
    ruler.setAttribute("aria-pressed", String(on));
    canvas.classList.toggle("measuring", on);
    draw();
  }
  function expand(open) {
    if (open === dialog.open) return;
    if (open) {
      dialog.append(frame);
      dialog.showModal();
    } else {
      dialog.close();
      dialog.before(frame);
    }
    const button = get("expand");
    button.title = open ? "Exit expanded view" : "Expand layout";
    button.setAttribute("aria-label", button.title);
    button.querySelector("path").setAttribute("d", open
      ? "M2 8h6V2M12 2v6h6M18 12h-6v6M8 18v-6H2"
      : "M2 8V2h6M12 2h6v6M18 12v6h-6M8 18H2v-6");
    canvas.focus({preventScroll:true});
    draw();
  }
  dialog.oncancel = event => { event.preventDefault(); expand(false); };
  get("expand").onclick = () => expand(!dialog.open);
  get("layers").onclick = () => toggleLayers(list.hidden);
  ruler.onclick = () => { toggleLayers(false); measure(!measuring); };
  get("fit").onclick = fit;
  function zoomBy(ratio) {
    const mid = {x:width / 2, y:height / 2};
    move(mid, mid, ratio);
  }
  get("plus").onclick = () => zoomBy(1.5);
  get("minus").onclick = () => zoomBy(1 / 1.5);
  frame.onkeydown = event => {
    if (event.altKey || event.ctrlKey || event.metaKey) return;
    const key = event.key.toLowerCase();
    if (key === "escape") {
      if (!list.hidden) toggleLayers(false);
      else if (measuring) measure(false);
      else if (selected) { selected = null; draw(); }
      else if (dialog.open) expand(false);
      else return; // Let the embedding dialog handle an unused Escape.
    } else if (key === "f") fit();
    else if (key === "+" || key === "=") zoomBy(1.5);
    else if (key === "-") zoomBy(1 / 1.5);
    else if (key.startsWith("arrow")) {
      const x = key === "arrowleft" ? 40 : key === "arrowright" ? -40 : 0;
      const y = key === "arrowup" ? 40 : key === "arrowdown" ? -40 : 0;
      move({x:0,y:0}, {x,y});
    } else return;
    event.preventDefault();
  };

  function local(event) {
    const rect = canvas.getBoundingClientRect();
    return {x:event.clientX - rect.left, y:event.clientY - rect.top};
  }
  // The canvas owns its gestures. Suppress synthetic mouse clicks after a
  // pinch so the next tap on the toolbar isn't swallowed by the browser.
  canvas.addEventListener("touchstart", event => {
    if (event.cancelable) event.preventDefault();
  }, {passive:false});
  canvas.addEventListener("wheel", event => {
    if (!center) return;
    event.preventDefault();
    const p = local(event);
    const delta = event.deltaY * (event.deltaMode === 0 ? 1 : 16);
    move(p, p, Math.exp(Math.max(-1, Math.min(1, -delta * 0.002))));
  }, {passive:false});
  canvas.ondblclick = event => {
    if (!measuring) move(local(event), local(event), 2);
  };
  canvas.onpointerdown = event => {
    if (!center || event.button !== 0) return;
    toggleLayers(false);
    canvas.setPointerCapture(event.pointerId);
    const p = local(event);
    pointers.set(event.pointerId, p);
    tap = pointers.size === 1 ? p : null;
  };
  canvas.onpointermove = event => {
    const p = local(event);
    const old = pointers.get(event.pointerId);
    if (!old) {
      if (model && !measuring && !selected && !pointers.size && event.pointerType === "mouse") {
        const point = world(p);
        status.textContent = "X " + fixed(point.x) + " · Y " + fixed(point.y) + " µm";
      }
      if (measuring && marks.length === 1 && !pointers.size) {
        hover = world(p);
        draw();
      }
      return;
    }
    if (tap && distance(p,tap) > 4) tap = null;
    const [a,b] = pointers.values();
    pointers.set(event.pointerId, p);
    if (pointers.size === 1) move(old, p);
    if (pointers.size === 2) {
      const [c,d] = pointers.values();
      move(midpoint(a,b), midpoint(c,d), distance(c,d) / Math.max(1, distance(a,b)));
    }
  };
  canvas.onpointerleave = () => {
    if (model && !pointers.size) {
      hover = null;
      draw();
    }
  };
  canvas.onpointerup = event => {
    if (!pointers.delete(event.pointerId) || !tap || !model) return;
    const point = world(local(event));
    if (measuring) {
      if (marks.length === 2) marks = [];
      marks.push(point);
      hover = null;
    } else inspect(point);
    tap = null;
    draw();
  };
  canvas.onlostpointercapture = canvas.onpointercancel = event => {
    if (pointers.delete(event.pointerId)) tap = null;
  };
  new ResizeObserver(draw).observe(canvas);

  function stopWorker() {
    clearTimeout(timer);
    worker?.terminate();
    worker = null;
  }
  function show({image, archive, pdk}) {
    const current = ++version;
    stopWorker();
    pointers.clear();
    toggleLayers(false);
    list.replaceChildren();
    measure(false);
    expand(false);
    model = photo = center = null;
    loading = !!archive;
    ruler.disabled = get("layers").disabled = true;
    canvas.hidden = true;
    frame.querySelector(".viewbar").hidden = frame.querySelector(".viewinfo").hidden = true;
    status.textContent = zoom.textContent = "";
    get("placeholder").hidden = false;
    if (!image && !archive) return;
    get("placeholder").textContent = "Opening layout…";
    function display(previousCenter) {
      get("placeholder").hidden = true;
      canvas.hidden = false;
      frame.querySelector(".viewbar").hidden = frame.querySelector(".viewinfo").hidden = false;
      if (previousCenter) {
        // Preserve the zoom and relative pan if the user started exploring
        // the PNG before the GDS arrived.
        center = {
          x:model.left + previousCenter.x * (model.right - model.left),
          y:model.bottom + previousCenter.y * (model.top - model.bottom)
        };
        draw();
      } else fit();
    }
    function fallback() {
      if (current !== version) return;
      stopWorker();
      loading = false;
      get("placeholder").textContent = "Preview unavailable.";
      draw();
    }
    if (image) {
      const preview = new Image();
      preview.onload = () => {
        if (current !== version || model) return;
        photo = preview;
        display();
      };
      preview.onerror = () => {
        if (current === version && !loading && !model) fallback();
      };
      preview.src = image;
    }
    if (!archive) return;
    archive.then(blob => {
      if (current !== version) return;
      worker = new Worker("gds-worker.js?v=view1");
      timer = setTimeout(fallback, 15000);
      worker.onerror = fallback;
      worker.onmessage = ({data}) => {
        if (current !== version) return;
        if (!data) return fallback();
        stopWorker();
        const relative = photo && {x:center.x / photo.naturalWidth, y:center.y / photo.naturalHeight};
        configure(data, pdk);
        model = data;
        photo = null;
        loading = false;
        ruler.disabled = get("layers").disabled = false;
        display(relative);
      };
      worker.postMessage(blob);
    }).catch(fallback);
  }
  return {show};
})();
