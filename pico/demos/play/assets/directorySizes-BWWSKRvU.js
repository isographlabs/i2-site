import "./modulepreload-polyfill-DaKOjhqt.js";
import { m as mountBenchmark } from "./page-D0lN1Gvb.js";
const names = {
  pico: "Pico",
  r3: "r3",
  alien: "Alien Signals",
  preact: "Preact Signals",
  reactively: "Reactively"
};
function candidate(policy) {
  const name = policy.split("-")[0];
  const strategy = [
    policy.includes("pinned") && "observe each directory",
    policy.includes("firewall") && "publish each directory total to a signal",
    policy.includes("drain") && "stabilize twice",
    policy.includes("fused") ? "sum in the root observer" : policy.includes("subscribe") ? "subscribe to the root" : "observe the root total"
  ].filter(Boolean).join(", ");
  return { name, label: names[name], policy, strategy };
}
const createWorker = () => new Worker(new URL(
  /* @vite-ignore */
  "" + new URL("directory-sizes-worker-CnD5_LPr.js", import.meta.url).href,
  import.meta.url
), { type: "module" });
const parameters = (form2) => ({
  revisions: Number(form2.get("revisions")),
  fileTypes: form2.getAll("fileType").map(String)
});
const form = document.querySelector("form");
const run = document.querySelector("#benchmark");
const status = document.querySelector("#status");
const summary = document.querySelector("#history-caption");
const formatter = new Intl.NumberFormat();
let eligible = [];
let preparing;
mountBenchmark({ candidates: () => eligible, createWorker, compareChecksums: true, workloadParameters: parameters });
function showSnapshot(id, url, snapshot) {
  const section = document.getElementById(id);
  const commit = section.querySelector("a");
  commit.href = url + "/tree/" + snapshot.revision;
  commit.textContent = snapshot.revision.slice(0, 7);
  section.querySelector("strong").textContent = formatter.format(snapshot.bytes) + " bytes";
  section.querySelector("small").textContent = formatter.format(snapshot.files) + (snapshot.files === 1 ? " file" : " files");
}
function prepare() {
  preparing == null ? void 0 : preparing.terminate();
  const worker = createWorker();
  preparing = worker;
  eligible = [];
  run.disabled = true;
  status.textContent = "Checking directory totals against Git…";
  summary.textContent = "Loading commit history…";
  document.querySelector("#snapshots").hidden = true;
  const failed = (message) => {
    status.textContent = message;
    summary.textContent = "";
    worker.terminate();
  };
  worker.onmessage = ({ data: data2 }) => {
    if (preparing !== worker) return;
    if (data2.kind === "error") {
      failed(data2.message);
      return;
    }
    eligible = data2.eligible.map(candidate);
    showSnapshot("first-snapshot", data2.url, data2.first);
    showSnapshot("last-snapshot", data2.url, data2.last);
    document.querySelector("#snapshots").hidden = false;
    summary.textContent = `${data2.changes} of ${data2.length} revision changes affect the selected files.`;
    const absent = Object.entries(names).filter(([key]) => !eligible.some((option) => option.name === key));
    status.textContent = !data2.changes ? "No selected files changed in this window." : absent.length ? "No strategy returned the correct total for " + absent.map(([, name]) => name).join(", ") + "." : "Ready to benchmark.";
    run.disabled = eligible.length === 0;
    worker.terminate();
  };
  worker.onerror = (event) => failed(event.message || "The browser could not load the repository.");
  const data = new FormData(form);
  worker.postMessage({ kind: "prepare", size: Number(data.get("size")), ...parameters(data) });
}
for (const button of form.querySelectorAll("[data-select-types]")) {
  button.addEventListener("click", () => {
    for (const input of form.querySelectorAll("[name=fileType]")) {
      input.checked = button.dataset.selectTypes === "all";
    }
    form.dispatchEvent(new Event("input", { bubbles: true }));
  });
}
form.addEventListener("input", prepare);
form.addEventListener("submit", (event) => {
  if (!eligible.length) {
    event.preventDefault();
    event.stopImmediatePropagation();
  }
}, { capture: true });
prepare();
