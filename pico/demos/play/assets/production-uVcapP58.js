var ae;
function Ne(e) {
  ae = e;
}
var it = 0;
function H(e, t) {
  return { isSubscriber: e, tag: t, id: it++, alive: true };
}
function Ue(e, t) {
  if (!e.links) e.links = t;
  else {
    let n = e.links;
    n instanceof Set || (n = /* @__PURE__ */ new Set([n]), e.links = n), n.add(t);
  }
}
function $e(e, t) {
  e.alive && t.alive && (Ue(e, t), Ue(t, e));
}
function se(e, t) {
  t.delete(e), t.add(e);
}
function X(e) {
  ae(e);
}
function he(e, t) {
  if (e.links) if (e.links instanceof Set) for (let n of e.links.keys()) se(n, t);
  else se(e.links, t);
}
function _e(e) {
  if (e.links) if (e.links instanceof Set) for (let t of e.links.keys()) ae(t);
  else ae(e.links);
}
function ke(e) {
  if (e.links) {
    if (e.links instanceof Set) {
      for (let t of e.links.keys()) t.links instanceof Set ? t.links.delete(e) : t.links = void 0;
      e.links.clear();
    }
    e.links = void 0;
  }
}
function N(e) {
  e.alive && (e.alive = false, e.isSubscriber && ke(e), e.links = void 0);
}
var ct = 1, xe = false, Ke = false, $ = [], W = null, We = null, at = 5, be = 0, st = 300, le = null, ue = null, lt = 1073741823;
function ut() {
  let e = new MessageChannel(), t = e.port2;
  if (le = () => t.postMessage(null), e.port1.onmessage = () => {
    if (ue !== null) {
      let n = performance.now();
      be = n + at;
      let o = true;
      try {
        ue(o, n) ? t.postMessage(null) : ue = null;
      } catch (r) {
        throw t.postMessage(null), r;
      }
    }
  }, typeof navigator != "undefined" && navigator.scheduling && navigator.scheduling.isInputPending) {
    let { scheduling: n } = navigator;
    We = () => {
      let o = performance.now();
      return o >= be ? n.isInputPending() ? true : o >= st : false;
    };
  } else We = () => performance.now() >= be;
}
function ft(e, t) {
  function n() {
    let o = 0, r = e.length - 1;
    for (; o <= r; ) {
      let c = r + o >> 1, i = t.expirationTime - e[c].expirationTime;
      if (i > 0) o = c + 1;
      else if (i < 0) r = c - 1;
      else return c;
    }
    return o;
  }
  e.splice(n(), 0, t);
}
function pt(e, t) {
  let n = t;
  for (W = $[0] || null; W !== null && !(W.expirationTime > n && (!e || We())); ) {
    let o = W.fn;
    if (o !== null) {
      W.fn = null;
      let r = W.expirationTime <= n;
      o(r), n = performance.now(), W === $[0] && $.shift();
    } else $.shift();
    W = $[0] || null;
  }
  return W !== null;
}
function dt(e, t) {
  xe = false, Ke = true;
  try {
    return pt(e, t);
  } finally {
    W = null, Ke = false;
  }
}
function Ce(e, t) {
  le || ut();
  let n = performance.now(), o = lt;
  let r = { id: ct++, fn: e, startTime: n, expirationTime: n + o };
  return ft($, r), !xe && !Ke && (xe = true, ue = dt, le && le()), r;
}
function fe(e) {
  e.fn = null;
}
var { is: _, assign: ge } = Object, mt = 1, ze = 2, Fe = 4, Ge = 8, l, R, v, T, p;
function S(e) {
  let t = v, n = p, o = T;
  return (...r) => {
    let c = v, i = p, a = T;
    v = t, p = n, T = o;
    try {
      return e(...r);
    } finally {
      T = a, p = i, v = c;
    }
  };
}
function d(e) {
  return p && p.add(e), e;
}
function kt(e) {
  for (let t of e) t();
}
function M(e) {
  let t = /* @__PURE__ */ new Set(), n = p;
  p = t;
  try {
    e();
  } finally {
    p = n;
  }
  let o = true;
  return d(() => {
    if (o && (o = false, t.size)) {
      let r = l;
      l = void 0;
      try {
        kt(t);
      } finally {
        l = r;
      }
    }
  });
}
function xt(e, t) {
  for (let n of e) n(t);
}
function Q(e, t) {
  if (e) {
    let { calls: n, parent: o } = e;
    if (n && n.size) {
      let r = l;
      l = void 0;
      try {
        xt(n.keys(), t);
      } catch (c) {
        Q(o, c), Q(o, t);
      } finally {
        l = r;
      }
    } else Q(o, t);
  } else throw t;
}
function m() {
  return H(false, mt);
}
function b(e) {
  p && p.add(() => N(e));
}
function h(e) {
  $e(e, l);
}
function At(e) {
  for (let t of e) t.alive && (t.isSubscriber ? X(t) : _e(t));
}
function Ae(e) {
  R = e;
  try {
    At(e);
  } finally {
    R = void 0;
  }
}
function u(e) {
  if (e.alive) if (R) he(e, R);
  else {
    let t = /* @__PURE__ */ new Set();
    he(e, t), Ae(t);
  }
}
function B(e, ...t) {
  if (R) e(...t);
  else {
    let n = /* @__PURE__ */ new Set();
    R = n;
    try {
      e(...t);
    } finally {
      R = void 0;
    }
    Ae(n);
  }
}
function Ee(e) {
  e.cleanup && (B(e.cleanup), e.cleanup = void 0), e.context = void 0, e.errorBoundary = void 0;
}
function g(e) {
  let t = ge(H(true, Ge), { callback: e, context: T, errorBoundary: v });
  return X(t), d(() => {
    t.alive && (Ee(t), t.callback = void 0, N(t));
  });
}
function De(e, t = _) {
  let n = m();
  return b(n), [() => (l && h(n), e), (o) => {
    t(o, e) || (e = o, u(n));
  }];
}
function Se(e, t) {
  ke(e);
  let n = T, o = l, r = v;
  v = e.errorBoundary, l = e, T = e.context;
  try {
    t(e);
  } catch (c) {
    Q(e.errorBoundary, c);
  } finally {
    T = n, l = o, v = r;
  }
}
function Vt(e, t) {
  e.cleanup && e.cleanup(), e.cleanup = M(() => {
    e.current = t(e.current);
  });
}
function Lt(e) {
  let { process: t } = e;
  t && B(Vt, e, t);
}
function Ot(e, t) {
  e.cleanup && e.cleanup(), e.cleanup = M(t);
}
function Ye(e) {
  let { callback: t } = e;
  t && B(Ot, e, t);
}
function Pt(e) {
  let t = S(() => {
    Se(e, Ye);
  });
  e.timeout && fe(e.timeout), e.timeout = Ce(t);
}
function It(e) {
  switch (e.tag) {
    case ze:
      Se(e, Lt);
      break;
    case Fe:
      Pt(e);
      break;
    case Ge:
      Se(e, Ye);
      break;
  }
}
Ne(It);
var [Nt, Xe] = De(false);
/**
* @license
* MIT License
*
* Copyright (c) 2021 Alexis Munsayac
* Permission is hereby granted, free of charge, to any person obtaining a copy
* of this software and associated documentation files (the "Software"), to deal
* in the Software without restriction, including without limitation the rights
* to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
* copies of the Software, and to permit persons to whom the Software is
* furnished to do so, subject to the following conditions:
*
* The above copyright notice and this permission notice shall be included in all
* copies or substantial portions of the Software.
*
* THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
* IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
* FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
* AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
* LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
* OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
* SOFTWARE.
*
*
* @author Alexis Munsayac <alexis.munsayac@gmail.com>
* @copyright Alexis Munsayac 2021
*/
export {
  B as batch,
  M as batchCleanup,
  S as captured,
  d as onCleanup,
  De as signal,
  g as syncEffect
};
