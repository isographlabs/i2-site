import "./modulepreload-polyfill-DaKOjhqt.js";
import { m as mountBenchmark } from "./page-D0lN1Gvb.js";
const successorCandidates = [
  { name: "Pico", label: "Pico", policy: "pull", strategy: "Read each answer" },
  { name: "r3", label: "r3", policy: "pull", strategy: "Read each answer" },
  { name: "r3", label: "r3", policy: "watch", strategy: "Watch each answer" },
  {
    name: "Alien",
    label: "Alien Signals",
    policy: "pull",
    strategy: "Read each answer"
  },
  {
    name: "Alien",
    label: "Alien Signals",
    policy: "fused",
    strategy: "Compute in observer"
  },
  {
    name: "Preact",
    label: "Preact Signals",
    policy: "pull",
    strategy: "Read each answer"
  },
  {
    name: "Preact",
    label: "Preact Signals",
    policy: "fused",
    strategy: "Compute in observer"
  },
  {
    name: "Reactively",
    label: "Reactively",
    policy: "watch",
    strategy: "Watch each answer"
  },
  {
    name: "Alien",
    label: "Alien Signals",
    policy: "watch",
    strategy: "Watch each answer"
  },
  {
    name: "Angular Signals",
    label: "Angular Signals",
    policy: "fused",
    strategy: "Compute in observer"
  },
  {
    name: "Compostate",
    label: "Compostate",
    policy: "fused",
    strategy: "Compute in observer"
  },
  {
    name: "MobX",
    label: "MobX",
    policy: "fused",
    strategy: "Compute in observer"
  },
  {
    name: "Pico",
    label: "Pico",
    policy: "watch",
    strategy: "Watch each answer"
  },
  {
    name: "Pota",
    label: "Pota",
    policy: "fused",
    strategy: "Compute in observer"
  },
  {
    name: "Preact",
    label: "Preact Signals",
    policy: "watch",
    strategy: "Watch each answer"
  },
  {
    name: "Reactively",
    label: "Reactively",
    policy: "fused",
    strategy: "Compute in observer"
  },
  {
    name: "Reactively",
    label: "Reactively",
    policy: "pull",
    strategy: "Read each answer"
  },
  {
    name: "S.js",
    label: "S.js",
    policy: "fused",
    strategy: "Compute in observer"
  },
  {
    name: "SolidJS",
    label: "SolidJS",
    policy: "fused",
    strategy: "Compute in observer"
  },
  {
    name: "Svelte",
    label: "Svelte",
    policy: "fused",
    strategy: "Compute in observer"
  },
  {
    name: "Tansu",
    label: "Tansu",
    policy: "watch",
    strategy: "Watch each answer"
  },
  {
    name: "Vue",
    label: "Vue",
    policy: "fused",
    strategy: "Compute in observer"
  },
  { name: "r3", label: "r3", policy: "fused", strategy: "Compute in observer" },
  {
    name: "x-reactivity",
    label: "x-reactivity",
    policy: "fused",
    strategy: "Compute in observer"
  }
];
const controls = document.querySelector(".successor-controls");
const size = controls.querySelector("#size");
const maxSteps = controls.querySelector("#maxSteps");
const seedRange = controls.querySelector("#seed-range");
const seed = controls.querySelector("#seed");
const ranges = controls.querySelectorAll('input[type="range"]');
const number = new Intl.NumberFormat();
function updateValues() {
  for (const range of ranges) {
    const output = controls.querySelector(`output[for="${range.id}"]`);
    output.value = number.format(range.valueAsNumber);
  }
}
controls.addEventListener("input", ({ target }) => {
  if (target === size) {
    const atVertexCount = maxSteps.value === maxSteps.max;
    maxSteps.max = size.value;
    if (atVertexCount) maxSteps.value = size.value;
  }
  if (target === seedRange) seed.value = seedRange.value;
  if (target === seed && seed.validity.valid) seedRange.value = seed.value;
  updateValues();
});
updateValues();
mountBenchmark({
  candidates: successorCandidates,
  workloadParameters(form) {
    return {
      updates: Number(form.get("updates")),
      queries: Number(form.get("queries")),
      maxSteps: Number(form.get("maxSteps"))
    };
  },
  compareChecksums: true,
  createWorker: () => new Worker(new URL(
    /* @vite-ignore */
    "" + new URL("successors-worker-CrzyqoPH.js", import.meta.url).href,
    import.meta.url
  ), {
    type: "module"
  })
});
