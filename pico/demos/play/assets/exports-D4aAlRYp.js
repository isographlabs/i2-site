var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
const window = globalThis;
const queueMicrotask = window.queueMicrotask;
const Object$1 = window.Object;
const Array = window.Array;
const Symbol$1 = window.Symbol;
const assign = Object$1.assign;
const freeze = Object$1.freeze;
const call = (fns) => {
  for (const fn of fns) fn();
};
const empty = Object$1.create.bind(null, null);
const nothing = freeze(empty());
function getValue(value) {
  while (typeof value === "function")
    value = /** @type {() => T} */
    value();
  return value;
}
const isFunction = (value) => typeof value === "function";
const isPromise = (value) => isFunction(
  /** @type {any} */
  value == null ? void 0 : value.then
);
const isArray = Array.isArray;
const noop = () => {
};
function removeFromArray(array, value) {
  const index = array.indexOf(value);
  if (index !== -1) array.splice(index, 1);
}
function walkParents(context, propertyName, cb) {
  while (context) {
    if (cb(context)) return true;
    context = context[propertyName];
  }
  return false;
}
function createReactiveSystem() {
  let Owner;
  let Listener;
  let Updates;
  let Effects;
  let Time = 0;
  function doRead(o) {
    if (Listener) {
      const sourceSlot = o.observers ? o.observers.length : 0;
      if (Listener.sources) {
        Listener.sources.push(o);
        Listener.sourceSlots.push(sourceSlot);
      } else {
        Listener.sources = [o];
        Listener.sourceSlots = [sourceSlot];
      }
      const observerSlot = Listener.sources.length - 1;
      if (sourceSlot) {
        o.observers.push(Listener);
        o.observerSlots.push(observerSlot);
      } else {
        o.observers = [Listener];
        o.observerSlots = [observerSlot];
      }
    }
  }
  function doWrite(o) {
    if (o.observers && o.observers.length) {
      runUpdates(() => {
        for (const observer of o.observers) {
          if (observer.state === 0) {
            observer.queue();
            observer.observers && downstream(observer);
          }
          observer.state = 1;
        }
      });
    }
  }
  class Root {
    /**
     * @param {Computation} owner
     * @param {object} [options]
     */
    constructor(owner2, options) {
      /** @type {undefined | Root} */
      __publicField(this, "owner");
      /** @type {Computation | Computation[]} */
      __publicField(this, "owned");
      /** @type {undefined | Function | Function[]} */
      __publicField(this, "cleanups");
      /** @type {Record<symbol, unknown>} */
      __publicField(this, "context");
      if (owner2) {
        this.owner = owner2;
        if (owner2.context) {
          this.context = owner2.context;
        }
      }
      options && assign(this, options);
    }
    /** @param {Function} fn */
    addCleanups(fn) {
      if (!this.cleanups) {
        this.cleanups = fn;
      } else if (isArray(this.cleanups)) {
        this.cleanups.push(fn);
      } else {
        this.cleanups = [this.cleanups, fn];
      }
    }
    /** @param {Function} fn */
    cleanupCancel(fn) {
      if (!this.cleanups) ;
      else if (this.cleanups === fn) {
        this.cleanups = void 0;
      } else if (isArray(this.cleanups)) {
        removeFromArray(this.cleanups, fn);
      }
    }
    /** @param {Computation} value */
    addOwned(value) {
      if (!this.owned) {
        this.owned = value;
      } else if (isArray(this.owned)) {
        this.owned.push(value);
      } else {
        this.owned = [this.owned, value];
      }
    }
    dispose() {
      this.disposeOwned();
      this.doCleanups();
    }
    disposeOwned() {
      if (!this.owned) ;
      else if (isArray(this.owned)) {
        for (let i = this.owned.length - 1; i >= 0; i--) {
          this.owned[i].dispose();
        }
        this.owned = void 0;
      } else {
        this.owned.dispose();
        this.owned = void 0;
      }
    }
    doCleanups() {
      if (!this.cleanups) ;
      else if (isArray(this.cleanups)) {
        for (let i = this.cleanups.length - 1; i >= 0; i--) {
          this.cleanups[i]();
        }
        this.cleanups = void 0;
      } else {
        this.cleanups();
        this.cleanups = void 0;
      }
    }
  }
  class Computation extends Root {
    /**
     * @param {Computation} owner
     * @param {Function} fn
     * @param {object} [options]
     */
    constructor(owner2, fn, options) {
      super(owner2, options);
      __publicField(this, "state", 1);
      /* STALE */
      __publicField(this, "updatedAt", 0);
      /** @type {Function | undefined} */
      __publicField(this, "fn");
      __publicField(this, "sources");
      __publicField(this, "sourceSlots");
      this.fn = fn;
      owner2 && owner2.addOwned(this);
    }
    update() {
      this.dispose();
      const time = Time;
      runWith(this.fn, this, this);
      if (this.updatedAt < time) {
        this.updatedAt = time;
      }
    }
    dispose() {
      if (this.sources && this.sources.length) {
        let source;
        let observers;
        let index;
        let observer;
        let slot;
        while (this.sources.length) {
          source = this.sources.pop();
          observers = source.observers;
          index = this.sourceSlots.pop();
          if (observers && observers.length) {
            observer = observers.pop();
            slot = source.observerSlots.pop();
            if (index < observers.length) {
              observer.sourceSlots[slot] = index;
              observers[index] = observer;
              source.observerSlots[index] = slot;
            }
          }
        }
      }
      super.dispose();
      this.state = 0;
    }
    queue() {
      Effects.push(this);
    }
  }
  class Effect extends Computation {
    /**
     * @param {Computation} owner
     * @param {Function} fn
     * @param {object} [options]
     */
    constructor(owner2, fn, options) {
      super(owner2, fn, options);
      __publicField(this, "user", true);
      Effects ? Effects.push(this) : batch(() => this.update());
    }
  }
  class SyncEffect extends Computation {
    /**
     * @param {Computation} owner
     * @param {Function} fn
     * @param {object} [options]
     */
    constructor(owner2, fn, options) {
      super(owner2, fn, options);
      batch(() => this.update());
    }
  }
  class Memo extends Computation {
    // options:
    // equals
    /**
     * @param {Computation} owner
     * @param {Function} fn
     * @param {object} [options]
     */
    constructor(owner2, fn, options) {
      super(owner2, fn, options);
      __publicField(this, "value");
      __publicField(this, "observers");
      __publicField(this, "observerSlots");
      __publicField(this, "read", () => {
        if (this.state === 1) {
          this.update();
        } else if (this.state === 2) {
          const updates = Updates;
          Updates = void 0;
          runUpdates(() => upstream(this));
          Updates = updates;
        }
        doRead(this);
        return this.value;
      });
      if (options) {
        assign(this, options);
        if (options.equals === false) {
          this.equals = this.equalsFalse;
        }
      }
    }
    write(value) {
      if (!this.equals(this.value, value)) {
        this.value = value;
        doWrite(this);
      }
    }
    /**
     * @param {T} a
     * @param {T} b
     */
    equals(a, b) {
      return a === b;
    }
    /**
     * @param {T} a
     * @param {T} b
     */
    equalsFalse(a, b) {
      return false;
    }
    update() {
      this.dispose();
      const time = Time;
      const nextValue = runWith(this.fn, this, this);
      if (this.updatedAt <= time) {
        this.write(nextValue);
        this.updatedAt = time;
      }
    }
    queue() {
      Updates.push(this);
    }
  }
  class Derived extends Memo {
    /**
     * @param {Computation} owner
     * @param {unknown[]} fn
     */
    constructor(owner2, fn) {
      super(owner2, fn);
      __publicField(this, "value", nothing);
      __publicField(this, "isResolved");
      __publicField(this, "resolved", () => {
        this.read();
        return this.isResolved === null;
      });
      __publicField(this, "run", () => {
        this.update();
      });
      /**
       * Thenable stuff. It has to be a property so assign works
       * properly
       */
      __publicField(this, "then", (resolve2, reject) => {
        this._then(resolve2, reject);
      });
      return this.self();
    }
    self() {
      return assign(
        /** @type {SignalFunction<Accessed<T>>} */
        /** @type {unknown} */
        (...args) => {
          return args.length ? this.write(args[0]) : this.read();
        },
        this
      );
    }
    update() {
      this.dispose();
      runWith(
        () => {
          this.write(this.fn[0](), this.fn.slice(1));
        },
        this,
        this
      );
    }
    write(nextValue, fns) {
      const time = Time;
      if (this.updatedAt <= time) {
        this.isResolved = void 0;
        withValue(
          nextValue,
          (nextValue2) => {
            if (this.updatedAt <= time) {
              if (fns && fns.length) {
                const fn = fns.shift();
                this.write(() => fn(nextValue2), fns);
              } else {
                this.isResolved = null;
                this.writeNextValue(nextValue2);
                this.updatedAt = time;
                this.resolve && this.resolve(this);
              }
            }
          },
          () => {
            this.thenRestore();
            this.writeNextValue(nothing);
          }
        );
      }
    }
    writeNextValue(value) {
      if (!this.equals(this.value, value)) {
        this.value = value;
        doWrite(this);
      }
    }
    _then(resolve2, reject) {
      this.resolve = () => {
        this.then = void 0;
        this.resolve = void 0;
        resolve2(this.self());
      };
      if (this.resolved()) {
        this.resolve();
      }
    }
    thenRestore() {
      if (!this.then) {
        this.then = this._then;
      }
    }
  }
  function root2(fn, options) {
    const root3 = new Root(Owner, options);
    return runWithOwner(root3, () => fn(() => root3.dispose()));
  }
  function equalsFalse(a, b) {
    return false;
  }
  function equals(a, b) {
    return a === b;
  }
  // @__NO_SIDE_EFFECTS__
  function signal2(value, options) {
    const o = {
      observers: void 0,
      observerSlots: void 0
    };
    let _equals;
    function read() {
      if (Listener) {
        doRead(o);
      }
      return value;
    }
    function write(val) {
      if (!_equals(value, val)) {
        value = val;
        doWrite(o);
        return true;
      }
      return false;
    }
    function update(val) {
      return write(untrack(() => val(value)));
    }
    const s = [read, write, update];
    s.read = read;
    s.write = write;
    s.update = update;
    if (options) {
      assign(s, options);
      if (options.equals === false) {
        _equals = equalsFalse;
      } else {
        _equals = equals;
      }
    } else {
      _equals = equals;
    }
    return s;
  }
  function effect(fn, options) {
    new Effect(Owner, fn, options);
  }
  function track(fn, options) {
    let ran;
    new Effect(
      Owner,
      () => {
        if (ran === void 0) {
          ran = null;
          fn();
        }
      },
      options
    );
  }
  function syncEffect2(fn, options) {
    new SyncEffect(Owner, fn, options);
  }
  function on(depend, fn, options) {
    effect(() => {
      depend();
      untrack(fn);
    }, options);
  }
  // @__NO_SIDE_EFFECTS__
  function memo(fn, options = void 0) {
    return (
      /** @type {SignalAccessor<T>} */
      /** @type {unknown} */
      new Memo(Owner, fn, options).read
    );
  }
  const derived = (
    /** @type {import('./derived.d.ts').derived} */
    /** @type {unknown} */
    (...fn) => (
      /** @type {import('./derived.d.ts').derived} */
      /** @type {unknown} */
      new Derived(Owner, fn)
    )
  );
  const batch = runUpdates;
  function owner() {
    return Owner;
  }
  function runWith(fn, owner2, listener = void 0) {
    if (listener === Listener && owner2 === Owner) {
      return fn();
    }
    const prevOwner = Owner;
    const prevListener = Listener;
    Owner = owner2;
    Listener = listener;
    try {
      return fn();
    } finally {
      Owner = prevOwner;
      Listener = prevListener;
    }
  }
  function runWithOwner(owner2, fn) {
    return runWith(() => runUpdates(fn, true), owner2);
  }
  function untrack(fn) {
    if (Listener === void 0) {
      return fn();
    }
    return runWith(fn, Owner);
  }
  function cleanup(fn) {
    Owner == null ? void 0 : Owner.addCleanups(fn);
    return fn;
  }
  function runTop(node) {
    switch (node.state) {
      case 0: {
        break;
      }
      case 2: {
        upstream(node);
        break;
      }
      default: {
        const ancestors = [];
        do {
          node.state && ancestors.push(node);
          node = node.owner;
        } while (node && node.updatedAt < Time);
        for (let i = ancestors.length - 1, updates; i >= 0; i--) {
          node = ancestors[i];
          switch (node.state) {
            case 1: {
              node.update();
              break;
            }
            case 2: {
              updates = Updates;
              Updates = void 0;
              runUpdates(() => upstream(node, ancestors[0]));
              Updates = updates;
              break;
            }
          }
        }
      }
    }
  }
  function runUpdates(fn, init = false) {
    if (Updates) {
      return fn();
    }
    let wait = false;
    if (!init) {
      Updates = [];
    }
    if (Effects) {
      wait = true;
    } else {
      Effects = [];
    }
    Time++;
    try {
      const res = fn();
      if (Updates) {
        for (const update of Updates) {
          runTop(update);
        }
      }
      Updates = void 0;
      if (!wait) {
        const effects = Effects;
        Effects = void 0;
        effects.length && runUpdates(() => runEffects(effects));
      }
      return res;
    } catch (err) {
      if (!wait) {
        Effects = void 0;
      }
      Updates = void 0;
      throw err;
    }
  }
  function runEffects(queue) {
    let userLength = 0;
    for (const effect2 of queue) {
      if (effect2.user) {
        queue[userLength++] = effect2;
      } else {
        runTop(effect2);
      }
    }
    for (let i = 0; i < userLength; i++) {
      runTop(queue[i]);
    }
  }
  function upstream(node, ignore) {
    node.state = 0;
    for (const source of node.sources) {
      if (source.sources) {
        switch (source.state) {
          case 1: {
            if (source !== ignore && source.updatedAt < Time) {
              runTop(source);
            }
            break;
          }
          case 2: {
            upstream(source, ignore);
            break;
          }
        }
      }
    }
  }
  function downstream(node) {
    for (const observer of node.observers) {
      if (observer.state === 0) {
        observer.state = 2;
        observer.queue();
        observer.observers && downstream(observer);
      }
    }
  }
  // @__NO_SIDE_EFFECTS__
  function context(defaultValue = void 0) {
    const id = Symbol$1();
    function useContext(newValue, fn) {
      if (newValue === void 0) {
        return (Owner == null ? void 0 : Owner.context) && Owner.context[id] !== void 0 ? Owner.context[id] : defaultValue;
      } else {
        let ret;
        syncEffect2(() => {
          Owner.context = {
            ...Owner.context,
            [id]: newValue
          };
          ret = untrack(fn);
        });
        return ret;
      }
    }
    useContext.Provider = (props) => (
      // @ts-expect-error
      useContext(props.value, () => context.toHTML(props.children))
    );
    useContext.walk = (callback, context2) => walkParents(context2 || useContext(), "parent", callback);
    return useContext;
  }
  const owned = (cb, onCancel) => {
    if (cb) {
      const o = Owner;
      let cleaned;
      const clean = cleanup(() => {
        cleaned = null;
        onCancel && onCancel();
      });
      return (...args) => {
        o == null ? void 0 : o.cleanupCancel(clean);
        return cleaned !== null && runWithOwner(o, () => cb(...args));
      };
    }
    return noop;
  };
  function withValue(value, fn, writeDefaultValue = noop) {
    if (isFunction(value)) {
      effect(() => withValue(value(), fn, writeDefaultValue));
    } else if (isPromise(value)) {
      asyncTracking.add();
      writeDefaultValue();
      value.then(
        owned(
          (value2) => {
            asyncTracking.remove();
            withValue(value2, fn, noop);
          },
          () => asyncTracking.remove()
        )
      );
    } else {
      fn(value);
    }
  }
  const resolve = (value, cbs) => isFunction(value) ? track(() => resolve(getValue(value), cbs)) : isPromise(value) ? value.then(owned((value2) => resolve(value2, cbs))) : cbs.length ? resolve(() => cbs[0](value), cbs.slice(1)) : value;
  const action = (...cbs) => owned((...args) => {
    resolve(() => cbs[0](...args), cbs.slice(1));
  });
  const asyncTracking = /* @__PURE__ */ (() => {
    let added = false;
    let fns = [];
    let count = 0;
    function add() {
      count++;
    }
    function remove() {
      --count === 0 && queue();
    }
    function ready(fn) {
      fns.push(owned(fn));
      queue();
    }
    function queue() {
      if (!added && fns.length) {
        added = true;
        queueMicrotask(() => queueMicrotask(() => run()));
      }
    }
    function run() {
      added = false;
      if (count === 0) {
        const cbs = fns.slice();
        fns.length = 0;
        call(cbs);
      }
    }
    return { add, remove, ready };
  })();
  class createSuspenseContext {
    constructor() {
      __publicField(this, "s", /* @__PURE__ */ signal2(false));
      __publicField(this, "c", 0);
    }
    add() {
      this.c++;
      asyncTracking.add();
    }
    remove() {
      if (--this.c === 0) {
        this.s.write(true);
      }
      asyncTracking.remove();
    }
    isEmpty() {
      return this.c === 0;
    }
  }
  const useSuspense = /* @__PURE__ */ context(new createSuspenseContext());
  return {
    action,
    asyncTracking,
    batch,
    cleanup,
    context,
    createSuspenseContext,
    derived,
    effect,
    memo,
    on,
    owned,
    owner,
    root: root2,
    runWithOwner,
    signal: signal2,
    syncEffect: syncEffect2,
    untrack,
    useSuspense,
    withValue
  };
}
const {
  root,
  signal,
  syncEffect
} = createReactiveSystem();
export {
  getValue,
  root,
  signal,
  syncEffect
};
