function benchmarkRounds(candidates) {
  const rounds = [];
  for (let pair = 0; pair < 2; pair++) {
    const forward = [...candidates];
    for (let index = forward.length - 1; index > 0; index--) {
      const other = Math.floor(Math.random() * (index + 1));
      [forward[index], forward[other]] = [forward[other], forward[index]];
    }
    rounds.push(forward, [...forward].reverse());
  }
  return rounds;
}
function summarizeRates(rates) {
  const sorted = [...rates].sort((left, right) => left - right);
  const middle = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 === 1 ? sorted[middle] : (sorted[middle - 1] + sorted[middle]) / 2;
  return { hz: median, low: sorted[0], high: sorted[sorted.length - 1] };
}
const rate = new Intl.NumberFormat(void 0, { maximumFractionDigits: 0 });
function runCandidate(createWorker, request, signal) {
  return new Promise((resolve, reject) => {
    const worker = createWorker();
    const stop = () => {
      worker.terminate();
      signal.removeEventListener("abort", cancel);
    };
    const cancel = () => {
      stop();
      reject(signal.reason);
    };
    signal.addEventListener("abort", cancel, { once: true });
    worker.onmessage = ({ data }) => {
      stop();
      if (data.kind === "error") reject(new Error(data.message));
      else if (!Number.isFinite(data.result.hz) || data.result.hz < 0) reject(new Error("Invalid throughput"));
      else resolve(data.result);
    };
    worker.onerror = (event) => {
      stop();
      reject(new Error(event.message || "The browser could not start the benchmark worker"));
    };
    worker.postMessage(request);
  });
}
function mountBenchmark({ candidates, createWorker, compareChecksums, workloadParameters }) {
  const form = document.querySelector("form");
  const seedInput = document.querySelector("#seed");
  const runButton = document.querySelector("#benchmark");
  const progress = document.querySelector("progress");
  const status = document.querySelector("#status");
  const rows = document.querySelector("#benchmark-results") ?? document.querySelector("tbody");
  let controller;
  const openStrategies = /* @__PURE__ */ new Set();
  function render(results) {
    const grouped = /* @__PURE__ */ new Map();
    for (const result of [...results].sort((left, right) => right.hz - left.hz)) {
      const group = grouped.get(result.candidate.name);
      if (group) group.push(result);
      else grouped.set(result.candidate.name, [result]);
    }
    rows.replaceChildren(...[...grouped].map(([key, group]) => {
      const fastest = group[0];
      const { label, strategy } = fastest.candidate;
      const row = document.createElement("tr");
      const name = document.createElement("th");
      name.scope = "row";
      const throughput = document.createElement("td");
      throughput.textContent = rate.format(fastest.hz);
      const spread = document.createElement("small");
      spread.textContent = `${rate.format(fastest.low)}–${rate.format(fastest.high)}`;
      throughput.append(spread);
      if (strategy === void 0) {
        name.textContent = label;
      } else {
        const details = document.createElement("details");
        const title = document.createElement("summary");
        title.textContent = label;
        const policy = document.createElement("small");
        policy.textContent = strategy;
        title.append(policy);
        const policies = document.createElement("dl");
        for (const { candidate, hz } of group) {
          const term = document.createElement("dt");
          term.textContent = candidate.strategy ?? candidate.label;
          const value = document.createElement("dd");
          value.textContent = rate.format(hz);
          policies.append(term, value);
        }
        details.append(title, policies);
        details.open = openStrategies.has(key);
        details.addEventListener("toggle", () => {
          if (!details.isConnected) return;
          if (details.open) openStrategies.add(key);
          else openStrategies.delete(key);
        });
        name.append(details);
      }
      row.append(name, throughput);
      return row;
    }));
  }
  function reset() {
    controller == null ? void 0 : controller.abort();
    controller = void 0;
    openStrategies.clear();
    progress.value = 0;
    status.textContent = "Ready to benchmark.";
    runButton.disabled = false;
    render([]);
  }
  document.addEventListener("visibilitychange", () => {
    if (document.hidden && controller) {
      reset();
      status.textContent = "Benchmark stopped when the tab was hidden. Keep the tab visible during a run.";
    }
  });
  form.addEventListener("input", reset);
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    reset();
    const active = new AbortController();
    controller = active;
    runButton.disabled = true;
    let checksum;
    const data = new FormData(form);
    const size = Number(data.get("size"));
    const parameters = workloadParameters == null ? void 0 : workloadParameters(data);
    const seed = (seedInput == null ? void 0 : seedInput.valueAsNumber) ?? 0;
    const samples = /* @__PURE__ */ new Map();
    const selected = typeof candidates === "function" ? candidates(data) : candidates;
    const rounds = benchmarkRounds(selected);
    progress.max = selected.length * rounds.length;
    try {
      for (const [roundIndex, order] of rounds.entries()) {
        for (const candidate of order) {
          const { name, policy } = candidate;
          status.textContent = `Round ${roundIndex + 1} of ${rounds.length} · ${candidate.label}${candidate.strategy ? ` · ${candidate.strategy}` : ""}`;
          const request = { name, size, seed, ...parameters, ...policy === void 0 ? {} : { policy } };
          const result = await runCandidate(createWorker, request, active.signal);
          if (compareChecksums) {
            checksum ?? (checksum = result.checksum);
            if (checksum !== result.checksum) throw new Error(candidate.label + " produced a different result.");
          }
          const previous = samples.get(candidate) ?? [];
          previous.push(result.hz);
          samples.set(candidate, previous);
          progress.value++;
        }
        render([...samples].map(([candidate, rates]) => ({ candidate, ...summarizeRates(rates) })));
      }
      status.textContent = `Complete. Each rate shows the median and range of ${rounds.length} runs.`;
    } catch (error) {
      if (!active.signal.aborted) {
        status.textContent = error instanceof Error ? error.message : String(error);
      }
    } finally {
      if (controller === active) {
        controller = void 0;
        runButton.disabled = false;
      }
    }
  });
}
export {
  mountBenchmark as m
};
