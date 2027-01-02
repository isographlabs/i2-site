var __defProp = Object.defineProperty;
var __typeError = (msg) => {
  throw TypeError(msg);
};
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
var __privateAdd = (obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);
var __privateSet = (obj, member, value, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value) : member.set(obj, value), value);
var _roads, _closed, _maximumClosures, _cursor, _remaining;
import "./modulepreload-polyfill-DaKOjhqt.js";
import { w as width, h as height, s as segmentAt, b as bridges, j as junctions, r as roads, a as shores, m as makeRoad, d as historicalNetwork, c as createRouting, t as trafficEngine } from "./routing-BA0Ra92V.js";
import "./preload-helper-CQrtv1eE.js";
import "./dist-CJLqw4Pb.js";
import "./signals-core.module-seXF3MiU.js";
class DispatchReplay {
  constructor(roads2, sim) {
    __privateAdd(this, _roads);
    __privateAdd(this, _closed, []);
    __privateAdd(this, _maximumClosures);
    __privateAdd(this, _cursor, 0);
    __publicField(this, "reports", 0);
    const bridges2 = roads2.flatMap((road, index) => road.bridge ? [index] : []);
    const eligible = bridges2.length >= 2 ? bridges2 : roads2.map((_, index) => index);
    __privateSet(this, _maximumClosures, bridges2.length === 3 ? 1 : Math.ceil(Math.min(8, eligible.length) / 2));
    __privateSet(this, _roads, eligible.sort((a, b) => sim.traffic[b] - sim.traffic[a] || a - b).slice(0, 8));
  }
  forgetRoad(index) {
    const slot = __privateGet(this, _closed).indexOf(index);
    if (slot !== -1) __privateGet(this, _closed).splice(slot, 1);
  }
  next(sim) {
    let changed = -1;
    if (__privateGet(this, _closed).length >= __privateGet(this, _maximumClosures)) {
      while (__privateGet(this, _closed).length && changed < 0) {
        const index = __privateGet(this, _closed).shift();
        if (sim.closed[index]) changed = index;
      }
    } else {
      for (let i = 0; i < __privateGet(this, _roads).length; i++) {
        const index = __privateGet(this, _roads)[__privateGet(this, _cursor)];
        __privateSet(this, _cursor, (__privateGet(this, _cursor) + 1) % __privateGet(this, _roads).length);
        if (!sim.closed[index]) {
          changed = index;
          __privateGet(this, _closed).push(index);
          break;
        }
      }
      if (changed < 0) {
        const index = __privateGet(this, _closed).shift();
        if (index !== void 0 && sim.closed[index]) changed = index;
      }
    }
    if (changed >= 0) {
      sim.toggleRoad(changed);
      this.reports++;
    }
    return changed;
  }
}
_roads = new WeakMap();
_closed = new WeakMap();
_maximumClosures = new WeakMap();
_cursor = new WeakMap();
class ConstructionClock {
  constructor() {
    __publicField(this, "closures", 0.25);
    __publicField(this, "reopenings", 1);
    __privateAdd(this, _remaining);
  }
  restart() {
    __privateSet(this, _remaining, void 0);
  }
  advance(dt2, closed, random, changed) {
    const perRoad = this.closures + this.reopenings;
    if (perRoad === 0) return;
    let remaining = (__privateGet(this, _remaining) ?? exponential(random)) - closed.length * perRoad * dt2 / 60;
    while (remaining <= 0) {
      const road = Math.floor(random() * closed.length);
      const state = random() * perRoad < this.closures ? 1 : 0;
      if (closed[road] !== state) {
        closed[road] = state;
        changed.push(road);
      }
      remaining += exponential(random);
    }
    __privateSet(this, _remaining, remaining);
  }
}
_remaining = new WeakMap();
function exponential(random) {
  return -Math.log1p(-random());
}
const libraries = [
  "Pico",
  "Alien Signals",
  "Preact Signals",
  "Angular Signals",
  "Compostate",
  "MobX",
  "Pota",
  "r3",
  "Reactively",
  "S.js",
  "SolidJS",
  "Svelte",
  "Tansu",
  "Vue",
  "x-reactivity"
];
function drawStreetMap(city) {
  const canvas = document.createElement("canvas");
  canvas.width = 2 * width;
  canvas.height = 2 * height;
  const c = canvas.getContext("2d");
  c.scale(2, 2);
  c.fillStyle = city.banks ? "#b6ced5" : "#eee9da";
  c.fillRect(0, 0, width, height);
  if (city.banks) {
    c.fillStyle = "#eee9da";
    c.beginPath();
    for (const bank of city.banks) {
      c.moveTo(...bank[0]);
      for (const point of bank.slice(1)) c.lineTo(...point);
      c.closePath();
    }
    c.fill();
  }
  c.fillStyle = "#dbd0ba";
  c.strokeStyle = "#cbbb9f";
  c.lineWidth = 0.65;
  c.beginPath();
  for (const polygon of city.buildings) {
    c.moveTo(...polygon[0]);
    for (let i = 1; i < polygon.length; i++) c.lineTo(...polygon[i]);
    c.closePath();
  }
  c.fill();
  c.stroke();
  return canvas;
}
function streetSigns(city) {
  const canvas = document.createElement("canvas");
  canvas.width = 2 * width;
  canvas.height = 2 * height;
  const c = canvas.getContext("2d");
  c.scale(2, 2);
  const occupied = [];
  const names = /* @__PURE__ */ new Set();
  c.font = "600 13px system-ui";
  c.textAlign = "center";
  for (const road of [...city.network.roads].sort(
    (a, b) => Number(b.bridge) - Number(a.bridge) || b.length - a.length
  )) {
    const distance = road.length / 2;
    const s = segmentAt(road, distance), t = (distance - s.start) / s.length;
    const x = s.x + t * s.dx, y = s.y + t * s.dy;
    if (names.has(road.name) || road.length < 28) continue;
    let angle = Math.atan2(s.dy, s.dx);
    if (angle > Math.PI / 2) angle -= Math.PI;
    if (angle < -Math.PI / 2) angle += Math.PI;
    const tx = x + Math.sin(angle) * 8, ty = y - Math.cos(angle) * 8;
    const length = c.measureText(road.name).width + 7;
    const w = (Math.abs(Math.cos(angle)) * length + Math.abs(Math.sin(angle)) * 16) / 2;
    const h = (Math.abs(Math.sin(angle)) * length + Math.abs(Math.cos(angle)) * 16) / 2;
    if (tx - w < 5 || tx + w > width - 5 || ty - h < 5 || ty + h > height - 5 || occupied.some(
      (box) => Math.abs(box.x - tx) < box.w + w + 7 && Math.abs(box.y - ty) < box.h + h + 5
    ))
      continue;
    occupied.push({ x: tx, y: ty, w, h });
    names.add(road.name);
    c.save();
    c.translate(tx, ty);
    c.rotate(angle);
    c.strokeStyle = "#f5efdb";
    c.lineWidth = 3;
    c.lineJoin = "round";
    c.strokeText(road.name, 0, 0);
    c.fillStyle = "#3c4a42";
    c.fillText(road.name, 0, 0);
    c.restore();
  }
  return canvas;
}
const carColors = [
  "#0b6176",
  "#e0862d",
  "#243e58",
  "#b65342",
  "#526e63",
  "#68577d"
];
function roadPath(ctx, road, lineWidth, color) {
  ctx.beginPath();
  ctx.moveTo(road.segments[0].x, road.segments[0].y);
  for (const s of road.segments) ctx.lineTo(s.x + s.dx, s.y + s.dy);
  ctx.lineWidth = lineWidth;
  ctx.strokeStyle = color;
  ctx.stroke();
}
function drawCity() {
  const canvas = document.createElement("canvas");
  canvas.width = width * 2;
  canvas.height = height * 2;
  const c = canvas.getContext("2d");
  c.scale(2, 2);
  let seed = 1736;
  const rand = () => {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
    return seed / 4294967296;
  };
  c.fillStyle = "#94c1c3";
  c.fillRect(0, 0, width, height);
  c.strokeStyle = "#a7cdcd";
  c.lineWidth = 1;
  for (let i = 0; i < 1800; i++) {
    const x = rand() * width, y = rand() * height;
    c.beginPath();
    c.moveTo(x, y);
    c.quadraticCurveTo(x + 4, y + 1.5, x + 10 + rand() * 12, y - 0.5);
    c.stroke();
  }
  for (const [land, polygon] of Object.entries(shores)) {
    c.save();
    c.beginPath();
    for (const [x, y] of polygon) c.lineTo(x, y);
    c.closePath();
    c.fillStyle = land === "Lomse" ? "#d9dfc2" : "#e5dfc9";
    c.fill();
    c.strokeStyle = "#719c98";
    c.lineWidth = 5;
    c.stroke();
    c.strokeStyle = "#f1e6c6";
    c.lineWidth = 2;
    c.stroke();
    c.clip();
    if (land === "Lomse") {
      for (let i = 0; i < 1900; i++) {
        const x = 610 + rand() * 425, y = 215 + rand() * 225;
        c.fillStyle = rand() < 0.7 ? "#c6d2ad" : "#b3c3a0";
        c.fillRect(x, y, 1 + rand() * 3, 2 + rand() * 2);
      }
      for (let i = 0; i < 38; i++) {
        const x = 760 + rand() * 160, y = 292 + rand() * 28;
        c.fillStyle = "#b09b75";
        c.fillRect(x, y, 15, 2);
        c.fillStyle = "#dac9a6";
        c.fillRect(x, y, 14, 1);
      }
    } else {
      const angle = land === "Kneiphof" ? -0.13 : land === "North bank" ? -0.07 : 0.066;
      c.translate(width / 2, height / 2);
      c.rotate(angle);
      for (let y = -420; y < 420; y += 23) {
        for (let x = -570 + rand() * 13; x < 570; x += 15 + rand() * 7) {
          const w = 8 + rand() * 8, h = 10 + rand() * 9;
          c.fillStyle = "#c4b699";
          c.fillRect(x + 1, y + 1, w + 1, h + 1);
          c.fillStyle = ["#d2be9f", "#ddcbb1", "#d3c6ac", "#cdb39a"][Math.floor(rand() * 4)];
          c.fillRect(x, y, w, h);
          c.fillStyle = "#e0d1b4";
          c.fillRect(x + 1, y, w * 0.42, h);
        }
      }
    }
    c.restore();
  }
  c.lineCap = "round";
  for (let i = 0; i < roads.length; i++)
    roadPath(
      c,
      roads[i],
      roads[i].bridge ? 17 : roads[i].lanes === 2 ? 13 : 9,
      roads[i].bridge ? "#3b5f64" : "#b9b39e"
    );
  for (let i = 0; i < roads.length; i++)
    roadPath(
      c,
      roads[i],
      roads[i].bridge ? 11 : roads[i].lanes === 2 ? 9 : 6,
      "#f1eddc"
    );
  c.save();
  c.translate(311, 156);
  c.rotate(-0.07);
  c.fillStyle = "#b2a288";
  c.fillRect(-29, -12, 58, 29);
  c.fillStyle = "#d7be99";
  c.fillRect(-21, -7, 42, 18);
  c.strokeStyle = "#957e67";
  c.strokeRect(-28, -12, 58, 29);
  for (const x of [-28, 27])
    for (const y of [-12, 14]) {
      c.fillStyle = "#99826e";
      c.fillRect(x - 3, y - 3, 7, 7);
    }
  c.restore();
  c.save();
  c.translate(462, 317);
  c.rotate(-0.12);
  c.fillStyle = "#95836b";
  c.fillRect(-24, -6, 44, 12);
  c.fillStyle = "#b79975";
  c.fillRect(-25, -6, 44, 5);
  c.fillRect(-5, -12, 8, 23);
  c.fillStyle = "#787d70";
  c.fillRect(-27, -8, 7, 15);
  c.fillStyle = "#bba684";
  c.beginPath();
  c.moveTo(18, -6);
  c.lineTo(25, 0);
  c.lineTo(18, 6);
  c.fill();
  c.restore();
  for (let i = 0; i < 11; i++) {
    c.fillStyle = "#b49e7d";
    c.fillRect(510 + i * 8, 448 + i % 2 * 3, 6, 14);
    c.fillStyle = "#d4c0a0";
    c.fillRect(510 + i * 8, 448 + i % 2 * 3, 3, 14);
  }
  c.textAlign = "center";
  function label(text, x, y, font, ink, halo) {
    c.font = font;
    c.strokeStyle = halo;
    c.lineWidth = 3;
    c.strokeText(text, x, y);
    c.fillStyle = ink;
    c.fillText(text, x, y);
  }
  for (const [name, x, y] of [
    ["Altstadt", 183, 51],
    ["Löbenicht", 805, 64],
    ["Kneiphof", 313, 327],
    ["Lomse", 875, 346],
    ["Vorstadt", 322, 528],
    ["Haberberg", 850, 561]
  ])
    label(name, x, y, "italic 20px Georgia", "#3d5148", "#e5dfca");
  for (const [name, x, y] of [
    ["Castle", 311, 185],
    ["Cathedral", 461, 303],
    ["Timber yards", 863, 318]
  ])
    label(name, x, y, "600 11px system-ui", "#605c4e", "#e6dfc9");
  for (const [name, x, y, r] of [
    ["Pregel", 95, 328, -0.04],
    ["Neuer Pregel", 907, 215, -0.15],
    ["Alter Pregel", 917, 458, 0.02]
  ]) {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    label(name, 0, 0, "italic 15px Georgia", "#3d6972", "#a7cbca");
    c.restore();
  }
  return canvas;
}
const bridgeSigns = bridges.map((e, i) => {
  const road = roads[e], a = junctions[road.a], x = a.x + road.dx / 2, y = a.y + road.dy / 2;
  const w = road.name.length * 7.6 + 12;
  return {
    e,
    x,
    y,
    left: x + (i === 6 ? -w / 2 : 12),
    top: y + (i === 6 ? -28 : -9),
    w,
    h: 18,
    name: road.name
  };
});
const speedColors = [
  "#729d8a",
  "#9aa97a",
  "#c0ae65",
  "#d99c53",
  "#cb7950",
  "#9f5443"
];
function drawBridgeSigns(c, sim, selected) {
  c.save();
  c.textAlign = "left";
  c.textBaseline = "middle";
  c.font = "600 12px system-ui";
  for (const { e, left, top, w, h, name } of bridgeSigns) {
    c.fillStyle = sim.closed[e] ? "#8b4439" : e === selected ? "#315c5c" : "#f9f4df";
    c.strokeStyle = sim.closed[e] ? "#742e28" : "#688684";
    c.lineWidth = 0.8;
    c.beginPath();
    c.roundRect(left, top, w, h, 3);
    c.fill();
    c.stroke();
    c.fillStyle = sim.closed[e] || e === selected ? "#fff9e8" : "#294943";
    c.fillText(name, left + 6, top + h / 2 + 0.5);
  }
  c.restore();
}
function createTrafficMap(canvas, choose, map) {
  const c = canvas.getContext("2d");
  const historical = map.option.id === "konigsberg";
  const city = historical ? drawCity() : drawStreetMap(map);
  const signs = historical ? void 0 : streetSigns(map);
  const { roads: roads2 } = map.network;
  const cars = document.createElement("canvas");
  const carLayer = cars.getContext("2d");
  let carImage;
  let carPixels;
  const palette = Uint32Array.from(carColors, (hex) => {
    const rgb = Number.parseInt(hex.slice(1), 16);
    return new Uint32Array(Uint8Array.of(rgb >> 16, rgb >> 8, rgb, 185).buffer)[0];
  });
  const visibleCars = new Float64Array(160 * 4);
  function closest(event) {
    const rect = canvas.getBoundingClientRect(), x = (event.clientX - rect.left) / rect.width * width, y = (event.clientY - rect.top) / rect.height * height;
    for (const sign of historical ? bridgeSigns : [])
      if (x >= sign.left && x <= sign.left + sign.w && y >= sign.top && y <= sign.top + sign.h)
        return sign.e;
    let chosen = -1, best = Math.max(10, 12 * width / rect.width) ** 2;
    for (let e = 0; e < roads2.length; e++) {
      for (const s of roads2[e].segments) {
        const t = Math.max(
          0,
          Math.min(
            1,
            ((x - s.x) * s.dx + (y - s.y) * s.dy) / (s.length * s.length)
          )
        );
        const d = (x - s.x - t * s.dx) ** 2 + (y - s.y - t * s.dy) ** 2;
        if (d < best) {
          chosen = e;
          best = d;
        }
      }
    }
    return chosen;
  }
  canvas.addEventListener("pointerup", (event) => {
    const e = closest(event);
    if (e >= 0) choose(e);
  });
  canvas.addEventListener("pointermove", (event) => {
    canvas.style.cursor = closest(event) >= 0 ? "pointer" : "default";
  });
  return function draw(sim, selected) {
    const css = canvas.clientWidth, ratio = Math.min(2, devicePixelRatio), w = Math.max(1, Math.round(css * ratio)), h = Math.max(1, Math.round(w * height / width));
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
    }
    if (!carImage || cars.width !== w || cars.height !== h) {
      cars.width = w;
      cars.height = h;
      carImage = carLayer.createImageData(w, h);
      carPixels = new Uint32Array(carImage.data.buffer);
    }
    c.setTransform(w / width, 0, 0, h / height, 0, 0);
    c.drawImage(city, 0, 0, width, height);
    c.lineCap = "round";
    for (let e = 0; e < roads2.length; e++) {
      const r = roads2[e];
      const stroke = r.lanes === 2 ? 7 : 4;
      if (e === selected) roadPath(c, r, stroke + 4, "#678489");
      if (sim.closed[e]) {
        roadPath(c, r, stroke, "#823853");
      } else {
        const frac = sim.speedFraction[e];
        roadPath(c, r, stroke, speedColors[Math.min(5, Math.floor((1 - frac) * 6))]);
        if (!historical && r.oneWay && r.length > 38) {
          const distance = r.length * 0.35;
          const s = segmentAt(r, distance);
          const t = (distance - s.start) / s.length;
          const x = s.x + t * s.dx, y = s.y + t * s.dy;
          const dx = s.dx / s.length, dy = s.dy / s.length;
          c.strokeStyle = "#435b56";
          c.lineWidth = 1;
          c.beginPath();
          c.moveTo(x - 2 * dx - 2 * dy, y - 2 * dy + 2 * dx);
          c.lineTo(x + dx, y + dy);
          c.lineTo(x - 2 * dx + 2 * dy, y - 2 * dy - 2 * dx);
          c.stroke();
        }
      }
    }
    const side = map.option.id === "london" || map.option.id === "thames" ? -1 : 1;
    carPixels.fill(0);
    const highlighted = Math.min(sim.count, Math.max(16, Math.min(160, Math.floor(css / 6))));
    const scale = w / width;
    for (let i = 0; i < sim.count; i++) {
      const waiting = sim.lane[i] === -1;
      const lane = waiting ? sim.incoming[i] : sim.lane[i];
      const r = roads2[lane >> 1], direction = lane & 1;
      const rank = sim.queueRank[i];
      const progress = waiting ? 0.975 - 0.44 * rank / (rank + 15) : sim.progress[i];
      const distance = (direction ? 1 - progress : progress) * r.length;
      const s = segmentAt(r, distance), t = (distance - s.start) / s.length;
      const offset = side * (direction ? -1 : 1) * (r.lanes === 2 ? 2 + i % 2 * 2 : 2);
      const dx = s.dx / s.length, dy = s.dy / s.length;
      const x = s.x + s.dx * t - dy * offset, y = s.y + s.dy * t + dx * offset;
      const px = Math.round(x * scale), py = Math.round(y * scale);
      if (px >= 0 && py >= 0 && px < w && py < h) {
        const at = py * w + px, color = palette[i % palette.length];
        carPixels[at] = color;
        if (ratio > 1 && px + 1 < w) carPixels[at + 1] = color;
      }
      if (i < highlighted) {
        const at = 4 * i;
        visibleCars[at] = x;
        visibleCars[at + 1] = y;
        visibleCars[at + 2] = direction ? -dx : dx;
        visibleCars[at + 3] = direction ? -dy : dy;
      }
    }
    carLayer.putImageData(carImage, 0, 0);
    c.drawImage(cars, 0, 0, width, height);
    const size = Math.max(0.82, Math.min(1.65, width / css));
    c.save();
    for (let i = 0; i < highlighted; i++) {
      const at = 4 * i, x = visibleCars[at], y = visibleCars[at + 1];
      const dx = visibleCars[at + 2], dy = visibleCars[at + 3];
      const factor = scale * size;
      c.setTransform(dx * factor, dy * factor, -dy * factor, dx * factor, x * scale, y * scale);
      c.fillStyle = "#243637";
      c.beginPath();
      c.roundRect(-4.5, -2.2, 9, 4.4, 1.4);
      c.fill();
      c.fillStyle = carColors[i % carColors.length];
      c.fillRect(-3.5, -1.5, 7, 3);
      c.fillStyle = "#e6eff0";
      c.fillRect(1, -1.4, 1.6, 2.8);
    }
    c.restore();
    if (signs) c.drawImage(signs, 0, 0, width, height);
    if (historical) drawBridgeSigns(c, sim, selected);
  };
}
function schematic(name, places, streets, crossings, banks, targets) {
  const junctions2 = places.map(([x, y, label]) => ({ x, y, name: label }));
  const roads2 = [
    ...streets.map(([a, b, label]) => makeRoad(junctions2, a, b, label, 2, false, false)),
    ...crossings.map(([a, b, label]) => makeRoad(junctions2, a, b, label, 2, true, false))
  ];
  const adjacent = junctions2.map(
    (_, i) => roads2.flatMap(({ a, b }, e) => a === i || b === i ? [e] : [])
  );
  return { name, network: { junctions: junctions2, roads: roads2, adjacent }, banks, targets };
}
const crossingMaps = {
  "east-river": schematic(
    "East River crossings",
    [
      [170, 440, "City Hall"],
      [330, 355, "Chinatown"],
      [550, 225, "Lower East Side"],
      [95, 330, "Tribeca"],
      [245, 250, "Little Italy"],
      [445, 110, "East Houston Street"],
      [410, 545, "Brooklyn Heights"],
      [560, 470, "Downtown Brooklyn"],
      [790, 315, "South Williamsburg"],
      [535, 600, "Cadman Plaza"],
      [705, 530, "Brooklyn Navy Yard"],
      [915, 410, "Broadway Triangle"]
    ],
    [
      [0, 1, "Park Row"],
      [1, 2, "Bowery and Delancey Street"],
      [0, 3, "Chambers Street"],
      [3, 4, "Canal Street"],
      [1, 4, "Canal Street and Centre Street"],
      [4, 5, "East Houston Street"],
      [2, 5, "Allen Street"],
      [6, 7, "Tillary Street"],
      [7, 8, "Flushing Avenue and Kent Avenue"],
      [6, 9, "Cadman Plaza West"],
      [9, 10, "Tillary Street and Flushing Avenue"],
      [7, 10, "Navy Street"],
      [10, 11, "Flushing Avenue"],
      [8, 11, "Broadway"]
    ],
    [
      [0, 6, "Brooklyn Bridge"],
      [1, 7, "Manhattan Bridge"],
      [2, 8, "Williamsburg Bridge"]
    ],
    [
      [[0, 0], [712, 0], [687, 200], [565, 277], [320, 416], [207, 485], [0, 458]],
      [[0, 571], [350, 510], [550, 412], [733, 284], [865, 212], [1024, 169], [1024, 640], [0, 640]]
    ],
    [["Manhattan Bridge", "Bowery and Delancey Street"], ["Williamsburg Bridge", "Flushing Avenue and Kent Avenue"]]
  ),
  "thames": schematic(
    "Thames crossings",
    [
      [200, 310, "Westminster"],
      [430, 260, "Strand"],
      [699, 244, "Blackfriars"],
      [100, 165, "St James’s Park"],
      [391, 120, "Covent Garden"],
      [730, 115, "Fleet Street"],
      [290, 450, "County Hall"],
      [520, 405, "Waterloo"],
      [770, 373, "South Bank"],
      [210, 570, "Lambeth North"],
      [500, 548, "The Cut"],
      [830, 515, "Southwark"]
    ],
    [
      [0, 1, "Victoria Embankment"],
      [1, 2, "Victoria Embankment"],
      [0, 3, "Great George Street"],
      [3, 4, "Whitehall and Strand"],
      [1, 4, "Lancaster Place"],
      [4, 5, "Strand and Fleet Street"],
      [2, 5, "New Bridge Street"],
      [6, 7, "York Road"],
      [7, 8, "Stamford Street"],
      [6, 9, "Westminster Bridge Road"],
      [9, 10, "Baylis Road and The Cut"],
      [7, 10, "Waterloo Road"],
      [10, 11, "The Cut and Union Street"],
      [8, 11, "Blackfriars Road"]
    ],
    [
      [0, 6, "Westminster Bridge"],
      [1, 7, "Waterloo Bridge"],
      [2, 8, "Blackfriars Bridge"]
    ],
    [
      [[0, 0], [1024, 0], [1024, 255], [778, 263], [540, 274], [371, 283], [230, 328], [117, 397], [0, 412]],
      [[0, 538], [166, 487], [301, 421], [440, 388], [620, 370], [815, 342], [1024, 353], [1024, 640], [0, 640]]
    ],
    [["Waterloo Bridge", "York Road"], ["Blackfriars Bridge", "Stamford Street"]]
  ),
  "bay-crossings": schematic(
    "Northern San Francisco Bay crossings",
    [
      [180, 429, "Presidio"],
      [375, 462, "South of Market"],
      [263, 377, "Marina"],
      [244, 540, "Richmond District"],
      [335, 530, "Civic Center"],
      [130, 275, "Sausalito"],
      [310, 122, "San Rafael"],
      [214, 120, "Mill Valley"],
      [140, 187, "Marin City"],
      [304, 204, "Greenbrae"],
      [733, 138, "Richmond"],
      [720, 478, "West Oakland"],
      [810, 208, "El Cerrito"],
      [782, 316, "Berkeley"],
      [794, 429, "Emeryville"]
    ],
    [
      [0, 2, "Richardson Avenue"],
      [2, 1, "Lombard Street and Van Ness Avenue"],
      [0, 3, "Park Presidio Boulevard"],
      [3, 4, "Geary Boulevard"],
      [4, 1, "Folsom Street"],
      [5, 8, "Bridgeway"],
      [8, 7, "US 101"],
      [7, 6, "US 101"],
      [5, 9, "US 101"],
      [9, 6, "Sir Francis Drake Boulevard and US 101"],
      [7, 9, "Redwood Highway"],
      [10, 12, "Cutting Boulevard and San Pablo Avenue"],
      [12, 13, "San Pablo Avenue"],
      [13, 14, "San Pablo Avenue"],
      [14, 11, "West Grand Avenue"],
      [10, 13, "I-580 and I-80"],
      [13, 11, "I-80"]
    ],
    [
      [0, 5, "Golden Gate Bridge"],
      [6, 10, "Richmond–San Rafael Bridge"],
      [1, 11, "San Francisco–Oakland Bay Bridge"]
    ],
    [
      [[0, 343], [147, 369], [222, 366], [319, 384], [400, 445], [439, 547], [472, 640], [0, 640]],
      [[0, 0], [400, 0], [408, 68], [336, 132], [328, 222], [243, 236], [166, 295], [68, 307], [0, 292]],
      [[750, 0], [1024, 0], [1024, 640], [692, 640], [685, 497], [741, 388], [752, 284], [771, 214], [723, 152]]
    ],
    [["Richmond–San Rafael Bridge", "I-580 and I-80"], ["San Francisco–Oakland Bay Bridge", "Lombard Street and Van Ness Avenue"]]
  )
};
const newYorkData = "" + new URL("new-york-CPRfLgYz.json", import.meta.url).href;
const sanFranciscoData = "" + new URL("san-francisco-C84_ypep.json", import.meta.url).href;
const londonData = "" + new URL("london-B0-Vqa2C.json", import.meta.url).href;
const cityOptions = [
  {
    id: "konigsberg",
    name: "Königsberg",
    area: "The seven bridges",
    data: void 0,
    hubs: []
  },
  {
    id: "new-york",
    name: "New York",
    area: "Midtown Manhattan",
    data: newYorkData,
    hubs: [
      ["Times Square", "Times Square–42nd Street"],
      ["Grand Central Terminal", "Grand Central Terminal"]
    ]
  },
  {
    id: "san-francisco",
    name: "San Francisco",
    area: "Chinatown",
    data: sanFranciscoData,
    hubs: []
  },
  {
    id: "london",
    name: "London",
    area: "Soho",
    data: londonData,
    hubs: [
      ["Oxford Circus", "Oxford Circus"],
      ["St Giles Circus", "Tottenham Court Road"]
    ]
  },
  {
    id: "east-river",
    name: "New York · East River",
    area: crossingMaps["east-river"].name,
    data: void 0
  },
  {
    id: "thames",
    name: "London · Thames",
    area: crossingMaps.thames.name,
    data: void 0
  },
  {
    id: "bay-crossings",
    name: "San Francisco · Bay crossings",
    area: crossingMaps["bay-crossings"].name,
    data: void 0
  }
];
async function loadCity(id) {
  const option = cityOptions.find((city) => city.id === id) ?? cityOptions[0];
  if (option.id === "east-river" || option.id === "thames" || option.id === "bay-crossings") {
    const { network, banks, targets } = crossingMaps[option.id];
    return { option, network, banks, initialRoad: targets[0][0], transportHubs: [], buildings: [], places: [] };
  }
  if (!option.data)
    return { option, network: historicalNetwork, buildings: [], places: [], transportHubs: [] };
  const response = await fetch(option.data);
  if (!response.ok) throw new Error("The street map could not be loaded.");
  const data = await response.json();
  const junctions2 = data.junctions.map(([x, y, name]) => ({ x, y, name }));
  const roads2 = data.roads.map(
    ([a, b, name, lanes, oneWay, shape]) => makeRoad(junctions2, a, b, name, lanes, false, oneWay === 1, shape)
  );
  const adjacent = junctions2.map(() => []);
  for (const [i, road] of roads2.entries()) {
    adjacent[road.a].push(i);
    adjacent[road.b].push(i);
  }
  const places = data.places ?? [];
  const hubNames = new Map(option.hubs);
  const transportHubs = data.transportHubs ?? places.flatMap(([x, y, name]) => {
    const hub = hubNames.get(name);
    return hub ? [[x, y, hub]] : [];
  });
  return {
    option,
    network: {
      junctions: junctions2,
      roads: roads2,
      adjacent,
      ...data.tripJunctions && { tripJunctions: data.tripJunctions }
    },
    places,
    transportHubs,
    buildings: data.buildings
  };
}
function cityTripOptions(city) {
  const options = [
    { id: "city", label: "Citywide", places: [], network: city.network }
  ];
  const landmarks = nearestTripJunctions(city.network, city.places);
  if (landmarks.length >= 2) {
    options.push({
      id: "landmarks",
      label: "Landmark shuttle stops",
      places: city.places,
      network: { ...city.network, destinations: landmarks }
    });
  }
  const hubs = nearestTripJunctions(city.network, city.transportHubs);
  if (hubs.length >= 2) {
    options.push({
      id: "hubs",
      label: "Transport hubs",
      places: city.transportHubs,
      network: { ...city.network, destinations: hubs }
    });
  }
  return options;
}
function nearestTripJunctions(network, places) {
  const { junctions: junctions2, tripJunctions } = network;
  const reachable = tripJunctions ?? junctions2.map((_, i) => i);
  const stops = /* @__PURE__ */ new Set();
  for (const [x, y] of places) {
    let nearest = -1;
    let distance = Infinity;
    for (const id of reachable) {
      const point = junctions2[id];
      const squared = (point.x - x) ** 2 + (point.y - y) ** 2;
      if (squared < distance) {
        distance = squared;
        nearest = id;
      }
    }
    if (nearest >= 0) stops.add(nearest);
  }
  return [...stops];
}
const dt = 1 / 30;
function createSimulation(engine, count, seed, previous, network = historicalNetwork) {
  var _a;
  const { adjacent, junctions: junctions2, roads: roads2 } = network;
  let state = (previous == null ? void 0 : previous.state) ?? seed >>> 0;
  function random() {
    state = Math.imul(state, 1664525) + 1013904223 >>> 0;
    return state / 4294967296;
  }
  const n = junctions2.length, m = roads2.length;
  const tripJunctions = network.tripJunctions;
  const tripIndex = new Uint32Array(n);
  tripJunctions == null ? void 0 : tripJunctions.forEach((id, index) => {
    tripIndex[id] = index;
  });
  const tripCount = (tripJunctions == null ? void 0 : tripJunctions.length) ?? n;
  const closed = new Uint8Array(m), congestion = new Uint8Array(m);
  if (previous) {
    closed.set(previous.closed);
    congestion.set(previous.congestion);
  }
  const capacity = Float64Array.from(
    roads2,
    (r) => Math.max(
      3,
      count / roads2.length * (r.length / 145) * (r.lanes === 2 ? 1.35 : 0.8)
    )
  );
  function travelCost(e) {
    const r = roads2[e];
    return closed[e] ? Infinity : r.length / r.speed * (1 + 0.4 * congestion[e]);
  }
  const costs = Float64Array.from(roads2, (_, e) => travelCost(e));
  const routing = createRouting(engine, costs, network);
  const destination = new Uint32Array(count), junction = new Uint32Array(count);
  const lane = new Int32Array(count), progress = new Float64Array(count), nextRoad = new Int32Array(count).fill(-1);
  const traffic = new Int32Array(m), demand = new Int32Array(m);
  const waitingNext = new Int32Array(count).fill(-1), head = new Int32Array(n).fill(-1), tail = new Int32Array(n).fill(-1);
  const incoming = new Uint32Array(count), queueRank = new Uint32Array(count), waitingOnLane = new Uint32Array(m * 2);
  const tokens = new Float64Array(m * 2), speed = new Float64Array(m), speedFraction = new Float64Array(m);
  const tripKeys = new Int32Array(count);
  const trips = new Array(count);
  const receivers = [];
  const releases = [];
  function changeTrip(id, key) {
    const previous2 = tripKeys[id];
    if (previous2 === key) return;
    tripKeys[id] = key;
    const turn = routing.acquire(key);
    if (turn.subscribe) {
      releases[id]();
      releases[id] = turn.subscribe(receivers[id]);
    } else trips[id].write(turn);
    routing.release(previous2);
  }
  let tick = (previous == null ? void 0 : previous.tick) ?? 0, completed = (previous == null ? void 0 : previous.completed) ?? 0, rerouted = (previous == null ? void 0 : previous.rerouted) ?? 0, queued = 0, revision = (previous == null ? void 0 : previous.revision) ?? 0, publishing = false;
  const destinations = network.destinations;
  const destinationIndices = new Map(destinations == null ? void 0 : destinations.map((id, i) => [id, i]));
  function other(origin) {
    if (destinations) {
      const current = destinationIndices.get(origin);
      if (current === void 0)
        return destinations[Math.floor(random() * destinations.length)];
      return destinations[(current + 1 + Math.floor(random() * (destinations.length - 1))) % destinations.length];
    }
    const start2 = tripJunctions ? tripIndex[origin] : origin;
    const index = (start2 + 1 + Math.floor(random() * (tripCount - 1))) % tripCount;
    return tripJunctions ? tripJunctions[index] : index;
  }
  function joinQueue(i, at) {
    if (tail[at] !== -1) waitingNext[tail[at]] = i;
    else head[at] = i;
    tail[at] = i;
    waitingNext[i] = -1;
    queued++;
  }
  const retained = Math.min((previous == null ? void 0 : previous.lane.length) ?? 0, count);
  if (previous) {
    destination.set(previous.destination.subarray(0, retained));
    junction.set(previous.junction.subarray(0, retained));
    lane.set(previous.lane.subarray(0, retained));
    incoming.set(previous.incoming.subarray(0, retained));
    queueRank.set(previous.queueRank.subarray(0, retained));
    progress.set(previous.progress.subarray(0, retained));
    tokens.set(previous.tokens);
    for (let i = 0; i < retained; i++) {
      if (lane[i] >= 0) traffic[lane[i] >> 1]++;
    }
    for (let at = 0; at < n; at++) {
      for (let i = previous.head[at]; i !== -1; i = previous.waitingNext[i]) {
        if (i >= retained) continue;
        joinQueue(i, at);
        queueRank[i] = waitingOnLane[incoming[i]]++;
      }
    }
    if (retained === previous.lane.length) demand.set(previous.demand);
  }
  function observeDriver(i) {
    const key = junction[i] * n + destination[i];
    tripKeys[i] = key;
    const receive = (value) => {
      if (publishing && nextRoad[i] !== value) rerouted++;
      nextRoad[i] = value;
    };
    const turn = routing.acquire(key);
    if (turn.subscribe) {
      receivers[i] = receive;
      releases[i] = turn.subscribe(receive);
    } else {
      const trip = engine.source(turn);
      trips[i] = trip;
      engine.observe((c) => trip.read(c).read(c), receive);
    }
  }
  for (let i = 0; i < retained; i++) observeDriver(i);
  const startingTurns = /* @__PURE__ */ new Map();
  for (let i = retained; i < count; i++) {
    const index = Math.floor(random() * tripCount);
    const origin = tripJunctions ? tripJunctions[index] : index, dest = other(origin);
    destination[i] = dest;
    const startingKey = origin * n + dest;
    let edge = startingTurns.get(startingKey);
    if (edge === void 0) {
      edge = routing.startingTurn(origin, dest);
      startingTurns.set(startingKey, edge);
    }
    if (edge < 0) {
      junction[i] = origin;
      lane[i] = -1;
      progress[i] = 1;
      const approach = adjacent[origin].find((e) => !roads2[e].oneWay || roads2[e].b === origin);
      incoming[i] = 2 * approach + Number(roads2[approach].a === origin);
      joinQueue(i, origin);
      queueRank[i] = waitingOnLane[incoming[i]]++;
    } else {
      const r = roads2[edge], direction = r.a === origin ? 0 : 1;
      lane[i] = 2 * edge + direction;
      progress[i] = random();
      traffic[edge]++;
      junction[i] = direction ? r.a : r.b;
    }
    observeDriver(i);
  }
  routing.finishPlacement();
  startingTurns.clear();
  (_a = engine.finishSetup) == null ? void 0 : _a.call(engine);
  if (previous && retained < previous.lane.length) {
    for (let i = 0; i < retained; i++)
      if (lane[i] === -1 && nextRoad[i] >= 0) demand[nextRoad[i]]++;
  }
  function updateRoadSpeeds() {
    for (let e = 0; e < m; e++) {
      const road = roads2[e];
      const load = Math.min(6, traffic[e] / capacity[e]);
      speedFraction[e] = 1 / (1 + 0.24 * load * load);
      speed[e] = dt * road.speed * speedFraction[e] / road.length;
    }
  }
  updateRoadSpeeds();
  function publish(edges) {
    const changed = [];
    for (const e of edges) {
      const cost = travelCost(e);
      if (cost !== costs[e]) {
        costs[e] = cost;
        changed.push(e);
      }
    }
    if (!changed.length) return;
    publishing = true;
    try {
      routing.roadsChanged(changed);
    } finally {
      publishing = false;
    }
    revision++;
  }
  function toggleRoad(e) {
    if (!Number.isInteger(e) || e < 0 || e >= m) return false;
    closed[e] = 1 - closed[e];
    publish([e]);
    return true;
  }
  function refreshCosts(changed) {
    for (let e = 0; e < m; e++) {
      const load = (traffic[e] + demand[e]) / capacity[e];
      const level = Math.min(8, Math.floor(load * 1.6));
      if (level !== congestion[e]) {
        congestion[e] = level;
        changed.push(e);
      }
    }
  }
  const defaultConstruction = new ConstructionClock();
  const changedRoads = [];
  function step(construction) {
    tick++;
    const clock = construction === true ? defaultConstruction : construction;
    if (clock) clock.advance(dt, closed, random, changedRoads);
    if (tick % 30 === 0) refreshCosts(changedRoads);
    if (changedRoads.length) {
      publish(changedRoads);
      changedRoads.length = 0;
    }
    updateRoadSpeeds();
    for (let e = 0; e < m; e++) {
      const r = roads2[e];
      const rate = Math.max(0.8, capacity[e] * r.speed / r.length * 0.59);
      for (let d = 0; d < 2; d++) {
        const l = e * 2 + d;
        tokens[l] = Math.min(Math.max(1, rate * 0.45), tokens[l] + rate * dt);
      }
    }
    for (let i = 0; i < count; i++) {
      const l = lane[i];
      if (l < 0) continue;
      const e = l >> 1;
      progress[i] += speed[e];
      if (progress[i] < 1) continue;
      traffic[e]--;
      incoming[i] = l;
      lane[i] = -1;
      progress[i] = 1;
      const at = junction[i];
      if (at === destination[i]) {
        completed++;
        destination[i] = other(at);
        changeTrip(i, at * n + destination[i]);
      }
      joinQueue(i, at);
    }
    demand.fill(0);
    waitingOnLane.fill(0);
    for (let at = 0; at < n; at++) {
      let previous2 = -1;
      for (let i = head[at]; i !== -1; ) {
        const after = waitingNext[i];
        const e = nextRoad[i];
        if (e < 0) {
          queueRank[i] = waitingOnLane[incoming[i]]++;
          previous2 = i;
          i = after;
          continue;
        }
        const r = roads2[e], direction = r.a === at ? 0 : 1, l = 2 * e + direction;
        if (tokens[l] >= 1 && !closed[e]) {
          tokens[l]--;
          traffic[e]++;
          queued--;
          lane[i] = l;
          progress[i] = 0;
          if (previous2 === -1) head[at] = after;
          else waitingNext[previous2] = after;
          if (tail[at] === i) tail[at] = previous2;
          junction[i] = direction ? r.a : r.b;
          changeTrip(i, junction[i] * n + destination[i]);
        } else {
          demand[e]++;
          queueRank[i] = waitingOnLane[incoming[i]]++;
          previous2 = i;
        }
        i = after;
      }
    }
  }
  function checksum() {
    let hash = 2166136261;
    for (let i = 0; i < count; i++) {
      hash = Math.imul(hash ^ lane[i] + 2, 16777619);
      hash = Math.imul(hash ^ junction[i] * n + destination[i], 16777619);
      hash = Math.imul(hash ^ nextRoad[i] + 1, 16777619);
      hash = Math.imul(hash ^ Math.floor(progress[i] * 65535), 16777619);
    }
    return (hash >>> 0).toString(16).padStart(8, "0");
  }
  return {
    count,
    step,
    toggleRoad,
    reseed(seed2) {
      state = seed2 >>> 0;
    },
    snapshot() {
      return {
        state,
        tick,
        completed,
        rerouted,
        revision,
        closed,
        congestion,
        demand,
        tokens,
        destination,
        junction,
        lane,
        incoming,
        queueRank,
        progress,
        head,
        waitingNext
      };
    },
    closed,
    traffic,
    speedFraction,
    demand,
    congestion,
    lane,
    incoming,
    queueRank,
    progress,
    junction,
    destination,
    nextRoad,
    routeAt: routing.routeAt,
    routingStats: routing.stats,
    get costs() {
      return costs;
    },
    get tick() {
      return tick;
    },
    get queued() {
      return queued;
    },
    get completed() {
      return completed;
    },
    get rerouted() {
      return rerouted;
    },
    get revision() {
      return revision;
    },
    checksum,
    dispose() {
      for (const release of releases) release();
      engine.dispose();
    }
  };
}
const el = (id) => document.getElementById(id);
const query = new URLSearchParams(location.search);
const citySelect = el("city");
const crossingGroup = document.createElement("optgroup");
crossingGroup.label = "Bridge crossings";
const streetGroup = document.createElement("optgroup");
streetGroup.label = "Street maps";
for (const option of cityOptions) {
  const group = option.data === void 0 ? crossingGroup : streetGroup;
  const label = option.data === void 0 ? option.name : option.name + " · " + option.area;
  group.append(new Option(label, option.id));
}
citySelect.append(crossingGroup, streetGroup);
const selectedCity = cityOptions.find((option) => option.id === query.get("city")) ?? cityOptions[0];
citySelect.value = selectedCity.id;
citySelect.onchange = () => {
  const url = new URL(location.href);
  url.searchParams.set("city", citySelect.value);
  location.assign(url.href);
};
loadCity(selectedCity.id).then(start).catch(() => {
  el("notice").textContent = "The street map could not be loaded. Reload the page or select another city.";
});
function start(city) {
  const { roads: roads2, junctions: junctions2 } = city.network;
  const modern = city.option.id !== "konigsberg";
  el("city-name").textContent = modern ? city.option.name : "Königsberg on the Pregel";
  el("map-heading").textContent = city.option.area;
  if (modern) {
    el("city-intro").textContent = "Keep traffic moving through " + city.option.area + ". The Department of Traffic Cones has issued you one button and no supervision. Click a road to close or reopen it and watch the drivers reroute.";
    el("traffic").setAttribute(
      "aria-label",
      city.option.area + " driving map. Use the road selector and button to close or reopen a road."
    );
    el("historical-note").hidden = true;
    if (city.option.data) {
      el("osm-credit").hidden = false;
      el("street-data").href = city.option.data;
    }
    el("schematic-note").hidden = city.banks === void 0;
  }
  const library = el("library"), cars = el("cars"), seed = el("seed");
  cars.title = "Changing the count keeps the lowest-numbered cars and their trips.";
  library.title = "Switch the signals library while keeping the current city.";
  seed.title = "Change the random choices made from this point onward.";
  const number = new Intl.NumberFormat("en-US");
  const tripOptions = cityTripOptions(city);
  const trips = el("trips");
  el("trip-control").hidden = tripOptions.length < 2;
  for (const { id, label } of tripOptions) trips.add(new Option(label, id));
  const requestedTrips = query.get("trips");
  const selectedTrips = tripOptions.find(({ id }) => id === requestedTrips) ?? tripOptions.find(({ id }) => id === "landmarks") ?? tripOptions[0];
  trips.value = selectedTrips.id;
  if (selectedTrips.id === "hubs") {
    const names = selectedTrips.places.map(([, , name]) => name);
    el("city-intro").append(" Trips end near " + new Intl.ListFormat("en-US").format(names) + ".");
  }
  const cityNetwork = selectedTrips.network;
  trips.onchange = () => {
    const url = new URL(location.href);
    url.searchParams.set("trips", trips.value);
    location.assign(url.href);
  };
  const construction = new ConstructionClock();
  const replayMode = el("replay");
  const requestedReplay = query.get("replay");
  if (requestedReplay && [...replayMode.options].some((option) => option.value === requestedReplay))
    replayMode.value = requestedReplay;
  function replaysIncidents() {
    return Number(replayMode.value) > 0;
  }
  function cityTicksPerFrame() {
    return replayMode.value.startsWith("city-") ? Number(replayMode.value.slice("city-".length)) : Number(replayMode.value);
  }
  const fps = el("fps"), replayStatus = el("replay-status");
  let incidentReplay;
  let lastReport = -1, frameCount = 0;
  function updateReplayControls() {
    const active = replaysIncidents();
    el("closures").disabled = active;
    el("reopenings").disabled = active;
    el("construction-summary").hidden = active;
    replayStatus.hidden = !active;
    if (active) replayStatus.textContent = "Each road report advances the city by one driving tick.";
  }
  updateReplayControls();
  replayMode.onchange = () => {
    if (!replaysIncidents()) {
      incidentReplay = void 0;
      lastReport = -1;
    }
    updateReplayControls();
    remember();
    schedule();
  };
  const road = el("road"), toggle = el("toggle-road");
  const pause = el("pause"), step = el("step"), notice = el("notice");
  for (const name of libraries) library.add(new Option(name, name));
  for (const [control, param] of [
    [library, "signals"],
    [cars, "cars"]
  ]) {
    const value = query.get(param);
    if (value && [...control.options].some((o) => o.value === value))
      control.value = value;
  }
  if (query.has("seed") && Number.isInteger(Number(query.get("seed"))))
    seed.value = String(Number(query.get("seed")) >>> 0);
  for (const bridge of [true, false]) {
    const group = document.createElement("optgroup");
    group.label = bridge ? "Bridges" : "City streets";
    for (const [i, r] of roads2.entries())
      if (r.bridge === bridge) {
        const segment = r.bridge ? r.name : r.name + " · " + junctions2[r.a].name + " to " + junctions2[r.b].name;
        group.append(new Option(segment, String(i)));
      }
    if (group.childElementCount) road.append(group);
  }
  let selected = Math.max(
    0,
    roads2.findIndex((r) => r.name === (city.initialRoad ?? "Honigbrücke"))
  );
  road.value = String(selected);
  for (const name of ["closures", "reopenings"]) {
    const slider = el(name);
    const param = query.get(name);
    if (query.get("automatic") === "0") slider.value = "0";
    if (param && Number.isFinite(Number(param))) slider.value = param;
    const apply = () => {
      construction[name] = slider.valueAsNumber;
      el(name + "-value").textContent = slider.valueAsNumber.toFixed(2);
      const total = construction.closures + construction.reopenings;
      el("construction-summary").textContent = total ? "Expected share of roads closed over time: " + Math.round(100 * construction.closures / total) + "%." : "Automatic closures and reopenings are paused.";
    };
    apply();
    slider.oninput = () => {
      apply();
      remember();
    };
  }
  let playing = query.get("play") !== "0";
  let sim;
  let appliedLibrary;
  let parked;
  let frame = 0, previous = 0, accumulator = 0, reportAt = 0;
  let measuredTicks = 0, updateMilliseconds = 0;
  const tickTime = el("tick-time");
  let busy = false, onPage = true, resetPending = false, lastControlNotice = "";
  let controller;
  let pending = Promise.resolve();
  function remember() {
    const q = new URLSearchParams({
      city: city.option.id,
      signals: library.value,
      cars: cars.value,
      seed: seed.value
    });
    if (!playing) q.set("play", "0");
    q.set("replay", replayMode.value);
    if (tripOptions.length >= 2) q.set("trips", trips.value);
    q.set("closures", String(construction.closures));
    q.set("reopenings", String(construction.reopenings));
    history.replaceState(null, "", "?" + q);
  }
  function selectAndToggle(e) {
    if (busy || !sim || !sim.toggleRoad(e)) return;
    incidentReplay == null ? void 0 : incidentReplay.forgetRoad(e);
    selected = e;
    road.value = String(e);
    lastControlNotice = roads2[e].name + (sim.closed[e] ? " closed by order of the Department of Traffic Cones. Cars already on it can finish crossing." : " reopened. The cones have been reassigned.");
    update();
    draw(sim, selected);
  }
  const draw = createTrafficMap(
    el("traffic"),
    selectAndToggle,
    city
  );
  function advance() {
    if (!replaysIncidents()) sim.step(construction);
    else {
      incidentReplay ?? (incidentReplay = new DispatchReplay(roads2, sim));
      lastReport = incidentReplay.next(sim);
      sim.step(false);
    }
  }
  function update() {
    const disabled = busy || !sim;
    road.disabled = toggle.disabled = pause.disabled = seed.disabled = disabled;
    step.disabled = disabled || playing;
    replayMode.disabled = disabled;
    if (!sim) return;
    if (incidentReplay && replaysIncidents()) {
      replayStatus.textContent = lastReport >= 0 ? number.format(incidentReplay.reports) + " reports · " + roads2[lastReport].name + (sim.closed[lastReport] ? " closed" : " reopened") : "All replay roads are closed manually.";
    }
    toggle.textContent = sim.closed[selected] ? "Open road" : "Close road";
    pause.textContent = playing ? "Pause" : "Resume";
    pause.setAttribute("aria-pressed", String(!playing));
    notice.textContent = lastControlNotice || "Permit conditions: drivers already on a closed road may finish crossing. Yes, even the clown car.";
  }
  function animate(now) {
    frame = 0;
    if (!sim || busy || !playing || document.hidden) return;
    if (!previous) {
      previous = now;
      reportAt = now;
    }
    let ticks = cityTicksPerFrame();
    if (ticks === 0) {
      accumulator += Math.min(now - previous, 100);
      ticks = Math.min(3, Math.floor(accumulator / (1e3 / 30)));
      accumulator -= ticks * (1e3 / 30);
    }
    previous = now;
    if (ticks > 0) {
      const start2 = performance.now();
      for (let i = 0; i < ticks; i++) advance();
      updateMilliseconds += performance.now() - start2;
      measuredTicks += ticks;
      draw(sim, selected);
      frameCount++;
    }
    if (now - reportAt >= 1e3) {
      fps.textContent = (1e3 * frameCount / (now - reportAt)).toFixed(1);
      tickTime.textContent = measuredTicks ? (updateMilliseconds / measuredTicks).toFixed(2) + " ms" : "—";
      measuredTicks = updateMilliseconds = frameCount = 0;
      reportAt = now;
      update();
    }
    frame = requestAnimationFrame(animate);
  }
  function schedule() {
    cancelAnimationFrame(frame);
    frame = previous = accumulator = frameCount = 0;
    measuredTicks = updateMilliseconds = 0;
    fps.textContent = tickTime.textContent = "—";
    if (sim && !busy && playing && !document.hidden)
      frame = requestAnimationFrame(animate);
  }
  function parkGame() {
    if (!sim) return;
    parked = sim.snapshot();
    sim.dispose();
    sim = void 0;
  }
  async function makeSimulation(name, count, snapshot, signal) {
    const engine = await trafficEngine(name);
    try {
      if (signal.aborted) throw signal.reason;
      return createSimulation(
        engine,
        count,
        Number(seed.value),
        snapshot,
        cityNetwork
      );
    } catch (err) {
      engine.dispose();
      throw err;
    }
  }
  async function loadSimulation(signal) {
    const name = library.value;
    const count = Number(cars.value);
    parkGame();
    const fresh = resetPending || !parked;
    sim = await makeSimulation(name, count, fresh ? void 0 : parked, signal);
    parked = void 0;
    appliedLibrary = name;
    if (fresh) {
      incidentReplay = void 0;
      lastReport = -1;
      construction.restart();
      lastControlNotice = "";
    }
    resetPending = false;
  }
  function queueSimulationLoad() {
    controller == null ? void 0 : controller.abort();
    const request = new AbortController();
    controller = request;
    busy = true;
    update();
    schedule();
    pending = pending.then(async () => {
      if (request.signal.aborted) return;
      try {
        await loadSimulation(request.signal);
      } catch (err) {
        if (request.signal.aborted) return;
        lastControlNotice = "Could not load the simulation. Change the library or reset the city to retry.";
        notice.textContent = lastControlNotice;
        console.error(err);
        if (!sim && parked && appliedLibrary) {
          library.value = appliedLibrary;
          cars.value = String(parked.lane.length);
          try {
            sim = await makeSimulation(
              appliedLibrary,
              parked.lane.length,
              parked,
              request.signal
            );
            parked = void 0;
          } catch (restoreError) {
            if (!request.signal.aborted) console.error(restoreError);
          }
        }
      } finally {
        if (onPage && !request.signal.aborted) {
          busy = false;
          update();
          if (sim) {
            draw(sim, selected);
            remember();
          }
          schedule();
        }
      }
    });
  }
  pause.onclick = () => {
    playing = !playing;
    remember();
    update();
    schedule();
  };
  step.onclick = () => {
    if (sim && !busy && !playing) {
      const start2 = performance.now();
      advance();
      tickTime.textContent = (performance.now() - start2).toFixed(2) + " ms";
      draw(sim, selected);
      update();
    }
  };
  road.onchange = () => {
    selected = Number(road.value);
    if (sim) {
      draw(sim, selected);
      update();
    }
  };
  toggle.onclick = () => selectAndToggle(selected);
  el("reset").onclick = () => {
    resetPending = true;
    queueSimulationLoad();
  };
  library.onchange = () => queueSimulationLoad();
  cars.onchange = () => queueSimulationLoad();
  seed.onchange = () => {
    const value = Number(seed.value) >>> 0;
    seed.value = String(value);
    sim == null ? void 0 : sim.reseed(value);
    construction.restart();
    schedule();
    remember();
  };
  new ResizeObserver(() => {
    if (sim) draw(sim, selected);
  }).observe(el("traffic"));
  document.addEventListener("visibilitychange", schedule);
  window.addEventListener("pagehide", () => {
    onPage = false;
    controller == null ? void 0 : controller.abort();
    parkGame();
    busy = false;
    schedule();
  });
  window.addEventListener("pageshow", (e) => {
    if (e.persisted) {
      onPage = true;
      queueSimulationLoad();
    }
  });
  queueSimulationLoad();
}
