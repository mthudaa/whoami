"use strict";

// Only decode the flat GDS member of an MG bundle. Never extract archive paths.
const MiB = 1024 * 1024;
const ascii = new TextDecoder();
function check(ok) {
  if (!ok) throw Error("Unsupported layout bundle");
}

function crc32(bytes) {
  const table = new Uint32Array(256);
  for (let i = 0; i < 256; i++) {
    let crc = i;
    for (let j = 0; j < 8; j++) crc = crc & 1 ? (crc >>> 1) ^ 0xedb88320 : crc >>> 1;
    table[i] = crc;
  }
  let crc = -1;
  for (const byte of bytes) crc = (crc >>> 8) ^ table[(crc ^ byte) & 255];
  return (crc ^ -1) >>> 0;
}

async function readGds(blob) {
  check(blob.size <= 4 * MiB);
  const zip = new DataView(await blob.arrayBuffer());
  const u16 = pos => zip.getUint16(pos, true);
  const u32 = pos => zip.getUint32(pos, true);
  for (let i = 0; u32(i) === 0x04034b50;) {
    check(!(u16(i + 6) & 9)); // No encryption or streaming data descriptors.
    const name = ascii.decode(new Uint8Array(zip.buffer, i + 30, u16(i + 26)));
    const start = i + 30 + u16(i + 26) + u16(i + 28);
    const end = start + u32(i + 18);
    check(end <= blob.size);
    if (/\.gds$/i.test(name)) {
      const method = u16(i + 8), size = u32(i + 22);
      check((method === 0 || method === 8) && size > 0 && size <= 24 * MiB);
      let stream = blob.slice(start, end).stream();
      if (method === 8) stream = stream.pipeThrough(new DecompressionStream("deflate-raw"));
      const out = new Uint8Array(size), reader = stream.getReader();
      let offset = 0;
      while (true) {
        const {done, value} = await reader.read();
        if (done) break;
        out.set(value, offset);
        offset += value.length;
      }
      check(offset === size && crc32(out) === u32(i + 14));
      return new DataView(out.buffer);
    }
    i = end;
  }
  throw Error("Missing GDS");
}

// GDSII REAL8 stores a sign, excess-64 base-16 exponent and 56-bit fraction.
function real8(view, pos) {
  const first = view.getUint8(pos);
  let fraction = 0;
  for (let i = 1; i < 8; i++) fraction = fraction * 256 + view.getUint8(pos + i);
  return (first & 128 ? -1 : 1) * fraction * 16 ** ((first & 127) - 64) / 2 ** 56;
}

function parse(view) {
  const layers = new Map();
  let unit, element, structures = 0, labelCount = 0;
  let left = Infinity, bottom = Infinity, right = -Infinity, top = -Infinity;
  for (let i = 0; i < view.byteLength;) {
    const size = view.getUint16(i), type = view.getUint8(i + 2), p = i + 4;
    check(size >= 4 && !(size % 2) && i + size <= view.byteLength);
    switch (type) {
      case 3: // UNITS, metres per database unit
        check(size === 20);
        unit = real8(view, p + 8) * 1e6;
        check(unit > 0 && Number.isFinite(unit));
        break;
      case 5:
        check(++structures === 1);
        break;
      case 8: case 12: case 45: // BOUNDARY, TEXT, BOX
        check(!element && structures && unit);
        element = {text: type === 12};
        break;
      case 9: case 10: case 11: case 20: case 21:
        throw Error("Non-flat or unsupported geometry");
      case 13: element.layer = view.getUint16(p); break;
      case 14: case 22: case 46: element.datatype = view.getUint16(p); break;
      case 25:
        check(size <= 1028);
        element.name = ascii.decode(new Uint8Array(view.buffer, p, size - 4)).replace(/\0+$/, "");
        break;
      case 16:
        check((size - 4) % 8 === 0);
        element.xy = p;
        element.count = (size - 4) / 8;
        break;
      case 17: {
        const {layer, datatype, xy, count, text, name} = element;
        check(layer != null && datatype != null && xy != null);
        const id = layer + "/" + datatype;
        if (!layers.has(id)) {
          check(layers.size < 256);
          layers.set(id, {id, points: [], labels: []});
        }
        const group = layers.get(id);
        if (text) {
          check(count === 1 && name != null && ++labelCount <= 10000);
          group.labels.push({name, x:view.getInt32(xy) * unit, y:view.getInt32(xy + 4) * unit});
        } else {
          check(count >= 4);
          const last = xy + (count - 1) * 8;
          check(view.getInt32(xy) === view.getInt32(last) && view.getInt32(xy + 4) === view.getInt32(last + 4));
          // Pack each closed polygon as vertex count followed by coordinate pairs in µm.
          group.points.push(count - 1);
          for (let pos = xy; pos < last; pos += 8) {
            const x = view.getInt32(pos) * unit, y = view.getInt32(pos + 4) * unit;
            left = Math.min(left, x);
            right = Math.max(right, x);
            bottom = Math.min(bottom, y);
            top = Math.max(top, y);
            group.points.push(x, y);
          }
        }
        element = null;
        break;
      }
      case 4: // ENDLIB
        check(!element && left < right && bottom < top);
        for (const group of layers.values()) group.points = Float64Array.from(group.points);
        return {left, bottom, right, top, layers: [...layers.values()]};
    }
    i += size;
  }
  throw Error("Incomplete layout");
}

self.onmessage = async event => {
  try {
    const data = parse(await readGds(event.data));
    self.postMessage(data, data.layers.map(layer => layer.points.buffer));
  } catch {
    self.postMessage(null);
  }
};
