var __defProp = Object.defineProperty;
var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);
const fileTypes = {
  Rust: ["rs"],
  JavaScript: ["js", "jsx", "mjs", "cjs"],
  TypeScript: ["ts", "tsx", "mts", "cts"],
  Svelte: ["svelte"],
  Vue: ["vue"],
  CSS: ["css", "scss", "sass", "less"],
  HTML: ["html", "htm"],
  Markdown: ["md", "mdx", "markdown"],
  JSON: ["json", "jsonc"],
  TOML: ["toml"],
  YAML: ["yaml", "yml"],
  Other: []
};
const typeByExtension = new Map(
  Object.entries(fileTypes).flatMap(([type, extensions]) => extensions.map((ext) => [ext, type]))
);
function summarizeExtensions(extensions, types) {
  return Object.entries(extensions).reduce((sum, [ext, count]) => types.has(typeByExtension.get(ext) ?? "Other") ? sum + count : sum, 0);
}
function selectFiles(trace, selectedTypes, revisions) {
  const steps = trace.steps.slice(0, (revisions || trace.steps.length - 1) + 1);
  const types = new Set(selectedTypes);
  if (Object.keys(fileTypes).every((type) => types.has(type))) return { ...trace, steps };
  const firstFile = trace.initial.length - trace.fileExtensions.length;
  const parents = Array.from({ length: trace.initial.length }, () => /* @__PURE__ */ new Set());
  const recordParents = (id, value) => {
    if (Array.isArray(value)) for (const child of value) parents[child].add(id);
  };
  trace.initial.forEach((value, id) => recordParents(id, value));
  for (const step of steps) for (const [id, value] of step.writes) recordParents(id, value);
  const kept = /* @__PURE__ */ new Set([trace.root]);
  const pending = trace.fileExtensions.flatMap((ext, offset) => types.has(typeByExtension.get(ext) ?? "Other") ? [firstFile + offset] : []);
  while (pending.length) {
    const id = pending.pop();
    if (kept.has(id)) continue;
    kept.add(id);
    pending.push(...parents[id]);
  }
  const oldIds = [...kept].sort((a2, b2) => a2 - b2);
  const newIds = new Map(oldIds.map((id, newId) => [id, newId]));
  const filterValue = (value) => Array.isArray(value) ? value.filter((child) => kept.has(child)).map((child) => newIds.get(child)) : value;
  const initial = oldIds.map((id) => filterValue(trace.initial[id]));
  const state = [...initial];
  return {
    ...trace,
    initial,
    root: newIds.get(trace.root),
    steps: steps.map((step) => {
      const writes = [];
      for (const [oldId, original] of step.writes) {
        if (!kept.has(oldId)) continue;
        const id = newIds.get(oldId);
        const next = filterValue(original);
        const previous = state[id];
        if (Array.isArray(next) && next.length === previous.length && next.every((child, i2) => child === previous[i2])) continue;
        writes.push([id, next]);
        state[id] = next;
      }
      return { ...step, writes, answer: summarizeExtensions(step.answerByExtension, types) };
    })
  };
}
function storeSourceValueAndFindDependentsToMark(source, value) {
  source.value = value;
  if (source.dependentsStatus === 1) return;
  source.dependentsStatus = 1;
  return source.firstDependent;
}
function markDependentsOfWrittenSource(initialQueue, first) {
  let queue = initialQueue;
  let pendingLazyBranches;
  let firstLazyBranch;
  let beyondCallbackStack;
  let edge = first;
  while (edge !== void 0) {
    const node = edge.dependent;
    edge = edge.nextDependentEdge;
    const status = node.status;
    if (status === 3) {
      node.status = 1;
      if (node.callbackState === 1) {
        queue = queueNodeWithCallback(queue, node);
        const firstDependent = node.firstDependent;
        if (firstDependent !== void 0 && firstDependent !== node.firstKnownMarkedDependentEdge) (beyondCallbackStack ?? (beyondCallbackStack = [])).push(node);
      } else if (node.firstDependent !== void 0) {
        if (firstLazyBranch !== void 0) (pendingLazyBranches ?? (pendingLazyBranches = [])).push(firstLazyBranch);
        firstLazyBranch = node;
      } else if (node.firstRetain === void 0) recordMarkedUnneededNode(node);
    } else if (status === 2) {
      node.status = 1;
      if ((node.traversalFlags & 1) !== 0) {
        node.traversalFlags &= -2;
        if (node.callbackState === 1) queue = queueNodeWithCallback(queue, node);
        else if (node.firstDependent !== void 0) {
          if (firstLazyBranch !== void 0) (pendingLazyBranches ?? (pendingLazyBranches = [])).push(firstLazyBranch);
          firstLazyBranch = node;
        }
      }
    }
  }
  if (firstLazyBranch !== void 0) return markTransitiveDependentsMaybeDirty(queue, firstLazyBranch, pendingLazyBranches, beyondCallbackStack);
  if (beyondCallbackStack !== void 0) markReadersBeyondQueuedCallbacks(beyondCallbackStack);
  return queue;
}
function queueNodeWithCallback(queue, node) {
  if (queue === void 0) return [node];
  queue.push(node);
  return queue;
}
function recordMarkedUnneededNode(node) {
  markedUnneeded[markedUnneededCount] = node;
  markedUnneededCount += 1;
}
const markedUnneeded = [];
let markedUnneededCount = 0;
function markTransitiveDependentsMaybeDirty(initialQueue, firstLazyBranch, initialLazyStack, initialBeyondCallbackStack) {
  let queue = initialQueue;
  let pendingLazyBranches = initialLazyStack;
  let beyondCallbackStack = initialBeyondCallbackStack;
  let marked = firstLazyBranch;
  while (marked !== void 0) {
    let dependentEdge = marked.firstDependent;
    while (dependentEdge !== void 0) {
      const dependent = dependentEdge.dependent;
      dependentEdge = dependentEdge.nextDependentEdge;
      switch (dependent.status) {
        case 3:
          dependent.status = 2;
          dependent.traversalFlags &= -2;
          if (dependent.callbackState === 1) {
            queue = queueNodeWithCallback(queue, dependent);
            const firstDependent = dependent.firstDependent;
            if (firstDependent !== void 0 && firstDependent !== dependent.firstKnownMarkedDependentEdge) (beyondCallbackStack ?? (beyondCallbackStack = [])).push(dependent);
          } else if (dependent.firstDependent !== void 0) if (dependentEdge === void 0) dependentEdge = dependent.firstDependent;
          else (pendingLazyBranches ?? (pendingLazyBranches = [])).push(dependent);
          else if (dependent.firstRetain === void 0) recordMarkedUnneededNode(dependent);
          break;
        case 2:
          if ((dependent.traversalFlags & 1) !== 0) {
            dependent.traversalFlags &= -2;
            if (dependent.callbackState === 1) queue = queueNodeWithCallback(queue, dependent);
            else if (dependent.firstDependent !== void 0) if (dependentEdge === void 0) dependentEdge = dependent.firstDependent;
            else (pendingLazyBranches ?? (pendingLazyBranches = [])).push(dependent);
          }
          break;
      }
    }
    marked = pendingLazyBranches === void 0 ? void 0 : pendingLazyBranches.pop();
  }
  if (beyondCallbackStack !== void 0) markReadersBeyondQueuedCallbacks(beyondCallbackStack);
  return queue;
}
function markReadersBeyondQueuedCallbacks(beyondCallbackStack) {
  let marked = beyondCallbackStack.pop();
  while (marked !== void 0) {
    let dependentEdge = marked.firstDependent;
    const stop = marked.firstKnownMarkedDependentEdge;
    if (dependentEdge !== stop) {
      marked.firstKnownMarkedDependentEdge = dependentEdge;
      while (dependentEdge !== stop) {
        const dependent = dependentEdge.dependent;
        dependentEdge = dependentEdge.nextDependentEdge;
        if (dependent.status === 3) {
          dependent.status = 2;
          dependent.traversalFlags |= 1;
          const firstDependent = dependent.firstDependent;
          if (firstDependent !== void 0) {
            if (firstDependent !== dependent.firstKnownMarkedDependentEdge) beyondCallbackStack.push(dependent);
          } else if (dependent.firstRetain === void 0) recordMarkedUnneededNode(dependent);
        }
      }
    }
    marked = beyondCallbackStack.pop();
  }
}
function markDependentsOfChangedDerivedNode(flushQueue, node) {
  node.firstKnownMarkedDependentEdge = void 0;
  let pendingLazyBranches;
  let firstLazyBranch;
  let edge = node.firstDependent;
  while (edge !== void 0) {
    const dependent = edge.dependent;
    edge = edge.nextDependentEdge;
    switch (dependent.status) {
      case 2:
        dependent.status = 1;
        if ((dependent.traversalFlags & 1) !== 0) {
          dependent.traversalFlags &= -2;
          if (dependent.callbackState === 1) flushQueue.push(dependent);
          else if (dependent.firstDependent !== void 0) {
            if (firstLazyBranch !== void 0) (pendingLazyBranches ?? (pendingLazyBranches = [])).push(firstLazyBranch);
            firstLazyBranch = dependent;
          }
        }
        break;
    }
  }
  if (firstLazyBranch !== void 0) markTransitiveDependentsMaybeDirty(flushQueue, firstLazyBranch, pendingLazyBranches, void 0);
}
function markMaybeDirtyDependentsDirty(first) {
  let edge = first;
  while (edge !== void 0) {
    const node = edge.dependent;
    edge = edge.nextDependentEdge;
    if (node.status === 2) node.status = 1;
  }
}
function clearMarkedUnneededNodes() {
  for (let index = 0; index < markedUnneededCount; index += 1) markedUnneeded[index] = void 0;
  markedUnneededCount = 0;
}
function createSourceEdge(dependency, dependent) {
  return {
    dependency,
    dependent,
    nextDependencyEdge: void 0,
    previousDependentEdge: void 0,
    nextDependentEdge: void 0
  };
}
function addEdgeToSourceDependents(edge) {
  const dependency = edge.dependency;
  const head = dependency.firstDependent;
  edge.previousDependentEdge = void 0;
  edge.nextDependentEdge = head;
  if (head !== void 0) head.previousDependentEdge = edge;
  dependency.firstDependent = edge;
}
function addEdgeToDerivedDependents(edge) {
  const dependency = edge.dependency;
  const head = dependency.firstDependent;
  edge.previousDependentEdge = void 0;
  edge.nextDependentEdge = head;
  if (head !== void 0) head.previousDependentEdge = edge;
  dependency.firstDependent = edge;
}
function unlinkRemainingSourceDependencies(first) {
  let edge = first;
  do {
    removeEdgeFromSourceDependents(edge);
    edge = edge.nextDependencyEdge;
  } while (edge !== void 0);
}
function removeEdgeFromSourceDependents(edge) {
  const previous = edge.previousDependentEdge;
  const next = edge.nextDependentEdge;
  if (previous === void 0) edge.dependency.firstDependent = next;
  else previous.nextDependentEdge = next;
  if (next !== void 0) next.previousDependentEdge = previous;
}
function removeEdgeFromDerivedDependents(edge) {
  const dependency = edge.dependency;
  const next = edge.nextDependentEdge;
  if (dependency.firstKnownMarkedDependentEdge === edge) dependency.firstKnownMarkedDependentEdge = next;
  const previous = edge.previousDependentEdge;
  if (previous === void 0) dependency.firstDependent = next;
  else previous.nextDependentEdge = next;
  if (next !== void 0) next.previousDependentEdge = previous;
}
function moveEdgeBeforeKnownMarkedDependents(edge) {
  const dependency = edge.dependency;
  if (edge === dependency.firstKnownMarkedDependentEdge) dependency.firstKnownMarkedDependentEdge = edge.nextDependentEdge;
  const previous = edge.previousDependentEdge;
  if (previous !== void 0) {
    const next = edge.nextDependentEdge;
    previous.nextDependentEdge = next;
    if (next !== void 0) next.previousDependentEdge = previous;
    const head = dependency.firstDependent;
    edge.previousDependentEdge = void 0;
    edge.nextDependentEdge = head;
    head.previousDependentEdge = edge;
    dependency.firstDependent = edge;
  }
}
const cleanupQueue = [];
let scheduleStatus = 0;
function disposeNode(node, kind, initialStack) {
  let stack = initialStack;
  const firstSource = node.firstSourceDependency;
  if (firstSource !== void 0) unlinkRemainingSourceDependencies(firstSource);
  let edge = node.firstDerivedDependency;
  while (edge !== void 0) {
    removeEdgeFromDerivedDependents(edge);
    const dependency = edge.dependency;
    if (dependency.firstDependent === void 0 && dependency.firstRetain === void 0) if (kind === 1) if (dependency.status === 3) addToCleanupQueue(dependency);
    else (stack ?? (stack = [])).push(dependency);
    else cleanupQueue.push(dependency);
    edge = edge.nextDependencyEdge;
  }
  node.firstSourceDependency = void 0;
  node.lastSourceDependency = void 0;
  node.firstDerivedDependency = void 0;
  node.lastDerivedDependency = void 0;
  node.firstKnownMarkedDependentEdge = void 0;
  node.status = 0;
  node.value = void 0;
  return stack;
}
function addToCleanupQueue(node) {
  if (cleanupQueue.length === 0) scheduleStatus = 1;
  cleanupQueue.push(node);
}
function disposeAll() {
  while (true) {
    const node = cleanupQueue.pop();
    if (node === void 0) {
      scheduleStatus = 0;
      return;
    }
    if (node.firstRetain === void 0 && node.firstDependent === void 0 && node.status !== 0) disposeNode(node, 0, void 0);
  }
}
function disposeMarkedUnneededNodes() {
  let stack;
  for (let index = 0; index < markedUnneededCount; index += 1) {
    let node = markedUnneeded[index];
    while (node !== void 0) {
      if (node.firstRetain === void 0 && node.firstDependent === void 0 && node.status !== 0 && node.status !== 3) stack = disposeNode(node, 1, stack);
      node = stack == null ? void 0 : stack.pop();
    }
  }
  clearMarkedUnneededNodes();
}
function requestCleanupScheduling() {
  scheduleStatus = 1;
}
function clearPendingCleanupRequest() {
  scheduleStatus = 0;
}
function recordChangedNode(node) {
  changedNodes[changedCount] = node;
  changedCount += 1;
}
const changedNodes = [];
let changedCount = 0;
function notifyRetainsOfChangedNodes() {
  for (let index = 0; index < changedCount; index += 1) {
    const node = changedNodes[index];
    changedNodes[index] = void 0;
    const value = node.value;
    let retain = node.firstRetain;
    while (retain !== void 0) {
      if (retain.onChange !== void 0) retain.onChange(value);
      retain = retain.nextRetain;
    }
  }
  changedCount = 0;
}
function computeInitialDerivedValue(node) {
  const value = node.computation(node, void 0);
  node.status = 3;
  node.value = value;
  return value;
}
function recomputeValueAndMarkDependents(node) {
  const previous = node.value;
  const value = rerunComputationAndUpdateDependencies(node, previous);
  if (value === previous) return previous;
  node.value = value;
  markMaybeDirtyDependentsDirty(node.firstDependent);
  return value;
}
function rerunComputationAndUpdateDependencies(node, previous) {
  node.lastSourceDependency = void 0;
  node.lastDerivedDependency = void 0;
  const value = node.computation(node, previous);
  unlinkUnreadDependencies(node);
  node.status = 3;
  return value;
}
function unlinkUnreadDependencies(node) {
  const lastSource = node.lastSourceDependency;
  if (lastSource === void 0) {
    const first = node.firstSourceDependency;
    if (first !== void 0) {
      unlinkRemainingSourceDependencies(first);
      node.firstSourceDependency = void 0;
    }
  } else if (lastSource.nextDependencyEdge !== void 0) {
    unlinkRemainingSourceDependencies(lastSource.nextDependencyEdge);
    lastSource.nextDependencyEdge = void 0;
  }
  const lastDerived = node.lastDerivedDependency;
  if (lastDerived === void 0) {
    const first = node.firstDerivedDependency;
    if (first !== void 0) {
      unlinkRemainingDerivedDependencies(first);
      node.firstDerivedDependency = void 0;
    }
  } else if (lastDerived.nextDependencyEdge !== void 0) {
    unlinkRemainingDerivedDependencies(lastDerived.nextDependencyEdge);
    lastDerived.nextDependencyEdge = void 0;
  }
}
function unlinkRemainingDerivedDependencies(first) {
  let edge = first;
  do {
    removeEdgeFromDerivedDependents(edge);
    const dependency = edge.dependency;
    if (dependency.firstDependent === void 0 && dependency.firstRetain === void 0) addToCleanupQueue(dependency);
    edge = edge.nextDependencyEdge;
  } while (edge !== void 0);
}
function recomputeAndQueueAffectedDependents(flushQueue, node) {
  const previous = node.value;
  const value = rerunComputationAndUpdateDependencies(node, previous);
  if (value === previous) return 1;
  node.value = value;
  if (node.firstDependent !== void 0) markDependentsOfChangedDerivedNode(flushQueue, node);
  return 0;
}
function getCurrentDerivedValue(node) {
  switch (node.status) {
    case 3:
      return node.value;
    case 1:
      return node.callbackState === 1 ? getCurrentValueForNodeWithCallback(node) : recomputeValueAndMarkDependents(node);
    case 2:
      return node.callbackState === 1 ? getCurrentValueForNodeWithCallback(node) : getValueAfterVerifyingDependencies(node);
    case 0:
      return computeInitialDerivedValue(node);
  }
}
function getValueAfterVerifyingDependencies(node) {
  return verifyDerivedDependencies(node) === 1 ? recomputeValueAndMarkDependents(node) : node.value;
}
function getCurrentValueForNodeWithCallback(node) {
  const queue = refreshQueue;
  if (queue !== void 0) {
    refreshNodeAndRecordChange(queue, node);
    return node.value;
  }
  return node.status === 1 ? recomputeValueAndMarkDependents(node) : getValueAfterVerifyingDependencies(node);
}
function verifyDerivedDependencies(requestedNode) {
  let savedReaderEdges;
  let nodeBeingVerified = requestedNode;
  let nextInputEdge = requestedNode.firstDerivedDependency;
  while (true) {
    if (nextInputEdge !== void 0) {
      const derivedInput = nextInputEdge.dependency;
      if (derivedInput.firstKnownMarkedDependentEdge !== void 0) moveEdgeBeforeKnownMarkedDependents(nextInputEdge);
      if (derivedInput.status === 2 && derivedInput.callbackState !== 1) {
        if (nextInputEdge.previousDependentEdge !== void 0 || nextInputEdge.nextDependentEdge !== void 0) (savedReaderEdges ?? (savedReaderEdges = [])).push(nextInputEdge);
        nodeBeingVerified = derivedInput;
        nextInputEdge = derivedInput.firstDerivedDependency;
        continue;
      }
      if (derivedInput.status !== 3) getCurrentDerivedValue(derivedInput);
      if (nodeBeingVerified.status !== 1) {
        nextInputEdge = nextInputEdge.nextDependencyEdge;
        continue;
      }
      if (nodeBeingVerified === requestedNode) return 1;
      recomputeValueAndMarkDependents(nodeBeingVerified);
    } else nodeBeingVerified.status = 3;
    while (true) {
      if (nodeBeingVerified === requestedNode) return 3;
      let edgeBackToReader;
      if (savedReaderEdges !== void 0 && savedReaderEdges.length > 0 && savedReaderEdges[savedReaderEdges.length - 1].dependency === nodeBeingVerified) edgeBackToReader = savedReaderEdges.pop();
      else edgeBackToReader = nodeBeingVerified.firstDependent;
      nodeBeingVerified = edgeBackToReader.dependent;
      if (nodeBeingVerified.status !== 1) {
        nextInputEdge = edgeBackToReader.nextDependencyEdge;
        if (nextInputEdge !== void 0) break;
        nodeBeingVerified.status = 3;
        continue;
      }
      if (nodeBeingVerified === requestedNode) return 1;
      recomputeValueAndMarkDependents(nodeBeingVerified);
    }
  }
}
function refreshNodeAndRecordChange(flushQueue, node) {
  if (refreshNodeIfItHasCallback(flushQueue, node) === 0) recordChangedNode(node);
}
function refreshNodeIfItHasCallback(flushQueue, node) {
  if (node.callbackState !== 1) return 1;
  switch (node.status) {
    case 1:
      return recomputeAndQueueAffectedDependents(flushQueue, node);
    case 2:
      return verifyDerivedDependencies(node) === 1 ? recomputeAndQueueAffectedDependents(flushQueue, node) : 1;
    case 3:
    case 0:
      return 1;
  }
}
let refreshQueue;
function refreshNodesInFlushQueue(flushQueue) {
  refreshQueue = flushQueue;
  for (let index = 0; index < flushQueue.length; index += 1) refreshNodeAndRecordChange(flushQueue, flushQueue[index]);
  refreshQueue = void 0;
}
let flushState = 0;
function refreshQueuedNodesAndNotifyCallbacks(flushQueue) {
  flushState = 1;
  refreshNodesInFlushQueue(flushQueue);
  if (markedUnneededCount > 0) disposeMarkedUnneededNodes();
  notifyRetainsOfChangedNodes();
  flushState = 0;
}
function disposeEligibleCleanupEntries(eligibleEnd, positions2, count, marker2, outOfTime) {
  const queue = cleanupQueue;
  const originalLength = queue.length;
  let firstKept = originalLength;
  let eligibleCount = 0;
  let boundaryIndex = count - 1;
  for (let index = originalLength - 1; index >= 0; index -= 1) {
    while (boundaryIndex >= 0 && positions2[boundaryIndex] > index) {
      positions2[boundaryIndex] = originalLength - firstKept;
      boundaryIndex -= 1;
    }
    const node = queue[index];
    if (node.firstRetain !== void 0 || node.firstDependent !== void 0 || node.status === 0 || (node.traversalFlags & 2) !== 0) continue;
    node.traversalFlags |= 2;
    firstKept -= 1;
    queue[firstKept] = node;
    if (index < eligibleEnd) eligibleCount += 1;
  }
  for (let index = firstKept; index < originalLength; index += 1) queue[index].traversalFlags &= -3;
  const firstYoung = firstKept + eligibleCount;
  let nextEligible = firstKept;
  let budgetExpired = false;
  for (; nextEligible < firstYoung; nextEligible += 1) {
    if (nextEligible > firstKept && outOfTime !== void 0 && outOfTime()) {
      budgetExpired = true;
      break;
    }
    disposeNode(queue[nextEligible], 0, void 0);
  }
  const disposedCount = nextEligible - firstKept;
  let nextCascade = originalLength;
  if (!budgetExpired) for (; nextCascade < queue.length; nextCascade += 1) {
    const node = queue[nextCascade];
    if (node.firstRetain === void 0 && node.firstDependent === void 0 && node.status !== 0) {
      if (outOfTime !== void 0 && outOfTime()) {
        budgetExpired = true;
        break;
      }
      disposeNode(node, 0, void 0);
    }
  }
  const pendingCascade = budgetExpired ? queue.slice(nextCascade) : void 0;
  const pendingCount2 = pendingCascade === void 0 ? 0 : pendingCascade.length;
  const keptCount = originalLength - firstKept;
  const remainingCount = keptCount - disposedCount;
  queue.copyWithin(pendingCount2, firstKept + disposedCount, originalLength);
  if (pendingCascade !== void 0) for (let index = 0; index < pendingCount2; index += 1) queue[index] = pendingCascade[index];
  queue.length = pendingCount2 + remainingCount;
  for (let index = 0; index < count; index += 1) positions2[index] = pendingCount2 + keptCount - positions2[index] - disposedCount;
  if (pendingCount2 + remainingCount > 0) queue.push(marker2);
  drainReachedTimeLimit = budgetExpired;
  pendingCascadeCount = pendingCount2;
  return pendingCount2 + remainingCount;
}
let drainReachedTimeLimit = false;
let pendingCascadeCount = 0;
function createSourceNode(value) {
  return {
    value,
    firstDependent: void 0,
    dependentsStatus: 1
  };
}
function createDerivedNode(computation) {
  return {
    value: void 0,
    firstRetain: void 0,
    traversalFlags: 0,
    status: 0,
    callbackState: 0,
    firstSourceDependency: void 0,
    lastSourceDependency: void 0,
    firstDerivedDependency: void 0,
    lastDerivedDependency: void 0,
    firstDependent: void 0,
    firstKnownMarkedDependentEdge: void 0,
    computation
  };
}
function incrementUpdateCount() {
  updateCount += 1;
}
let updateCount = 0;
function disposeOlderThanUpdates(minAge, budget) {
  cleanupQueue.length;
  const now = updateCount;
  let count = boundaryCount;
  if (count > 0 && cleanupQueue[positions[count - 1]] !== marker) count = 0;
  let eligibleEnd = 0;
  {
    for (let index = count - 1; index >= 0; index -= 1) if (now - updates[index] >= minAge) {
      eligibleEnd = positions[index];
      break;
    }
  }
  marker ?? (marker = createDerivedNode(() => void 0));
  const queued2 = disposeEligibleCleanupEntries(eligibleEnd, positions, count, marker, budget === void 0 ? void 0 : typeof budget === "number" ? () => performance.now() >= budget : () => budget.timeRemaining() <= 0);
  const front = pendingCascadeCount;
  let next = 0;
  for (let index = 0; index < count; index += 1) {
    const position = positions[index];
    if (position > front) {
      positions[next] = position;
      updates[next] = updates[index];
      next += 1;
    }
  }
  if (front > 0) {
    for (let index = next; index > 0; index -= 1) {
      positions[index] = positions[index - 1];
      updates[index] = updates[index - 1];
    }
    positions[0] = front;
    updates[0] = -Infinity;
    next += 1;
  }
  if (queued2 === 0) {
    boundaryCount = 0;
    clearPendingCleanupRequest();
    return 0;
  }
  if (next > 0 && positions[next - 1] === queued2) boundaryCount = next;
  else if (next > 0 && updates[next - 1] === now) {
    positions[next - 1] = queued2;
    boundaryCount = next;
  } else {
    positions[next] = queued2;
    updates[next] = now;
    boundaryCount = next + 1;
  }
  requestCleanupScheduling();
  return queued2;
}
const positions = [];
const updates = [];
let boundaryCount = 0;
let marker;
const scheduler = { schedule: scheduleCleanupDuringIdleTime };
function scheduleCleanupDuringIdleTime() {
  if (defaultScheduleStatus === 1) return;
  defaultScheduleStatus = 1;
  if (typeof requestIdleCallback === "function") requestIdleCallback(disposeOldNodesWithinTimeBudget);
  else setTimeout(disposeOldNodesWithinTimeBudget, 0);
}
function disposeOldNodesWithinTimeBudget(deadline) {
  defaultScheduleStatus = 0;
  if (cleanupQueue.length === 0) return;
  disposeOlderThanUpdates(DEFAULT_MIN_AGE, deadline ?? performance.now() + TIMEOUT_DISPOSAL_MS);
  if (drainReachedTimeLimit) {
    clearPendingCleanupRequest();
    scheduleCleanupDuringIdleTime();
  }
}
const DEFAULT_MIN_AGE = 2;
const TIMEOUT_DISPOSAL_MS = 5;
let defaultScheduleStatus = 0;
function scheduleCleanupIfRequested() {
  if (scheduleStatus === 1) {
    clearPendingCleanupRequest();
    scheduler.schedule();
  }
}
function writeSource(source, value) {
  if (pendingCount !== CLOSED_BATCH) {
    const pending = source;
    const status = pending.dependentsStatus;
    let index;
    if (status <= 1) {
      index = pendingCount++;
      pending.dependentsStatus = (index + 1) * 2 + status;
      sources[index] = pending;
    } else index = Math.floor(status / 2) - 1;
    values[index] = value;
    return;
  }
  const firstDependentToMark = storeSourceValueAndFindDependentsToMark(source, value);
  if (firstDependentToMark === void 0) return;
  flushQueuedNodesOrDisposeMarkedNodes(markDependentsOfWrittenSource(void 0, firstDependentToMark));
  countUpdateAndScheduleCleanupIfIdle();
}
const CLOSED_BATCH = -1;
let pendingCount = CLOSED_BATCH;
const sources = [];
const values = [];
function flushQueuedNodesOrDisposeMarkedNodes(queue) {
  if (queue !== void 0) refreshQueuedNodesAndNotifyCallbacks(queue);
  else if (markedUnneededCount > 0) disposeMarkedUnneededNodes();
}
function countUpdateAndScheduleCleanupIfIdle() {
  if (flushState === 0) {
    incrementUpdateCount();
    scheduleCleanupIfRequested();
  }
}
function startWriteBatch() {
  if (pendingCount !== CLOSED_BATCH) throw new Error("A write batch is already open.");
  pendingCount = 0;
}
function endWriteBatch() {
  const count = pendingCount;
  if (count === CLOSED_BATCH) return;
  pendingCount = CLOSED_BATCH;
  let queue;
  for (let index = 0; index < count; index += 1) {
    const source = sources[index];
    const value = values[index];
    sources[index] = void 0;
    values[index] = void 0;
    source.dependentsStatus = (source.dependentsStatus & 1) === 0 ? 0 : 1;
    const edge = storeSourceValueAndFindDependentsToMark(source, value);
    if (edge !== void 0) queue = markDependentsOfWrittenSource(queue, edge);
  }
  if (count > 1) {
    sources.length = 1;
    values.length = 1;
  }
  flushQueuedNodesOrDisposeMarkedNodes(queue);
  countUpdateAndScheduleCleanupIfIdle();
}
function scheduleCleanupIfOutsideBatchAndFlush() {
  if (pendingCount === CLOSED_BATCH && flushState === 0) scheduleCleanupIfRequested();
}
function scheduleCleanupIfNotFlushing() {
  if (flushState === 0) scheduleCleanupIfRequested();
}
function readSource(callingNode, source) {
  const mutableCallingNode = callingNode;
  const mutableSource = source;
  mutableSource.dependentsStatus = 0;
  const lastReadEdge = mutableCallingNode.lastSourceDependency;
  const reusableEdge = lastReadEdge === void 0 ? mutableCallingNode.firstSourceDependency : lastReadEdge.nextDependencyEdge;
  if (reusableEdge !== void 0) {
    if (reusableEdge.dependency !== mutableSource) {
      removeEdgeFromSourceDependents(reusableEdge);
      reusableEdge.dependency = mutableSource;
      addEdgeToSourceDependents(reusableEdge);
    }
    mutableCallingNode.lastSourceDependency = reusableEdge;
  } else if (lastReadEdge === void 0 || lastReadEdge.dependency !== mutableSource) {
    const edge = createSourceEdge(mutableSource, mutableCallingNode);
    addEdgeToSourceDependents(edge);
    if (lastReadEdge === void 0) mutableCallingNode.firstSourceDependency = edge;
    else lastReadEdge.nextDependencyEdge = edge;
    mutableCallingNode.lastSourceDependency = edge;
  }
  return source.value;
}
function readDerived(callingNode, node) {
  const mutableCallingNode = callingNode;
  const mutableNode = node;
  const value = getCurrentDerivedValue(mutableNode);
  const lastReadEdge = mutableCallingNode.lastDerivedDependency;
  const reusableEdge = lastReadEdge === void 0 ? mutableCallingNode.firstDerivedDependency : lastReadEdge.nextDependencyEdge;
  if (reusableEdge !== void 0) {
    if (reusableEdge.dependency !== mutableNode) {
      const previousDependency = reusableEdge.dependency;
      removeEdgeFromDerivedDependents(reusableEdge);
      reusableEdge.dependency = mutableNode;
      addEdgeToDerivedDependents(reusableEdge);
      if (previousDependency.firstDependent === void 0 && previousDependency.firstRetain === void 0) addToCleanupQueue(previousDependency);
    } else if (mutableNode.firstKnownMarkedDependentEdge !== void 0) moveEdgeBeforeKnownMarkedDependents(reusableEdge);
    mutableCallingNode.lastDerivedDependency = reusableEdge;
  } else if (lastReadEdge === void 0 || lastReadEdge.dependency !== mutableNode) {
    const edge = {
      dependency: mutableNode,
      dependent: mutableCallingNode,
      nextDependencyEdge: void 0,
      previousDependentEdge: void 0,
      nextDependentEdge: void 0
    };
    addEdgeToDerivedDependents(edge);
    if (lastReadEdge === void 0) mutableCallingNode.firstDerivedDependency = edge;
    else lastReadEdge.nextDependencyEdge = edge;
    mutableCallingNode.lastDerivedDependency = edge;
  }
  return value;
}
function readDerivedOutsideComputation(node) {
  const mutableNode = node;
  const value = getCurrentDerivedValue(mutableNode);
  if (mutableNode.firstRetain === void 0 && mutableNode.firstDependent === void 0) addToCleanupQueue(mutableNode);
  scheduleCleanupIfNotFlushing();
  return value;
}
function retainDerivedNode(node, onChange) {
  const mutableNode = node;
  getCurrentDerivedValue(mutableNode);
  const head = mutableNode.firstRetain;
  const retain = {
    node: mutableNode,
    onChange,
    previousRetain: void 0,
    nextRetain: head
  };
  if (head !== void 0) head.previousRetain = retain;
  mutableNode.firstRetain = retain;
  if (onChange !== void 0) mutableNode.callbackState = 1;
  scheduleCleanupIfRequested();
  return retain;
}
function releaseRetain(retain) {
  const mutableRetain = retain;
  const mutableNode = mutableRetain.node;
  mutableRetain.node = void 0;
  const previous = mutableRetain.previousRetain;
  const next = mutableRetain.nextRetain;
  if (previous === void 0) mutableNode.firstRetain = next;
  else {
    previous.nextRetain = next;
    mutableRetain.previousRetain = void 0;
  }
  if (next !== void 0) {
    next.previousRetain = previous;
    mutableRetain.nextRetain = void 0;
  }
  if (mutableRetain.onChange !== void 0) {
    mutableRetain.onChange = void 0;
    clearCallbackStateIfNoCallbackRetainsRemain(mutableNode);
  }
  if (mutableNode.firstRetain === void 0 && mutableNode.firstDependent === void 0) addToCleanupQueue(mutableNode);
  scheduleCleanupIfOutsideBatchAndFlush();
}
function clearCallbackStateIfNoCallbackRetainsRemain(node) {
  if (hasOnChangeRetain(node)) return;
  node.callbackState = 0;
  if (node.status !== 3) flushQueuedNodesOrDisposeMarkedNodes(markTransitiveDependentsMaybeDirty(void 0, node, void 0, void 0));
}
function hasOnChangeRetain(node) {
  let retain = node.firstRetain;
  while (retain !== void 0) {
    if (retain.onChange !== void 0) return true;
    retain = retain.nextRetain;
  }
  return false;
}
let markedHeap = false;
let context = null;
let minDirty = 0;
let maxDirty = 0;
const dirtyHeap = new Array(2e3);
function insertIntoHeap(n2) {
  const flags = n2.flags;
  if (flags & 8) return;
  n2.flags = flags | 8;
  const height = n2.height;
  const heapAtHeight = dirtyHeap[height];
  if (heapAtHeight === void 0) {
    dirtyHeap[height] = n2;
  } else {
    const tail = heapAtHeight.prevHeap;
    tail.nextHeap = n2;
    n2.prevHeap = tail;
    heapAtHeight.prevHeap = n2;
  }
  if (height > maxDirty) {
    maxDirty = height;
  }
}
function deleteFromHeap(n2) {
  const flags = n2.flags;
  if (!(flags & 8)) return;
  n2.flags = flags & -9;
  const height = n2.height;
  if (n2.prevHeap === n2) {
    dirtyHeap[height] = void 0;
  } else {
    const next = n2.nextHeap;
    const dhh = dirtyHeap[height];
    const end = next ?? dhh;
    if (n2 === dhh) {
      dirtyHeap[height] = next;
    } else {
      n2.prevHeap.nextHeap = next;
    }
    end.prevHeap = n2.prevHeap;
  }
  n2.prevHeap = n2;
  n2.nextHeap = void 0;
}
function computed$1(fn) {
  const self2 = {
    disposal: null,
    fn,
    value: void 0,
    height: 0,
    child: null,
    nextHeap: void 0,
    prevHeap: null,
    deps: null,
    depsTail: null,
    subs: null,
    subsTail: null,
    flags: 0
    /* None */
  };
  self2.prevHeap = self2;
  if (context) {
    if (context.depsTail === null) {
      self2.height = context.height;
      recompute(self2, false);
    } else {
      self2.height = context.height + 1;
      insertIntoHeap(self2);
    }
    link$1(self2, context);
  } else {
    recompute(self2, false);
  }
  return self2;
}
function signal$1(v2, firewall = null) {
  if (firewall !== null) {
    return firewall.child = {
      value: v2,
      subs: null,
      subsTail: null,
      owner: firewall,
      nextChild: firewall.child
    };
  } else {
    return {
      value: v2,
      subs: null,
      subsTail: null
    };
  }
}
function recompute(el, del) {
  if (del) {
    deleteFromHeap(el);
  } else {
    el.nextHeap = void 0;
    el.prevHeap = el;
  }
  runDisposal(el);
  const oldcontext = context;
  context = el;
  el.depsTail = null;
  el.flags = 4;
  const value = el.fn();
  el.flags = 0;
  context = oldcontext;
  const depsTail = el.depsTail;
  let toRemove = depsTail !== null ? depsTail.nextDep : el.deps;
  if (toRemove !== null) {
    do {
      toRemove = unlinkSubs(toRemove);
    } while (toRemove !== null);
    if (depsTail !== null) {
      depsTail.nextDep = null;
    } else {
      el.deps = null;
    }
  }
  if (value !== el.value) {
    el.value = value;
    for (let s2 = el.subs; s2 !== null; s2 = s2.nextSub) {
      const o2 = s2.sub;
      const flags = o2.flags;
      if (flags & 1) {
        o2.flags = flags | 2;
      }
      insertIntoHeap(o2);
    }
  }
}
function updateIfNecessary(el) {
  if (el.flags & 1) {
    for (let d2 = el.deps; d2; d2 = d2.nextDep) {
      const dep = d2.dep;
      if ("fn" in dep) {
        updateIfNecessary(dep);
      }
      if (el.flags & 2) {
        break;
      }
    }
  }
  if (el.flags & 2) {
    recompute(el, true);
  }
  el.flags = 0;
}
function unlinkSubs(link2) {
  const dep = link2.dep;
  const nextDep = link2.nextDep;
  const nextSub = link2.nextSub;
  const prevSub = link2.prevSub;
  if (nextSub !== null) {
    nextSub.prevSub = prevSub;
  } else {
    dep.subsTail = prevSub;
  }
  if (prevSub !== null) {
    prevSub.nextSub = nextSub;
  } else {
    dep.subs = nextSub;
    if (nextSub === null && "fn" in dep) {
      unwatched(dep);
    }
  }
  return nextDep;
}
function unwatched(el) {
  deleteFromHeap(el);
  let dep = el.deps;
  while (dep !== null) {
    dep = unlinkSubs(dep);
  }
  el.deps = null;
  runDisposal(el);
}
function link$1(dep, sub) {
  const prevDep = sub.depsTail;
  if (prevDep !== null && prevDep.dep === dep) {
    return;
  }
  let nextDep = null;
  const isRecomputing = sub.flags & 4;
  if (isRecomputing) {
    nextDep = prevDep !== null ? prevDep.nextDep : sub.deps;
    if (nextDep !== null && nextDep.dep === dep) {
      sub.depsTail = nextDep;
      return;
    }
  }
  const prevSub = dep.subsTail;
  if (prevSub !== null && prevSub.sub === sub && (!isRecomputing || isValidLink(prevSub, sub))) {
    return;
  }
  const newLink = sub.depsTail = dep.subsTail = {
    dep,
    sub,
    nextDep,
    prevSub,
    nextSub: null
  };
  if (prevDep !== null) {
    prevDep.nextDep = newLink;
  } else {
    sub.deps = newLink;
  }
  if (prevSub !== null) {
    prevSub.nextSub = newLink;
  } else {
    dep.subs = newLink;
  }
}
function isValidLink(checkLink, sub) {
  const depsTail = sub.depsTail;
  if (depsTail !== null) {
    let link2 = sub.deps;
    do {
      if (link2 === checkLink) {
        return true;
      }
      if (link2 === depsTail) {
        break;
      }
      link2 = link2.nextDep;
    } while (link2 !== null);
  }
  return false;
}
function read(el) {
  if (context) {
    link$1(el, context);
    const owner = "owner" in el ? el.owner : el;
    if ("fn" in owner) {
      const height = owner.height;
      if (height >= context.height) {
        context.height = height + 1;
      }
      if (height >= minDirty || owner.flags & (2 | 1)) {
        markHeap();
        updateIfNecessary(owner);
      }
    }
  }
  return el.value;
}
function setSignal(el, v2) {
  if (el.value === v2) return;
  el.value = v2;
  for (let link2 = el.subs; link2 !== null; link2 = link2.nextSub) {
    markedHeap = false;
    insertIntoHeap(link2.sub);
  }
}
function markNode(el, newState = 2) {
  const flags = el.flags;
  if ((flags & (1 | 2)) >= newState) return;
  el.flags = flags | newState;
  for (let link2 = el.subs; link2 !== null; link2 = link2.nextSub) {
    markNode(
      link2.sub,
      1
      /* Check */
    );
  }
  if (el.child !== null) {
    for (let child = el.child; child !== null; child = child.nextChild) {
      for (let link2 = child.subs; link2 !== null; link2 = link2.nextSub) {
        markNode(
          link2.sub,
          1
          /* Check */
        );
      }
    }
  }
}
function markHeap() {
  if (markedHeap) return;
  markedHeap = true;
  for (let i2 = 0; i2 <= maxDirty; i2++) {
    for (let el = dirtyHeap[i2]; el !== void 0; el = el.nextHeap) {
      markNode(el);
    }
  }
}
function stabilize$1() {
  for (minDirty = 0; minDirty <= maxDirty; minDirty++) {
    let el = dirtyHeap[minDirty];
    dirtyHeap[minDirty] = void 0;
    while (el !== void 0) {
      const next = el.nextHeap;
      recompute(el, false);
      el = next;
    }
  }
}
function runDisposal(node) {
  if (!node.disposal) return;
  if (Array.isArray(node.disposal)) {
    for (let i2 = 0; i2 < node.disposal.length; i2++) {
      const callable = node.disposal[i2];
      callable.call(callable);
    }
  } else {
    node.disposal.call(node.disposal);
  }
  node.disposal = null;
}
function createReactiveSystem({ update, notify, unwatched: unwatched2 }) {
  return {
    link: link2,
    unlink: unlink2,
    propagate: propagate2,
    checkDirty: checkDirty2,
    shallowPropagate: shallowPropagate2
  };
  function link2(dep, sub, version) {
    const prevDep = sub.depsTail;
    if (prevDep !== void 0 && prevDep.dep === dep) {
      return;
    }
    const nextDep = prevDep !== void 0 ? prevDep.nextDep : sub.deps;
    if (nextDep !== void 0 && nextDep.dep === dep) {
      nextDep.version = version;
      sub.depsTail = nextDep;
      return;
    }
    const prevSub = dep.subsTail;
    if (prevSub !== void 0 && prevSub.version === version && prevSub.sub === sub) {
      return;
    }
    const newLink = sub.depsTail = dep.subsTail = {
      version,
      dep,
      sub,
      prevDep,
      nextDep,
      prevSub,
      nextSub: void 0
    };
    if (nextDep !== void 0) {
      nextDep.prevDep = newLink;
    }
    if (prevDep !== void 0) {
      prevDep.nextDep = newLink;
    } else {
      sub.deps = newLink;
    }
    if (prevSub !== void 0) {
      prevSub.nextSub = newLink;
    } else {
      dep.subs = newLink;
    }
  }
  function unlink2(link3, sub = link3.sub) {
    const dep = link3.dep;
    const prevDep = link3.prevDep;
    const nextDep = link3.nextDep;
    const nextSub = link3.nextSub;
    const prevSub = link3.prevSub;
    if (nextDep !== void 0) {
      nextDep.prevDep = prevDep;
    } else {
      sub.depsTail = prevDep;
    }
    if (prevDep !== void 0) {
      prevDep.nextDep = nextDep;
    } else {
      sub.deps = nextDep;
    }
    if (nextSub !== void 0) {
      nextSub.prevSub = prevSub;
    } else {
      dep.subsTail = prevSub;
    }
    if (prevSub !== void 0) {
      prevSub.nextSub = nextSub;
    } else if ((dep.subs = nextSub) === void 0) {
      unwatched2(dep);
    }
    return nextDep;
  }
  function propagate2(link3) {
    let next = link3.nextSub;
    let stack;
    top: do {
      const sub = link3.sub;
      let flags = sub.flags;
      if (!(flags & (4 | 8 | 16 | 32))) {
        sub.flags = flags | 32;
      } else if (!(flags & (4 | 8))) {
        flags = 0;
      } else if (!(flags & 4)) {
        sub.flags = flags & -9 | 32;
      } else if (!(flags & (16 | 32)) && isValidLink2(link3, sub)) {
        sub.flags = flags | (8 | 32);
        flags &= 1;
      } else {
        flags = 0;
      }
      if (flags & 2) {
        notify(sub);
      }
      if (flags & 1) {
        const subSubs = sub.subs;
        if (subSubs !== void 0) {
          const nextSub = (link3 = subSubs).nextSub;
          if (nextSub !== void 0) {
            stack = { value: next, prev: stack };
            next = nextSub;
          }
          continue;
        }
      }
      if ((link3 = next) !== void 0) {
        next = link3.nextSub;
        continue;
      }
      while (stack !== void 0) {
        link3 = stack.value;
        stack = stack.prev;
        if (link3 !== void 0) {
          next = link3.nextSub;
          continue top;
        }
      }
      break;
    } while (true);
  }
  function checkDirty2(link3, sub) {
    let stack;
    let checkDepth = 0;
    let dirty = false;
    top: do {
      const dep = link3.dep;
      const flags = dep.flags;
      if (sub.flags & 16) {
        dirty = true;
      } else if ((flags & (1 | 16)) === (1 | 16)) {
        if (update(dep)) {
          const subs = dep.subs;
          if (subs.nextSub !== void 0) {
            shallowPropagate2(subs);
          }
          dirty = true;
        }
      } else if ((flags & (1 | 32)) === (1 | 32)) {
        if (link3.nextSub !== void 0 || link3.prevSub !== void 0) {
          stack = { value: link3, prev: stack };
        }
        link3 = dep.deps;
        sub = dep;
        ++checkDepth;
        continue;
      }
      if (!dirty) {
        const nextDep = link3.nextDep;
        if (nextDep !== void 0) {
          link3 = nextDep;
          continue;
        }
      }
      while (checkDepth--) {
        const firstSub = sub.subs;
        const hasMultipleSubs = firstSub.nextSub !== void 0;
        if (hasMultipleSubs) {
          link3 = stack.value;
          stack = stack.prev;
        } else {
          link3 = firstSub;
        }
        if (dirty) {
          if (update(sub)) {
            if (hasMultipleSubs) {
              shallowPropagate2(firstSub);
            }
            sub = link3.sub;
            continue;
          }
          dirty = false;
        } else {
          sub.flags &= -33;
        }
        sub = link3.sub;
        const nextDep = link3.nextDep;
        if (nextDep !== void 0) {
          link3 = nextDep;
          continue top;
        }
      }
      return dirty;
    } while (true);
  }
  function shallowPropagate2(link3) {
    do {
      const sub = link3.sub;
      const flags = sub.flags;
      if ((flags & (32 | 16)) === 32) {
        sub.flags = flags | 16;
        if ((flags & (2 | 4)) === 2) {
          notify(sub);
        }
      }
    } while ((link3 = link3.nextSub) !== void 0);
  }
  function isValidLink2(checkLink, sub) {
    let link3 = sub.depsTail;
    while (link3 !== void 0) {
      if (link3 === checkLink) {
        return true;
      }
      link3 = link3.prevDep;
    }
    return false;
  }
}
let cycle = 0;
let batchDepth = 0;
let notifyIndex = 0;
let queuedLength = 0;
let activeSub;
const queued = [];
const { link, unlink, propagate, checkDirty, shallowPropagate } = createReactiveSystem({
  update(node) {
    if (node.depsTail !== void 0) {
      return updateComputed(node);
    } else {
      return updateSignal(node);
    }
  },
  notify(effect2) {
    var _a;
    let insertIndex = queuedLength;
    let firstInsertedIndex = insertIndex;
    do {
      queued[insertIndex++] = effect2;
      effect2.flags &= -3;
      effect2 = (_a = effect2.subs) == null ? void 0 : _a.sub;
      if (effect2 === void 0 || !(effect2.flags & 2)) {
        break;
      }
    } while (true);
    queuedLength = insertIndex;
    while (firstInsertedIndex < --insertIndex) {
      const left = queued[firstInsertedIndex];
      queued[firstInsertedIndex++] = queued[insertIndex];
      queued[insertIndex] = left;
    }
  },
  unwatched(node) {
    if (!(node.flags & 1)) {
      effectScopeOper.call(node);
    } else if (node.depsTail !== void 0) {
      node.depsTail = void 0;
      node.flags = 1 | 16;
      purgeDeps(node);
    }
  }
});
function setActiveSub(sub) {
  const prevSub = activeSub;
  activeSub = sub;
  return prevSub;
}
function startBatch() {
  ++batchDepth;
}
function endBatch() {
  if (!--batchDepth) {
    flush();
  }
}
function signal(initialValue) {
  return signalOper.bind({
    currentValue: initialValue,
    pendingValue: initialValue,
    subs: void 0,
    subsTail: void 0,
    flags: 1
  });
}
function computed(getter) {
  return computedOper.bind({
    value: void 0,
    subs: void 0,
    subsTail: void 0,
    deps: void 0,
    depsTail: void 0,
    flags: 0,
    getter
  });
}
function effect(fn) {
  const e2 = {
    fn,
    subs: void 0,
    subsTail: void 0,
    deps: void 0,
    depsTail: void 0,
    flags: 2 | 4
  };
  const prevSub = setActiveSub(e2);
  if (prevSub !== void 0) {
    link(e2, prevSub, 0);
  }
  try {
    e2.fn();
  } finally {
    activeSub = prevSub;
    e2.flags &= -5;
  }
  return effectOper.bind(e2);
}
function updateComputed(c2) {
  ++cycle;
  c2.depsTail = void 0;
  c2.flags = 1 | 4;
  const prevSub = setActiveSub(c2);
  try {
    const oldValue = c2.value;
    return oldValue !== (c2.value = c2.getter(oldValue));
  } finally {
    activeSub = prevSub;
    c2.flags &= -5;
    purgeDeps(c2);
  }
}
function updateSignal(s2) {
  s2.flags = 1;
  return s2.currentValue !== (s2.currentValue = s2.pendingValue);
}
function run(e2) {
  const flags = e2.flags;
  if (flags & 16 || flags & 32 && checkDirty(e2.deps, e2)) {
    ++cycle;
    e2.depsTail = void 0;
    e2.flags = 2 | 4;
    const prevSub = setActiveSub(e2);
    try {
      e2.fn();
    } finally {
      activeSub = prevSub;
      e2.flags &= -5;
      purgeDeps(e2);
    }
  } else {
    e2.flags = 2;
  }
}
function flush() {
  try {
    while (notifyIndex < queuedLength) {
      const effect2 = queued[notifyIndex];
      queued[notifyIndex++] = void 0;
      run(effect2);
    }
  } finally {
    while (notifyIndex < queuedLength) {
      const effect2 = queued[notifyIndex];
      queued[notifyIndex++] = void 0;
      effect2.flags |= 2 | 8;
    }
    notifyIndex = 0;
    queuedLength = 0;
  }
}
function computedOper() {
  const flags = this.flags;
  if (flags & 16 || flags & 32 && (checkDirty(this.deps, this) || (this.flags = flags & -33, false))) {
    if (updateComputed(this)) {
      const subs = this.subs;
      if (subs !== void 0) {
        shallowPropagate(subs);
      }
    }
  } else if (!flags) {
    this.flags = 1 | 4;
    const prevSub = setActiveSub(this);
    try {
      this.value = this.getter();
    } finally {
      activeSub = prevSub;
      this.flags &= -5;
    }
  }
  const sub = activeSub;
  if (sub !== void 0) {
    link(this, sub, cycle);
  }
  return this.value;
}
function signalOper(...value) {
  var _a;
  if (value.length) {
    if (this.pendingValue !== (this.pendingValue = value[0])) {
      this.flags = 1 | 16;
      const subs = this.subs;
      if (subs !== void 0) {
        propagate(subs);
        if (!batchDepth) {
          flush();
        }
      }
    }
  } else {
    if (this.flags & 16) {
      if (updateSignal(this)) {
        const subs = this.subs;
        if (subs !== void 0) {
          shallowPropagate(subs);
        }
      }
    }
    let sub = activeSub;
    while (sub !== void 0) {
      if (sub.flags & (1 | 2)) {
        link(this, sub, cycle);
        break;
      }
      sub = (_a = sub.subs) == null ? void 0 : _a.sub;
    }
    return this.currentValue;
  }
}
function effectOper() {
  effectScopeOper.call(this);
}
function effectScopeOper() {
  this.depsTail = void 0;
  this.flags = 0;
  purgeDeps(this);
  const sub = this.subs;
  if (sub !== void 0) {
    unlink(sub);
  }
}
function purgeDeps(sub) {
  const depsTail = sub.depsTail;
  let dep = depsTail !== void 0 ? depsTail.nextDep : sub.deps;
  while (dep !== void 0) {
    dep = unlink(dep, sub);
  }
}
var i = Symbol.for("preact-signals");
function t() {
  if (!(s > 1)) {
    var i2, t2 = false;
    while (void 0 !== h) {
      var n2 = h;
      h = void 0;
      v++;
      while (void 0 !== n2) {
        var r2 = n2.o;
        n2.o = void 0;
        n2.f &= -3;
        if (!(8 & n2.f) && a(n2)) try {
          n2.c();
        } catch (n3) {
          if (!t2) {
            i2 = n3;
            t2 = true;
          }
        }
        n2 = r2;
      }
    }
    v = 0;
    s--;
    if (t2) throw i2;
  } else s--;
}
function n(i2) {
  if (s > 0) return i2();
  s++;
  try {
    return i2();
  } finally {
    t();
  }
}
var r = void 0;
function o(i2) {
  var t2 = r;
  r = void 0;
  try {
    return i2();
  } finally {
    r = t2;
  }
}
var h = void 0, s = 0, v = 0, u = 0;
function e(i2) {
  if (void 0 !== r) {
    var t2 = i2.n;
    if (void 0 === t2 || t2.t !== r) {
      t2 = { i: 0, S: i2, p: r.s, n: void 0, t: r, e: void 0, x: void 0, r: t2 };
      if (void 0 !== r.s) r.s.n = t2;
      r.s = t2;
      i2.n = t2;
      if (32 & r.f) i2.S(t2);
      return t2;
    } else if (-1 === t2.i) {
      t2.i = 0;
      if (void 0 !== t2.n) {
        t2.n.p = t2.p;
        if (void 0 !== t2.p) t2.p.n = t2.n;
        t2.p = r.s;
        t2.n = void 0;
        r.s.n = t2;
        r.s = t2;
      }
      return t2;
    }
  }
}
function d(i2, t2) {
  this.v = i2;
  this.i = 0;
  this.n = void 0;
  this.t = void 0;
  this.W = null == t2 ? void 0 : t2.watched;
  this.Z = null == t2 ? void 0 : t2.unwatched;
  this.name = null == t2 ? void 0 : t2.name;
}
d.prototype.brand = i;
d.prototype.h = function() {
  return true;
};
d.prototype.S = function(i2) {
  var t2 = this, n2 = this.t;
  if (n2 !== i2 && void 0 === i2.e) {
    i2.x = n2;
    this.t = i2;
    if (void 0 !== n2) n2.e = i2;
    else o(function() {
      var i3;
      null == (i3 = t2.W) || i3.call(t2);
    });
  }
};
d.prototype.U = function(i2) {
  var t2 = this;
  if (void 0 !== this.t) {
    var n2 = i2.e, r2 = i2.x;
    if (void 0 !== n2) {
      n2.x = r2;
      i2.e = void 0;
    }
    if (void 0 !== r2) {
      r2.e = n2;
      i2.x = void 0;
    }
    if (i2 === this.t) {
      this.t = r2;
      if (void 0 === r2) o(function() {
        var i3;
        null == (i3 = t2.Z) || i3.call(t2);
      });
    }
  }
};
d.prototype.subscribe = function(i2) {
  var t2 = this;
  return m(function() {
    var n2 = t2.value, o2 = r;
    r = void 0;
    try {
      i2(n2);
    } finally {
      r = o2;
    }
  }, { name: "sub" });
};
d.prototype.valueOf = function() {
  return this.value;
};
d.prototype.toString = function() {
  return this.value + "";
};
d.prototype.toJSON = function() {
  return this.value;
};
d.prototype.peek = function() {
  var i2 = r;
  r = void 0;
  try {
    return this.value;
  } finally {
    r = i2;
  }
};
Object.defineProperty(d.prototype, "value", { get: function() {
  var i2 = e(this);
  if (void 0 !== i2) i2.i = this.i;
  return this.v;
}, set: function(i2) {
  if (i2 !== this.v) {
    if (v > 100) throw new Error("Cycle detected");
    this.v = i2;
    this.i++;
    u++;
    s++;
    try {
      for (var n2 = this.t; void 0 !== n2; n2 = n2.x) n2.t.N();
    } finally {
      t();
    }
  }
} });
function c(i2, t2) {
  return new d(i2, t2);
}
function a(i2) {
  for (var t2 = i2.s; void 0 !== t2; t2 = t2.n) if (t2.S.i !== t2.i || !t2.S.h() || t2.S.i !== t2.i) return true;
  return false;
}
function l(i2) {
  for (var t2 = i2.s; void 0 !== t2; t2 = t2.n) {
    var n2 = t2.S.n;
    if (void 0 !== n2) t2.r = n2;
    t2.S.n = t2;
    t2.i = -1;
    if (void 0 === t2.n) {
      i2.s = t2;
      break;
    }
  }
}
function y(i2) {
  var t2 = i2.s, n2 = void 0;
  while (void 0 !== t2) {
    var r2 = t2.p;
    if (-1 === t2.i) {
      t2.S.U(t2);
      if (void 0 !== r2) r2.n = t2.n;
      if (void 0 !== t2.n) t2.n.p = r2;
    } else n2 = t2;
    t2.S.n = t2.r;
    if (void 0 !== t2.r) t2.r = void 0;
    t2 = r2;
  }
  i2.s = n2;
}
function w(i2, t2) {
  d.call(this, void 0);
  this.x = i2;
  this.s = void 0;
  this.g = u - 1;
  this.f = 4;
  this.W = null == t2 ? void 0 : t2.watched;
  this.Z = null == t2 ? void 0 : t2.unwatched;
  this.name = null == t2 ? void 0 : t2.name;
}
w.prototype = new d();
w.prototype.h = function() {
  this.f &= -3;
  if (1 & this.f) return false;
  if (32 == (36 & this.f)) return true;
  this.f &= -5;
  if (this.g === u) return true;
  this.g = u;
  this.f |= 1;
  if (this.i > 0 && !a(this)) {
    this.f &= -2;
    return true;
  }
  var i2 = r;
  try {
    l(this);
    r = this;
    var t2 = this.x();
    if (16 & this.f || this.v !== t2 || 0 === this.i) {
      this.v = t2;
      this.f &= -17;
      this.i++;
    }
  } catch (i3) {
    this.v = i3;
    this.f |= 16;
    this.i++;
  }
  r = i2;
  y(this);
  this.f &= -2;
  return true;
};
w.prototype.S = function(i2) {
  if (void 0 === this.t) {
    this.f |= 36;
    for (var t2 = this.s; void 0 !== t2; t2 = t2.n) t2.S.S(t2);
  }
  d.prototype.S.call(this, i2);
};
w.prototype.U = function(i2) {
  if (void 0 !== this.t) {
    d.prototype.U.call(this, i2);
    if (void 0 === this.t) {
      this.f &= -33;
      for (var t2 = this.s; void 0 !== t2; t2 = t2.n) t2.S.U(t2);
    }
  }
};
w.prototype.N = function() {
  if (!(2 & this.f)) {
    this.f |= 6;
    for (var i2 = this.t; void 0 !== i2; i2 = i2.x) i2.t.N();
  }
};
Object.defineProperty(w.prototype, "value", { get: function() {
  if (1 & this.f) throw new Error("Cycle detected");
  var i2 = e(this);
  this.h();
  if (void 0 !== i2) i2.i = this.i;
  if (16 & this.f) throw this.v;
  return this.v;
} });
function b(i2, t2) {
  return new w(i2, t2);
}
function _(i2) {
  var n2 = i2.u;
  i2.u = void 0;
  if ("function" == typeof n2) {
    s++;
    var o2 = r;
    r = void 0;
    try {
      n2();
    } catch (t2) {
      i2.f &= -2;
      i2.f |= 8;
      p(i2);
      throw t2;
    } finally {
      r = o2;
      t();
    }
  }
}
function p(i2) {
  for (var t2 = i2.s; void 0 !== t2; t2 = t2.n) t2.S.U(t2);
  i2.x = void 0;
  i2.s = void 0;
  _(i2);
}
function g(i2) {
  if (r !== this) throw new Error("Out-of-order effect");
  y(this);
  r = i2;
  this.f &= -2;
  if (8 & this.f) p(this);
  t();
}
function S(i2, t2) {
  this.x = i2;
  this.u = void 0;
  this.s = void 0;
  this.o = void 0;
  this.f = 32;
  this.name = null == t2 ? void 0 : t2.name;
}
S.prototype.c = function() {
  var i2 = this.S();
  try {
    if (8 & this.f) return;
    if (void 0 === this.x) return;
    var t2 = this.x();
    if ("function" == typeof t2) this.u = t2;
  } finally {
    i2();
  }
};
S.prototype.S = function() {
  if (1 & this.f) throw new Error("Cycle detected");
  this.f |= 1;
  this.f &= -9;
  _(this);
  l(this);
  s++;
  var i2 = r;
  r = this;
  return g.bind(this, i2);
};
S.prototype.N = function() {
  if (!(2 & this.f)) {
    this.f |= 2;
    this.o = h;
    h = this;
  }
};
S.prototype.d = function() {
  this.f |= 8;
  if (!(1 & this.f)) p(this);
};
S.prototype.dispose = function() {
  this.d();
};
function m(i2, t2) {
  var n2 = new S(i2, t2);
  try {
    n2.c();
  } catch (i3) {
    n2.d();
    throw i3;
  }
  var r2 = n2.d.bind(n2);
  r2[Symbol.dispose] = r2;
  return r2;
}
let CurrentReaction = void 0;
let CurrentGets = null;
let CurrentGetsIndex = 0;
let EffectQueue = [];
const CacheClean = 0;
const CacheCheck = 1;
const CacheDirty = 2;
function defaultEquality(a2, b2) {
  return a2 === b2;
}
class Reactive {
  constructor(fnOrValue, effect2, label) {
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
      this.effect = effect2 || false;
      this.state = CacheDirty;
      if (effect2) {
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
  set value(v2) {
    this.set(v2);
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
          for (let i2 = 0; i2 < this.observers.length; i2++) {
            const observer = this.observers[i2];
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
        for (let i2 = 0; i2 < this.observers.length; i2++) {
          this.observers[i2].stale(CacheCheck);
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
        this.cleanups.forEach((c2) => c2(this._value));
        this.cleanups = [];
      }
      this._value = this.fn();
      if (CurrentGets) {
        this.removeParentObservers(CurrentGetsIndex);
        if (this.sources && CurrentGetsIndex > 0) {
          this.sources.length = CurrentGetsIndex + CurrentGets.length;
          for (let i2 = 0; i2 < CurrentGets.length; i2++) {
            this.sources[CurrentGetsIndex + i2] = CurrentGets[i2];
          }
        } else {
          this.sources = CurrentGets;
        }
        for (let i2 = CurrentGetsIndex; i2 < this.sources.length; i2++) {
          const source = this.sources[i2];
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
      for (let i2 = 0; i2 < this.observers.length; i2++) {
        const observer = this.observers[i2];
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
    for (let i2 = index; i2 < this.sources.length; i2++) {
      const source = this.sources[i2];
      const swap = source.observers.findIndex((v2) => v2 === this);
      source.observers[swap] = source.observers[source.observers.length - 1];
      source.observers.pop();
    }
  }
}
function stabilize() {
  for (let i2 = 0; i2 < EffectQueue.length; i2++) {
    EffectQueue[i2].get();
  }
  EffectQueue.length = 0;
}
function engineFor(engineName) {
  const engines = {
    pico: {
      source(initial) {
        const node = createSourceNode(initial);
        return {
          read: (caller) => readSource(caller, node),
          write: (value) => writeSource(node, value)
        };
      },
      derive(calculate) {
        const node = createDerivedNode(calculate);
        return {
          read: (caller) => caller ? readDerived(caller, node) : readDerivedOutsideComputation(node),
          watch(receive) {
            const handle = retainDerivedNode(node, receive);
            receive(readDerivedOutsideComputation(node));
            return () => releaseRetain(handle);
          }
        };
      },
      dispose: disposeAll,
      batch(write) {
        startWriteBatch();
        write();
        endWriteBatch();
      }
    },
    r3: {
      observe: (calculate, receive) => computed$1(() => receive(calculate())),
      source(initial) {
        const node = signal$1(initial);
        return { read: () => read(node), write: (value) => setSignal(node, value) };
      },
      derive(calculate) {
        const node = computed$1(() => calculate());
        return {
          read: () => read(node),
          watch: (receive) => computed$1(() => receive(read(node)))
        };
      },
      batch(write) {
        write();
        stabilize$1();
        if (engineName.endsWith("-drain")) stabilize$1();
      }
    },
    "r3-firewall": {
      observe: (calculate, receive) => computed$1(() => receive(calculate())),
      source(initial) {
        const node = signal$1(initial);
        return { read: () => read(node), write: (value) => setSignal(node, value) };
      },
      derive(calculate) {
        let field;
        const owner = computed$1(() => {
          const value = calculate();
          if (field !== void 0) setSignal(field, value);
          return value;
        });
        field = signal$1(read(owner), owner);
        return {
          read: () => read(field),
          watch: (receive) => computed$1(() => receive(read(field)))
        };
      },
      batch(write) {
        write();
        stabilize$1();
        if (engineName.endsWith("-drain")) stabilize$1();
      }
    },
    alien: {
      observe: (calculate, receive) => effect(() => receive(calculate())),
      source(initial) {
        const node = signal(initial);
        return { read: () => node(), write: (value) => node(value) };
      },
      derive(calculate) {
        const node = computed(() => calculate());
        return {
          read: () => node(),
          watch: (receive) => effect(() => receive(node()))
        };
      },
      batch(write) {
        startBatch();
        write();
        endBatch();
      }
    },
    preact: {
      observe: (calculate, receive) => m(() => receive(calculate())),
      source(initial) {
        const node = c(initial);
        return { read: () => node.value, write: (value) => {
          node.value = value;
        } };
      },
      derive(calculate) {
        const node = b(() => calculate());
        return {
          read: () => node.value,
          watch: (receive) => engineName.endsWith("-subscribe") ? node.subscribe(receive) : m(() => receive(node.value))
        };
      },
      batch: n
    },
    reactively: {
      observe(calculate, receive) {
        new Reactive(() => receive(calculate()), true).get();
      },
      source(initial) {
        const node = new Reactive(initial);
        return { read: () => node.get(), write: (value) => node.set(value) };
      },
      derive(calculate) {
        const node = new Reactive(() => calculate());
        return {
          read: () => node.get(),
          watch(receive) {
            const observer = new Reactive(() => receive(node.get()), true);
            observer.get();
          }
        };
      },
      batch(write) {
        write();
        stabilize();
      }
    }
  };
  const engine = engineName.replace(/-(subscribe|pinned|drain|fused)/g, "");
  return engines[engine];
}
function fixedInputs(initial, steps) {
  const members = initial.map((value) => Array.isArray(value) ? new Set(value) : null);
  for (const { writes } of steps) {
    for (const [index, value] of writes) {
      if (Array.isArray(value)) value.forEach((child) => members[index].add(child));
    }
  }
  return {
    initial: initial.map((value, index) => members[index] ? [...members[index]] : value),
    steps: steps.map((step) => ({
      ...step,
      writes: step.writes.filter(([, value]) => !Array.isArray(value))
    }))
  };
}
function createWorkload(engineName, trace, { fixedMembership = false, countWork = false } = {}) {
  const engine = engineFor(engineName);
  const { initial, root, steps } = trace;
  const subscriptions = [];
  let answer;
  let computes = 0;
  let edgesRead = 0;
  const input = fixedMembership ? fixedInputs(initial, steps) : { initial, steps };
  const sources2 = input.initial.map((value) => engine.source(value));
  const results = Array(initial.length);
  function recordAnswer(value) {
    answer = value;
  }
  function install(index) {
    if (results[index]) return results[index];
    if (typeof initial[index] === "number") {
      results[index] = sources2[index];
      return results[index];
    }
    for (const child of input.initial[index]) install(child);
    const membership = sources2[index];
    const calculate = (caller) => {
      const children = fixedMembership ? input.initial[index] : membership.read(caller);
      if (countWork) {
        computes++;
        edgesRead += children.length;
      }
      let sum = 0;
      for (const child of children) sum += results[child].read(caller);
      return sum;
    };
    if (index === root && engineName.includes("-fused")) {
      subscriptions.push(engine.observe(calculate, recordAnswer));
      return;
    }
    results[index] = engine.derive(calculate);
    return results[index];
  }
  input.initial.forEach((_2, index) => {
    if (index !== root) install(index);
  });
  install(root);
  if (engineName.includes("-pinned")) {
    results.forEach((result, index) => {
      if (index !== root && result.watch) subscriptions.push(result.watch(() => {
      }));
    });
  }
  if (results[root]) subscriptions.push(results[root].watch(recordAnswer));
  const state = [...input.initial];
  const forward = input.steps.slice(1);
  const reverse = forward.map(({ writes }, index) => {
    const revert = writes.map(([node, value]) => {
      const previous = state[node];
      state[node] = value;
      return [node, previous];
    });
    return { ...input.steps[index], writes: revert };
  }).reverse();
  const traversal = [...forward, ...reverse];
  function apply(writes) {
    if (writes.length === 0) return;
    engine.batch(() => {
      for (const [index, value] of writes) sources2[index].write(value);
    });
  }
  return {
    steps: input.steps,
    traversal,
    apply,
    read(index) {
      return index === root ? answer : results[index].read();
    },
    dispose() {
      var _a;
      for (const unsubscribe of subscriptions) {
        if (typeof unsubscribe === "function") unsubscribe();
      }
      (_a = engine.dispose) == null ? void 0 : _a.call(engine);
    },
    work() {
      return { computes, edgesRead };
    },
    rounds(count) {
      let checksum = 0;
      for (let iteration = 0; iteration < count; iteration++) {
        for (const { writes } of traversal) {
          apply(writes);
          checksum += answer;
        }
      }
      return checksum;
    }
  };
}
const policies = [
  "pico",
  "r3",
  "r3-fused",
  "r3-pinned",
  "r3-pinned-fused",
  "r3-firewall",
  "r3-firewall-fused",
  "r3-pinned-drain",
  "r3-pinned-fused-drain",
  "r3-firewall-drain",
  "r3-firewall-fused-drain",
  "alien",
  "alien-fused",
  "preact",
  "preact-subscribe",
  "preact-fused",
  "reactively",
  "reactively-fused"
];
function selectWindow(trace, length) {
  return { ...trace, steps: trace.steps.slice(0, length + 1) };
}
function checkRoot(graph, trace) {
  function check(step) {
    const actual = graph.read(trace.root);
    if (actual !== step.answer) {
      throw new Error(`Incorrect root size at ${step.revision}: expected ${step.answer}, got ${actual}`);
    }
  }
  check(trace.steps[0]);
  for (let pass = 0; pass < 3; pass++) {
    for (const step of graph.traversal) {
      graph.apply(step.writes);
      check(step);
    }
  }
}
function measure(trace, length, policy, repetitions, checkOnly = false) {
  const selected = selectWindow(trace, length);
  const graph = createWorkload(policy, selected);
  try {
    checkRoot(graph, selected);
    if (checkOnly) return;
    const expectedPerPass = graph.traversal.reduce((sum, step) => sum + step.answer, 0);
    const warmupPasses = 64;
    if (graph.rounds(warmupPasses) !== warmupPasses * expectedPerPass) {
      throw new Error("Incorrect root sizes during warmup");
    }
    const start = performance.now();
    const checksum = graph.rounds(repetitions);
    const elapsed = performance.now() - start;
    if (checksum !== expectedPerPass * repetitions) {
      throw new Error("Incorrect root sizes during timing");
    }
    return { hz: 1e3 * repetitions * graph.traversal.length / elapsed, checksum };
  } finally {
    graph.dispose();
  }
}
const fixtures = [
  () => import("./isograph-CYLYb4Gx.js"),
  () => import("./tanstack-router-Dv-Q-TYX.js"),
  () => import("./ripgrep-BS_NdEts.js"),
  () => import("./serde-BEuule7E.js"),
  () => import("./vue-core-CwA8-mJT.js"),
  () => import("./svelte-DRbkN70-.js")
];
self.onmessage = async ({ data }) => {
  try {
    const { default: fullTrace } = await fixtures[data.size]();
    const trace = selectFiles(fullTrace, data.fileTypes, data.revisions);
    const length = trace.steps.length - 1;
    if (data.kind === "prepare") {
      const types = new Set(data.fileTypes);
      const describe = (step) => ({
        revision: step.revision,
        bytes: step.answer,
        files: summarizeExtensions(step.filesByExtension, types)
      });
      const changes = trace.steps.slice(1).filter((step) => step.writes.length).length;
      const eligible = [];
      if (changes) {
        for (const policy of policies) {
          try {
            measure(trace, length, policy, 0, true);
            eligible.push(policy);
          } catch (error) {
            if (!error.message.startsWith("Incorrect root size at ")) throw error;
          }
        }
      }
      self.postMessage({
        kind: "prepared",
        eligible,
        changes,
        length,
        url: trace.url,
        first: describe(trace.steps[0]),
        last: describe(trace.steps.at(-1))
      });
    } else {
      const result = measure(trace, length, data.policy, 384);
      self.postMessage({ kind: "result", result });
    }
  } catch (error) {
    self.postMessage({ kind: "error", message: error.message ?? String(error) });
  }
};
