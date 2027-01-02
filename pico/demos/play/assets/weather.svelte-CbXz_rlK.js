var __typeError = (msg) => {
  throw TypeError(msg);
};
var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
var __privateAdd = (obj, member, value) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value);
var _value;
import { s as state, g as get, a as set, e as effect_root, u as user_pre_effect } from "./index-client-DP9UEPTt.js";
class SvelteInput {
  constructor(initial) {
    __privateAdd(this, _value, state());
    this.value = initial;
  }
  get value() {
    return get(__privateGet(this, _value));
  }
  set value(value) {
    set(__privateGet(this, _value), value);
  }
}
_value = new WeakMap();
function svelteWatch(get2, update) {
  return svelteEffect(() => update(get2()));
}
function svelteEffect(run) {
  return effect_root(() => {
    user_pre_effect(run);
  });
}
export {
  SvelteInput,
  svelteEffect,
  svelteWatch
};
