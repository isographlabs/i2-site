var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
let CurrentReaction = void 0;
let CurrentGets = null;
let CurrentGetsIndex = 0;
let EffectQueue = [];
const CacheClean = 0;
const CacheCheck = 1;
const CacheDirty = 2;
function defaultEquality(a, b) {
  return a === b;
}
class Reactive {
  constructor(fnOrValue, effect, label) {
    __publicField(this, "_value");
    __publicField(this, "fn");
    __publicField(this, "observers", null);
    __publicField(this, "sources", null);
    __publicField(this, "state");
    __publicField(this, "effect");
    __publicField(this, "label");
    __publicField(this, "cleanups", []);
    __publicField(this, "equals", defaultEquality);
    if (typeof fnOrValue === "function") {
      this.fn = fnOrValue;
      this._value = void 0;
      this.effect = effect || false;
      this.state = CacheDirty;
      if (effect) {
        EffectQueue.push(this);
      }
    } else {
      this.fn = void 0;
      this._value = fnOrValue;
      this.state = CacheClean;
      this.effect = false;
    }
    if (label) {
      this.label = label;
    }
  }
  get value() {
    return this.get();
  }
  set value(v) {
    this.set(v);
  }
  get() {
    if (CurrentReaction) {
      if (!CurrentGets && CurrentReaction.sources && CurrentReaction.sources[CurrentGetsIndex] == this) {
        CurrentGetsIndex++;
      } else {
        if (!CurrentGets)
          CurrentGets = [this];
        else
          CurrentGets.push(this);
      }
    }
    if (this.fn)
      this.updateIfNecessary();
    return this._value;
  }
  set(fnOrValue) {
    if (typeof fnOrValue === "function") {
      const fn = fnOrValue;
      if (fn !== this.fn) {
        this.stale(CacheDirty);
      }
      this.fn = fn;
    } else {
      if (this.fn) {
        this.removeParentObservers(0);
        this.sources = null;
        this.fn = void 0;
      }
      const value = fnOrValue;
      if (!this.equals(this._value, value)) {
        if (this.observers) {
          for (let i = 0; i < this.observers.length; i++) {
            const observer = this.observers[i];
            observer.stale(CacheDirty);
          }
        }
        this._value = value;
      }
    }
  }
  stale(state) {
    if (this.state < state) {
      if (this.state === CacheClean && this.effect) {
        EffectQueue.push(this);
      }
      this.state = state;
      if (this.observers) {
        for (let i = 0; i < this.observers.length; i++) {
          this.observers[i].stale(CacheCheck);
        }
      }
    }
  }
  update() {
    const oldValue = this._value;
    const prevReaction = CurrentReaction;
    const prevGets = CurrentGets;
    const prevIndex = CurrentGetsIndex;
    CurrentReaction = this;
    CurrentGets = null;
    CurrentGetsIndex = 0;
    try {
      if (this.cleanups.length) {
        this.cleanups.forEach((c) => c(this._value));
        this.cleanups = [];
      }
      this._value = this.fn();
      if (CurrentGets) {
        this.removeParentObservers(CurrentGetsIndex);
        if (this.sources && CurrentGetsIndex > 0) {
          this.sources.length = CurrentGetsIndex + CurrentGets.length;
          for (let i = 0; i < CurrentGets.length; i++) {
            this.sources[CurrentGetsIndex + i] = CurrentGets[i];
          }
        } else {
          this.sources = CurrentGets;
        }
        for (let i = CurrentGetsIndex; i < this.sources.length; i++) {
          const source = this.sources[i];
          if (!source.observers) {
            source.observers = [this];
          } else {
            source.observers.push(this);
          }
        }
      } else if (this.sources && CurrentGetsIndex < this.sources.length) {
        this.removeParentObservers(CurrentGetsIndex);
        this.sources.length = CurrentGetsIndex;
      }
    } finally {
      CurrentGets = prevGets;
      CurrentReaction = prevReaction;
      CurrentGetsIndex = prevIndex;
    }
    if (!this.equals(oldValue, this._value) && this.observers) {
      for (let i = 0; i < this.observers.length; i++) {
        const observer = this.observers[i];
        observer.state = CacheDirty;
      }
    }
    this.state = CacheClean;
  }
  updateIfNecessary() {
    if (this.state === CacheCheck) {
      for (const source of this.sources) {
        source.updateIfNecessary();
        if (this.state === CacheDirty) {
          break;
        }
      }
    }
    if (this.state === CacheDirty) {
      this.update();
    }
    this.state = CacheClean;
  }
  removeParentObservers(index) {
    if (!this.sources)
      return;
    for (let i = index; i < this.sources.length; i++) {
      const source = this.sources[i];
      const swap = source.observers.findIndex((v) => v === this);
      source.observers[swap] = source.observers[source.observers.length - 1];
      source.observers.pop();
    }
  }
}
function stabilize() {
  for (let i = 0; i < EffectQueue.length; i++) {
    EffectQueue[i].get();
  }
  EffectQueue.length = 0;
}
export {
  CacheCheck,
  CacheClean,
  CacheDirty,
  Reactive,
  stabilize
};
