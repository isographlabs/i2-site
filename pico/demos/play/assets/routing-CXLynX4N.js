import "./modulepreload-polyfill-DaKOjhqt.js";
import { t as trafficEngine, c as createRouting } from "./routing-BA0Ra92V.js";
import "./preload-helper-CQrtv1eE.js";
import "./dist-CJLqw4Pb.js";
import "./signals-core.module-seXF3MiU.js";
const nodes = [
  { x: 0, y: 4 },
  { x: 3, y: 0 },
  { x: 3, y: 8 },
  { x: 6, y: 4 }
];
const roads = [
  { a: 0, b: 1, speed: 5 },
  { a: 1, b: 3, speed: 5 },
  { a: 0, b: 2, speed: 5 },
  { a: 2, b: 3, speed: 5 }
];
const adjacent = nodes.map(
  (_, i) => roads.flatMap((r, e) => r.a === i || r.b === i ? [e] : [])
);
const toDestination = 3;
const lookup = (id) => document.getElementById(id);
function start(engine) {
  const radios = document.querySelectorAll('input[name="cost"]');
  const selected = document.querySelector(
    'input[name="cost"]:checked'
  );
  const costs = Float64Array.of(3, 3, 2, Number(selected.value));
  const routing = createRouting(engine, costs, {
    junctions: nodes,
    roads,
    adjacent
  });
  let notifications = 0;
  const drivers = [0, 1].map((id) => ({
    control: lookup("driver-" + id),
    turn: -1,
    unsubscribe: void 0
  }));
  function subscribe(driver) {
    const turn = routing.acquire(toDestination);
    if (!turn.subscribe)
      throw new Error("The guide requires Pico’s direct turn subscription.");
    driver.unsubscribe = turn.subscribe((road) => {
      driver.turn = road;
      notifications++;
    });
  }
  function release(driver) {
    if (!driver.unsubscribe) return;
    driver.unsubscribe();
    driver.unsubscribe = void 0;
    routing.release(toDestination);
  }
  for (const driver of drivers) if (driver.control.checked) subscribe(driver);
  function display(searches, notified, message) {
    const viaB = costs[0] + costs[1], viaC = costs[2] + costs[3];
    lookup("calculation").textContent = "Via B: 3 + 3 = " + viaB + " min. Via C: " + (Number.isFinite(viaC) ? "2 + " + costs[3] + " = " + viaC + " min." : "C–D is closed.");
    document.querySelector("#cd-label").textContent = Number.isFinite(
      costs[3]
    ) ? costs[3] + " min" : "Closed";
    const active = drivers.find((d) => d.unsubscribe !== void 0), turn = active == null ? void 0 : active.turn;
    for (const [id, e] of [
      ["way-ab", 0],
      ["way-bd", 0],
      ["way-ac", 2],
      ["way-cd", 2]
    ]) {
      lookup(id).classList.toggle("chosen", turn === e);
    }
    lookup("way-cd").classList.toggle("closed", !Number.isFinite(costs[3]));
    lookup("route").textContent = active ? "Drivers take A → " + (turn === 0 ? "B" : "C") + " → D · " + Math.min(viaB, viaC) + " min" : "No driver currently needs a route from A to D.";
    lookup("entries").textContent = String(routing.stats.activeQueries);
    lookup("searches").textContent = String(searches);
    lookup("notified").textContent = String(notified);
    lookup("activity").textContent = message;
  }
  for (const input of radios) {
    input.onchange = () => {
      if (!input.checked) return;
      const before = routing.stats.searches;
      notifications = 0;
      costs[3] = Number(input.value);
      routing.roadsChanged([3]);
      const searches = routing.stats.searches - before;
      const change = Number.isFinite(costs[3]) ? "C–D now takes " + costs[3] + " minutes." : "C–D closed.";
      display(
        searches,
        notifications,
        change + " " + (!searches ? "No driver currently needs a route to D." : notifications ? "The first turn changed for " + notifications + (notifications === 1 ? " driver." : " drivers.") : "The first turn stayed the same.")
      );
    };
  }
  for (const [id, driver] of drivers.entries()) {
    driver.control.onchange = () => {
      const before = routing.stats.searches;
      notifications = 0;
      if (driver.control.checked) subscribe(driver);
      else release(driver);
      const message = driver.control.checked ? routing.stats.searches === before ? " reused the cached turn." : " requested a fresh route." : routing.stats.activeQueries ? " arrived at D. Another driver still needs the route." : " arrived at D. The A–D cache entry was released.";
      display(
        routing.stats.searches - before,
        notifications,
        "Driver " + (id + 1) + message
      );
    };
  }
  display(
    routing.stats.searches,
    notifications,
    drivers.every((driver) => driver.unsubscribe) ? "Both drivers share the first turn from one search." : ""
  );
  return () => {
    for (const input of radios) input.onchange = null;
    for (const driver of drivers) {
      driver.control.onchange = null;
      release(driver);
    }
    engine.dispose();
  };
}
let version = 0;
let stop;
async function load() {
  const current = ++version;
  const engine = await trafficEngine("Pico");
  if (current === version) stop = start(engine);
  else engine.dispose();
}
window.addEventListener("pagehide", () => {
  version++;
  stop == null ? void 0 : stop();
  stop = void 0;
});
window.addEventListener("pageshow", (event) => {
  if (event.persisted) void load();
});
void load();
