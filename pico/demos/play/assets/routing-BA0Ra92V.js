const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./additional-engines-C6PdiBSw.js","./preload-helper-CQrtv1eE.js"])))=>i.map(i=>d[i]);
import { _ as __vitePreload } from "./preload-helper-CQrtv1eE.js";
import { disposeAll, retainDerivedNode, releaseRetain, readDerivedOutsideComputation, readDerived, writeSource, readSource, createDerivedNode, createSourceNode } from "./dist-CJLqw4Pb.js";
import { c as computed, e as effect, s as signal, a as computed$1, b as signal$1, r as read, d as setSignal, f as stabilize, g as b, h as c } from "./signals-core.module-seXF3MiU.js";
const libraries = ["Pico", "Alien Signals", "Preact Signals", "r3"];
function createEngine(library) {
  const cleanups = [];
  const cleanup = () => {
    for (let i = cleanups.length - 1; i >= 0; i--) cleanups[i]();
    cleanups.length = 0;
  };
  if (library === "Pico") {
    return {
      source(initial) {
        const node = createSourceNode(initial);
        return {
          read: (caller) => caller ? readSource(caller, node) : node.value,
          write: (value) => writeSource(node, value)
        };
      },
      project(calculate) {
        const node = createDerivedNode(calculate);
        const retain = retainDerivedNode(node, () => {
        });
        cleanups.push(() => releaseRetain(retain));
        return (caller) => caller ? readDerived(caller, node) : readDerivedOutsideComputation(node);
      },
      observe(calculate, receive) {
        const node = createDerivedNode(calculate);
        const retain = retainDerivedNode(node, receive);
        cleanups.push(() => releaseRetain(retain));
        receive(readDerivedOutsideComputation(node));
      },
      dispose() {
        cleanup();
        disposeAll();
      }
    };
  }
  if (library === "Alien Signals") {
    return {
      source(initial) {
        const source = signal(initial);
        return { read: () => source(), write: (value) => source(value) };
      },
      project(calculate) {
        const field = signal(calculate());
        cleanups.push(
          effect(() => {
            field(calculate());
          })
        );
        return () => field();
      },
      observe(calculate, receive) {
        const itinerary = computed(() => calculate());
        cleanups.push(effect(() => receive(itinerary())));
      },
      dispose: cleanup
    };
  }
  if (library === "r3") {
    return {
      source(initial) {
        const source = signal$1(initial);
        return {
          read: () => read(source),
          write(value) {
            setSignal(source, value);
            stabilize();
          }
        };
      },
      project(calculate) {
        let field;
        const owner = computed$1(() => {
          const value = calculate();
          if (field !== void 0) setSignal(field, value);
          return value;
        });
        const projected = signal$1(read(owner), owner);
        field = projected;
        return () => read(projected);
      },
      observe(calculate, receive) {
        computed$1(() => receive(calculate()));
      },
      // Each write drains r3's queue. Replacing the dispatch releases the
      // remaining references to its train records, riders and computations.
      dispose: cleanup
    };
  }
  return {
    source(initial) {
      const source = c(initial);
      return {
        read: () => source.value,
        write: (value) => {
          source.value = value;
        }
      };
    },
    project(calculate) {
      const projection = b(() => calculate());
      const field = c(projection.peek());
      cleanups.push(
        projection.subscribe((value) => {
          field.value = value;
        })
      );
      return () => field.value;
    },
    observe(calculate, receive) {
      const itinerary = b(() => calculate());
      cleanups.push(itinerary.subscribe(receive));
    },
    dispose: cleanup
  };
}
async function trafficEngine(name) {
  const base = libraries.some((core) => core === name) ? createEngine(name) : await (await __vitePreload(async () => {
    const { loadAdditionalEngine } = await import("./additional-engines-C6PdiBSw.js");
    return { loadAdditionalEngine };
  }, true ? __vite__mapDeps([0,1]) : void 0, import.meta.url)).loadAdditionalEngine(name);
  switch (name) {
    case "Pico": {
      const pico = await __vitePreload(() => import("./dist-CJLqw4Pb.js"), true ? [] : void 0, import.meta.url);
      return { ...base, turnSource(initial) {
        const source = pico.createSourceNode(initial);
        const turn = pico.createDerivedNode((c2) => pico.readSource(c2, source));
        return {
          read: () => source.value,
          write: (value) => pico.writeSource(source, value),
          subscribe(receive) {
            const handle = pico.retainDerivedNode(turn, receive);
            receive(source.value);
            return () => pico.releaseRetain(handle);
          }
        };
      } };
    }
    case "Preact Signals": {
      const { signal: signal2 } = await __vitePreload(async () => {
        const { signal: signal3 } = await import("./signals-core.module-seXF3MiU.js").then((n) => n.l);
        return { signal: signal3 };
      }, true ? [] : void 0, import.meta.url);
      return { ...base, turnSource(initial) {
        const turn = signal2(initial);
        return { read: () => turn.value, write: (road) => {
          turn.value = road;
        }, subscribe: (receive) => turn.subscribe(receive) };
      } };
    }
    case "Alien Signals": {
      const { signal: signal2, effect: effect2 } = await __vitePreload(async () => {
        const { signal: signal3, effect: effect3 } = await import("./signals-core.module-seXF3MiU.js").then((n) => n.k);
        return { signal: signal3, effect: effect3 };
      }, true ? [] : void 0, import.meta.url);
      return { ...base, turnSource(initial) {
        const turn = signal2(initial);
        return { read: () => turn(), write: (road) => turn(road), subscribe: (receive) => effect2(() => receive(turn())) };
      } };
    }
    case "Tansu": {
      const { writable } = await __vitePreload(async () => {
        const { writable: writable2 } = await import("./tansu-DuZBpsMW.js");
        return { writable: writable2 };
      }, true ? [] : void 0, import.meta.url);
      return { ...base, turnSource(initial) {
        const turn = writable(initial);
        return { read: () => turn(), write: turn.set, subscribe: (receive) => turn.subscribe(receive) };
      } };
    }
    default:
      return base;
  }
}
const width = 1024;
const height = 640;
const shores = {
  "North bank": [
    [-20, -20],
    [1044, -20],
    [1044, 173],
    [950, 169],
    [850, 190],
    [744, 211],
    [652, 220],
    [565, 219],
    [458, 222],
    [360, 230],
    [261, 241],
    [169, 259],
    [77, 271],
    [-20, 280]
  ],
  Kneiphof: [
    [172, 320],
    [207, 296],
    [280, 277],
    [374, 262],
    [464, 256],
    [524, 262],
    [558, 280],
    [570, 303],
    [557, 325],
    [522, 347],
    [459, 365],
    [371, 381],
    [302, 384],
    [242, 375],
    [197, 353]
  ],
  Lomse: [
    [607, 303],
    [628, 281],
    [679, 265],
    [756, 252],
    [849, 238],
    [947, 217],
    [1044, 209],
    [1044, 417],
    [950, 430],
    [861, 428],
    [778, 407],
    [708, 383],
    [649, 350],
    [618, 332]
  ],
  "South bank": [
    [-20, 365],
    [77, 375],
    [155, 392],
    [234, 414],
    [302, 428],
    [383, 430],
    [470, 416],
    [551, 397],
    [599, 386],
    [642, 398],
    [712, 436],
    [787, 465],
    [868, 483],
    [959, 479],
    [1044, 466],
    [1044, 660],
    [-20, 660]
  ]
};
function place(land, points) {
  return points.map(([x, y, name]) => ({ x, y, name, land }));
}
const junctions = [
  ...place("North bank", [
    [70, 74, "Western gate"],
    [273, 82, "Castle market"],
    [450, 68, "Castle square"],
    [691, 79, "Lower town"],
    [919, 62, "Eastern gate"],
    [92, 221, "West quay"],
    [275, 207, "Merchant quay"],
    [457, 189, "Smith quay"],
    [730, 177, "Timber quay"],
    [940, 142, "East quay"]
  ]),
  ...place("Kneiphof", [
    [242, 313, "West market"],
    [392, 281, "North market"],
    [519, 285, "Cathedral court"],
    [260, 352, "South market"],
    [397, 353, "Island quay"],
    [523, 324, "Cathedral quay"]
  ]),
  ...place("Lomse", [
    [651, 302, "West landing"],
    [750, 279, "Timber yards"],
    [946, 259, "Upstream landing"],
    [689, 348, "Island meadows"],
    [802, 379, "Southern landing"],
    [957, 394, "East meadows"]
  ]),
  ...place("South bank", [
    [81, 415, "West wharf"],
    [267, 462, "Green quay"],
    [459, 453, "River market"],
    [609, 428, "Warehouse quay"],
    [809, 502, "High quay"],
    [948, 509, "East wharf"],
    [99, 563, "West gate"],
    [276, 573, "Trade square"],
    [470, 552, "South market"],
    [624, 568, "Warehouse square"],
    [810, 589, "South gate"],
    [949, 588, "East gate"]
  ])
];
function makeRoad(points, a, b2, name, lanes, bridge, oneWay, shape = []) {
  const u = points[a], v = points[b2];
  const segments = [];
  let x = u.x, y = u.y, length = 0;
  for (const [nextX, nextY] of [...shape, [v.x, v.y]]) {
    const dx = nextX - x, dy = nextY - y, distance = Math.hypot(dx, dy);
    if (!distance) continue;
    segments.push({ x, y, dx, dy, length: distance, start: length });
    length += distance;
    x = nextX;
    y = nextY;
  }
  return {
    a,
    b: b2,
    name,
    lanes,
    bridge,
    oneWay,
    segments,
    dx: v.x - u.x,
    dy: v.y - u.y,
    length,
    speed: lanes === 2 ? 65 : 49
  };
}
function segmentAt(road, distance) {
  const segments = road.segments;
  let i = 0;
  while (i + 1 < segments.length && segments[i + 1].start <= distance) i++;
  return segments[i];
}
const roads = [];
function street(a, b2, name, lanes = 1) {
  roads.push(
    makeRoad(
      junctions,
      a,
      b2,
      name,
      lanes,
      junctions[a].land !== junctions[b2].land,
      false
    )
  );
}
function blockStreets(start, columns, labels) {
  for (let c2 = 0; c2 < columns; c2++) {
    street(start + c2, start + columns + c2, "Cross street");
    if (c2 + 1 < columns) {
      street(start + c2, start + c2 + 1, labels[0], 2);
      street(start + columns + c2, start + columns + c2 + 1, labels[1], 2);
    }
  }
}
blockStreets(0, 5, ["Castle road", "North quay"]);
blockStreets(10, 3, ["Cathedral road", "Island quay"]);
blockStreets(16, 3, ["Timber road", "Meadow lane"]);
blockStreets(22, 6, ["Warehouse quay", "South road"]);
street(1, 7, "Market lane");
street(24, 31, "Market lane");
street(6, 10, "Krämerbrücke", 2);
street(7, 11, "Schmiedebrücke", 2);
street(13, 23, "Grüne Brücke", 2);
street(14, 24, "Köttelbrücke", 2);
street(8, 17, "Holzbrücke", 2);
street(20, 26, "Hohe Brücke", 2);
street(15, 16, "Honigbrücke", 2);
const bridges = roads.flatMap((r, e) => r.bridge ? [e] : []);
const adjacent = junctions.map(
  (_, i) => roads.flatMap((road, e) => road.a === i || road.b === i ? [e] : [])
);
const historicalNetwork = { junctions, roads, adjacent };
function createSearch(destination, network, incoming, costs) {
  const n = network.junctions.length;
  const distance = new Float64Array(n);
  const turn = new Int32Array(n), settled = new Int32Array(n);
  const heap = new Int32Array(n), heapIndex = new Int32Array(n);
  const firstRead = new Int32Array(costs.length);
  const examined = [];
  let heapSize = 0, pending = destination, expanded = 0;
  function reset() {
    distance.fill(Infinity);
    distance[destination] = 0;
    turn.fill(-1);
    settled.fill(-1);
    settled[destination] = 0;
    heapIndex.fill(-1);
    for (const e of examined) firstRead[e] = 0;
    examined.length = heapSize = expanded = 0;
    pending = destination;
  }
  function before(a, b2) {
    return distance[a] < distance[b2] || distance[a] === distance[b2] && a < b2;
  }
  function decrease(node) {
    let i = heapIndex[node];
    if (i < 0) i = heapSize++;
    while (i > 0) {
      const parent = i - 1 >>> 1, other = heap[parent];
      if (!before(node, other)) break;
      heap[i] = other;
      heapIndex[other] = i;
      i = parent;
    }
    heap[i] = node;
    heapIndex[node] = i;
  }
  function pop() {
    if (!heapSize) return -1;
    const result = heap[0], end = heap[--heapSize];
    heapIndex[result] = -1;
    if (heapSize > 0) {
      let i = 0;
      for (let child = 1; child < heapSize; child = 2 * i + 1) {
        if (child + 1 < heapSize && before(heap[child + 1], heap[child])) child++;
        const other = heap[child];
        if (!before(other, end)) break;
        heap[i] = other;
        heapIndex[other] = i;
        i = child;
      }
      heap[i] = end;
      heapIndex[end] = i;
    }
    return result;
  }
  function reach(origin) {
    while (settled[origin] === -1 && pending !== -1) {
      const at = pending, elapsed = distance[at];
      expanded++;
      for (const e of incoming[at]) {
        const road = network.roads[e], from = road.b === at ? road.a : road.b;
        if (settled[from] !== -1) continue;
        if (!firstRead[e]) {
          firstRead[e] = expanded;
          examined.push(e);
        }
        const candidate = elapsed + costs[e];
        if (candidate < distance[from]) {
          distance[from] = candidate;
          turn[from] = e;
          decrease(from);
        }
      }
      pending = pop();
      if (pending !== -1) settled[pending] = expanded;
    }
    return settled[origin] === -1 ? expanded : settled[origin];
  }
  reset();
  return { reach, reset, firstRead, examined, settled, turn };
}
function createRouting(engine, costs, network = historicalNetwork) {
  const { junctions: junctions2, roads: roads2, adjacent: adjacent2 } = network, n = junctions2.length;
  const incoming = adjacent2.map((edges, at) => edges.filter((e) => !roads2[e].oneWay || roads2[e].b === at));
  const choice = (road) => {
    var _a;
    return ((_a = engine.turnSource) == null ? void 0 : _a.call(engine, road)) ?? engine.source(road);
  };
  const arrival = choice(-1);
  const destinations = /* @__PURE__ */ new Map();
  const watching = roads2.map(() => /* @__PURE__ */ new Set());
  const stats = { searches: 0, examinedRoads: 0, cacheHits: 0, activeQueries: 0 };
  function getDestination(id) {
    let entry = destinations.get(id);
    if (!entry) {
      entry = { id, search: createSearch(id, network, incoming, costs), active: /* @__PURE__ */ new Map(), invalidFrom: Infinity };
      destinations.set(id, entry);
      stats.searches++;
    }
    return entry;
  }
  function reach(entry, origin) {
    const examined = entry.search.examined, before = examined.length;
    const depth = entry.search.reach(origin);
    for (let i = before; i < examined.length; i++) watching[examined[i]].add(entry);
    stats.examinedRoads += examined.length - before;
    return depth;
  }
  function unwatch(entry) {
    for (const e of entry.search.examined) watching[e].delete(entry);
  }
  function rebuild(entry) {
    unwatch(entry);
    entry.search.reset();
    entry.invalidFrom = Infinity;
    stats.searches++;
    for (const [origin, query] of entry.active) {
      query.depth = reach(entry, origin);
      const next = entry.search.turn[origin];
      if (next !== query.road) {
        query.road = next;
        query.choice.write(next);
      }
    }
  }
  function lookup(entry, origin) {
    const settled = entry.search.settled[origin];
    if (entry.invalidFrom !== Infinity && (settled === -1 || settled >= entry.invalidFrom)) rebuild(entry);
    return reach(entry, origin);
  }
  function acquire(key) {
    const origin = Math.floor(key / n), destination = key % n;
    if (origin === destination) return arrival;
    const entry = getDestination(destination);
    const existing = entry.active.get(origin);
    if (existing) {
      stats.cacheHits++;
      existing.drivers++;
      return existing.choice;
    }
    const depth = lookup(entry, origin);
    const road = entry.search.turn[origin];
    const query = { road, choice: choice(road), drivers: 1, depth };
    entry.active.set(origin, query);
    stats.activeQueries++;
    return query.choice;
  }
  function release(key) {
    const origin = Math.floor(key / n), entry = destinations.get(key % n);
    const query = entry == null ? void 0 : entry.active.get(origin);
    if (entry && query && --query.drivers === 0) {
      entry.active.delete(origin);
      stats.activeQueries--;
      if (!entry.active.size) {
        unwatch(entry);
        destinations.delete(entry.id);
      }
    }
  }
  function roadsChanged(edges) {
    const affected = /* @__PURE__ */ new Set();
    for (const e of edges) for (const entry of watching[e]) {
      entry.invalidFrom = Math.min(entry.invalidFrom, entry.search.firstRead[e]);
      affected.add(entry);
    }
    for (const entry of affected) {
      for (const query of entry.active.values()) if (query.depth >= entry.invalidFrom) {
        rebuild(entry);
        break;
      }
    }
  }
  return {
    acquire,
    release,
    roadsChanged,
    stats,
    startingTurn(origin, destination) {
      const entry = getDestination(destination);
      lookup(entry, origin);
      return entry.search.turn[origin];
    },
    finishPlacement() {
      for (const entry of destinations.values()) if (!entry.active.size) {
        unwatch(entry);
        destinations.delete(entry.id);
      }
    },
    routeAt(origin, destination) {
      const entry = destinations.get(destination);
      const active = entry == null ? void 0 : entry.active.get(origin);
      if (active) return active.road;
      const settled = (entry == null ? void 0 : entry.search.settled[origin]) ?? -1;
      if (entry && settled !== -1 && settled < entry.invalidFrom) return entry.search.turn[origin];
      const scratch = createSearch(destination, network, incoming, costs);
      scratch.reach(origin);
      return scratch.turn[origin];
    }
  };
}
export {
  shores as a,
  bridges as b,
  createRouting as c,
  historicalNetwork as d,
  height as h,
  junctions as j,
  makeRoad as m,
  roads as r,
  segmentAt as s,
  trafficEngine as t,
  width as w
};
