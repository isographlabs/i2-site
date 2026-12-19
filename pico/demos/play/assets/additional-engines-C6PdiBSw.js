const __vite__mapDeps=(i,m=__vite__mapDeps,d=(m.f||(m.f=["./core-Bw6DNgTx.js","./_effect-chunk-DC5NzY7P.js","./primitives-signals-BdIgF4fR.js","./weather.svelte-CbXz_rlK.js","./index-client-DP9UEPTt.js"])))=>i.map(i=>d[i]);
import { _ as __vitePreload } from "./preload-helper-CQrtv1eE.js";
function createAdapter(input, watch, flush) {
  const releases = [];
  return {
    source(initial) {
      const source = input(initial);
      return {
        read: source.read,
        write(value) {
          source.write(value);
          flush == null ? void 0 : flush();
        }
      };
    },
    project(calculate) {
      let previous = calculate();
      const field = input(previous);
      releases.push(
        watch(calculate, (value) => {
          if (value !== previous) {
            previous = value;
            field.write(value);
          }
        })
      );
      return field.read;
    },
    observe(calculate, receive) {
      releases.push(watch(calculate, receive));
    },
    finishSetup() {
      flush == null ? void 0 : flush();
    },
    dispose() {
      for (const release of releases) release();
      releases.length = 0;
      flush == null ? void 0 : flush();
    }
  };
}
async function loadAdditionalEngine(library) {
  switch (library) {
    case "Angular Signals": {
      const { signal } = await __vitePreload(async () => {
        const { signal: signal2 } = await import("./core-Bw6DNgTx.js");
        return { signal: signal2 };
      }, true ? __vite__mapDeps([0,1]) : void 0, import.meta.url);
      const { createWatch } = await __vitePreload(async () => {
        const { createWatch: createWatch2 } = await import("./primitives-signals-BdIgF4fR.js");
        return { createWatch: createWatch2 };
      }, true ? __vite__mapDeps([2,1]) : void 0, import.meta.url);
      const pending = [];
      return createAdapter(
        (v) => {
          const s = signal(v);
          return { read: s, write: s.set };
        },
        (read, receive) => {
          const node = createWatch(
            () => receive(read()),
            (w) => pending.push(w),
            true
          );
          node.run();
          return () => node.destroy();
        },
        () => {
          for (const node of pending) node.run();
          pending.length = 0;
        }
      );
    }
    case "Compostate": {
      const { signal, syncEffect } = await __vitePreload(async () => {
        const { signal: signal2, syncEffect: syncEffect2 } = await import("./production-uVcapP58.js");
        return { signal: signal2, syncEffect: syncEffect2 };
      }, true ? [] : void 0, import.meta.url);
      return createAdapter(
        (v) => {
          const [read, write] = signal(v);
          return { read, write };
        },
        (read, receive) => syncEffect(() => receive(read()))
      );
    }
    case "MobX": {
      const { observable, reaction, runInAction } = await __vitePreload(async () => {
        const { observable: observable2, reaction: reaction2, runInAction: runInAction2 } = await import("./mobx.esm-6SuJ2zWz.js");
        return { observable: observable2, reaction: reaction2, runInAction: runInAction2 };
      }, true ? [] : void 0, import.meta.url);
      return createAdapter(
        (v) => {
          const s = observable.box(v, { deep: false });
          return {
            read: () => s.get(),
            write: (next) => runInAction(() => s.set(next))
          };
        },
        (read, receive) => reaction(read, receive, { fireImmediately: true })
      );
    }
    case "Pota": {
      const { signal, root, syncEffect } = await __vitePreload(async () => {
        const { signal: signal2, root: root2, syncEffect: syncEffect2 } = await import("./exports-D4aAlRYp.js");
        return { signal: signal2, root: root2, syncEffect: syncEffect2 };
      }, true ? [] : void 0, import.meta.url);
      return createAdapter(
        (v) => {
          const [read, write] = signal(v);
          return { read, write };
        },
        (read, receive) => root((dispose) => {
          syncEffect(() => receive(read()));
          return dispose;
        })
      );
    }
    case "Reactively": {
      const { Reactive, stabilize } = await __vitePreload(async () => {
        const { Reactive: Reactive2, stabilize: stabilize2 } = await import("./core-B6h2jBBu.js");
        return { Reactive: Reactive2, stabilize: stabilize2 };
      }, true ? [] : void 0, import.meta.url);
      return createAdapter(
        (v) => {
          const s = new Reactive(v);
          return { read: () => s.get(), write: (next) => s.set(next) };
        },
        (read, receive) => {
          const observer = new Reactive(() => {
            receive(read());
            return 0;
          }, true);
          observer.get();
          return () => observer.set(0);
        },
        stabilize
      );
    }
    case "S.js": {
      const { default: S } = await __vitePreload(async () => {
        const { default: S2 } = await import("./S-BoqkCCe1.js");
        return { default: S2 };
      }, true ? [] : void 0, import.meta.url);
      return createAdapter(
        (v) => {
          const s = S.value(v);
          return { read: () => s(), write: (n) => s(n) };
        },
        (read, receive) => S.root((dispose) => {
          S(() => receive(read()));
          return dispose;
        })
      );
    }
    case "SolidJS": {
      const { createSignal, createComputed, createRoot } = await __vitePreload(async () => {
        const { createSignal: createSignal2, createComputed: createComputed2, createRoot: createRoot2 } = await import("./solid-BQsJX0gm.js");
        return { createSignal: createSignal2, createComputed: createComputed2, createRoot: createRoot2 };
      }, true ? [] : void 0, import.meta.url);
      return createAdapter(
        (v) => {
          const [read, write] = createSignal(v);
          return { read, write: (next) => write(() => next) };
        },
        (read, receive) => createRoot((dispose) => {
          createComputed(() => receive(read()));
          return dispose;
        })
      );
    }
    case "Svelte": {
      const { SvelteInput, svelteWatch } = await __vitePreload(async () => {
        const { SvelteInput: SvelteInput2, svelteWatch: svelteWatch2 } = await import("./weather.svelte-CbXz_rlK.js");
        return { SvelteInput: SvelteInput2, svelteWatch: svelteWatch2 };
      }, true ? __vite__mapDeps([3,4]) : void 0, import.meta.url);
      return createAdapter(
        (v) => {
          const s = new SvelteInput(v);
          return {
            read: () => s.value,
            write: (next) => {
              s.value = next;
            }
          };
        },
        svelteWatch,
        (await __vitePreload(async () => {
          const { flushSync } = await import("./index-client-DP9UEPTt.js").then((n) => n.i);
          return { flushSync };
        }, true ? [] : void 0, import.meta.url)).flushSync
      );
    }
    case "Tansu": {
      const { writable, computed } = await __vitePreload(async () => {
        const { writable: writable2, computed: computed2 } = await import("./tansu-DuZBpsMW.js");
        return { writable: writable2, computed: computed2 };
      }, true ? [] : void 0, import.meta.url);
      return createAdapter(
        (v) => {
          const s = writable(v);
          return { read: s, write: s.set };
        },
        (read, receive) => computed(read).subscribe(receive)
      );
    }
    case "Vue": {
      const { shallowRef, watch } = await __vitePreload(async () => {
        const { shallowRef: shallowRef2, watch: watch2 } = await import("./reactivity.esm-bundler-e12zisQm.js");
        return { shallowRef: shallowRef2, watch: watch2 };
      }, true ? [] : void 0, import.meta.url);
      return createAdapter(
        (v) => {
          const s = shallowRef(v);
          return {
            read: () => s.value,
            write: (next) => {
              s.value = next;
            }
          };
        },
        (read, receive) => watch(read, receive, { immediate: true })
      );
    }
    case "x-reactivity": {
      const { createSignal, createRoot, createRenderEffect, flush } = await __vitePreload(async () => {
        const { createSignal: createSignal2, createRoot: createRoot2, createRenderEffect: createRenderEffect2, flush: flush2 } = await import("./prod-DjgxOPWc.js");
        return { createSignal: createSignal2, createRoot: createRoot2, createRenderEffect: createRenderEffect2, flush: flush2 };
      }, true ? [] : void 0, import.meta.url);
      return createAdapter(
        (v) => {
          const [read, write] = createSignal(v);
          return { read, write: (next) => write(() => next) };
        },
        (read, receive) => createRoot((dispose) => {
          createRenderEffect(read, receive);
          return dispose;
        }),
        flush
      );
    }
  }
}
export {
  loadAdditionalEngine
};
