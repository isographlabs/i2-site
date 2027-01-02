var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
class NotReadyError extends Error {
  constructor(e) {
    super();
    __publicField(this, "source");
    this.source = e;
  }
}
class StatusError extends Error {
  constructor(e, t) {
    super(t instanceof Error ? t.message : String(t), { cause: t });
    __publicField(this, "source");
    this.source = e;
  }
}
const REACTIVE_NONE = 0;
const REACTIVE_CHECK = 1 << 0;
const REACTIVE_DIRTY = 1 << 1;
const REACTIVE_RECOMPUTING_DEPS = 1 << 2;
const REACTIVE_IN_HEAP = 1 << 3;
const REACTIVE_IN_HEAP_HEIGHT = 1 << 4;
const REACTIVE_ZOMBIE = 1 << 5;
const REACTIVE_DISPOSED = 1 << 6;
const REACTIVE_OPTIMISTIC_DIRTY = 1 << 7;
const STATUS_PENDING = 1 << 0;
const STATUS_ERROR = 1 << 1;
const STATUS_UNINITIALIZED = 1 << 2;
const EFFECT_RENDER = 1;
const EFFECT_USER = 2;
const EFFECT_TRACKED = 3;
const NOT_PENDING = {};
const defaultContext = {};
function actualInsertIntoHeap(e, t) {
  var _a, _b, _c;
  const n = (((_a = e.i) == null ? void 0 : _a.t) ? (_b = e.i.u) == null ? void 0 : _b.o : (_c = e.i) == null ? void 0 : _c.o) ?? -1;
  if (n >= e.o) e.o = n + 1;
  const i = e.o;
  const r = t.l[i];
  if (r === void 0) t.l[i] = e;
  else {
    const t2 = r.T;
    t2.R = e;
    e.T = t2;
    r.T = e;
  }
  if (i > t.O) t.O = i;
}
function insertIntoHeap(e, t) {
  let n = e.S;
  if (n & (REACTIVE_IN_HEAP | REACTIVE_RECOMPUTING_DEPS)) return;
  if (n & REACTIVE_CHECK) {
    e.S = n & -4 | REACTIVE_DIRTY | REACTIVE_IN_HEAP;
  } else e.S = n | REACTIVE_IN_HEAP;
  if (!(n & REACTIVE_IN_HEAP_HEIGHT)) actualInsertIntoHeap(e, t);
}
function insertIntoHeapHeight(e, t) {
  let n = e.S;
  if (n & (REACTIVE_IN_HEAP | REACTIVE_RECOMPUTING_DEPS | REACTIVE_IN_HEAP_HEIGHT)) return;
  e.S = n | REACTIVE_IN_HEAP_HEIGHT;
  actualInsertIntoHeap(e, t);
}
function deleteFromHeap(e, t) {
  const n = e.S;
  if (!(n & (REACTIVE_IN_HEAP | REACTIVE_IN_HEAP_HEIGHT))) return;
  e.S = n & -25;
  const i = e.o;
  if (e.T === e) t.l[i] = void 0;
  else {
    const n2 = e.R;
    const r = t.l[i];
    const o = n2 ?? r;
    if (e === r) t.l[i] = n2;
    else e.T.R = n2;
    o.T = e.T;
  }
  e.T = e;
  e.R = void 0;
}
function markHeap(e) {
  if (e._) return;
  e._ = true;
  for (let t = 0; t <= e.O; t++) {
    for (let n = e.l[t]; n !== void 0; n = n.R) {
      if (n.S & REACTIVE_IN_HEAP) markNode(n);
    }
  }
}
function markNode(e, t = REACTIVE_DIRTY) {
  const n = e.S;
  if ((n & (REACTIVE_CHECK | REACTIVE_DIRTY)) >= t) return;
  e.S = n & -4 | t;
  for (let t2 = e.I; t2 !== null; t2 = t2.p) {
    markNode(t2.h, REACTIVE_CHECK);
  }
  if (e.A !== null) {
    for (let t2 = e.A; t2 !== null; t2 = t2.P) {
      for (let e2 = t2.I; e2 !== null; e2 = e2.p) {
        markNode(e2.h, REACTIVE_CHECK);
      }
    }
  }
}
function runHeap(e, t) {
  e._ = false;
  for (e.C = 0; e.C <= e.O; e.C++) {
    let n = e.l[e.C];
    while (n !== void 0) {
      if (n.S & REACTIVE_IN_HEAP) t(n);
      else adjustHeight(n, e);
      n = e.l[e.C];
    }
  }
  e.O = 0;
}
function adjustHeight(e, t) {
  deleteFromHeap(e, t);
  let n = e.o;
  for (let t2 = e.N; t2; t2 = t2.D) {
    const e2 = t2.V;
    const i = e2.m || e2;
    if (i.L && i.o >= n) n = i.o + 1;
  }
  if (e.o !== n) {
    e.o = n;
    for (let n2 = e.I; n2 !== null; n2 = n2.p) {
      insertIntoHeapHeight(n2.h, t);
    }
  }
}
const transitions = /* @__PURE__ */ new Set();
const dirtyQueue = { l: new Array(2e3).fill(void 0), _: false, C: 0, O: 0 };
const zombieQueue = { l: new Array(2e3).fill(void 0), _: false, C: 0, O: 0 };
let clock = 0;
let activeTransition = null;
let scheduled = false;
function runLaneEffects(e) {
  for (const t of activeLanes) {
    if (t.k || t.U.size > 0) continue;
    const n = t.W[e - 1];
    if (n.length) {
      t.W[e - 1] = [];
      runQueue(n, e);
    }
  }
}
function schedule() {
  if (scheduled) return;
  scheduled = true;
  if (!globalQueue.M) queueMicrotask(flush);
}
class Queue {
  constructor() {
    __publicField(this, "i", null);
    __publicField(this, "F", [[], []]);
    __publicField(this, "G", []);
    __publicField(this, "created", clock);
  }
  addChild(e) {
    this.G.push(e);
    e.i = this;
  }
  removeChild(e) {
    const t = this.G.indexOf(e);
    if (t >= 0) {
      this.G.splice(t, 1);
      e.i = null;
    }
  }
  notify(e, t, n, i) {
    if (this.i) return this.i.notify(e, t, n, i);
    return false;
  }
  run(e) {
    var _a, _b;
    if (this.F[e - 1].length) {
      const t = this.F[e - 1];
      this.F[e - 1] = [];
      runQueue(t, e);
    }
    for (let t = 0; t < this.G.length; t++) (_b = (_a = this.G[t]).run) == null ? void 0 : _b.call(_a, e);
  }
  enqueue(e, t) {
    if (e) {
      if (currentOptimisticLane) {
        const n = findLane(currentOptimisticLane);
        n.W[e - 1].push(t);
      } else {
        this.F[e - 1].push(t);
      }
    }
    schedule();
  }
  stashQueues(e) {
    e.F[0].push(...this.F[0]);
    e.F[1].push(...this.F[1]);
    this.F = [[], []];
    for (let t = 0; t < this.G.length; t++) {
      let n = this.G[t];
      let i = e.G[t];
      if (!i) {
        i = { F: [[], []], G: [] };
        e.G[t] = i;
      }
      n.stashQueues(i);
    }
  }
  restoreQueues(e) {
    this.F[0].push(...e.F[0]);
    this.F[1].push(...e.F[1]);
    for (let t = 0; t < e.G.length; t++) {
      const n = e.G[t];
      let i = this.G[t];
      if (i) i.restoreQueues(n);
    }
  }
}
const _GlobalQueue = class _GlobalQueue extends Queue {
  constructor() {
    super(...arguments);
    __publicField(this, "M", false);
    __publicField(this, "$", []);
    __publicField(this, "H", []);
    __publicField(this, "j", /* @__PURE__ */ new Set());
  }
  flush() {
    if (this.M) return;
    this.M = true;
    try {
      runHeap(dirtyQueue, _GlobalQueue.K);
      if (activeTransition) {
        const e = transitionComplete(activeTransition);
        if (!e) {
          let e2 = activeTransition;
          runHeap(zombieQueue, _GlobalQueue.K);
          this.$ = [];
          this.H = [];
          this.j = /* @__PURE__ */ new Set();
          runLaneEffects(EFFECT_RENDER);
          runLaneEffects(EFFECT_USER);
          this.stashQueues(activeTransition.X);
          clock++;
          scheduled = dirtyQueue.O >= dirtyQueue.C;
          reassignPendingTransition(activeTransition.$);
          activeTransition = null;
          finalizePureQueue(null, true);
          return;
        }
        this.$ !== activeTransition.$ && this.$.push(...activeTransition.$);
        this.restoreQueues(activeTransition.X);
        transitions.delete(activeTransition);
        const t = activeTransition;
        activeTransition = null;
        reassignPendingTransition(this.$);
        finalizePureQueue(t);
      } else {
        if (transitions.size) runHeap(zombieQueue, _GlobalQueue.K);
        finalizePureQueue();
      }
      clock++;
      scheduled = dirtyQueue.O >= dirtyQueue.C;
      runLaneEffects(EFFECT_RENDER);
      this.run(EFFECT_RENDER);
      runLaneEffects(EFFECT_USER);
      this.run(EFFECT_USER);
    } finally {
      this.M = false;
    }
  }
  notify(e, t, n, i) {
    if (t & STATUS_PENDING) {
      if (n & STATUS_PENDING) {
        const t2 = i !== void 0 ? i : e.q;
        if (activeTransition && t2 && !activeTransition.Z.includes(t2.source)) {
          activeTransition.Z.push(t2.source);
          schedule();
        }
      }
      return true;
    }
    return false;
  }
  initTransition(e) {
    if (e) e = currentTransition(e);
    if (e && e === activeTransition) return;
    if (!e && activeTransition && activeTransition.J === clock) return;
    if (!activeTransition) {
      activeTransition = e ?? {
        J: clock,
        $: [],
        Z: [],
        H: [],
        j: /* @__PURE__ */ new Set(),
        ee: [],
        X: { F: [[], []], G: [] },
        te: false
      };
    } else if (e) {
      const t = activeTransition;
      t.te = e;
      e.ee.push(...t.ee);
      for (const n of activeLanes) {
        if (n.ne === t) n.ne = e;
      }
      e.H.push(...t.H);
      for (const n of t.j) {
        e.j.add(n);
      }
      transitions.delete(t);
      activeTransition = e;
    }
    transitions.add(activeTransition);
    activeTransition.J = clock;
    for (let e2 = 0; e2 < this.$.length; e2++) {
      const t = this.$[e2];
      t.ne = activeTransition;
      activeTransition.$.push(t);
    }
    this.$ = activeTransition.$;
    for (let e2 = 0; e2 < this.H.length; e2++) {
      const t = this.H[e2];
      t.ne = activeTransition;
      activeTransition.H.push(t);
    }
    this.H = activeTransition.H;
    for (const e2 of activeLanes) {
      if (!e2.ne) e2.ne = activeTransition;
    }
    for (const e2 of this.j) activeTransition.j.add(e2);
    this.j = activeTransition.j;
  }
};
__publicField(_GlobalQueue, "K");
__publicField(_GlobalQueue, "Y");
__publicField(_GlobalQueue, "B", null);
let GlobalQueue = _GlobalQueue;
function insertSubs(e, t = false) {
  const n = e.ie || currentOptimisticLane;
  for (let i = e.I; i !== null; i = i.p) {
    if (t && n) {
      i.h.S |= REACTIVE_OPTIMISTIC_DIRTY;
      assignOrMergeLane(i.h, n);
    } else if (t) {
      i.h.S |= REACTIVE_OPTIMISTIC_DIRTY;
      i.h.ie = void 0;
    }
    const e2 = i.h;
    if (e2.re === EFFECT_TRACKED) {
      if (!e2.oe) {
        e2.oe = true;
        e2.se.enqueue(EFFECT_USER, e2.ue);
      }
      continue;
    }
    const r = i.h.S & REACTIVE_ZOMBIE ? zombieQueue : dirtyQueue;
    if (r.C > i.h.o) r.C = i.h.o;
    insertIntoHeap(i.h, r);
  }
}
function finalizePureQueue(e = null, t = false) {
  let n = !t;
  if (!t) checkBoundaryChildren(globalQueue);
  if (dirtyQueue.O >= dirtyQueue.C) runHeap(dirtyQueue, GlobalQueue.K);
  if (n) {
    const t2 = globalQueue.$;
    for (let e2 = 0; e2 < t2.length; e2++) {
      const n3 = t2[e2];
      if (n3.ce !== NOT_PENDING) {
        n3.le = n3.ce;
        n3.ce = NOT_PENDING;
        if (n3.re && n3.re !== EFFECT_TRACKED) n3.oe = true;
      }
      n3.ae &= ~STATUS_UNINITIALIZED;
      if (n3.L) GlobalQueue.Y(n3, false, true);
    }
    t2.length = 0;
    const n2 = e ? e.H : globalQueue.H;
    for (let e2 = 0; e2 < n2.length; e2++) {
      const t3 = n2[e2];
      const i = t3.ce;
      t3.ie = void 0;
      if (i !== NOT_PENDING && t3.le !== i) {
        t3.le = i;
        insertSubs(t3, true);
      }
      t3.ce = NOT_PENDING;
      t3.ne = null;
    }
    n2.length = 0;
    e ? e.j : globalQueue.j;
    for (const t3 of activeLanes) {
      const n3 = e ? t3.ne === e : !t3.ne;
      if (!n3) continue;
      if (!t3.k) {
        if (t3.W[0].length) runQueue(t3.W[0], EFFECT_RENDER);
        if (t3.W[1].length) runQueue(t3.W[1], EFFECT_USER);
      }
      if (t3.fe.ie === t3) t3.fe.ie = void 0;
      t3.U.clear();
      t3.W[0].length = 0;
      t3.W[1].length = 0;
      activeLanes.delete(t3);
      signalLanes.delete(t3.fe);
    }
  }
}
function checkBoundaryChildren(e) {
  var _a;
  for (const t of e.G) {
    (_a = t.checkSources) == null ? void 0 : _a.call(t);
    checkBoundaryChildren(t);
  }
}
function reassignPendingTransition(e) {
  for (let t = 0; t < e.length; t++) {
    e[t].ne = activeTransition;
  }
}
const globalQueue = new GlobalQueue();
function flush() {
  while (scheduled) {
    globalQueue.flush();
  }
}
function runQueue(e, t) {
  for (let n = 0; n < e.length; n++) e[n](t);
}
function transitionComplete(e) {
  var _a;
  if (e.te) return true;
  if (e.ee.length) return false;
  let t = true;
  for (let n = 0; n < e.Z.length; n++) {
    const i = e.Z[n];
    if (i.ae & STATUS_PENDING && ((_a = i.q) == null ? void 0 : _a.source) === i) {
      t = false;
      break;
    }
  }
  t && (e.te = true);
  return t;
}
function currentTransition(e) {
  while (e.te && typeof e.te === "object") e = e.te;
  return e;
}
function runInTransition(e, t) {
  const n = activeTransition;
  try {
    activeTransition = currentTransition(e);
    return t();
  } finally {
    activeTransition = n;
  }
}
const signalLanes = /* @__PURE__ */ new WeakMap();
const activeLanes = /* @__PURE__ */ new Set();
function getOrCreateLane(e) {
  let t = signalLanes.get(e);
  if (t) {
    return findLane(t);
  }
  const n = e.Ee;
  const i = (n == null ? void 0 : n.ie) ? findLane(n.ie) : null;
  t = { fe: e, U: /* @__PURE__ */ new Set(), W: [[], []], k: null, ne: activeTransition, Te: i };
  signalLanes.set(e, t);
  activeLanes.add(t);
  e.de = e.Re || 0;
  return t;
}
function findLane(e) {
  while (e.k) e = e.k;
  return e;
}
function mergeLanes(e, t) {
  e = findLane(e);
  t = findLane(t);
  if (e === t) return e;
  t.k = e;
  for (const n of t.U) e.U.add(n);
  e.W[0].push(...t.W[0]);
  e.W[1].push(...t.W[1]);
  return e;
}
function resolveLane(e) {
  const t = e.ie;
  if (!t) return void 0;
  const n = findLane(t);
  if (activeLanes.has(n)) return n;
  e.ie = void 0;
  return void 0;
}
function hasActiveOverride(e) {
  return !!(e.Oe && e.ce !== NOT_PENDING);
}
function assignOrMergeLane(e, t) {
  const n = findLane(t);
  const i = e.ie;
  if (i) {
    if (i.k) {
      e.ie = t;
      return;
    }
    const r = findLane(i);
    if (activeLanes.has(r)) {
      if (r !== n && !hasActiveOverride(e)) {
        if (n.Te && findLane(n.Te) === r) {
          e.ie = t;
        } else if (r.Te && findLane(r.Te) === n) ;
        else mergeLanes(n, r);
      }
      return;
    }
  }
  e.ie = t;
}
function handleAsync(e, t, n) {
  const i = typeof t === "object" && t !== null;
  const r = i && untrack(() => t[Symbol.asyncIterator]);
  const o = !r && i && untrack(() => typeof t.then === "function");
  if (!o && !r) {
    e.Se = null;
    return t;
  }
  e.Se = t;
  let s;
  const handleError = (n2) => {
    if (e.Se !== t) return;
    globalQueue.initTransition(e.ne);
    notifyStatus(e, n2 instanceof NotReadyError ? STATUS_PENDING : STATUS_ERROR, n2);
    e.J = clock;
  };
  const asyncWrite = (i2, r2) => {
    if (e.Se !== t) return;
    if (e.S & (REACTIVE_DIRTY | REACTIVE_OPTIMISTIC_DIRTY)) return;
    globalQueue.initTransition(e.ne);
    clearStatus(e);
    const o2 = resolveLane(e);
    if (o2) o2.U.delete(e);
    if (e.Oe) {
      const t2 = e.ce !== NOT_PENDING;
      if (e.L) e.ce = i2;
      if (!t2) {
        e.le = i2;
        insertSubs(e);
      }
      e.J = clock;
    } else if (o2) {
      const t2 = e.le;
      const n2 = e._e;
      if (!n2 || !n2(i2, t2)) {
        e.le = i2;
        e.J = clock;
        if (e.Ie) {
          setSignal(e.Ie, i2);
        }
        insertSubs(e, true);
      }
    } else {
      setSignal(e, () => i2);
    }
    schedule();
    flush();
    r2 == null ? void 0 : r2();
  };
  if (o) {
    let n2 = false, i2 = true;
    t.then(
      (e2) => {
        if (i2) {
          s = e2;
          n2 = true;
        } else asyncWrite(e2);
      },
      (e2) => {
        if (!i2) handleError(e2);
      }
    );
    i2 = false;
    if (!n2) {
      globalQueue.initTransition(e.ne);
      throw new NotReadyError(context);
    }
  }
  if (r) {
    const n2 = t[Symbol.asyncIterator]();
    let i2 = false;
    const iterate = () => {
      let e2, t2 = false, r3 = true;
      n2.next().then(
        (n3) => {
          if (r3) {
            e2 = n3;
            t2 = true;
          } else if (!n3.done) asyncWrite(n3.value, iterate);
        },
        (e3) => {
          if (!r3) handleError(e3);
        }
      );
      r3 = false;
      if (t2 && !e2.done) {
        s = e2.value;
        i2 = true;
        return iterate();
      }
      return t2 && e2.done;
    };
    const r2 = iterate();
    if (!i2 && !r2) {
      globalQueue.initTransition(e.ne);
      throw new NotReadyError(context);
    }
  }
  return s;
}
function clearStatus(e) {
  var _a;
  e.ae = e.ae & STATUS_UNINITIALIZED;
  e.q = null;
  updatePendingSignal(e);
  (_a = e.pe) == null ? void 0 : _a.call(e);
}
function notifyStatus(e, t, n, i, r) {
  if (t === STATUS_ERROR && !(n instanceof StatusError) && !(n instanceof NotReadyError))
    n = new StatusError(e, n);
  const o = n instanceof NotReadyError && n.source === e;
  const s = t === STATUS_PENDING && e.Oe && !o;
  const u = s && hasActiveOverride(e);
  if (!i) {
    e.ae = t | (t !== STATUS_ERROR ? e.ae & STATUS_UNINITIALIZED : 0);
    e.q = n;
    updatePendingSignal(e);
  }
  if (r && !i) {
    assignOrMergeLane(e, r);
  }
  if (u && activeTransition && n instanceof NotReadyError) {
    const e2 = n.source;
    if (!activeTransition.Z.includes(e2)) {
      activeTransition.Z.push(e2);
    }
  }
  const c = i || u;
  const l = i || s ? void 0 : r;
  if (e.pe) {
    if (c) {
      e.pe(t, n);
    } else {
      e.pe();
    }
    return;
  }
  for (let i2 = e.I; i2 !== null; i2 = i2.p) {
    i2.h.J = clock;
    if (i2.h.q !== n) {
      !i2.h.ne && globalQueue.$.push(i2.h);
      notifyStatus(i2.h, t, n, c, l);
    }
  }
  for (let i2 = e.A; i2 !== null; i2 = i2.P) {
    for (let e2 = i2.I; e2 !== null; e2 = e2.p) {
      e2.h.J = clock;
      if (e2.h.q !== n) {
        !e2.h.ne && globalQueue.$.push(e2.h);
        notifyStatus(e2.h, t, n, c, l);
      }
    }
  }
}
function effect(e, t, n, i, r) {
  let o = false;
  const s = computed((r == null ? void 0 : r.render) ? (t2) => staleValues(() => e(t2)) : e, i, {
    ...r,
    equals: () => {
      s.oe = !s.q;
      if (o) s.se.enqueue(s.re, runEffect.bind(s));
      return false;
    },
    lazy: true
  });
  s.he = i;
  s.Ae = t;
  s.ge = n;
  s.Pe = void 0;
  s.re = (r == null ? void 0 : r.render) ? EFFECT_RENDER : EFFECT_USER;
  s.pe = (e2, t2) => {
    const n2 = e2 !== void 0 ? e2 : s.ae;
    const i2 = t2 !== void 0 ? t2 : s.q;
    if (n2 & STATUS_ERROR) {
      let e3 = i2;
      s.se.notify(s, STATUS_PENDING, 0);
      if (s.re === EFFECT_USER) {
        try {
          return s.ge ? s.ge(e3, () => {
            var _a;
            (_a = s.Pe) == null ? void 0 : _a.call(s);
            s.Pe = void 0;
          }) : console.error(e3);
        } catch (t3) {
          e3 = t3;
        }
      }
      if (!s.se.notify(s, STATUS_ERROR, STATUS_ERROR)) throw e3;
    } else if (s.re === EFFECT_RENDER) s.se.notify(s, STATUS_PENDING | STATUS_ERROR, n2, i2);
  };
  recompute(s, true);
  !(r == null ? void 0 : r.defer) && (s.re === EFFECT_USER ? s.se.enqueue(s.re, runEffect.bind(s)) : runEffect.call(s));
  o = true;
  onCleanup(() => {
    var _a;
    return (_a = s.Pe) == null ? void 0 : _a.call(s);
  });
}
function runEffect() {
  var _a;
  if (!this.oe || this.S & REACTIVE_DISPOSED) return;
  (_a = this.Pe) == null ? void 0 : _a.call(this);
  this.Pe = void 0;
  try {
    this.Pe = this.Ae(this.le, this.he);
  } catch (e) {
    if (!this.se.notify(this, STATUS_ERROR, STATUS_ERROR)) throw e;
  } finally {
    this.he = this.le;
    this.oe = false;
  }
}
function markDisposal(e) {
  let t = e.Ce;
  while (t) {
    t.S |= REACTIVE_ZOMBIE;
    if (t.S & REACTIVE_IN_HEAP) {
      deleteFromHeap(t, dirtyQueue);
      insertIntoHeap(t, zombieQueue);
    }
    markDisposal(t);
    t = t.Ne;
  }
}
function disposeChildren(e, t = false, n) {
  if (e.S & REACTIVE_DISPOSED) return;
  if (t) e.S = REACTIVE_DISPOSED;
  let i = n ? e.De : e.Ce;
  while (i) {
    const e2 = i.Ne;
    if (i.N) {
      const e3 = i;
      deleteFromHeap(e3, e3.S & REACTIVE_ZOMBIE ? zombieQueue : dirtyQueue);
      let t2 = e3.N;
      do {
        t2 = unlinkSubs(t2);
      } while (t2 !== null);
      e3.N = null;
      e3.ye = null;
    }
    disposeChildren(i, true);
    i = e2;
  }
  if (n) {
    e.De = null;
  } else {
    e.Ce = null;
    e.Ne = null;
    e.ve = 0;
  }
  runDisposal(e, n);
}
function runDisposal(e, t) {
  let n = t ? e.we : e.be;
  if (!n) return;
  if (Array.isArray(n)) {
    for (let e2 = 0; e2 < n.length; e2++) {
      const t2 = n[e2];
      t2.call(t2);
    }
  } else {
    n.call(n);
  }
  t ? e.we = null : e.be = null;
}
function getNextChildId(e) {
  if (e.id != null) return formatId(e.id, e.ve++);
  throw new Error("Cannot get child id from owner without an id");
}
function formatId(e, t) {
  const n = t.toString(36), i = n.length - 1;
  return e + (i ? String.fromCharCode(64 + i) : "") + n;
}
function onCleanup(e) {
  if (!context) return e;
  if (!context.be) context.be = e;
  else if (Array.isArray(context.be)) context.be.push(e);
  else context.be = [context.be, e];
  return e;
}
function createOwner(e) {
  const t = context;
  const n = {
    id: (e == null ? void 0 : e.id) ?? ((t == null ? void 0 : t.id) != null ? getNextChildId(t) : void 0),
    t: true,
    u: (t == null ? void 0 : t.t) ? t.u : t,
    Ce: null,
    Ne: null,
    be: null,
    se: (t == null ? void 0 : t.se) ?? globalQueue,
    Ve: (t == null ? void 0 : t.Ve) || defaultContext,
    ve: 0,
    we: null,
    De: null,
    i: t,
    dispose(e2 = true) {
      disposeChildren(n, e2);
    }
  };
  if (t) {
    const e2 = t.Ce;
    if (e2 === null) {
      t.Ce = n;
    } else {
      n.Ne = e2;
      t.Ce = n;
    }
  }
  return n;
}
function createRoot(e, t) {
  const n = createOwner(t);
  return runWithOwner(n, () => e(n.dispose));
}
function unlinkSubs(e) {
  var _a;
  const t = e.V;
  const n = e.D;
  const i = e.p;
  const r = e.me;
  if (i !== null) i.me = r;
  else t.Le = r;
  if (r !== null) r.p = i;
  else {
    t.I = i;
    if (i === null) {
      (_a = t.ke) == null ? void 0 : _a.call(t);
      t.L && !t.Ue && unobserved(t);
    }
  }
  return n;
}
function unobserved(e) {
  deleteFromHeap(e, e.S & REACTIVE_ZOMBIE ? zombieQueue : dirtyQueue);
  let t = e.N;
  while (t !== null) {
    t = unlinkSubs(t);
  }
  e.N = null;
  disposeChildren(e, true);
}
function link(e, t) {
  const n = t.ye;
  if (n !== null && n.V === e) return;
  let i = null;
  const r = t.S & REACTIVE_RECOMPUTING_DEPS;
  if (r) {
    i = n !== null ? n.D : t.N;
    if (i !== null && i.V === e) {
      t.ye = i;
      return;
    }
  }
  const o = e.Le;
  if (o !== null && o.h === t && (!r || isValidLink(o, t))) return;
  const s = t.ye = e.Le = { V: e, h: t, D: i, me: o, p: null };
  if (n !== null) n.D = s;
  else t.N = s;
  if (o !== null) o.p = s;
  else e.I = s;
}
function isValidLink(e, t) {
  const n = t.ye;
  if (n !== null) {
    let i = t.N;
    do {
      if (i === e) return true;
      if (i === n) break;
      i = i.D;
    } while (i !== null);
  }
  return false;
}
GlobalQueue.K = recompute;
GlobalQueue.Y = disposeChildren;
let tracking = false;
let stale = false;
let context = null;
let currentOptimisticLane = null;
function recompute(e, t = false) {
  const n = e.re;
  if (!t) {
    if (e.ne && (!n || activeTransition) && activeTransition !== e.ne)
      globalQueue.initTransition(e.ne);
    deleteFromHeap(e, e.S & REACTIVE_ZOMBIE ? zombieQueue : dirtyQueue);
    if (e.ne || n === EFFECT_TRACKED) disposeChildren(e);
    else {
      markDisposal(e);
      e.we = e.be;
      e.De = e.Ce;
      e.be = null;
      e.Ce = null;
      e.ve = 0;
    }
  }
  const i = !!(e.S & REACTIVE_OPTIMISTIC_DIRTY);
  const r = hasActiveOverride(e);
  const o = !!(e.ae & STATUS_PENDING);
  const s = context;
  context = e;
  e.ye = null;
  e.S = REACTIVE_RECOMPUTING_DEPS;
  e.J = clock;
  let u = e.ce === NOT_PENDING ? e.le : e.ce;
  let c = e.o;
  let l = tracking;
  let a = currentOptimisticLane;
  tracking = true;
  if (i) {
    const t2 = resolveLane(e);
    if (t2) currentOptimisticLane = t2;
  }
  try {
    u = handleAsync(e, e.L(u));
    clearStatus(e);
    const t2 = resolveLane(e);
    if (t2) {
      t2.U.delete(e);
      updatePendingSignal(t2.fe);
    }
  } catch (t2) {
    if (t2 instanceof NotReadyError && currentOptimisticLane) {
      const t3 = findLane(currentOptimisticLane);
      if (t3.fe !== e) {
        t3.U.add(e);
        e.ie = t3;
        updatePendingSignal(t3.fe);
      }
    }
    notifyStatus(
      e,
      t2 instanceof NotReadyError ? STATUS_PENDING : STATUS_ERROR,
      t2,
      void 0,
      t2 instanceof NotReadyError ? e.ie : void 0
    );
  } finally {
    tracking = l;
    e.S = REACTIVE_NONE;
    context = s;
  }
  if (!e.q) {
    const s2 = e.ye;
    let l2 = s2 !== null ? s2.D : e.N;
    if (l2 !== null) {
      do {
        l2 = unlinkSubs(l2);
      } while (l2 !== null);
      if (s2 !== null) s2.D = null;
      else e.N = null;
    }
    const a2 = r ? e.le : e.ce === NOT_PENDING ? e.le : e.ce;
    const f = !e._e || !e._e(a2, u);
    if (f) {
      const s3 = r ? e.le : void 0;
      if (t || n && activeTransition !== e.ne || i) e.le = u;
      else e.ce = u;
      if (r && !i && o) {
        const t2 = e.Re || 0;
        const n2 = e.de || 0;
        if (t2 <= n2) e.le = u;
      }
      if (!r || i || e.le !== s3) {
        insertSubs(e, i || r);
      }
    } else if (r) {
      e.ce = u;
    } else if (e.o != c) {
      for (let t2 = e.I; t2 !== null; t2 = t2.p) {
        insertIntoHeapHeight(t2.h, t2.h.S & REACTIVE_ZOMBIE ? zombieQueue : dirtyQueue);
      }
    }
  }
  currentOptimisticLane = a;
  (!t || e.ae & STATUS_PENDING) && !e.ne && !(activeTransition && e.Oe) && globalQueue.$.push(e);
  e.ne && n && activeTransition !== e.ne && runInTransition(e.ne, () => recompute(e));
}
function updateIfNecessary(e) {
  if (e.S & REACTIVE_CHECK) {
    for (let t = e.N; t; t = t.D) {
      const n = t.V;
      const i = n.m || n;
      if (i.L) {
        updateIfNecessary(i);
      }
      if (e.S & REACTIVE_DIRTY) {
        break;
      }
    }
  }
  if (e.S & (REACTIVE_DIRTY | REACTIVE_OPTIMISTIC_DIRTY) || e.q && e.J < clock) {
    recompute(e);
  }
  e.S = REACTIVE_NONE;
}
function computed(e, t, n) {
  const i = {
    id: (n == null ? void 0 : n.id) ?? ((context == null ? void 0 : context.id) != null ? getNextChildId(context) : void 0),
    _e: (n == null ? void 0 : n.equals) != null ? n.equals : isEqual,
    We: !!(n == null ? void 0 : n.pureWrite),
    ke: n == null ? void 0 : n.unobserved,
    be: null,
    se: (context == null ? void 0 : context.se) ?? globalQueue,
    Ve: (context == null ? void 0 : context.Ve) ?? defaultContext,
    ve: 0,
    L: e,
    le: t,
    o: 0,
    A: null,
    R: void 0,
    T: null,
    N: null,
    ye: null,
    I: null,
    Le: null,
    i: context,
    Ne: null,
    Ce: null,
    S: REACTIVE_NONE,
    ae: STATUS_UNINITIALIZED,
    J: clock,
    ce: NOT_PENDING,
    we: null,
    De: null,
    Se: null,
    ne: null
  };
  i.T = i;
  const r = (context == null ? void 0 : context.t) ? context.u : context;
  if (context) {
    const e2 = context.Ce;
    if (e2 === null) {
      context.Ce = i;
    } else {
      i.Ne = e2;
      context.Ce = i;
    }
  }
  if (r) i.o = r.o + 1;
  !(n == null ? void 0 : n.lazy) && recompute(i, true);
  return i;
}
function signal(e, t, n = null) {
  const i = {
    _e: (t == null ? void 0 : t.equals) != null ? t.equals : isEqual,
    We: !!(t == null ? void 0 : t.pureWrite),
    ke: t == null ? void 0 : t.unobserved,
    le: e,
    I: null,
    Le: null,
    J: clock,
    m: n,
    P: (n == null ? void 0 : n.A) || null,
    ce: NOT_PENDING
  };
  n && (n.A = i);
  return i;
}
function isEqual(e, t) {
  return e === t;
}
function untrack(e) {
  if (!tracking) return e();
  tracking = false;
  try {
    return e();
  } finally {
    tracking = true;
  }
}
function read(e) {
  let t = context;
  if (t == null ? void 0 : t.t) t = t.u;
  if (t && tracking) {
    if (e.L && e.S & REACTIVE_DISPOSED) recompute(e);
    link(e, t);
    const n2 = e.m || e;
    if (n2.L) {
      const i = e.S & REACTIVE_ZOMBIE;
      if (n2.o >= (i ? zombieQueue.C : dirtyQueue.C)) {
        markNode(t);
        markHeap(i ? zombieQueue : dirtyQueue);
        updateIfNecessary(n2);
      }
      const r = n2.o;
      if (r >= t.o && e.i !== t) {
        t.o = r + 1;
      }
    }
  }
  const n = e.m || e;
  if (t && n.ae & STATUS_PENDING && !(stale && n.ne && activeTransition !== n.ne)) {
    if (currentOptimisticLane) {
      const i = n.ie;
      const r = findLane(currentOptimisticLane);
      if (i && findLane(i) === r && !hasActiveOverride(n)) {
        if (!tracking) link(e, t);
        throw n.q;
      }
    } else {
      if (!tracking) link(e, t);
      throw n.q;
    }
  }
  if (e.L && e.ae & STATUS_ERROR) {
    if (e.J < clock) {
      recompute(e, true);
      return read(e);
    } else throw e.q;
  }
  return !t || currentOptimisticLane !== null || e.ce === NOT_PENDING || stale && e.ne && activeTransition !== e.ne ? e.le : e.ce;
}
function setSignal(e, t) {
  if (e.ne && activeTransition !== e.ne) globalQueue.initTransition(e.ne);
  const n = e.Oe && true;
  const i = n ? e.le : e.ce === NOT_PENDING ? e.le : e.ce;
  if (typeof t === "function") t = t(i);
  const r = !e._e || !e._e(i, t);
  if (!r) {
    if (n && e.ce !== NOT_PENDING && e.L) {
      insertSubs(e, true);
      schedule();
    }
    return t;
  }
  if (n) {
    const n2 = globalQueue.H.includes(e);
    if (e.ne && n2) {
      globalQueue.initTransition(e.ne);
    }
    if (e.ce === NOT_PENDING) {
      e.ce = e.le;
    }
    if (!n2) {
      globalQueue.H.push(e);
    }
    e.Re = (e.Re || 0) + 1;
    const i2 = getOrCreateLane(e);
    e.ie = i2;
    e.le = t;
  } else {
    if (e.ce === NOT_PENDING) globalQueue.$.push(e);
    e.ce = t;
  }
  updatePendingSignal(e);
  if (e.Ie) {
    setSignal(e.Ie, t);
  }
  e.J = clock;
  insertSubs(e, n);
  schedule();
  return t;
}
function runWithOwner(e, t) {
  const n = context;
  const i = tracking;
  context = e;
  tracking = false;
  try {
    return t();
  } finally {
    context = n;
    tracking = i;
  }
}
function computePendingState(e) {
  const t = e;
  if (e.Oe && e.ce !== NOT_PENDING) {
    if (t.ae & STATUS_PENDING && !(t.ae & STATUS_UNINITIALIZED)) return true;
    if (e.Ee) {
      const t2 = e.ie ? findLane(e.ie) : null;
      return !!(t2 && t2.U.size > 0);
    }
    return true;
  }
  if (e.ce !== NOT_PENDING && !(t.ae & STATUS_UNINITIALIZED)) return true;
  return !!(t.ae & STATUS_PENDING && !(t.ae & STATUS_UNINITIALIZED));
}
function updatePendingSignal(e) {
  if (e.Qe) {
    const t = computePendingState(e);
    const n = e.Qe;
    setSignal(n, t);
    if (!t && n.ie) {
      const t2 = resolveLane(e);
      if (t2 && t2.U.size > 0) {
        const e2 = findLane(n.ie);
        if (e2 !== t2) {
          mergeLanes(t2, e2);
        }
      }
      signalLanes.delete(n);
      n.ie = void 0;
    }
  }
}
function staleValues(e, t = true) {
  const n = stale;
  stale = t;
  try {
    return e();
  } finally {
    stale = n;
  }
}
function createSignal(e, t, n) {
  if (typeof e === "function") {
    const i2 = computed(e, t, n);
    return [read.bind(null, i2), setSignal.bind(null, i2)];
  }
  const i = signal(e, t);
  return [read.bind(null, i), setSignal.bind(null, i)];
}
function createRenderEffect(e, t, n, i) {
  effect(e, t, void 0, n, { render: true, ...i });
}
export {
  NotReadyError,
  createOwner,
  createRenderEffect,
  createRoot,
  createSignal,
  flush,
  getNextChildId,
  isEqual,
  onCleanup,
  runWithOwner,
  untrack
};
