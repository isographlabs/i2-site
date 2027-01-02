var __defProp = Object.defineProperty;
var __typeError = (msg) => {
  throw TypeError(msg);
};
var __defNormalProp = (obj, key, value2) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value: value2 }) : obj[key] = value2;
var __publicField = (obj, key, value2) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value2);
var __accessCheck = (obj, member, msg) => member.has(obj) || __typeError("Cannot " + msg);
var __privateGet = (obj, member, getter) => (__accessCheck(obj, member, "read from private field"), getter ? getter.call(obj) : member.get(obj));
var __privateAdd = (obj, member, value2) => member.has(obj) ? __typeError("Cannot add the same private member more than once") : member instanceof WeakSet ? member.add(obj) : member.set(obj, value2);
var __privateSet = (obj, member, value2, setter) => (__accessCheck(obj, member, "write to private field"), setter ? setter.call(obj, value2) : member.set(obj, value2), value2);
var __privateMethod = (obj, member, method) => (__accessCheck(obj, member, "access private method"), method);
var _commit_callbacks, _discard_callbacks, _pending, _blocking_pending, _deferred, _dirty_effects, _maybe_dirty_effects, _skipped_branches, _decrement_queued, _Batch_instances, traverse_effect_tree_fn, defer_effects_fn, commit_fn, _value;
function storeSourceValueAndFindDependentsToMark(source2, value2) {
  source2.value = value2;
  if (source2.dependentsStatus === 1) return;
  source2.dependentsStatus = 1;
  return source2.firstDependent;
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
    const stop2 = marked.firstKnownMarkedDependentEdge;
    if (dependentEdge !== stop2) {
      marked.firstKnownMarkedDependentEdge = dependentEdge;
      while (dependentEdge !== stop2) {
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
    const value2 = node.value;
    let retain = node.firstRetain;
    while (retain !== void 0) {
      if (retain.onChange !== void 0) retain.onChange(value2);
      retain = retain.nextRetain;
    }
  }
  changedCount = 0;
}
function computeInitialDerivedValue(node) {
  const value2 = node.computation(node, void 0);
  node.status = 3;
  node.value = value2;
  return value2;
}
function recomputeValueAndMarkDependents(node) {
  const previous = node.value;
  const value2 = rerunComputationAndUpdateDependencies(node, previous);
  if (value2 === previous) return previous;
  node.value = value2;
  markMaybeDirtyDependentsDirty(node.firstDependent);
  return value2;
}
function rerunComputationAndUpdateDependencies(node, previous) {
  node.lastSourceDependency = void 0;
  node.lastDerivedDependency = void 0;
  const value2 = node.computation(node, previous);
  unlinkUnreadDependencies(node);
  node.status = 3;
  return value2;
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
  const value2 = rerunComputationAndUpdateDependencies(node, previous);
  if (value2 === previous) return 1;
  node.value = value2;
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
function createSourceNode(value2) {
  return {
    value: value2,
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
function writeSource(source2, value2) {
  if (pendingCount !== CLOSED_BATCH) {
    const pending = source2;
    const status = pending.dependentsStatus;
    let index;
    if (status <= 1) {
      index = pendingCount++;
      pending.dependentsStatus = (index + 1) * 2 + status;
      sources[index] = pending;
    } else index = Math.floor(status / 2) - 1;
    values[index] = value2;
    return;
  }
  const firstDependentToMark = storeSourceValueAndFindDependentsToMark(source2, value2);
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
    const source2 = sources[index];
    const value2 = values[index];
    sources[index] = void 0;
    values[index] = void 0;
    source2.dependentsStatus = (source2.dependentsStatus & 1) === 0 ? 0 : 1;
    const edge = storeSourceValueAndFindDependentsToMark(source2, value2);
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
function readSource(callingNode, source2) {
  const mutableCallingNode = callingNode;
  const mutableSource = source2;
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
  return source2.value;
}
function readDerived(callingNode, node) {
  const mutableCallingNode = callingNode;
  const mutableNode = node;
  const value2 = getCurrentDerivedValue(mutableNode);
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
  return value2;
}
function readDerivedOutsideComputation(node) {
  const mutableNode = node;
  const value2 = getCurrentDerivedValue(mutableNode);
  if (mutableNode.firstRetain === void 0 && mutableNode.firstDependent === void 0) addToCleanupQueue(mutableNode);
  scheduleCleanupIfNotFlushing();
  return value2;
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
function createReactiveSystem$1({ update, notify, unwatched: unwatched2 }) {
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
let batchDepth$1 = 0;
let notifyIndex = 0;
let queuedLength = 0;
let activeSub$1;
const queued = [];
const { link: link$2, unlink, propagate, checkDirty, shallowPropagate } = createReactiveSystem$1({
  update(node) {
    if (node.depsTail !== void 0) {
      return updateComputed(node);
    } else {
      return updateSignal(node);
    }
  },
  notify(effect3) {
    var _a;
    let insertIndex = queuedLength;
    let firstInsertedIndex = insertIndex;
    do {
      queued[insertIndex++] = effect3;
      effect3.flags &= -3;
      effect3 = (_a = effect3.subs) == null ? void 0 : _a.sub;
      if (effect3 === void 0 || !(effect3.flags & 2)) {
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
  const prevSub = activeSub$1;
  activeSub$1 = sub;
  return prevSub;
}
function startBatch$2() {
  ++batchDepth$1;
}
function endBatch$2() {
  if (!--batchDepth$1) {
    flush$1();
  }
}
function signal$4(initialValue) {
  return signalOper.bind({
    currentValue: initialValue,
    pendingValue: initialValue,
    subs: void 0,
    subsTail: void 0,
    flags: 1
  });
}
function computed$6(getter) {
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
function effect$2(fn) {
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
    link$2(e2, prevSub, 0);
  }
  try {
    e2.fn();
  } finally {
    activeSub$1 = prevSub;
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
    activeSub$1 = prevSub;
    c2.flags &= -5;
    purgeDeps(c2);
  }
}
function updateSignal(s2) {
  s2.flags = 1;
  return s2.currentValue !== (s2.currentValue = s2.pendingValue);
}
function run$2(e2) {
  const flags = e2.flags;
  if (flags & 16 || flags & 32 && checkDirty(e2.deps, e2)) {
    ++cycle;
    e2.depsTail = void 0;
    e2.flags = 2 | 4;
    const prevSub = setActiveSub(e2);
    try {
      e2.fn();
    } finally {
      activeSub$1 = prevSub;
      e2.flags &= -5;
      purgeDeps(e2);
    }
  } else {
    e2.flags = 2;
  }
}
function flush$1() {
  try {
    while (notifyIndex < queuedLength) {
      const effect3 = queued[notifyIndex];
      queued[notifyIndex++] = void 0;
      run$2(effect3);
    }
  } finally {
    while (notifyIndex < queuedLength) {
      const effect3 = queued[notifyIndex];
      queued[notifyIndex++] = void 0;
      effect3.flags |= 2 | 8;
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
      activeSub$1 = prevSub;
      this.flags &= -5;
    }
  }
  const sub = activeSub$1;
  if (sub !== void 0) {
    link$2(this, sub, cycle);
  }
  return this.value;
}
function signalOper(...value2) {
  var _a;
  if (value2.length) {
    if (this.pendingValue !== (this.pendingValue = value2[0])) {
      this.flags = 1 | 16;
      const subs = this.subs;
      if (subs !== void 0) {
        propagate(subs);
        if (!batchDepth$1) {
          flush$1();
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
    let sub = activeSub$1;
    while (sub !== void 0) {
      if (sub.flags & (1 | 2)) {
        link$2(this, sub, cycle);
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
    while (void 0 !== h$1) {
      var n2 = h$1;
      h$1 = void 0;
      v$1++;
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
    v$1 = 0;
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
var h$1 = void 0, s = 0, v$1 = 0, u$1 = 0;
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
function d$1(i2, t2) {
  this.v = i2;
  this.i = 0;
  this.n = void 0;
  this.t = void 0;
  this.W = null == t2 ? void 0 : t2.watched;
  this.Z = null == t2 ? void 0 : t2.unwatched;
  this.name = null == t2 ? void 0 : t2.name;
}
d$1.prototype.brand = i;
d$1.prototype.h = function() {
  return true;
};
d$1.prototype.S = function(i2) {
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
d$1.prototype.U = function(i2) {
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
d$1.prototype.subscribe = function(i2) {
  var t2 = this;
  return m$1(function() {
    var n2 = t2.value, o2 = r;
    r = void 0;
    try {
      i2(n2);
    } finally {
      r = o2;
    }
  }, { name: "sub" });
};
d$1.prototype.valueOf = function() {
  return this.value;
};
d$1.prototype.toString = function() {
  return this.value + "";
};
d$1.prototype.toJSON = function() {
  return this.value;
};
d$1.prototype.peek = function() {
  var i2 = r;
  r = void 0;
  try {
    return this.value;
  } finally {
    r = i2;
  }
};
Object.defineProperty(d$1.prototype, "value", { get: function() {
  var i2 = e(this);
  if (void 0 !== i2) i2.i = this.i;
  return this.v;
}, set: function(i2) {
  if (i2 !== this.v) {
    if (v$1 > 100) throw new Error("Cycle detected");
    this.v = i2;
    this.i++;
    u$1++;
    s++;
    try {
      for (var n2 = this.t; void 0 !== n2; n2 = n2.x) n2.t.N();
    } finally {
      t();
    }
  }
} });
function c(i2, t2) {
  return new d$1(i2, t2);
}
function a(i2) {
  for (var t2 = i2.s; void 0 !== t2; t2 = t2.n) if (t2.S.i !== t2.i || !t2.S.h() || t2.S.i !== t2.i) return true;
  return false;
}
function l$1(i2) {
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
  d$1.call(this, void 0);
  this.x = i2;
  this.s = void 0;
  this.g = u$1 - 1;
  this.f = 4;
  this.W = null == t2 ? void 0 : t2.watched;
  this.Z = null == t2 ? void 0 : t2.unwatched;
  this.name = null == t2 ? void 0 : t2.name;
}
w.prototype = new d$1();
w.prototype.h = function() {
  this.f &= -3;
  if (1 & this.f) return false;
  if (32 == (36 & this.f)) return true;
  this.f &= -5;
  if (this.g === u$1) return true;
  this.g = u$1;
  this.f |= 1;
  if (this.i > 0 && !a(this)) {
    this.f &= -2;
    return true;
  }
  var i2 = r;
  try {
    l$1(this);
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
  d$1.prototype.S.call(this, i2);
};
w.prototype.U = function(i2) {
  if (void 0 !== this.t) {
    d$1.prototype.U.call(this, i2);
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
function b$1(i2, t2) {
  return new w(i2, t2);
}
function _$1(i2) {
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
      p$1(i2);
      throw t2;
    } finally {
      r = o2;
      t();
    }
  }
}
function p$1(i2) {
  for (var t2 = i2.s; void 0 !== t2; t2 = t2.n) t2.S.U(t2);
  i2.x = void 0;
  i2.s = void 0;
  _$1(i2);
}
function g$1(i2) {
  if (r !== this) throw new Error("Out-of-order effect");
  y(this);
  r = i2;
  this.f &= -2;
  if (8 & this.f) p$1(this);
  t();
}
function S$2(i2, t2) {
  this.x = i2;
  this.u = void 0;
  this.s = void 0;
  this.o = void 0;
  this.f = 32;
  this.name = null == t2 ? void 0 : t2.name;
}
S$2.prototype.c = function() {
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
S$2.prototype.S = function() {
  if (1 & this.f) throw new Error("Cycle detected");
  this.f |= 1;
  this.f &= -9;
  _$1(this);
  l$1(this);
  s++;
  var i2 = r;
  r = this;
  return g$1.bind(this, i2);
};
S$2.prototype.N = function() {
  if (!(2 & this.f)) {
    this.f |= 2;
    this.o = h$1;
    h$1 = this;
  }
};
S$2.prototype.d = function() {
  this.f |= 8;
  if (!(1 & this.f)) p$1(this);
};
S$2.prototype.dispose = function() {
  this.d();
};
function m$1(i2, t2) {
  var n2 = new S$2(i2, t2);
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
let markedHeap = false;
let context$1 = null;
let minDirty = 0;
let maxDirty = 0;
const dirtyHeap = new Array(2e3);
function insertIntoHeap$1(n2) {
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
function deleteFromHeap$1(n2) {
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
function computed$5(fn) {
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
  if (context$1) {
    if (context$1.depsTail === null) {
      self2.height = context$1.height;
      recompute$1(self2, false);
    } else {
      self2.height = context$1.height + 1;
      insertIntoHeap$1(self2);
    }
    link$1(self2, context$1);
  } else {
    recompute$1(self2, false);
  }
  return self2;
}
function signal$3(v2, firewall = null) {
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
function recompute$1(el, del) {
  if (del) {
    deleteFromHeap$1(el);
  } else {
    el.nextHeap = void 0;
    el.prevHeap = el;
  }
  runDisposal$1(el);
  const oldcontext = context$1;
  context$1 = el;
  el.depsTail = null;
  el.flags = 4;
  const value2 = el.fn();
  el.flags = 0;
  context$1 = oldcontext;
  const depsTail = el.depsTail;
  let toRemove = depsTail !== null ? depsTail.nextDep : el.deps;
  if (toRemove !== null) {
    do {
      toRemove = unlinkSubs$1(toRemove);
    } while (toRemove !== null);
    if (depsTail !== null) {
      depsTail.nextDep = null;
    } else {
      el.deps = null;
    }
  }
  if (value2 !== el.value) {
    el.value = value2;
    for (let s2 = el.subs; s2 !== null; s2 = s2.nextSub) {
      const o2 = s2.sub;
      const flags = o2.flags;
      if (flags & 1) {
        o2.flags = flags | 2;
      }
      insertIntoHeap$1(o2);
    }
  }
}
function updateIfNecessary$1(el) {
  if (el.flags & 1) {
    for (let d2 = el.deps; d2; d2 = d2.nextDep) {
      const dep = d2.dep;
      if ("fn" in dep) {
        updateIfNecessary$1(dep);
      }
      if (el.flags & 2) {
        break;
      }
    }
  }
  if (el.flags & 2) {
    recompute$1(el, true);
  }
  el.flags = 0;
}
function unlinkSubs$1(link2) {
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
  deleteFromHeap$1(el);
  let dep = el.deps;
  while (dep !== null) {
    dep = unlinkSubs$1(dep);
  }
  el.deps = null;
  runDisposal$1(el);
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
  if (prevSub !== null && prevSub.sub === sub && (!isRecomputing || isValidLink$2(prevSub, sub))) {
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
function isValidLink$2(checkLink, sub) {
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
function read$1(el) {
  if (context$1) {
    link$1(el, context$1);
    const owner = "owner" in el ? el.owner : el;
    if ("fn" in owner) {
      const height = owner.height;
      if (height >= context$1.height) {
        context$1.height = height + 1;
      }
      if (height >= minDirty || owner.flags & (2 | 1)) {
        markHeap$1();
        updateIfNecessary$1(owner);
      }
    }
  }
  return el.value;
}
function setSignal$1(el, v2) {
  if (el.value === v2) return;
  el.value = v2;
  for (let link2 = el.subs; link2 !== null; link2 = link2.nextSub) {
    markedHeap = false;
    insertIntoHeap$1(link2.sub);
  }
}
function markNode$1(el, newState = 2) {
  const flags = el.flags;
  if ((flags & (1 | 2)) >= newState) return;
  el.flags = flags | newState;
  for (let link2 = el.subs; link2 !== null; link2 = link2.nextSub) {
    markNode$1(
      link2.sub,
      1
      /* Check */
    );
  }
  if (el.child !== null) {
    for (let child = el.child; child !== null; child = child.nextChild) {
      for (let link2 = child.subs; link2 !== null; link2 = link2.nextSub) {
        markNode$1(
          link2.sub,
          1
          /* Check */
        );
      }
    }
  }
}
function markHeap$1() {
  if (markedHeap) return;
  markedHeap = true;
  for (let i2 = 0; i2 <= maxDirty; i2++) {
    for (let el = dirtyHeap[i2]; el !== void 0; el = el.nextHeap) {
      markNode$1(el);
    }
  }
}
function stabilize$1() {
  for (minDirty = 0; minDirty <= maxDirty; minDirty++) {
    let el = dirtyHeap[minDirty];
    dirtyHeap[minDirty] = void 0;
    while (el !== void 0) {
      const next = el.nextHeap;
      recompute$1(el, false);
      el = next;
    }
  }
}
function runDisposal$1(node) {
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
const equal = (a2, b2) => Object.is(a2, b2) && (!a2 || typeof a2 !== "object") && typeof a2 !== "function";
const subscribersQueue = [];
let willProcessQueue = false;
const batch$3 = (fn) => {
  const needsProcessQueue = !willProcessQueue;
  willProcessQueue = true;
  let success = true;
  let res;
  let error;
  try {
    res = fn();
  } finally {
    if (needsProcessQueue) {
      while (subscribersQueue.length > 0) {
        const consumer = subscribersQueue.shift();
        try {
          consumer.notify();
        } catch (e2) {
          if (success) {
            success = false;
            error = e2;
          }
        }
      }
      willProcessQueue = false;
    }
  }
  if (success) {
    return res;
  }
  throw error;
};
const updateLinkProducerValue = (link2) => {
  try {
    link2.skipMarkDirty = true;
    link2.producer.updateValue();
    if (link2.producer.flags & 16) {
      throw new Error("assert failed: store still dirty after updating it");
    }
  } finally {
    link2.skipMarkDirty = false;
  }
};
const noop$6 = () => {
};
const bind = (object2, fnName) => {
  const fn = object2 ? object2[fnName] : null;
  return typeof fn === "function" ? fn.bind(object2) : noop$6;
};
const noopSubscriber = {
  next: noop$6,
  pause: noop$6,
  resume: noop$6
};
const toSubscriberObject = (subscriber) => ({
  next: typeof subscriber === "function" ? subscriber.bind(null) : bind(subscriber, "next"),
  pause: bind(subscriber, "pause"),
  resume: bind(subscriber, "resume")
});
class SubscribeConsumer {
  constructor(producer, subscriber) {
    this.dirtyCount = 1;
    this.subscriber = toSubscriberObject(subscriber);
    this.link = producer.registerConsumer(producer.newLink(this));
    this.notify(true);
  }
  unsubscribe() {
    if (this.subscriber !== noopSubscriber) {
      this.subscriber = noopSubscriber;
      this.link.producer.unregisterConsumer(this.link);
    }
  }
  markDirty() {
    this.dirtyCount++;
    subscribersQueue.push(this);
    if (this.dirtyCount === 1) {
      this.subscriber.pause();
    }
  }
  notify(first = false) {
    this.dirtyCount--;
    if (this.dirtyCount === 0 && this.subscriber !== noopSubscriber) {
      const link2 = this.link;
      const producer = link2.producer;
      updateLinkProducerValue(link2);
      if (producer.isLinkUpToDate(link2) && !first) {
        this.subscriber.resume();
      } else {
        const value2 = producer.updateLink(link2);
        this.subscriber.next(value2);
      }
    }
  }
}
let activeConsumer$1 = null;
const setActiveConsumer$1 = (consumer) => {
  const prevConsumer = activeConsumer$1;
  activeConsumer$1 = consumer;
  return prevConsumer;
};
const untrack$2 = (fn) => {
  let output;
  const prevActiveConsumer = setActiveConsumer$1(null);
  try {
    output = fn();
  } finally {
    setActiveConsumer$1(prevActiveConsumer);
  }
  return output;
};
let notificationPhase = false;
const checkNotInNotificationPhase = () => {
  if (notificationPhase) {
    throw new Error("Reading or writing a signal is forbidden during the notification phase.");
  }
};
let epoch$1 = 0;
class RawStoreWritable {
  constructor(value2) {
    this.value = value2;
    this.flags = 0;
    this.version = 0;
    this.equalFn = equal;
    this.equalCache = null;
    this.consumerLinks = [];
  }
  newLink(consumer) {
    return {
      version: -1,
      value: void 0,
      producer: this,
      indexInProducer: 0,
      consumer,
      skipMarkDirty: false
    };
  }
  isLinkUpToDate(link2) {
    if (link2.version === this.version) {
      return true;
    }
    if (link2.version === this.version - 1 || link2.version < 0) {
      return false;
    }
    let equalCache = this.equalCache;
    if (!equalCache) {
      equalCache = {};
      this.equalCache = equalCache;
    }
    let res = equalCache[link2.version];
    if (res === void 0) {
      res = this.equal(link2.value, this.value);
      equalCache[link2.version] = res;
    }
    return res;
  }
  updateLink(link2) {
    link2.value = this.value;
    link2.version = this.version;
    return this.readValue();
  }
  registerConsumer(link2) {
    const consumerLinks = this.consumerLinks;
    const indexInProducer = consumerLinks.length;
    link2.indexInProducer = indexInProducer;
    consumerLinks[indexInProducer] = link2;
    return link2;
  }
  unregisterConsumer(link2) {
    const consumerLinks = this.consumerLinks;
    const index = link2.indexInProducer;
    if (consumerLinks[index] !== link2) {
      throw new Error("assert failed: invalid indexInProducer");
    }
    const lastConsumerLink = consumerLinks.pop();
    const isLast = link2 === lastConsumerLink;
    if (!isLast) {
      consumerLinks[index] = lastConsumerLink;
      lastConsumerLink.indexInProducer = index;
    } else if (index === 0) {
      this.checkUnused();
    }
  }
  checkUnused() {
  }
  updateValue() {
  }
  equal(a2, b2) {
    const equalFn2 = this.equalFn;
    return equalFn2(a2, b2);
  }
  increaseEpoch() {
    epoch$1++;
    this.markConsumersDirty();
  }
  set(newValue) {
    checkNotInNotificationPhase();
    const same = this.equal(this.value, newValue);
    if (!same) {
      batch$3(() => {
        this.value = newValue;
        this.version++;
        this.equalCache = null;
        this.increaseEpoch();
      });
    }
  }
  update(updater) {
    this.set(updater(this.value));
  }
  markConsumersDirty() {
    const prevNotificationPhase = notificationPhase;
    notificationPhase = true;
    try {
      const consumerLinks = this.consumerLinks;
      for (let i2 = 0, l2 = consumerLinks.length; i2 < l2; i2++) {
        const link2 = consumerLinks[i2];
        if (link2.skipMarkDirty)
          continue;
        link2.consumer.markDirty();
      }
    } finally {
      notificationPhase = prevNotificationPhase;
    }
  }
  get() {
    checkNotInNotificationPhase();
    return activeConsumer$1 ? activeConsumer$1.addProducer(this) : this.readValue();
  }
  readValue() {
    return this.value;
  }
  subscribe(subscriber) {
    checkNotInNotificationPhase();
    const subscription = new SubscribeConsumer(this, subscriber);
    const unsubscriber = () => subscription.unsubscribe();
    unsubscriber.unsubscribe = unsubscriber;
    return unsubscriber;
  }
}
let flushUnusedQueue = null;
let inFlushUnused = false;
const flushUnused = () => {
  if (inFlushUnused) {
    throw new Error("assert failed: recursive flushUnused call");
  }
  inFlushUnused = true;
  try {
    const queue = flushUnusedQueue;
    if (queue) {
      flushUnusedQueue = null;
      for (let i2 = 0, l2 = queue.length; i2 < l2; i2++) {
        const producer = queue[i2];
        producer.flags &= ~4;
        producer.checkUnused();
      }
    }
  } finally {
    inFlushUnused = false;
  }
};
class RawStoreTrackingUsage extends RawStoreWritable {
  constructor() {
    super(...arguments);
    this.extraUsages = 0;
  }
  updateValue() {
    const flags = this.flags;
    if (!(flags & 2)) {
      if (!this.extraUsages && !this.consumerLinks.length) {
        throw new Error("assert failed: untracked producer usage");
      }
      this.flags |= 2;
      untrack$2(() => this.startUse());
    }
  }
  checkUnused() {
    const flags = this.flags;
    if (flags & 2 && !this.extraUsages && !this.consumerLinks.length) {
      if (inFlushUnused || flags & 1) {
        this.flags &= -3;
        untrack$2(() => this.endUse());
      } else if (!(flags & 4)) {
        this.flags |= 4;
        if (!flushUnusedQueue) {
          flushUnusedQueue = [];
          queueMicrotask(flushUnused);
        }
        flushUnusedQueue.push(this);
      }
    }
  }
  get() {
    checkNotInNotificationPhase();
    if (activeConsumer$1) {
      return activeConsumer$1.addProducer(this);
    } else {
      this.extraUsages++;
      try {
        this.updateValue();
        if (this.flags & 16) {
          throw new Error("assert failed: store still dirty after updating it");
        }
        return this.readValue();
      } finally {
        const extraUsages = --this.extraUsages;
        if (extraUsages === 0) {
          this.checkUnused();
        }
      }
    }
  }
}
const noopUnsubscribe = () => {
};
noopUnsubscribe.unsubscribe = noopUnsubscribe;
const normalizeUnsubscribe = (unsubscribe) => {
  if (!unsubscribe) {
    return noopUnsubscribe;
  }
  if (unsubscribe.unsubscribe === unsubscribe) {
    return unsubscribe;
  }
  const res = typeof unsubscribe === "function" ? () => unsubscribe() : () => unsubscribe.unsubscribe();
  res.unsubscribe = res;
  return res;
};
const symbolObservable = typeof Symbol === "function" && Symbol.observable || "@@observable";
const returnThis = function() {
  return this;
};
const rawStoreSymbol = Symbol();
const exposeRawStore = (rawStore, extraProp) => {
  const get4 = rawStore.get.bind(rawStore);
  get4.get = get4;
  get4.subscribe = rawStore.subscribe.bind(rawStore);
  get4[symbolObservable] = returnThis;
  get4[rawStoreSymbol] = rawStore;
  return get4;
};
const MAX_CHANGE_RECOMPUTES = 1e3;
const COMPUTED_UNSET = Symbol("UNSET");
const COMPUTED_ERRORED = Symbol("ERRORED");
const isComputedSpecialValue = (value2) => value2 === COMPUTED_UNSET || value2 === COMPUTED_ERRORED;
class RawStoreComputedOrDerived extends RawStoreTrackingUsage {
  constructor() {
    super(...arguments);
    this.flags = 16;
  }
  equal(a2, b2) {
    if (isComputedSpecialValue(a2) || isComputedSpecialValue(b2)) {
      return false;
    }
    return super.equal(a2, b2);
  }
  markDirty() {
    if (!(this.flags & 16)) {
      this.flags |= 16;
      this.markConsumersDirty();
    }
  }
  readValue() {
    const value2 = this.value;
    if (value2 === COMPUTED_ERRORED) {
      throw this.error;
    }
    if (value2 === COMPUTED_UNSET) {
      throw new Error("assert failed: computed value is not set");
    }
    return value2;
  }
  updateValue() {
    if (this.flags & 8) {
      throw new Error("recursive computed");
    }
    super.updateValue();
    if (!(this.flags & 16)) {
      return;
    }
    this.flags |= 8;
    const prevActiveConsumer = setActiveConsumer$1(null);
    try {
      let iterations = 0;
      do {
        do {
          iterations++;
          this.flags &= ~16;
          if (this.areProducersUpToDate()) {
            return;
          }
        } while (this.flags & 16 && iterations < MAX_CHANGE_RECOMPUTES);
        this.recompute();
      } while (this.flags & 16 && iterations < MAX_CHANGE_RECOMPUTES);
      if (this.flags & 16) {
        this.flags &= ~16;
        this.error = new Error("reached maximum number of store changes in one shot");
        this.set(COMPUTED_ERRORED);
      }
    } finally {
      setActiveConsumer$1(prevActiveConsumer);
      this.flags &= -9;
    }
  }
}
class RawStoreComputed extends RawStoreComputedOrDerived {
  constructor(computeFn) {
    super(COMPUTED_UNSET);
    this.computeFn = computeFn;
    this.producerIndex = 0;
    this.producerLinks = [];
    this.epoch = -1;
  }
  increaseEpoch() {
  }
  updateValue() {
    const flags = this.flags;
    if (flags & 2 && this.epoch === epoch$1) {
      return;
    }
    super.updateValue();
    this.epoch = epoch$1;
  }
  get() {
    if (!activeConsumer$1 && !notificationPhase && this.epoch === epoch$1 && (!(this.flags & 1) || this.flags & 2)) {
      return this.readValue();
    }
    return super.get();
  }
  addProducer(producer) {
    const producerLinks = this.producerLinks;
    const producerIndex = this.producerIndex;
    let link2 = producerLinks[producerIndex];
    if ((link2 == null ? void 0 : link2.producer) !== producer) {
      if (link2) {
        producerLinks.push(link2);
      }
      link2 = producer.registerConsumer(producer.newLink(this));
    }
    producerLinks[producerIndex] = link2;
    this.producerIndex = producerIndex + 1;
    updateLinkProducerValue(link2);
    if (producer.flags & 1) {
      this.flags |= 1;
    }
    return producer.updateLink(link2);
  }
  startUse() {
    const producerLinks = this.producerLinks;
    for (let i2 = 0, l2 = producerLinks.length; i2 < l2; i2++) {
      const link2 = producerLinks[i2];
      link2.producer.registerConsumer(link2);
    }
    this.flags |= 16;
  }
  endUse() {
    const producerLinks = this.producerLinks;
    for (let i2 = 0, l2 = producerLinks.length; i2 < l2; i2++) {
      const link2 = producerLinks[i2];
      link2.producer.unregisterConsumer(link2);
    }
  }
  areProducersUpToDate() {
    if (this.value === COMPUTED_UNSET) {
      return false;
    }
    const producerLinks = this.producerLinks;
    for (let i2 = 0, l2 = producerLinks.length; i2 < l2; i2++) {
      const link2 = producerLinks[i2];
      const producer = link2.producer;
      updateLinkProducerValue(link2);
      if (!producer.isLinkUpToDate(link2)) {
        return false;
      }
    }
    return true;
  }
  recompute() {
    let value2;
    const prevActiveConsumer = setActiveConsumer$1(this);
    try {
      this.producerIndex = 0;
      this.flags &= ~1;
      const computeFn = this.computeFn;
      value2 = computeFn();
      this.error = null;
    } catch (error) {
      value2 = COMPUTED_ERRORED;
      this.error = error;
    } finally {
      setActiveConsumer$1(prevActiveConsumer);
    }
    const producerLinks = this.producerLinks;
    const producerIndex = this.producerIndex;
    if (producerIndex < producerLinks.length) {
      for (let i2 = 0, l2 = producerLinks.length - producerIndex; i2 < l2; i2++) {
        const link2 = producerLinks.pop();
        link2.producer.unregisterConsumer(link2);
      }
    }
    this.set(value2);
  }
}
const createOnUseArg = (store) => {
  const setFn = store.set.bind(store);
  setFn.set = setFn;
  setFn.update = store.update.bind(store);
  return setFn;
};
class RawStoreWithOnUse extends RawStoreTrackingUsage {
  constructor(value2, onUseFn) {
    super(value2);
    this.onUseFn = onUseFn;
    this.cleanUpFn = null;
    this.flags = 1;
  }
  startUse() {
    this.cleanUpFn = normalizeUnsubscribe(this.onUseFn());
  }
  endUse() {
    const cleanUpFn = this.cleanUpFn;
    if (cleanUpFn) {
      this.cleanUpFn = null;
      cleanUpFn();
    }
  }
}
const createStoreWithOnUse = (initValue, onUse) => {
  const store = new RawStoreWithOnUse(initValue, () => onUse(setFn));
  const setFn = createOnUseArg(store);
  return store;
};
const applyStoreOptions = (store, options) => {
  if (options) {
    const { equal: equal2, notEqual } = options;
    if (equal2) {
      store.equalFn = equal2;
    } else if (notEqual) {
      store.equalFn = (a2, b2) => !notEqual(a2, b2);
    }
  }
  return store;
};
function writable(value2, options) {
  if (typeof options === "function") {
    options = { onUse: options };
  }
  const onUse = options == null ? void 0 : options.onUse;
  const store = applyStoreOptions(onUse ? createStoreWithOnUse(value2, onUse) : new RawStoreWritable(value2), options);
  const res = exposeRawStore(store);
  res.set = store.set.bind(store);
  res.update = store.update.bind(store);
  return res;
}
function computed$4(fn, options) {
  return exposeRawStore(applyStoreOptions(new RawStoreComputed(fn), options));
}
/**
 * @license Angular v21.1.4
 * (c) 2010-2026 Google LLC. https://angular.dev/
 * License: MIT
 */
let activeConsumer = null;
let inNotificationPhase = false;
let epoch = 1;
const SIGNAL = /* @__PURE__ */ Symbol("SIGNAL");
function setActiveConsumer(consumer) {
  const prev = activeConsumer;
  activeConsumer = consumer;
  return prev;
}
function isInNotificationPhase() {
  return inNotificationPhase;
}
const REACTIVE_NODE = {
  version: 0,
  lastCleanEpoch: 0,
  dirty: false,
  producers: void 0,
  producersTail: void 0,
  consumers: void 0,
  consumersTail: void 0,
  recomputing: false,
  consumerAllowSignalWrites: false,
  consumerIsAlwaysLive: false,
  kind: "unknown",
  producerMustRecompute: () => false,
  producerRecomputeValue: () => {
  },
  consumerMarkedDirty: () => {
  },
  consumerOnSignalRead: () => {
  }
};
function producerAccessed(node) {
  if (inNotificationPhase) {
    throw new Error(typeof ngDevMode !== "undefined" && ngDevMode ? `Assertion error: signal read during notification phase` : "");
  }
  if (activeConsumer === null) {
    return;
  }
  activeConsumer.consumerOnSignalRead(node);
  const prevProducerLink = activeConsumer.producersTail;
  if (prevProducerLink !== void 0 && prevProducerLink.producer === node) {
    return;
  }
  let nextProducerLink = void 0;
  const isRecomputing = activeConsumer.recomputing;
  if (isRecomputing) {
    nextProducerLink = prevProducerLink !== void 0 ? prevProducerLink.nextProducer : activeConsumer.producers;
    if (nextProducerLink !== void 0 && nextProducerLink.producer === node) {
      activeConsumer.producersTail = nextProducerLink;
      nextProducerLink.lastReadVersion = node.version;
      return;
    }
  }
  const prevConsumerLink = node.consumersTail;
  if (prevConsumerLink !== void 0 && prevConsumerLink.consumer === activeConsumer && (!isRecomputing || isValidLink$1(prevConsumerLink, activeConsumer))) {
    return;
  }
  const isLive = consumerIsLive(activeConsumer);
  const newLink = {
    producer: node,
    consumer: activeConsumer,
    nextProducer: nextProducerLink,
    prevConsumer: prevConsumerLink,
    lastReadVersion: node.version,
    nextConsumer: void 0
  };
  activeConsumer.producersTail = newLink;
  if (prevProducerLink !== void 0) {
    prevProducerLink.nextProducer = newLink;
  } else {
    activeConsumer.producers = newLink;
  }
  if (isLive) {
    producerAddLiveConsumer(node, newLink);
  }
}
function producerIncrementEpoch() {
  epoch++;
}
function producerUpdateValueVersion(node) {
  if (consumerIsLive(node) && !node.dirty) {
    return;
  }
  if (!node.dirty && node.lastCleanEpoch === epoch) {
    return;
  }
  if (!node.producerMustRecompute(node) && !consumerPollProducersForChange(node)) {
    producerMarkClean(node);
    return;
  }
  node.producerRecomputeValue(node);
  producerMarkClean(node);
}
function producerNotifyConsumers(node) {
  if (node.consumers === void 0) {
    return;
  }
  const prev = inNotificationPhase;
  inNotificationPhase = true;
  try {
    for (let link2 = node.consumers; link2 !== void 0; link2 = link2.nextConsumer) {
      const consumer = link2.consumer;
      if (!consumer.dirty) {
        consumerMarkDirty(consumer);
      }
    }
  } finally {
    inNotificationPhase = prev;
  }
}
function producerUpdatesAllowed() {
  return (activeConsumer == null ? void 0 : activeConsumer.consumerAllowSignalWrites) !== false;
}
function consumerMarkDirty(node) {
  var _a;
  node.dirty = true;
  producerNotifyConsumers(node);
  (_a = node.consumerMarkedDirty) == null ? void 0 : _a.call(node, node);
}
function producerMarkClean(node) {
  node.dirty = false;
  node.lastCleanEpoch = epoch;
}
function consumerBeforeComputation(node) {
  if (node) resetConsumerBeforeComputation(node);
  return setActiveConsumer(node);
}
function resetConsumerBeforeComputation(node) {
  node.producersTail = void 0;
  node.recomputing = true;
}
function consumerAfterComputation(node, prevConsumer) {
  setActiveConsumer(prevConsumer);
  if (node) finalizeConsumerAfterComputation(node);
}
function finalizeConsumerAfterComputation(node) {
  node.recomputing = false;
  const producersTail = node.producersTail;
  let toRemove = producersTail !== void 0 ? producersTail.nextProducer : node.producers;
  if (toRemove !== void 0) {
    if (consumerIsLive(node)) {
      do {
        toRemove = producerRemoveLiveConsumerLink(toRemove);
      } while (toRemove !== void 0);
    }
    if (producersTail !== void 0) {
      producersTail.nextProducer = void 0;
    } else {
      node.producers = void 0;
    }
  }
}
function consumerPollProducersForChange(node) {
  for (let link2 = node.producers; link2 !== void 0; link2 = link2.nextProducer) {
    const producer = link2.producer;
    const seenVersion = link2.lastReadVersion;
    if (seenVersion !== producer.version) {
      return true;
    }
    producerUpdateValueVersion(producer);
    if (seenVersion !== producer.version) {
      return true;
    }
  }
  return false;
}
function consumerDestroy(node) {
  if (consumerIsLive(node)) {
    let link2 = node.producers;
    while (link2 !== void 0) {
      link2 = producerRemoveLiveConsumerLink(link2);
    }
  }
  node.producers = void 0;
  node.producersTail = void 0;
  node.consumers = void 0;
  node.consumersTail = void 0;
}
function producerAddLiveConsumer(node, link2) {
  const consumersTail = node.consumersTail;
  const wasLive = consumerIsLive(node);
  if (consumersTail !== void 0) {
    link2.nextConsumer = consumersTail.nextConsumer;
    consumersTail.nextConsumer = link2;
  } else {
    link2.nextConsumer = void 0;
    node.consumers = link2;
  }
  link2.prevConsumer = consumersTail;
  node.consumersTail = link2;
  if (!wasLive) {
    for (let link3 = node.producers; link3 !== void 0; link3 = link3.nextProducer) {
      producerAddLiveConsumer(link3.producer, link3);
    }
  }
}
function producerRemoveLiveConsumerLink(link2) {
  const producer = link2.producer;
  const nextProducer = link2.nextProducer;
  const nextConsumer = link2.nextConsumer;
  const prevConsumer = link2.prevConsumer;
  link2.nextConsumer = void 0;
  link2.prevConsumer = void 0;
  if (nextConsumer !== void 0) {
    nextConsumer.prevConsumer = prevConsumer;
  } else {
    producer.consumersTail = prevConsumer;
  }
  if (prevConsumer !== void 0) {
    prevConsumer.nextConsumer = nextConsumer;
  } else {
    producer.consumers = nextConsumer;
    if (!consumerIsLive(producer)) {
      let producerLink = producer.producers;
      while (producerLink !== void 0) {
        producerLink = producerRemoveLiveConsumerLink(producerLink);
      }
    }
  }
  return nextProducer;
}
function consumerIsLive(node) {
  return node.consumerIsAlwaysLive || node.consumers !== void 0;
}
function isValidLink$1(checkLink, consumer) {
  const producersTail = consumer.producersTail;
  if (producersTail !== void 0) {
    let link2 = consumer.producers;
    do {
      if (link2 === checkLink) {
        return true;
      }
      if (link2 === producersTail) {
        break;
      }
      link2 = link2.nextProducer;
    } while (link2 !== void 0);
  }
  return false;
}
function defaultEquals(a2, b2) {
  return Object.is(a2, b2);
}
function createComputed$1(computation, equal2) {
  const node = Object.create(COMPUTED_NODE);
  node.computation = computation;
  if (equal2 !== void 0) {
    node.equal = equal2;
  }
  const computed3 = () => {
    producerUpdateValueVersion(node);
    producerAccessed(node);
    if (node.value === ERRORED) {
      throw node.error;
    }
    return node.value;
  };
  computed3[SIGNAL] = node;
  if (typeof ngDevMode !== "undefined" && ngDevMode) {
    const debugName = node.debugName ? " (" + node.debugName + ")" : "";
    computed3.toString = () => `[Computed${debugName}: ${String(node.value)}]`;
  }
  return computed3;
}
const UNSET = /* @__PURE__ */ Symbol("UNSET");
const COMPUTING = /* @__PURE__ */ Symbol("COMPUTING");
const ERRORED = /* @__PURE__ */ Symbol("ERRORED");
const COMPUTED_NODE = /* @__PURE__ */ (() => {
  return {
    ...REACTIVE_NODE,
    value: UNSET,
    dirty: true,
    error: null,
    equal: defaultEquals,
    kind: "computed",
    producerMustRecompute(node) {
      return node.value === UNSET || node.value === COMPUTING;
    },
    producerRecomputeValue(node) {
      if (node.value === COMPUTING) {
        throw new Error(typeof ngDevMode !== "undefined" && ngDevMode ? "Detected cycle in computations." : "");
      }
      const oldValue = node.value;
      node.value = COMPUTING;
      const prevConsumer = consumerBeforeComputation(node);
      let newValue;
      let wasEqual = false;
      try {
        newValue = node.computation();
        setActiveConsumer(null);
        wasEqual = oldValue !== UNSET && oldValue !== ERRORED && newValue !== ERRORED && node.equal(oldValue, newValue);
      } catch (err) {
        newValue = ERRORED;
        node.error = err;
      } finally {
        consumerAfterComputation(node, prevConsumer);
      }
      if (wasEqual) {
        node.value = oldValue;
        return;
      }
      node.value = newValue;
      node.version++;
    }
  };
})();
function defaultThrowError() {
  throw new Error();
}
let throwInvalidWriteToSignalErrorFn = defaultThrowError;
function throwInvalidWriteToSignalError(node) {
  throwInvalidWriteToSignalErrorFn();
}
function createSignal$2(initialValue, equal2) {
  const node = Object.create(SIGNAL_NODE);
  node.value = initialValue;
  if (equal2 !== void 0) {
    node.equal = equal2;
  }
  const getter = () => signalGetFn(node);
  getter[SIGNAL] = node;
  if (typeof ngDevMode !== "undefined" && ngDevMode) {
    const debugName = node.debugName ? " (" + node.debugName + ")" : "";
    getter.toString = () => `[Signal${debugName}: ${String(node.value)}]`;
  }
  const set5 = (newValue) => signalSetFn(node, newValue);
  const update = (updateFn) => signalUpdateFn(node, updateFn);
  return [getter, set5, update];
}
function signalGetFn(node) {
  producerAccessed(node);
  return node.value;
}
function signalSetFn(node, newValue) {
  if (!producerUpdatesAllowed()) {
    throwInvalidWriteToSignalError();
  }
  if (!node.equal(node.value, newValue)) {
    node.value = newValue;
    signalValueChanged(node);
  }
}
function signalUpdateFn(node, updater) {
  if (!producerUpdatesAllowed()) {
    throwInvalidWriteToSignalError();
  }
  signalSetFn(node, updater(node.value));
}
const SIGNAL_NODE = /* @__PURE__ */ (() => {
  return {
    ...REACTIVE_NODE,
    equal: defaultEquals,
    value: void 0,
    kind: "signal"
  };
})();
function signalValueChanged(node) {
  node.version++;
  producerIncrementEpoch();
  producerNotifyConsumers(node);
}
var extendStatics = function(d2, b2) {
  extendStatics = Object.setPrototypeOf || { __proto__: [] } instanceof Array && function(d3, b3) {
    d3.__proto__ = b3;
  } || function(d3, b3) {
    for (var p2 in b3) if (Object.prototype.hasOwnProperty.call(b3, p2)) d3[p2] = b3[p2];
  };
  return extendStatics(d2, b2);
};
function __extends(d2, b2) {
  if (typeof b2 !== "function" && b2 !== null)
    throw new TypeError("Class extends value " + String(b2) + " is not a constructor or null");
  extendStatics(d2, b2);
  function __() {
    this.constructor = d2;
  }
  d2.prototype = b2 === null ? Object.create(b2) : (__.prototype = b2.prototype, new __());
}
function __values(o2) {
  var s2 = typeof Symbol === "function" && Symbol.iterator, m2 = s2 && o2[s2], i2 = 0;
  if (m2) return m2.call(o2);
  if (o2 && typeof o2.length === "number") return {
    next: function() {
      if (o2 && i2 >= o2.length) o2 = void 0;
      return { value: o2 && o2[i2++], done: !o2 };
    }
  };
  throw new TypeError(s2 ? "Object is not iterable." : "Symbol.iterator is not defined.");
}
function __read(o2, n2) {
  var m2 = typeof Symbol === "function" && o2[Symbol.iterator];
  if (!m2) return o2;
  var i2 = m2.call(o2), r2, ar = [], e2;
  try {
    while ((n2 === void 0 || n2-- > 0) && !(r2 = i2.next()).done) ar.push(r2.value);
  } catch (error) {
    e2 = { error };
  } finally {
    try {
      if (r2 && !r2.done && (m2 = i2["return"])) m2.call(i2);
    } finally {
      if (e2) throw e2.error;
    }
  }
  return ar;
}
function __spreadArray(to, from, pack) {
  if (pack || arguments.length === 2) for (var i2 = 0, l2 = from.length, ar; i2 < l2; i2++) {
    if (ar || !(i2 in from)) {
      if (!ar) ar = Array.prototype.slice.call(from, 0, i2);
      ar[i2] = from[i2];
    }
  }
  return to.concat(ar || Array.prototype.slice.call(from));
}
typeof SuppressedError === "function" ? SuppressedError : function(error, suppressed, message) {
  var e2 = new Error(message);
  return e2.name = "SuppressedError", e2.error = error, e2.suppressed = suppressed, e2;
};
function isFunction$3(value2) {
  return typeof value2 === "function";
}
function createErrorClass(createImpl) {
  var _super = function(instance) {
    Error.call(instance);
    instance.stack = new Error().stack;
  };
  var ctorFunc = createImpl(_super);
  ctorFunc.prototype = Object.create(Error.prototype);
  ctorFunc.prototype.constructor = ctorFunc;
  return ctorFunc;
}
var UnsubscriptionError = createErrorClass(function(_super) {
  return function UnsubscriptionErrorImpl(errors) {
    _super(this);
    this.message = errors ? errors.length + " errors occurred during unsubscription:\n" + errors.map(function(err, i2) {
      return i2 + 1 + ") " + err.toString();
    }).join("\n  ") : "";
    this.name = "UnsubscriptionError";
    this.errors = errors;
  };
});
function arrRemove(arr, item) {
  if (arr) {
    var index = arr.indexOf(item);
    0 <= index && arr.splice(index, 1);
  }
}
var Subscription = function() {
  function Subscription2(initialTeardown) {
    this.initialTeardown = initialTeardown;
    this.closed = false;
    this._parentage = null;
    this._finalizers = null;
  }
  Subscription2.prototype.unsubscribe = function() {
    var e_1, _a, e_2, _b;
    var errors;
    if (!this.closed) {
      this.closed = true;
      var _parentage = this._parentage;
      if (_parentage) {
        this._parentage = null;
        if (Array.isArray(_parentage)) {
          try {
            for (var _parentage_1 = __values(_parentage), _parentage_1_1 = _parentage_1.next(); !_parentage_1_1.done; _parentage_1_1 = _parentage_1.next()) {
              var parent_1 = _parentage_1_1.value;
              parent_1.remove(this);
            }
          } catch (e_1_1) {
            e_1 = { error: e_1_1 };
          } finally {
            try {
              if (_parentage_1_1 && !_parentage_1_1.done && (_a = _parentage_1.return)) _a.call(_parentage_1);
            } finally {
              if (e_1) throw e_1.error;
            }
          }
        } else {
          _parentage.remove(this);
        }
      }
      var initialFinalizer = this.initialTeardown;
      if (isFunction$3(initialFinalizer)) {
        try {
          initialFinalizer();
        } catch (e2) {
          errors = e2 instanceof UnsubscriptionError ? e2.errors : [e2];
        }
      }
      var _finalizers = this._finalizers;
      if (_finalizers) {
        this._finalizers = null;
        try {
          for (var _finalizers_1 = __values(_finalizers), _finalizers_1_1 = _finalizers_1.next(); !_finalizers_1_1.done; _finalizers_1_1 = _finalizers_1.next()) {
            var finalizer = _finalizers_1_1.value;
            try {
              execFinalizer(finalizer);
            } catch (err) {
              errors = errors !== null && errors !== void 0 ? errors : [];
              if (err instanceof UnsubscriptionError) {
                errors = __spreadArray(__spreadArray([], __read(errors)), __read(err.errors));
              } else {
                errors.push(err);
              }
            }
          }
        } catch (e_2_1) {
          e_2 = { error: e_2_1 };
        } finally {
          try {
            if (_finalizers_1_1 && !_finalizers_1_1.done && (_b = _finalizers_1.return)) _b.call(_finalizers_1);
          } finally {
            if (e_2) throw e_2.error;
          }
        }
      }
      if (errors) {
        throw new UnsubscriptionError(errors);
      }
    }
  };
  Subscription2.prototype.add = function(teardown) {
    var _a;
    if (teardown && teardown !== this) {
      if (this.closed) {
        execFinalizer(teardown);
      } else {
        if (teardown instanceof Subscription2) {
          if (teardown.closed || teardown._hasParent(this)) {
            return;
          }
          teardown._addParent(this);
        }
        (this._finalizers = (_a = this._finalizers) !== null && _a !== void 0 ? _a : []).push(teardown);
      }
    }
  };
  Subscription2.prototype._hasParent = function(parent) {
    var _parentage = this._parentage;
    return _parentage === parent || Array.isArray(_parentage) && _parentage.includes(parent);
  };
  Subscription2.prototype._addParent = function(parent) {
    var _parentage = this._parentage;
    this._parentage = Array.isArray(_parentage) ? (_parentage.push(parent), _parentage) : _parentage ? [_parentage, parent] : parent;
  };
  Subscription2.prototype._removeParent = function(parent) {
    var _parentage = this._parentage;
    if (_parentage === parent) {
      this._parentage = null;
    } else if (Array.isArray(_parentage)) {
      arrRemove(_parentage, parent);
    }
  };
  Subscription2.prototype.remove = function(teardown) {
    var _finalizers = this._finalizers;
    _finalizers && arrRemove(_finalizers, teardown);
    if (teardown instanceof Subscription2) {
      teardown._removeParent(this);
    }
  };
  Subscription2.EMPTY = function() {
    var empty2 = new Subscription2();
    empty2.closed = true;
    return empty2;
  }();
  return Subscription2;
}();
var EMPTY_SUBSCRIPTION = Subscription.EMPTY;
function isSubscription(value2) {
  return value2 instanceof Subscription || value2 && "closed" in value2 && isFunction$3(value2.remove) && isFunction$3(value2.add) && isFunction$3(value2.unsubscribe);
}
function execFinalizer(finalizer) {
  if (isFunction$3(finalizer)) {
    finalizer();
  } else {
    finalizer.unsubscribe();
  }
}
var config = {
  Promise: void 0
};
var timeoutProvider = {
  setTimeout: function(handler, timeout) {
    var args = [];
    for (var _i = 2; _i < arguments.length; _i++) {
      args[_i - 2] = arguments[_i];
    }
    return setTimeout.apply(void 0, __spreadArray([handler, timeout], __read(args)));
  },
  clearTimeout: function(handle) {
    return clearTimeout(handle);
  },
  delegate: void 0
};
function reportUnhandledError(err) {
  timeoutProvider.setTimeout(function() {
    {
      throw err;
    }
  });
}
function noop$5() {
}
function errorContext(cb) {
  {
    cb();
  }
}
var Subscriber = function(_super) {
  __extends(Subscriber2, _super);
  function Subscriber2(destination) {
    var _this = _super.call(this) || this;
    _this.isStopped = false;
    if (destination) {
      _this.destination = destination;
      if (isSubscription(destination)) {
        destination.add(_this);
      }
    } else {
      _this.destination = EMPTY_OBSERVER;
    }
    return _this;
  }
  Subscriber2.create = function(next, error, complete) {
    return new SafeSubscriber(next, error, complete);
  };
  Subscriber2.prototype.next = function(value2) {
    if (this.isStopped) ;
    else {
      this._next(value2);
    }
  };
  Subscriber2.prototype.error = function(err) {
    if (this.isStopped) ;
    else {
      this.isStopped = true;
      this._error(err);
    }
  };
  Subscriber2.prototype.complete = function() {
    if (this.isStopped) ;
    else {
      this.isStopped = true;
      this._complete();
    }
  };
  Subscriber2.prototype.unsubscribe = function() {
    if (!this.closed) {
      this.isStopped = true;
      _super.prototype.unsubscribe.call(this);
      this.destination = null;
    }
  };
  Subscriber2.prototype._next = function(value2) {
    this.destination.next(value2);
  };
  Subscriber2.prototype._error = function(err) {
    try {
      this.destination.error(err);
    } finally {
      this.unsubscribe();
    }
  };
  Subscriber2.prototype._complete = function() {
    try {
      this.destination.complete();
    } finally {
      this.unsubscribe();
    }
  };
  return Subscriber2;
}(Subscription);
var ConsumerObserver = function() {
  function ConsumerObserver2(partialObserver) {
    this.partialObserver = partialObserver;
  }
  ConsumerObserver2.prototype.next = function(value2) {
    var partialObserver = this.partialObserver;
    if (partialObserver.next) {
      try {
        partialObserver.next(value2);
      } catch (error) {
        handleUnhandledError(error);
      }
    }
  };
  ConsumerObserver2.prototype.error = function(err) {
    var partialObserver = this.partialObserver;
    if (partialObserver.error) {
      try {
        partialObserver.error(err);
      } catch (error) {
        handleUnhandledError(error);
      }
    } else {
      handleUnhandledError(err);
    }
  };
  ConsumerObserver2.prototype.complete = function() {
    var partialObserver = this.partialObserver;
    if (partialObserver.complete) {
      try {
        partialObserver.complete();
      } catch (error) {
        handleUnhandledError(error);
      }
    }
  };
  return ConsumerObserver2;
}();
var SafeSubscriber = function(_super) {
  __extends(SafeSubscriber2, _super);
  function SafeSubscriber2(observerOrNext, error, complete) {
    var _this = _super.call(this) || this;
    var partialObserver;
    if (isFunction$3(observerOrNext) || !observerOrNext) {
      partialObserver = {
        next: observerOrNext !== null && observerOrNext !== void 0 ? observerOrNext : void 0,
        error: error !== null && error !== void 0 ? error : void 0,
        complete: complete !== null && complete !== void 0 ? complete : void 0
      };
    } else {
      {
        partialObserver = observerOrNext;
      }
    }
    _this.destination = new ConsumerObserver(partialObserver);
    return _this;
  }
  return SafeSubscriber2;
}(Subscriber);
function handleUnhandledError(error) {
  {
    reportUnhandledError(error);
  }
}
function defaultErrorHandler(err) {
  throw err;
}
var EMPTY_OBSERVER = {
  closed: true,
  next: noop$5,
  error: defaultErrorHandler,
  complete: noop$5
};
var observable$1 = function() {
  return typeof Symbol === "function" && Symbol.observable || "@@observable";
}();
function identity(x) {
  return x;
}
function pipeFromArray(fns) {
  if (fns.length === 0) {
    return identity;
  }
  if (fns.length === 1) {
    return fns[0];
  }
  return function piped(input) {
    return fns.reduce(function(prev, fn) {
      return fn(prev);
    }, input);
  };
}
var Observable = function() {
  function Observable2(subscribe) {
    if (subscribe) {
      this._subscribe = subscribe;
    }
  }
  Observable2.prototype.lift = function(operator) {
    var observable2 = new Observable2();
    observable2.source = this;
    observable2.operator = operator;
    return observable2;
  };
  Observable2.prototype.subscribe = function(observerOrNext, error, complete) {
    var _this = this;
    var subscriber = isSubscriber(observerOrNext) ? observerOrNext : new SafeSubscriber(observerOrNext, error, complete);
    errorContext(function() {
      var _a = _this, operator = _a.operator, source2 = _a.source;
      subscriber.add(operator ? operator.call(subscriber, source2) : source2 ? _this._subscribe(subscriber) : _this._trySubscribe(subscriber));
    });
    return subscriber;
  };
  Observable2.prototype._trySubscribe = function(sink) {
    try {
      return this._subscribe(sink);
    } catch (err) {
      sink.error(err);
    }
  };
  Observable2.prototype.forEach = function(next, promiseCtor) {
    var _this = this;
    promiseCtor = getPromiseCtor(promiseCtor);
    return new promiseCtor(function(resolve, reject) {
      var subscriber = new SafeSubscriber({
        next: function(value2) {
          try {
            next(value2);
          } catch (err) {
            reject(err);
            subscriber.unsubscribe();
          }
        },
        error: reject,
        complete: resolve
      });
      _this.subscribe(subscriber);
    });
  };
  Observable2.prototype._subscribe = function(subscriber) {
    var _a;
    return (_a = this.source) === null || _a === void 0 ? void 0 : _a.subscribe(subscriber);
  };
  Observable2.prototype[observable$1] = function() {
    return this;
  };
  Observable2.prototype.pipe = function() {
    var operations = [];
    for (var _i = 0; _i < arguments.length; _i++) {
      operations[_i] = arguments[_i];
    }
    return pipeFromArray(operations)(this);
  };
  Observable2.prototype.toPromise = function(promiseCtor) {
    var _this = this;
    promiseCtor = getPromiseCtor(promiseCtor);
    return new promiseCtor(function(resolve, reject) {
      var value2;
      _this.subscribe(function(x) {
        return value2 = x;
      }, function(err) {
        return reject(err);
      }, function() {
        return resolve(value2);
      });
    });
  };
  Observable2.create = function(subscribe) {
    return new Observable2(subscribe);
  };
  return Observable2;
}();
function getPromiseCtor(promiseCtor) {
  var _a;
  return (_a = promiseCtor !== null && promiseCtor !== void 0 ? promiseCtor : config.Promise) !== null && _a !== void 0 ? _a : Promise;
}
function isObserver(value2) {
  return value2 && isFunction$3(value2.next) && isFunction$3(value2.error) && isFunction$3(value2.complete);
}
function isSubscriber(value2) {
  return value2 && value2 instanceof Subscriber || isObserver(value2) && isSubscription(value2);
}
var ObjectUnsubscribedError = createErrorClass(function(_super) {
  return function ObjectUnsubscribedErrorImpl() {
    _super(this);
    this.name = "ObjectUnsubscribedError";
    this.message = "object unsubscribed";
  };
});
var Subject = function(_super) {
  __extends(Subject2, _super);
  function Subject2() {
    var _this = _super.call(this) || this;
    _this.closed = false;
    _this.currentObservers = null;
    _this.observers = [];
    _this.isStopped = false;
    _this.hasError = false;
    _this.thrownError = null;
    return _this;
  }
  Subject2.prototype.lift = function(operator) {
    var subject = new AnonymousSubject(this, this);
    subject.operator = operator;
    return subject;
  };
  Subject2.prototype._throwIfClosed = function() {
    if (this.closed) {
      throw new ObjectUnsubscribedError();
    }
  };
  Subject2.prototype.next = function(value2) {
    var _this = this;
    errorContext(function() {
      var e_1, _a;
      _this._throwIfClosed();
      if (!_this.isStopped) {
        if (!_this.currentObservers) {
          _this.currentObservers = Array.from(_this.observers);
        }
        try {
          for (var _b = __values(_this.currentObservers), _c = _b.next(); !_c.done; _c = _b.next()) {
            var observer = _c.value;
            observer.next(value2);
          }
        } catch (e_1_1) {
          e_1 = { error: e_1_1 };
        } finally {
          try {
            if (_c && !_c.done && (_a = _b.return)) _a.call(_b);
          } finally {
            if (e_1) throw e_1.error;
          }
        }
      }
    });
  };
  Subject2.prototype.error = function(err) {
    var _this = this;
    errorContext(function() {
      _this._throwIfClosed();
      if (!_this.isStopped) {
        _this.hasError = _this.isStopped = true;
        _this.thrownError = err;
        var observers = _this.observers;
        while (observers.length) {
          observers.shift().error(err);
        }
      }
    });
  };
  Subject2.prototype.complete = function() {
    var _this = this;
    errorContext(function() {
      _this._throwIfClosed();
      if (!_this.isStopped) {
        _this.isStopped = true;
        var observers = _this.observers;
        while (observers.length) {
          observers.shift().complete();
        }
      }
    });
  };
  Subject2.prototype.unsubscribe = function() {
    this.isStopped = this.closed = true;
    this.observers = this.currentObservers = null;
  };
  Object.defineProperty(Subject2.prototype, "observed", {
    get: function() {
      var _a;
      return ((_a = this.observers) === null || _a === void 0 ? void 0 : _a.length) > 0;
    },
    enumerable: false,
    configurable: true
  });
  Subject2.prototype._trySubscribe = function(subscriber) {
    this._throwIfClosed();
    return _super.prototype._trySubscribe.call(this, subscriber);
  };
  Subject2.prototype._subscribe = function(subscriber) {
    this._throwIfClosed();
    this._checkFinalizedStatuses(subscriber);
    return this._innerSubscribe(subscriber);
  };
  Subject2.prototype._innerSubscribe = function(subscriber) {
    var _this = this;
    var _a = this, hasError = _a.hasError, isStopped = _a.isStopped, observers = _a.observers;
    if (hasError || isStopped) {
      return EMPTY_SUBSCRIPTION;
    }
    this.currentObservers = null;
    observers.push(subscriber);
    return new Subscription(function() {
      _this.currentObservers = null;
      arrRemove(observers, subscriber);
    });
  };
  Subject2.prototype._checkFinalizedStatuses = function(subscriber) {
    var _a = this, hasError = _a.hasError, thrownError = _a.thrownError, isStopped = _a.isStopped;
    if (hasError) {
      subscriber.error(thrownError);
    } else if (isStopped) {
      subscriber.complete();
    }
  };
  Subject2.prototype.asObservable = function() {
    var observable2 = new Observable();
    observable2.source = this;
    return observable2;
  };
  Subject2.create = function(destination, source2) {
    return new AnonymousSubject(destination, source2);
  };
  return Subject2;
}(Observable);
var AnonymousSubject = function(_super) {
  __extends(AnonymousSubject2, _super);
  function AnonymousSubject2(destination, source2) {
    var _this = _super.call(this) || this;
    _this.destination = destination;
    _this.source = source2;
    return _this;
  }
  AnonymousSubject2.prototype.next = function(value2) {
    var _a, _b;
    (_b = (_a = this.destination) === null || _a === void 0 ? void 0 : _a.next) === null || _b === void 0 ? void 0 : _b.call(_a, value2);
  };
  AnonymousSubject2.prototype.error = function(err) {
    var _a, _b;
    (_b = (_a = this.destination) === null || _a === void 0 ? void 0 : _a.error) === null || _b === void 0 ? void 0 : _b.call(_a, err);
  };
  AnonymousSubject2.prototype.complete = function() {
    var _a, _b;
    (_b = (_a = this.destination) === null || _a === void 0 ? void 0 : _a.complete) === null || _b === void 0 ? void 0 : _b.call(_a);
  };
  AnonymousSubject2.prototype._subscribe = function(subscriber) {
    var _a, _b;
    return (_b = (_a = this.source) === null || _a === void 0 ? void 0 : _a.subscribe(subscriber)) !== null && _b !== void 0 ? _b : EMPTY_SUBSCRIPTION;
  };
  return AnonymousSubject2;
}(Subject);
var BehaviorSubject = function(_super) {
  __extends(BehaviorSubject2, _super);
  function BehaviorSubject2(_value2) {
    var _this = _super.call(this) || this;
    _this._value = _value2;
    return _this;
  }
  Object.defineProperty(BehaviorSubject2.prototype, "value", {
    get: function() {
      return this.getValue();
    },
    enumerable: false,
    configurable: true
  });
  BehaviorSubject2.prototype._subscribe = function(subscriber) {
    var subscription = _super.prototype._subscribe.call(this, subscriber);
    !subscription.closed && subscriber.next(this._value);
    return subscription;
  };
  BehaviorSubject2.prototype.getValue = function() {
    var _a = this, hasError = _a.hasError, thrownError = _a.thrownError, _value2 = _a._value;
    if (hasError) {
      throw thrownError;
    }
    this._throwIfClosed();
    return _value2;
  };
  BehaviorSubject2.prototype.next = function(value2) {
    _super.prototype.next.call(this, this._value = value2);
  };
  return BehaviorSubject2;
}(Subject);
/**
 * @license Angular v21.1.4
 * (c) 2010-2026 Google LLC. https://angular.dev/
 * License: MIT
 */
let _currentInjector = void 0;
function getCurrentInjector() {
  return _currentInjector;
}
function setCurrentInjector(injector) {
  const former = _currentInjector;
  _currentInjector = injector;
  return former;
}
const NOT_FOUND = Symbol("NotFound");
function isNotFound(e2) {
  return e2 === NOT_FOUND || (e2 == null ? void 0 : e2.name) === "ɵNotFound";
}
/**
 * @license Angular v21.1.4
 * (c) 2010-2026 Google LLC. https://angular.dev/
 * License: MIT
 */
const formatter = {
  header: (sig, config2) => {
    if (!isSignal(sig) || (config2 == null ? void 0 : config2.ngSkipFormatting)) return null;
    let value2;
    try {
      value2 = sig();
    } catch (e2) {
      return ["span", `Signal(⚠️ Error)${e2.message ? `: ${e2.message}` : ""}`];
    }
    const kind = "computation" in sig[SIGNAL] ? "Computed" : "Signal";
    const isPrimitive = value2 === null || !Array.isArray(value2) && typeof value2 !== "object";
    return ["span", {}, ["span", {}, `${kind}(`], (() => {
      if (isSignal(value2)) {
        return formatter.header(value2, config2);
      } else if (isPrimitive && value2 !== void 0 && typeof value2 !== "function") {
        return ["object", {
          object: value2
        }];
      } else {
        return prettifyPreview(value2);
      }
    })(), ["span", {}, `)`]];
  },
  hasBody: (sig, config2) => {
    if (!isSignal(sig)) return false;
    try {
      sig();
    } catch {
      return false;
    }
    return !(config2 == null ? void 0 : config2.ngSkipFormatting);
  },
  body: (sig, config2) => {
    const color = "var(--sys-color-primary)";
    return ["div", {
      style: `background: #FFFFFF10; padding-left: 4px; padding-top: 2px; padding-bottom: 2px;`
    }, ["div", {
      style: `color: ${color}`
    }, "Signal value: "], ["div", {
      style: `padding-left: .5rem;`
    }, ["object", {
      object: sig(),
      config: config2
    }]], ["div", {
      style: `color: ${color}`
    }, "Signal function: "], ["div", {
      style: `padding-left: .5rem;`
    }, ["object", {
      object: sig,
      config: {
        ...config2,
        ngSkipFormatting: true
      }
    }]]];
  }
};
function prettifyPreview(value2) {
  if (value2 === null) return "null";
  if (Array.isArray(value2)) return `Array(${value2.length})`;
  if (value2 instanceof Element) return `<${value2.tagName.toLowerCase()}>`;
  if (value2 instanceof URL) return `URL`;
  switch (typeof value2) {
    case "undefined": {
      return "undefined";
    }
    case "function": {
      if ("prototype" in value2) {
        return "class";
      } else {
        return "() => {…}";
      }
    }
    case "object": {
      if (value2.constructor.name === "Object") {
        return "{…}";
      } else {
        return `${value2.constructor.name} {}`;
      }
    }
    default: {
      return ["object", {
        object: value2,
        config: {
          ngSkipFormatting: true
        }
      }];
    }
  }
}
function isSignal(value2) {
  return value2[SIGNAL] !== void 0;
}
function installDevToolsSignalFormatter() {
  globalThis.devtoolsFormatters ?? (globalThis.devtoolsFormatters = []);
  if (!globalThis.devtoolsFormatters.some((f) => f === formatter)) {
    globalThis.devtoolsFormatters.push(formatter);
  }
}
function createWatch(fn, schedule2, allowSignalWrites) {
  const node = Object.create(WATCH_NODE);
  node.fn = fn;
  node.schedule = schedule2;
  const registerOnCleanup = (cleanupFn) => {
    node.cleanupFn = cleanupFn;
  };
  function isWatchNodeDestroyed(node2) {
    return node2.fn === null && node2.schedule === null;
  }
  function destroyWatchNode(node2) {
    if (!isWatchNodeDestroyed(node2)) {
      consumerDestroy(node2);
      node2.cleanupFn();
      node2.fn = null;
      node2.schedule = null;
      node2.cleanupFn = NOOP_CLEANUP_FN;
    }
  }
  const run3 = () => {
    if (node.fn === null) {
      return;
    }
    if (isInNotificationPhase()) {
      throw new Error(typeof ngDevMode !== "undefined" && ngDevMode ? "Schedulers cannot synchronously execute watches while scheduling." : "");
    }
    node.dirty = false;
    if (node.version > 0 && !consumerPollProducersForChange(node)) {
      return;
    }
    node.version++;
    const prevConsumer = consumerBeforeComputation(node);
    try {
      node.cleanupFn();
      node.cleanupFn = NOOP_CLEANUP_FN;
      node.fn(registerOnCleanup);
    } finally {
      consumerAfterComputation(node, prevConsumer);
    }
  };
  node.ref = {
    notify: () => consumerMarkDirty(node),
    run: run3,
    cleanup: () => node.cleanupFn(),
    destroy: () => destroyWatchNode(node),
    [SIGNAL]: node
  };
  return node.ref;
}
const NOOP_CLEANUP_FN = () => {
};
const WATCH_NODE = /* @__PURE__ */ (() => {
  return {
    ...REACTIVE_NODE,
    consumerIsAlwaysLive: true,
    consumerAllowSignalWrites: false,
    consumerMarkedDirty: (node) => {
      if (node.schedule !== null) {
        node.schedule(node.ref);
      }
    },
    cleanupFn: NOOP_CLEANUP_FN
  };
})();
if (typeof ngDevMode === "undefined" || ngDevMode) {
  installDevToolsSignalFormatter();
}
/**
 * @license Angular v21.1.4
 * (c) 2010-2026 Google LLC. https://angular.dev/
 * License: MIT
 */
class Version {
  constructor(full) {
    __publicField(this, "full");
    __publicField(this, "major");
    __publicField(this, "minor");
    __publicField(this, "patch");
    this.full = full;
    const parts = full.split(".");
    this.major = parts[0];
    this.minor = parts[1];
    this.patch = parts.slice(2).join(".");
  }
}
const VERSION = /* @__PURE__ */ new Version("21.1.4");
const DOC_PAGE_BASE_URL = (() => {
  const full = VERSION.full;
  const isPreRelease = full.includes("-next") || full.includes("-rc") || full === "0.0.0-PLACEHOLDER";
  const prefix = isPreRelease ? "next" : `v${VERSION.major}`;
  return `https://${prefix}.angular.dev`;
})();
const ERROR_DETAILS_PAGE_BASE_URL = (() => {
  return `${DOC_PAGE_BASE_URL}/errors`;
})();
class RuntimeError extends Error {
  constructor(code, message) {
    super(formatRuntimeError(code, message));
    __publicField(this, "code");
    this.code = code;
  }
}
function formatRuntimeErrorCode(code) {
  return `NG0${Math.abs(code)}`;
}
function formatRuntimeError(code, message) {
  const fullCode = formatRuntimeErrorCode(code);
  let errorMessage = `${fullCode}${message ? ": " + message : ""}`;
  if (ngDevMode && code < 0) {
    const addPeriodSeparator = !errorMessage.match(/[.,;!?\n]$/);
    const separator = addPeriodSeparator ? "." : "";
    errorMessage = `${errorMessage}${separator} Find more at ${ERROR_DETAILS_PAGE_BASE_URL}/${fullCode}`;
  }
  return errorMessage;
}
const _global = globalThis;
function ngDevModeResetPerfCounters() {
  const locationString = typeof location !== "undefined" ? location.toString() : "";
  const newCounters = {
    hydratedNodes: 0,
    hydratedComponents: 0,
    dehydratedViewsRemoved: 0,
    dehydratedViewsCleanupRuns: 0,
    componentsSkippedHydration: 0,
    deferBlocksWithIncrementalHydration: 0
  };
  const allowNgDevModeTrue = locationString.indexOf("ngDevMode=false") === -1;
  if (!allowNgDevModeTrue) {
    _global["ngDevMode"] = false;
  } else {
    if (typeof _global["ngDevMode"] !== "object") {
      _global["ngDevMode"] = {};
    }
    Object.assign(_global["ngDevMode"], newCounters);
  }
  return newCounters;
}
function initNgDevMode() {
  if (typeof ngDevMode === "undefined" || ngDevMode) {
    if (typeof ngDevMode !== "object" || Object.keys(ngDevMode).length === 0) {
      ngDevModeResetPerfCounters();
    }
    return typeof ngDevMode !== "undefined" && !!ngDevMode;
  }
  return false;
}
function getClosureSafeProperty(objWithPropertyToExtract) {
  for (let key in objWithPropertyToExtract) {
    if (objWithPropertyToExtract[key] === getClosureSafeProperty) {
      return key;
    }
  }
  throw Error(typeof ngDevMode !== "undefined" && ngDevMode ? "Could not find renamed property on target object." : "");
}
function stringify(token) {
  if (typeof token === "string") {
    return token;
  }
  if (Array.isArray(token)) {
    return `[${token.map(stringify).join(", ")}]`;
  }
  if (token == null) {
    return "" + token;
  }
  const name = token.overriddenName || token.name;
  if (name) {
    return `${name}`;
  }
  const result = token.toString();
  if (result == null) {
    return "" + result;
  }
  const newLineIndex = result.indexOf("\n");
  return newLineIndex >= 0 ? result.slice(0, newLineIndex) : result;
}
const __forward_ref__ = getClosureSafeProperty({
  __forward_ref__: getClosureSafeProperty
});
function forwardRef(forwardRefFn) {
  forwardRefFn.__forward_ref__ = forwardRef;
  forwardRefFn.toString = function() {
    return stringify(this());
  };
  return forwardRefFn;
}
function resolveForwardRef(type) {
  return isForwardRef(type) ? type() : type;
}
function isForwardRef(fn) {
  return typeof fn === "function" && fn.hasOwnProperty(__forward_ref__) && fn.__forward_ref__ === forwardRef;
}
function assertLessThan(actual, expected, msg) {
  if (!(actual < expected)) {
    throwError(msg, actual, expected, "<");
  }
}
function assertDefined(actual, msg) {
  if (actual == null) {
    throwError(msg, actual, null, "!=");
  }
}
function throwError(msg, actual, expected, comparison) {
  throw new Error(`ASSERTION ERROR: ${msg}` + (comparison == null ? "" : ` [Expected=> ${expected} ${comparison} ${actual} <=Actual]`));
}
function ɵɵdefineInjectable(opts) {
  return {
    token: opts.token,
    providedIn: opts.providedIn || null,
    factory: opts.factory,
    value: void 0
  };
}
function getInjectableDef(type) {
  return getOwnDefinition(type, NG_PROV_DEF);
}
function getOwnDefinition(type, field) {
  return type.hasOwnProperty(field) && type[field] || null;
}
function getInheritedInjectableDef(type) {
  const def = (type == null ? void 0 : type[NG_PROV_DEF]) ?? null;
  if (def) {
    ngDevMode && console.warn(`DEPRECATED: DI is instantiating a token "${type.name}" that inherits its @Injectable decorator but does not provide one itself.
This will become an error in a future version of Angular. Please add @Injectable() to the "${type.name}" class.`);
    return def;
  } else {
    return null;
  }
}
function getInjectorDef(type) {
  return type && type.hasOwnProperty(NG_INJ_DEF) ? type[NG_INJ_DEF] : null;
}
const NG_PROV_DEF = getClosureSafeProperty({
  ɵprov: getClosureSafeProperty
});
const NG_INJ_DEF = getClosureSafeProperty({
  ɵinj: getClosureSafeProperty
});
class InjectionToken {
  constructor(_desc, options) {
    __publicField(this, "_desc");
    __publicField(this, "ngMetadataName", "InjectionToken");
    __publicField(this, "ɵprov");
    this._desc = _desc;
    this.ɵprov = void 0;
    if (typeof options == "number") {
      (typeof ngDevMode === "undefined" || ngDevMode) && assertLessThan(options, 0, "Only negative numbers are supported here");
      this.__NG_ELEMENT_ID__ = options;
    } else if (options !== void 0) {
      this.ɵprov = ɵɵdefineInjectable({
        token: this,
        providedIn: options.providedIn || "root",
        factory: options.factory
      });
    }
  }
  get multi() {
    return this;
  }
  toString() {
    return `InjectionToken ${this._desc}`;
  }
}
let _injectorProfilerContext;
function getInjectorProfilerContext() {
  !ngDevMode && throwError("getInjectorProfilerContext should never be called in production mode");
  return _injectorProfilerContext;
}
function setInjectorProfilerContext(context2) {
  !ngDevMode && throwError("setInjectorProfilerContext should never be called in production mode");
  const previous = _injectorProfilerContext;
  _injectorProfilerContext = context2;
  return previous;
}
const injectorProfilerCallbacks = [];
function injectorProfiler(event2) {
  !ngDevMode && throwError("Injector profiler should never be called in production mode");
  for (let i2 = 0; i2 < injectorProfilerCallbacks.length; i2++) {
    const injectorProfilerCallback = injectorProfilerCallbacks[i2];
    injectorProfilerCallback(event2);
  }
}
function emitProviderConfiguredEvent(eventProvider, isViewProvider = false) {
  !ngDevMode && throwError("Injector profiler should never be called in production mode");
  let token;
  if (typeof eventProvider === "function") {
    token = eventProvider;
  } else if (eventProvider instanceof InjectionToken) {
    token = eventProvider;
  } else {
    token = resolveForwardRef(eventProvider.provide);
  }
  let provider = eventProvider;
  if (eventProvider instanceof InjectionToken) {
    provider = eventProvider.ɵprov || eventProvider;
  }
  injectorProfiler({
    type: 2,
    context: getInjectorProfilerContext(),
    providerRecord: {
      token,
      provider,
      isViewProvider
    }
  });
}
function emitInjectorToCreateInstanceEvent(token) {
  !ngDevMode && throwError("Injector profiler should never be called in production mode");
  injectorProfiler({
    type: 5,
    context: getInjectorProfilerContext(),
    token
  });
}
function emitInstanceCreatedByInjectorEvent(instance) {
  !ngDevMode && throwError("Injector profiler should never be called in production mode");
  injectorProfiler({
    type: 1,
    context: getInjectorProfilerContext(),
    instance: {
      value: instance
    }
  });
}
function emitInjectEvent(token, value2, flags) {
  !ngDevMode && throwError("Injector profiler should never be called in production mode");
  injectorProfiler({
    type: 0,
    context: getInjectorProfilerContext(),
    service: {
      token,
      value: value2,
      flags
    }
  });
}
function runInInjectorProfilerContext(injector, token, callback) {
  !ngDevMode && throwError("runInInjectorProfilerContext should never be called in production mode");
  const prevInjectContext = setInjectorProfilerContext({
    injector,
    token
  });
  try {
    callback();
  } finally {
    setInjectorProfilerContext(prevInjectContext);
  }
}
function isEnvironmentProviders(value2) {
  return value2 && !!value2.ɵproviders;
}
const NG_COMP_DEF = getClosureSafeProperty({
  ɵcmp: getClosureSafeProperty
});
getClosureSafeProperty({
  ɵdir: getClosureSafeProperty
});
getClosureSafeProperty({
  ɵpipe: getClosureSafeProperty
});
getClosureSafeProperty({
  ɵmod: getClosureSafeProperty
});
const NG_FACTORY_DEF = getClosureSafeProperty({
  ɵfac: getClosureSafeProperty
});
getClosureSafeProperty({
  __NG_ELEMENT_ID__: getClosureSafeProperty
});
const NG_ENV_ID = getClosureSafeProperty({
  __NG_ENV_ID__: getClosureSafeProperty
});
function getComponentDef(type) {
  assertTypeDefined(type, "@Component");
  return type[NG_COMP_DEF] || null;
}
function assertTypeDefined(type, symbolType) {
  if (type == null) {
    throw new RuntimeError(-919, (typeof ngDevMode === "undefined" || ngDevMode) && `Cannot read ${symbolType} metadata. This can indicate a runtime circular dependency in your app that needs to be resolved.`);
  }
}
function renderStringify(value2) {
  if (typeof value2 === "string") return value2;
  if (value2 == null) return "";
  return String(value2);
}
function stringifyForError(value2) {
  if (typeof value2 === "function") return value2.name || value2.toString();
  if (typeof value2 === "object" && value2 != null && typeof value2.type === "function") {
    return value2.type.name || value2.type.toString();
  }
  return renderStringify(value2);
}
const NG_RUNTIME_ERROR_CODE = getClosureSafeProperty({
  "ngErrorCode": getClosureSafeProperty
});
const NG_RUNTIME_ERROR_MESSAGE = getClosureSafeProperty({
  "ngErrorMessage": getClosureSafeProperty
});
const NG_TOKEN_PATH = getClosureSafeProperty({
  "ngTokenPath": getClosureSafeProperty
});
function cyclicDependencyError(token, path) {
  const message = ngDevMode ? `Circular dependency detected for \`${token}\`.` : "";
  return createRuntimeError(message, -200, path);
}
function cyclicDependencyErrorWithDetails(token, path) {
  return augmentRuntimeError(cyclicDependencyError(token, path), null);
}
function throwMixedMultiProviderError() {
  throw new Error(`Cannot mix multi providers and regular providers`);
}
function throwInvalidProviderError(ngModuleType, providers, provider) {
  if (ngModuleType && providers) {
    const providerDetail = providers.map((v2) => v2 == provider ? "?" + provider + "?" : "...");
    throw new Error(`Invalid provider for the NgModule '${stringify(ngModuleType)}' - only instances of Provider and Type are allowed, got: [${providerDetail.join(", ")}]`);
  } else if (isEnvironmentProviders(provider)) {
    if (provider.ɵfromNgModule) {
      throw new RuntimeError(207, `Invalid providers from 'importProvidersFrom' present in a non-environment injector. 'importProvidersFrom' can't be used for component providers.`);
    } else {
      throw new RuntimeError(207, `Invalid providers present in a non-environment injector. 'EnvironmentProviders' can't be used for component providers.`);
    }
  } else {
    throw new Error("Invalid provider");
  }
}
function throwProviderNotFoundError(token, injectorName) {
  const errorMessage = ngDevMode && `No provider for ${stringifyForError(token)} found${injectorName ? ` in ${injectorName}` : ""}`;
  throw new RuntimeError(-201, errorMessage);
}
function prependTokenToDependencyPath(error, token) {
  error[NG_TOKEN_PATH] ?? (error[NG_TOKEN_PATH] = []);
  const currentPath = error[NG_TOKEN_PATH];
  let pathStr;
  if (typeof token === "object" && "multi" in token && (token == null ? void 0 : token.multi) === true) {
    assertDefined(token.provide, "Token with multi: true should have a provide property");
    pathStr = stringifyForError(token.provide);
  } else {
    pathStr = stringifyForError(token);
  }
  if (currentPath[0] !== pathStr) {
    error[NG_TOKEN_PATH].unshift(pathStr);
  }
}
function augmentRuntimeError(error, source2) {
  const tokenPath = error[NG_TOKEN_PATH];
  const errorCode = error[NG_RUNTIME_ERROR_CODE];
  const message = error[NG_RUNTIME_ERROR_MESSAGE] || error.message;
  error.message = formatErrorMessage(message, errorCode, tokenPath, source2);
  return error;
}
function createRuntimeError(message, code, path) {
  const error = new RuntimeError(code, message);
  error[NG_RUNTIME_ERROR_CODE] = code;
  error[NG_RUNTIME_ERROR_MESSAGE] = message;
  if (path) {
    error[NG_TOKEN_PATH] = path;
  }
  return error;
}
function getRuntimeErrorCode(error) {
  return error[NG_RUNTIME_ERROR_CODE];
}
function formatErrorMessage(text, code, path = [], source2 = null) {
  let pathDetails = "";
  if (path && path.length > 1) {
    pathDetails = ` Path: ${path.join(" -> ")}.`;
  }
  const sourceDetails = source2 ? ` Source: ${source2}.` : "";
  return formatRuntimeError(code, `${text}${sourceDetails}${pathDetails}`);
}
let _injectImplementation;
function getInjectImplementation() {
  return _injectImplementation;
}
function setInjectImplementation(impl) {
  const previous = _injectImplementation;
  _injectImplementation = impl;
  return previous;
}
function injectRootLimpMode(token, notFoundValue, flags) {
  const injectableDef = getInjectableDef(token);
  if (injectableDef && injectableDef.providedIn == "root") {
    return injectableDef.value === void 0 ? injectableDef.value = injectableDef.factory() : injectableDef.value;
  }
  if (flags & 8) return null;
  throwProviderNotFoundError(token, typeof ngDevMode !== "undefined" && ngDevMode ? "Injector" : "");
}
const _THROW_IF_NOT_FOUND = {};
const THROW_IF_NOT_FOUND = _THROW_IF_NOT_FOUND;
const DI_DECORATOR_FLAG = "__NG_DI_FLAG__";
function injectInjectorOnly(token, flags = 0) {
  const currentInjector = getCurrentInjector();
  if (currentInjector === void 0) {
    throw new RuntimeError(-203, ngDevMode && `The \`${stringify(token)}\` token injection failed. \`inject()\` function must be called from an injection context such as a constructor, a factory function, a field initializer, or a function used with \`runInInjectionContext\`.`);
  } else if (currentInjector === null) {
    return injectRootLimpMode(token, void 0, flags);
  } else {
    const options = convertToInjectOptions(flags);
    const value2 = currentInjector.retrieve(token, options);
    ngDevMode && emitInjectEvent(token, value2, flags);
    if (isNotFound(value2)) {
      if (options.optional) {
        return null;
      }
      throw value2;
    }
    return value2;
  }
}
function ɵɵinject(token, flags = 0) {
  return (getInjectImplementation() || injectInjectorOnly)(resolveForwardRef(token), flags);
}
function inject(token, options) {
  return ɵɵinject(token, convertToBitFlags(options));
}
function convertToBitFlags(flags) {
  if (typeof flags === "undefined" || typeof flags === "number") {
    return flags;
  }
  return 0 | (flags.optional && 8) | (flags.host && 1) | (flags.self && 2) | (flags.skipSelf && 4);
}
function convertToInjectOptions(flags) {
  return {
    optional: !!(flags & 8),
    host: !!(flags & 1),
    self: !!(flags & 2),
    skipSelf: !!(flags & 4)
  };
}
function injectArgs(types) {
  const args = [];
  for (let i2 = 0; i2 < types.length; i2++) {
    const arg = resolveForwardRef(types[i2]);
    if (Array.isArray(arg)) {
      if (arg.length === 0) {
        throw new RuntimeError(900, ngDevMode && "Arguments array must have arguments.");
      }
      let type = void 0;
      let flags = 0;
      for (let j = 0; j < arg.length; j++) {
        const meta = arg[j];
        const flag = getInjectFlag(meta);
        if (typeof flag === "number") {
          if (flag === -1) {
            type = meta.token;
          } else {
            flags |= flag;
          }
        } else {
          type = meta;
        }
      }
      args.push(ɵɵinject(type, flags));
    } else {
      args.push(ɵɵinject(arg));
    }
  }
  return args;
}
function getInjectFlag(token) {
  return token[DI_DECORATOR_FLAG];
}
function getFactoryDef(type, throwNotFound) {
  const hasFactoryDef = type.hasOwnProperty(NG_FACTORY_DEF);
  return hasFactoryDef ? type[NG_FACTORY_DEF] : null;
}
function deepForEach(input, fn) {
  input.forEach((value2) => Array.isArray(value2) ? deepForEach(value2, fn) : fn(value2));
}
function newArray(size, value2) {
  const list = [];
  for (let i2 = 0; i2 < size; i2++) {
    list.push(value2);
  }
  return list;
}
const EMPTY_ARRAY$1 = [];
if ((typeof ngDevMode === "undefined" || ngDevMode) && initNgDevMode()) {
  Object.freeze(EMPTY_ARRAY$1);
}
const ENVIRONMENT_INITIALIZER = new InjectionToken(typeof ngDevMode !== "undefined" && ngDevMode ? "ENVIRONMENT_INITIALIZER" : "");
const INJECTOR$1 = new InjectionToken(typeof ngDevMode !== "undefined" && ngDevMode ? "INJECTOR" : "", -1);
const INJECTOR_DEF_TYPES = new InjectionToken(typeof ngDevMode !== "undefined" && ngDevMode ? "INJECTOR_DEF_TYPES" : "");
class NullInjector {
  get(token, notFoundValue = THROW_IF_NOT_FOUND) {
    if (notFoundValue === THROW_IF_NOT_FOUND) {
      const message = ngDevMode ? `No provider found for \`${stringify(token)}\`.` : "";
      const error = createRuntimeError(message, -201);
      error.name = "ɵNotFound";
      throw error;
    }
    return notFoundValue;
  }
}
function importProvidersFrom(...sources2) {
  return {
    ɵproviders: internalImportProvidersFrom(true, sources2),
    ɵfromNgModule: true
  };
}
function internalImportProvidersFrom(checkForStandaloneCmp, ...sources2) {
  const providersOut = [];
  const dedup = /* @__PURE__ */ new Set();
  let injectorTypesWithProviders;
  const collectProviders = (provider) => {
    providersOut.push(provider);
  };
  deepForEach(sources2, (source2) => {
    if ((typeof ngDevMode === "undefined" || ngDevMode) && checkForStandaloneCmp) {
      const cmpDef = getComponentDef(source2);
      if (cmpDef == null ? void 0 : cmpDef.standalone) {
        throw new RuntimeError(800, `Importing providers supports NgModule or ModuleWithProviders but got a standalone component "${stringifyForError(source2)}"`);
      }
    }
    const internalSource = source2;
    if (walkProviderTree(internalSource, collectProviders, [], dedup)) {
      injectorTypesWithProviders || (injectorTypesWithProviders = []);
      injectorTypesWithProviders.push(internalSource);
    }
  });
  if (injectorTypesWithProviders !== void 0) {
    processInjectorTypesWithProviders(injectorTypesWithProviders, collectProviders);
  }
  return providersOut;
}
function processInjectorTypesWithProviders(typesWithProviders, visitor) {
  for (let i2 = 0; i2 < typesWithProviders.length; i2++) {
    const {
      ngModule,
      providers
    } = typesWithProviders[i2];
    deepForEachProvider(providers, (provider) => {
      ngDevMode && validateProvider(provider, providers || EMPTY_ARRAY$1, ngModule);
      visitor(provider, ngModule);
    });
  }
}
function walkProviderTree(container, visitor, parents, dedup) {
  container = resolveForwardRef(container);
  if (!container) return false;
  let defType = null;
  let injDef = getInjectorDef(container);
  const cmpDef = !injDef && getComponentDef(container);
  if (!injDef && !cmpDef) {
    const ngModule = container.ngModule;
    injDef = getInjectorDef(ngModule);
    if (injDef) {
      defType = ngModule;
    } else {
      return false;
    }
  } else if (cmpDef && !cmpDef.standalone) {
    return false;
  } else {
    defType = container;
  }
  if (ngDevMode && parents.indexOf(defType) !== -1) {
    const defName = stringify(defType);
    const path = parents.map(stringify).concat(defName);
    throw cyclicDependencyErrorWithDetails(defName, path);
  }
  const isDuplicate = dedup.has(defType);
  if (cmpDef) {
    if (isDuplicate) {
      return false;
    }
    dedup.add(defType);
    if (cmpDef.dependencies) {
      const deps = typeof cmpDef.dependencies === "function" ? cmpDef.dependencies() : cmpDef.dependencies;
      for (const dep of deps) {
        walkProviderTree(dep, visitor, parents, dedup);
      }
    }
  } else if (injDef) {
    if (injDef.imports != null && !isDuplicate) {
      ngDevMode && parents.push(defType);
      dedup.add(defType);
      let importTypesWithProviders;
      try {
        deepForEach(injDef.imports, (imported) => {
          if (walkProviderTree(imported, visitor, parents, dedup)) {
            importTypesWithProviders || (importTypesWithProviders = []);
            importTypesWithProviders.push(imported);
          }
        });
      } finally {
        ngDevMode && parents.pop();
      }
      if (importTypesWithProviders !== void 0) {
        processInjectorTypesWithProviders(importTypesWithProviders, visitor);
      }
    }
    if (!isDuplicate) {
      const factory = getFactoryDef(defType) || (() => new defType());
      visitor({
        provide: defType,
        useFactory: factory,
        deps: EMPTY_ARRAY$1
      }, defType);
      visitor({
        provide: INJECTOR_DEF_TYPES,
        useValue: defType,
        multi: true
      }, defType);
      visitor({
        provide: ENVIRONMENT_INITIALIZER,
        useValue: () => ɵɵinject(defType),
        multi: true
      }, defType);
    }
    const defProviders = injDef.providers;
    if (defProviders != null && !isDuplicate) {
      const injectorType = container;
      deepForEachProvider(defProviders, (provider) => {
        ngDevMode && validateProvider(provider, defProviders, injectorType);
        visitor(provider, injectorType);
      });
    }
  } else {
    return false;
  }
  return defType !== container && container.providers !== void 0;
}
function validateProvider(provider, providers, containerType) {
  if (isTypeProvider(provider) || isValueProvider(provider) || isFactoryProvider(provider) || isExistingProvider(provider)) {
    return;
  }
  const classRef = resolveForwardRef(provider && (provider.useClass || provider.provide));
  if (!classRef) {
    throwInvalidProviderError(containerType, providers, provider);
  }
}
function deepForEachProvider(providers, fn) {
  for (let provider of providers) {
    if (isEnvironmentProviders(provider)) {
      provider = provider.ɵproviders;
    }
    if (Array.isArray(provider)) {
      deepForEachProvider(provider, fn);
    } else {
      fn(provider);
    }
  }
}
const USE_VALUE = getClosureSafeProperty({
  provide: String,
  useValue: getClosureSafeProperty
});
function isValueProvider(value2) {
  return value2 !== null && typeof value2 == "object" && USE_VALUE in value2;
}
function isExistingProvider(value2) {
  return !!(value2 && value2.useExisting);
}
function isFactoryProvider(value2) {
  return !!(value2 && value2.useFactory);
}
function isTypeProvider(value2) {
  return typeof value2 === "function";
}
const INJECTOR_SCOPE = new InjectionToken(typeof ngDevMode !== "undefined" && ngDevMode ? "Set Injector scope." : "");
const NOT_YET = {};
const CIRCULAR = {};
let NULL_INJECTOR = void 0;
function getNullInjector() {
  if (NULL_INJECTOR === void 0) {
    NULL_INJECTOR = new NullInjector();
  }
  return NULL_INJECTOR;
}
class EnvironmentInjector {
}
class R3Injector extends EnvironmentInjector {
  constructor(providers, parent, source2, scopes) {
    super();
    __publicField(this, "parent");
    __publicField(this, "source");
    __publicField(this, "scopes");
    __publicField(this, "records", /* @__PURE__ */ new Map());
    __publicField(this, "_ngOnDestroyHooks", /* @__PURE__ */ new Set());
    __publicField(this, "_onDestroyHooks", []);
    __publicField(this, "_destroyed", false);
    __publicField(this, "injectorDefTypes");
    this.parent = parent;
    this.source = source2;
    this.scopes = scopes;
    forEachSingleProvider(providers, (provider) => this.processProvider(provider));
    this.records.set(INJECTOR$1, makeRecord(void 0, this));
    if (scopes.has("environment")) {
      this.records.set(EnvironmentInjector, makeRecord(void 0, this));
    }
    const record = this.records.get(INJECTOR_SCOPE);
    if (record != null && typeof record.value === "string") {
      this.scopes.add(record.value);
    }
    this.injectorDefTypes = new Set(this.get(INJECTOR_DEF_TYPES, EMPTY_ARRAY$1, {
      self: true
    }));
  }
  get destroyed() {
    return this._destroyed;
  }
  retrieve(token, options) {
    const flags = convertToBitFlags(options) || 0;
    try {
      return this.get(token, THROW_IF_NOT_FOUND, flags);
    } catch (e2) {
      if (isNotFound(e2)) {
        return e2;
      }
      throw e2;
    }
  }
  destroy() {
    assertNotDestroyed(this);
    this._destroyed = true;
    const prevConsumer = setActiveConsumer(null);
    try {
      for (const service of this._ngOnDestroyHooks) {
        service.ngOnDestroy();
      }
      const onDestroyHooks = this._onDestroyHooks;
      this._onDestroyHooks = [];
      for (const hook of onDestroyHooks) {
        hook();
      }
    } finally {
      this.records.clear();
      this._ngOnDestroyHooks.clear();
      this.injectorDefTypes.clear();
      setActiveConsumer(prevConsumer);
    }
  }
  onDestroy(callback) {
    assertNotDestroyed(this);
    this._onDestroyHooks.push(callback);
    return () => this.removeOnDestroy(callback);
  }
  runInContext(fn) {
    assertNotDestroyed(this);
    const previousInjector = setCurrentInjector(this);
    const previousInjectImplementation = setInjectImplementation(void 0);
    let prevInjectContext;
    if (ngDevMode) {
      prevInjectContext = setInjectorProfilerContext({
        injector: this,
        token: null
      });
    }
    try {
      return fn();
    } finally {
      setCurrentInjector(previousInjector);
      setInjectImplementation(previousInjectImplementation);
      ngDevMode && setInjectorProfilerContext(prevInjectContext);
    }
  }
  get(token, notFoundValue = THROW_IF_NOT_FOUND, options) {
    assertNotDestroyed(this);
    if (token.hasOwnProperty(NG_ENV_ID)) {
      return token[NG_ENV_ID](this);
    }
    const flags = convertToBitFlags(options);
    let prevInjectContext;
    if (ngDevMode) {
      prevInjectContext = setInjectorProfilerContext({
        injector: this,
        token
      });
    }
    const previousInjector = setCurrentInjector(this);
    const previousInjectImplementation = setInjectImplementation(void 0);
    try {
      if (!(flags & 4)) {
        let record = this.records.get(token);
        if (record === void 0) {
          const def = couldBeInjectableType(token) && getInjectableDef(token);
          if (def && this.injectableDefInScope(def)) {
            if (ngDevMode) {
              runInInjectorProfilerContext(this, token, () => {
                emitProviderConfiguredEvent(token);
              });
            }
            record = makeRecord(injectableDefOrInjectorDefFactory(token), NOT_YET);
          } else {
            record = null;
          }
          this.records.set(token, record);
        }
        if (record != null) {
          return this.hydrate(token, record, flags);
        }
      }
      const nextInjector = !(flags & 2) ? this.parent : getNullInjector();
      notFoundValue = flags & 8 && notFoundValue === THROW_IF_NOT_FOUND ? null : notFoundValue;
      return nextInjector.get(token, notFoundValue);
    } catch (error) {
      const errorCode = getRuntimeErrorCode(error);
      if (errorCode === -200 || errorCode === -201) {
        if (ngDevMode) {
          prependTokenToDependencyPath(error, token);
          if (previousInjector) {
            throw error;
          } else {
            throw augmentRuntimeError(error, this.source);
          }
        } else {
          throw new RuntimeError(errorCode, null);
        }
      } else {
        throw error;
      }
    } finally {
      setInjectImplementation(previousInjectImplementation);
      setCurrentInjector(previousInjector);
      ngDevMode && setInjectorProfilerContext(prevInjectContext);
    }
  }
  resolveInjectorInitializers() {
    const prevConsumer = setActiveConsumer(null);
    const previousInjector = setCurrentInjector(this);
    const previousInjectImplementation = setInjectImplementation(void 0);
    let prevInjectContext;
    if (ngDevMode) {
      prevInjectContext = setInjectorProfilerContext({
        injector: this,
        token: null
      });
    }
    try {
      const initializers = this.get(ENVIRONMENT_INITIALIZER, EMPTY_ARRAY$1, {
        self: true
      });
      if (ngDevMode && !Array.isArray(initializers)) {
        throw new RuntimeError(-209, `Unexpected type of the \`ENVIRONMENT_INITIALIZER\` token value (expected an array, but got ${typeof initializers}). Please check that the \`ENVIRONMENT_INITIALIZER\` token is configured as a \`multi: true\` provider.`);
      }
      for (const initializer of initializers) {
        initializer();
      }
    } finally {
      setCurrentInjector(previousInjector);
      setInjectImplementation(previousInjectImplementation);
      ngDevMode && setInjectorProfilerContext(prevInjectContext);
      setActiveConsumer(prevConsumer);
    }
  }
  toString() {
    const tokens = [];
    const records = this.records;
    for (const token of records.keys()) {
      tokens.push(stringify(token));
    }
    return `R3Injector[${tokens.join(", ")}]`;
  }
  processProvider(provider) {
    provider = resolveForwardRef(provider);
    let token = isTypeProvider(provider) ? provider : resolveForwardRef(provider && provider.provide);
    const record = providerToRecord(provider);
    if (ngDevMode) {
      runInInjectorProfilerContext(this, token, () => {
        if (isValueProvider(provider)) {
          emitInjectorToCreateInstanceEvent(token);
          emitInstanceCreatedByInjectorEvent(provider.useValue);
        }
        emitProviderConfiguredEvent(provider);
      });
    }
    if (!isTypeProvider(provider) && provider.multi === true) {
      let multiRecord = this.records.get(token);
      if (multiRecord) {
        if (ngDevMode && multiRecord.multi === void 0) {
          throwMixedMultiProviderError();
        }
      } else {
        multiRecord = makeRecord(void 0, NOT_YET, true);
        multiRecord.factory = () => injectArgs(multiRecord.multi);
        this.records.set(token, multiRecord);
      }
      token = provider;
      multiRecord.multi.push(provider);
    } else {
      if (ngDevMode) {
        const existing = this.records.get(token);
        if (existing && existing.multi !== void 0) {
          throwMixedMultiProviderError();
        }
      }
    }
    this.records.set(token, record);
  }
  hydrate(token, record, flags) {
    const prevConsumer = setActiveConsumer(null);
    try {
      if (record.value === CIRCULAR) {
        throw cyclicDependencyError(stringify(token));
      } else if (record.value === NOT_YET) {
        record.value = CIRCULAR;
        if (ngDevMode) {
          runInInjectorProfilerContext(this, token, () => {
            emitInjectorToCreateInstanceEvent(token);
            record.value = record.factory(void 0, flags);
            emitInstanceCreatedByInjectorEvent(record.value);
          });
        } else {
          record.value = record.factory(void 0, flags);
        }
      }
      if (typeof record.value === "object" && record.value && hasOnDestroy(record.value)) {
        this._ngOnDestroyHooks.add(record.value);
      }
      return record.value;
    } finally {
      setActiveConsumer(prevConsumer);
    }
  }
  injectableDefInScope(def) {
    if (!def.providedIn) {
      return false;
    }
    const providedIn = resolveForwardRef(def.providedIn);
    if (typeof providedIn === "string") {
      return providedIn === "any" || this.scopes.has(providedIn);
    } else {
      return this.injectorDefTypes.has(providedIn);
    }
  }
  removeOnDestroy(callback) {
    const destroyCBIdx = this._onDestroyHooks.indexOf(callback);
    if (destroyCBIdx !== -1) {
      this._onDestroyHooks.splice(destroyCBIdx, 1);
    }
  }
}
function injectableDefOrInjectorDefFactory(token) {
  const injectableDef = getInjectableDef(token);
  const factory = injectableDef !== null ? injectableDef.factory : getFactoryDef(token);
  if (factory !== null) {
    return factory;
  }
  if (token instanceof InjectionToken) {
    throw new RuntimeError(204, ngDevMode && `Token ${stringify(token)} is missing a ɵprov definition.`);
  }
  if (token instanceof Function) {
    return getUndecoratedInjectableFactory(token);
  }
  throw new RuntimeError(204, ngDevMode && "unreachable");
}
function getUndecoratedInjectableFactory(token) {
  const paramLength = token.length;
  if (paramLength > 0) {
    throw new RuntimeError(204, ngDevMode && `Can't resolve all parameters for ${stringify(token)}: (${newArray(paramLength, "?").join(", ")}).`);
  }
  const inheritedInjectableDef = getInheritedInjectableDef(token);
  if (inheritedInjectableDef !== null) {
    return () => inheritedInjectableDef.factory(token);
  } else {
    return () => new token();
  }
}
function providerToRecord(provider) {
  if (isValueProvider(provider)) {
    return makeRecord(void 0, provider.useValue);
  } else {
    const factory = providerToFactory(provider);
    return makeRecord(factory, NOT_YET);
  }
}
function providerToFactory(provider, ngModuleType, providers) {
  let factory = void 0;
  if (ngDevMode && isEnvironmentProviders(provider)) {
    throwInvalidProviderError(void 0, providers, provider);
  }
  if (isTypeProvider(provider)) {
    const unwrappedProvider = resolveForwardRef(provider);
    return getFactoryDef(unwrappedProvider) || injectableDefOrInjectorDefFactory(unwrappedProvider);
  } else {
    if (isValueProvider(provider)) {
      factory = () => resolveForwardRef(provider.useValue);
    } else if (isFactoryProvider(provider)) {
      factory = () => provider.useFactory(...injectArgs(provider.deps || []));
    } else if (isExistingProvider(provider)) {
      factory = (_2, flags) => ɵɵinject(resolveForwardRef(provider.useExisting), flags !== void 0 && flags & 8 ? 8 : void 0);
    } else {
      const classRef = resolveForwardRef(provider && (provider.useClass || provider.provide));
      if (ngDevMode && !classRef) {
        throwInvalidProviderError(ngModuleType, providers, provider);
      }
      if (hasDeps(provider)) {
        factory = () => new classRef(...injectArgs(provider.deps));
      } else {
        return getFactoryDef(classRef) || injectableDefOrInjectorDefFactory(classRef);
      }
    }
  }
  return factory;
}
function assertNotDestroyed(injector) {
  if (injector.destroyed) {
    throw new RuntimeError(205, ngDevMode && "Injector has already been destroyed.");
  }
}
function makeRecord(factory, value2, multi = false) {
  return {
    factory,
    value: value2,
    multi: multi ? [] : void 0
  };
}
function hasDeps(value2) {
  return !!value2.deps;
}
function hasOnDestroy(value2) {
  return value2 !== null && typeof value2 === "object" && typeof value2.ngOnDestroy === "function";
}
function couldBeInjectableType(value2) {
  return typeof value2 === "function" || typeof value2 === "object" && value2.ngMetadataName === "InjectionToken";
}
function forEachSingleProvider(providers, fn) {
  for (const provider of providers) {
    if (Array.isArray(provider)) {
      forEachSingleProvider(provider, fn);
    } else if (provider && isEnvironmentProviders(provider)) {
      forEachSingleProvider(provider.ɵproviders, fn);
    } else {
      fn(provider);
    }
  }
}
function isInInjectionContext() {
  return getInjectImplementation() !== void 0 || getCurrentInjector() != null;
}
const FLAGS = 2;
const ON_DESTROY_HOOKS = 21;
function isDestroyed(lView) {
  return (lView[FLAGS] & 256) === 256;
}
function storeLViewOnDestroy(lView, onDestroyCallback) {
  if (isDestroyed(lView)) {
    throw new RuntimeError(911, ngDevMode && "View has already been destroyed.");
  }
  if (lView[ON_DESTROY_HOOKS] === null) {
    lView[ON_DESTROY_HOOKS] = [];
  }
  lView[ON_DESTROY_HOOKS].push(onDestroyCallback);
}
function removeLViewOnDestroy(lView, onDestroyCallback) {
  if (lView[ON_DESTROY_HOOKS] === null) return;
  const destroyCBIdx = lView[ON_DESTROY_HOOKS].indexOf(onDestroyCallback);
  if (destroyCBIdx !== -1) {
    lView[ON_DESTROY_HOOKS].splice(destroyCBIdx, 1);
  }
}
const instructionState = {
  lFrame: createLFrame(null)
};
var CheckNoChangesMode;
(function(CheckNoChangesMode2) {
  CheckNoChangesMode2[CheckNoChangesMode2["Off"] = 0] = "Off";
  CheckNoChangesMode2[CheckNoChangesMode2["Exhaustive"] = 1] = "Exhaustive";
  CheckNoChangesMode2[CheckNoChangesMode2["OnlyDirtyViews"] = 2] = "OnlyDirtyViews";
})(CheckNoChangesMode || (CheckNoChangesMode = {}));
function getLView() {
  return instructionState.lFrame.lView;
}
function createLFrame(parent) {
  const lFrame = {
    currentTNode: null,
    isParent: true,
    lView: null,
    tView: null,
    selectedIndex: -1,
    contextLView: null,
    elementDepthCount: 0,
    currentNamespace: null,
    currentDirectiveIndex: -1,
    bindingRootIndex: -1,
    bindingIndex: -1,
    currentQueryIndex: 0,
    parent,
    child: null,
    inI18n: false
  };
  return lFrame;
}
function createInjector(defType, parent = null, additionalProviders = null, name) {
  const injector = createInjectorWithoutInjectorInstances(defType, parent, additionalProviders, name);
  injector.resolveInjectorInitializers();
  return injector;
}
function createInjectorWithoutInjectorInstances(defType, parent = null, additionalProviders = null, name, scopes = /* @__PURE__ */ new Set()) {
  const providers = [additionalProviders || EMPTY_ARRAY$1, importProvidersFrom(defType)];
  name = name || (typeof defType === "object" ? void 0 : stringify(defType));
  return new R3Injector(providers, parent || getNullInjector(), name || null, scopes);
}
const _Injector = class _Injector {
  static create(options, parent) {
    if (Array.isArray(options)) {
      return createInjector({
        name: ""
      }, parent, options, "");
    } else {
      const name = options.name ?? "";
      return createInjector({
        name
      }, options.parent, options.providers, name);
    }
  }
};
__publicField(_Injector, "THROW_IF_NOT_FOUND", THROW_IF_NOT_FOUND);
__publicField(_Injector, "NULL", new NullInjector());
__publicField(_Injector, "ɵprov", /* @__PURE__ */ ɵɵdefineInjectable({
  token: _Injector,
  providedIn: "any",
  factory: () => ɵɵinject(INJECTOR$1)
}));
__publicField(_Injector, "__NG_ELEMENT_ID__", -1);
let Injector = _Injector;
const DOCUMENT = new InjectionToken(typeof ngDevMode !== "undefined" && ngDevMode ? "DocumentToken" : "");
class DestroyRef {
}
__publicField(DestroyRef, "__NG_ELEMENT_ID__", injectDestroyRef);
__publicField(DestroyRef, "__NG_ENV_ID__", (injector) => injector);
class NodeInjectorDestroyRef extends DestroyRef {
  constructor(_lView) {
    super();
    __publicField(this, "_lView");
    this._lView = _lView;
  }
  get destroyed() {
    return isDestroyed(this._lView);
  }
  onDestroy(callback) {
    const lView = this._lView;
    storeLViewOnDestroy(lView, callback);
    return () => removeLViewOnDestroy(lView, callback);
  }
}
function injectDestroyRef() {
  return new NodeInjectorDestroyRef(getLView());
}
const SCHEDULE_IN_ROOT_ZONE_DEFAULT = false;
const DEBUG_TASK_TRACKER = new InjectionToken(typeof ngDevMode !== "undefined" && ngDevMode ? "DEBUG_TASK_TRACKER" : "");
const _PendingTasksInternal = class _PendingTasksInternal {
  constructor() {
    __publicField(this, "taskId", 0);
    __publicField(this, "pendingTasks", /* @__PURE__ */ new Set());
    __publicField(this, "destroyed", false);
    __publicField(this, "pendingTask", new BehaviorSubject(false));
    __publicField(this, "debugTaskTracker", inject(DEBUG_TASK_TRACKER, {
      optional: true
    }));
  }
  get hasPendingTasks() {
    return this.destroyed ? false : this.pendingTask.value;
  }
  get hasPendingTasksObservable() {
    if (this.destroyed) {
      return new Observable((subscriber) => {
        subscriber.next(false);
        subscriber.complete();
      });
    }
    return this.pendingTask;
  }
  add() {
    var _a;
    if (!this.hasPendingTasks && !this.destroyed) {
      this.pendingTask.next(true);
    }
    const taskId = this.taskId++;
    this.pendingTasks.add(taskId);
    (_a = this.debugTaskTracker) == null ? void 0 : _a.add(taskId);
    return taskId;
  }
  has(taskId) {
    return this.pendingTasks.has(taskId);
  }
  remove(taskId) {
    var _a;
    this.pendingTasks.delete(taskId);
    (_a = this.debugTaskTracker) == null ? void 0 : _a.remove(taskId);
    if (this.pendingTasks.size === 0 && this.hasPendingTasks) {
      this.pendingTask.next(false);
    }
  }
  ngOnDestroy() {
    this.pendingTasks.clear();
    if (this.hasPendingTasks) {
      this.pendingTask.next(false);
    }
    this.destroyed = true;
    this.pendingTask.unsubscribe();
  }
};
__publicField(_PendingTasksInternal, "ɵprov", /* @__PURE__ */ ɵɵdefineInjectable({
  token: _PendingTasksInternal,
  providedIn: "root",
  factory: () => new _PendingTasksInternal()
}));
let PendingTasksInternal = _PendingTasksInternal;
class EventEmitter_ extends Subject {
  constructor(isAsync = false) {
    super();
    __publicField(this, "__isAsync");
    __publicField(this, "destroyRef");
    __publicField(this, "pendingTasks");
    this.__isAsync = isAsync;
    if (isInInjectionContext()) {
      this.destroyRef = inject(DestroyRef, {
        optional: true
      }) ?? void 0;
      this.pendingTasks = inject(PendingTasksInternal, {
        optional: true
      }) ?? void 0;
    }
  }
  emit(value2) {
    const prevConsumer = setActiveConsumer(null);
    try {
      super.next(value2);
    } finally {
      setActiveConsumer(prevConsumer);
    }
  }
  subscribe(observerOrNext, error, complete) {
    var _a, _b, _c;
    let nextFn = observerOrNext;
    let errorFn = error || (() => null);
    let completeFn = complete;
    if (observerOrNext && typeof observerOrNext === "object") {
      const observer = observerOrNext;
      nextFn = (_a = observer.next) == null ? void 0 : _a.bind(observer);
      errorFn = (_b = observer.error) == null ? void 0 : _b.bind(observer);
      completeFn = (_c = observer.complete) == null ? void 0 : _c.bind(observer);
    }
    if (this.__isAsync) {
      errorFn = this.wrapInTimeout(errorFn);
      if (nextFn) {
        nextFn = this.wrapInTimeout(nextFn);
      }
      if (completeFn) {
        completeFn = this.wrapInTimeout(completeFn);
      }
    }
    const sink = super.subscribe({
      next: nextFn,
      error: errorFn,
      complete: completeFn
    });
    if (observerOrNext instanceof Subscription) {
      observerOrNext.add(sink);
    }
    return sink;
  }
  wrapInTimeout(fn) {
    return (value2) => {
      var _a;
      const taskId = (_a = this.pendingTasks) == null ? void 0 : _a.add();
      setTimeout(() => {
        var _a2;
        try {
          fn(value2);
        } finally {
          if (taskId !== void 0) {
            (_a2 = this.pendingTasks) == null ? void 0 : _a2.remove(taskId);
          }
        }
      });
    };
  }
}
const EventEmitter = EventEmitter_;
function noop$4(...args) {
}
function scheduleCallbackWithRafRace(callback) {
  let timeoutId;
  let animationFrameId;
  function cleanup3() {
    callback = noop$4;
    try {
      if (animationFrameId !== void 0 && typeof cancelAnimationFrame === "function") {
        cancelAnimationFrame(animationFrameId);
      }
      if (timeoutId !== void 0) {
        clearTimeout(timeoutId);
      }
    } catch {
    }
  }
  timeoutId = setTimeout(() => {
    callback();
    cleanup3();
  });
  if (typeof requestAnimationFrame === "function") {
    animationFrameId = requestAnimationFrame(() => {
      callback();
      cleanup3();
    });
  }
  return () => cleanup3();
}
class AsyncStackTaggingZoneSpec {
  constructor(namePrefix, consoleAsyncStackTaggingImpl = console) {
    __publicField(this, "createTask");
    __publicField(this, "name");
    this.name = "asyncStackTagging for " + namePrefix;
    this.createTask = (consoleAsyncStackTaggingImpl == null ? void 0 : consoleAsyncStackTaggingImpl.createTask) ?? (() => null);
  }
  onScheduleTask(delegate, _current, target, task) {
    task.consoleTask = this.createTask(`Zone - ${task.source || task.type}`);
    return delegate.scheduleTask(target, task);
  }
  onInvokeTask(delegate, _currentZone, targetZone, task, applyThis, applyArgs) {
    let ret;
    if (task.consoleTask) {
      ret = task.consoleTask.run(() => delegate.invokeTask(targetZone, task, applyThis, applyArgs));
    } else {
      ret = delegate.invokeTask(targetZone, task, applyThis, applyArgs);
    }
    return ret;
  }
}
const isAngularZoneProperty = "isAngularZone";
const angularZoneInstanceIdProperty = isAngularZoneProperty + "_ID";
let ngZoneInstanceId = 0;
class NgZone {
  constructor(options) {
    __publicField(this, "hasPendingMacrotasks", false);
    __publicField(this, "hasPendingMicrotasks", false);
    __publicField(this, "isStable", true);
    __publicField(this, "onUnstable", new EventEmitter(false));
    __publicField(this, "onMicrotaskEmpty", new EventEmitter(false));
    __publicField(this, "onStable", new EventEmitter(false));
    __publicField(this, "onError", new EventEmitter(false));
    const {
      enableLongStackTrace = false,
      shouldCoalesceEventChangeDetection = false,
      shouldCoalesceRunChangeDetection = false,
      scheduleInRootZone = SCHEDULE_IN_ROOT_ZONE_DEFAULT
    } = options;
    if (typeof Zone == "undefined") {
      throw new RuntimeError(908, ngDevMode && `In this configuration Angular requires Zone.js`);
    }
    Zone.assertZonePatched();
    const self2 = this;
    self2._nesting = 0;
    self2._outer = self2._inner = Zone.current;
    if (ngDevMode) {
      self2._inner = self2._inner.fork(new AsyncStackTaggingZoneSpec("Angular"));
    }
    if (Zone["TaskTrackingZoneSpec"]) {
      self2._inner = self2._inner.fork(new Zone["TaskTrackingZoneSpec"]());
    }
    if (enableLongStackTrace && Zone["longStackTraceZoneSpec"]) {
      self2._inner = self2._inner.fork(Zone["longStackTraceZoneSpec"]);
    }
    self2.shouldCoalesceEventChangeDetection = !shouldCoalesceRunChangeDetection && shouldCoalesceEventChangeDetection;
    self2.shouldCoalesceRunChangeDetection = shouldCoalesceRunChangeDetection;
    self2.callbackScheduled = false;
    self2.scheduleInRootZone = scheduleInRootZone;
    forkInnerZoneWithAngularBehavior(self2);
  }
  static isInAngularZone() {
    return typeof Zone !== "undefined" && Zone.current.get(isAngularZoneProperty) === true;
  }
  static assertInAngularZone() {
    if (!NgZone.isInAngularZone()) {
      throw new RuntimeError(909, ngDevMode && "Expected to be in Angular Zone, but it is not!");
    }
  }
  static assertNotInAngularZone() {
    if (NgZone.isInAngularZone()) {
      throw new RuntimeError(909, ngDevMode && "Expected to not be in Angular Zone, but it is!");
    }
  }
  run(fn, applyThis, applyArgs) {
    return this._inner.run(fn, applyThis, applyArgs);
  }
  runTask(fn, applyThis, applyArgs, name) {
    const zone = this._inner;
    const task = zone.scheduleEventTask("NgZoneEvent: " + name, fn, EMPTY_PAYLOAD, noop$4, noop$4);
    try {
      return zone.runTask(task, applyThis, applyArgs);
    } finally {
      zone.cancelTask(task);
    }
  }
  runGuarded(fn, applyThis, applyArgs) {
    return this._inner.runGuarded(fn, applyThis, applyArgs);
  }
  runOutsideAngular(fn) {
    return this._outer.run(fn);
  }
}
const EMPTY_PAYLOAD = {};
function checkStable(zone) {
  if (zone._nesting == 0 && !zone.hasPendingMicrotasks && !zone.isStable) {
    try {
      zone._nesting++;
      zone.onMicrotaskEmpty.emit(null);
    } finally {
      zone._nesting--;
      if (!zone.hasPendingMicrotasks) {
        try {
          zone.runOutsideAngular(() => zone.onStable.emit(null));
        } finally {
          zone.isStable = true;
        }
      }
    }
  }
}
function delayChangeDetectionForEvents(zone) {
  if (zone.isCheckStableRunning || zone.callbackScheduled) {
    return;
  }
  zone.callbackScheduled = true;
  function scheduleCheckStable() {
    scheduleCallbackWithRafRace(() => {
      zone.callbackScheduled = false;
      updateMicroTaskStatus(zone);
      zone.isCheckStableRunning = true;
      checkStable(zone);
      zone.isCheckStableRunning = false;
    });
  }
  if (zone.scheduleInRootZone) {
    Zone.root.run(() => {
      scheduleCheckStable();
    });
  } else {
    zone._outer.run(() => {
      scheduleCheckStable();
    });
  }
  updateMicroTaskStatus(zone);
}
function forkInnerZoneWithAngularBehavior(zone) {
  const delayChangeDetectionForEventsDelegate = () => {
    delayChangeDetectionForEvents(zone);
  };
  const instanceId = ngZoneInstanceId++;
  zone._inner = zone._inner.fork({
    name: "angular",
    properties: {
      [isAngularZoneProperty]: true,
      [angularZoneInstanceIdProperty]: instanceId,
      [angularZoneInstanceIdProperty + instanceId]: true
    },
    onInvokeTask: (delegate, current, target, task, applyThis, applyArgs) => {
      if (shouldBeIgnoredByZone(applyArgs)) {
        return delegate.invokeTask(target, task, applyThis, applyArgs);
      }
      try {
        onEnter(zone);
        return delegate.invokeTask(target, task, applyThis, applyArgs);
      } finally {
        if (zone.shouldCoalesceEventChangeDetection && task.type === "eventTask" || zone.shouldCoalesceRunChangeDetection) {
          delayChangeDetectionForEventsDelegate();
        }
        onLeave(zone);
      }
    },
    onInvoke: (delegate, current, target, callback, applyThis, applyArgs, source2) => {
      try {
        onEnter(zone);
        return delegate.invoke(target, callback, applyThis, applyArgs, source2);
      } finally {
        if (zone.shouldCoalesceRunChangeDetection && !zone.callbackScheduled && !isSchedulerTick(applyArgs)) {
          delayChangeDetectionForEventsDelegate();
        }
        onLeave(zone);
      }
    },
    onHasTask: (delegate, current, target, hasTaskState) => {
      delegate.hasTask(target, hasTaskState);
      if (current === target) {
        if (hasTaskState.change == "microTask") {
          zone._hasPendingMicrotasks = hasTaskState.microTask;
          updateMicroTaskStatus(zone);
          checkStable(zone);
        } else if (hasTaskState.change == "macroTask") {
          zone.hasPendingMacrotasks = hasTaskState.macroTask;
        }
      }
    },
    onHandleError: (delegate, current, target, error) => {
      delegate.handleError(target, error);
      zone.runOutsideAngular(() => zone.onError.emit(error));
      return false;
    }
  });
}
function updateMicroTaskStatus(zone) {
  if (zone._hasPendingMicrotasks || (zone.shouldCoalesceEventChangeDetection || zone.shouldCoalesceRunChangeDetection) && zone.callbackScheduled === true) {
    zone.hasPendingMicrotasks = true;
  } else {
    zone.hasPendingMicrotasks = false;
  }
}
function onEnter(zone) {
  zone._nesting++;
  if (zone.isStable) {
    zone.isStable = false;
    zone.onUnstable.emit(null);
  }
}
function onLeave(zone) {
  zone._nesting--;
  checkStable(zone);
}
function shouldBeIgnoredByZone(applyArgs) {
  return hasApplyArgsData(applyArgs, "__ignore_ng_zone__");
}
function isSchedulerTick(applyArgs) {
  return hasApplyArgsData(applyArgs, "__scheduler_tick__");
}
function hasApplyArgsData(applyArgs, key) {
  var _a, _b;
  if (!Array.isArray(applyArgs)) {
    return false;
  }
  if (applyArgs.length !== 1) {
    return false;
  }
  return ((_b = (_a = applyArgs[0]) == null ? void 0 : _a.data) == null ? void 0 : _b[key]) === true;
}
class ErrorHandler {
  constructor() {
    __publicField(this, "_console", console);
  }
  handleError(error) {
    this._console.error("ERROR", error);
  }
}
const INTERNAL_APPLICATION_ERROR_HANDLER = new InjectionToken(typeof ngDevMode === "undefined" || ngDevMode ? "internal error handler" : "", {
  factory: () => {
    const zone = inject(NgZone);
    const injector = inject(EnvironmentInjector);
    let userErrorHandler;
    return (e2) => {
      zone.runOutsideAngular(() => {
        if (injector.destroyed && !userErrorHandler) {
          setTimeout(() => {
            throw e2;
          });
        } else {
          userErrorHandler ?? (userErrorHandler = injector.get(ErrorHandler));
          userErrorHandler.handleError(e2);
        }
      });
    };
  }
});
new InjectionToken(typeof ngDevMode !== "undefined" && ngDevMode ? "GlobalErrorListeners" : "", {
  factory: () => {
    if (typeof ngServerMode !== "undefined" && ngServerMode) {
      return;
    }
    const window2 = inject(DOCUMENT).defaultView;
    if (!window2) {
      return;
    }
    const errorHandler = inject(INTERNAL_APPLICATION_ERROR_HANDLER);
    const rejectionListener = (e2) => {
      errorHandler(e2.reason);
      e2.preventDefault();
    };
    const errorListener = (e2) => {
      if (e2.error) {
        errorHandler(e2.error);
      } else {
        errorHandler(new Error(ngDevMode ? `An ErrorEvent with no error occurred. See Error.cause for details: ${e2.message}` : e2.message, {
          cause: e2
        }));
      }
      e2.preventDefault();
    };
    const setupEventListeners = () => {
      window2.addEventListener("unhandledrejection", rejectionListener);
      window2.addEventListener("error", errorListener);
    };
    if (typeof Zone !== "undefined") {
      Zone.root.run(setupEventListeners);
    } else {
      setupEventListeners();
    }
    inject(DestroyRef).onDestroy(() => {
      window2.removeEventListener("error", errorListener);
      window2.removeEventListener("unhandledrejection", rejectionListener);
    });
  }
});
function signal$2(initialValue, options) {
  const [get4, set5, update] = createSignal$2(initialValue, options == null ? void 0 : options.equal);
  const signalFn = get4;
  const node = signalFn[SIGNAL];
  signalFn.set = set5;
  signalFn.update = update;
  signalFn.asReadonly = signalAsReadonlyFn.bind(signalFn);
  if (ngDevMode) {
    signalFn.toString = () => `[Signal: ${signalFn()}]`;
    node.debugName = options == null ? void 0 : options.debugName;
  }
  return signalFn;
}
function signalAsReadonlyFn() {
  const node = this[SIGNAL];
  if (node.readonlyFn === void 0) {
    const readonlyFn = () => this();
    readonlyFn[SIGNAL] = node;
    node.readonlyFn = readonlyFn;
  }
  return node.readonlyFn;
}
class ChangeDetectionScheduler {
}
new InjectionToken(typeof ngDevMode === "undefined" || ngDevMode ? "Zoneless enabled" : "", {
  factory: () => true
});
new InjectionToken(typeof ngDevMode === "undefined" || ngDevMode ? "Zoneless provided" : "", {
  factory: () => false
});
new InjectionToken(typeof ngDevMode === "undefined" || ngDevMode ? "run changes outside zone in root" : "");
const _PendingTasks = class _PendingTasks {
  constructor() {
    __publicField(this, "internalPendingTasks", inject(PendingTasksInternal));
    __publicField(this, "scheduler", inject(ChangeDetectionScheduler));
    __publicField(this, "errorHandler", inject(INTERNAL_APPLICATION_ERROR_HANDLER));
  }
  add() {
    const taskId = this.internalPendingTasks.add();
    return () => {
      if (!this.internalPendingTasks.has(taskId)) {
        return;
      }
      this.scheduler.notify(11);
      this.internalPendingTasks.remove(taskId);
    };
  }
  run(fn) {
    const removeTask = this.add();
    fn().catch(this.errorHandler).finally(removeTask);
  }
};
__publicField(_PendingTasks, "ɵprov", /* @__PURE__ */ ɵɵdefineInjectable({
  token: _PendingTasks,
  providedIn: "root",
  factory: () => new _PendingTasks()
}));
let PendingTasks = _PendingTasks;
const _EffectScheduler = class _EffectScheduler {
};
__publicField(_EffectScheduler, "ɵprov", /* @__PURE__ */ ɵɵdefineInjectable({
  token: _EffectScheduler,
  providedIn: "root",
  factory: () => new ZoneAwareEffectScheduler()
}));
let EffectScheduler = _EffectScheduler;
class ZoneAwareEffectScheduler {
  constructor() {
    __publicField(this, "dirtyEffectCount", 0);
    __publicField(this, "queues", /* @__PURE__ */ new Map());
  }
  add(handle) {
    this.enqueue(handle);
    this.schedule(handle);
  }
  schedule(handle) {
    if (!handle.dirty) {
      return;
    }
    this.dirtyEffectCount++;
  }
  remove(handle) {
    const zone = handle.zone;
    const queue = this.queues.get(zone);
    if (!queue.has(handle)) {
      return;
    }
    queue.delete(handle);
    if (handle.dirty) {
      this.dirtyEffectCount--;
    }
  }
  enqueue(handle) {
    const zone = handle.zone;
    if (!this.queues.has(zone)) {
      this.queues.set(zone, /* @__PURE__ */ new Set());
    }
    const queue = this.queues.get(zone);
    if (queue.has(handle)) {
      return;
    }
    queue.add(handle);
  }
  flush() {
    while (this.dirtyEffectCount > 0) {
      let ranOneEffect = false;
      for (const [zone, queue] of this.queues) {
        if (zone === null) {
          ranOneEffect || (ranOneEffect = this.flushQueue(queue));
        } else {
          ranOneEffect || (ranOneEffect = zone.run(() => this.flushQueue(queue)));
        }
      }
      if (!ranOneEffect) {
        this.dirtyEffectCount = 0;
      }
    }
  }
  flushQueue(queue) {
    let ranOneEffect = false;
    for (const handle of queue) {
      if (!handle.dirty) {
        continue;
      }
      this.dirtyEffectCount--;
      ranOneEffect = true;
      handle.run();
    }
    return ranOneEffect;
  }
}
/**
 * @license Angular v21.1.4
 * (c) 2010-2026 Google LLC. https://angular.dev/
 * License: MIT
 */
function computed$3(computation, options) {
  const getter = createComputed$1(computation, options == null ? void 0 : options.equal);
  if (ngDevMode) {
    getter.toString = () => `[Computed: ${getter()}]`;
    getter[SIGNAL].debugName = options == null ? void 0 : options.debugName;
  }
  return getter;
}
var ae;
function Ne(e2) {
  ae = e2;
}
var it = 0;
function H(e2, t2) {
  return { isSubscriber: e2, tag: t2, id: it++, alive: true };
}
function Ue(e2, t2) {
  if (!e2.links) e2.links = t2;
  else {
    let n2 = e2.links;
    n2 instanceof Set || (n2 = /* @__PURE__ */ new Set([n2]), e2.links = n2), n2.add(t2);
  }
}
function $e(e2, t2) {
  e2.alive && t2.alive && (Ue(e2, t2), Ue(t2, e2));
}
function se(e2, t2) {
  t2.delete(e2), t2.add(e2);
}
function X(e2) {
  ae(e2);
}
function he(e2, t2) {
  if (e2.links) if (e2.links instanceof Set) for (let n2 of e2.links.keys()) se(n2, t2);
  else se(e2.links, t2);
}
function _e(e2) {
  if (e2.links) if (e2.links instanceof Set) for (let t2 of e2.links.keys()) ae(t2);
  else ae(e2.links);
}
function ke(e2) {
  if (e2.links) {
    if (e2.links instanceof Set) {
      for (let t2 of e2.links.keys()) t2.links instanceof Set ? t2.links.delete(e2) : t2.links = void 0;
      e2.links.clear();
    }
    e2.links = void 0;
  }
}
function N(e2) {
  e2.alive && (e2.alive = false, e2.isSubscriber && ke(e2), e2.links = void 0);
}
var ct = 1, xe = false, Ke = false, $ = [], W = null, We = null, at = 5, be = 0, st = 300, le = null, ue = null, lt = 1073741823;
function ut() {
  let e2 = new MessageChannel(), t2 = e2.port2;
  if (le = () => t2.postMessage(null), e2.port1.onmessage = () => {
    if (ue !== null) {
      let n2 = performance.now();
      be = n2 + at;
      let o2 = true;
      try {
        ue(o2, n2) ? t2.postMessage(null) : ue = null;
      } catch (r2) {
        throw t2.postMessage(null), r2;
      }
    }
  }, typeof navigator != "undefined" && navigator.scheduling && navigator.scheduling.isInputPending) {
    let { scheduling: n2 } = navigator;
    We = () => {
      let o2 = performance.now();
      return o2 >= be ? n2.isInputPending() ? true : o2 >= st : false;
    };
  } else We = () => performance.now() >= be;
}
function ft(e2, t2) {
  function n2() {
    let o2 = 0, r2 = e2.length - 1;
    for (; o2 <= r2; ) {
      let c2 = r2 + o2 >> 1, i2 = t2.expirationTime - e2[c2].expirationTime;
      if (i2 > 0) o2 = c2 + 1;
      else if (i2 < 0) r2 = c2 - 1;
      else return c2;
    }
    return o2;
  }
  e2.splice(n2(), 0, t2);
}
function pt(e2, t2) {
  let n2 = t2;
  for (W = $[0] || null; W !== null && !(W.expirationTime > n2 && (!e2 || We())); ) {
    let o2 = W.fn;
    if (o2 !== null) {
      W.fn = null;
      let r2 = W.expirationTime <= n2;
      o2(r2), n2 = performance.now(), W === $[0] && $.shift();
    } else $.shift();
    W = $[0] || null;
  }
  return W !== null;
}
function dt(e2, t2) {
  xe = false, Ke = true;
  try {
    return pt(e2, t2);
  } finally {
    W = null, Ke = false;
  }
}
function Ce(e2, t2) {
  le || ut();
  let n2 = performance.now(), o2 = lt;
  let r2 = { id: ct++, fn: e2, startTime: n2, expirationTime: n2 + o2 };
  return ft($, r2), !xe && !Ke && (xe = true, ue = dt, le && le()), r2;
}
function fe(e2) {
  e2.fn = null;
}
var { is: _, assign: ge } = Object, mt = 1, ze = 2, Fe = 4, Ge = 8, l, R, v, T, p;
function S$1(e2) {
  let t2 = v, n2 = p, o2 = T;
  return (...r2) => {
    let c2 = v, i2 = p, a2 = T;
    v = t2, p = n2, T = o2;
    try {
      return e2(...r2);
    } finally {
      T = a2, p = i2, v = c2;
    }
  };
}
function d(e2) {
  return p && p.add(e2), e2;
}
function kt(e2) {
  for (let t2 of e2) t2();
}
function M(e2) {
  let t2 = /* @__PURE__ */ new Set(), n2 = p;
  p = t2;
  try {
    e2();
  } finally {
    p = n2;
  }
  let o2 = true;
  return d(() => {
    if (o2 && (o2 = false, t2.size)) {
      let r2 = l;
      l = void 0;
      try {
        kt(t2);
      } finally {
        l = r2;
      }
    }
  });
}
function xt(e2, t2) {
  for (let n2 of e2) n2(t2);
}
function Q(e2, t2) {
  if (e2) {
    let { calls: n2, parent: o2 } = e2;
    if (n2 && n2.size) {
      let r2 = l;
      l = void 0;
      try {
        xt(n2.keys(), t2);
      } catch (c2) {
        Q(o2, c2), Q(o2, t2);
      } finally {
        l = r2;
      }
    } else Q(o2, t2);
  } else throw t2;
}
function m() {
  return H(false, mt);
}
function b(e2) {
  p && p.add(() => N(e2));
}
function h(e2) {
  $e(e2, l);
}
function At(e2) {
  for (let t2 of e2) t2.alive && (t2.isSubscriber ? X(t2) : _e(t2));
}
function Ae(e2) {
  R = e2;
  try {
    At(e2);
  } finally {
    R = void 0;
  }
}
function u(e2) {
  if (e2.alive) if (R) he(e2, R);
  else {
    let t2 = /* @__PURE__ */ new Set();
    he(e2, t2), Ae(t2);
  }
}
function B(e2, ...t2) {
  if (R) e2(...t2);
  else {
    let n2 = /* @__PURE__ */ new Set();
    R = n2;
    try {
      e2(...t2);
    } finally {
      R = void 0;
    }
    Ae(n2);
  }
}
function Ee(e2) {
  e2.cleanup && (B(e2.cleanup), e2.cleanup = void 0), e2.context = void 0, e2.errorBoundary = void 0;
}
function g(e2) {
  let t2 = ge(H(true, Ge), { callback: e2, context: T, errorBoundary: v });
  return X(t2), d(() => {
    t2.alive && (Ee(t2), t2.callback = void 0, N(t2));
  });
}
function L(e2, t2, n2 = _) {
  let o2, r2, c2;
  return () => {
    let i2 = e2(), a2 = o2 == null ? void 0 : o2.current;
    if ((o2 && !n2(i2, o2.current) || !o2) && (c2 && c2(), c2 = M(() => {
      o2 = { current: i2 }, r2 = { current: t2(i2, a2) };
    })), !r2) throw new Error("Unexpected missing result");
    return r2.current;
  };
}
function De(e2, t2 = _) {
  let n2 = m();
  return b(n2), [() => (l && h(n2), e2), (o2) => {
    t2(o2, e2) || (e2 = o2, u(n2));
  }];
}
function we(e2, t2 = _) {
  let n2 = m();
  b(n2);
  let o2, r2 = true, c2 = true, i2 = S$1(() => {
    g(L(e2, (a2) => {
      o2 = a2, r2 ? r2 = false : u(n2);
    }, t2));
  });
  return () => (c2 && (i2(), c2 = false), l && h(n2), o2);
}
function Se(e2, t2) {
  ke(e2);
  let n2 = T, o2 = l, r2 = v;
  v = e2.errorBoundary, l = e2, T = e2.context;
  try {
    t2(e2);
  } catch (c2) {
    Q(e2.errorBoundary, c2);
  } finally {
    T = n2, l = o2, v = r2;
  }
}
function Vt(e2, t2) {
  e2.cleanup && e2.cleanup(), e2.cleanup = M(() => {
    e2.current = t2(e2.current);
  });
}
function Lt(e2) {
  let { process: t2 } = e2;
  t2 && B(Vt, e2, t2);
}
function Ot(e2, t2) {
  e2.cleanup && e2.cleanup(), e2.cleanup = M(t2);
}
function Ye(e2) {
  let { callback: t2 } = e2;
  t2 && B(Ot, e2, t2);
}
function Pt(e2) {
  let t2 = S$1(() => {
    Se(e2, Ye);
  });
  e2.timeout && fe(e2.timeout), e2.timeout = Ce(t2);
}
function It(e2) {
  switch (e2.tag) {
    case ze:
      Se(e2, Lt);
      break;
    case Fe:
      Pt(e2);
      break;
    case Ge:
      Se(e2, Ye);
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
function die(error) {
  for (var _len = arguments.length, args = new Array(_len > 1 ? _len - 1 : 0), _key = 1; _key < _len; _key++) {
    args[_key - 1] = arguments[_key];
  }
  throw new Error(typeof error === "number" ? "[MobX] minified error nr: " + error + (args.length ? " " + args.map(String).join(",") : "") + ". Find the full error at: https://github.com/mobxjs/mobx/blob/main/packages/mobx/src/errors.ts" : "[MobX] " + error);
}
var mockGlobal = {};
function getGlobal() {
  if (typeof globalThis !== "undefined") {
    return globalThis;
  }
  if (typeof window !== "undefined") {
    return window;
  }
  if (typeof global !== "undefined") {
    return global;
  }
  if (typeof self !== "undefined") {
    return self;
  }
  return mockGlobal;
}
var assign$1 = Object.assign;
var getDescriptor = Object.getOwnPropertyDescriptor;
var defineProperty = Object.defineProperty;
var objectPrototype = Object.prototype;
var EMPTY_ARRAY = [];
Object.freeze(EMPTY_ARRAY);
var EMPTY_OBJECT = {};
Object.freeze(EMPTY_OBJECT);
var hasProxy = typeof Proxy !== "undefined";
var plainObjectString = /* @__PURE__ */ Object.toString();
function assertProxies() {
  if (!hasProxy) {
    die("Proxy not available");
  }
}
function once(func) {
  var invoked = false;
  return function() {
    if (invoked) {
      return;
    }
    invoked = true;
    return func.apply(this, arguments);
  };
}
var noop$3 = function noop2() {
};
function isFunction$2(fn) {
  return typeof fn === "function";
}
function isStringish(value2) {
  var t2 = typeof value2;
  switch (t2) {
    case "string":
    case "symbol":
    case "number":
      return true;
  }
  return false;
}
function isObject$1(value2) {
  return value2 !== null && typeof value2 === "object";
}
function isPlainObject(value2) {
  if (!isObject$1(value2)) {
    return false;
  }
  var proto = Object.getPrototypeOf(value2);
  if (proto == null) {
    return true;
  }
  var protoConstructor = Object.hasOwnProperty.call(proto, "constructor") && proto.constructor;
  return typeof protoConstructor === "function" && protoConstructor.toString() === plainObjectString;
}
function isGenerator(obj) {
  var constructor = obj == null ? void 0 : obj.constructor;
  if (!constructor) {
    return false;
  }
  if ("GeneratorFunction" === constructor.name || "GeneratorFunction" === constructor.displayName) {
    return true;
  }
  return false;
}
function addHiddenProp(object2, propName, value2) {
  defineProperty(object2, propName, {
    enumerable: false,
    writable: true,
    configurable: true,
    value: value2
  });
}
function addHiddenFinalProp(object2, propName, value2) {
  defineProperty(object2, propName, {
    enumerable: false,
    writable: false,
    configurable: true,
    value: value2
  });
}
function createInstanceofPredicate(name, theClass) {
  var propName = "isMobX" + name;
  theClass.prototype[propName] = true;
  return function(x) {
    return isObject$1(x) && x[propName] === true;
  };
}
function isES6Map(thing) {
  return thing != null && Object.prototype.toString.call(thing) === "[object Map]";
}
function isPlainES6Map(thing) {
  var mapProto = Object.getPrototypeOf(thing);
  var objectProto = Object.getPrototypeOf(mapProto);
  var nullProto = Object.getPrototypeOf(objectProto);
  return nullProto === null;
}
function isES6Set(thing) {
  return thing != null && Object.prototype.toString.call(thing) === "[object Set]";
}
var hasGetOwnPropertySymbols = typeof Object.getOwnPropertySymbols !== "undefined";
function getPlainObjectKeys(object2) {
  var keys2 = Object.keys(object2);
  if (!hasGetOwnPropertySymbols) {
    return keys2;
  }
  var symbols = Object.getOwnPropertySymbols(object2);
  if (!symbols.length) {
    return keys2;
  }
  return [].concat(keys2, symbols.filter(function(s2) {
    return objectPrototype.propertyIsEnumerable.call(object2, s2);
  }));
}
var ownKeys = typeof Reflect !== "undefined" && Reflect.ownKeys ? Reflect.ownKeys : hasGetOwnPropertySymbols ? function(obj) {
  return Object.getOwnPropertyNames(obj).concat(Object.getOwnPropertySymbols(obj));
} : (
  /* istanbul ignore next */
  Object.getOwnPropertyNames
);
function toPrimitive(value2) {
  return value2 === null ? null : typeof value2 === "object" ? "" + value2 : value2;
}
function hasProp(target, prop) {
  return objectPrototype.hasOwnProperty.call(target, prop);
}
var getOwnPropertyDescriptors = Object.getOwnPropertyDescriptors || function getOwnPropertyDescriptors2(target) {
  var res = {};
  ownKeys(target).forEach(function(key) {
    res[key] = getDescriptor(target, key);
  });
  return res;
};
function getFlag(flags, mask) {
  return !!(flags & mask);
}
function setFlag(flags, mask, newValue) {
  if (newValue) {
    flags |= mask;
  } else {
    flags &= ~mask;
  }
  return flags;
}
function _arrayLikeToArray(r2, a2) {
  (null == a2 || a2 > r2.length) && (a2 = r2.length);
  for (var e2 = 0, n2 = Array(a2); e2 < a2; e2++) n2[e2] = r2[e2];
  return n2;
}
function _defineProperties(e2, r2) {
  for (var t2 = 0; t2 < r2.length; t2++) {
    var o2 = r2[t2];
    o2.enumerable = o2.enumerable || false, o2.configurable = true, "value" in o2 && (o2.writable = true), Object.defineProperty(e2, _toPropertyKey(o2.key), o2);
  }
}
function _createClass(e2, r2, t2) {
  return r2 && _defineProperties(e2.prototype, r2), Object.defineProperty(e2, "prototype", {
    writable: false
  }), e2;
}
function _createForOfIteratorHelperLoose(r2, e2) {
  var t2 = "undefined" != typeof Symbol && r2[Symbol.iterator] || r2["@@iterator"];
  if (t2) return (t2 = t2.call(r2)).next.bind(t2);
  if (Array.isArray(r2) || (t2 = _unsupportedIterableToArray(r2)) || e2) {
    t2 && (r2 = t2);
    var o2 = 0;
    return function() {
      return o2 >= r2.length ? {
        done: true
      } : {
        done: false,
        value: r2[o2++]
      };
    };
  }
  throw new TypeError("Invalid attempt to iterate non-iterable instance.\nIn order to be iterable, non-array objects must have a [Symbol.iterator]() method.");
}
function _extends() {
  return _extends = Object.assign ? Object.assign.bind() : function(n2) {
    for (var e2 = 1; e2 < arguments.length; e2++) {
      var t2 = arguments[e2];
      for (var r2 in t2) ({}).hasOwnProperty.call(t2, r2) && (n2[r2] = t2[r2]);
    }
    return n2;
  }, _extends.apply(null, arguments);
}
function _inheritsLoose(t2, o2) {
  t2.prototype = Object.create(o2.prototype), t2.prototype.constructor = t2, _setPrototypeOf(t2, o2);
}
function _setPrototypeOf(t2, e2) {
  return _setPrototypeOf = Object.setPrototypeOf ? Object.setPrototypeOf.bind() : function(t22, e22) {
    return t22.__proto__ = e22, t22;
  }, _setPrototypeOf(t2, e2);
}
function _toPrimitive(t2, r2) {
  if ("object" != typeof t2 || !t2) return t2;
  var e2 = t2[Symbol.toPrimitive];
  if (void 0 !== e2) {
    var i2 = e2.call(t2, r2);
    if ("object" != typeof i2) return i2;
    throw new TypeError("@@toPrimitive must return a primitive value.");
  }
  return ("string" === r2 ? String : Number)(t2);
}
function _toPropertyKey(t2) {
  var i2 = _toPrimitive(t2, "string");
  return "symbol" == typeof i2 ? i2 : i2 + "";
}
function _unsupportedIterableToArray(r2, a2) {
  if (r2) {
    if ("string" == typeof r2) return _arrayLikeToArray(r2, a2);
    var t2 = {}.toString.call(r2).slice(8, -1);
    return "Object" === t2 && r2.constructor && (t2 = r2.constructor.name), "Map" === t2 || "Set" === t2 ? Array.from(r2) : "Arguments" === t2 || /^(?:Ui|I)nt(?:8|16|32)(?:Clamped)?Array$/.test(t2) ? _arrayLikeToArray(r2, a2) : void 0;
  }
}
var storedAnnotationsSymbol = /* @__PURE__ */ Symbol("mobx-stored-annotations");
function createDecoratorAnnotation(annotation) {
  function decorator(target, property) {
    if (is20223Decorator(property)) {
      return annotation.decorate_20223_(target, property);
    } else {
      storeAnnotation(target, property, annotation);
    }
  }
  return Object.assign(decorator, annotation);
}
function storeAnnotation(prototype, key, annotation) {
  if (!hasProp(prototype, storedAnnotationsSymbol)) {
    addHiddenProp(prototype, storedAnnotationsSymbol, _extends({}, prototype[storedAnnotationsSymbol]));
  }
  if (!isOverride(annotation)) {
    prototype[storedAnnotationsSymbol][key] = annotation;
  }
}
function is20223Decorator(context2) {
  return typeof context2 == "object" && typeof context2["kind"] == "string";
}
var $mobx = /* @__PURE__ */ Symbol("mobx administration");
var Atom = /* @__PURE__ */ function() {
  function Atom2(name_) {
    if (name_ === void 0) {
      name_ = "Atom";
    }
    this.name_ = void 0;
    this.flags_ = 0;
    this.observers_ = /* @__PURE__ */ new Set();
    this.lastAccessedBy_ = 0;
    this.lowestObserverState_ = IDerivationState_.NOT_TRACKING_;
    this.onBOL = void 0;
    this.onBUOL = void 0;
    this.name_ = name_;
  }
  var _proto = Atom2.prototype;
  _proto.onBO = function onBO() {
    if (this.onBOL) {
      this.onBOL.forEach(function(listener) {
        return listener();
      });
    }
  };
  _proto.onBUO = function onBUO() {
    if (this.onBUOL) {
      this.onBUOL.forEach(function(listener) {
        return listener();
      });
    }
  };
  _proto.reportObserved = function reportObserved$1() {
    return reportObserved(this);
  };
  _proto.reportChanged = function reportChanged() {
    startBatch$1();
    propagateChanged(this);
    endBatch$1();
  };
  _proto.toString = function toString2() {
    return this.name_;
  };
  return _createClass(Atom2, [{
    key: "isBeingObserved",
    get: function get4() {
      return getFlag(this.flags_, Atom2.isBeingObservedMask_);
    },
    set: function set5(newValue) {
      this.flags_ = setFlag(this.flags_, Atom2.isBeingObservedMask_, newValue);
    }
  }, {
    key: "isPendingUnobservation",
    get: function get4() {
      return getFlag(this.flags_, Atom2.isPendingUnobservationMask_);
    },
    set: function set5(newValue) {
      this.flags_ = setFlag(this.flags_, Atom2.isPendingUnobservationMask_, newValue);
    }
  }, {
    key: "diffValue",
    get: function get4() {
      return getFlag(this.flags_, Atom2.diffValueMask_) ? 1 : 0;
    },
    set: function set5(newValue) {
      this.flags_ = setFlag(this.flags_, Atom2.diffValueMask_, newValue === 1 ? true : false);
    }
  }]);
}();
Atom.isBeingObservedMask_ = 1;
Atom.isPendingUnobservationMask_ = 2;
Atom.diffValueMask_ = 4;
var isAtom = /* @__PURE__ */ createInstanceofPredicate("Atom", Atom);
function createAtom(name, onBecomeObservedHandler, onBecomeUnobservedHandler) {
  if (onBecomeObservedHandler === void 0) {
    onBecomeObservedHandler = noop$3;
  }
  if (onBecomeUnobservedHandler === void 0) {
    onBecomeUnobservedHandler = noop$3;
  }
  var atom = new Atom(name);
  if (onBecomeObservedHandler !== noop$3) {
    onBecomeObserved(atom, onBecomeObservedHandler);
  }
  if (onBecomeUnobservedHandler !== noop$3) {
    onBecomeUnobserved(atom, onBecomeUnobservedHandler);
  }
  return atom;
}
function structuralComparer(a2, b2) {
  return deepEqual(a2, b2);
}
function defaultComparer(a2, b2) {
  if (Object.is) {
    return Object.is(a2, b2);
  }
  return a2 === b2 ? a2 !== 0 || 1 / a2 === 1 / b2 : a2 !== a2 && b2 !== b2;
}
var comparer = {
  structural: structuralComparer,
  "default": defaultComparer
};
function deepEnhancer(v2, _14, name) {
  if (isObservable(v2)) {
    return v2;
  }
  if (Array.isArray(v2)) {
    return observable.array(v2, {
      name
    });
  }
  if (isPlainObject(v2)) {
    return observable.object(v2, void 0, {
      name
    });
  }
  if (isES6Map(v2)) {
    return observable.map(v2, {
      name
    });
  }
  if (isES6Set(v2)) {
    return observable.set(v2, {
      name
    });
  }
  if (typeof v2 === "function" && !isAction(v2) && !isFlow(v2)) {
    if (isGenerator(v2)) {
      return flow(v2);
    } else {
      return autoAction(name, v2);
    }
  }
  return v2;
}
function shallowEnhancer(v2, _14, name) {
  if (v2 === void 0 || v2 === null) {
    return v2;
  }
  if (isObservableObject(v2) || isObservableArray(v2) || isObservableMap(v2) || isObservableSet(v2)) {
    return v2;
  }
  if (Array.isArray(v2)) {
    return observable.array(v2, {
      name,
      deep: false
    });
  }
  if (isPlainObject(v2)) {
    return observable.object(v2, void 0, {
      name,
      deep: false
    });
  }
  if (isES6Map(v2)) {
    return observable.map(v2, {
      name,
      deep: false
    });
  }
  if (isES6Set(v2)) {
    return observable.set(v2, {
      name,
      deep: false
    });
  }
}
function referenceEnhancer(newValue) {
  return newValue;
}
function refStructEnhancer(v2, oldValue) {
  if (deepEqual(v2, oldValue)) {
    return oldValue;
  }
  return v2;
}
var OVERRIDE = "override";
function isOverride(annotation) {
  return annotation.annotationType_ === OVERRIDE;
}
function createActionAnnotation(name, options) {
  return {
    annotationType_: name,
    options_: options,
    make_: make_$1,
    extend_: extend_$1,
    decorate_20223_: decorate_20223_$1
  };
}
function make_$1(adm, key, descriptor, source2) {
  var _this$options_;
  if ((_this$options_ = this.options_) != null && _this$options_.bound) {
    return this.extend_(adm, key, descriptor, false) === null ? 0 : 1;
  }
  if (source2 === adm.target_) {
    return this.extend_(adm, key, descriptor, false) === null ? 0 : 2;
  }
  if (isAction(descriptor.value)) {
    return 1;
  }
  var actionDescriptor = createActionDescriptor(adm, this, key, descriptor, false);
  defineProperty(source2, key, actionDescriptor);
  return 2;
}
function extend_$1(adm, key, descriptor, proxyTrap) {
  var actionDescriptor = createActionDescriptor(adm, this, key, descriptor);
  return adm.defineProperty_(key, actionDescriptor, proxyTrap);
}
function decorate_20223_$1(mthd, context2) {
  var kind = context2.kind, name = context2.name, addInitializer = context2.addInitializer;
  var ann = this;
  var _createAction = function _createAction2(m2) {
    var _ann$options_$name, _ann$options_, _ann$options_$autoAct, _ann$options_2;
    return createAction((_ann$options_$name = (_ann$options_ = ann.options_) == null ? void 0 : _ann$options_.name) != null ? _ann$options_$name : name.toString(), m2, (_ann$options_$autoAct = (_ann$options_2 = ann.options_) == null ? void 0 : _ann$options_2.autoAction) != null ? _ann$options_$autoAct : false);
  };
  if (kind == "field") {
    return function(initMthd) {
      var _ann$options_3;
      var mthd2 = initMthd;
      if (!isAction(mthd2)) {
        mthd2 = _createAction(mthd2);
      }
      if ((_ann$options_3 = ann.options_) != null && _ann$options_3.bound) {
        mthd2 = mthd2.bind(this);
        mthd2.isMobxAction = true;
      }
      return mthd2;
    };
  }
  if (kind == "method") {
    var _this$options_2;
    if (!isAction(mthd)) {
      mthd = _createAction(mthd);
    }
    if ((_this$options_2 = this.options_) != null && _this$options_2.bound) {
      addInitializer(function() {
        var self2 = this;
        var bound = self2[name].bind(self2);
        bound.isMobxAction = true;
        self2[name] = bound;
      });
    }
    return mthd;
  }
  die("Cannot apply '" + ann.annotationType_ + "' to '" + String(name) + "' (kind: " + kind + "):" + ("\n'" + ann.annotationType_ + "' can only be used on properties with a function value."));
}
function assertActionDescriptor(adm, _ref, key, _ref2) {
  _ref.annotationType_;
  _ref2.value;
}
function createActionDescriptor(adm, annotation, key, descriptor, safeDescriptors) {
  var _annotation$options_, _annotation$options_$, _annotation$options_2, _annotation$options_$2, _annotation$options_3, _annotation$options_4, _adm$proxy_2;
  if (safeDescriptors === void 0) {
    safeDescriptors = globalState.safeDescriptors;
  }
  assertActionDescriptor(adm, annotation, key, descriptor);
  var value2 = descriptor.value;
  if ((_annotation$options_ = annotation.options_) != null && _annotation$options_.bound) {
    var _adm$proxy_;
    value2 = value2.bind((_adm$proxy_ = adm.proxy_) != null ? _adm$proxy_ : adm.target_);
  }
  return {
    value: createAction(
      (_annotation$options_$ = (_annotation$options_2 = annotation.options_) == null ? void 0 : _annotation$options_2.name) != null ? _annotation$options_$ : key.toString(),
      value2,
      (_annotation$options_$2 = (_annotation$options_3 = annotation.options_) == null ? void 0 : _annotation$options_3.autoAction) != null ? _annotation$options_$2 : false,
      // https://github.com/mobxjs/mobx/discussions/3140
      (_annotation$options_4 = annotation.options_) != null && _annotation$options_4.bound ? (_adm$proxy_2 = adm.proxy_) != null ? _adm$proxy_2 : adm.target_ : void 0
    ),
    // Non-configurable for classes
    // prevents accidental field redefinition in subclass
    configurable: safeDescriptors ? adm.isPlainObject_ : true,
    // https://github.com/mobxjs/mobx/pull/2641#issuecomment-737292058
    enumerable: false,
    // Non-obsevable, therefore non-writable
    // Also prevents rewriting in subclass constructor
    writable: safeDescriptors ? false : true
  };
}
function createFlowAnnotation(name, options) {
  return {
    annotationType_: name,
    options_: options,
    make_: make_$2,
    extend_: extend_$2,
    decorate_20223_: decorate_20223_$2
  };
}
function make_$2(adm, key, descriptor, source2) {
  var _this$options_;
  if (source2 === adm.target_) {
    return this.extend_(adm, key, descriptor, false) === null ? 0 : 2;
  }
  if ((_this$options_ = this.options_) != null && _this$options_.bound && (!hasProp(adm.target_, key) || !isFlow(adm.target_[key]))) {
    if (this.extend_(adm, key, descriptor, false) === null) {
      return 0;
    }
  }
  if (isFlow(descriptor.value)) {
    return 1;
  }
  var flowDescriptor = createFlowDescriptor(adm, this, key, descriptor, false, false);
  defineProperty(source2, key, flowDescriptor);
  return 2;
}
function extend_$2(adm, key, descriptor, proxyTrap) {
  var _this$options_2;
  var flowDescriptor = createFlowDescriptor(adm, this, key, descriptor, (_this$options_2 = this.options_) == null ? void 0 : _this$options_2.bound);
  return adm.defineProperty_(key, flowDescriptor, proxyTrap);
}
function decorate_20223_$2(mthd, context2) {
  var _this$options_3;
  var name = context2.name, addInitializer = context2.addInitializer;
  if (!isFlow(mthd)) {
    mthd = flow(mthd);
  }
  if ((_this$options_3 = this.options_) != null && _this$options_3.bound) {
    addInitializer(function() {
      var self2 = this;
      var bound = self2[name].bind(self2);
      bound.isMobXFlow = true;
      self2[name] = bound;
    });
  }
  return mthd;
}
function assertFlowDescriptor(adm, _ref, key, _ref2) {
  _ref.annotationType_;
  _ref2.value;
}
function createFlowDescriptor(adm, annotation, key, descriptor, bound, safeDescriptors) {
  if (safeDescriptors === void 0) {
    safeDescriptors = globalState.safeDescriptors;
  }
  assertFlowDescriptor(adm, annotation, key, descriptor);
  var value2 = descriptor.value;
  if (!isFlow(value2)) {
    value2 = flow(value2);
  }
  if (bound) {
    var _adm$proxy_;
    value2 = value2.bind((_adm$proxy_ = adm.proxy_) != null ? _adm$proxy_ : adm.target_);
    value2.isMobXFlow = true;
  }
  return {
    value: value2,
    // Non-configurable for classes
    // prevents accidental field redefinition in subclass
    configurable: safeDescriptors ? adm.isPlainObject_ : true,
    // https://github.com/mobxjs/mobx/pull/2641#issuecomment-737292058
    enumerable: false,
    // Non-obsevable, therefore non-writable
    // Also prevents rewriting in subclass constructor
    writable: safeDescriptors ? false : true
  };
}
function createComputedAnnotation(name, options) {
  return {
    annotationType_: name,
    options_: options,
    make_: make_$3,
    extend_: extend_$3,
    decorate_20223_: decorate_20223_$3
  };
}
function make_$3(adm, key, descriptor) {
  return this.extend_(adm, key, descriptor, false) === null ? 0 : 1;
}
function extend_$3(adm, key, descriptor, proxyTrap) {
  assertComputedDescriptor(adm, this, key, descriptor);
  return adm.defineComputedProperty_(key, _extends({}, this.options_, {
    get: descriptor.get,
    set: descriptor.set
  }), proxyTrap);
}
function decorate_20223_$3(get4, context2) {
  var ann = this;
  var key = context2.name, addInitializer = context2.addInitializer;
  addInitializer(function() {
    var adm = asObservableObject(this)[$mobx];
    var options = _extends({}, ann.options_, {
      get: get4,
      context: this
    });
    options.name || (options.name = "ObservableObject." + key.toString());
    adm.values_.set(key, new ComputedValue(options));
  });
  return function() {
    return this[$mobx].getObservablePropValue_(key);
  };
}
function assertComputedDescriptor(adm, _ref, key, _ref2) {
  _ref.annotationType_;
  _ref2.get;
}
function createObservableAnnotation(name, options) {
  return {
    annotationType_: name,
    options_: options,
    make_: make_$4,
    extend_: extend_$4,
    decorate_20223_: decorate_20223_$4
  };
}
function make_$4(adm, key, descriptor) {
  return this.extend_(adm, key, descriptor, false) === null ? 0 : 1;
}
function extend_$4(adm, key, descriptor, proxyTrap) {
  var _this$options_$enhanc, _this$options_;
  assertObservableDescriptor(adm, this);
  return adm.defineObservableProperty_(key, descriptor.value, (_this$options_$enhanc = (_this$options_ = this.options_) == null ? void 0 : _this$options_.enhancer) != null ? _this$options_$enhanc : deepEnhancer, proxyTrap);
}
function decorate_20223_$4(desc, context2) {
  var ann = this;
  var kind = context2.kind, name = context2.name;
  var initializedObjects = /* @__PURE__ */ new WeakSet();
  function initializeObservable(target, value2) {
    var _ann$options_$enhance, _ann$options_;
    var adm = asObservableObject(target)[$mobx];
    var observable2 = new ObservableValue(value2, (_ann$options_$enhance = (_ann$options_ = ann.options_) == null ? void 0 : _ann$options_.enhancer) != null ? _ann$options_$enhance : deepEnhancer, "ObservableObject." + name.toString());
    adm.values_.set(name, observable2);
    initializedObjects.add(target);
  }
  if (kind == "accessor") {
    return {
      get: function get4() {
        if (!initializedObjects.has(this)) {
          initializeObservable(this, desc.get.call(this));
        }
        return this[$mobx].getObservablePropValue_(name);
      },
      set: function set5(value2) {
        if (!initializedObjects.has(this)) {
          initializeObservable(this, value2);
        }
        return this[$mobx].setObservablePropValue_(name, value2);
      },
      init: function init(value2) {
        if (!initializedObjects.has(this)) {
          initializeObservable(this, value2);
        }
        return value2;
      }
    };
  }
  return;
}
function assertObservableDescriptor(adm, _ref, key, descriptor) {
  _ref.annotationType_;
}
var AUTO = "true";
var autoAnnotation = /* @__PURE__ */ createAutoAnnotation();
function createAutoAnnotation(options) {
  return {
    annotationType_: AUTO,
    options_: options,
    make_: make_$5,
    extend_: extend_$5,
    decorate_20223_: decorate_20223_$5
  };
}
function make_$5(adm, key, descriptor, source2) {
  var _this$options_3, _this$options_4;
  if (descriptor.get) {
    return computed$2.make_(adm, key, descriptor, source2);
  }
  if (descriptor.set) {
    var set5 = isAction(descriptor.set) ? descriptor.set : createAction(key.toString(), descriptor.set);
    if (source2 === adm.target_) {
      return adm.defineProperty_(key, {
        configurable: globalState.safeDescriptors ? adm.isPlainObject_ : true,
        set: set5
      }) === null ? 0 : 2;
    }
    defineProperty(source2, key, {
      configurable: true,
      set: set5
    });
    return 2;
  }
  if (source2 !== adm.target_ && typeof descriptor.value === "function") {
    var _this$options_2;
    if (isGenerator(descriptor.value)) {
      var _this$options_;
      var flowAnnotation2 = (_this$options_ = this.options_) != null && _this$options_.autoBind ? flow.bound : flow;
      return flowAnnotation2.make_(adm, key, descriptor, source2);
    }
    var actionAnnotation2 = (_this$options_2 = this.options_) != null && _this$options_2.autoBind ? autoAction.bound : autoAction;
    return actionAnnotation2.make_(adm, key, descriptor, source2);
  }
  var observableAnnotation2 = ((_this$options_3 = this.options_) == null ? void 0 : _this$options_3.deep) === false ? observable.ref : observable;
  if (typeof descriptor.value === "function" && (_this$options_4 = this.options_) != null && _this$options_4.autoBind) {
    var _adm$proxy_;
    descriptor.value = descriptor.value.bind((_adm$proxy_ = adm.proxy_) != null ? _adm$proxy_ : adm.target_);
  }
  return observableAnnotation2.make_(adm, key, descriptor, source2);
}
function extend_$5(adm, key, descriptor, proxyTrap) {
  var _this$options_5, _this$options_6;
  if (descriptor.get) {
    return computed$2.extend_(adm, key, descriptor, proxyTrap);
  }
  if (descriptor.set) {
    return adm.defineProperty_(key, {
      configurable: globalState.safeDescriptors ? adm.isPlainObject_ : true,
      set: createAction(key.toString(), descriptor.set)
    }, proxyTrap);
  }
  if (typeof descriptor.value === "function" && (_this$options_5 = this.options_) != null && _this$options_5.autoBind) {
    var _adm$proxy_2;
    descriptor.value = descriptor.value.bind((_adm$proxy_2 = adm.proxy_) != null ? _adm$proxy_2 : adm.target_);
  }
  var observableAnnotation2 = ((_this$options_6 = this.options_) == null ? void 0 : _this$options_6.deep) === false ? observable.ref : observable;
  return observableAnnotation2.extend_(adm, key, descriptor, proxyTrap);
}
function decorate_20223_$5(desc, context2) {
  die("'" + this.annotationType_ + "' cannot be used as a decorator");
}
var OBSERVABLE = "observable";
var OBSERVABLE_REF = "observable.ref";
var OBSERVABLE_SHALLOW = "observable.shallow";
var OBSERVABLE_STRUCT = "observable.struct";
var defaultCreateObservableOptions = {
  deep: true,
  name: void 0,
  defaultDecorator: void 0,
  proxy: true
};
Object.freeze(defaultCreateObservableOptions);
function asCreateObservableOptions(thing) {
  return thing || defaultCreateObservableOptions;
}
var observableAnnotation = /* @__PURE__ */ createObservableAnnotation(OBSERVABLE);
var observableRefAnnotation = /* @__PURE__ */ createObservableAnnotation(OBSERVABLE_REF, {
  enhancer: referenceEnhancer
});
var observableShallowAnnotation = /* @__PURE__ */ createObservableAnnotation(OBSERVABLE_SHALLOW, {
  enhancer: shallowEnhancer
});
var observableStructAnnotation = /* @__PURE__ */ createObservableAnnotation(OBSERVABLE_STRUCT, {
  enhancer: refStructEnhancer
});
var observableDecoratorAnnotation = /* @__PURE__ */ createDecoratorAnnotation(observableAnnotation);
function getEnhancerFromOptions(options) {
  return options.deep === true ? deepEnhancer : options.deep === false ? referenceEnhancer : getEnhancerFromAnnotation(options.defaultDecorator);
}
function getAnnotationFromOptions(options) {
  var _options$defaultDecor;
  return options ? (_options$defaultDecor = options.defaultDecorator) != null ? _options$defaultDecor : createAutoAnnotation(options) : void 0;
}
function getEnhancerFromAnnotation(annotation) {
  var _annotation$options_$, _annotation$options_;
  return !annotation ? deepEnhancer : (_annotation$options_$ = (_annotation$options_ = annotation.options_) == null ? void 0 : _annotation$options_.enhancer) != null ? _annotation$options_$ : deepEnhancer;
}
function createObservable(v2, arg2, arg3) {
  if (is20223Decorator(arg2)) {
    return observableAnnotation.decorate_20223_(v2, arg2);
  }
  if (isStringish(arg2)) {
    storeAnnotation(v2, arg2, observableAnnotation);
    return;
  }
  if (isObservable(v2)) {
    return v2;
  }
  if (isPlainObject(v2)) {
    return observable.object(v2, arg2, arg3);
  }
  if (Array.isArray(v2)) {
    return observable.array(v2, arg2);
  }
  if (isES6Map(v2)) {
    return observable.map(v2, arg2);
  }
  if (isES6Set(v2)) {
    return observable.set(v2, arg2);
  }
  if (typeof v2 === "object" && v2 !== null) {
    return v2;
  }
  return observable.box(v2, arg2);
}
assign$1(createObservable, observableDecoratorAnnotation);
var observableFactories = {
  box: function box(value2, options) {
    var o2 = asCreateObservableOptions(options);
    return new ObservableValue(value2, getEnhancerFromOptions(o2), o2.name, true, o2.equals);
  },
  array: function array(initialValues, options) {
    var o2 = asCreateObservableOptions(options);
    return (globalState.useProxies === false || o2.proxy === false ? createLegacyArray : createObservableArray)(initialValues, getEnhancerFromOptions(o2), o2.name);
  },
  map: function map(initialValues, options) {
    var o2 = asCreateObservableOptions(options);
    return new ObservableMap(initialValues, getEnhancerFromOptions(o2), o2.name);
  },
  set: function set(initialValues, options) {
    var o2 = asCreateObservableOptions(options);
    return new ObservableSet(initialValues, getEnhancerFromOptions(o2), o2.name);
  },
  object: function object(props, decorators, options) {
    return initObservable(function() {
      return extendObservable(globalState.useProxies === false || (options == null ? void 0 : options.proxy) === false ? asObservableObject({}, options) : asDynamicObservableObject({}, options), props, decorators);
    });
  },
  ref: /* @__PURE__ */ createDecoratorAnnotation(observableRefAnnotation),
  shallow: /* @__PURE__ */ createDecoratorAnnotation(observableShallowAnnotation),
  deep: observableDecoratorAnnotation,
  struct: /* @__PURE__ */ createDecoratorAnnotation(observableStructAnnotation)
};
var observable = /* @__PURE__ */ assign$1(createObservable, observableFactories);
var COMPUTED = "computed";
var COMPUTED_STRUCT = "computed.struct";
var computedAnnotation = /* @__PURE__ */ createComputedAnnotation(COMPUTED);
var computedStructAnnotation = /* @__PURE__ */ createComputedAnnotation(COMPUTED_STRUCT, {
  equals: comparer.structural
});
var computed$2 = function computed2(arg1, arg2) {
  if (is20223Decorator(arg2)) {
    return computedAnnotation.decorate_20223_(arg1, arg2);
  }
  if (isStringish(arg2)) {
    return storeAnnotation(arg1, arg2, computedAnnotation);
  }
  if (isPlainObject(arg1)) {
    return createDecoratorAnnotation(createComputedAnnotation(COMPUTED, arg1));
  }
  var opts = isPlainObject(arg2) ? arg2 : {};
  opts.get = arg1;
  opts.name || (opts.name = arg1.name || "");
  return new ComputedValue(opts);
};
Object.assign(computed$2, computedAnnotation);
computed$2.struct = /* @__PURE__ */ createDecoratorAnnotation(computedStructAnnotation);
var _getDescriptor$config, _getDescriptor;
var currentActionId = 0;
var nextActionId = 1;
var isFunctionNameConfigurable = (_getDescriptor$config = (_getDescriptor = /* @__PURE__ */ getDescriptor(function() {
}, "name")) == null ? void 0 : _getDescriptor.configurable) != null ? _getDescriptor$config : false;
var tmpNameDescriptor = {
  value: "action",
  configurable: true,
  writable: false,
  enumerable: false
};
function createAction(actionName, fn, autoAction2, ref) {
  if (autoAction2 === void 0) {
    autoAction2 = false;
  }
  function res() {
    return executeAction(actionName, autoAction2, fn, ref || this, arguments);
  }
  res.isMobxAction = true;
  res.toString = function() {
    return fn.toString();
  };
  if (isFunctionNameConfigurable) {
    tmpNameDescriptor.value = actionName;
    defineProperty(res, "name", tmpNameDescriptor);
  }
  return res;
}
function executeAction(actionName, canRunAsDerivation, fn, scope, args) {
  var runInfo = _startAction(actionName, canRunAsDerivation);
  try {
    return fn.apply(scope, args);
  } catch (err) {
    runInfo.error_ = err;
    throw err;
  } finally {
    _endAction(runInfo);
  }
}
function _startAction(actionName, canRunAsDerivation, scope, args) {
  var notifySpy_ = false;
  var startTime_ = 0;
  var prevDerivation_ = globalState.trackingDerivation;
  var runAsAction = !canRunAsDerivation || !prevDerivation_;
  startBatch$1();
  var prevAllowStateChanges_ = globalState.allowStateChanges;
  if (runAsAction) {
    untrackedStart();
    prevAllowStateChanges_ = allowStateChangesStart(true);
  }
  var prevAllowStateReads_ = allowStateReadsStart(true);
  var runInfo = {
    runAsAction_: runAsAction,
    prevDerivation_,
    prevAllowStateChanges_,
    prevAllowStateReads_,
    notifySpy_,
    startTime_,
    actionId_: nextActionId++,
    parentActionId_: currentActionId
  };
  currentActionId = runInfo.actionId_;
  return runInfo;
}
function _endAction(runInfo) {
  if (currentActionId !== runInfo.actionId_) {
    die(30);
  }
  currentActionId = runInfo.parentActionId_;
  if (runInfo.error_ !== void 0) {
    globalState.suppressReactionErrors = true;
  }
  allowStateChangesEnd(runInfo.prevAllowStateChanges_);
  allowStateReadsEnd(runInfo.prevAllowStateReads_);
  endBatch$1();
  if (runInfo.runAsAction_) {
    untrackedEnd(runInfo.prevDerivation_);
  }
  globalState.suppressReactionErrors = false;
}
function allowStateChangesStart(allowStateChanges2) {
  var prev = globalState.allowStateChanges;
  globalState.allowStateChanges = allowStateChanges2;
  return prev;
}
function allowStateChangesEnd(prev) {
  globalState.allowStateChanges = prev;
}
var ObservableValue = /* @__PURE__ */ function(_Atom) {
  function ObservableValue2(value2, enhancer, name_, notifySpy, equals2) {
    var _this;
    if (name_ === void 0) {
      name_ = "ObservableValue";
    }
    if (equals2 === void 0) {
      equals2 = comparer["default"];
    }
    _this = _Atom.call(this, name_) || this;
    _this.enhancer = void 0;
    _this.name_ = void 0;
    _this.equals = void 0;
    _this.hasUnreportedChange_ = false;
    _this.interceptors_ = void 0;
    _this.changeListeners_ = void 0;
    _this.value_ = void 0;
    _this.dehancer = void 0;
    _this.enhancer = enhancer;
    _this.name_ = name_;
    _this.equals = equals2;
    _this.value_ = enhancer(value2, void 0, name_);
    return _this;
  }
  _inheritsLoose(ObservableValue2, _Atom);
  var _proto = ObservableValue2.prototype;
  _proto.dehanceValue = function dehanceValue(value2) {
    if (this.dehancer !== void 0) {
      return this.dehancer(value2);
    }
    return value2;
  };
  _proto.set = function set5(newValue) {
    this.value_;
    newValue = this.prepareNewValue_(newValue);
    if (newValue !== globalState.UNCHANGED) {
      this.setNewValue_(newValue);
    }
  };
  _proto.prepareNewValue_ = function prepareNewValue_(newValue) {
    if (hasInterceptors(this)) {
      var change = interceptChange(this, {
        object: this,
        type: UPDATE,
        newValue
      });
      if (!change) {
        return globalState.UNCHANGED;
      }
      newValue = change.newValue;
    }
    newValue = this.enhancer(newValue, this.value_, this.name_);
    return this.equals(this.value_, newValue) ? globalState.UNCHANGED : newValue;
  };
  _proto.setNewValue_ = function setNewValue_(newValue) {
    var oldValue = this.value_;
    this.value_ = newValue;
    this.reportChanged();
    if (hasListeners(this)) {
      notifyListeners(this, {
        type: UPDATE,
        object: this,
        newValue,
        oldValue
      });
    }
  };
  _proto.get = function get4() {
    this.reportObserved();
    return this.dehanceValue(this.value_);
  };
  _proto.intercept_ = function intercept_(handler) {
    return registerInterceptor(this, handler);
  };
  _proto.observe_ = function observe_(listener, fireImmediately) {
    if (fireImmediately) {
      listener({
        observableKind: "value",
        debugObjectName: this.name_,
        object: this,
        type: UPDATE,
        newValue: this.value_,
        oldValue: void 0
      });
    }
    return registerListener(this, listener);
  };
  _proto.raw = function raw2() {
    return this.value_;
  };
  _proto.toJSON = function toJSON2() {
    return this.get();
  };
  _proto.toString = function toString2() {
    return this.name_ + "[" + this.value_ + "]";
  };
  _proto.valueOf = function valueOf() {
    return toPrimitive(this.get());
  };
  _proto[Symbol.toPrimitive] = function() {
    return this.valueOf();
  };
  return ObservableValue2;
}(Atom);
var ComputedValue = /* @__PURE__ */ function() {
  function ComputedValue2(options) {
    this.dependenciesState_ = IDerivationState_.NOT_TRACKING_;
    this.observing_ = [];
    this.newObserving_ = null;
    this.observers_ = /* @__PURE__ */ new Set();
    this.runId_ = 0;
    this.lastAccessedBy_ = 0;
    this.lowestObserverState_ = IDerivationState_.UP_TO_DATE_;
    this.unboundDepsCount_ = 0;
    this.value_ = new CaughtException(null);
    this.name_ = void 0;
    this.triggeredBy_ = void 0;
    this.flags_ = 0;
    this.derivation = void 0;
    this.setter_ = void 0;
    this.isTracing_ = TraceMode.NONE;
    this.scope_ = void 0;
    this.equals_ = void 0;
    this.requiresReaction_ = void 0;
    this.keepAlive_ = void 0;
    this.onBOL = void 0;
    this.onBUOL = void 0;
    if (!options.get) {
      die(31);
    }
    this.derivation = options.get;
    this.name_ = options.name || "ComputedValue";
    if (options.set) {
      this.setter_ = createAction("ComputedValue-setter", options.set);
    }
    this.equals_ = options.equals || (options.compareStructural || options.struct ? comparer.structural : comparer["default"]);
    this.scope_ = options.context;
    this.requiresReaction_ = options.requiresReaction;
    this.keepAlive_ = !!options.keepAlive;
  }
  var _proto = ComputedValue2.prototype;
  _proto.onBecomeStale_ = function onBecomeStale_() {
    propagateMaybeChanged(this);
  };
  _proto.onBO = function onBO() {
    if (this.onBOL) {
      this.onBOL.forEach(function(listener) {
        return listener();
      });
    }
  };
  _proto.onBUO = function onBUO() {
    if (this.onBUOL) {
      this.onBUOL.forEach(function(listener) {
        return listener();
      });
    }
  };
  _proto.get = function get4() {
    if (this.isComputing) {
      die(32, this.name_, this.derivation);
    }
    if (globalState.inBatch === 0 && // !globalState.trackingDerivatpion &&
    this.observers_.size === 0 && !this.keepAlive_) {
      if (shouldCompute(this)) {
        this.warnAboutUntrackedRead_();
        startBatch$1();
        this.value_ = this.computeValue_(false);
        endBatch$1();
      }
    } else {
      reportObserved(this);
      if (shouldCompute(this)) {
        var prevTrackingContext = globalState.trackingContext;
        if (this.keepAlive_ && !prevTrackingContext) {
          globalState.trackingContext = this;
        }
        if (this.trackAndCompute()) {
          propagateChangeConfirmed(this);
        }
        globalState.trackingContext = prevTrackingContext;
      }
    }
    var result = this.value_;
    if (isCaughtException(result)) {
      throw result.cause;
    }
    return result;
  };
  _proto.set = function set5(value2) {
    if (this.setter_) {
      if (this.isRunningSetter) {
        die(33, this.name_);
      }
      this.isRunningSetter = true;
      try {
        this.setter_.call(this.scope_, value2);
      } finally {
        this.isRunningSetter = false;
      }
    } else {
      die(34, this.name_);
    }
  };
  _proto.trackAndCompute = function trackAndCompute() {
    var oldValue = this.value_;
    var wasSuspended = (
      /* see #1208 */
      this.dependenciesState_ === IDerivationState_.NOT_TRACKING_
    );
    var newValue = this.computeValue_(true);
    var changed = wasSuspended || isCaughtException(oldValue) || isCaughtException(newValue) || !this.equals_(oldValue, newValue);
    if (changed) {
      this.value_ = newValue;
    }
    return changed;
  };
  _proto.computeValue_ = function computeValue_(track2) {
    this.isComputing = true;
    var prev = allowStateChangesStart(false);
    var res;
    if (track2) {
      res = trackDerivedFunction(this, this.derivation, this.scope_);
    } else {
      if (globalState.disableErrorBoundaries === true) {
        res = this.derivation.call(this.scope_);
      } else {
        try {
          res = this.derivation.call(this.scope_);
        } catch (e2) {
          res = new CaughtException(e2);
        }
      }
    }
    allowStateChangesEnd(prev);
    this.isComputing = false;
    return res;
  };
  _proto.suspend_ = function suspend_() {
    if (!this.keepAlive_) {
      clearObserving(this);
      this.value_ = void 0;
    }
  };
  _proto.observe_ = function observe_(listener, fireImmediately) {
    var _this = this;
    var firstTime = true;
    var prevValue = void 0;
    return autorun(function() {
      var newValue = _this.get();
      if (!firstTime || fireImmediately) {
        var prevU = untrackedStart();
        listener({
          observableKind: "computed",
          debugObjectName: _this.name_,
          type: UPDATE,
          object: _this,
          newValue,
          oldValue: prevValue
        });
        untrackedEnd(prevU);
      }
      firstTime = false;
      prevValue = newValue;
    });
  };
  _proto.warnAboutUntrackedRead_ = function warnAboutUntrackedRead_() {
    {
      return;
    }
  };
  _proto.toString = function toString2() {
    return this.name_ + "[" + this.derivation.toString() + "]";
  };
  _proto.valueOf = function valueOf() {
    return toPrimitive(this.get());
  };
  _proto[Symbol.toPrimitive] = function() {
    return this.valueOf();
  };
  return _createClass(ComputedValue2, [{
    key: "isComputing",
    get: function get4() {
      return getFlag(this.flags_, ComputedValue2.isComputingMask_);
    },
    set: function set5(newValue) {
      this.flags_ = setFlag(this.flags_, ComputedValue2.isComputingMask_, newValue);
    }
  }, {
    key: "isRunningSetter",
    get: function get4() {
      return getFlag(this.flags_, ComputedValue2.isRunningSetterMask_);
    },
    set: function set5(newValue) {
      this.flags_ = setFlag(this.flags_, ComputedValue2.isRunningSetterMask_, newValue);
    }
  }, {
    key: "isBeingObserved",
    get: function get4() {
      return getFlag(this.flags_, ComputedValue2.isBeingObservedMask_);
    },
    set: function set5(newValue) {
      this.flags_ = setFlag(this.flags_, ComputedValue2.isBeingObservedMask_, newValue);
    }
  }, {
    key: "isPendingUnobservation",
    get: function get4() {
      return getFlag(this.flags_, ComputedValue2.isPendingUnobservationMask_);
    },
    set: function set5(newValue) {
      this.flags_ = setFlag(this.flags_, ComputedValue2.isPendingUnobservationMask_, newValue);
    }
  }, {
    key: "diffValue",
    get: function get4() {
      return getFlag(this.flags_, ComputedValue2.diffValueMask_) ? 1 : 0;
    },
    set: function set5(newValue) {
      this.flags_ = setFlag(this.flags_, ComputedValue2.diffValueMask_, newValue === 1 ? true : false);
    }
  }]);
}();
ComputedValue.isComputingMask_ = 1;
ComputedValue.isRunningSetterMask_ = 2;
ComputedValue.isBeingObservedMask_ = 4;
ComputedValue.isPendingUnobservationMask_ = 8;
ComputedValue.diffValueMask_ = 16;
var isComputedValue = /* @__PURE__ */ createInstanceofPredicate("ComputedValue", ComputedValue);
var IDerivationState_;
(function(IDerivationState_2) {
  IDerivationState_2[IDerivationState_2["NOT_TRACKING_"] = -1] = "NOT_TRACKING_";
  IDerivationState_2[IDerivationState_2["UP_TO_DATE_"] = 0] = "UP_TO_DATE_";
  IDerivationState_2[IDerivationState_2["POSSIBLY_STALE_"] = 1] = "POSSIBLY_STALE_";
  IDerivationState_2[IDerivationState_2["STALE_"] = 2] = "STALE_";
})(IDerivationState_ || (IDerivationState_ = {}));
var TraceMode;
(function(TraceMode2) {
  TraceMode2[TraceMode2["NONE"] = 0] = "NONE";
  TraceMode2[TraceMode2["LOG"] = 1] = "LOG";
  TraceMode2[TraceMode2["BREAK"] = 2] = "BREAK";
})(TraceMode || (TraceMode = {}));
var CaughtException = function CaughtException2(cause) {
  this.cause = void 0;
  this.cause = cause;
};
function isCaughtException(e2) {
  return e2 instanceof CaughtException;
}
function shouldCompute(derivation) {
  switch (derivation.dependenciesState_) {
    case IDerivationState_.UP_TO_DATE_:
      return false;
    case IDerivationState_.NOT_TRACKING_:
    case IDerivationState_.STALE_:
      return true;
    case IDerivationState_.POSSIBLY_STALE_: {
      var prevAllowStateReads = allowStateReadsStart(true);
      var prevUntracked = untrackedStart();
      var obs = derivation.observing_, l2 = obs.length;
      for (var i2 = 0; i2 < l2; i2++) {
        var obj = obs[i2];
        if (isComputedValue(obj)) {
          if (globalState.disableErrorBoundaries) {
            obj.get();
          } else {
            try {
              obj.get();
            } catch (e2) {
              untrackedEnd(prevUntracked);
              allowStateReadsEnd(prevAllowStateReads);
              return true;
            }
          }
          if (derivation.dependenciesState_ === IDerivationState_.STALE_) {
            untrackedEnd(prevUntracked);
            allowStateReadsEnd(prevAllowStateReads);
            return true;
          }
        }
      }
      changeDependenciesStateTo0(derivation);
      untrackedEnd(prevUntracked);
      allowStateReadsEnd(prevAllowStateReads);
      return false;
    }
  }
}
function checkIfStateModificationsAreAllowed(atom) {
  {
    return;
  }
}
function trackDerivedFunction(derivation, f, context2) {
  var prevAllowStateReads = allowStateReadsStart(true);
  changeDependenciesStateTo0(derivation);
  derivation.newObserving_ = new Array(
    // Reserve constant space for initial dependencies, dynamic space otherwise.
    // See https://github.com/mobxjs/mobx/pull/3833
    derivation.runId_ === 0 ? 100 : derivation.observing_.length
  );
  derivation.unboundDepsCount_ = 0;
  derivation.runId_ = ++globalState.runId;
  var prevTracking = globalState.trackingDerivation;
  globalState.trackingDerivation = derivation;
  globalState.inBatch++;
  var result;
  if (globalState.disableErrorBoundaries === true) {
    result = f.call(context2);
  } else {
    try {
      result = f.call(context2);
    } catch (e2) {
      result = new CaughtException(e2);
    }
  }
  globalState.inBatch--;
  globalState.trackingDerivation = prevTracking;
  bindDependencies(derivation);
  allowStateReadsEnd(prevAllowStateReads);
  return result;
}
function bindDependencies(derivation) {
  var prevObserving = derivation.observing_;
  var observing = derivation.observing_ = derivation.newObserving_;
  var lowestNewObservingDerivationState = IDerivationState_.UP_TO_DATE_;
  var i0 = 0, l2 = derivation.unboundDepsCount_;
  for (var i2 = 0; i2 < l2; i2++) {
    var dep = observing[i2];
    if (dep.diffValue === 0) {
      dep.diffValue = 1;
      if (i0 !== i2) {
        observing[i0] = dep;
      }
      i0++;
    }
    if (dep.dependenciesState_ > lowestNewObservingDerivationState) {
      lowestNewObservingDerivationState = dep.dependenciesState_;
    }
  }
  observing.length = i0;
  derivation.newObserving_ = null;
  l2 = prevObserving.length;
  while (l2--) {
    var _dep = prevObserving[l2];
    if (_dep.diffValue === 0) {
      removeObserver(_dep, derivation);
    }
    _dep.diffValue = 0;
  }
  while (i0--) {
    var _dep2 = observing[i0];
    if (_dep2.diffValue === 1) {
      _dep2.diffValue = 0;
      addObserver(_dep2, derivation);
    }
  }
  if (lowestNewObservingDerivationState !== IDerivationState_.UP_TO_DATE_) {
    derivation.dependenciesState_ = lowestNewObservingDerivationState;
    derivation.onBecomeStale_();
  }
}
function clearObserving(derivation) {
  var obs = derivation.observing_;
  derivation.observing_ = [];
  var i2 = obs.length;
  while (i2--) {
    removeObserver(obs[i2], derivation);
  }
  derivation.dependenciesState_ = IDerivationState_.NOT_TRACKING_;
}
function untracked(action2) {
  var prev = untrackedStart();
  try {
    return action2();
  } finally {
    untrackedEnd(prev);
  }
}
function untrackedStart() {
  var prev = globalState.trackingDerivation;
  globalState.trackingDerivation = null;
  return prev;
}
function untrackedEnd(prev) {
  globalState.trackingDerivation = prev;
}
function allowStateReadsStart(allowStateReads) {
  var prev = globalState.allowStateReads;
  globalState.allowStateReads = allowStateReads;
  return prev;
}
function allowStateReadsEnd(prev) {
  globalState.allowStateReads = prev;
}
function changeDependenciesStateTo0(derivation) {
  if (derivation.dependenciesState_ === IDerivationState_.UP_TO_DATE_) {
    return;
  }
  derivation.dependenciesState_ = IDerivationState_.UP_TO_DATE_;
  var obs = derivation.observing_;
  var i2 = obs.length;
  while (i2--) {
    obs[i2].lowestObserverState_ = IDerivationState_.UP_TO_DATE_;
  }
}
var MobXGlobals = function MobXGlobals2() {
  this.version = 6;
  this.UNCHANGED = {};
  this.trackingDerivation = null;
  this.trackingContext = null;
  this.runId = 0;
  this.mobxGuid = 0;
  this.inBatch = 0;
  this.pendingUnobservations = [];
  this.pendingReactions = [];
  this.isRunningReactions = false;
  this.allowStateChanges = false;
  this.allowStateReads = true;
  this.enforceActions = true;
  this.spyListeners = [];
  this.globalReactionErrorHandlers = [];
  this.computedRequiresReaction = false;
  this.reactionRequiresObservable = false;
  this.observableRequiresReaction = false;
  this.disableErrorBoundaries = false;
  this.suppressReactionErrors = false;
  this.useProxies = true;
  this.verifyProxies = false;
  this.safeDescriptors = true;
};
var canMergeGlobalState = true;
var globalState = /* @__PURE__ */ function() {
  var global2 = /* @__PURE__ */ getGlobal();
  if (global2.__mobxInstanceCount > 0 && !global2.__mobxGlobals) {
    canMergeGlobalState = false;
  }
  if (global2.__mobxGlobals && global2.__mobxGlobals.version !== new MobXGlobals().version) {
    canMergeGlobalState = false;
  }
  if (!canMergeGlobalState) {
    setTimeout(function() {
      {
        die(35);
      }
    }, 1);
    return new MobXGlobals();
  } else if (global2.__mobxGlobals) {
    global2.__mobxInstanceCount += 1;
    if (!global2.__mobxGlobals.UNCHANGED) {
      global2.__mobxGlobals.UNCHANGED = {};
    }
    return global2.__mobxGlobals;
  } else {
    global2.__mobxInstanceCount = 1;
    return global2.__mobxGlobals = /* @__PURE__ */ new MobXGlobals();
  }
}();
function addObserver(observable2, node) {
  observable2.observers_.add(node);
  if (observable2.lowestObserverState_ > node.dependenciesState_) {
    observable2.lowestObserverState_ = node.dependenciesState_;
  }
}
function removeObserver(observable2, node) {
  observable2.observers_["delete"](node);
  if (observable2.observers_.size === 0) {
    queueForUnobservation(observable2);
  }
}
function queueForUnobservation(observable2) {
  if (observable2.isPendingUnobservation === false) {
    observable2.isPendingUnobservation = true;
    globalState.pendingUnobservations.push(observable2);
  }
}
function startBatch$1() {
  globalState.inBatch++;
}
function endBatch$1() {
  if (--globalState.inBatch === 0) {
    runReactions();
    var list = globalState.pendingUnobservations;
    for (var i2 = 0; i2 < list.length; i2++) {
      var observable2 = list[i2];
      observable2.isPendingUnobservation = false;
      if (observable2.observers_.size === 0) {
        if (observable2.isBeingObserved) {
          observable2.isBeingObserved = false;
          observable2.onBUO();
        }
        if (observable2 instanceof ComputedValue) {
          observable2.suspend_();
        }
      }
    }
    globalState.pendingUnobservations = [];
  }
}
function reportObserved(observable2) {
  var derivation = globalState.trackingDerivation;
  if (derivation !== null) {
    if (derivation.runId_ !== observable2.lastAccessedBy_) {
      observable2.lastAccessedBy_ = derivation.runId_;
      derivation.newObserving_[derivation.unboundDepsCount_++] = observable2;
      if (!observable2.isBeingObserved && globalState.trackingContext) {
        observable2.isBeingObserved = true;
        observable2.onBO();
      }
    }
    return observable2.isBeingObserved;
  } else if (observable2.observers_.size === 0 && globalState.inBatch > 0) {
    queueForUnobservation(observable2);
  }
  return false;
}
function propagateChanged(observable2) {
  if (observable2.lowestObserverState_ === IDerivationState_.STALE_) {
    return;
  }
  observable2.lowestObserverState_ = IDerivationState_.STALE_;
  observable2.observers_.forEach(function(d2) {
    if (d2.dependenciesState_ === IDerivationState_.UP_TO_DATE_) {
      d2.onBecomeStale_();
    }
    d2.dependenciesState_ = IDerivationState_.STALE_;
  });
}
function propagateChangeConfirmed(observable2) {
  if (observable2.lowestObserverState_ === IDerivationState_.STALE_) {
    return;
  }
  observable2.lowestObserverState_ = IDerivationState_.STALE_;
  observable2.observers_.forEach(function(d2) {
    if (d2.dependenciesState_ === IDerivationState_.POSSIBLY_STALE_) {
      d2.dependenciesState_ = IDerivationState_.STALE_;
    } else if (d2.dependenciesState_ === IDerivationState_.UP_TO_DATE_) {
      observable2.lowestObserverState_ = IDerivationState_.UP_TO_DATE_;
    }
  });
}
function propagateMaybeChanged(observable2) {
  if (observable2.lowestObserverState_ !== IDerivationState_.UP_TO_DATE_) {
    return;
  }
  observable2.lowestObserverState_ = IDerivationState_.POSSIBLY_STALE_;
  observable2.observers_.forEach(function(d2) {
    if (d2.dependenciesState_ === IDerivationState_.UP_TO_DATE_) {
      d2.dependenciesState_ = IDerivationState_.POSSIBLY_STALE_;
      d2.onBecomeStale_();
    }
  });
}
var Reaction = /* @__PURE__ */ function() {
  function Reaction2(name_, onInvalidate_, errorHandler_, requiresObservable_) {
    if (name_ === void 0) {
      name_ = "Reaction";
    }
    this.name_ = void 0;
    this.onInvalidate_ = void 0;
    this.errorHandler_ = void 0;
    this.requiresObservable_ = void 0;
    this.observing_ = [];
    this.newObserving_ = [];
    this.dependenciesState_ = IDerivationState_.NOT_TRACKING_;
    this.runId_ = 0;
    this.unboundDepsCount_ = 0;
    this.flags_ = 0;
    this.isTracing_ = TraceMode.NONE;
    this.name_ = name_;
    this.onInvalidate_ = onInvalidate_;
    this.errorHandler_ = errorHandler_;
    this.requiresObservable_ = requiresObservable_;
  }
  var _proto = Reaction2.prototype;
  _proto.onBecomeStale_ = function onBecomeStale_() {
    this.schedule_();
  };
  _proto.schedule_ = function schedule_() {
    if (!this.isScheduled) {
      this.isScheduled = true;
      globalState.pendingReactions.push(this);
      runReactions();
    }
  };
  _proto.runReaction_ = function runReaction_() {
    if (!this.isDisposed) {
      startBatch$1();
      this.isScheduled = false;
      var prev = globalState.trackingContext;
      globalState.trackingContext = this;
      if (shouldCompute(this)) {
        this.isTrackPending = true;
        try {
          this.onInvalidate_();
          if (false) ;
        } catch (e2) {
          this.reportExceptionInDerivation_(e2);
        }
      }
      globalState.trackingContext = prev;
      endBatch$1();
    }
  };
  _proto.track = function track2(fn) {
    if (this.isDisposed) {
      return;
    }
    startBatch$1();
    this.isRunning = true;
    var prevReaction = globalState.trackingContext;
    globalState.trackingContext = this;
    var result = trackDerivedFunction(this, fn, void 0);
    globalState.trackingContext = prevReaction;
    this.isRunning = false;
    this.isTrackPending = false;
    if (this.isDisposed) {
      clearObserving(this);
    }
    if (isCaughtException(result)) {
      this.reportExceptionInDerivation_(result.cause);
    }
    endBatch$1();
  };
  _proto.reportExceptionInDerivation_ = function reportExceptionInDerivation_(error) {
    var _this = this;
    if (this.errorHandler_) {
      this.errorHandler_(error, this);
      return;
    }
    if (globalState.disableErrorBoundaries) {
      throw error;
    }
    var message = "[mobx] uncaught error in '" + this + "'";
    if (!globalState.suppressReactionErrors) {
      console.error(message, error);
    }
    globalState.globalReactionErrorHandlers.forEach(function(f) {
      return f(error, _this);
    });
  };
  _proto.dispose = function dispose2() {
    if (!this.isDisposed) {
      this.isDisposed = true;
      if (!this.isRunning) {
        startBatch$1();
        clearObserving(this);
        endBatch$1();
      }
    }
  };
  _proto.getDisposer_ = function getDisposer_(abortSignal) {
    var _this2 = this;
    var dispose2 = function dispose22() {
      _this2.dispose();
      abortSignal == null || abortSignal.removeEventListener == null || abortSignal.removeEventListener("abort", dispose22);
    };
    abortSignal == null || abortSignal.addEventListener == null || abortSignal.addEventListener("abort", dispose2);
    dispose2[$mobx] = this;
    if ("dispose" in Symbol && typeof Symbol.dispose === "symbol") {
      dispose2[Symbol.dispose] = dispose2;
    }
    return dispose2;
  };
  _proto.toString = function toString2() {
    return "Reaction[" + this.name_ + "]";
  };
  _proto.trace = function trace$1(enterBreakPoint) {
  };
  return _createClass(Reaction2, [{
    key: "isDisposed",
    get: function get4() {
      return getFlag(this.flags_, Reaction2.isDisposedMask_);
    },
    set: function set5(newValue) {
      this.flags_ = setFlag(this.flags_, Reaction2.isDisposedMask_, newValue);
    }
  }, {
    key: "isScheduled",
    get: function get4() {
      return getFlag(this.flags_, Reaction2.isScheduledMask_);
    },
    set: function set5(newValue) {
      this.flags_ = setFlag(this.flags_, Reaction2.isScheduledMask_, newValue);
    }
  }, {
    key: "isTrackPending",
    get: function get4() {
      return getFlag(this.flags_, Reaction2.isTrackPendingMask_);
    },
    set: function set5(newValue) {
      this.flags_ = setFlag(this.flags_, Reaction2.isTrackPendingMask_, newValue);
    }
  }, {
    key: "isRunning",
    get: function get4() {
      return getFlag(this.flags_, Reaction2.isRunningMask_);
    },
    set: function set5(newValue) {
      this.flags_ = setFlag(this.flags_, Reaction2.isRunningMask_, newValue);
    }
  }, {
    key: "diffValue",
    get: function get4() {
      return getFlag(this.flags_, Reaction2.diffValueMask_) ? 1 : 0;
    },
    set: function set5(newValue) {
      this.flags_ = setFlag(this.flags_, Reaction2.diffValueMask_, newValue === 1 ? true : false);
    }
  }]);
}();
Reaction.isDisposedMask_ = 1;
Reaction.isScheduledMask_ = 2;
Reaction.isTrackPendingMask_ = 4;
Reaction.isRunningMask_ = 8;
Reaction.diffValueMask_ = 16;
var MAX_REACTION_ITERATIONS = 100;
var reactionScheduler = function reactionScheduler2(f) {
  return f();
};
function runReactions() {
  if (globalState.inBatch > 0 || globalState.isRunningReactions) {
    return;
  }
  reactionScheduler(runReactionsHelper);
}
function runReactionsHelper() {
  globalState.isRunningReactions = true;
  var allReactions = globalState.pendingReactions;
  var iterations = 0;
  while (allReactions.length > 0) {
    if (++iterations === MAX_REACTION_ITERATIONS) {
      console.error("[mobx] cycle in reaction: " + allReactions[0]);
      allReactions.splice(0);
    }
    var remainingReactions = allReactions.splice(0);
    for (var i2 = 0, l2 = remainingReactions.length; i2 < l2; i2++) {
      remainingReactions[i2].runReaction_();
    }
  }
  globalState.isRunningReactions = false;
}
var isReaction = /* @__PURE__ */ createInstanceofPredicate("Reaction", Reaction);
function isSpyEnabled() {
  return false;
}
function spyReport(event2) {
  {
    return;
  }
}
function spyReportStart(event2) {
  {
    return;
  }
}
function spyReportEnd(change) {
  {
    return;
  }
}
function spy(listener) {
  {
    console.warn("[mobx.spy] Is a no-op in production builds");
    return function() {
    };
  }
}
var ACTION = "action";
var ACTION_BOUND = "action.bound";
var AUTOACTION = "autoAction";
var AUTOACTION_BOUND = "autoAction.bound";
var DEFAULT_ACTION_NAME = "<unnamed action>";
var actionAnnotation = /* @__PURE__ */ createActionAnnotation(ACTION);
var actionBoundAnnotation = /* @__PURE__ */ createActionAnnotation(ACTION_BOUND, {
  bound: true
});
var autoActionAnnotation = /* @__PURE__ */ createActionAnnotation(AUTOACTION, {
  autoAction: true
});
var autoActionBoundAnnotation = /* @__PURE__ */ createActionAnnotation(AUTOACTION_BOUND, {
  autoAction: true,
  bound: true
});
function createActionFactory(autoAction2) {
  var res = function action2(arg1, arg2) {
    if (isFunction$2(arg1)) {
      return createAction(arg1.name || DEFAULT_ACTION_NAME, arg1, autoAction2);
    }
    if (isFunction$2(arg2)) {
      return createAction(arg1, arg2, autoAction2);
    }
    if (is20223Decorator(arg2)) {
      return (autoAction2 ? autoActionAnnotation : actionAnnotation).decorate_20223_(arg1, arg2);
    }
    if (isStringish(arg2)) {
      return storeAnnotation(arg1, arg2, autoAction2 ? autoActionAnnotation : actionAnnotation);
    }
    if (isStringish(arg1)) {
      return createDecoratorAnnotation(createActionAnnotation(autoAction2 ? AUTOACTION : ACTION, {
        name: arg1,
        autoAction: autoAction2
      }));
    }
  };
  return res;
}
var action = /* @__PURE__ */ createActionFactory(false);
Object.assign(action, actionAnnotation);
var autoAction = /* @__PURE__ */ createActionFactory(true);
Object.assign(autoAction, autoActionAnnotation);
action.bound = /* @__PURE__ */ createDecoratorAnnotation(actionBoundAnnotation);
autoAction.bound = /* @__PURE__ */ createDecoratorAnnotation(autoActionBoundAnnotation);
function runInAction(fn) {
  return executeAction(fn.name || DEFAULT_ACTION_NAME, false, fn, this, void 0);
}
function isAction(thing) {
  return isFunction$2(thing) && thing.isMobxAction === true;
}
function autorun(view, opts) {
  var _opts$name, _opts, _opts2, _opts3;
  if (opts === void 0) {
    opts = EMPTY_OBJECT;
  }
  var name = (_opts$name = (_opts = opts) == null ? void 0 : _opts.name) != null ? _opts$name : "Autorun";
  var runSync = !opts.scheduler && !opts.delay;
  var reaction2;
  if (runSync) {
    reaction2 = new Reaction(name, function() {
      this.track(reactionRunner);
    }, opts.onError, opts.requiresObservable);
  } else {
    var scheduler2 = createSchedulerFromOptions(opts);
    var isScheduled = false;
    reaction2 = new Reaction(name, function() {
      if (!isScheduled) {
        isScheduled = true;
        scheduler2(function() {
          isScheduled = false;
          if (!reaction2.isDisposed) {
            reaction2.track(reactionRunner);
          }
        });
      }
    }, opts.onError, opts.requiresObservable);
  }
  function reactionRunner() {
    view(reaction2);
  }
  if (!((_opts2 = opts) != null && (_opts2 = _opts2.signal) != null && _opts2.aborted)) {
    reaction2.schedule_();
  }
  return reaction2.getDisposer_((_opts3 = opts) == null ? void 0 : _opts3.signal);
}
var run$1 = function run2(f) {
  return f();
};
function createSchedulerFromOptions(opts) {
  return opts.scheduler ? opts.scheduler : opts.delay ? function(f) {
    return setTimeout(f, opts.delay);
  } : run$1;
}
var ON_BECOME_OBSERVED = "onBO";
var ON_BECOME_UNOBSERVED = "onBUO";
function onBecomeObserved(thing, arg2, arg3) {
  return interceptHook(ON_BECOME_OBSERVED, thing, arg2, arg3);
}
function onBecomeUnobserved(thing, arg2, arg3) {
  return interceptHook(ON_BECOME_UNOBSERVED, thing, arg2, arg3);
}
function interceptHook(hook, thing, arg2, arg3) {
  var atom = getAtom(thing);
  var cb = isFunction$2(arg3) ? arg3 : arg2;
  var listenersKey = hook + "L";
  if (atom[listenersKey]) {
    atom[listenersKey].add(cb);
  } else {
    atom[listenersKey] = /* @__PURE__ */ new Set([cb]);
  }
  return function() {
    var hookListeners = atom[listenersKey];
    if (hookListeners) {
      hookListeners["delete"](cb);
      if (hookListeners.size === 0) {
        delete atom[listenersKey];
      }
    }
  };
}
function extendObservable(target, properties, annotations, options) {
  var descriptors = getOwnPropertyDescriptors(properties);
  initObservable(function() {
    var adm = asObservableObject(target, options)[$mobx];
    ownKeys(descriptors).forEach(function(key) {
      adm.extend_(
        key,
        descriptors[key],
        // must pass "undefined" for { key: undefined }
        !annotations ? true : key in annotations ? annotations[key] : true
      );
    });
  });
  return target;
}
var generatorId = 0;
function FlowCancellationError() {
  this.message = "FLOW_CANCELLED";
}
FlowCancellationError.prototype = /* @__PURE__ */ Object.create(Error.prototype);
var flowAnnotation = /* @__PURE__ */ createFlowAnnotation("flow");
var flowBoundAnnotation = /* @__PURE__ */ createFlowAnnotation("flow.bound", {
  bound: true
});
var flow = /* @__PURE__ */ Object.assign(function flow2(arg1, arg2) {
  if (is20223Decorator(arg2)) {
    return flowAnnotation.decorate_20223_(arg1, arg2);
  }
  if (isStringish(arg2)) {
    return storeAnnotation(arg1, arg2, flowAnnotation);
  }
  var generator = arg1;
  var name = generator.name || "<unnamed flow>";
  var res = function res2() {
    var ctx = this;
    var args = arguments;
    var runId = ++generatorId;
    var gen = action(name + " - runid: " + runId + " - init", generator).apply(ctx, args);
    var rejector;
    var pendingPromise = void 0;
    var promise = new Promise(function(resolve, reject) {
      var stepId = 0;
      rejector = reject;
      function onFulfilled(res3) {
        pendingPromise = void 0;
        var ret;
        try {
          ret = action(name + " - runid: " + runId + " - yield " + stepId++, gen.next).call(gen, res3);
        } catch (e2) {
          return reject(e2);
        }
        next(ret);
      }
      function onRejected(err) {
        pendingPromise = void 0;
        var ret;
        try {
          ret = action(name + " - runid: " + runId + " - yield " + stepId++, gen["throw"]).call(gen, err);
        } catch (e2) {
          return reject(e2);
        }
        next(ret);
      }
      function next(ret) {
        if (isFunction$2(ret == null ? void 0 : ret.then)) {
          ret.then(next, reject);
          return;
        }
        if (ret.done) {
          return resolve(ret.value);
        }
        pendingPromise = Promise.resolve(ret.value);
        return pendingPromise.then(onFulfilled, onRejected);
      }
      onFulfilled(void 0);
    });
    promise.cancel = action(name + " - runid: " + runId + " - cancel", function() {
      try {
        if (pendingPromise) {
          cancelPromise(pendingPromise);
        }
        var _res = gen["return"](void 0);
        var yieldedPromise = Promise.resolve(_res.value);
        yieldedPromise.then(noop$3, noop$3);
        cancelPromise(yieldedPromise);
        rejector(new FlowCancellationError());
      } catch (e2) {
        rejector(e2);
      }
    });
    return promise;
  };
  res.isMobXFlow = true;
  return res;
}, flowAnnotation);
flow.bound = /* @__PURE__ */ createDecoratorAnnotation(flowBoundAnnotation);
function cancelPromise(promise) {
  if (isFunction$2(promise.cancel)) {
    promise.cancel();
  }
}
function isFlow(fn) {
  return (fn == null ? void 0 : fn.isMobXFlow) === true;
}
function _isObservable(value2, property) {
  if (!value2) {
    return false;
  }
  return isObservableObject(value2) || !!value2[$mobx] || isAtom(value2) || isReaction(value2) || isComputedValue(value2);
}
function isObservable(value2) {
  return _isObservable(value2);
}
function transaction(action2, thisArg) {
  if (thisArg === void 0) {
    thisArg = void 0;
  }
  startBatch$1();
  try {
    return action2.apply(thisArg);
  } finally {
    endBatch$1();
  }
}
function getAdm(target) {
  return target[$mobx];
}
var objectProxyTraps = {
  has: function has2(target, name) {
    return getAdm(target).has_(name);
  },
  get: function get2(target, name) {
    return getAdm(target).get_(name);
  },
  set: function set3(target, name, value2) {
    var _getAdm$set_;
    if (!isStringish(name)) {
      return false;
    }
    return (_getAdm$set_ = getAdm(target).set_(name, value2, true)) != null ? _getAdm$set_ : true;
  },
  deleteProperty: function deleteProperty(target, name) {
    var _getAdm$delete_;
    if (!isStringish(name)) {
      return false;
    }
    return (_getAdm$delete_ = getAdm(target).delete_(name, true)) != null ? _getAdm$delete_ : true;
  },
  defineProperty: function defineProperty2(target, name, descriptor) {
    var _getAdm$definePropert;
    return (_getAdm$definePropert = getAdm(target).defineProperty_(name, descriptor)) != null ? _getAdm$definePropert : true;
  },
  ownKeys: function ownKeys2(target) {
    return getAdm(target).ownKeys_();
  },
  preventExtensions: function preventExtensions(target) {
    die(13);
  }
};
function asDynamicObservableObject(target, options) {
  var _target$$mobx, _target$$mobx$proxy_;
  assertProxies();
  target = asObservableObject(target, options);
  return (_target$$mobx$proxy_ = (_target$$mobx = target[$mobx]).proxy_) != null ? _target$$mobx$proxy_ : _target$$mobx.proxy_ = new Proxy(target, objectProxyTraps);
}
function hasInterceptors(interceptable) {
  return interceptable.interceptors_ !== void 0 && interceptable.interceptors_.length > 0;
}
function registerInterceptor(interceptable, handler) {
  var interceptors = interceptable.interceptors_ || (interceptable.interceptors_ = []);
  interceptors.push(handler);
  return once(function() {
    var idx = interceptors.indexOf(handler);
    if (idx !== -1) {
      interceptors.splice(idx, 1);
    }
  });
}
function interceptChange(interceptable, change) {
  var prevU = untrackedStart();
  try {
    var interceptors = [].concat(interceptable.interceptors_ || []);
    for (var i2 = 0, l2 = interceptors.length; i2 < l2; i2++) {
      change = interceptors[i2](change);
      if (change && !change.type) {
        die(14);
      }
      if (!change) {
        break;
      }
    }
    return change;
  } finally {
    untrackedEnd(prevU);
  }
}
function hasListeners(listenable) {
  return listenable.changeListeners_ !== void 0 && listenable.changeListeners_.length > 0;
}
function registerListener(listenable, handler) {
  var listeners = listenable.changeListeners_ || (listenable.changeListeners_ = []);
  listeners.push(handler);
  return once(function() {
    var idx = listeners.indexOf(handler);
    if (idx !== -1) {
      listeners.splice(idx, 1);
    }
  });
}
function notifyListeners(listenable, change) {
  var prevU = untrackedStart();
  var listeners = listenable.changeListeners_;
  if (!listeners) {
    return;
  }
  listeners = listeners.slice();
  for (var i2 = 0, l2 = listeners.length; i2 < l2; i2++) {
    listeners[i2](change);
  }
  untrackedEnd(prevU);
}
var SPLICE = "splice";
var UPDATE = "update";
var MAX_SPLICE_SIZE = 1e4;
var arrayTraps = {
  get: function get3(target, name) {
    var adm = target[$mobx];
    if (name === $mobx) {
      return adm;
    }
    if (name === "length") {
      return adm.getArrayLength_();
    }
    if (typeof name === "string" && !isNaN(name)) {
      return adm.get_(parseInt(name));
    }
    if (hasProp(arrayExtensions, name)) {
      return arrayExtensions[name];
    }
    return target[name];
  },
  set: function set4(target, name, value2) {
    var adm = target[$mobx];
    if (name === "length") {
      adm.setArrayLength_(value2);
    }
    if (typeof name === "symbol" || isNaN(name)) {
      target[name] = value2;
    } else {
      adm.set_(parseInt(name), value2);
    }
    return true;
  },
  preventExtensions: function preventExtensions2() {
    die(15);
  }
};
var ObservableArrayAdministration = /* @__PURE__ */ function() {
  function ObservableArrayAdministration2(name, enhancer, owned_, legacyMode_) {
    if (name === void 0) {
      name = "ObservableArray";
    }
    this.owned_ = void 0;
    this.legacyMode_ = void 0;
    this.atom_ = void 0;
    this.values_ = [];
    this.interceptors_ = void 0;
    this.changeListeners_ = void 0;
    this.enhancer_ = void 0;
    this.dehancer = void 0;
    this.proxy_ = void 0;
    this.lastKnownLength_ = 0;
    this.owned_ = owned_;
    this.legacyMode_ = legacyMode_;
    this.atom_ = new Atom(name);
    this.enhancer_ = function(newV, oldV) {
      return enhancer(newV, oldV, "ObservableArray[..]");
    };
  }
  var _proto = ObservableArrayAdministration2.prototype;
  _proto.dehanceValue_ = function dehanceValue_(value2) {
    if (this.dehancer !== void 0) {
      return this.dehancer(value2);
    }
    return value2;
  };
  _proto.dehanceValues_ = function dehanceValues_(values2) {
    if (this.dehancer !== void 0 && values2.length > 0) {
      return values2.map(this.dehancer);
    }
    return values2;
  };
  _proto.intercept_ = function intercept_(handler) {
    return registerInterceptor(this, handler);
  };
  _proto.observe_ = function observe_(listener, fireImmediately) {
    if (fireImmediately === void 0) {
      fireImmediately = false;
    }
    if (fireImmediately) {
      listener({
        observableKind: "array",
        object: this.proxy_,
        debugObjectName: this.atom_.name_,
        type: "splice",
        index: 0,
        added: this.values_.slice(),
        addedCount: this.values_.length,
        removed: [],
        removedCount: 0
      });
    }
    return registerListener(this, listener);
  };
  _proto.getArrayLength_ = function getArrayLength_() {
    this.atom_.reportObserved();
    return this.values_.length;
  };
  _proto.setArrayLength_ = function setArrayLength_(newLength) {
    if (typeof newLength !== "number" || isNaN(newLength) || newLength < 0) {
      die("Out of range: " + newLength);
    }
    var currentLength = this.values_.length;
    if (newLength === currentLength) {
      return;
    } else if (newLength > currentLength) {
      var newItems = new Array(newLength - currentLength);
      for (var i2 = 0; i2 < newLength - currentLength; i2++) {
        newItems[i2] = void 0;
      }
      this.spliceWithArray_(currentLength, 0, newItems);
    } else {
      this.spliceWithArray_(newLength, currentLength - newLength);
    }
  };
  _proto.updateArrayLength_ = function updateArrayLength_(oldLength, delta) {
    if (oldLength !== this.lastKnownLength_) {
      die(16);
    }
    this.lastKnownLength_ += delta;
    if (this.legacyMode_ && delta > 0) {
      reserveArrayBuffer(oldLength + delta + 1);
    }
  };
  _proto.spliceWithArray_ = function spliceWithArray_(index, deleteCount, newItems) {
    var _this = this;
    checkIfStateModificationsAreAllowed(this.atom_);
    var length = this.values_.length;
    if (index === void 0) {
      index = 0;
    } else if (index > length) {
      index = length;
    } else if (index < 0) {
      index = Math.max(0, length + index);
    }
    if (arguments.length === 1) {
      deleteCount = length - index;
    } else if (deleteCount === void 0 || deleteCount === null) {
      deleteCount = 0;
    } else {
      deleteCount = Math.max(0, Math.min(deleteCount, length - index));
    }
    if (newItems === void 0) {
      newItems = EMPTY_ARRAY;
    }
    if (hasInterceptors(this)) {
      var change = interceptChange(this, {
        object: this.proxy_,
        type: SPLICE,
        index,
        removedCount: deleteCount,
        added: newItems
      });
      if (!change) {
        return EMPTY_ARRAY;
      }
      deleteCount = change.removedCount;
      newItems = change.added;
    }
    newItems = newItems.length === 0 ? newItems : newItems.map(function(v2) {
      return _this.enhancer_(v2, void 0);
    });
    if (this.legacyMode_ || false) {
      var lengthDelta = newItems.length - deleteCount;
      this.updateArrayLength_(length, lengthDelta);
    }
    var res = this.spliceItemsIntoValues_(index, deleteCount, newItems);
    if (deleteCount !== 0 || newItems.length !== 0) {
      this.notifyArraySplice_(index, newItems, res);
    }
    return this.dehanceValues_(res);
  };
  _proto.spliceItemsIntoValues_ = function spliceItemsIntoValues_(index, deleteCount, newItems) {
    if (newItems.length < MAX_SPLICE_SIZE) {
      var _this$values_;
      return (_this$values_ = this.values_).splice.apply(_this$values_, [index, deleteCount].concat(newItems));
    } else {
      var res = this.values_.slice(index, index + deleteCount);
      var oldItems = this.values_.slice(index + deleteCount);
      this.values_.length += newItems.length - deleteCount;
      for (var i2 = 0; i2 < newItems.length; i2++) {
        this.values_[index + i2] = newItems[i2];
      }
      for (var _i = 0; _i < oldItems.length; _i++) {
        this.values_[index + newItems.length + _i] = oldItems[_i];
      }
      return res;
    }
  };
  _proto.notifyArrayChildUpdate_ = function notifyArrayChildUpdate_(index, newValue, oldValue) {
    var notifySpy = !this.owned_ && isSpyEnabled();
    var notify = hasListeners(this);
    var change = notify || notifySpy ? {
      observableKind: "array",
      object: this.proxy_,
      type: UPDATE,
      debugObjectName: this.atom_.name_,
      index,
      newValue,
      oldValue
    } : null;
    this.atom_.reportChanged();
    if (notify) {
      notifyListeners(this, change);
    }
  };
  _proto.notifyArraySplice_ = function notifyArraySplice_(index, added, removed) {
    var notifySpy = !this.owned_ && isSpyEnabled();
    var notify = hasListeners(this);
    var change = notify || notifySpy ? {
      observableKind: "array",
      object: this.proxy_,
      debugObjectName: this.atom_.name_,
      type: SPLICE,
      index,
      removed,
      added,
      removedCount: removed.length,
      addedCount: added.length
    } : null;
    this.atom_.reportChanged();
    if (notify) {
      notifyListeners(this, change);
    }
  };
  _proto.get_ = function get_(index) {
    if (this.legacyMode_ && index >= this.values_.length) {
      console.warn("[mobx] Out of bounds read: " + index);
      return void 0;
    }
    this.atom_.reportObserved();
    return this.dehanceValue_(this.values_[index]);
  };
  _proto.set_ = function set_(index, newValue) {
    var values2 = this.values_;
    if (this.legacyMode_ && index > values2.length) {
      die(17, index, values2.length);
    }
    if (index < values2.length) {
      checkIfStateModificationsAreAllowed(this.atom_);
      var oldValue = values2[index];
      if (hasInterceptors(this)) {
        var change = interceptChange(this, {
          type: UPDATE,
          object: this.proxy_,
          // since "this" is the real array we need to pass its proxy
          index,
          newValue
        });
        if (!change) {
          return;
        }
        newValue = change.newValue;
      }
      newValue = this.enhancer_(newValue, oldValue);
      var changed = newValue !== oldValue;
      if (changed) {
        values2[index] = newValue;
        this.notifyArrayChildUpdate_(index, newValue, oldValue);
      }
    } else {
      var newItems = new Array(index + 1 - values2.length);
      for (var i2 = 0; i2 < newItems.length - 1; i2++) {
        newItems[i2] = void 0;
      }
      newItems[newItems.length - 1] = newValue;
      this.spliceWithArray_(values2.length, 0, newItems);
    }
  };
  return ObservableArrayAdministration2;
}();
function createObservableArray(initialValues, enhancer, name, owned) {
  if (name === void 0) {
    name = "ObservableArray";
  }
  if (owned === void 0) {
    owned = false;
  }
  assertProxies();
  return initObservable(function() {
    var adm = new ObservableArrayAdministration(name, enhancer, owned, false);
    addHiddenFinalProp(adm.values_, $mobx, adm);
    var proxy2 = new Proxy(adm.values_, arrayTraps);
    adm.proxy_ = proxy2;
    if (initialValues && initialValues.length) {
      adm.spliceWithArray_(0, 0, initialValues);
    }
    return proxy2;
  });
}
var arrayExtensions = {
  clear: function clear() {
    return this.splice(0);
  },
  replace: function replace(newItems) {
    var adm = this[$mobx];
    return adm.spliceWithArray_(0, adm.values_.length, newItems);
  },
  // Used by JSON.stringify
  toJSON: function toJSON() {
    return this.slice();
  },
  /*
   * functions that do alter the internal structure of the array, (based on lib.es6.d.ts)
   * since these functions alter the inner structure of the array, the have side effects.
   * Because the have side effects, they should not be used in computed function,
   * and for that reason the do not call dependencyState.notifyObserved
   */
  splice: function splice(index, deleteCount) {
    for (var _len = arguments.length, newItems = new Array(_len > 2 ? _len - 2 : 0), _key = 2; _key < _len; _key++) {
      newItems[_key - 2] = arguments[_key];
    }
    var adm = this[$mobx];
    switch (arguments.length) {
      case 0:
        return [];
      case 1:
        return adm.spliceWithArray_(index);
      case 2:
        return adm.spliceWithArray_(index, deleteCount);
    }
    return adm.spliceWithArray_(index, deleteCount, newItems);
  },
  spliceWithArray: function spliceWithArray(index, deleteCount, newItems) {
    return this[$mobx].spliceWithArray_(index, deleteCount, newItems);
  },
  push: function push() {
    var adm = this[$mobx];
    for (var _len2 = arguments.length, items = new Array(_len2), _key2 = 0; _key2 < _len2; _key2++) {
      items[_key2] = arguments[_key2];
    }
    adm.spliceWithArray_(adm.values_.length, 0, items);
    return adm.values_.length;
  },
  pop: function pop() {
    return this.splice(Math.max(this[$mobx].values_.length - 1, 0), 1)[0];
  },
  shift: function shift() {
    return this.splice(0, 1)[0];
  },
  unshift: function unshift() {
    var adm = this[$mobx];
    for (var _len3 = arguments.length, items = new Array(_len3), _key3 = 0; _key3 < _len3; _key3++) {
      items[_key3] = arguments[_key3];
    }
    adm.spliceWithArray_(0, 0, items);
    return adm.values_.length;
  },
  reverse: function reverse() {
    if (globalState.trackingDerivation) {
      die(37, "reverse");
    }
    this.replace(this.slice().reverse());
    return this;
  },
  sort: function sort() {
    if (globalState.trackingDerivation) {
      die(37, "sort");
    }
    var copy = this.slice();
    copy.sort.apply(copy, arguments);
    this.replace(copy);
    return this;
  },
  remove: function remove2(value2) {
    var adm = this[$mobx];
    var idx = adm.dehanceValues_(adm.values_).indexOf(value2);
    if (idx > -1) {
      this.splice(idx, 1);
      return true;
    }
    return false;
  }
};
addArrayExtension("at", simpleFunc);
addArrayExtension("concat", simpleFunc);
addArrayExtension("flat", simpleFunc);
addArrayExtension("includes", simpleFunc);
addArrayExtension("indexOf", simpleFunc);
addArrayExtension("join", simpleFunc);
addArrayExtension("lastIndexOf", simpleFunc);
addArrayExtension("slice", simpleFunc);
addArrayExtension("toString", simpleFunc);
addArrayExtension("toLocaleString", simpleFunc);
addArrayExtension("toSorted", simpleFunc);
addArrayExtension("toSpliced", simpleFunc);
addArrayExtension("with", simpleFunc);
addArrayExtension("every", mapLikeFunc);
addArrayExtension("filter", mapLikeFunc);
addArrayExtension("find", mapLikeFunc);
addArrayExtension("findIndex", mapLikeFunc);
addArrayExtension("findLast", mapLikeFunc);
addArrayExtension("findLastIndex", mapLikeFunc);
addArrayExtension("flatMap", mapLikeFunc);
addArrayExtension("forEach", mapLikeFunc);
addArrayExtension("map", mapLikeFunc);
addArrayExtension("some", mapLikeFunc);
addArrayExtension("toReversed", mapLikeFunc);
addArrayExtension("reduce", reduceLikeFunc);
addArrayExtension("reduceRight", reduceLikeFunc);
function addArrayExtension(funcName, funcFactory) {
  if (typeof Array.prototype[funcName] === "function") {
    arrayExtensions[funcName] = funcFactory(funcName);
  }
}
function simpleFunc(funcName) {
  return function() {
    var adm = this[$mobx];
    adm.atom_.reportObserved();
    var dehancedValues = adm.dehanceValues_(adm.values_);
    return dehancedValues[funcName].apply(dehancedValues, arguments);
  };
}
function mapLikeFunc(funcName) {
  return function(callback, thisArg) {
    var _this2 = this;
    var adm = this[$mobx];
    adm.atom_.reportObserved();
    var dehancedValues = adm.dehanceValues_(adm.values_);
    return dehancedValues[funcName](function(element, index) {
      return callback.call(thisArg, element, index, _this2);
    });
  };
}
function reduceLikeFunc(funcName) {
  return function() {
    var _this3 = this;
    var adm = this[$mobx];
    adm.atom_.reportObserved();
    var dehancedValues = adm.dehanceValues_(adm.values_);
    var callback = arguments[0];
    arguments[0] = function(accumulator, currentValue, index) {
      return callback(accumulator, currentValue, index, _this3);
    };
    return dehancedValues[funcName].apply(dehancedValues, arguments);
  };
}
var isObservableArrayAdministration = /* @__PURE__ */ createInstanceofPredicate("ObservableArrayAdministration", ObservableArrayAdministration);
function isObservableArray(thing) {
  return isObject$1(thing) && isObservableArrayAdministration(thing[$mobx]);
}
var ObservableMapMarker = {};
var ADD = "add";
var DELETE = "delete";
var ObservableMap = /* @__PURE__ */ function() {
  function ObservableMap2(initialData, enhancer_, name_) {
    var _this = this;
    if (enhancer_ === void 0) {
      enhancer_ = deepEnhancer;
    }
    if (name_ === void 0) {
      name_ = "ObservableMap";
    }
    this.enhancer_ = void 0;
    this.name_ = void 0;
    this[$mobx] = ObservableMapMarker;
    this.data_ = void 0;
    this.hasMap_ = void 0;
    this.keysAtom_ = void 0;
    this.interceptors_ = void 0;
    this.changeListeners_ = void 0;
    this.dehancer = void 0;
    this.enhancer_ = enhancer_;
    this.name_ = name_;
    if (!isFunction$2(Map)) {
      die(18);
    }
    initObservable(function() {
      _this.keysAtom_ = createAtom(false ? _this.name_ + ".keys()" : "ObservableMap.keys()");
      _this.data_ = /* @__PURE__ */ new Map();
      _this.hasMap_ = /* @__PURE__ */ new Map();
      if (initialData) {
        _this.merge(initialData);
      }
    });
  }
  var _proto = ObservableMap2.prototype;
  _proto.has_ = function has_(key) {
    return this.data_.has(key);
  };
  _proto.has = function has3(key) {
    var _this2 = this;
    if (!globalState.trackingDerivation) {
      return this.has_(key);
    }
    var entry = this.hasMap_.get(key);
    if (!entry) {
      var newEntry = entry = new ObservableValue(this.has_(key), referenceEnhancer, "ObservableMap.key?");
      this.hasMap_.set(key, newEntry);
      onBecomeUnobserved(newEntry, function() {
        return _this2.hasMap_["delete"](key);
      });
    }
    return entry.get();
  };
  _proto.set = function set5(key, value2) {
    var hasKey = this.has_(key);
    if (hasInterceptors(this)) {
      var change = interceptChange(this, {
        type: hasKey ? UPDATE : ADD,
        object: this,
        newValue: value2,
        name: key
      });
      if (!change) {
        return this;
      }
      value2 = change.newValue;
    }
    if (hasKey) {
      this.updateValue_(key, value2);
    } else {
      this.addValue_(key, value2);
    }
    return this;
  };
  _proto["delete"] = function _delete(key) {
    var _this3 = this;
    checkIfStateModificationsAreAllowed(this.keysAtom_);
    if (hasInterceptors(this)) {
      var change = interceptChange(this, {
        type: DELETE,
        object: this,
        name: key
      });
      if (!change) {
        return false;
      }
    }
    if (this.has_(key)) {
      var notifySpy = isSpyEnabled();
      var notify = hasListeners(this);
      var _change = notify || notifySpy ? {
        observableKind: "map",
        debugObjectName: this.name_,
        type: DELETE,
        object: this,
        oldValue: this.data_.get(key).value_,
        name: key
      } : null;
      transaction(function() {
        var _this3$hasMap_$get;
        _this3.keysAtom_.reportChanged();
        (_this3$hasMap_$get = _this3.hasMap_.get(key)) == null || _this3$hasMap_$get.setNewValue_(false);
        var observable2 = _this3.data_.get(key);
        observable2.setNewValue_(void 0);
        _this3.data_["delete"](key);
      });
      if (notify) {
        notifyListeners(this, _change);
      }
      return true;
    }
    return false;
  };
  _proto.updateValue_ = function updateValue_(key, newValue) {
    var observable2 = this.data_.get(key);
    newValue = observable2.prepareNewValue_(newValue);
    if (newValue !== globalState.UNCHANGED) {
      var notifySpy = isSpyEnabled();
      var notify = hasListeners(this);
      var change = notify || notifySpy ? {
        observableKind: "map",
        debugObjectName: this.name_,
        type: UPDATE,
        object: this,
        oldValue: observable2.value_,
        name: key,
        newValue
      } : null;
      observable2.setNewValue_(newValue);
      if (notify) {
        notifyListeners(this, change);
      }
    }
  };
  _proto.addValue_ = function addValue_(key, newValue) {
    var _this4 = this;
    checkIfStateModificationsAreAllowed(this.keysAtom_);
    transaction(function() {
      var _this4$hasMap_$get;
      var observable2 = new ObservableValue(newValue, _this4.enhancer_, "ObservableMap.key");
      _this4.data_.set(key, observable2);
      newValue = observable2.value_;
      (_this4$hasMap_$get = _this4.hasMap_.get(key)) == null || _this4$hasMap_$get.setNewValue_(true);
      _this4.keysAtom_.reportChanged();
    });
    var notifySpy = isSpyEnabled();
    var notify = hasListeners(this);
    var change = notify || notifySpy ? {
      observableKind: "map",
      debugObjectName: this.name_,
      type: ADD,
      object: this,
      name: key,
      newValue
    } : null;
    if (notify) {
      notifyListeners(this, change);
    }
  };
  _proto.get = function get4(key) {
    if (this.has(key)) {
      return this.dehanceValue_(this.data_.get(key).get());
    }
    return this.dehanceValue_(void 0);
  };
  _proto.dehanceValue_ = function dehanceValue_(value2) {
    if (this.dehancer !== void 0) {
      return this.dehancer(value2);
    }
    return value2;
  };
  _proto.keys = function keys2() {
    this.keysAtom_.reportObserved();
    return this.data_.keys();
  };
  _proto.values = function values2() {
    var self2 = this;
    var keys2 = this.keys();
    return makeIterableForMap({
      next: function next() {
        var _keys$next = keys2.next(), done = _keys$next.done, value2 = _keys$next.value;
        return {
          done,
          value: done ? void 0 : self2.get(value2)
        };
      }
    });
  };
  _proto.entries = function entries2() {
    var self2 = this;
    var keys2 = this.keys();
    return makeIterableForMap({
      next: function next() {
        var _keys$next2 = keys2.next(), done = _keys$next2.done, value2 = _keys$next2.value;
        return {
          done,
          value: done ? void 0 : [value2, self2.get(value2)]
        };
      }
    });
  };
  _proto[Symbol.iterator] = function() {
    return this.entries();
  };
  _proto.forEach = function forEach(callback, thisArg) {
    for (var _iterator = _createForOfIteratorHelperLoose(this), _step; !(_step = _iterator()).done; ) {
      var _step$value = _step.value, key = _step$value[0], value2 = _step$value[1];
      callback.call(thisArg, value2, key, this);
    }
  };
  _proto.merge = function merge(other) {
    var _this5 = this;
    if (isObservableMap(other)) {
      other = new Map(other);
    }
    transaction(function() {
      if (isPlainObject(other)) {
        getPlainObjectKeys(other).forEach(function(key) {
          return _this5.set(key, other[key]);
        });
      } else if (Array.isArray(other)) {
        other.forEach(function(_ref) {
          var key = _ref[0], value2 = _ref[1];
          return _this5.set(key, value2);
        });
      } else if (isES6Map(other)) {
        if (!isPlainES6Map(other)) {
          die(19, other);
        }
        other.forEach(function(value2, key) {
          return _this5.set(key, value2);
        });
      } else if (other !== null && other !== void 0) {
        die(20, other);
      }
    });
    return this;
  };
  _proto.clear = function clear2() {
    var _this6 = this;
    transaction(function() {
      untracked(function() {
        for (var _iterator2 = _createForOfIteratorHelperLoose(_this6.keys()), _step2; !(_step2 = _iterator2()).done; ) {
          var key = _step2.value;
          _this6["delete"](key);
        }
      });
    });
  };
  _proto.replace = function replace2(values2) {
    var _this7 = this;
    transaction(function() {
      var replacementMap = convertToMap(values2);
      var orderedData = /* @__PURE__ */ new Map();
      var keysReportChangedCalled = false;
      for (var _iterator3 = _createForOfIteratorHelperLoose(_this7.data_.keys()), _step3; !(_step3 = _iterator3()).done; ) {
        var key = _step3.value;
        if (!replacementMap.has(key)) {
          var deleted = _this7["delete"](key);
          if (deleted) {
            keysReportChangedCalled = true;
          } else {
            var value2 = _this7.data_.get(key);
            orderedData.set(key, value2);
          }
        }
      }
      for (var _iterator4 = _createForOfIteratorHelperLoose(replacementMap.entries()), _step4; !(_step4 = _iterator4()).done; ) {
        var _step4$value = _step4.value, _key = _step4$value[0], _value2 = _step4$value[1];
        var keyExisted = _this7.data_.has(_key);
        _this7.set(_key, _value2);
        if (_this7.data_.has(_key)) {
          var _value22 = _this7.data_.get(_key);
          orderedData.set(_key, _value22);
          if (!keyExisted) {
            keysReportChangedCalled = true;
          }
        }
      }
      if (!keysReportChangedCalled) {
        if (_this7.data_.size !== orderedData.size) {
          _this7.keysAtom_.reportChanged();
        } else {
          var iter1 = _this7.data_.keys();
          var iter2 = orderedData.keys();
          var next1 = iter1.next();
          var next2 = iter2.next();
          while (!next1.done) {
            if (next1.value !== next2.value) {
              _this7.keysAtom_.reportChanged();
              break;
            }
            next1 = iter1.next();
            next2 = iter2.next();
          }
        }
      }
      _this7.data_ = orderedData;
    });
    return this;
  };
  _proto.toString = function toString2() {
    return "[object ObservableMap]";
  };
  _proto.toJSON = function toJSON2() {
    return Array.from(this);
  };
  _proto.observe_ = function observe_(listener, fireImmediately) {
    return registerListener(this, listener);
  };
  _proto.intercept_ = function intercept_(handler) {
    return registerInterceptor(this, handler);
  };
  return _createClass(ObservableMap2, [{
    key: "size",
    get: function get4() {
      this.keysAtom_.reportObserved();
      return this.data_.size;
    }
  }, {
    key: Symbol.toStringTag,
    get: function get4() {
      return "Map";
    }
  }]);
}();
var isObservableMap = /* @__PURE__ */ createInstanceofPredicate("ObservableMap", ObservableMap);
function makeIterableForMap(iterator2) {
  iterator2[Symbol.toStringTag] = "MapIterator";
  return makeIterable(iterator2);
}
function convertToMap(dataStructure) {
  if (isES6Map(dataStructure) || isObservableMap(dataStructure)) {
    return dataStructure;
  } else if (Array.isArray(dataStructure)) {
    return new Map(dataStructure);
  } else if (isPlainObject(dataStructure)) {
    var map2 = /* @__PURE__ */ new Map();
    for (var key in dataStructure) {
      map2.set(key, dataStructure[key]);
    }
    return map2;
  } else {
    return die(21, dataStructure);
  }
}
var ObservableSetMarker = {};
var ObservableSet = /* @__PURE__ */ function() {
  function ObservableSet2(initialData, enhancer, name_) {
    var _this = this;
    if (enhancer === void 0) {
      enhancer = deepEnhancer;
    }
    if (name_ === void 0) {
      name_ = "ObservableSet";
    }
    this.name_ = void 0;
    this[$mobx] = ObservableSetMarker;
    this.data_ = /* @__PURE__ */ new Set();
    this.atom_ = void 0;
    this.changeListeners_ = void 0;
    this.interceptors_ = void 0;
    this.dehancer = void 0;
    this.enhancer_ = void 0;
    this.name_ = name_;
    if (!isFunction$2(Set)) {
      die(22);
    }
    this.enhancer_ = function(newV, oldV) {
      return enhancer(newV, oldV, name_);
    };
    initObservable(function() {
      _this.atom_ = createAtom(_this.name_);
      if (initialData) {
        _this.replace(initialData);
      }
    });
  }
  var _proto = ObservableSet2.prototype;
  _proto.dehanceValue_ = function dehanceValue_(value2) {
    if (this.dehancer !== void 0) {
      return this.dehancer(value2);
    }
    return value2;
  };
  _proto.clear = function clear2() {
    var _this2 = this;
    transaction(function() {
      untracked(function() {
        for (var _iterator = _createForOfIteratorHelperLoose(_this2.data_.values()), _step; !(_step = _iterator()).done; ) {
          var value2 = _step.value;
          _this2["delete"](value2);
        }
      });
    });
  };
  _proto.forEach = function forEach(callbackFn, thisArg) {
    for (var _iterator2 = _createForOfIteratorHelperLoose(this), _step2; !(_step2 = _iterator2()).done; ) {
      var value2 = _step2.value;
      callbackFn.call(thisArg, value2, value2, this);
    }
  };
  _proto.add = function add(value2) {
    var _this3 = this;
    checkIfStateModificationsAreAllowed(this.atom_);
    if (hasInterceptors(this)) {
      var change = interceptChange(this, {
        type: ADD,
        object: this,
        newValue: value2
      });
      if (!change) {
        return this;
      }
      value2 = change.newValue;
    }
    if (!this.has(value2)) {
      transaction(function() {
        _this3.data_.add(_this3.enhancer_(value2, void 0));
        _this3.atom_.reportChanged();
      });
      var notifySpy = false;
      var notify = hasListeners(this);
      var _change = notify || notifySpy ? {
        observableKind: "set",
        debugObjectName: this.name_,
        type: ADD,
        object: this,
        newValue: value2
      } : null;
      if (notify) {
        notifyListeners(this, _change);
      }
    }
    return this;
  };
  _proto["delete"] = function _delete(value2) {
    var _this4 = this;
    if (hasInterceptors(this)) {
      var change = interceptChange(this, {
        type: DELETE,
        object: this,
        oldValue: value2
      });
      if (!change) {
        return false;
      }
    }
    if (this.has(value2)) {
      var notifySpy = false;
      var notify = hasListeners(this);
      var _change2 = notify || notifySpy ? {
        observableKind: "set",
        debugObjectName: this.name_,
        type: DELETE,
        object: this,
        oldValue: value2
      } : null;
      transaction(function() {
        _this4.atom_.reportChanged();
        _this4.data_["delete"](value2);
      });
      if (notify) {
        notifyListeners(this, _change2);
      }
      return true;
    }
    return false;
  };
  _proto.has = function has3(value2) {
    this.atom_.reportObserved();
    return this.data_.has(this.dehanceValue_(value2));
  };
  _proto.entries = function entries2() {
    var values2 = this.values();
    return makeIterableForSet({
      next: function next() {
        var _values$next = values2.next(), value2 = _values$next.value, done = _values$next.done;
        return !done ? {
          value: [value2, value2],
          done
        } : {
          value: void 0,
          done
        };
      }
    });
  };
  _proto.keys = function keys2() {
    return this.values();
  };
  _proto.values = function values2() {
    this.atom_.reportObserved();
    var self2 = this;
    var values3 = this.data_.values();
    return makeIterableForSet({
      next: function next() {
        var _values$next2 = values3.next(), value2 = _values$next2.value, done = _values$next2.done;
        return !done ? {
          value: self2.dehanceValue_(value2),
          done
        } : {
          value: void 0,
          done
        };
      }
    });
  };
  _proto.intersection = function intersection(otherSet) {
    if (isES6Set(otherSet) && !isObservableSet(otherSet)) {
      return otherSet.intersection(this);
    } else {
      var dehancedSet = new Set(this);
      return dehancedSet.intersection(otherSet);
    }
  };
  _proto.union = function union(otherSet) {
    if (isES6Set(otherSet) && !isObservableSet(otherSet)) {
      return otherSet.union(this);
    } else {
      var dehancedSet = new Set(this);
      return dehancedSet.union(otherSet);
    }
  };
  _proto.difference = function difference(otherSet) {
    return new Set(this).difference(otherSet);
  };
  _proto.symmetricDifference = function symmetricDifference(otherSet) {
    if (isES6Set(otherSet) && !isObservableSet(otherSet)) {
      return otherSet.symmetricDifference(this);
    } else {
      var dehancedSet = new Set(this);
      return dehancedSet.symmetricDifference(otherSet);
    }
  };
  _proto.isSubsetOf = function isSubsetOf(otherSet) {
    return new Set(this).isSubsetOf(otherSet);
  };
  _proto.isSupersetOf = function isSupersetOf(otherSet) {
    return new Set(this).isSupersetOf(otherSet);
  };
  _proto.isDisjointFrom = function isDisjointFrom(otherSet) {
    if (isES6Set(otherSet) && !isObservableSet(otherSet)) {
      return otherSet.isDisjointFrom(this);
    } else {
      var dehancedSet = new Set(this);
      return dehancedSet.isDisjointFrom(otherSet);
    }
  };
  _proto.replace = function replace2(other) {
    var _this5 = this;
    if (isObservableSet(other)) {
      other = new Set(other);
    }
    transaction(function() {
      if (Array.isArray(other)) {
        _this5.clear();
        other.forEach(function(value2) {
          return _this5.add(value2);
        });
      } else if (isES6Set(other)) {
        _this5.clear();
        other.forEach(function(value2) {
          return _this5.add(value2);
        });
      } else if (other !== null && other !== void 0) {
        die("Cannot initialize set from " + other);
      }
    });
    return this;
  };
  _proto.observe_ = function observe_(listener, fireImmediately) {
    return registerListener(this, listener);
  };
  _proto.intercept_ = function intercept_(handler) {
    return registerInterceptor(this, handler);
  };
  _proto.toJSON = function toJSON2() {
    return Array.from(this);
  };
  _proto.toString = function toString2() {
    return "[object ObservableSet]";
  };
  _proto[Symbol.iterator] = function() {
    return this.values();
  };
  return _createClass(ObservableSet2, [{
    key: "size",
    get: function get4() {
      this.atom_.reportObserved();
      return this.data_.size;
    }
  }, {
    key: Symbol.toStringTag,
    get: function get4() {
      return "Set";
    }
  }]);
}();
var isObservableSet = /* @__PURE__ */ createInstanceofPredicate("ObservableSet", ObservableSet);
function makeIterableForSet(iterator2) {
  iterator2[Symbol.toStringTag] = "SetIterator";
  return makeIterable(iterator2);
}
var descriptorCache = /* @__PURE__ */ Object.create(null);
var REMOVE = "remove";
var ObservableObjectAdministration = /* @__PURE__ */ function() {
  function ObservableObjectAdministration2(target_, values_, name_, defaultAnnotation_) {
    if (values_ === void 0) {
      values_ = /* @__PURE__ */ new Map();
    }
    if (defaultAnnotation_ === void 0) {
      defaultAnnotation_ = autoAnnotation;
    }
    this.target_ = void 0;
    this.values_ = void 0;
    this.name_ = void 0;
    this.defaultAnnotation_ = void 0;
    this.keysAtom_ = void 0;
    this.changeListeners_ = void 0;
    this.interceptors_ = void 0;
    this.proxy_ = void 0;
    this.isPlainObject_ = void 0;
    this.appliedAnnotations_ = void 0;
    this.pendingKeys_ = void 0;
    this.target_ = target_;
    this.values_ = values_;
    this.name_ = name_;
    this.defaultAnnotation_ = defaultAnnotation_;
    this.keysAtom_ = new Atom("ObservableObject.keys");
    this.isPlainObject_ = isPlainObject(this.target_);
  }
  var _proto = ObservableObjectAdministration2.prototype;
  _proto.getObservablePropValue_ = function getObservablePropValue_(key) {
    return this.values_.get(key).get();
  };
  _proto.setObservablePropValue_ = function setObservablePropValue_(key, newValue) {
    var observable2 = this.values_.get(key);
    if (observable2 instanceof ComputedValue) {
      observable2.set(newValue);
      return true;
    }
    if (hasInterceptors(this)) {
      var change = interceptChange(this, {
        type: UPDATE,
        object: this.proxy_ || this.target_,
        name: key,
        newValue
      });
      if (!change) {
        return null;
      }
      newValue = change.newValue;
    }
    newValue = observable2.prepareNewValue_(newValue);
    if (newValue !== globalState.UNCHANGED) {
      var notify = hasListeners(this);
      var notifySpy = false;
      var _change = notify || notifySpy ? {
        type: UPDATE,
        observableKind: "object",
        debugObjectName: this.name_,
        object: this.proxy_ || this.target_,
        oldValue: observable2.value_,
        name: key,
        newValue
      } : null;
      observable2.setNewValue_(newValue);
      if (notify) {
        notifyListeners(this, _change);
      }
    }
    return true;
  };
  _proto.get_ = function get_(key) {
    if (globalState.trackingDerivation && !hasProp(this.target_, key)) {
      this.has_(key);
    }
    return this.target_[key];
  };
  _proto.set_ = function set_(key, value2, proxyTrap) {
    if (proxyTrap === void 0) {
      proxyTrap = false;
    }
    if (hasProp(this.target_, key)) {
      if (this.values_.has(key)) {
        return this.setObservablePropValue_(key, value2);
      } else if (proxyTrap) {
        return Reflect.set(this.target_, key, value2);
      } else {
        this.target_[key] = value2;
        return true;
      }
    } else {
      return this.extend_(key, {
        value: value2,
        enumerable: true,
        writable: true,
        configurable: true
      }, this.defaultAnnotation_, proxyTrap);
    }
  };
  _proto.has_ = function has_(key) {
    if (!globalState.trackingDerivation) {
      return key in this.target_;
    }
    this.pendingKeys_ || (this.pendingKeys_ = /* @__PURE__ */ new Map());
    var entry = this.pendingKeys_.get(key);
    if (!entry) {
      entry = new ObservableValue(key in this.target_, referenceEnhancer, "ObservableObject.key?");
      this.pendingKeys_.set(key, entry);
    }
    return entry.get();
  };
  _proto.make_ = function make_2(key, annotation) {
    if (annotation === true) {
      annotation = this.defaultAnnotation_;
    }
    if (annotation === false) {
      return;
    }
    if (!(key in this.target_)) {
      var _this$target_$storedA;
      if ((_this$target_$storedA = this.target_[storedAnnotationsSymbol]) != null && _this$target_$storedA[key]) {
        return;
      } else {
        die(1, annotation.annotationType_, this.name_ + "." + key.toString());
      }
    }
    var source2 = this.target_;
    while (source2 && source2 !== objectPrototype) {
      var descriptor = getDescriptor(source2, key);
      if (descriptor) {
        var outcome = annotation.make_(this, key, descriptor, source2);
        if (outcome === 0) {
          return;
        }
        if (outcome === 1) {
          break;
        }
      }
      source2 = Object.getPrototypeOf(source2);
    }
    recordAnnotationApplied(this, annotation, key);
  };
  _proto.extend_ = function extend_2(key, descriptor, annotation, proxyTrap) {
    if (proxyTrap === void 0) {
      proxyTrap = false;
    }
    if (annotation === true) {
      annotation = this.defaultAnnotation_;
    }
    if (annotation === false) {
      return this.defineProperty_(key, descriptor, proxyTrap);
    }
    var outcome = annotation.extend_(this, key, descriptor, proxyTrap);
    if (outcome) {
      recordAnnotationApplied(this, annotation, key);
    }
    return outcome;
  };
  _proto.defineProperty_ = function defineProperty_(key, descriptor, proxyTrap) {
    if (proxyTrap === void 0) {
      proxyTrap = false;
    }
    checkIfStateModificationsAreAllowed(this.keysAtom_);
    try {
      startBatch$1();
      var deleteOutcome = this.delete_(key);
      if (!deleteOutcome) {
        return deleteOutcome;
      }
      if (hasInterceptors(this)) {
        var change = interceptChange(this, {
          object: this.proxy_ || this.target_,
          name: key,
          type: ADD,
          newValue: descriptor.value
        });
        if (!change) {
          return null;
        }
        var newValue = change.newValue;
        if (descriptor.value !== newValue) {
          descriptor = _extends({}, descriptor, {
            value: newValue
          });
        }
      }
      if (proxyTrap) {
        if (!Reflect.defineProperty(this.target_, key, descriptor)) {
          return false;
        }
      } else {
        defineProperty(this.target_, key, descriptor);
      }
      this.notifyPropertyAddition_(key, descriptor.value);
    } finally {
      endBatch$1();
    }
    return true;
  };
  _proto.defineObservableProperty_ = function defineObservableProperty_(key, value2, enhancer, proxyTrap) {
    if (proxyTrap === void 0) {
      proxyTrap = false;
    }
    checkIfStateModificationsAreAllowed(this.keysAtom_);
    try {
      startBatch$1();
      var deleteOutcome = this.delete_(key);
      if (!deleteOutcome) {
        return deleteOutcome;
      }
      if (hasInterceptors(this)) {
        var change = interceptChange(this, {
          object: this.proxy_ || this.target_,
          name: key,
          type: ADD,
          newValue: value2
        });
        if (!change) {
          return null;
        }
        value2 = change.newValue;
      }
      var cachedDescriptor = getCachedObservablePropDescriptor(key);
      var descriptor = {
        configurable: globalState.safeDescriptors ? this.isPlainObject_ : true,
        enumerable: true,
        get: cachedDescriptor.get,
        set: cachedDescriptor.set
      };
      if (proxyTrap) {
        if (!Reflect.defineProperty(this.target_, key, descriptor)) {
          return false;
        }
      } else {
        defineProperty(this.target_, key, descriptor);
      }
      var observable2 = new ObservableValue(value2, enhancer, false ? this.name_ + "." + key.toString() : "ObservableObject.key", false);
      this.values_.set(key, observable2);
      this.notifyPropertyAddition_(key, observable2.value_);
    } finally {
      endBatch$1();
    }
    return true;
  };
  _proto.defineComputedProperty_ = function defineComputedProperty_(key, options, proxyTrap) {
    if (proxyTrap === void 0) {
      proxyTrap = false;
    }
    checkIfStateModificationsAreAllowed(this.keysAtom_);
    try {
      startBatch$1();
      var deleteOutcome = this.delete_(key);
      if (!deleteOutcome) {
        return deleteOutcome;
      }
      if (hasInterceptors(this)) {
        var change = interceptChange(this, {
          object: this.proxy_ || this.target_,
          name: key,
          type: ADD,
          newValue: void 0
        });
        if (!change) {
          return null;
        }
      }
      options.name || (options.name = false ? this.name_ + "." + key.toString() : "ObservableObject.key");
      options.context = this.proxy_ || this.target_;
      var cachedDescriptor = getCachedObservablePropDescriptor(key);
      var descriptor = {
        configurable: globalState.safeDescriptors ? this.isPlainObject_ : true,
        enumerable: false,
        get: cachedDescriptor.get,
        set: cachedDescriptor.set
      };
      if (proxyTrap) {
        if (!Reflect.defineProperty(this.target_, key, descriptor)) {
          return false;
        }
      } else {
        defineProperty(this.target_, key, descriptor);
      }
      this.values_.set(key, new ComputedValue(options));
      this.notifyPropertyAddition_(key, void 0);
    } finally {
      endBatch$1();
    }
    return true;
  };
  _proto.delete_ = function delete_(key, proxyTrap) {
    if (proxyTrap === void 0) {
      proxyTrap = false;
    }
    checkIfStateModificationsAreAllowed(this.keysAtom_);
    if (!hasProp(this.target_, key)) {
      return true;
    }
    if (hasInterceptors(this)) {
      var change = interceptChange(this, {
        object: this.proxy_ || this.target_,
        name: key,
        type: REMOVE
      });
      if (!change) {
        return null;
      }
    }
    try {
      var _this$pendingKeys_;
      startBatch$1();
      var notify = hasListeners(this);
      var notifySpy = false;
      var observable2 = this.values_.get(key);
      var value2 = void 0;
      if (!observable2 && (notify || notifySpy)) {
        var _getDescriptor2;
        value2 = (_getDescriptor2 = getDescriptor(this.target_, key)) == null ? void 0 : _getDescriptor2.value;
      }
      if (proxyTrap) {
        if (!Reflect.deleteProperty(this.target_, key)) {
          return false;
        }
      } else {
        delete this.target_[key];
      }
      if (false) ;
      if (observable2) {
        this.values_["delete"](key);
        if (observable2 instanceof ObservableValue) {
          value2 = observable2.value_;
        }
        propagateChanged(observable2);
      }
      this.keysAtom_.reportChanged();
      (_this$pendingKeys_ = this.pendingKeys_) == null || (_this$pendingKeys_ = _this$pendingKeys_.get(key)) == null || _this$pendingKeys_.set(key in this.target_);
      if (notify || notifySpy) {
        var _change2 = {
          type: REMOVE,
          observableKind: "object",
          object: this.proxy_ || this.target_,
          debugObjectName: this.name_,
          oldValue: value2,
          name: key
        };
        if (false) ;
        if (notify) {
          notifyListeners(this, _change2);
        }
        if (false) ;
      }
    } finally {
      endBatch$1();
    }
    return true;
  };
  _proto.observe_ = function observe_(callback, fireImmediately) {
    return registerListener(this, callback);
  };
  _proto.intercept_ = function intercept_(handler) {
    return registerInterceptor(this, handler);
  };
  _proto.notifyPropertyAddition_ = function notifyPropertyAddition_(key, value2) {
    var _this$pendingKeys_2;
    var notify = hasListeners(this);
    var notifySpy = false;
    if (notify || notifySpy) {
      var change = notify || notifySpy ? {
        type: ADD,
        observableKind: "object",
        debugObjectName: this.name_,
        object: this.proxy_ || this.target_,
        name: key,
        newValue: value2
      } : null;
      if (notify) {
        notifyListeners(this, change);
      }
    }
    (_this$pendingKeys_2 = this.pendingKeys_) == null || (_this$pendingKeys_2 = _this$pendingKeys_2.get(key)) == null || _this$pendingKeys_2.set(true);
    this.keysAtom_.reportChanged();
  };
  _proto.ownKeys_ = function ownKeys_() {
    this.keysAtom_.reportObserved();
    return ownKeys(this.target_);
  };
  _proto.keys_ = function keys_() {
    this.keysAtom_.reportObserved();
    return Object.keys(this.target_);
  };
  return ObservableObjectAdministration2;
}();
function asObservableObject(target, options) {
  var _options$name;
  if (hasProp(target, $mobx)) {
    return target;
  }
  var name = (_options$name = options == null ? void 0 : options.name) != null ? _options$name : "ObservableObject";
  var adm = new ObservableObjectAdministration(target, /* @__PURE__ */ new Map(), String(name), getAnnotationFromOptions(options));
  addHiddenProp(target, $mobx, adm);
  return target;
}
var isObservableObjectAdministration = /* @__PURE__ */ createInstanceofPredicate("ObservableObjectAdministration", ObservableObjectAdministration);
function getCachedObservablePropDescriptor(key) {
  return descriptorCache[key] || (descriptorCache[key] = {
    get: function get4() {
      return this[$mobx].getObservablePropValue_(key);
    },
    set: function set5(value2) {
      return this[$mobx].setObservablePropValue_(key, value2);
    }
  });
}
function isObservableObject(thing) {
  if (isObject$1(thing)) {
    return isObservableObjectAdministration(thing[$mobx]);
  }
  return false;
}
function recordAnnotationApplied(adm, annotation, key) {
  var _adm$target_$storedAn;
  (_adm$target_$storedAn = adm.target_[storedAnnotationsSymbol]) == null || delete _adm$target_$storedAn[key];
}
var ENTRY_0 = /* @__PURE__ */ createArrayEntryDescriptor(0);
var safariPrototypeSetterInheritanceBug = /* @__PURE__ */ function() {
  var v2 = false;
  var p2 = {};
  Object.defineProperty(p2, "0", {
    set: function set5() {
      v2 = true;
    }
  });
  Object.create(p2)["0"] = 1;
  return v2 === false;
}();
var OBSERVABLE_ARRAY_BUFFER_SIZE = 0;
var StubArray = function StubArray2() {
};
function inherit(ctor, proto) {
  if (Object.setPrototypeOf) {
    Object.setPrototypeOf(ctor.prototype, proto);
  } else if (ctor.prototype.__proto__ !== void 0) {
    ctor.prototype.__proto__ = proto;
  } else {
    ctor.prototype = proto;
  }
}
inherit(StubArray, Array.prototype);
var LegacyObservableArray = /* @__PURE__ */ function(_StubArray) {
  function LegacyObservableArray2(initialValues, enhancer, name, owned) {
    var _this;
    if (name === void 0) {
      name = "ObservableArray";
    }
    if (owned === void 0) {
      owned = false;
    }
    _this = _StubArray.call(this) || this;
    initObservable(function() {
      var adm = new ObservableArrayAdministration(name, enhancer, owned, true);
      adm.proxy_ = _this;
      addHiddenFinalProp(_this, $mobx, adm);
      if (initialValues && initialValues.length) {
        _this.spliceWithArray(0, 0, initialValues);
      }
      if (safariPrototypeSetterInheritanceBug) {
        Object.defineProperty(_this, "0", ENTRY_0);
      }
    });
    return _this;
  }
  _inheritsLoose(LegacyObservableArray2, _StubArray);
  var _proto = LegacyObservableArray2.prototype;
  _proto.concat = function concat() {
    this[$mobx].atom_.reportObserved();
    for (var _len = arguments.length, arrays = new Array(_len), _key = 0; _key < _len; _key++) {
      arrays[_key] = arguments[_key];
    }
    return Array.prototype.concat.apply(
      this.slice(),
      //@ts-ignore
      arrays.map(function(a2) {
        return isObservableArray(a2) ? a2.slice() : a2;
      })
    );
  };
  _proto[Symbol.iterator] = function() {
    var self2 = this;
    var nextIndex = 0;
    return makeIterable({
      next: function next() {
        return nextIndex < self2.length ? {
          value: self2[nextIndex++],
          done: false
        } : {
          done: true,
          value: void 0
        };
      }
    });
  };
  return _createClass(LegacyObservableArray2, [{
    key: "length",
    get: function get4() {
      return this[$mobx].getArrayLength_();
    },
    set: function set5(newLength) {
      this[$mobx].setArrayLength_(newLength);
    }
  }, {
    key: Symbol.toStringTag,
    get: function get4() {
      return "Array";
    }
  }]);
}(StubArray);
Object.entries(arrayExtensions).forEach(function(_ref) {
  var prop = _ref[0], fn = _ref[1];
  if (prop !== "concat") {
    addHiddenProp(LegacyObservableArray.prototype, prop, fn);
  }
});
function createArrayEntryDescriptor(index) {
  return {
    enumerable: false,
    configurable: true,
    get: function get4() {
      return this[$mobx].get_(index);
    },
    set: function set5(value2) {
      this[$mobx].set_(index, value2);
    }
  };
}
function createArrayBufferItem(index) {
  defineProperty(LegacyObservableArray.prototype, "" + index, createArrayEntryDescriptor(index));
}
function reserveArrayBuffer(max) {
  if (max > OBSERVABLE_ARRAY_BUFFER_SIZE) {
    for (var index = OBSERVABLE_ARRAY_BUFFER_SIZE; index < max + 100; index++) {
      createArrayBufferItem(index);
    }
    OBSERVABLE_ARRAY_BUFFER_SIZE = max;
  }
}
reserveArrayBuffer(1e3);
function createLegacyArray(initialValues, enhancer, name) {
  return new LegacyObservableArray(initialValues, enhancer, name);
}
function getAtom(thing, property) {
  if (typeof thing === "object" && thing !== null) {
    if (isObservableArray(thing)) {
      if (property !== void 0) {
        die(23);
      }
      return thing[$mobx].atom_;
    }
    if (isObservableSet(thing)) {
      return thing.atom_;
    }
    if (isObservableMap(thing)) {
      if (property === void 0) {
        return thing.keysAtom_;
      }
      var observable2 = thing.data_.get(property) || thing.hasMap_.get(property);
      if (!observable2) {
        die(25, property, getDebugName(thing));
      }
      return observable2;
    }
    if (isObservableObject(thing)) {
      if (!property) {
        return die(26);
      }
      var _observable = thing[$mobx].values_.get(property);
      if (!_observable) {
        die(27, property, getDebugName(thing));
      }
      return _observable;
    }
    if (isAtom(thing) || isComputedValue(thing) || isReaction(thing)) {
      return thing;
    }
  } else if (isFunction$2(thing)) {
    if (isReaction(thing[$mobx])) {
      return thing[$mobx];
    }
  }
  die(28);
}
function getAdministration(thing, property) {
  if (!thing) {
    die(29);
  }
  if (isAtom(thing) || isComputedValue(thing) || isReaction(thing)) {
    return thing;
  }
  if (isObservableMap(thing) || isObservableSet(thing)) {
    return thing;
  }
  if (thing[$mobx]) {
    return thing[$mobx];
  }
  die(24, thing);
}
function getDebugName(thing, property) {
  var named;
  if (property !== void 0) {
    named = getAtom(thing, property);
  } else if (isAction(thing)) {
    return thing.name;
  } else if (isObservableObject(thing) || isObservableMap(thing) || isObservableSet(thing)) {
    named = getAdministration(thing);
  } else {
    named = getAtom(thing);
  }
  return named.name_;
}
function initObservable(cb) {
  var derivation = untrackedStart();
  var allowStateChanges2 = allowStateChangesStart(true);
  startBatch$1();
  try {
    return cb();
  } finally {
    endBatch$1();
    allowStateChangesEnd(allowStateChanges2);
    untrackedEnd(derivation);
  }
}
var toString = objectPrototype.toString;
function deepEqual(a2, b2, depth) {
  if (depth === void 0) {
    depth = -1;
  }
  return eq(a2, b2, depth);
}
function eq(a2, b2, depth, aStack, bStack) {
  if (a2 === b2) {
    return a2 !== 0 || 1 / a2 === 1 / b2;
  }
  if (a2 == null || b2 == null) {
    return false;
  }
  if (a2 !== a2) {
    return b2 !== b2;
  }
  var type = typeof a2;
  if (type !== "function" && type !== "object" && typeof b2 != "object") {
    return false;
  }
  var className = toString.call(a2);
  if (className !== toString.call(b2)) {
    return false;
  }
  switch (className) {
    case "[object RegExp]":
    case "[object String]":
      return "" + a2 === "" + b2;
    case "[object Number]":
      if (+a2 !== +a2) {
        return +b2 !== +b2;
      }
      return +a2 === 0 ? 1 / +a2 === 1 / b2 : +a2 === +b2;
    case "[object Date]":
    case "[object Boolean]":
      return +a2 === +b2;
    case "[object Symbol]":
      return typeof Symbol !== "undefined" && Symbol.valueOf.call(a2) === Symbol.valueOf.call(b2);
    case "[object Map]":
    case "[object Set]":
      if (depth >= 0) {
        depth++;
      }
      break;
  }
  a2 = unwrap(a2);
  b2 = unwrap(b2);
  var areArrays = className === "[object Array]";
  if (!areArrays) {
    if (typeof a2 != "object" || typeof b2 != "object") {
      return false;
    }
    var aCtor = a2.constructor, bCtor = b2.constructor;
    if (aCtor !== bCtor && !(isFunction$2(aCtor) && aCtor instanceof aCtor && isFunction$2(bCtor) && bCtor instanceof bCtor) && "constructor" in a2 && "constructor" in b2) {
      return false;
    }
  }
  if (depth === 0) {
    return false;
  } else if (depth < 0) {
    depth = -1;
  }
  aStack = aStack || [];
  bStack = bStack || [];
  var length = aStack.length;
  while (length--) {
    if (aStack[length] === a2) {
      return bStack[length] === b2;
    }
  }
  aStack.push(a2);
  bStack.push(b2);
  if (areArrays) {
    length = a2.length;
    if (length !== b2.length) {
      return false;
    }
    while (length--) {
      if (!eq(a2[length], b2[length], depth - 1, aStack, bStack)) {
        return false;
      }
    }
  } else {
    var keys2 = Object.keys(a2);
    var _length = keys2.length;
    if (Object.keys(b2).length !== _length) {
      return false;
    }
    for (var i2 = 0; i2 < _length; i2++) {
      var key = keys2[i2];
      if (!(hasProp(b2, key) && eq(a2[key], b2[key], depth - 1, aStack, bStack))) {
        return false;
      }
    }
  }
  aStack.pop();
  bStack.pop();
  return true;
}
function unwrap(a2) {
  if (isObservableArray(a2)) {
    return a2.slice();
  }
  if (isES6Map(a2) || isObservableMap(a2)) {
    return Array.from(a2.entries());
  }
  if (isES6Set(a2) || isObservableSet(a2)) {
    return Array.from(a2.entries());
  }
  return a2;
}
var _getGlobal$Iterator;
var maybeIteratorPrototype = ((_getGlobal$Iterator = getGlobal().Iterator) == null ? void 0 : _getGlobal$Iterator.prototype) || {};
function makeIterable(iterator2) {
  iterator2[Symbol.iterator] = getSelf;
  return Object.assign(Object.create(maybeIteratorPrototype), iterator2);
}
function getSelf() {
  return this;
}
["Symbol", "Map", "Set"].forEach(function(m2) {
  var g2 = getGlobal();
  if (typeof g2[m2] === "undefined") {
    die("MobX requires global '" + m2 + "' to be available or polyfilled");
  }
});
if (typeof __MOBX_DEVTOOLS_GLOBAL_HOOK__ === "object") {
  __MOBX_DEVTOOLS_GLOBAL_HOOK__.injectMobx({
    spy,
    extras: {
      getDebugName
    },
    $mobx
  });
}
const window$1 = globalThis;
const queueMicrotask$1 = window$1.queueMicrotask;
const Object$1 = window$1.Object;
const Array$1 = window$1.Array;
const Symbol$1 = window$1.Symbol;
const assign = Object$1.assign;
const freeze = Object$1.freeze;
const call$1 = (fns) => {
  for (const fn of fns) fn();
};
const empty = Object$1.create.bind(null, null);
const nothing = freeze(empty());
function getValue$1(value2) {
  while (typeof value2 === "function")
    value2 = /** @type {() => T} */
    value2();
  return value2;
}
const isFunction$1 = (value2) => typeof value2 === "function";
const isPromise = (value2) => isFunction$1(
  /** @type {any} */
  value2 == null ? void 0 : value2.then
);
const isArray$1 = Array$1.isArray;
const noop$2 = () => {
};
function removeFromArray(array2, value2) {
  const index = array2.indexOf(value2);
  if (index !== -1) array2.splice(index, 1);
}
function walkParents(context2, propertyName, cb) {
  while (context2) {
    if (cb(context2)) return true;
    context2 = context2[propertyName];
  }
  return false;
}
function createReactiveSystem() {
  let Owner2;
  let Listener2;
  let Updates2;
  let Effects2;
  let Time = 0;
  function doRead(o2) {
    if (Listener2) {
      const sourceSlot = o2.observers ? o2.observers.length : 0;
      if (Listener2.sources) {
        Listener2.sources.push(o2);
        Listener2.sourceSlots.push(sourceSlot);
      } else {
        Listener2.sources = [o2];
        Listener2.sourceSlots = [sourceSlot];
      }
      const observerSlot = Listener2.sources.length - 1;
      if (sourceSlot) {
        o2.observers.push(Listener2);
        o2.observerSlots.push(observerSlot);
      } else {
        o2.observers = [Listener2];
        o2.observerSlots = [observerSlot];
      }
    }
  }
  function doWrite(o2) {
    if (o2.observers && o2.observers.length) {
      runUpdates2(() => {
        for (const observer of o2.observers) {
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
      } else if (isArray$1(this.cleanups)) {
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
      } else if (isArray$1(this.cleanups)) {
        removeFromArray(this.cleanups, fn);
      }
    }
    /** @param {Computation} value */
    addOwned(value2) {
      if (!this.owned) {
        this.owned = value2;
      } else if (isArray$1(this.owned)) {
        this.owned.push(value2);
      } else {
        this.owned = [this.owned, value2];
      }
    }
    dispose() {
      this.disposeOwned();
      this.doCleanups();
    }
    disposeOwned() {
      if (!this.owned) ;
      else if (isArray$1(this.owned)) {
        for (let i2 = this.owned.length - 1; i2 >= 0; i2--) {
          this.owned[i2].dispose();
        }
        this.owned = void 0;
      } else {
        this.owned.dispose();
        this.owned = void 0;
      }
    }
    doCleanups() {
      if (!this.cleanups) ;
      else if (isArray$1(this.cleanups)) {
        for (let i2 = this.cleanups.length - 1; i2 >= 0; i2--) {
          this.cleanups[i2]();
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
        let source2;
        let observers;
        let index;
        let observer;
        let slot;
        while (this.sources.length) {
          source2 = this.sources.pop();
          observers = source2.observers;
          index = this.sourceSlots.pop();
          if (observers && observers.length) {
            observer = observers.pop();
            slot = source2.observerSlots.pop();
            if (index < observers.length) {
              observer.sourceSlots[slot] = index;
              observers[index] = observer;
              source2.observerSlots[index] = slot;
            }
          }
        }
      }
      super.dispose();
      this.state = 0;
    }
    queue() {
      Effects2.push(this);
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
      Effects2 ? Effects2.push(this) : batch2(() => this.update());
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
      batch2(() => this.update());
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
          const updates2 = Updates2;
          Updates2 = void 0;
          runUpdates2(() => upstream(this));
          Updates2 = updates2;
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
    write(value2) {
      if (!this.equals(this.value, value2)) {
        this.value = value2;
        doWrite(this);
      }
    }
    /**
     * @param {T} a
     * @param {T} b
     */
    equals(a2, b2) {
      return a2 === b2;
    }
    /**
     * @param {T} a
     * @param {T} b
     */
    equalsFalse(a2, b2) {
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
      Updates2.push(this);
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
    writeNextValue(value2) {
      if (!this.equals(this.value, value2)) {
        this.value = value2;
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
  function root3(fn, options) {
    const root4 = new Root(Owner2, options);
    return runWithOwner2(root4, () => fn(() => root4.dispose()));
  }
  function equalsFalse(a2, b2) {
    return false;
  }
  function equals2(a2, b2) {
    return a2 === b2;
  }
  // @__NO_SIDE_EFFECTS__
  function signal2(value2, options) {
    const o2 = {
      observers: void 0,
      observerSlots: void 0
    };
    let _equals;
    function read2() {
      if (Listener2) {
        doRead(o2);
      }
      return value2;
    }
    function write(val) {
      if (!_equals(value2, val)) {
        value2 = val;
        doWrite(o2);
        return true;
      }
      return false;
    }
    function update(val) {
      return write(untrack2(() => val(value2)));
    }
    const s2 = [read2, write, update];
    s2.read = read2;
    s2.write = write;
    s2.update = update;
    if (options) {
      assign(s2, options);
      if (options.equals === false) {
        _equals = equalsFalse;
      } else {
        _equals = equals2;
      }
    } else {
      _equals = equals2;
    }
    return s2;
  }
  function effect3(fn, options) {
    new Effect(Owner2, fn, options);
  }
  function track2(fn, options) {
    let ran;
    new Effect(
      Owner2,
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
    new SyncEffect(Owner2, fn, options);
  }
  function on2(depend, fn, options) {
    effect3(() => {
      depend();
      untrack2(fn);
    }, options);
  }
  // @__NO_SIDE_EFFECTS__
  function memo2(fn, options = void 0) {
    return (
      /** @type {SignalAccessor<T>} */
      /** @type {unknown} */
      new Memo(Owner2, fn, options).read
    );
  }
  const derived2 = (
    /** @type {import('./derived.d.ts').derived} */
    /** @type {unknown} */
    (...fn) => (
      /** @type {import('./derived.d.ts').derived} */
      /** @type {unknown} */
      new Derived(Owner2, fn)
    )
  );
  const batch2 = runUpdates2;
  function owner() {
    return Owner2;
  }
  function runWith(fn, owner2, listener = void 0) {
    if (listener === Listener2 && owner2 === Owner2) {
      return fn();
    }
    const prevOwner = Owner2;
    const prevListener = Listener2;
    Owner2 = owner2;
    Listener2 = listener;
    try {
      return fn();
    } finally {
      Owner2 = prevOwner;
      Listener2 = prevListener;
    }
  }
  function runWithOwner2(owner2, fn) {
    return runWith(() => runUpdates2(fn, true), owner2);
  }
  function untrack2(fn) {
    if (Listener2 === void 0) {
      return fn();
    }
    return runWith(fn, Owner2);
  }
  function cleanup3(fn) {
    Owner2 == null ? void 0 : Owner2.addCleanups(fn);
    return fn;
  }
  function runTop2(node) {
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
        for (let i2 = ancestors.length - 1, updates2; i2 >= 0; i2--) {
          node = ancestors[i2];
          switch (node.state) {
            case 1: {
              node.update();
              break;
            }
            case 2: {
              updates2 = Updates2;
              Updates2 = void 0;
              runUpdates2(() => upstream(node, ancestors[0]));
              Updates2 = updates2;
              break;
            }
          }
        }
      }
    }
  }
  function runUpdates2(fn, init = false) {
    if (Updates2) {
      return fn();
    }
    let wait = false;
    if (!init) {
      Updates2 = [];
    }
    if (Effects2) {
      wait = true;
    } else {
      Effects2 = [];
    }
    Time++;
    try {
      const res = fn();
      if (Updates2) {
        for (const update of Updates2) {
          runTop2(update);
        }
      }
      Updates2 = void 0;
      if (!wait) {
        const effects = Effects2;
        Effects2 = void 0;
        effects.length && runUpdates2(() => runEffects2(effects));
      }
      return res;
    } catch (err) {
      if (!wait) {
        Effects2 = void 0;
      }
      Updates2 = void 0;
      throw err;
    }
  }
  function runEffects2(queue) {
    let userLength = 0;
    for (const effect4 of queue) {
      if (effect4.user) {
        queue[userLength++] = effect4;
      } else {
        runTop2(effect4);
      }
    }
    for (let i2 = 0; i2 < userLength; i2++) {
      runTop2(queue[i2]);
    }
  }
  function upstream(node, ignore) {
    node.state = 0;
    for (const source2 of node.sources) {
      if (source2.sources) {
        switch (source2.state) {
          case 1: {
            if (source2 !== ignore && source2.updatedAt < Time) {
              runTop2(source2);
            }
            break;
          }
          case 2: {
            upstream(source2, ignore);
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
  function context2(defaultValue = void 0) {
    const id = Symbol$1();
    function useContext(newValue, fn) {
      if (newValue === void 0) {
        return (Owner2 == null ? void 0 : Owner2.context) && Owner2.context[id] !== void 0 ? Owner2.context[id] : defaultValue;
      } else {
        let ret;
        syncEffect2(() => {
          Owner2.context = {
            ...Owner2.context,
            [id]: newValue
          };
          ret = untrack2(fn);
        });
        return ret;
      }
    }
    useContext.Provider = (props) => (
      // @ts-expect-error
      useContext(props.value, () => context2.toHTML(props.children))
    );
    useContext.walk = (callback, context3) => walkParents(context3 || useContext(), "parent", callback);
    return useContext;
  }
  const owned = (cb, onCancel) => {
    if (cb) {
      const o2 = Owner2;
      let cleaned;
      const clean = cleanup3(() => {
        cleaned = null;
        onCancel && onCancel();
      });
      return (...args) => {
        o2 == null ? void 0 : o2.cleanupCancel(clean);
        return cleaned !== null && runWithOwner2(o2, () => cb(...args));
      };
    }
    return noop$2;
  };
  function withValue(value2, fn, writeDefaultValue = noop$2) {
    if (isFunction$1(value2)) {
      effect3(() => withValue(value2(), fn, writeDefaultValue));
    } else if (isPromise(value2)) {
      asyncTracking.add();
      writeDefaultValue();
      value2.then(
        owned(
          (value3) => {
            asyncTracking.remove();
            withValue(value3, fn, noop$2);
          },
          () => asyncTracking.remove()
        )
      );
    } else {
      fn(value2);
    }
  }
  const resolve = (value2, cbs) => isFunction$1(value2) ? track2(() => resolve(getValue$1(value2), cbs)) : isPromise(value2) ? value2.then(owned((value3) => resolve(value3, cbs))) : cbs.length ? resolve(() => cbs[0](value2), cbs.slice(1)) : value2;
  const action2 = (...cbs) => owned((...args) => {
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
        queueMicrotask$1(() => queueMicrotask$1(() => run3()));
      }
    }
    function run3() {
      added = false;
      if (count === 0) {
        const cbs = fns.slice();
        fns.length = 0;
        call$1(cbs);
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
  const useSuspense = /* @__PURE__ */ context2(new createSuspenseContext());
  return {
    action: action2,
    asyncTracking,
    batch: batch2,
    cleanup: cleanup3,
    context: context2,
    createSuspenseContext,
    derived: derived2,
    effect: effect3,
    memo: memo2,
    on: on2,
    owned,
    owner,
    root: root3,
    runWithOwner: runWithOwner2,
    signal: signal2,
    syncEffect: syncEffect2,
    untrack: untrack2,
    useSuspense,
    withValue
  };
}
const {
  batch: batch$2,
  memo,
  root,
  signal: signal$1,
  syncEffect
} = createReactiveSystem();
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
  constructor(fnOrValue, effect3, label) {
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
      this.effect = effect3 || false;
      this.state = CacheDirty;
      if (effect3) {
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
      const value2 = fnOrValue;
      if (!this.equals(this._value, value2)) {
        if (this.observers) {
          for (let i2 = 0; i2 < this.observers.length; i2++) {
            const observer = this.observers[i2];
            observer.stale(CacheDirty);
          }
        }
        this._value = value2;
      }
    }
  }
  stale(state2) {
    if (this.state < state2) {
      if (this.state === CacheClean && this.effect) {
        EffectQueue.push(this);
      }
      this.state = state2;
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
          const source2 = this.sources[i2];
          if (!source2.observers) {
            source2.observers = [this];
          } else {
            source2.observers.push(this);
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
      for (const source2 of this.sources) {
        source2.updateIfNecessary();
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
      const source2 = this.sources[i2];
      const swap = source2.observers.findIndex((v2) => v2 === this);
      source2.observers[swap] = source2.observers[source2.observers.length - 1];
      source2.observers.pop();
    }
  }
}
function stabilize() {
  for (let i2 = 0; i2 < EffectQueue.length; i2++) {
    EffectQueue[i2].get();
  }
  EffectQueue.length = 0;
}
var S = function S2(fn, value2) {
  var node = new ComputationNode(fn, value2);
  return function computation() {
    return node.current();
  };
};
Object.defineProperty(S, "default", { value: S });
S.root = function root2(fn) {
  var owner = Owner$1, root3 = fn.length === 0 ? UNOWNED$1 : new ComputationNode(null, null), result = void 0, disposer = fn.length === 0 ? null : function _dispose() {
    if (RunningClock !== null) {
      RootClock.disposes.add(root3);
    } else {
      dispose(root3);
    }
  };
  Owner$1 = root3;
  if (RunningClock === null) {
    result = topLevelRoot(fn, disposer, owner);
  } else {
    result = disposer === null ? fn() : fn(disposer);
    Owner$1 = owner;
  }
  return result;
};
function topLevelRoot(fn, disposer, owner) {
  try {
    return disposer === null ? fn() : fn(disposer);
  } finally {
    Owner$1 = owner;
  }
}
S.on = function on(ev, fn, seed, onchanges) {
  if (Array.isArray(ev))
    ev = callAll(ev);
  onchanges = !!onchanges;
  return S(on2, seed);
  function on2(value2) {
    var running = RunningNode;
    ev();
    if (onchanges)
      onchanges = false;
    else {
      RunningNode = null;
      value2 = fn(value2);
      RunningNode = running;
    }
    return value2;
  }
};
function callAll(ss) {
  return function all() {
    for (var i2 = 0; i2 < ss.length; i2++)
      ss[i2]();
  };
}
S.effect = function effect(fn, value2) {
  new ComputationNode(fn, value2);
};
S.data = function data(value2) {
  var node = new DataNode(value2);
  return function data2(value3) {
    if (arguments.length === 0) {
      return node.current();
    } else {
      return node.next(value3);
    }
  };
};
S.value = function value(current, eq2) {
  var data2 = S.data(current), age = -1;
  return function value2(update) {
    if (arguments.length === 0) {
      return data2();
    } else {
      var same = eq2 ? eq2(current, update) : current === update;
      if (!same) {
        var time = RootClock.time;
        if (age === time)
          throw new Error("conflicting values: " + update + " is not the same as " + current);
        age = time;
        current = update;
        data2(update);
      }
      return update;
    }
  };
};
S.freeze = function freeze2(fn) {
  var result = void 0;
  if (RunningClock !== null) {
    result = fn();
  } else {
    RunningClock = RootClock;
    RunningClock.changes.reset();
    try {
      result = fn();
      event();
    } finally {
      RunningClock = null;
    }
  }
  return result;
};
S.sample = function sample(fn) {
  var result, running = RunningNode;
  if (running !== null) {
    RunningNode = null;
    result = fn();
    RunningNode = running;
  } else {
    result = fn();
  }
  return result;
};
S.cleanup = function cleanup(fn) {
  if (Owner$1 !== null) {
    if (Owner$1.cleanups === null)
      Owner$1.cleanups = [fn];
    else
      Owner$1.cleanups.push(fn);
  } else {
    console.warn("cleanups created without a root or parent will never be run");
  }
};
S.makeDataNode = function makeDataNode(value2) {
  return new DataNode(value2);
};
S.makeComputationNode = function makeComputationNode(fn, seed) {
  return new ComputationNode(fn, seed);
};
S.isFrozen = function isFrozen() {
  return RunningClock !== null;
};
S.isListening = function isListening() {
  return RunningNode !== null;
};
var Clock = (
  /** @class */
  /* @__PURE__ */ function() {
    function Clock2() {
      this.time = 0;
      this.changes = new Queue$1();
      this.updates = new Queue$1();
      this.disposes = new Queue$1();
    }
    return Clock2;
  }()
);
var RootClockProxy = {
  time: function() {
    return RootClock.time;
  }
};
var DataNode = (
  /** @class */
  function() {
    function DataNode2(value2) {
      this.value = value2;
      this.pending = NOTPENDING;
      this.log = null;
    }
    DataNode2.prototype.current = function() {
      if (RunningNode !== null) {
        logDataRead(this, RunningNode);
      }
      return this.value;
    };
    DataNode2.prototype.next = function(value2) {
      if (RunningClock !== null) {
        if (this.pending !== NOTPENDING) {
          if (value2 !== this.pending) {
            throw new Error("conflicting changes: " + value2 + " !== " + this.pending);
          }
        } else {
          this.pending = value2;
          RootClock.changes.add(this);
        }
      } else {
        if (this.log !== null) {
          this.pending = value2;
          RootClock.changes.add(this);
          event();
        } else {
          this.value = value2;
        }
      }
      return value2;
    };
    DataNode2.prototype.clock = function() {
      return RootClockProxy;
    };
    return DataNode2;
  }()
);
var ComputationNode = (
  /** @class */
  function() {
    function ComputationNode2(fn, value2) {
      this.state = CURRENT;
      this.source1 = null;
      this.source1slot = 0;
      this.sources = null;
      this.sourceslots = null;
      this.log = null;
      this.owned = null;
      this.cleanups = null;
      this.fn = fn;
      this.value = value2;
      this.age = RootClock.time;
      if (fn === null)
        return;
      var owner = Owner$1, running = RunningNode;
      if (owner === null)
        console.warn("computations created without a root or parent will never be disposed");
      Owner$1 = RunningNode = this;
      if (RunningClock === null) {
        toplevelComputation(this);
      } else {
        this.value = this.fn(this.value);
      }
      if (owner && owner !== UNOWNED$1) {
        if (owner.owned === null)
          owner.owned = [this];
        else
          owner.owned.push(this);
      }
      Owner$1 = owner;
      RunningNode = running;
    }
    ComputationNode2.prototype.current = function() {
      if (RunningNode !== null) {
        if (this.age === RootClock.time) {
          if (this.state === RUNNING)
            throw new Error("circular dependency");
          else
            updateNode(this);
        }
        logComputationRead(this, RunningNode);
      }
      return this.value;
    };
    ComputationNode2.prototype.clock = function() {
      return RootClockProxy;
    };
    return ComputationNode2;
  }()
);
var Log = (
  /** @class */
  /* @__PURE__ */ function() {
    function Log2() {
      this.node1 = null;
      this.node1slot = 0;
      this.nodes = null;
      this.nodeslots = null;
    }
    return Log2;
  }()
);
var Queue$1 = (
  /** @class */
  function() {
    function Queue2() {
      this.items = [];
      this.count = 0;
    }
    Queue2.prototype.reset = function() {
      this.count = 0;
    };
    Queue2.prototype.add = function(item) {
      this.items[this.count++] = item;
    };
    Queue2.prototype.run = function(fn) {
      var items = this.items;
      for (var i2 = 0; i2 < this.count; i2++) {
        fn(items[i2]);
        items[i2] = null;
      }
      this.count = 0;
    };
    return Queue2;
  }()
);
var NOTPENDING = {}, CURRENT = 0, STALE$1 = 1, RUNNING = 2;
var RootClock = new Clock(), RunningClock = null, RunningNode = null, Owner$1 = null, UNOWNED$1 = new ComputationNode(null, null);
function logRead(from, to) {
  var fromslot, toslot = to.source1 === null ? -1 : to.sources === null ? 0 : to.sources.length;
  if (from.node1 === null) {
    from.node1 = to;
    from.node1slot = toslot;
    fromslot = -1;
  } else if (from.nodes === null) {
    from.nodes = [to];
    from.nodeslots = [toslot];
    fromslot = 0;
  } else {
    fromslot = from.nodes.length;
    from.nodes.push(to);
    from.nodeslots.push(toslot);
  }
  if (to.source1 === null) {
    to.source1 = from;
    to.source1slot = fromslot;
  } else if (to.sources === null) {
    to.sources = [from];
    to.sourceslots = [fromslot];
  } else {
    to.sources.push(from);
    to.sourceslots.push(fromslot);
  }
}
function logDataRead(data2, to) {
  if (data2.log === null)
    data2.log = new Log();
  logRead(data2.log, to);
}
function logComputationRead(node, to) {
  if (node.log === null)
    node.log = new Log();
  logRead(node.log, to);
}
function event() {
  var owner = Owner$1;
  RootClock.updates.reset();
  RootClock.time++;
  try {
    run(RootClock);
  } finally {
    RunningClock = RunningNode = null;
    Owner$1 = owner;
  }
}
function toplevelComputation(node) {
  RunningClock = RootClock;
  RootClock.changes.reset();
  RootClock.updates.reset();
  try {
    node.value = node.fn(node.value);
    if (RootClock.changes.count > 0 || RootClock.updates.count > 0) {
      RootClock.time++;
      run(RootClock);
    }
  } finally {
    RunningClock = Owner$1 = RunningNode = null;
  }
}
function run(clock2) {
  var running = RunningClock, count = 0;
  RunningClock = clock2;
  clock2.disposes.reset();
  while (clock2.changes.count !== 0 || clock2.updates.count !== 0 || clock2.disposes.count !== 0) {
    if (count > 0)
      clock2.time++;
    clock2.changes.run(applyDataChange);
    clock2.updates.run(updateNode);
    clock2.disposes.run(dispose);
    if (count++ > 1e5) {
      throw new Error("Runaway clock detected");
    }
  }
  RunningClock = running;
}
function applyDataChange(data2) {
  data2.value = data2.pending;
  data2.pending = NOTPENDING;
  if (data2.log)
    markComputationsStale(data2.log);
}
function markComputationsStale(log) {
  var node1 = log.node1, nodes = log.nodes;
  if (node1 !== null)
    markNodeStale(node1);
  if (nodes !== null) {
    for (var i2 = 0, len = nodes.length; i2 < len; i2++) {
      markNodeStale(nodes[i2]);
    }
  }
}
function markNodeStale(node) {
  var time = RootClock.time;
  if (node.age < time) {
    node.age = time;
    node.state = STALE$1;
    RootClock.updates.add(node);
    if (node.owned !== null)
      markOwnedNodesForDisposal(node.owned);
    if (node.log !== null)
      markComputationsStale(node.log);
  }
}
function markOwnedNodesForDisposal(owned) {
  for (var i2 = 0; i2 < owned.length; i2++) {
    var child = owned[i2];
    child.age = RootClock.time;
    child.state = CURRENT;
    if (child.owned !== null)
      markOwnedNodesForDisposal(child.owned);
  }
}
function updateNode(node) {
  if (node.state === STALE$1) {
    var owner = Owner$1, running = RunningNode;
    Owner$1 = RunningNode = node;
    node.state = RUNNING;
    cleanup2(node, false);
    node.value = node.fn(node.value);
    node.state = CURRENT;
    Owner$1 = owner;
    RunningNode = running;
  }
}
function cleanup2(node, final) {
  var source1 = node.source1, sources2 = node.sources, sourceslots = node.sourceslots, cleanups = node.cleanups, owned = node.owned, i2, len;
  if (cleanups !== null) {
    for (i2 = 0; i2 < cleanups.length; i2++) {
      cleanups[i2](final);
    }
    node.cleanups = null;
  }
  if (owned !== null) {
    for (i2 = 0; i2 < owned.length; i2++) {
      dispose(owned[i2]);
    }
    node.owned = null;
  }
  if (source1 !== null) {
    cleanupSource(source1, node.source1slot);
    node.source1 = null;
  }
  if (sources2 !== null) {
    for (i2 = 0, len = sources2.length; i2 < len; i2++) {
      cleanupSource(sources2.pop(), sourceslots.pop());
    }
  }
}
function cleanupSource(source2, slot) {
  var nodes = source2.nodes, nodeslots = source2.nodeslots, last, lastslot;
  if (slot === -1) {
    source2.node1 = null;
  } else {
    last = nodes.pop();
    lastslot = nodeslots.pop();
    if (slot !== nodes.length) {
      nodes[slot] = last;
      nodeslots[slot] = lastslot;
      if (lastslot === -1) {
        last.source1slot = slot;
      } else {
        last.sourceslots[lastslot] = slot;
      }
    }
  }
}
function dispose(node) {
  node.fn = null;
  node.log = null;
  cleanup2(node, true);
}
const IS_DEV = false;
const equalFn = (a2, b2) => a2 === b2;
const signalOptions = {
  equals: equalFn
};
let runEffects = runQueue$1;
const STALE = 1;
const PENDING = 2;
const UNOWNED = {
  owned: null,
  cleanups: null,
  context: null,
  owner: null
};
var Owner = null;
let Transition = null;
let ExternalSourceConfig = null;
let Listener = null;
let Updates = null;
let Effects = null;
let ExecCount = 0;
function createRoot$1(fn, detachedOwner) {
  const listener = Listener, owner = Owner, unowned = fn.length === 0, current = owner, root3 = unowned ? UNOWNED : {
    owned: null,
    cleanups: null,
    context: current ? current.context : null,
    owner: current
  }, updateFn = unowned ? fn : () => fn(() => untrack$1(() => cleanNode(root3)));
  Owner = root3;
  Listener = null;
  try {
    return runUpdates(updateFn, true);
  } finally {
    Listener = listener;
    Owner = owner;
  }
}
function createSignal$1(value2, options) {
  options = options ? Object.assign({}, signalOptions, options) : signalOptions;
  const s2 = {
    value: value2,
    observers: null,
    observerSlots: null,
    comparator: options.equals || void 0
  };
  const setter = (value3) => {
    if (typeof value3 === "function") {
      value3 = value3(s2.value);
    }
    return writeSignal(s2, value3);
  };
  return [readSignal.bind(s2), setter];
}
function createComputed(fn, value2, options) {
  const c2 = createComputation(fn, value2, true, STALE);
  updateComputation(c2);
}
function createMemo$1(fn, value2, options) {
  options = options ? Object.assign({}, signalOptions, options) : signalOptions;
  const c2 = createComputation(fn, value2, true, 0);
  c2.observers = null;
  c2.observerSlots = null;
  c2.comparator = options.equals || void 0;
  updateComputation(c2);
  return readSignal.bind(c2);
}
function batch$1(fn) {
  return runUpdates(fn, false);
}
function untrack$1(fn) {
  if (Listener === null) return fn();
  const listener = Listener;
  Listener = null;
  try {
    if (ExternalSourceConfig) ;
    return fn();
  } finally {
    Listener = listener;
  }
}
const [transPending, setTransPending] = /* @__PURE__ */ createSignal$1(false);
function readSignal() {
  if (this.sources && this.state) {
    if (this.state === STALE) updateComputation(this);
    else {
      const updates2 = Updates;
      Updates = null;
      runUpdates(() => lookUpstream(this), false);
      Updates = updates2;
    }
  }
  if (Listener) {
    const sSlot = this.observers ? this.observers.length : 0;
    if (!Listener.sources) {
      Listener.sources = [this];
      Listener.sourceSlots = [sSlot];
    } else {
      Listener.sources.push(this);
      Listener.sourceSlots.push(sSlot);
    }
    if (!this.observers) {
      this.observers = [Listener];
      this.observerSlots = [Listener.sources.length - 1];
    } else {
      this.observers.push(Listener);
      this.observerSlots.push(Listener.sources.length - 1);
    }
  }
  return this.value;
}
function writeSignal(node, value2, isComp) {
  let current = node.value;
  if (!node.comparator || !node.comparator(current, value2)) {
    node.value = value2;
    if (node.observers && node.observers.length) {
      runUpdates(() => {
        for (let i2 = 0; i2 < node.observers.length; i2 += 1) {
          const o2 = node.observers[i2];
          const TransitionRunning = Transition && Transition.running;
          if (TransitionRunning && Transition.disposed.has(o2)) ;
          if (TransitionRunning ? !o2.tState : !o2.state) {
            if (o2.pure) Updates.push(o2);
            else Effects.push(o2);
            if (o2.observers) markDownstream(o2);
          }
          if (!TransitionRunning) o2.state = STALE;
        }
        if (Updates.length > 1e6) {
          Updates = [];
          if (IS_DEV) ;
          throw new Error();
        }
      }, false);
    }
  }
  return value2;
}
function updateComputation(node) {
  if (!node.fn) return;
  cleanNode(node);
  const time = ExecCount;
  runComputation(node, node.value, time);
}
function runComputation(node, value2, time) {
  let nextValue;
  const owner = Owner, listener = Listener;
  Listener = Owner = node;
  try {
    nextValue = node.fn(value2);
  } catch (err) {
    if (node.pure) {
      {
        node.state = STALE;
        node.owned && node.owned.forEach(cleanNode);
        node.owned = null;
      }
    }
    node.updatedAt = time + 1;
    return handleError(err);
  } finally {
    Listener = listener;
    Owner = owner;
  }
  if (!node.updatedAt || node.updatedAt <= time) {
    if (node.updatedAt != null && "observers" in node) {
      writeSignal(node, nextValue);
    } else node.value = nextValue;
    node.updatedAt = time;
  }
}
function createComputation(fn, init, pure, state2 = STALE, options) {
  const c2 = {
    fn,
    state: state2,
    updatedAt: null,
    owned: null,
    sources: null,
    sourceSlots: null,
    cleanups: null,
    value: init,
    owner: Owner,
    context: Owner ? Owner.context : null,
    pure
  };
  if (Owner === null) ;
  else if (Owner !== UNOWNED) {
    {
      if (!Owner.owned) Owner.owned = [c2];
      else Owner.owned.push(c2);
    }
  }
  return c2;
}
function runTop(node) {
  if (node.state === 0) return;
  if (node.state === PENDING) return lookUpstream(node);
  if (node.suspense && untrack$1(node.suspense.inFallback)) return node.suspense.effects.push(node);
  const ancestors = [node];
  while ((node = node.owner) && (!node.updatedAt || node.updatedAt < ExecCount)) {
    if (node.state) ancestors.push(node);
  }
  for (let i2 = ancestors.length - 1; i2 >= 0; i2--) {
    node = ancestors[i2];
    if (node.state === STALE) {
      updateComputation(node);
    } else if (node.state === PENDING) {
      const updates2 = Updates;
      Updates = null;
      runUpdates(() => lookUpstream(node, ancestors[0]), false);
      Updates = updates2;
    }
  }
}
function runUpdates(fn, init) {
  if (Updates) return fn();
  let wait = false;
  if (!init) Updates = [];
  if (Effects) wait = true;
  else Effects = [];
  ExecCount++;
  try {
    const res = fn();
    completeUpdates(wait);
    return res;
  } catch (err) {
    if (!wait) Effects = null;
    Updates = null;
    handleError(err);
  }
}
function completeUpdates(wait) {
  if (Updates) {
    runQueue$1(Updates);
    Updates = null;
  }
  if (wait) return;
  const e2 = Effects;
  Effects = null;
  if (e2.length) runUpdates(() => runEffects(e2), false);
}
function runQueue$1(queue) {
  for (let i2 = 0; i2 < queue.length; i2++) runTop(queue[i2]);
}
function lookUpstream(node, ignore) {
  node.state = 0;
  for (let i2 = 0; i2 < node.sources.length; i2 += 1) {
    const source2 = node.sources[i2];
    if (source2.sources) {
      const state2 = source2.state;
      if (state2 === STALE) {
        if (source2 !== ignore && (!source2.updatedAt || source2.updatedAt < ExecCount)) runTop(source2);
      } else if (state2 === PENDING) lookUpstream(source2, ignore);
    }
  }
}
function markDownstream(node) {
  for (let i2 = 0; i2 < node.observers.length; i2 += 1) {
    const o2 = node.observers[i2];
    if (!o2.state) {
      o2.state = PENDING;
      if (o2.pure) Updates.push(o2);
      else Effects.push(o2);
      o2.observers && markDownstream(o2);
    }
  }
}
function cleanNode(node) {
  let i2;
  if (node.sources) {
    while (node.sources.length) {
      const source2 = node.sources.pop(), index = node.sourceSlots.pop(), obs = source2.observers;
      if (obs && obs.length) {
        const n2 = obs.pop(), s2 = source2.observerSlots.pop();
        if (index < obs.length) {
          n2.sourceSlots[s2] = index;
          obs[index] = n2;
          source2.observerSlots[index] = s2;
        }
      }
    }
  }
  if (node.tOwned) {
    for (i2 = node.tOwned.length - 1; i2 >= 0; i2--) cleanNode(node.tOwned[i2]);
    delete node.tOwned;
  }
  if (node.owned) {
    for (i2 = node.owned.length - 1; i2 >= 0; i2--) cleanNode(node.owned[i2]);
    node.owned = null;
  }
  if (node.cleanups) {
    for (i2 = node.cleanups.length - 1; i2 >= 0; i2--) node.cleanups[i2]();
    node.cleanups = null;
  }
  node.state = 0;
}
function castError(err) {
  if (err instanceof Error) return err;
  return new Error(typeof err === "string" ? err : "Unknown error", {
    cause: err
  });
}
function handleError(err, owner = Owner) {
  const error = castError(err);
  throw error;
}
var DEV = false;
var is_array = Array.isArray;
var index_of = Array.prototype.indexOf;
var includes = Array.prototype.includes;
var get_descriptor = Object.getOwnPropertyDescriptor;
var object_prototype = Object.prototype;
var array_prototype = Array.prototype;
var get_prototype_of = Object.getPrototypeOf;
const noop$1 = () => {
};
function run_all(arr) {
  for (var i2 = 0; i2 < arr.length; i2++) {
    arr[i2]();
  }
}
function deferred() {
  var resolve;
  var reject;
  var promise = new Promise((res, rej) => {
    resolve = res;
    reject = rej;
  });
  return { promise, resolve, reject };
}
const DERIVED = 1 << 1;
const EFFECT = 1 << 2;
const RENDER_EFFECT = 1 << 3;
const MANAGED_EFFECT = 1 << 24;
const BLOCK_EFFECT = 1 << 4;
const BRANCH_EFFECT = 1 << 5;
const ROOT_EFFECT = 1 << 6;
const BOUNDARY_EFFECT = 1 << 7;
const CONNECTED = 1 << 9;
const CLEAN = 1 << 10;
const DIRTY = 1 << 11;
const MAYBE_DIRTY = 1 << 12;
const INERT = 1 << 13;
const DESTROYED = 1 << 14;
const REACTION_RAN = 1 << 15;
const EFFECT_TRANSPARENT = 1 << 16;
const EAGER_EFFECT = 1 << 17;
const HEAD_EFFECT = 1 << 18;
const EFFECT_PRESERVED = 1 << 19;
const USER_EFFECT = 1 << 20;
const WAS_MARKED = 1 << 16;
const REACTION_IS_UPDATING = 1 << 21;
const ASYNC = 1 << 22;
const ERROR_VALUE = 1 << 23;
const STATE_SYMBOL = Symbol("$state");
const STALE_REACTION = new class StaleReactionError extends Error {
  constructor() {
    super(...arguments);
    __publicField(this, "name", "StaleReactionError");
    __publicField(this, "message", "The reaction that called `getAbortSignal()` was re-run or destroyed");
  }
}();
function effect_in_teardown(rune) {
  {
    throw new Error(`https://svelte.dev/e/effect_in_teardown`);
  }
}
function effect_in_unowned_derived() {
  {
    throw new Error(`https://svelte.dev/e/effect_in_unowned_derived`);
  }
}
function effect_orphan(rune) {
  {
    throw new Error(`https://svelte.dev/e/effect_orphan`);
  }
}
function effect_update_depth_exceeded() {
  {
    throw new Error(`https://svelte.dev/e/effect_update_depth_exceeded`);
  }
}
function state_descriptors_fixed() {
  {
    throw new Error(`https://svelte.dev/e/state_descriptors_fixed`);
  }
}
function state_prototype_fixed() {
  {
    throw new Error(`https://svelte.dev/e/state_prototype_fixed`);
  }
}
function state_unsafe_mutation() {
  {
    throw new Error(`https://svelte.dev/e/state_unsafe_mutation`);
  }
}
const UNINITIALIZED = Symbol();
function equals(value2) {
  return value2 === this.v;
}
let tracing_mode_flag = false;
let component_context = null;
function set_component_context(context2) {
  component_context = context2;
}
function is_runes() {
  return true;
}
let micro_tasks = [];
function run_micro_tasks() {
  var tasks = micro_tasks;
  micro_tasks = [];
  run_all(tasks);
}
function queue_micro_task(fn) {
  if (micro_tasks.length === 0 && !is_flushing_sync) {
    var tasks = micro_tasks;
    queueMicrotask(() => {
      if (tasks === micro_tasks) run_micro_tasks();
    });
  }
  micro_tasks.push(fn);
}
function flush_tasks() {
  while (micro_tasks.length > 0) {
    run_micro_tasks();
  }
}
function handle_error(error) {
  var effect3 = active_effect;
  if (effect3 === null) {
    active_reaction.f |= ERROR_VALUE;
    return error;
  }
  if ((effect3.f & REACTION_RAN) === 0 && (effect3.f & EFFECT) === 0) {
    throw error;
  }
  invoke_error_boundary(error, effect3);
}
function invoke_error_boundary(error, effect3) {
  while (effect3 !== null) {
    if ((effect3.f & BOUNDARY_EFFECT) !== 0) {
      if ((effect3.f & REACTION_RAN) === 0) {
        throw error;
      }
      try {
        effect3.b.error(error);
        return;
      } catch (e2) {
        error = e2;
      }
    }
    effect3 = effect3.parent;
  }
  throw error;
}
const STATUS_MASK = -7169;
function set_signal_status(signal2, status) {
  signal2.f = signal2.f & STATUS_MASK | status;
}
function update_derived_status(derived2) {
  if ((derived2.f & CONNECTED) !== 0 || derived2.deps === null) {
    set_signal_status(derived2, CLEAN);
  } else {
    set_signal_status(derived2, MAYBE_DIRTY);
  }
}
function clear_marked(deps) {
  if (deps === null) return;
  for (const dep of deps) {
    if ((dep.f & DERIVED) === 0 || (dep.f & WAS_MARKED) === 0) {
      continue;
    }
    dep.f ^= WAS_MARKED;
    clear_marked(
      /** @type {Derived} */
      dep.deps
    );
  }
}
function defer_effect(effect3, dirty_effects, maybe_dirty_effects) {
  if ((effect3.f & DIRTY) !== 0) {
    dirty_effects.add(effect3);
  } else if ((effect3.f & MAYBE_DIRTY) !== 0) {
    maybe_dirty_effects.add(effect3);
  }
  clear_marked(effect3.deps);
  set_signal_status(effect3, CLEAN);
}
const batches = /* @__PURE__ */ new Set();
let current_batch = null;
let batch_values = null;
let queued_root_effects = [];
let last_scheduled_effect = null;
let is_flushing = false;
let is_flushing_sync = false;
const _Batch = class _Batch {
  constructor() {
    __privateAdd(this, _Batch_instances);
    __publicField(this, "committed", false);
    /**
     * The current values of any sources that are updated in this batch
     * They keys of this map are identical to `this.#previous`
     * @type {Map<Source, any>}
     */
    __publicField(this, "current", /* @__PURE__ */ new Map());
    /**
     * The values of any sources that are updated in this batch _before_ those updates took place.
     * They keys of this map are identical to `this.#current`
     * @type {Map<Source, any>}
     */
    __publicField(this, "previous", /* @__PURE__ */ new Map());
    /**
     * When the batch is committed (and the DOM is updated), we need to remove old branches
     * and append new ones by calling the functions added inside (if/each/key/etc) blocks
     * @type {Set<() => void>}
     */
    __privateAdd(this, _commit_callbacks, /* @__PURE__ */ new Set());
    /**
     * If a fork is discarded, we need to destroy any effects that are no longer needed
     * @type {Set<(batch: Batch) => void>}
     */
    __privateAdd(this, _discard_callbacks, /* @__PURE__ */ new Set());
    /**
     * The number of async effects that are currently in flight
     */
    __privateAdd(this, _pending, 0);
    /**
     * The number of async effects that are currently in flight, _not_ inside a pending boundary
     */
    __privateAdd(this, _blocking_pending, 0);
    /**
     * A deferred that resolves when the batch is committed, used with `settled()`
     * TODO replace with Promise.withResolvers once supported widely enough
     * @type {{ promise: Promise<void>, resolve: (value?: any) => void, reject: (reason: unknown) => void } | null}
     */
    __privateAdd(this, _deferred, null);
    /**
     * Deferred effects (which run after async work has completed) that are DIRTY
     * @type {Set<Effect>}
     */
    __privateAdd(this, _dirty_effects, /* @__PURE__ */ new Set());
    /**
     * Deferred effects that are MAYBE_DIRTY
     * @type {Set<Effect>}
     */
    __privateAdd(this, _maybe_dirty_effects, /* @__PURE__ */ new Set());
    /**
     * A map of branches that still exist, but will be destroyed when this batch
     * is committed — we skip over these during `process`.
     * The value contains child effects that were dirty/maybe_dirty before being reset,
     * so they can be rescheduled if the branch survives.
     * @type {Map<Effect, { d: Effect[], m: Effect[] }>}
     */
    __privateAdd(this, _skipped_branches, /* @__PURE__ */ new Map());
    __publicField(this, "is_fork", false);
    __privateAdd(this, _decrement_queued, false);
  }
  is_deferred() {
    return this.is_fork || __privateGet(this, _blocking_pending) > 0;
  }
  /**
   * Add an effect to the #skipped_branches map and reset its children
   * @param {Effect} effect
   */
  skip_effect(effect3) {
    if (!__privateGet(this, _skipped_branches).has(effect3)) {
      __privateGet(this, _skipped_branches).set(effect3, { d: [], m: [] });
    }
  }
  /**
   * Remove an effect from the #skipped_branches map and reschedule
   * any tracked dirty/maybe_dirty child effects
   * @param {Effect} effect
   */
  unskip_effect(effect3) {
    var tracked = __privateGet(this, _skipped_branches).get(effect3);
    if (tracked) {
      __privateGet(this, _skipped_branches).delete(effect3);
      for (var e2 of tracked.d) {
        set_signal_status(e2, DIRTY);
        schedule_effect(e2);
      }
      for (e2 of tracked.m) {
        set_signal_status(e2, MAYBE_DIRTY);
        schedule_effect(e2);
      }
    }
  }
  /**
   *
   * @param {Effect[]} root_effects
   */
  process(root_effects) {
    var _a;
    queued_root_effects = [];
    this.apply();
    var effects = [];
    var render_effects = [];
    for (const root3 of root_effects) {
      __privateMethod(this, _Batch_instances, traverse_effect_tree_fn).call(this, root3, effects, render_effects);
    }
    if (this.is_deferred()) {
      __privateMethod(this, _Batch_instances, defer_effects_fn).call(this, render_effects);
      __privateMethod(this, _Batch_instances, defer_effects_fn).call(this, effects);
      for (const [e2, t2] of __privateGet(this, _skipped_branches)) {
        reset_branch(e2, t2);
      }
    } else {
      for (const fn of __privateGet(this, _commit_callbacks)) fn();
      __privateGet(this, _commit_callbacks).clear();
      if (__privateGet(this, _pending) === 0) {
        __privateMethod(this, _Batch_instances, commit_fn).call(this);
      }
      current_batch = null;
      flush_queued_effects(render_effects);
      flush_queued_effects(effects);
      (_a = __privateGet(this, _deferred)) == null ? void 0 : _a.resolve();
    }
    batch_values = null;
  }
  /**
   * Associate a change to a given source with the current
   * batch, noting its previous and current values
   * @param {Source} source
   * @param {any} value
   */
  capture(source2, value2) {
    if (value2 !== UNINITIALIZED && !this.previous.has(source2)) {
      this.previous.set(source2, value2);
    }
    if ((source2.f & ERROR_VALUE) === 0) {
      this.current.set(source2, source2.v);
      batch_values == null ? void 0 : batch_values.set(source2, source2.v);
    }
  }
  activate() {
    current_batch = this;
    this.apply();
  }
  deactivate() {
    if (current_batch !== this) return;
    current_batch = null;
    batch_values = null;
  }
  flush() {
    this.activate();
    if (queued_root_effects.length > 0) {
      flush_effects();
      if (current_batch !== null && current_batch !== this) {
        return;
      }
    } else if (__privateGet(this, _pending) === 0) {
      this.process([]);
    }
    this.deactivate();
  }
  discard() {
    for (const fn of __privateGet(this, _discard_callbacks)) fn(this);
    __privateGet(this, _discard_callbacks).clear();
  }
  /**
   *
   * @param {boolean} blocking
   */
  increment(blocking) {
    __privateSet(this, _pending, __privateGet(this, _pending) + 1);
    if (blocking) __privateSet(this, _blocking_pending, __privateGet(this, _blocking_pending) + 1);
  }
  /**
   *
   * @param {boolean} blocking
   */
  decrement(blocking) {
    __privateSet(this, _pending, __privateGet(this, _pending) - 1);
    if (blocking) __privateSet(this, _blocking_pending, __privateGet(this, _blocking_pending) - 1);
    if (__privateGet(this, _decrement_queued)) return;
    __privateSet(this, _decrement_queued, true);
    queue_micro_task(() => {
      __privateSet(this, _decrement_queued, false);
      if (!this.is_deferred()) {
        this.revive();
      } else if (queued_root_effects.length > 0) {
        this.flush();
      }
    });
  }
  revive() {
    for (const e2 of __privateGet(this, _dirty_effects)) {
      __privateGet(this, _maybe_dirty_effects).delete(e2);
      set_signal_status(e2, DIRTY);
      schedule_effect(e2);
    }
    for (const e2 of __privateGet(this, _maybe_dirty_effects)) {
      set_signal_status(e2, MAYBE_DIRTY);
      schedule_effect(e2);
    }
    this.flush();
  }
  /** @param {() => void} fn */
  oncommit(fn) {
    __privateGet(this, _commit_callbacks).add(fn);
  }
  /** @param {(batch: Batch) => void} fn */
  ondiscard(fn) {
    __privateGet(this, _discard_callbacks).add(fn);
  }
  settled() {
    return (__privateGet(this, _deferred) ?? __privateSet(this, _deferred, deferred())).promise;
  }
  static ensure() {
    if (current_batch === null) {
      const batch2 = current_batch = new _Batch();
      batches.add(current_batch);
      if (!is_flushing_sync) {
        queue_micro_task(() => {
          if (current_batch !== batch2) {
            return;
          }
          batch2.flush();
        });
      }
    }
    return current_batch;
  }
  apply() {
    return;
  }
};
_commit_callbacks = new WeakMap();
_discard_callbacks = new WeakMap();
_pending = new WeakMap();
_blocking_pending = new WeakMap();
_deferred = new WeakMap();
_dirty_effects = new WeakMap();
_maybe_dirty_effects = new WeakMap();
_skipped_branches = new WeakMap();
_decrement_queued = new WeakMap();
_Batch_instances = new WeakSet();
/**
 * Traverse the effect tree, executing effects or stashing
 * them for later execution as appropriate
 * @param {Effect} root
 * @param {Effect[]} effects
 * @param {Effect[]} render_effects
 */
traverse_effect_tree_fn = function(root3, effects, render_effects) {
  root3.f ^= CLEAN;
  var effect3 = root3.first;
  var pending_boundary = null;
  while (effect3 !== null) {
    var flags = effect3.f;
    var is_branch = (flags & (BRANCH_EFFECT | ROOT_EFFECT)) !== 0;
    var is_skippable_branch = is_branch && (flags & CLEAN) !== 0;
    var skip = is_skippable_branch || (flags & INERT) !== 0 || __privateGet(this, _skipped_branches).has(effect3);
    if (!skip && effect3.fn !== null) {
      if (is_branch) {
        effect3.f ^= CLEAN;
      } else if (pending_boundary !== null && (flags & (EFFECT | RENDER_EFFECT | MANAGED_EFFECT)) !== 0) {
        pending_boundary.b.defer_effect(effect3);
      } else if ((flags & EFFECT) !== 0) {
        effects.push(effect3);
      } else if (is_dirty(effect3)) {
        if ((flags & BLOCK_EFFECT) !== 0) __privateGet(this, _maybe_dirty_effects).add(effect3);
        update_effect(effect3);
      }
      var child = effect3.first;
      if (child !== null) {
        effect3 = child;
        continue;
      }
    }
    var parent = effect3.parent;
    effect3 = effect3.next;
    while (effect3 === null && parent !== null) {
      if (parent === pending_boundary) {
        pending_boundary = null;
      }
      effect3 = parent.next;
      parent = parent.parent;
    }
  }
};
/**
 * @param {Effect[]} effects
 */
defer_effects_fn = function(effects) {
  for (var i2 = 0; i2 < effects.length; i2 += 1) {
    defer_effect(effects[i2], __privateGet(this, _dirty_effects), __privateGet(this, _maybe_dirty_effects));
  }
};
commit_fn = function() {
  var _a;
  if (batches.size > 1) {
    this.previous.clear();
    var previous_batch_values = batch_values;
    var is_earlier = true;
    for (const batch2 of batches) {
      if (batch2 === this) {
        is_earlier = false;
        continue;
      }
      const sources2 = [];
      for (const [source2, value2] of this.current) {
        if (batch2.current.has(source2)) {
          if (is_earlier && value2 !== batch2.current.get(source2)) {
            batch2.current.set(source2, value2);
          } else {
            continue;
          }
        }
        sources2.push(source2);
      }
      if (sources2.length === 0) {
        continue;
      }
      const others = [...batch2.current.keys()].filter((s2) => !this.current.has(s2));
      if (others.length > 0) {
        var prev_queued_root_effects = queued_root_effects;
        queued_root_effects = [];
        const marked = /* @__PURE__ */ new Set();
        const checked = /* @__PURE__ */ new Map();
        for (const source2 of sources2) {
          mark_effects(source2, others, marked, checked);
        }
        if (queued_root_effects.length > 0) {
          current_batch = batch2;
          batch2.apply();
          for (const root3 of queued_root_effects) {
            __privateMethod(_a = batch2, _Batch_instances, traverse_effect_tree_fn).call(_a, root3, [], []);
          }
          batch2.deactivate();
        }
        queued_root_effects = prev_queued_root_effects;
      }
    }
    current_batch = null;
    batch_values = previous_batch_values;
  }
  this.committed = true;
  batches.delete(this);
};
let Batch = _Batch;
function flushSync(fn) {
  var was_flushing_sync = is_flushing_sync;
  is_flushing_sync = true;
  try {
    var result;
    if (fn) {
      if (current_batch !== null) {
        flush_effects();
      }
      result = fn();
    }
    while (true) {
      flush_tasks();
      if (queued_root_effects.length === 0) {
        current_batch == null ? void 0 : current_batch.flush();
        if (queued_root_effects.length === 0) {
          last_scheduled_effect = null;
          return (
            /** @type {T} */
            result
          );
        }
      }
      flush_effects();
    }
  } finally {
    is_flushing_sync = was_flushing_sync;
  }
}
function flush_effects() {
  is_flushing = true;
  var source_stacks = null;
  try {
    var flush_count = 0;
    while (queued_root_effects.length > 0) {
      var batch2 = Batch.ensure();
      if (flush_count++ > 1e3) {
        var updates2, entry;
        if (DEV) ;
        infinite_loop_guard();
      }
      batch2.process(queued_root_effects);
      old_values.clear();
      if (DEV) ;
    }
  } finally {
    queued_root_effects = [];
    is_flushing = false;
    last_scheduled_effect = null;
  }
}
function infinite_loop_guard() {
  try {
    effect_update_depth_exceeded();
  } catch (error) {
    invoke_error_boundary(error, last_scheduled_effect);
  }
}
let eager_block_effects = null;
function flush_queued_effects(effects) {
  var length = effects.length;
  if (length === 0) return;
  var i2 = 0;
  while (i2 < length) {
    var effect3 = effects[i2++];
    if ((effect3.f & (DESTROYED | INERT)) === 0 && is_dirty(effect3)) {
      eager_block_effects = /* @__PURE__ */ new Set();
      update_effect(effect3);
      if (effect3.deps === null && effect3.first === null && effect3.nodes === null && effect3.teardown === null && effect3.ac === null) {
        unlink_effect(effect3);
      }
      if ((eager_block_effects == null ? void 0 : eager_block_effects.size) > 0) {
        old_values.clear();
        for (const e2 of eager_block_effects) {
          if ((e2.f & (DESTROYED | INERT)) !== 0) continue;
          const ordered_effects = [e2];
          let ancestor = e2.parent;
          while (ancestor !== null) {
            if (eager_block_effects.has(ancestor)) {
              eager_block_effects.delete(ancestor);
              ordered_effects.push(ancestor);
            }
            ancestor = ancestor.parent;
          }
          for (let j = ordered_effects.length - 1; j >= 0; j--) {
            const e3 = ordered_effects[j];
            if ((e3.f & (DESTROYED | INERT)) !== 0) continue;
            update_effect(e3);
          }
        }
        eager_block_effects.clear();
      }
    }
  }
  eager_block_effects = null;
}
function mark_effects(value2, sources2, marked, checked) {
  if (marked.has(value2)) return;
  marked.add(value2);
  if (value2.reactions !== null) {
    for (const reaction of value2.reactions) {
      const flags = reaction.f;
      if ((flags & DERIVED) !== 0) {
        mark_effects(
          /** @type {Derived} */
          reaction,
          sources2,
          marked,
          checked
        );
      } else if ((flags & (ASYNC | BLOCK_EFFECT)) !== 0 && (flags & DIRTY) === 0 && depends_on(reaction, sources2, checked)) {
        set_signal_status(reaction, DIRTY);
        schedule_effect(
          /** @type {Effect} */
          reaction
        );
      }
    }
  }
}
function depends_on(reaction, sources2, checked) {
  const depends = checked.get(reaction);
  if (depends !== void 0) return depends;
  if (reaction.deps !== null) {
    for (const dep of reaction.deps) {
      if (includes.call(sources2, dep)) {
        return true;
      }
      if ((dep.f & DERIVED) !== 0 && depends_on(
        /** @type {Derived} */
        dep,
        sources2,
        checked
      )) {
        checked.set(
          /** @type {Derived} */
          dep,
          true
        );
        return true;
      }
    }
  }
  checked.set(reaction, false);
  return false;
}
function schedule_effect(signal2) {
  var effect3 = last_scheduled_effect = signal2;
  while (effect3.parent !== null) {
    effect3 = effect3.parent;
    var flags = effect3.f;
    if (is_flushing && effect3 === active_effect && (flags & BLOCK_EFFECT) !== 0 && (flags & HEAD_EFFECT) === 0) {
      return;
    }
    if ((flags & (ROOT_EFFECT | BRANCH_EFFECT)) !== 0) {
      if ((flags & CLEAN) === 0) return;
      effect3.f ^= CLEAN;
    }
  }
  queued_root_effects.push(effect3);
}
function reset_branch(effect3, tracked) {
  if ((effect3.f & BRANCH_EFFECT) !== 0 && (effect3.f & CLEAN) !== 0) {
    return;
  }
  if ((effect3.f & DIRTY) !== 0) {
    tracked.d.push(effect3);
  } else if ((effect3.f & MAYBE_DIRTY) !== 0) {
    tracked.m.push(effect3);
  }
  set_signal_status(effect3, CLEAN);
  var e2 = effect3.first;
  while (e2 !== null) {
    reset_branch(e2, tracked);
    e2 = e2.next;
  }
}
// @__NO_SIDE_EFFECTS__
function derived(fn) {
  var flags = DERIVED | DIRTY;
  var parent_derived = active_reaction !== null && (active_reaction.f & DERIVED) !== 0 ? (
    /** @type {Derived} */
    active_reaction
  ) : null;
  if (active_effect !== null) {
    active_effect.f |= EFFECT_PRESERVED;
  }
  const signal2 = {
    ctx: component_context,
    deps: null,
    effects: null,
    equals,
    f: flags,
    fn,
    reactions: null,
    rv: 0,
    v: (
      /** @type {V} */
      UNINITIALIZED
    ),
    wv: 0,
    parent: parent_derived ?? active_effect,
    ac: null
  };
  return signal2;
}
// @__NO_SIDE_EFFECTS__
function user_derived(fn) {
  const d2 = /* @__PURE__ */ derived(fn);
  push_reaction_value(d2);
  return d2;
}
function destroy_derived_effects(derived2) {
  var effects = derived2.effects;
  if (effects !== null) {
    derived2.effects = null;
    for (var i2 = 0; i2 < effects.length; i2 += 1) {
      destroy_effect(
        /** @type {Effect} */
        effects[i2]
      );
    }
  }
}
function get_derived_parent_effect(derived2) {
  var parent = derived2.parent;
  while (parent !== null) {
    if ((parent.f & DERIVED) === 0) {
      return (parent.f & DESTROYED) === 0 ? (
        /** @type {Effect} */
        parent
      ) : null;
    }
    parent = parent.parent;
  }
  return null;
}
function execute_derived(derived2) {
  var value2;
  var prev_active_effect = active_effect;
  set_active_effect(get_derived_parent_effect(derived2));
  {
    try {
      derived2.f &= ~WAS_MARKED;
      destroy_derived_effects(derived2);
      value2 = update_reaction(derived2);
    } finally {
      set_active_effect(prev_active_effect);
    }
  }
  return value2;
}
function update_derived(derived2) {
  var value2 = execute_derived(derived2);
  if (!derived2.equals(value2)) {
    derived2.wv = increment_write_version();
    if (!(current_batch == null ? void 0 : current_batch.is_fork) || derived2.deps === null) {
      derived2.v = value2;
      if (derived2.deps === null) {
        set_signal_status(derived2, CLEAN);
        return;
      }
    }
  }
  if (is_destroying_effect) {
    return;
  }
  if (batch_values !== null) {
    if (effect_tracking() || (current_batch == null ? void 0 : current_batch.is_fork)) {
      batch_values.set(derived2, value2);
    }
  } else {
    update_derived_status(derived2);
  }
}
function freeze_derived_effects(derived2) {
  var _a, _b;
  if (derived2.effects === null) return;
  for (const e2 of derived2.effects) {
    if (e2.teardown || e2.ac) {
      (_a = e2.teardown) == null ? void 0 : _a.call(e2);
      (_b = e2.ac) == null ? void 0 : _b.abort(STALE_REACTION);
      e2.teardown = noop$1;
      e2.ac = null;
      remove_reactions(e2, 0);
      destroy_effect_children(e2);
    }
  }
}
function unfreeze_derived_effects(derived2) {
  if (derived2.effects === null) return;
  for (const e2 of derived2.effects) {
    if (e2.teardown) {
      update_effect(e2);
    }
  }
}
let eager_effects = /* @__PURE__ */ new Set();
const old_values = /* @__PURE__ */ new Map();
let eager_effects_deferred = false;
function source(v2, stack) {
  var signal2 = {
    f: 0,
    // TODO ideally we could skip this altogether, but it causes type errors
    v: v2,
    reactions: null,
    equals,
    rv: 0,
    wv: 0
  };
  return signal2;
}
// @__NO_SIDE_EFFECTS__
function state(v2, stack) {
  const s2 = source(v2);
  push_reaction_value(s2);
  return s2;
}
function set2(source2, value2, should_proxy = false) {
  if (active_reaction !== null && // since we are untracking the function inside `$inspect.with` we need to add this check
  // to ensure we error if state is set inside an inspect effect
  (!untracking || (active_reaction.f & EAGER_EFFECT) !== 0) && is_runes() && (active_reaction.f & (DERIVED | BLOCK_EFFECT | ASYNC | EAGER_EFFECT)) !== 0 && (current_sources === null || !includes.call(current_sources, source2))) {
    state_unsafe_mutation();
  }
  let new_value = should_proxy ? proxy(value2) : value2;
  return internal_set(source2, new_value);
}
function internal_set(source2, value2) {
  if (!source2.equals(value2)) {
    var old_value = source2.v;
    if (is_destroying_effect) {
      old_values.set(source2, value2);
    } else {
      old_values.set(source2, old_value);
    }
    source2.v = value2;
    var batch2 = Batch.ensure();
    batch2.capture(source2, old_value);
    if ((source2.f & DERIVED) !== 0) {
      const derived2 = (
        /** @type {Derived} */
        source2
      );
      if ((source2.f & DIRTY) !== 0) {
        execute_derived(derived2);
      }
      update_derived_status(derived2);
    }
    source2.wv = increment_write_version();
    mark_reactions(source2, DIRTY);
    if (active_effect !== null && (active_effect.f & CLEAN) !== 0 && (active_effect.f & (BRANCH_EFFECT | ROOT_EFFECT)) === 0) {
      if (untracked_writes === null) {
        set_untracked_writes([source2]);
      } else {
        untracked_writes.push(source2);
      }
    }
    if (!batch2.is_fork && eager_effects.size > 0 && !eager_effects_deferred) {
      flush_eager_effects();
    }
  }
  return value2;
}
function flush_eager_effects() {
  eager_effects_deferred = false;
  for (const effect3 of eager_effects) {
    if ((effect3.f & CLEAN) !== 0) {
      set_signal_status(effect3, MAYBE_DIRTY);
    }
    if (is_dirty(effect3)) {
      update_effect(effect3);
    }
  }
  eager_effects.clear();
}
function increment(source2) {
  set2(source2, source2.v + 1);
}
function mark_reactions(signal2, status) {
  var reactions = signal2.reactions;
  if (reactions === null) return;
  var length = reactions.length;
  for (var i2 = 0; i2 < length; i2++) {
    var reaction = reactions[i2];
    var flags = reaction.f;
    var not_dirty = (flags & DIRTY) === 0;
    if (not_dirty) {
      set_signal_status(reaction, status);
    }
    if ((flags & DERIVED) !== 0) {
      var derived2 = (
        /** @type {Derived} */
        reaction
      );
      batch_values == null ? void 0 : batch_values.delete(derived2);
      if ((flags & WAS_MARKED) === 0) {
        if (flags & CONNECTED) {
          reaction.f |= WAS_MARKED;
        }
        mark_reactions(derived2, MAYBE_DIRTY);
      }
    } else if (not_dirty) {
      if ((flags & BLOCK_EFFECT) !== 0 && eager_block_effects !== null) {
        eager_block_effects.add(
          /** @type {Effect} */
          reaction
        );
      }
      schedule_effect(
        /** @type {Effect} */
        reaction
      );
    }
  }
}
function proxy(value2) {
  if (typeof value2 !== "object" || value2 === null || STATE_SYMBOL in value2) {
    return value2;
  }
  const prototype = get_prototype_of(value2);
  if (prototype !== object_prototype && prototype !== array_prototype) {
    return value2;
  }
  var sources2 = /* @__PURE__ */ new Map();
  var is_proxied_array = is_array(value2);
  var version = /* @__PURE__ */ state(0);
  var parent_version = update_version;
  var with_parent = (fn) => {
    if (update_version === parent_version) {
      return fn();
    }
    var reaction = active_reaction;
    var version2 = update_version;
    set_active_reaction(null);
    set_update_version(parent_version);
    var result = fn();
    set_active_reaction(reaction);
    set_update_version(version2);
    return result;
  };
  if (is_proxied_array) {
    sources2.set("length", /* @__PURE__ */ state(
      /** @type {any[]} */
      value2.length
    ));
  }
  return new Proxy(
    /** @type {any} */
    value2,
    {
      defineProperty(_2, prop, descriptor) {
        if (!("value" in descriptor) || descriptor.configurable === false || descriptor.enumerable === false || descriptor.writable === false) {
          state_descriptors_fixed();
        }
        var s2 = sources2.get(prop);
        if (s2 === void 0) {
          with_parent(() => {
            var s3 = /* @__PURE__ */ state(descriptor.value);
            sources2.set(prop, s3);
            return s3;
          });
        } else {
          set2(s2, descriptor.value, true);
        }
        return true;
      },
      deleteProperty(target, prop) {
        var s2 = sources2.get(prop);
        if (s2 === void 0) {
          if (prop in target) {
            const s3 = with_parent(() => /* @__PURE__ */ state(UNINITIALIZED));
            sources2.set(prop, s3);
            increment(version);
          }
        } else {
          set2(s2, UNINITIALIZED);
          increment(version);
        }
        return true;
      },
      get(target, prop, receiver) {
        var _a;
        if (prop === STATE_SYMBOL) {
          return value2;
        }
        var s2 = sources2.get(prop);
        var exists = prop in target;
        if (s2 === void 0 && (!exists || ((_a = get_descriptor(target, prop)) == null ? void 0 : _a.writable))) {
          s2 = with_parent(() => {
            var p2 = proxy(exists ? target[prop] : UNINITIALIZED);
            var s3 = /* @__PURE__ */ state(p2);
            return s3;
          });
          sources2.set(prop, s2);
        }
        if (s2 !== void 0) {
          var v2 = get(s2);
          return v2 === UNINITIALIZED ? void 0 : v2;
        }
        return Reflect.get(target, prop, receiver);
      },
      getOwnPropertyDescriptor(target, prop) {
        var descriptor = Reflect.getOwnPropertyDescriptor(target, prop);
        if (descriptor && "value" in descriptor) {
          var s2 = sources2.get(prop);
          if (s2) descriptor.value = get(s2);
        } else if (descriptor === void 0) {
          var source2 = sources2.get(prop);
          var value3 = source2 == null ? void 0 : source2.v;
          if (source2 !== void 0 && value3 !== UNINITIALIZED) {
            return {
              enumerable: true,
              configurable: true,
              value: value3,
              writable: true
            };
          }
        }
        return descriptor;
      },
      has(target, prop) {
        var _a;
        if (prop === STATE_SYMBOL) {
          return true;
        }
        var s2 = sources2.get(prop);
        var has = s2 !== void 0 && s2.v !== UNINITIALIZED || Reflect.has(target, prop);
        if (s2 !== void 0 || active_effect !== null && (!has || ((_a = get_descriptor(target, prop)) == null ? void 0 : _a.writable))) {
          if (s2 === void 0) {
            s2 = with_parent(() => {
              var p2 = has ? proxy(target[prop]) : UNINITIALIZED;
              var s3 = /* @__PURE__ */ state(p2);
              return s3;
            });
            sources2.set(prop, s2);
          }
          var value3 = get(s2);
          if (value3 === UNINITIALIZED) {
            return false;
          }
        }
        return has;
      },
      set(target, prop, value3, receiver) {
        var _a;
        var s2 = sources2.get(prop);
        var has = prop in target;
        if (is_proxied_array && prop === "length") {
          for (var i2 = value3; i2 < /** @type {Source<number>} */
          s2.v; i2 += 1) {
            var other_s = sources2.get(i2 + "");
            if (other_s !== void 0) {
              set2(other_s, UNINITIALIZED);
            } else if (i2 in target) {
              other_s = with_parent(() => /* @__PURE__ */ state(UNINITIALIZED));
              sources2.set(i2 + "", other_s);
            }
          }
        }
        if (s2 === void 0) {
          if (!has || ((_a = get_descriptor(target, prop)) == null ? void 0 : _a.writable)) {
            s2 = with_parent(() => /* @__PURE__ */ state(void 0));
            set2(s2, proxy(value3));
            sources2.set(prop, s2);
          }
        } else {
          has = s2.v !== UNINITIALIZED;
          var p2 = with_parent(() => proxy(value3));
          set2(s2, p2);
        }
        var descriptor = Reflect.getOwnPropertyDescriptor(target, prop);
        if (descriptor == null ? void 0 : descriptor.set) {
          descriptor.set.call(receiver, value3);
        }
        if (!has) {
          if (is_proxied_array && typeof prop === "string") {
            var ls = (
              /** @type {Source<number>} */
              sources2.get("length")
            );
            var n2 = Number(prop);
            if (Number.isInteger(n2) && n2 >= ls.v) {
              set2(ls, n2 + 1);
            }
          }
          increment(version);
        }
        return true;
      },
      ownKeys(target) {
        get(version);
        var own_keys = Reflect.ownKeys(target).filter((key2) => {
          var source3 = sources2.get(key2);
          return source3 === void 0 || source3.v !== UNINITIALIZED;
        });
        for (var [key, source2] of sources2) {
          if (source2.v !== UNINITIALIZED && !(key in target)) {
            own_keys.push(key);
          }
        }
        return own_keys;
      },
      setPrototypeOf() {
        state_prototype_fixed();
      }
    }
  );
}
var next_sibling_getter;
// @__NO_SIDE_EFFECTS__
function get_next_sibling(node) {
  return (
    /** @type {TemplateNode | null} */
    next_sibling_getter.call(node)
  );
}
function without_reactive_context(fn) {
  var previous_reaction = active_reaction;
  var previous_effect = active_effect;
  set_active_reaction(null);
  set_active_effect(null);
  try {
    return fn();
  } finally {
    set_active_reaction(previous_reaction);
    set_active_effect(previous_effect);
  }
}
function validate_effect(rune) {
  if (active_effect === null) {
    if (active_reaction === null) {
      effect_orphan();
    }
    effect_in_unowned_derived();
  }
  if (is_destroying_effect) {
    effect_in_teardown();
  }
}
function push_effect(effect3, parent_effect) {
  var parent_last = parent_effect.last;
  if (parent_last === null) {
    parent_effect.last = parent_effect.first = effect3;
  } else {
    parent_last.next = effect3;
    effect3.prev = parent_last;
    parent_effect.last = effect3;
  }
}
function create_effect(type, fn, sync) {
  var parent = active_effect;
  if (parent !== null && (parent.f & INERT) !== 0) {
    type |= INERT;
  }
  var effect3 = {
    ctx: component_context,
    deps: null,
    nodes: null,
    f: type | DIRTY | CONNECTED,
    first: null,
    fn,
    last: null,
    next: null,
    parent,
    b: parent && parent.b,
    prev: null,
    teardown: null,
    wv: 0,
    ac: null
  };
  {
    try {
      update_effect(effect3);
    } catch (e3) {
      destroy_effect(effect3);
      throw e3;
    }
  }
  var e2 = effect3;
  if (e2.deps === null && e2.teardown === null && e2.nodes === null && e2.first === e2.last && // either `null`, or a singular child
  (e2.f & EFFECT_PRESERVED) === 0) {
    e2 = e2.first;
    if ((type & BLOCK_EFFECT) !== 0 && (type & EFFECT_TRANSPARENT) !== 0 && e2 !== null) {
      e2.f |= EFFECT_TRANSPARENT;
    }
  }
  if (e2 !== null) {
    e2.parent = parent;
    if (parent !== null) {
      push_effect(e2, parent);
    }
    if (active_reaction !== null && (active_reaction.f & DERIVED) !== 0 && (type & ROOT_EFFECT) === 0) {
      var derived2 = (
        /** @type {Derived} */
        active_reaction
      );
      (derived2.effects ?? (derived2.effects = [])).push(e2);
    }
  }
  return effect3;
}
function effect_tracking() {
  return active_reaction !== null && !untracking;
}
function user_pre_effect(fn) {
  validate_effect();
  return create_effect(RENDER_EFFECT | USER_EFFECT, fn);
}
function effect_root(fn) {
  Batch.ensure();
  const effect3 = create_effect(ROOT_EFFECT | EFFECT_PRESERVED, fn);
  return () => {
    destroy_effect(effect3);
  };
}
function execute_effect_teardown(effect3) {
  var teardown = effect3.teardown;
  if (teardown !== null) {
    const previously_destroying_effect = is_destroying_effect;
    const previous_reaction = active_reaction;
    set_is_destroying_effect(true);
    set_active_reaction(null);
    try {
      teardown.call(null);
    } finally {
      set_is_destroying_effect(previously_destroying_effect);
      set_active_reaction(previous_reaction);
    }
  }
}
function destroy_effect_children(signal2, remove_dom = false) {
  var effect3 = signal2.first;
  signal2.first = signal2.last = null;
  while (effect3 !== null) {
    const controller = effect3.ac;
    if (controller !== null) {
      without_reactive_context(() => {
        controller.abort(STALE_REACTION);
      });
    }
    var next = effect3.next;
    if ((effect3.f & ROOT_EFFECT) !== 0) {
      effect3.parent = null;
    } else {
      destroy_effect(effect3, remove_dom);
    }
    effect3 = next;
  }
}
function destroy_block_effect_children(signal2) {
  var effect3 = signal2.first;
  while (effect3 !== null) {
    var next = effect3.next;
    if ((effect3.f & BRANCH_EFFECT) === 0) {
      destroy_effect(effect3);
    }
    effect3 = next;
  }
}
function destroy_effect(effect3, remove_dom = true) {
  var removed = false;
  if ((remove_dom || (effect3.f & HEAD_EFFECT) !== 0) && effect3.nodes !== null && effect3.nodes.end !== null) {
    remove_effect_dom(
      effect3.nodes.start,
      /** @type {TemplateNode} */
      effect3.nodes.end
    );
    removed = true;
  }
  destroy_effect_children(effect3, remove_dom && !removed);
  remove_reactions(effect3, 0);
  set_signal_status(effect3, DESTROYED);
  var transitions2 = effect3.nodes && effect3.nodes.t;
  if (transitions2 !== null) {
    for (const transition of transitions2) {
      transition.stop();
    }
  }
  execute_effect_teardown(effect3);
  var parent = effect3.parent;
  if (parent !== null && parent.first !== null) {
    unlink_effect(effect3);
  }
  effect3.next = effect3.prev = effect3.teardown = effect3.ctx = effect3.deps = effect3.fn = effect3.nodes = effect3.ac = null;
}
function remove_effect_dom(node, end) {
  while (node !== null) {
    var next = node === end ? null : /* @__PURE__ */ get_next_sibling(node);
    node.remove();
    node = next;
  }
}
function unlink_effect(effect3) {
  var parent = effect3.parent;
  var prev = effect3.prev;
  var next = effect3.next;
  if (prev !== null) prev.next = next;
  if (next !== null) next.prev = prev;
  if (parent !== null) {
    if (parent.first === effect3) parent.first = next;
    if (parent.last === effect3) parent.last = prev;
  }
}
let is_updating_effect = false;
let is_destroying_effect = false;
function set_is_destroying_effect(value2) {
  is_destroying_effect = value2;
}
let active_reaction = null;
let untracking = false;
function set_active_reaction(reaction) {
  active_reaction = reaction;
}
let active_effect = null;
function set_active_effect(effect3) {
  active_effect = effect3;
}
let current_sources = null;
function push_reaction_value(value2) {
  if (active_reaction !== null && true) {
    if (current_sources === null) {
      current_sources = [value2];
    } else {
      current_sources.push(value2);
    }
  }
}
let new_deps = null;
let skipped_deps = 0;
let untracked_writes = null;
function set_untracked_writes(value2) {
  untracked_writes = value2;
}
let write_version = 1;
let read_version = 0;
let update_version = read_version;
function set_update_version(value2) {
  update_version = value2;
}
function increment_write_version() {
  return ++write_version;
}
function is_dirty(reaction) {
  var flags = reaction.f;
  if ((flags & DIRTY) !== 0) {
    return true;
  }
  if (flags & DERIVED) {
    reaction.f &= ~WAS_MARKED;
  }
  if ((flags & MAYBE_DIRTY) !== 0) {
    var dependencies = (
      /** @type {Value[]} */
      reaction.deps
    );
    var length = dependencies.length;
    for (var i2 = 0; i2 < length; i2++) {
      var dependency = dependencies[i2];
      if (is_dirty(
        /** @type {Derived} */
        dependency
      )) {
        update_derived(
          /** @type {Derived} */
          dependency
        );
      }
      if (dependency.wv > reaction.wv) {
        return true;
      }
    }
    if ((flags & CONNECTED) !== 0 && // During time traveling we don't want to reset the status so that
    // traversal of the graph in the other batches still happens
    batch_values === null) {
      set_signal_status(reaction, CLEAN);
    }
  }
  return false;
}
function schedule_possible_effect_self_invalidation(signal2, effect3, root3 = true) {
  var reactions = signal2.reactions;
  if (reactions === null) return;
  if (current_sources !== null && includes.call(current_sources, signal2)) {
    return;
  }
  for (var i2 = 0; i2 < reactions.length; i2++) {
    var reaction = reactions[i2];
    if ((reaction.f & DERIVED) !== 0) {
      schedule_possible_effect_self_invalidation(
        /** @type {Derived} */
        reaction,
        effect3,
        false
      );
    } else if (effect3 === reaction) {
      if (root3) {
        set_signal_status(reaction, DIRTY);
      } else if ((reaction.f & CLEAN) !== 0) {
        set_signal_status(reaction, MAYBE_DIRTY);
      }
      schedule_effect(
        /** @type {Effect} */
        reaction
      );
    }
  }
}
function update_reaction(reaction) {
  var _a;
  var previous_deps = new_deps;
  var previous_skipped_deps = skipped_deps;
  var previous_untracked_writes = untracked_writes;
  var previous_reaction = active_reaction;
  var previous_sources = current_sources;
  var previous_component_context = component_context;
  var previous_untracking = untracking;
  var previous_update_version = update_version;
  var flags = reaction.f;
  new_deps = /** @type {null | Value[]} */
  null;
  skipped_deps = 0;
  untracked_writes = null;
  active_reaction = (flags & (BRANCH_EFFECT | ROOT_EFFECT)) === 0 ? reaction : null;
  current_sources = null;
  set_component_context(reaction.ctx);
  untracking = false;
  update_version = ++read_version;
  if (reaction.ac !== null) {
    without_reactive_context(() => {
      reaction.ac.abort(STALE_REACTION);
    });
    reaction.ac = null;
  }
  try {
    reaction.f |= REACTION_IS_UPDATING;
    var fn = (
      /** @type {Function} */
      reaction.fn
    );
    var result = fn();
    reaction.f |= REACTION_RAN;
    var deps = reaction.deps;
    var is_fork = current_batch == null ? void 0 : current_batch.is_fork;
    if (new_deps !== null) {
      var i2;
      if (!is_fork) {
        remove_reactions(reaction, skipped_deps);
      }
      if (deps !== null && skipped_deps > 0) {
        deps.length = skipped_deps + new_deps.length;
        for (i2 = 0; i2 < new_deps.length; i2++) {
          deps[skipped_deps + i2] = new_deps[i2];
        }
      } else {
        reaction.deps = deps = new_deps;
      }
      if (effect_tracking() && (reaction.f & CONNECTED) !== 0) {
        for (i2 = skipped_deps; i2 < deps.length; i2++) {
          ((_a = deps[i2]).reactions ?? (_a.reactions = [])).push(reaction);
        }
      }
    } else if (!is_fork && deps !== null && skipped_deps < deps.length) {
      remove_reactions(reaction, skipped_deps);
      deps.length = skipped_deps;
    }
    if (is_runes() && untracked_writes !== null && !untracking && deps !== null && (reaction.f & (DERIVED | MAYBE_DIRTY | DIRTY)) === 0) {
      for (i2 = 0; i2 < /** @type {Source[]} */
      untracked_writes.length; i2++) {
        schedule_possible_effect_self_invalidation(
          untracked_writes[i2],
          /** @type {Effect} */
          reaction
        );
      }
    }
    if (previous_reaction !== null && previous_reaction !== reaction) {
      read_version++;
      if (previous_reaction.deps !== null) {
        for (let i3 = 0; i3 < previous_skipped_deps; i3 += 1) {
          previous_reaction.deps[i3].rv = read_version;
        }
      }
      if (previous_deps !== null) {
        for (const dep of previous_deps) {
          dep.rv = read_version;
        }
      }
      if (untracked_writes !== null) {
        if (previous_untracked_writes === null) {
          previous_untracked_writes = untracked_writes;
        } else {
          previous_untracked_writes.push(.../** @type {Source[]} */
          untracked_writes);
        }
      }
    }
    if ((reaction.f & ERROR_VALUE) !== 0) {
      reaction.f ^= ERROR_VALUE;
    }
    return result;
  } catch (error) {
    return handle_error(error);
  } finally {
    reaction.f ^= REACTION_IS_UPDATING;
    new_deps = previous_deps;
    skipped_deps = previous_skipped_deps;
    untracked_writes = previous_untracked_writes;
    active_reaction = previous_reaction;
    current_sources = previous_sources;
    set_component_context(previous_component_context);
    untracking = previous_untracking;
    update_version = previous_update_version;
  }
}
function remove_reaction(signal2, dependency) {
  let reactions = dependency.reactions;
  if (reactions !== null) {
    var index = index_of.call(reactions, signal2);
    if (index !== -1) {
      var new_length = reactions.length - 1;
      if (new_length === 0) {
        reactions = dependency.reactions = null;
      } else {
        reactions[index] = reactions[new_length];
        reactions.pop();
      }
    }
  }
  if (reactions === null && (dependency.f & DERIVED) !== 0 && // Destroying a child effect while updating a parent effect can cause a dependency to appear
  // to be unused, when in fact it is used by the currently-updating parent. Checking `new_deps`
  // allows us to skip the expensive work of disconnecting and immediately reconnecting it
  (new_deps === null || !includes.call(new_deps, dependency))) {
    var derived2 = (
      /** @type {Derived} */
      dependency
    );
    if ((derived2.f & CONNECTED) !== 0) {
      derived2.f ^= CONNECTED;
      derived2.f &= ~WAS_MARKED;
    }
    update_derived_status(derived2);
    freeze_derived_effects(derived2);
    remove_reactions(derived2, 0);
  }
}
function remove_reactions(signal2, start_index) {
  var dependencies = signal2.deps;
  if (dependencies === null) return;
  for (var i2 = start_index; i2 < dependencies.length; i2++) {
    remove_reaction(signal2, dependencies[i2]);
  }
}
function update_effect(effect3) {
  var flags = effect3.f;
  if ((flags & DESTROYED) !== 0) {
    return;
  }
  set_signal_status(effect3, CLEAN);
  var previous_effect = active_effect;
  var was_updating_effect = is_updating_effect;
  active_effect = effect3;
  is_updating_effect = true;
  try {
    if ((flags & (BLOCK_EFFECT | MANAGED_EFFECT)) !== 0) {
      destroy_block_effect_children(effect3);
    } else {
      destroy_effect_children(effect3);
    }
    execute_effect_teardown(effect3);
    var teardown = update_reaction(effect3);
    effect3.teardown = typeof teardown === "function" ? teardown : null;
    effect3.wv = write_version;
    var dep;
    if (DEV && tracing_mode_flag && (effect3.f & DIRTY) !== 0 && effect3.deps !== null) ;
  } finally {
    is_updating_effect = was_updating_effect;
    active_effect = previous_effect;
  }
}
function get(signal2) {
  var flags = signal2.f;
  var is_derived = (flags & DERIVED) !== 0;
  if (active_reaction !== null && !untracking) {
    var destroyed = active_effect !== null && (active_effect.f & DESTROYED) !== 0;
    if (!destroyed && (current_sources === null || !includes.call(current_sources, signal2))) {
      var deps = active_reaction.deps;
      if ((active_reaction.f & REACTION_IS_UPDATING) !== 0) {
        if (signal2.rv < read_version) {
          signal2.rv = read_version;
          if (new_deps === null && deps !== null && deps[skipped_deps] === signal2) {
            skipped_deps++;
          } else if (new_deps === null) {
            new_deps = [signal2];
          } else {
            new_deps.push(signal2);
          }
        }
      } else {
        (active_reaction.deps ?? (active_reaction.deps = [])).push(signal2);
        var reactions = signal2.reactions;
        if (reactions === null) {
          signal2.reactions = [active_reaction];
        } else if (!includes.call(reactions, active_reaction)) {
          reactions.push(active_reaction);
        }
      }
    }
  }
  if (is_destroying_effect && old_values.has(signal2)) {
    return old_values.get(signal2);
  }
  if (is_derived) {
    var derived2 = (
      /** @type {Derived} */
      signal2
    );
    if (is_destroying_effect) {
      var value2 = derived2.v;
      if ((derived2.f & CLEAN) === 0 && derived2.reactions !== null || depends_on_old_values(derived2)) {
        value2 = execute_derived(derived2);
      }
      old_values.set(derived2, value2);
      return value2;
    }
    var should_connect = (derived2.f & CONNECTED) === 0 && !untracking && active_reaction !== null && (is_updating_effect || (active_reaction.f & CONNECTED) !== 0);
    var is_new = (derived2.f & REACTION_RAN) === 0;
    if (is_dirty(derived2)) {
      if (should_connect) {
        derived2.f |= CONNECTED;
      }
      update_derived(derived2);
    }
    if (should_connect && !is_new) {
      unfreeze_derived_effects(derived2);
      reconnect(derived2);
    }
  }
  if (batch_values == null ? void 0 : batch_values.has(signal2)) {
    return batch_values.get(signal2);
  }
  if ((signal2.f & ERROR_VALUE) !== 0) {
    throw signal2.v;
  }
  return signal2.v;
}
function reconnect(derived2) {
  derived2.f |= CONNECTED;
  if (derived2.deps === null) return;
  for (const dep of derived2.deps) {
    (dep.reactions ?? (dep.reactions = [])).push(derived2);
    if ((dep.f & DERIVED) !== 0 && (dep.f & CONNECTED) === 0) {
      unfreeze_derived_effects(
        /** @type {Derived} */
        dep
      );
      reconnect(
        /** @type {Derived} */
        dep
      );
    }
  }
}
function depends_on_old_values(derived2) {
  if (derived2.v === UNINITIALIZED) return true;
  if (derived2.deps === null) return false;
  for (const dep of derived2.deps) {
    if (old_values.has(dep)) {
      return true;
    }
    if ((dep.f & DERIVED) !== 0 && depends_on_old_values(
      /** @type {Derived} */
      dep
    )) {
      return true;
    }
  }
  return false;
}
/**
* @vue/shared v3.5.28
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
// @__NO_SIDE_EFFECTS__
function makeMap(str) {
  const map2 = /* @__PURE__ */ Object.create(null);
  for (const key of str.split(",")) map2[key] = 1;
  return (val) => val in map2;
}
const extend = Object.assign;
const hasOwnProperty$1 = Object.prototype.hasOwnProperty;
const hasOwn = (val, key) => hasOwnProperty$1.call(val, key);
const isArray = Array.isArray;
const isMap = (val) => toTypeString(val) === "[object Map]";
const isFunction = (val) => typeof val === "function";
const isString = (val) => typeof val === "string";
const isSymbol = (val) => typeof val === "symbol";
const isObject = (val) => val !== null && typeof val === "object";
const objectToString = Object.prototype.toString;
const toTypeString = (value2) => objectToString.call(value2);
const toRawType = (value2) => {
  return toTypeString(value2).slice(8, -1);
};
const isIntegerKey = (key) => isString(key) && key !== "NaN" && key[0] !== "-" && "" + parseInt(key, 10) === key;
const hasChanged = (value2, oldValue) => !Object.is(value2, oldValue);
/**
* @vue/reactivity v3.5.28
* (c) 2018-present Yuxi (Evan) You and Vue contributors
* @license MIT
**/
let activeSub;
const pausedQueueEffects = /* @__PURE__ */ new WeakSet();
class ReactiveEffect {
  constructor(fn) {
    this.fn = fn;
    this.deps = void 0;
    this.depsTail = void 0;
    this.flags = 1 | 4;
    this.next = void 0;
    this.cleanup = void 0;
    this.scheduler = void 0;
  }
  pause() {
    this.flags |= 64;
  }
  resume() {
    if (this.flags & 64) {
      this.flags &= -65;
      if (pausedQueueEffects.has(this)) {
        pausedQueueEffects.delete(this);
        this.trigger();
      }
    }
  }
  /**
   * @internal
   */
  notify() {
    if (this.flags & 2 && !(this.flags & 32)) {
      return;
    }
    if (!(this.flags & 8)) {
      batch(this);
    }
  }
  run() {
    if (!(this.flags & 1)) {
      return this.fn();
    }
    this.flags |= 2;
    cleanupEffect(this);
    prepareDeps(this);
    const prevEffect = activeSub;
    const prevShouldTrack = shouldTrack;
    activeSub = this;
    shouldTrack = true;
    try {
      return this.fn();
    } finally {
      cleanupDeps(this);
      activeSub = prevEffect;
      shouldTrack = prevShouldTrack;
      this.flags &= -3;
    }
  }
  stop() {
    if (this.flags & 1) {
      for (let link2 = this.deps; link2; link2 = link2.nextDep) {
        removeSub(link2);
      }
      this.deps = this.depsTail = void 0;
      cleanupEffect(this);
      this.onStop && this.onStop();
      this.flags &= -2;
    }
  }
  trigger() {
    if (this.flags & 64) {
      pausedQueueEffects.add(this);
    } else if (this.scheduler) {
      this.scheduler();
    } else {
      this.runIfDirty();
    }
  }
  /**
   * @internal
   */
  runIfDirty() {
    if (isDirty(this)) {
      this.run();
    }
  }
  get dirty() {
    return isDirty(this);
  }
}
let batchDepth = 0;
let batchedSub;
let batchedComputed;
function batch(sub, isComputed = false) {
  sub.flags |= 8;
  if (isComputed) {
    sub.next = batchedComputed;
    batchedComputed = sub;
    return;
  }
  sub.next = batchedSub;
  batchedSub = sub;
}
function startBatch() {
  batchDepth++;
}
function endBatch() {
  if (--batchDepth > 0) {
    return;
  }
  if (batchedComputed) {
    let e2 = batchedComputed;
    batchedComputed = void 0;
    while (e2) {
      const next = e2.next;
      e2.next = void 0;
      e2.flags &= -9;
      e2 = next;
    }
  }
  let error;
  while (batchedSub) {
    let e2 = batchedSub;
    batchedSub = void 0;
    while (e2) {
      const next = e2.next;
      e2.next = void 0;
      e2.flags &= -9;
      if (e2.flags & 1) {
        try {
          ;
          e2.trigger();
        } catch (err) {
          if (!error) error = err;
        }
      }
      e2 = next;
    }
  }
  if (error) throw error;
}
function prepareDeps(sub) {
  for (let link2 = sub.deps; link2; link2 = link2.nextDep) {
    link2.version = -1;
    link2.prevActiveLink = link2.dep.activeLink;
    link2.dep.activeLink = link2;
  }
}
function cleanupDeps(sub) {
  let head;
  let tail = sub.depsTail;
  let link2 = tail;
  while (link2) {
    const prev = link2.prevDep;
    if (link2.version === -1) {
      if (link2 === tail) tail = prev;
      removeSub(link2);
      removeDep(link2);
    } else {
      head = link2;
    }
    link2.dep.activeLink = link2.prevActiveLink;
    link2.prevActiveLink = void 0;
    link2 = prev;
  }
  sub.deps = head;
  sub.depsTail = tail;
}
function isDirty(sub) {
  for (let link2 = sub.deps; link2; link2 = link2.nextDep) {
    if (link2.dep.version !== link2.version || link2.dep.computed && (refreshComputed(link2.dep.computed) || link2.dep.version !== link2.version)) {
      return true;
    }
  }
  if (sub._dirty) {
    return true;
  }
  return false;
}
function refreshComputed(computed22) {
  if (computed22.flags & 4 && !(computed22.flags & 16)) {
    return;
  }
  computed22.flags &= -17;
  if (computed22.globalVersion === globalVersion) {
    return;
  }
  computed22.globalVersion = globalVersion;
  if (!computed22.isSSR && computed22.flags & 128 && (!computed22.deps && !computed22._dirty || !isDirty(computed22))) {
    return;
  }
  computed22.flags |= 2;
  const dep = computed22.dep;
  const prevSub = activeSub;
  const prevShouldTrack = shouldTrack;
  activeSub = computed22;
  shouldTrack = true;
  try {
    prepareDeps(computed22);
    const value2 = computed22.fn(computed22._value);
    if (dep.version === 0 || hasChanged(value2, computed22._value)) {
      computed22.flags |= 128;
      computed22._value = value2;
      dep.version++;
    }
  } catch (err) {
    dep.version++;
    throw err;
  } finally {
    activeSub = prevSub;
    shouldTrack = prevShouldTrack;
    cleanupDeps(computed22);
    computed22.flags &= -3;
  }
}
function removeSub(link2, soft = false) {
  const { dep, prevSub, nextSub } = link2;
  if (prevSub) {
    prevSub.nextSub = nextSub;
    link2.prevSub = void 0;
  }
  if (nextSub) {
    nextSub.prevSub = prevSub;
    link2.nextSub = void 0;
  }
  if (dep.subs === link2) {
    dep.subs = prevSub;
    if (!prevSub && dep.computed) {
      dep.computed.flags &= -5;
      for (let l2 = dep.computed.deps; l2; l2 = l2.nextDep) {
        removeSub(l2, true);
      }
    }
  }
  if (!soft && !--dep.sc && dep.map) {
    dep.map.delete(dep.key);
  }
}
function removeDep(link2) {
  const { prevDep, nextDep } = link2;
  if (prevDep) {
    prevDep.nextDep = nextDep;
    link2.prevDep = void 0;
  }
  if (nextDep) {
    nextDep.prevDep = prevDep;
    link2.nextDep = void 0;
  }
}
function effect$1(fn, options) {
  if (fn.effect instanceof ReactiveEffect) {
    fn = fn.effect.fn;
  }
  const e2 = new ReactiveEffect(fn);
  try {
    e2.run();
  } catch (err) {
    e2.stop();
    throw err;
  }
  const runner = e2.run.bind(e2);
  runner.effect = e2;
  return runner;
}
function stop(runner) {
  runner.effect.stop();
}
let shouldTrack = true;
const trackStack = [];
function pauseTracking() {
  trackStack.push(shouldTrack);
  shouldTrack = false;
}
function resetTracking() {
  const last = trackStack.pop();
  shouldTrack = last === void 0 ? true : last;
}
function cleanupEffect(e2) {
  const { cleanup: cleanup3 } = e2;
  e2.cleanup = void 0;
  if (cleanup3) {
    const prevSub = activeSub;
    activeSub = void 0;
    try {
      cleanup3();
    } finally {
      activeSub = prevSub;
    }
  }
}
let globalVersion = 0;
class Link {
  constructor(sub, dep) {
    this.sub = sub;
    this.dep = dep;
    this.version = dep.version;
    this.nextDep = this.prevDep = this.nextSub = this.prevSub = this.prevActiveLink = void 0;
  }
}
class Dep {
  // TODO isolatedDeclarations "__v_skip"
  constructor(computed22) {
    this.computed = computed22;
    this.version = 0;
    this.activeLink = void 0;
    this.subs = void 0;
    this.map = void 0;
    this.key = void 0;
    this.sc = 0;
    this.__v_skip = true;
  }
  track(debugInfo) {
    if (!activeSub || !shouldTrack || activeSub === this.computed) {
      return;
    }
    let link2 = this.activeLink;
    if (link2 === void 0 || link2.sub !== activeSub) {
      link2 = this.activeLink = new Link(activeSub, this);
      if (!activeSub.deps) {
        activeSub.deps = activeSub.depsTail = link2;
      } else {
        link2.prevDep = activeSub.depsTail;
        activeSub.depsTail.nextDep = link2;
        activeSub.depsTail = link2;
      }
      addSub(link2);
    } else if (link2.version === -1) {
      link2.version = this.version;
      if (link2.nextDep) {
        const next = link2.nextDep;
        next.prevDep = link2.prevDep;
        if (link2.prevDep) {
          link2.prevDep.nextDep = next;
        }
        link2.prevDep = activeSub.depsTail;
        link2.nextDep = void 0;
        activeSub.depsTail.nextDep = link2;
        activeSub.depsTail = link2;
        if (activeSub.deps === link2) {
          activeSub.deps = next;
        }
      }
    }
    return link2;
  }
  trigger(debugInfo) {
    this.version++;
    globalVersion++;
    this.notify(debugInfo);
  }
  notify(debugInfo) {
    startBatch();
    try {
      if (false) ;
      for (let link2 = this.subs; link2; link2 = link2.prevSub) {
        if (link2.sub.notify()) {
          ;
          link2.sub.dep.notify();
        }
      }
    } finally {
      endBatch();
    }
  }
}
function addSub(link2) {
  link2.dep.sc++;
  if (link2.sub.flags & 4) {
    const computed22 = link2.dep.computed;
    if (computed22 && !link2.dep.subs) {
      computed22.flags |= 4 | 16;
      for (let l2 = computed22.deps; l2; l2 = l2.nextDep) {
        addSub(l2);
      }
    }
    const currentTail = link2.dep.subs;
    if (currentTail !== link2) {
      link2.prevSub = currentTail;
      if (currentTail) currentTail.nextSub = link2;
    }
    link2.dep.subs = link2;
  }
}
const targetMap = /* @__PURE__ */ new WeakMap();
const ITERATE_KEY = /* @__PURE__ */ Symbol(
  ""
);
const MAP_KEY_ITERATE_KEY = /* @__PURE__ */ Symbol(
  ""
);
const ARRAY_ITERATE_KEY = /* @__PURE__ */ Symbol(
  ""
);
function track(target, type, key) {
  if (shouldTrack && activeSub) {
    let depsMap = targetMap.get(target);
    if (!depsMap) {
      targetMap.set(target, depsMap = /* @__PURE__ */ new Map());
    }
    let dep = depsMap.get(key);
    if (!dep) {
      depsMap.set(key, dep = new Dep());
      dep.map = depsMap;
      dep.key = key;
    }
    {
      dep.track();
    }
  }
}
function trigger(target, type, key, newValue, oldValue, oldTarget) {
  const depsMap = targetMap.get(target);
  if (!depsMap) {
    globalVersion++;
    return;
  }
  const run3 = (dep) => {
    if (dep) {
      {
        dep.trigger();
      }
    }
  };
  startBatch();
  if (type === "clear") {
    depsMap.forEach(run3);
  } else {
    const targetIsArray = isArray(target);
    const isArrayIndex = targetIsArray && isIntegerKey(key);
    if (targetIsArray && key === "length") {
      const newLength = Number(newValue);
      depsMap.forEach((dep, key2) => {
        if (key2 === "length" || key2 === ARRAY_ITERATE_KEY || !isSymbol(key2) && key2 >= newLength) {
          run3(dep);
        }
      });
    } else {
      if (key !== void 0 || depsMap.has(void 0)) {
        run3(depsMap.get(key));
      }
      if (isArrayIndex) {
        run3(depsMap.get(ARRAY_ITERATE_KEY));
      }
      switch (type) {
        case "add":
          if (!targetIsArray) {
            run3(depsMap.get(ITERATE_KEY));
            if (isMap(target)) {
              run3(depsMap.get(MAP_KEY_ITERATE_KEY));
            }
          } else if (isArrayIndex) {
            run3(depsMap.get("length"));
          }
          break;
        case "delete":
          if (!targetIsArray) {
            run3(depsMap.get(ITERATE_KEY));
            if (isMap(target)) {
              run3(depsMap.get(MAP_KEY_ITERATE_KEY));
            }
          }
          break;
        case "set":
          if (isMap(target)) {
            run3(depsMap.get(ITERATE_KEY));
          }
          break;
      }
    }
  }
  endBatch();
}
function reactiveReadArray(array2) {
  const raw2 = /* @__PURE__ */ toRaw(array2);
  if (raw2 === array2) return raw2;
  track(raw2, "iterate", ARRAY_ITERATE_KEY);
  return /* @__PURE__ */ isShallow(array2) ? raw2 : raw2.map(toReactive);
}
function shallowReadArray(arr) {
  track(arr = /* @__PURE__ */ toRaw(arr), "iterate", ARRAY_ITERATE_KEY);
  return arr;
}
function toWrapped(target, item) {
  if (/* @__PURE__ */ isReadonly(target)) {
    return /* @__PURE__ */ isReactive(target) ? toReadonly(toReactive(item)) : toReadonly(item);
  }
  return toReactive(item);
}
const arrayInstrumentations = {
  __proto__: null,
  [Symbol.iterator]() {
    return iterator(this, Symbol.iterator, (item) => toWrapped(this, item));
  },
  concat(...args) {
    return reactiveReadArray(this).concat(
      ...args.map((x) => isArray(x) ? reactiveReadArray(x) : x)
    );
  },
  entries() {
    return iterator(this, "entries", (value2) => {
      value2[1] = toWrapped(this, value2[1]);
      return value2;
    });
  },
  every(fn, thisArg) {
    return apply(this, "every", fn, thisArg, void 0, arguments);
  },
  filter(fn, thisArg) {
    return apply(
      this,
      "filter",
      fn,
      thisArg,
      (v2) => v2.map((item) => toWrapped(this, item)),
      arguments
    );
  },
  find(fn, thisArg) {
    return apply(
      this,
      "find",
      fn,
      thisArg,
      (item) => toWrapped(this, item),
      arguments
    );
  },
  findIndex(fn, thisArg) {
    return apply(this, "findIndex", fn, thisArg, void 0, arguments);
  },
  findLast(fn, thisArg) {
    return apply(
      this,
      "findLast",
      fn,
      thisArg,
      (item) => toWrapped(this, item),
      arguments
    );
  },
  findLastIndex(fn, thisArg) {
    return apply(this, "findLastIndex", fn, thisArg, void 0, arguments);
  },
  // flat, flatMap could benefit from ARRAY_ITERATE but are not straight-forward to implement
  forEach(fn, thisArg) {
    return apply(this, "forEach", fn, thisArg, void 0, arguments);
  },
  includes(...args) {
    return searchProxy(this, "includes", args);
  },
  indexOf(...args) {
    return searchProxy(this, "indexOf", args);
  },
  join(separator) {
    return reactiveReadArray(this).join(separator);
  },
  // keys() iterator only reads `length`, no optimization required
  lastIndexOf(...args) {
    return searchProxy(this, "lastIndexOf", args);
  },
  map(fn, thisArg) {
    return apply(this, "map", fn, thisArg, void 0, arguments);
  },
  pop() {
    return noTracking(this, "pop");
  },
  push(...args) {
    return noTracking(this, "push", args);
  },
  reduce(fn, ...args) {
    return reduce(this, "reduce", fn, args);
  },
  reduceRight(fn, ...args) {
    return reduce(this, "reduceRight", fn, args);
  },
  shift() {
    return noTracking(this, "shift");
  },
  // slice could use ARRAY_ITERATE but also seems to beg for range tracking
  some(fn, thisArg) {
    return apply(this, "some", fn, thisArg, void 0, arguments);
  },
  splice(...args) {
    return noTracking(this, "splice", args);
  },
  toReversed() {
    return reactiveReadArray(this).toReversed();
  },
  toSorted(comparer2) {
    return reactiveReadArray(this).toSorted(comparer2);
  },
  toSpliced(...args) {
    return reactiveReadArray(this).toSpliced(...args);
  },
  unshift(...args) {
    return noTracking(this, "unshift", args);
  },
  values() {
    return iterator(this, "values", (item) => toWrapped(this, item));
  }
};
function iterator(self2, method, wrapValue) {
  const arr = shallowReadArray(self2);
  const iter = arr[method]();
  if (arr !== self2 && !/* @__PURE__ */ isShallow(self2)) {
    iter._next = iter.next;
    iter.next = () => {
      const result = iter._next();
      if (!result.done) {
        result.value = wrapValue(result.value);
      }
      return result;
    };
  }
  return iter;
}
const arrayProto = Array.prototype;
function apply(self2, method, fn, thisArg, wrappedRetFn, args) {
  const arr = shallowReadArray(self2);
  const needsWrap = arr !== self2 && !/* @__PURE__ */ isShallow(self2);
  const methodFn = arr[method];
  if (methodFn !== arrayProto[method]) {
    const result2 = methodFn.apply(self2, args);
    return needsWrap ? toReactive(result2) : result2;
  }
  let wrappedFn = fn;
  if (arr !== self2) {
    if (needsWrap) {
      wrappedFn = function(item, index) {
        return fn.call(this, toWrapped(self2, item), index, self2);
      };
    } else if (fn.length > 2) {
      wrappedFn = function(item, index) {
        return fn.call(this, item, index, self2);
      };
    }
  }
  const result = methodFn.call(arr, wrappedFn, thisArg);
  return needsWrap && wrappedRetFn ? wrappedRetFn(result) : result;
}
function reduce(self2, method, fn, args) {
  const arr = shallowReadArray(self2);
  let wrappedFn = fn;
  if (arr !== self2) {
    if (!/* @__PURE__ */ isShallow(self2)) {
      wrappedFn = function(acc, item, index) {
        return fn.call(this, acc, toWrapped(self2, item), index, self2);
      };
    } else if (fn.length > 3) {
      wrappedFn = function(acc, item, index) {
        return fn.call(this, acc, item, index, self2);
      };
    }
  }
  return arr[method](wrappedFn, ...args);
}
function searchProxy(self2, method, args) {
  const arr = /* @__PURE__ */ toRaw(self2);
  track(arr, "iterate", ARRAY_ITERATE_KEY);
  const res = arr[method](...args);
  if ((res === -1 || res === false) && /* @__PURE__ */ isProxy(args[0])) {
    args[0] = /* @__PURE__ */ toRaw(args[0]);
    return arr[method](...args);
  }
  return res;
}
function noTracking(self2, method, args = []) {
  pauseTracking();
  startBatch();
  const res = (/* @__PURE__ */ toRaw(self2))[method].apply(self2, args);
  endBatch();
  resetTracking();
  return res;
}
const isNonTrackableKeys = /* @__PURE__ */ makeMap(`__proto__,__v_isRef,__isVue`);
const builtInSymbols = new Set(
  /* @__PURE__ */ Object.getOwnPropertyNames(Symbol).filter((key) => key !== "arguments" && key !== "caller").map((key) => Symbol[key]).filter(isSymbol)
);
function hasOwnProperty(key) {
  if (!isSymbol(key)) key = String(key);
  const obj = /* @__PURE__ */ toRaw(this);
  track(obj, "has", key);
  return obj.hasOwnProperty(key);
}
class BaseReactiveHandler {
  constructor(_isReadonly = false, _isShallow = false) {
    this._isReadonly = _isReadonly;
    this._isShallow = _isShallow;
  }
  get(target, key, receiver) {
    if (key === "__v_skip") return target["__v_skip"];
    const isReadonly2 = this._isReadonly, isShallow2 = this._isShallow;
    if (key === "__v_isReactive") {
      return !isReadonly2;
    } else if (key === "__v_isReadonly") {
      return isReadonly2;
    } else if (key === "__v_isShallow") {
      return isShallow2;
    } else if (key === "__v_raw") {
      if (receiver === (isReadonly2 ? isShallow2 ? shallowReadonlyMap : readonlyMap : isShallow2 ? shallowReactiveMap : reactiveMap).get(target) || // receiver is not the reactive proxy, but has the same prototype
      // this means the receiver is a user proxy of the reactive proxy
      Object.getPrototypeOf(target) === Object.getPrototypeOf(receiver)) {
        return target;
      }
      return;
    }
    const targetIsArray = isArray(target);
    if (!isReadonly2) {
      let fn;
      if (targetIsArray && (fn = arrayInstrumentations[key])) {
        return fn;
      }
      if (key === "hasOwnProperty") {
        return hasOwnProperty;
      }
    }
    const res = Reflect.get(
      target,
      key,
      // if this is a proxy wrapping a ref, return methods using the raw ref
      // as receiver so that we don't have to call `toRaw` on the ref in all
      // its class methods
      /* @__PURE__ */ isRef(target) ? target : receiver
    );
    if (isSymbol(key) ? builtInSymbols.has(key) : isNonTrackableKeys(key)) {
      return res;
    }
    if (!isReadonly2) {
      track(target, "get", key);
    }
    if (isShallow2) {
      return res;
    }
    if (/* @__PURE__ */ isRef(res)) {
      const value2 = targetIsArray && isIntegerKey(key) ? res : res.value;
      return isReadonly2 && isObject(value2) ? /* @__PURE__ */ readonly(value2) : value2;
    }
    if (isObject(res)) {
      return isReadonly2 ? /* @__PURE__ */ readonly(res) : /* @__PURE__ */ reactive(res);
    }
    return res;
  }
}
class MutableReactiveHandler extends BaseReactiveHandler {
  constructor(isShallow2 = false) {
    super(false, isShallow2);
  }
  set(target, key, value2, receiver) {
    let oldValue = target[key];
    const isArrayWithIntegerKey = isArray(target) && isIntegerKey(key);
    if (!this._isShallow) {
      const isOldValueReadonly = /* @__PURE__ */ isReadonly(oldValue);
      if (!/* @__PURE__ */ isShallow(value2) && !/* @__PURE__ */ isReadonly(value2)) {
        oldValue = /* @__PURE__ */ toRaw(oldValue);
        value2 = /* @__PURE__ */ toRaw(value2);
      }
      if (!isArrayWithIntegerKey && /* @__PURE__ */ isRef(oldValue) && !/* @__PURE__ */ isRef(value2)) {
        if (isOldValueReadonly) {
          return true;
        } else {
          oldValue.value = value2;
          return true;
        }
      }
    }
    const hadKey = isArrayWithIntegerKey ? Number(key) < target.length : hasOwn(target, key);
    const result = Reflect.set(
      target,
      key,
      value2,
      /* @__PURE__ */ isRef(target) ? target : receiver
    );
    if (target === /* @__PURE__ */ toRaw(receiver)) {
      if (!hadKey) {
        trigger(target, "add", key, value2);
      } else if (hasChanged(value2, oldValue)) {
        trigger(target, "set", key, value2);
      }
    }
    return result;
  }
  deleteProperty(target, key) {
    const hadKey = hasOwn(target, key);
    target[key];
    const result = Reflect.deleteProperty(target, key);
    if (result && hadKey) {
      trigger(target, "delete", key, void 0);
    }
    return result;
  }
  has(target, key) {
    const result = Reflect.has(target, key);
    if (!isSymbol(key) || !builtInSymbols.has(key)) {
      track(target, "has", key);
    }
    return result;
  }
  ownKeys(target) {
    track(
      target,
      "iterate",
      isArray(target) ? "length" : ITERATE_KEY
    );
    return Reflect.ownKeys(target);
  }
}
class ReadonlyReactiveHandler extends BaseReactiveHandler {
  constructor(isShallow2 = false) {
    super(true, isShallow2);
  }
  set(target, key) {
    return true;
  }
  deleteProperty(target, key) {
    return true;
  }
}
const mutableHandlers = /* @__PURE__ */ new MutableReactiveHandler();
const readonlyHandlers = /* @__PURE__ */ new ReadonlyReactiveHandler();
const toShallow = (value2) => value2;
const getProto = (v2) => Reflect.getPrototypeOf(v2);
function createIterableMethod(method, isReadonly2, isShallow2) {
  return function(...args) {
    const target = this["__v_raw"];
    const rawTarget = /* @__PURE__ */ toRaw(target);
    const targetIsMap = isMap(rawTarget);
    const isPair = method === "entries" || method === Symbol.iterator && targetIsMap;
    const isKeyOnly = method === "keys" && targetIsMap;
    const innerIterator = target[method](...args);
    const wrap = isShallow2 ? toShallow : isReadonly2 ? toReadonly : toReactive;
    !isReadonly2 && track(
      rawTarget,
      "iterate",
      isKeyOnly ? MAP_KEY_ITERATE_KEY : ITERATE_KEY
    );
    return extend(
      // inheriting all iterator properties
      Object.create(innerIterator),
      {
        // iterator protocol
        next() {
          const { value: value2, done } = innerIterator.next();
          return done ? { value: value2, done } : {
            value: isPair ? [wrap(value2[0]), wrap(value2[1])] : wrap(value2),
            done
          };
        }
      }
    );
  };
}
function createReadonlyMethod(type) {
  return function(...args) {
    return type === "delete" ? false : type === "clear" ? void 0 : this;
  };
}
function createInstrumentations(readonly2, shallow) {
  const instrumentations = {
    get(key) {
      const target = this["__v_raw"];
      const rawTarget = /* @__PURE__ */ toRaw(target);
      const rawKey = /* @__PURE__ */ toRaw(key);
      if (!readonly2) {
        if (hasChanged(key, rawKey)) {
          track(rawTarget, "get", key);
        }
        track(rawTarget, "get", rawKey);
      }
      const { has } = getProto(rawTarget);
      const wrap = shallow ? toShallow : readonly2 ? toReadonly : toReactive;
      if (has.call(rawTarget, key)) {
        return wrap(target.get(key));
      } else if (has.call(rawTarget, rawKey)) {
        return wrap(target.get(rawKey));
      } else if (target !== rawTarget) {
        target.get(key);
      }
    },
    get size() {
      const target = this["__v_raw"];
      !readonly2 && track(/* @__PURE__ */ toRaw(target), "iterate", ITERATE_KEY);
      return target.size;
    },
    has(key) {
      const target = this["__v_raw"];
      const rawTarget = /* @__PURE__ */ toRaw(target);
      const rawKey = /* @__PURE__ */ toRaw(key);
      if (!readonly2) {
        if (hasChanged(key, rawKey)) {
          track(rawTarget, "has", key);
        }
        track(rawTarget, "has", rawKey);
      }
      return key === rawKey ? target.has(key) : target.has(key) || target.has(rawKey);
    },
    forEach(callback, thisArg) {
      const observed = this;
      const target = observed["__v_raw"];
      const rawTarget = /* @__PURE__ */ toRaw(target);
      const wrap = shallow ? toShallow : readonly2 ? toReadonly : toReactive;
      !readonly2 && track(rawTarget, "iterate", ITERATE_KEY);
      return target.forEach((value2, key) => {
        return callback.call(thisArg, wrap(value2), wrap(key), observed);
      });
    }
  };
  extend(
    instrumentations,
    readonly2 ? {
      add: createReadonlyMethod("add"),
      set: createReadonlyMethod("set"),
      delete: createReadonlyMethod("delete"),
      clear: createReadonlyMethod("clear")
    } : {
      add(value2) {
        if (!shallow && !/* @__PURE__ */ isShallow(value2) && !/* @__PURE__ */ isReadonly(value2)) {
          value2 = /* @__PURE__ */ toRaw(value2);
        }
        const target = /* @__PURE__ */ toRaw(this);
        const proto = getProto(target);
        const hadKey = proto.has.call(target, value2);
        if (!hadKey) {
          target.add(value2);
          trigger(target, "add", value2, value2);
        }
        return this;
      },
      set(key, value2) {
        if (!shallow && !/* @__PURE__ */ isShallow(value2) && !/* @__PURE__ */ isReadonly(value2)) {
          value2 = /* @__PURE__ */ toRaw(value2);
        }
        const target = /* @__PURE__ */ toRaw(this);
        const { has, get: get4 } = getProto(target);
        let hadKey = has.call(target, key);
        if (!hadKey) {
          key = /* @__PURE__ */ toRaw(key);
          hadKey = has.call(target, key);
        }
        const oldValue = get4.call(target, key);
        target.set(key, value2);
        if (!hadKey) {
          trigger(target, "add", key, value2);
        } else if (hasChanged(value2, oldValue)) {
          trigger(target, "set", key, value2);
        }
        return this;
      },
      delete(key) {
        const target = /* @__PURE__ */ toRaw(this);
        const { has, get: get4 } = getProto(target);
        let hadKey = has.call(target, key);
        if (!hadKey) {
          key = /* @__PURE__ */ toRaw(key);
          hadKey = has.call(target, key);
        }
        get4 ? get4.call(target, key) : void 0;
        const result = target.delete(key);
        if (hadKey) {
          trigger(target, "delete", key, void 0);
        }
        return result;
      },
      clear() {
        const target = /* @__PURE__ */ toRaw(this);
        const hadItems = target.size !== 0;
        const result = target.clear();
        if (hadItems) {
          trigger(
            target,
            "clear",
            void 0,
            void 0
          );
        }
        return result;
      }
    }
  );
  const iteratorMethods = [
    "keys",
    "values",
    "entries",
    Symbol.iterator
  ];
  iteratorMethods.forEach((method) => {
    instrumentations[method] = createIterableMethod(method, readonly2, shallow);
  });
  return instrumentations;
}
function createInstrumentationGetter(isReadonly2, shallow) {
  const instrumentations = createInstrumentations(isReadonly2, shallow);
  return (target, key, receiver) => {
    if (key === "__v_isReactive") {
      return !isReadonly2;
    } else if (key === "__v_isReadonly") {
      return isReadonly2;
    } else if (key === "__v_raw") {
      return target;
    }
    return Reflect.get(
      hasOwn(instrumentations, key) && key in target ? instrumentations : target,
      key,
      receiver
    );
  };
}
const mutableCollectionHandlers = {
  get: /* @__PURE__ */ createInstrumentationGetter(false, false)
};
const readonlyCollectionHandlers = {
  get: /* @__PURE__ */ createInstrumentationGetter(true, false)
};
const reactiveMap = /* @__PURE__ */ new WeakMap();
const shallowReactiveMap = /* @__PURE__ */ new WeakMap();
const readonlyMap = /* @__PURE__ */ new WeakMap();
const shallowReadonlyMap = /* @__PURE__ */ new WeakMap();
function targetTypeMap(rawType) {
  switch (rawType) {
    case "Object":
    case "Array":
      return 1;
    case "Map":
    case "Set":
    case "WeakMap":
    case "WeakSet":
      return 2;
    default:
      return 0;
  }
}
function getTargetType(value2) {
  return value2["__v_skip"] || !Object.isExtensible(value2) ? 0 : targetTypeMap(toRawType(value2));
}
// @__NO_SIDE_EFFECTS__
function reactive(target) {
  if (/* @__PURE__ */ isReadonly(target)) {
    return target;
  }
  return createReactiveObject(
    target,
    false,
    mutableHandlers,
    mutableCollectionHandlers,
    reactiveMap
  );
}
// @__NO_SIDE_EFFECTS__
function readonly(target) {
  return createReactiveObject(
    target,
    true,
    readonlyHandlers,
    readonlyCollectionHandlers,
    readonlyMap
  );
}
function createReactiveObject(target, isReadonly2, baseHandlers, collectionHandlers, proxyMap) {
  if (!isObject(target)) {
    return target;
  }
  if (target["__v_raw"] && !(isReadonly2 && target["__v_isReactive"])) {
    return target;
  }
  const targetType = getTargetType(target);
  if (targetType === 0) {
    return target;
  }
  const existingProxy = proxyMap.get(target);
  if (existingProxy) {
    return existingProxy;
  }
  const proxy2 = new Proxy(
    target,
    targetType === 2 ? collectionHandlers : baseHandlers
  );
  proxyMap.set(target, proxy2);
  return proxy2;
}
// @__NO_SIDE_EFFECTS__
function isReactive(value2) {
  if (/* @__PURE__ */ isReadonly(value2)) {
    return /* @__PURE__ */ isReactive(value2["__v_raw"]);
  }
  return !!(value2 && value2["__v_isReactive"]);
}
// @__NO_SIDE_EFFECTS__
function isReadonly(value2) {
  return !!(value2 && value2["__v_isReadonly"]);
}
// @__NO_SIDE_EFFECTS__
function isShallow(value2) {
  return !!(value2 && value2["__v_isShallow"]);
}
// @__NO_SIDE_EFFECTS__
function isProxy(value2) {
  return value2 ? !!value2["__v_raw"] : false;
}
// @__NO_SIDE_EFFECTS__
function toRaw(observed) {
  const raw2 = observed && observed["__v_raw"];
  return raw2 ? /* @__PURE__ */ toRaw(raw2) : observed;
}
const toReactive = (value2) => isObject(value2) ? /* @__PURE__ */ reactive(value2) : value2;
const toReadonly = (value2) => isObject(value2) ? /* @__PURE__ */ readonly(value2) : value2;
// @__NO_SIDE_EFFECTS__
function isRef(r2) {
  return r2 ? r2["__v_isRef"] === true : false;
}
// @__NO_SIDE_EFFECTS__
function shallowRef(value2) {
  return createRef(value2, true);
}
function createRef(rawValue, shallow) {
  if (/* @__PURE__ */ isRef(rawValue)) {
    return rawValue;
  }
  return new RefImpl(rawValue, shallow);
}
class RefImpl {
  constructor(value2, isShallow2) {
    this.dep = new Dep();
    this["__v_isRef"] = true;
    this["__v_isShallow"] = false;
    this._rawValue = isShallow2 ? value2 : /* @__PURE__ */ toRaw(value2);
    this._value = isShallow2 ? value2 : toReactive(value2);
    this["__v_isShallow"] = isShallow2;
  }
  get value() {
    {
      this.dep.track();
    }
    return this._value;
  }
  set value(newValue) {
    const oldValue = this._rawValue;
    const useDirectValue = this["__v_isShallow"] || /* @__PURE__ */ isShallow(newValue) || /* @__PURE__ */ isReadonly(newValue);
    newValue = useDirectValue ? newValue : /* @__PURE__ */ toRaw(newValue);
    if (hasChanged(newValue, oldValue)) {
      this._rawValue = newValue;
      this._value = useDirectValue ? newValue : toReactive(newValue);
      {
        this.dep.trigger();
      }
    }
  }
}
class ComputedRefImpl {
  constructor(fn, setter, isSSR) {
    this.fn = fn;
    this.setter = setter;
    this._value = void 0;
    this.dep = new Dep(this);
    this.__v_isRef = true;
    this.deps = void 0;
    this.depsTail = void 0;
    this.flags = 16;
    this.globalVersion = globalVersion - 1;
    this.next = void 0;
    this.effect = this;
    this["__v_isReadonly"] = !setter;
    this.isSSR = isSSR;
  }
  /**
   * @internal
   */
  notify() {
    this.flags |= 16;
    if (!(this.flags & 8) && // avoid infinite self recursion
    activeSub !== this) {
      batch(this, true);
      return true;
    }
  }
  get value() {
    const link2 = this.dep.track();
    refreshComputed(this);
    if (link2) {
      link2.version = this.dep.version;
    }
    return this._value;
  }
  set value(newValue) {
    if (this.setter) {
      this.setter(newValue);
    }
  }
}
// @__NO_SIDE_EFFECTS__
function computed$1(getterOrOptions, debugOptions, isSSR = false) {
  let getter;
  let setter;
  if (isFunction(getterOrOptions)) {
    getter = getterOrOptions;
  } else {
    getter = getterOrOptions.get;
    setter = getterOrOptions.set;
  }
  const cRef = new ComputedRefImpl(getter, setter, isSSR);
  return cRef;
}
class NotReadyError extends Error {
  constructor(e2) {
    super();
    __publicField(this, "source");
    this.source = e2;
  }
}
class StatusError extends Error {
  constructor(e2, t2) {
    super(t2 instanceof Error ? t2.message : String(t2), { cause: t2 });
    __publicField(this, "source");
    this.source = e2;
  }
}
const REACTIVE_NONE = 0;
const REACTIVE_CHECK = 1 << 0;
const REACTIVE_DIRTY = 1 << 1;
const REACTIVE_RECOMPUTING_DEPS = 1 << 2;
const REACTIVE_IN_HEAP = 1 << 3;
const REACTIVE_IN_HEAP_HEIGHT = 1 << 4;
const REACTIVE_ZOMBIE = 1 << 5;
const REACTIVE_DISPOSED = 1 << 6;
const REACTIVE_OPTIMISTIC_DIRTY = 1 << 7;
const STATUS_PENDING = 1 << 0;
const STATUS_ERROR = 1 << 1;
const STATUS_UNINITIALIZED = 1 << 2;
const EFFECT_RENDER = 1;
const EFFECT_USER = 2;
const EFFECT_TRACKED = 3;
const NOT_PENDING = {};
const defaultContext = {};
function actualInsertIntoHeap(e2, t2) {
  var _a, _b, _c;
  const n2 = (((_a = e2.i) == null ? void 0 : _a.t) ? (_b = e2.i.u) == null ? void 0 : _b.o : (_c = e2.i) == null ? void 0 : _c.o) ?? -1;
  if (n2 >= e2.o) e2.o = n2 + 1;
  const i2 = e2.o;
  const r2 = t2.l[i2];
  if (r2 === void 0) t2.l[i2] = e2;
  else {
    const t3 = r2.T;
    t3.R = e2;
    e2.T = t3;
    r2.T = e2;
  }
  if (i2 > t2.O) t2.O = i2;
}
function insertIntoHeap(e2, t2) {
  let n2 = e2.S;
  if (n2 & (REACTIVE_IN_HEAP | REACTIVE_RECOMPUTING_DEPS)) return;
  if (n2 & REACTIVE_CHECK) {
    e2.S = n2 & -4 | REACTIVE_DIRTY | REACTIVE_IN_HEAP;
  } else e2.S = n2 | REACTIVE_IN_HEAP;
  if (!(n2 & REACTIVE_IN_HEAP_HEIGHT)) actualInsertIntoHeap(e2, t2);
}
function insertIntoHeapHeight(e2, t2) {
  let n2 = e2.S;
  if (n2 & (REACTIVE_IN_HEAP | REACTIVE_RECOMPUTING_DEPS | REACTIVE_IN_HEAP_HEIGHT)) return;
  e2.S = n2 | REACTIVE_IN_HEAP_HEIGHT;
  actualInsertIntoHeap(e2, t2);
}
function deleteFromHeap(e2, t2) {
  const n2 = e2.S;
  if (!(n2 & (REACTIVE_IN_HEAP | REACTIVE_IN_HEAP_HEIGHT))) return;
  e2.S = n2 & -25;
  const i2 = e2.o;
  if (e2.T === e2) t2.l[i2] = void 0;
  else {
    const n3 = e2.R;
    const r2 = t2.l[i2];
    const o2 = n3 ?? r2;
    if (e2 === r2) t2.l[i2] = n3;
    else e2.T.R = n3;
    o2.T = e2.T;
  }
  e2.T = e2;
  e2.R = void 0;
}
function markHeap(e2) {
  if (e2._) return;
  e2._ = true;
  for (let t2 = 0; t2 <= e2.O; t2++) {
    for (let n2 = e2.l[t2]; n2 !== void 0; n2 = n2.R) {
      if (n2.S & REACTIVE_IN_HEAP) markNode(n2);
    }
  }
}
function markNode(e2, t2 = REACTIVE_DIRTY) {
  const n2 = e2.S;
  if ((n2 & (REACTIVE_CHECK | REACTIVE_DIRTY)) >= t2) return;
  e2.S = n2 & -4 | t2;
  for (let t3 = e2.I; t3 !== null; t3 = t3.p) {
    markNode(t3.h, REACTIVE_CHECK);
  }
  if (e2.A !== null) {
    for (let t3 = e2.A; t3 !== null; t3 = t3.P) {
      for (let e3 = t3.I; e3 !== null; e3 = e3.p) {
        markNode(e3.h, REACTIVE_CHECK);
      }
    }
  }
}
function runHeap(e2, t2) {
  e2._ = false;
  for (e2.C = 0; e2.C <= e2.O; e2.C++) {
    let n2 = e2.l[e2.C];
    while (n2 !== void 0) {
      if (n2.S & REACTIVE_IN_HEAP) t2(n2);
      else adjustHeight(n2, e2);
      n2 = e2.l[e2.C];
    }
  }
  e2.O = 0;
}
function adjustHeight(e2, t2) {
  deleteFromHeap(e2, t2);
  let n2 = e2.o;
  for (let t3 = e2.N; t3; t3 = t3.D) {
    const e3 = t3.V;
    const i2 = e3.m || e3;
    if (i2.L && i2.o >= n2) n2 = i2.o + 1;
  }
  if (e2.o !== n2) {
    e2.o = n2;
    for (let n3 = e2.I; n3 !== null; n3 = n3.p) {
      insertIntoHeapHeight(n3.h, t2);
    }
  }
}
const transitions = /* @__PURE__ */ new Set();
const dirtyQueue = { l: new Array(2e3).fill(void 0), _: false, C: 0, O: 0 };
const zombieQueue = { l: new Array(2e3).fill(void 0), _: false, C: 0, O: 0 };
let clock = 0;
let activeTransition = null;
let scheduled = false;
function runLaneEffects(e2) {
  for (const t2 of activeLanes) {
    if (t2.k || t2.U.size > 0) continue;
    const n2 = t2.W[e2 - 1];
    if (n2.length) {
      t2.W[e2 - 1] = [];
      runQueue(n2, e2);
    }
  }
}
function schedule() {
  if (scheduled) return;
  scheduled = true;
  if (!globalQueue.M) queueMicrotask(flush);
}
class Queue {
  constructor() {
    __publicField(this, "i", null);
    __publicField(this, "F", [[], []]);
    __publicField(this, "G", []);
    __publicField(this, "created", clock);
  }
  addChild(e2) {
    this.G.push(e2);
    e2.i = this;
  }
  removeChild(e2) {
    const t2 = this.G.indexOf(e2);
    if (t2 >= 0) {
      this.G.splice(t2, 1);
      e2.i = null;
    }
  }
  notify(e2, t2, n2, i2) {
    if (this.i) return this.i.notify(e2, t2, n2, i2);
    return false;
  }
  run(e2) {
    var _a, _b;
    if (this.F[e2 - 1].length) {
      const t2 = this.F[e2 - 1];
      this.F[e2 - 1] = [];
      runQueue(t2, e2);
    }
    for (let t2 = 0; t2 < this.G.length; t2++) (_b = (_a = this.G[t2]).run) == null ? void 0 : _b.call(_a, e2);
  }
  enqueue(e2, t2) {
    if (e2) {
      if (currentOptimisticLane) {
        const n2 = findLane(currentOptimisticLane);
        n2.W[e2 - 1].push(t2);
      } else {
        this.F[e2 - 1].push(t2);
      }
    }
    schedule();
  }
  stashQueues(e2) {
    e2.F[0].push(...this.F[0]);
    e2.F[1].push(...this.F[1]);
    this.F = [[], []];
    for (let t2 = 0; t2 < this.G.length; t2++) {
      let n2 = this.G[t2];
      let i2 = e2.G[t2];
      if (!i2) {
        i2 = { F: [[], []], G: [] };
        e2.G[t2] = i2;
      }
      n2.stashQueues(i2);
    }
  }
  restoreQueues(e2) {
    this.F[0].push(...e2.F[0]);
    this.F[1].push(...e2.F[1]);
    for (let t2 = 0; t2 < e2.G.length; t2++) {
      const n2 = e2.G[t2];
      let i2 = this.G[t2];
      if (i2) i2.restoreQueues(n2);
    }
  }
}
const _GlobalQueue = class _GlobalQueue extends Queue {
  constructor() {
    super(...arguments);
    __publicField(this, "M", false);
    __publicField(this, "$", []);
    __publicField(this, "H", []);
    __publicField(this, "j", /* @__PURE__ */ new Set());
  }
  flush() {
    if (this.M) return;
    this.M = true;
    try {
      runHeap(dirtyQueue, _GlobalQueue.K);
      if (activeTransition) {
        const e2 = transitionComplete(activeTransition);
        if (!e2) {
          let e3 = activeTransition;
          runHeap(zombieQueue, _GlobalQueue.K);
          this.$ = [];
          this.H = [];
          this.j = /* @__PURE__ */ new Set();
          runLaneEffects(EFFECT_RENDER);
          runLaneEffects(EFFECT_USER);
          this.stashQueues(activeTransition.X);
          clock++;
          scheduled = dirtyQueue.O >= dirtyQueue.C;
          reassignPendingTransition(activeTransition.$);
          activeTransition = null;
          finalizePureQueue(null, true);
          return;
        }
        this.$ !== activeTransition.$ && this.$.push(...activeTransition.$);
        this.restoreQueues(activeTransition.X);
        transitions.delete(activeTransition);
        const t2 = activeTransition;
        activeTransition = null;
        reassignPendingTransition(this.$);
        finalizePureQueue(t2);
      } else {
        if (transitions.size) runHeap(zombieQueue, _GlobalQueue.K);
        finalizePureQueue();
      }
      clock++;
      scheduled = dirtyQueue.O >= dirtyQueue.C;
      runLaneEffects(EFFECT_RENDER);
      this.run(EFFECT_RENDER);
      runLaneEffects(EFFECT_USER);
      this.run(EFFECT_USER);
    } finally {
      this.M = false;
    }
  }
  notify(e2, t2, n2, i2) {
    if (t2 & STATUS_PENDING) {
      if (n2 & STATUS_PENDING) {
        const t3 = i2 !== void 0 ? i2 : e2.q;
        if (activeTransition && t3 && !activeTransition.Z.includes(t3.source)) {
          activeTransition.Z.push(t3.source);
          schedule();
        }
      }
      return true;
    }
    return false;
  }
  initTransition(e2) {
    if (e2) e2 = currentTransition(e2);
    if (e2 && e2 === activeTransition) return;
    if (!e2 && activeTransition && activeTransition.J === clock) return;
    if (!activeTransition) {
      activeTransition = e2 ?? {
        J: clock,
        $: [],
        Z: [],
        H: [],
        j: /* @__PURE__ */ new Set(),
        ee: [],
        X: { F: [[], []], G: [] },
        te: false
      };
    } else if (e2) {
      const t2 = activeTransition;
      t2.te = e2;
      e2.ee.push(...t2.ee);
      for (const n2 of activeLanes) {
        if (n2.ne === t2) n2.ne = e2;
      }
      e2.H.push(...t2.H);
      for (const n2 of t2.j) {
        e2.j.add(n2);
      }
      transitions.delete(t2);
      activeTransition = e2;
    }
    transitions.add(activeTransition);
    activeTransition.J = clock;
    for (let e3 = 0; e3 < this.$.length; e3++) {
      const t2 = this.$[e3];
      t2.ne = activeTransition;
      activeTransition.$.push(t2);
    }
    this.$ = activeTransition.$;
    for (let e3 = 0; e3 < this.H.length; e3++) {
      const t2 = this.H[e3];
      t2.ne = activeTransition;
      activeTransition.H.push(t2);
    }
    this.H = activeTransition.H;
    for (const e3 of activeLanes) {
      if (!e3.ne) e3.ne = activeTransition;
    }
    for (const e3 of this.j) activeTransition.j.add(e3);
    this.j = activeTransition.j;
  }
};
__publicField(_GlobalQueue, "K");
__publicField(_GlobalQueue, "Y");
__publicField(_GlobalQueue, "B", null);
let GlobalQueue = _GlobalQueue;
function insertSubs(e2, t2 = false) {
  const n2 = e2.ie || currentOptimisticLane;
  for (let i2 = e2.I; i2 !== null; i2 = i2.p) {
    if (t2 && n2) {
      i2.h.S |= REACTIVE_OPTIMISTIC_DIRTY;
      assignOrMergeLane(i2.h, n2);
    } else if (t2) {
      i2.h.S |= REACTIVE_OPTIMISTIC_DIRTY;
      i2.h.ie = void 0;
    }
    const e3 = i2.h;
    if (e3.re === EFFECT_TRACKED) {
      if (!e3.oe) {
        e3.oe = true;
        e3.se.enqueue(EFFECT_USER, e3.ue);
      }
      continue;
    }
    const r2 = i2.h.S & REACTIVE_ZOMBIE ? zombieQueue : dirtyQueue;
    if (r2.C > i2.h.o) r2.C = i2.h.o;
    insertIntoHeap(i2.h, r2);
  }
}
function finalizePureQueue(e2 = null, t2 = false) {
  let n2 = !t2;
  if (!t2) checkBoundaryChildren(globalQueue);
  if (dirtyQueue.O >= dirtyQueue.C) runHeap(dirtyQueue, GlobalQueue.K);
  if (n2) {
    const t3 = globalQueue.$;
    for (let e3 = 0; e3 < t3.length; e3++) {
      const n4 = t3[e3];
      if (n4.ce !== NOT_PENDING) {
        n4.le = n4.ce;
        n4.ce = NOT_PENDING;
        if (n4.re && n4.re !== EFFECT_TRACKED) n4.oe = true;
      }
      n4.ae &= ~STATUS_UNINITIALIZED;
      if (n4.L) GlobalQueue.Y(n4, false, true);
    }
    t3.length = 0;
    const n3 = e2 ? e2.H : globalQueue.H;
    for (let e3 = 0; e3 < n3.length; e3++) {
      const t4 = n3[e3];
      const i3 = t4.ce;
      t4.ie = void 0;
      if (i3 !== NOT_PENDING && t4.le !== i3) {
        t4.le = i3;
        insertSubs(t4, true);
      }
      t4.ce = NOT_PENDING;
      t4.ne = null;
    }
    n3.length = 0;
    const i2 = e2 ? e2.j : globalQueue.j;
    if (GlobalQueue.B && i2.size) {
      for (const e3 of i2) {
        GlobalQueue.B(e3);
      }
      i2.clear();
      schedule();
    }
    for (const t4 of activeLanes) {
      const n4 = e2 ? t4.ne === e2 : !t4.ne;
      if (!n4) continue;
      if (!t4.k) {
        if (t4.W[0].length) runQueue(t4.W[0], EFFECT_RENDER);
        if (t4.W[1].length) runQueue(t4.W[1], EFFECT_USER);
      }
      if (t4.fe.ie === t4) t4.fe.ie = void 0;
      t4.U.clear();
      t4.W[0].length = 0;
      t4.W[1].length = 0;
      activeLanes.delete(t4);
      signalLanes.delete(t4.fe);
    }
  }
}
function checkBoundaryChildren(e2) {
  var _a;
  for (const t2 of e2.G) {
    (_a = t2.checkSources) == null ? void 0 : _a.call(t2);
    checkBoundaryChildren(t2);
  }
}
function reassignPendingTransition(e2) {
  for (let t2 = 0; t2 < e2.length; t2++) {
    e2[t2].ne = activeTransition;
  }
}
const globalQueue = new GlobalQueue();
function flush() {
  while (scheduled) {
    globalQueue.flush();
  }
}
function runQueue(e2, t2) {
  for (let n2 = 0; n2 < e2.length; n2++) e2[n2](t2);
}
function transitionComplete(e2) {
  var _a;
  if (e2.te) return true;
  if (e2.ee.length) return false;
  let t2 = true;
  for (let n2 = 0; n2 < e2.Z.length; n2++) {
    const i2 = e2.Z[n2];
    if (i2.ae & STATUS_PENDING && ((_a = i2.q) == null ? void 0 : _a.source) === i2) {
      t2 = false;
      break;
    }
  }
  t2 && (e2.te = true);
  return t2;
}
function currentTransition(e2) {
  while (e2.te && typeof e2.te === "object") e2 = e2.te;
  return e2;
}
function runInTransition(e2, t2) {
  const n2 = activeTransition;
  try {
    activeTransition = currentTransition(e2);
    return t2();
  } finally {
    activeTransition = n2;
  }
}
const signalLanes = /* @__PURE__ */ new WeakMap();
const activeLanes = /* @__PURE__ */ new Set();
function getOrCreateLane(e2) {
  let t2 = signalLanes.get(e2);
  if (t2) {
    return findLane(t2);
  }
  const n2 = e2.Ee;
  const i2 = (n2 == null ? void 0 : n2.ie) ? findLane(n2.ie) : null;
  t2 = { fe: e2, U: /* @__PURE__ */ new Set(), W: [[], []], k: null, ne: activeTransition, Te: i2 };
  signalLanes.set(e2, t2);
  activeLanes.add(t2);
  e2.de = e2.Re || 0;
  return t2;
}
function findLane(e2) {
  while (e2.k) e2 = e2.k;
  return e2;
}
function mergeLanes(e2, t2) {
  e2 = findLane(e2);
  t2 = findLane(t2);
  if (e2 === t2) return e2;
  t2.k = e2;
  for (const n2 of t2.U) e2.U.add(n2);
  e2.W[0].push(...t2.W[0]);
  e2.W[1].push(...t2.W[1]);
  return e2;
}
function resolveLane(e2) {
  const t2 = e2.ie;
  if (!t2) return void 0;
  const n2 = findLane(t2);
  if (activeLanes.has(n2)) return n2;
  e2.ie = void 0;
  return void 0;
}
function hasActiveOverride(e2) {
  return !!(e2.Oe && e2.ce !== NOT_PENDING);
}
function assignOrMergeLane(e2, t2) {
  const n2 = findLane(t2);
  const i2 = e2.ie;
  if (i2) {
    if (i2.k) {
      e2.ie = t2;
      return;
    }
    const r2 = findLane(i2);
    if (activeLanes.has(r2)) {
      if (r2 !== n2 && !hasActiveOverride(e2)) {
        if (n2.Te && findLane(n2.Te) === r2) {
          e2.ie = t2;
        } else if (r2.Te && findLane(r2.Te) === n2) ;
        else mergeLanes(n2, r2);
      }
      return;
    }
  }
  e2.ie = t2;
}
function handleAsync(e2, t2, n2) {
  const i2 = typeof t2 === "object" && t2 !== null;
  const r2 = i2 && untrack(() => t2[Symbol.asyncIterator]);
  const o2 = !r2 && i2 && untrack(() => typeof t2.then === "function");
  if (!o2 && !r2) {
    e2.Se = null;
    return t2;
  }
  e2.Se = t2;
  let s2;
  const handleError2 = (n3) => {
    if (e2.Se !== t2) return;
    globalQueue.initTransition(e2.ne);
    notifyStatus(e2, n3 instanceof NotReadyError ? STATUS_PENDING : STATUS_ERROR, n3);
    e2.J = clock;
  };
  const asyncWrite = (i3, r3) => {
    if (e2.Se !== t2) return;
    if (e2.S & (REACTIVE_DIRTY | REACTIVE_OPTIMISTIC_DIRTY)) return;
    globalQueue.initTransition(e2.ne);
    clearStatus(e2);
    const o3 = resolveLane(e2);
    if (o3) o3.U.delete(e2);
    if (e2.Oe) {
      const t3 = e2.ce !== NOT_PENDING;
      if (e2.L) e2.ce = i3;
      if (!t3) {
        e2.le = i3;
        insertSubs(e2);
      }
      e2.J = clock;
    } else if (o3) {
      const t3 = e2.le;
      const n3 = e2._e;
      if (!n3 || !n3(i3, t3)) {
        e2.le = i3;
        e2.J = clock;
        if (e2.Ie) {
          setSignal(e2.Ie, i3);
        }
        insertSubs(e2, true);
      }
    } else {
      setSignal(e2, () => i3);
    }
    schedule();
    flush();
    r3 == null ? void 0 : r3();
  };
  if (o2) {
    let n3 = false, i3 = true;
    t2.then(
      (e3) => {
        if (i3) {
          s2 = e3;
          n3 = true;
        } else asyncWrite(e3);
      },
      (e3) => {
        if (!i3) handleError2(e3);
      }
    );
    i3 = false;
    if (!n3) {
      globalQueue.initTransition(e2.ne);
      throw new NotReadyError(context);
    }
  }
  if (r2) {
    const n3 = t2[Symbol.asyncIterator]();
    let i3 = false;
    const iterate = () => {
      let e3, t3 = false, r4 = true;
      n3.next().then(
        (n4) => {
          if (r4) {
            e3 = n4;
            t3 = true;
          } else if (!n4.done) asyncWrite(n4.value, iterate);
        },
        (e4) => {
          if (!r4) handleError2(e4);
        }
      );
      r4 = false;
      if (t3 && !e3.done) {
        s2 = e3.value;
        i3 = true;
        return iterate();
      }
      return t3 && e3.done;
    };
    const r3 = iterate();
    if (!i3 && !r3) {
      globalQueue.initTransition(e2.ne);
      throw new NotReadyError(context);
    }
  }
  return s2;
}
function clearStatus(e2) {
  var _a;
  e2.ae = e2.ae & STATUS_UNINITIALIZED;
  e2.q = null;
  updatePendingSignal(e2);
  (_a = e2.pe) == null ? void 0 : _a.call(e2);
}
function notifyStatus(e2, t2, n2, i2, r2) {
  if (t2 === STATUS_ERROR && !(n2 instanceof StatusError) && !(n2 instanceof NotReadyError))
    n2 = new StatusError(e2, n2);
  const o2 = n2 instanceof NotReadyError && n2.source === e2;
  const s2 = t2 === STATUS_PENDING && e2.Oe && !o2;
  const u2 = s2 && hasActiveOverride(e2);
  if (!i2) {
    e2.ae = t2 | (t2 !== STATUS_ERROR ? e2.ae & STATUS_UNINITIALIZED : 0);
    e2.q = n2;
    updatePendingSignal(e2);
  }
  if (r2 && !i2) {
    assignOrMergeLane(e2, r2);
  }
  if (u2 && activeTransition && n2 instanceof NotReadyError) {
    const e3 = n2.source;
    if (!activeTransition.Z.includes(e3)) {
      activeTransition.Z.push(e3);
    }
  }
  const c2 = i2 || u2;
  const l2 = i2 || s2 ? void 0 : r2;
  if (e2.pe) {
    if (c2) {
      e2.pe(t2, n2);
    } else {
      e2.pe();
    }
    return;
  }
  for (let i3 = e2.I; i3 !== null; i3 = i3.p) {
    i3.h.J = clock;
    if (i3.h.q !== n2) {
      !i3.h.ne && globalQueue.$.push(i3.h);
      notifyStatus(i3.h, t2, n2, c2, l2);
    }
  }
  for (let i3 = e2.A; i3 !== null; i3 = i3.P) {
    for (let e3 = i3.I; e3 !== null; e3 = e3.p) {
      e3.h.J = clock;
      if (e3.h.q !== n2) {
        !e3.h.ne && globalQueue.$.push(e3.h);
        notifyStatus(e3.h, t2, n2, c2, l2);
      }
    }
  }
}
function effect2(e2, t2, n2, i2, r2) {
  let o2 = false;
  const s2 = computed((r2 == null ? void 0 : r2.render) ? (t3) => staleValues(() => e2(t3)) : e2, i2, {
    ...r2,
    equals: () => {
      s2.oe = !s2.q;
      if (o2) s2.se.enqueue(s2.re, runEffect.bind(s2));
      return false;
    },
    lazy: true
  });
  s2.he = i2;
  s2.Ae = t2;
  s2.ge = n2;
  s2.Pe = void 0;
  s2.re = (r2 == null ? void 0 : r2.render) ? EFFECT_RENDER : EFFECT_USER;
  s2.pe = (e3, t3) => {
    const n3 = e3 !== void 0 ? e3 : s2.ae;
    const i3 = t3 !== void 0 ? t3 : s2.q;
    if (n3 & STATUS_ERROR) {
      let e4 = i3;
      s2.se.notify(s2, STATUS_PENDING, 0);
      if (s2.re === EFFECT_USER) {
        try {
          return s2.ge ? s2.ge(e4, () => {
            var _a;
            (_a = s2.Pe) == null ? void 0 : _a.call(s2);
            s2.Pe = void 0;
          }) : console.error(e4);
        } catch (t4) {
          e4 = t4;
        }
      }
      if (!s2.se.notify(s2, STATUS_ERROR, STATUS_ERROR)) throw e4;
    } else if (s2.re === EFFECT_RENDER) s2.se.notify(s2, STATUS_PENDING | STATUS_ERROR, n3, i3);
  };
  recompute(s2, true);
  !(r2 == null ? void 0 : r2.defer) && (s2.re === EFFECT_USER ? s2.se.enqueue(s2.re, runEffect.bind(s2)) : runEffect.call(s2));
  o2 = true;
  onCleanup(() => {
    var _a;
    return (_a = s2.Pe) == null ? void 0 : _a.call(s2);
  });
}
function runEffect() {
  var _a;
  if (!this.oe || this.S & REACTIVE_DISPOSED) return;
  (_a = this.Pe) == null ? void 0 : _a.call(this);
  this.Pe = void 0;
  try {
    this.Pe = this.Ae(this.le, this.he);
  } catch (e2) {
    if (!this.se.notify(this, STATUS_ERROR, STATUS_ERROR)) throw e2;
  } finally {
    this.he = this.le;
    this.oe = false;
  }
}
function markDisposal(e2) {
  let t2 = e2.Ce;
  while (t2) {
    t2.S |= REACTIVE_ZOMBIE;
    if (t2.S & REACTIVE_IN_HEAP) {
      deleteFromHeap(t2, dirtyQueue);
      insertIntoHeap(t2, zombieQueue);
    }
    markDisposal(t2);
    t2 = t2.Ne;
  }
}
function disposeChildren(e2, t2 = false, n2) {
  if (e2.S & REACTIVE_DISPOSED) return;
  if (t2) e2.S = REACTIVE_DISPOSED;
  let i2 = n2 ? e2.De : e2.Ce;
  while (i2) {
    const e3 = i2.Ne;
    if (i2.N) {
      const e4 = i2;
      deleteFromHeap(e4, e4.S & REACTIVE_ZOMBIE ? zombieQueue : dirtyQueue);
      let t3 = e4.N;
      do {
        t3 = unlinkSubs(t3);
      } while (t3 !== null);
      e4.N = null;
      e4.ye = null;
    }
    disposeChildren(i2, true);
    i2 = e3;
  }
  if (n2) {
    e2.De = null;
  } else {
    e2.Ce = null;
    e2.Ne = null;
    e2.ve = 0;
  }
  runDisposal(e2, n2);
}
function runDisposal(e2, t2) {
  let n2 = t2 ? e2.we : e2.be;
  if (!n2) return;
  if (Array.isArray(n2)) {
    for (let e3 = 0; e3 < n2.length; e3++) {
      const t3 = n2[e3];
      t3.call(t3);
    }
  } else {
    n2.call(n2);
  }
  t2 ? e2.we = null : e2.be = null;
}
function getNextChildId(e2) {
  if (e2.id != null) return formatId(e2.id, e2.ve++);
  throw new Error("Cannot get child id from owner without an id");
}
function formatId(e2, t2) {
  const n2 = t2.toString(36), i2 = n2.length - 1;
  return e2 + (i2 ? String.fromCharCode(64 + i2) : "") + n2;
}
function onCleanup(e2) {
  if (!context) return e2;
  if (!context.be) context.be = e2;
  else if (Array.isArray(context.be)) context.be.push(e2);
  else context.be = [context.be, e2];
  return e2;
}
function createOwner(e2) {
  const t2 = context;
  const n2 = {
    id: (t2 == null ? void 0 : t2.id) != null ? getNextChildId(t2) : void 0,
    t: true,
    u: (t2 == null ? void 0 : t2.t) ? t2.u : t2,
    Ce: null,
    Ne: null,
    be: null,
    se: (t2 == null ? void 0 : t2.se) ?? globalQueue,
    Ve: (t2 == null ? void 0 : t2.Ve) || defaultContext,
    ve: 0,
    we: null,
    De: null,
    i: t2,
    dispose(e3 = true) {
      disposeChildren(n2, e3);
    }
  };
  if (t2) {
    const e3 = t2.Ce;
    if (e3 === null) {
      t2.Ce = n2;
    } else {
      n2.Ne = e3;
      t2.Ce = n2;
    }
  }
  return n2;
}
function createRoot(e2, t2) {
  const n2 = createOwner();
  return runWithOwner(n2, () => e2(n2.dispose));
}
function unlinkSubs(e2) {
  var _a;
  const t2 = e2.V;
  const n2 = e2.D;
  const i2 = e2.p;
  const r2 = e2.me;
  if (i2 !== null) i2.me = r2;
  else t2.Le = r2;
  if (r2 !== null) r2.p = i2;
  else {
    t2.I = i2;
    if (i2 === null) {
      (_a = t2.ke) == null ? void 0 : _a.call(t2);
      t2.L && !t2.Ue && unobserved(t2);
    }
  }
  return n2;
}
function unobserved(e2) {
  deleteFromHeap(e2, e2.S & REACTIVE_ZOMBIE ? zombieQueue : dirtyQueue);
  let t2 = e2.N;
  while (t2 !== null) {
    t2 = unlinkSubs(t2);
  }
  e2.N = null;
  disposeChildren(e2, true);
}
function link(e2, t2) {
  const n2 = t2.ye;
  if (n2 !== null && n2.V === e2) return;
  let i2 = null;
  const r2 = t2.S & REACTIVE_RECOMPUTING_DEPS;
  if (r2) {
    i2 = n2 !== null ? n2.D : t2.N;
    if (i2 !== null && i2.V === e2) {
      t2.ye = i2;
      return;
    }
  }
  const o2 = e2.Le;
  if (o2 !== null && o2.h === t2 && (!r2 || isValidLink(o2, t2))) return;
  const s2 = t2.ye = e2.Le = { V: e2, h: t2, D: i2, me: o2, p: null };
  if (n2 !== null) n2.D = s2;
  else t2.N = s2;
  if (o2 !== null) o2.p = s2;
  else e2.I = s2;
}
function isValidLink(e2, t2) {
  const n2 = t2.ye;
  if (n2 !== null) {
    let i2 = t2.N;
    do {
      if (i2 === e2) return true;
      if (i2 === n2) break;
      i2 = i2.D;
    } while (i2 !== null);
  }
  return false;
}
GlobalQueue.K = recompute;
GlobalQueue.Y = disposeChildren;
let tracking = false;
let stale = false;
let context = null;
let currentOptimisticLane = null;
function recompute(e2, t2 = false) {
  const n2 = e2.re;
  if (!t2) {
    if (e2.ne && (!n2 || activeTransition) && activeTransition !== e2.ne)
      globalQueue.initTransition(e2.ne);
    deleteFromHeap(e2, e2.S & REACTIVE_ZOMBIE ? zombieQueue : dirtyQueue);
    if (e2.ne || n2 === EFFECT_TRACKED) disposeChildren(e2);
    else {
      markDisposal(e2);
      e2.we = e2.be;
      e2.De = e2.Ce;
      e2.be = null;
      e2.Ce = null;
      e2.ve = 0;
    }
  }
  const i2 = !!(e2.S & REACTIVE_OPTIMISTIC_DIRTY);
  const r2 = hasActiveOverride(e2);
  const o2 = !!(e2.ae & STATUS_PENDING);
  const s2 = context;
  context = e2;
  e2.ye = null;
  e2.S = REACTIVE_RECOMPUTING_DEPS;
  e2.J = clock;
  let u2 = e2.ce === NOT_PENDING ? e2.le : e2.ce;
  let c2 = e2.o;
  let l2 = tracking;
  let a2 = currentOptimisticLane;
  tracking = true;
  if (i2) {
    const t3 = resolveLane(e2);
    if (t3) currentOptimisticLane = t3;
  }
  try {
    u2 = handleAsync(e2, e2.L(u2));
    clearStatus(e2);
    const t3 = resolveLane(e2);
    if (t3) {
      t3.U.delete(e2);
      updatePendingSignal(t3.fe);
    }
  } catch (t3) {
    if (t3 instanceof NotReadyError && currentOptimisticLane) {
      const t4 = findLane(currentOptimisticLane);
      if (t4.fe !== e2) {
        t4.U.add(e2);
        e2.ie = t4;
        updatePendingSignal(t4.fe);
      }
    }
    notifyStatus(
      e2,
      t3 instanceof NotReadyError ? STATUS_PENDING : STATUS_ERROR,
      t3,
      void 0,
      t3 instanceof NotReadyError ? e2.ie : void 0
    );
  } finally {
    tracking = l2;
    e2.S = REACTIVE_NONE;
    context = s2;
  }
  if (!e2.q) {
    const s3 = e2.ye;
    let l3 = s3 !== null ? s3.D : e2.N;
    if (l3 !== null) {
      do {
        l3 = unlinkSubs(l3);
      } while (l3 !== null);
      if (s3 !== null) s3.D = null;
      else e2.N = null;
    }
    const a3 = r2 ? e2.le : e2.ce === NOT_PENDING ? e2.le : e2.ce;
    const f = !e2._e || !e2._e(a3, u2);
    if (f) {
      const s4 = r2 ? e2.le : void 0;
      if (t2 || n2 && activeTransition !== e2.ne || i2) e2.le = u2;
      else e2.ce = u2;
      if (r2 && !i2 && o2) {
        const t3 = e2.Re || 0;
        const n3 = e2.de || 0;
        if (t3 <= n3) e2.le = u2;
      }
      if (!r2 || i2 || e2.le !== s4) {
        insertSubs(e2, i2 || r2);
      }
    } else if (r2) {
      e2.ce = u2;
    } else if (e2.o != c2) {
      for (let t3 = e2.I; t3 !== null; t3 = t3.p) {
        insertIntoHeapHeight(t3.h, t3.h.S & REACTIVE_ZOMBIE ? zombieQueue : dirtyQueue);
      }
    }
  }
  currentOptimisticLane = a2;
  (!t2 || e2.ae & STATUS_PENDING) && !e2.ne && !(activeTransition && e2.Oe) && globalQueue.$.push(e2);
  e2.ne && n2 && activeTransition !== e2.ne && runInTransition(e2.ne, () => recompute(e2));
}
function updateIfNecessary(e2) {
  if (e2.S & REACTIVE_CHECK) {
    for (let t2 = e2.N; t2; t2 = t2.D) {
      const n2 = t2.V;
      const i2 = n2.m || n2;
      if (i2.L) {
        updateIfNecessary(i2);
      }
      if (e2.S & REACTIVE_DIRTY) {
        break;
      }
    }
  }
  if (e2.S & (REACTIVE_DIRTY | REACTIVE_OPTIMISTIC_DIRTY) || e2.q && e2.J < clock) {
    recompute(e2);
  }
  e2.S = REACTIVE_NONE;
}
function computed(e2, t2, n2) {
  const i2 = {
    id: (n2 == null ? void 0 : n2.id) ?? ((context == null ? void 0 : context.id) != null ? getNextChildId(context) : void 0),
    _e: (n2 == null ? void 0 : n2.equals) != null ? n2.equals : isEqual,
    We: !!(n2 == null ? void 0 : n2.pureWrite),
    ke: n2 == null ? void 0 : n2.unobserved,
    be: null,
    se: (context == null ? void 0 : context.se) ?? globalQueue,
    Ve: (context == null ? void 0 : context.Ve) ?? defaultContext,
    ve: 0,
    L: e2,
    le: t2,
    o: 0,
    A: null,
    R: void 0,
    T: null,
    N: null,
    ye: null,
    I: null,
    Le: null,
    i: context,
    Ne: null,
    Ce: null,
    S: REACTIVE_NONE,
    ae: STATUS_UNINITIALIZED,
    J: clock,
    ce: NOT_PENDING,
    we: null,
    De: null,
    Se: null,
    ne: null
  };
  i2.T = i2;
  const r2 = (context == null ? void 0 : context.t) ? context.u : context;
  if (context) {
    const e3 = context.Ce;
    if (e3 === null) {
      context.Ce = i2;
    } else {
      i2.Ne = e3;
      context.Ce = i2;
    }
  }
  if (r2) i2.o = r2.o + 1;
  !(n2 == null ? void 0 : n2.lazy) && recompute(i2, true);
  return i2;
}
function signal(e2, t2, n2 = null) {
  const i2 = {
    _e: (t2 == null ? void 0 : t2.equals) != null ? t2.equals : isEqual,
    We: !!(t2 == null ? void 0 : t2.pureWrite),
    ke: t2 == null ? void 0 : t2.unobserved,
    le: e2,
    I: null,
    Le: null,
    J: clock,
    m: n2,
    P: (n2 == null ? void 0 : n2.A) || null,
    ce: NOT_PENDING
  };
  n2 && (n2.A = i2);
  return i2;
}
function isEqual(e2, t2) {
  return e2 === t2;
}
function untrack(e2) {
  if (!tracking) return e2();
  tracking = false;
  try {
    return e2();
  } finally {
    tracking = true;
  }
}
function read(e2) {
  let t2 = context;
  if (t2 == null ? void 0 : t2.t) t2 = t2.u;
  if (t2 && tracking) {
    if (e2.L && e2.S & REACTIVE_DISPOSED) recompute(e2);
    link(e2, t2);
    const n3 = e2.m || e2;
    if (n3.L) {
      const i2 = e2.S & REACTIVE_ZOMBIE;
      if (n3.o >= (i2 ? zombieQueue.C : dirtyQueue.C)) {
        markNode(t2);
        markHeap(i2 ? zombieQueue : dirtyQueue);
        updateIfNecessary(n3);
      }
      const r2 = n3.o;
      if (r2 >= t2.o && e2.i !== t2) {
        t2.o = r2 + 1;
      }
    }
  }
  const n2 = e2.m || e2;
  if (t2 && n2.ae & STATUS_PENDING && !(stale && n2.ne && activeTransition !== n2.ne)) {
    if (currentOptimisticLane) {
      const i2 = n2.ie;
      const r2 = findLane(currentOptimisticLane);
      if (i2 && findLane(i2) === r2 && !hasActiveOverride(n2)) {
        if (!tracking) link(e2, t2);
        throw n2.q;
      }
    } else {
      if (!tracking) link(e2, t2);
      throw n2.q;
    }
  }
  if (e2.L && e2.ae & STATUS_ERROR) {
    if (e2.J < clock) {
      recompute(e2, true);
      return read(e2);
    } else throw e2.q;
  }
  return !t2 || currentOptimisticLane !== null || e2.ce === NOT_PENDING || stale && e2.ne && activeTransition !== e2.ne ? e2.le : e2.ce;
}
function setSignal(e2, t2) {
  if (e2.ne && activeTransition !== e2.ne) globalQueue.initTransition(e2.ne);
  const n2 = e2.Oe && true;
  const i2 = n2 ? e2.le : e2.ce === NOT_PENDING ? e2.le : e2.ce;
  if (typeof t2 === "function") t2 = t2(i2);
  const r2 = !e2._e || !e2._e(i2, t2);
  if (!r2) {
    if (n2 && e2.ce !== NOT_PENDING && e2.L) {
      insertSubs(e2, true);
      schedule();
    }
    return t2;
  }
  if (n2) {
    const n3 = globalQueue.H.includes(e2);
    if (e2.ne && n3) {
      globalQueue.initTransition(e2.ne);
    }
    if (e2.ce === NOT_PENDING) {
      e2.ce = e2.le;
    }
    if (!n3) {
      globalQueue.H.push(e2);
    }
    e2.Re = (e2.Re || 0) + 1;
    const i3 = getOrCreateLane(e2);
    e2.ie = i3;
    e2.le = t2;
  } else {
    if (e2.ce === NOT_PENDING) globalQueue.$.push(e2);
    e2.ce = t2;
  }
  updatePendingSignal(e2);
  if (e2.Ie) {
    setSignal(e2.Ie, t2);
  }
  e2.J = clock;
  insertSubs(e2, n2);
  schedule();
  return t2;
}
function runWithOwner(e2, t2) {
  const n2 = context;
  const i2 = tracking;
  context = e2;
  tracking = false;
  try {
    return t2();
  } finally {
    context = n2;
    tracking = i2;
  }
}
function computePendingState(e2) {
  const t2 = e2;
  if (e2.Oe && e2.ce !== NOT_PENDING) {
    if (t2.ae & STATUS_PENDING && !(t2.ae & STATUS_UNINITIALIZED)) return true;
    if (e2.Ee) {
      const t3 = e2.ie ? findLane(e2.ie) : null;
      return !!(t3 && t3.U.size > 0);
    }
    return true;
  }
  if (e2.ce !== NOT_PENDING && !(t2.ae & STATUS_UNINITIALIZED)) return true;
  return !!(t2.ae & STATUS_PENDING && !(t2.ae & STATUS_UNINITIALIZED));
}
function updatePendingSignal(e2) {
  if (e2.Qe) {
    const t2 = computePendingState(e2);
    const n2 = e2.Qe;
    setSignal(n2, t2);
    if (!t2 && n2.ie) {
      const t3 = resolveLane(e2);
      if (t3 && t3.U.size > 0) {
        const e3 = findLane(n2.ie);
        if (e3 !== t3) {
          mergeLanes(t3, e3);
        }
      }
      signalLanes.delete(n2);
      n2.ie = void 0;
    }
  }
}
function staleValues(e2, t2 = true) {
  const n2 = stale;
  stale = t2;
  try {
    return e2();
  } finally {
    stale = n2;
  }
}
function createSignal(e2, t2, n2) {
  if (typeof e2 === "function") {
    const i3 = computed(e2, t2, n2);
    return [read.bind(null, i3), setSignal.bind(null, i3)];
  }
  const i2 = signal(e2, t2);
  return [read.bind(null, i2), setSignal.bind(null, i2)];
}
function createMemo(e2, t2, n2) {
  let i2 = computed(e2, t2, n2);
  return read.bind(null, i2);
}
function createRenderEffect(e2, t2, n2, i2) {
  effect2(e2, t2, void 0, n2, { render: true, ...i2 });
}
class SvelteInput {
  constructor(initial) {
    __privateAdd(this, _value, /* @__PURE__ */ state());
    this.value = initial;
  }
  get value() {
    return get(__privateGet(this, _value));
  }
  set value(value2) {
    set2(__privateGet(this, _value), value2);
  }
}
_value = new WeakMap();
function svelteComputed(calculate) {
  const value2 = /* @__PURE__ */ user_derived(calculate);
  return () => get(value2);
}
function svelteEffect(run3) {
  return effect_root(() => {
    user_pre_effect(run3);
  });
}
const call = (node) => node();
const readPair = (node) => node[0]();
const writePair = (node, value2) => node[1](value2);
const getValue = (node) => node.value;
const setValue = (node, value2) => {
  node.value = value2;
};
const setMethod = (node, value2) => node.set(value2);
function adapter(src, set5, sread, calc, read2, terminal, batch2, setInBatch = set5) {
  return {
    src,
    set: set5,
    sread,
    calc,
    read: read2,
    terminal,
    batch: batch2,
    setInBatch,
    observe: (node, receive) => terminal(() => receive(read2(node)))
  };
}
function siteAdapter(name) {
  switch (name) {
    case "Angular Signals": {
      const pending = /* @__PURE__ */ new Set();
      const drain = () => {
        for (const watcher of pending) watcher.run();
        pending.clear();
      };
      const watch = (run3) => {
        const watcher = createWatch(run3, (node) => pending.add(node));
        watcher.run();
        return () => {
          pending.delete(watcher);
          watcher.destroy();
        };
      };
      return adapter(signal$2, (node, value2) => {
        node.set(value2);
        drain();
      }, call, computed$3, call, watch, (run3) => {
        run3();
        drain();
      }, setMethod);
    }
    case "Compostate":
      return adapter(De, writePair, readPair, we, call, g, B);
    case "MobX":
      return adapter(
        (value2) => observable.box(value2, { deep: false }),
        (node, value2) => runInAction(() => node.set(value2)),
        (node) => node.get(),
        (compute) => computed$2(compute, { keepAlive: true }),
        (node) => node.get(),
        autorun,
        runInAction,
        setMethod
      );
    case "Pota":
      return adapter(signal$1, writePair, readPair, memo, call, (run3) => root((dispose2) => {
        syncEffect(run3);
        return dispose2;
      }), batch$2);
    case "Reactively": {
      const watch = (run3) => {
        const watcher = new Reactive(() => {
          run3();
          return 0;
        }, true);
        watcher.get();
        return () => watcher.set(0);
      };
      return adapter((value2) => new Reactive(value2), (node, value2) => {
        node.set(value2);
        stabilize();
      }, (node) => node.get(), (compute) => new Reactive(compute), (node) => node.get(), watch, (run3) => {
        run3();
        stabilize();
      }, setMethod);
    }
    case "S.js":
      return adapter(S.data, (node, value2) => node(value2), call, S, call, (run3) => S.root((dispose2) => {
        S(run3);
        return dispose2;
      }), S.freeze);
    case "SolidJS":
      return adapter(createSignal$1, writePair, readPair, createMemo$1, call, (run3) => createRoot$1((dispose2) => {
        createComputed(run3);
        return dispose2;
      }), batch$1);
    case "Svelte": {
      const watch = (run3) => {
        const dispose2 = svelteEffect(run3);
        flushSync();
        return dispose2;
      };
      return adapter((value2) => new SvelteInput(value2), (node, value2) => flushSync(() => setValue(node, value2)), getValue, svelteComputed, call, watch, flushSync, setValue);
    }
    case "Vue": {
      const watch = (run3) => {
        const runner = effect$1(run3);
        return () => stop(runner);
      };
      return adapter(shallowRef, setValue, getValue, computed$1, getValue, watch, (run3) => run3());
    }
    case "x-reactivity": {
      const watch = (run3) => {
        const dispose2 = createRoot((dispose3) => {
          createRenderEffect(run3, () => {
          });
          return dispose3;
        });
        flush();
        return dispose2;
      };
      return adapter(createSignal, (node, value2) => {
        writePair(node, value2);
        flush();
      }, readPair, createMemo, call, watch, (run3) => {
        run3();
        flush();
      }, writePair);
    }
  }
}
const noop = () => {
};
const raw = {
  Pico: {
    src: createSourceNode,
    set: writeSource,
    sread: (s2, c2) => c2 ? readSource(c2, s2) : s2.value,
    calc: createDerivedNode,
    read: (d2, c2) => c2 ? readDerived(c2, d2) : readDerivedOutsideComputation(d2),
    observe: (d2, fn) => {
      const h2 = retainDerivedNode(d2, fn);
      fn(readDerivedOutsideComputation(d2));
      return () => releaseRetain(h2);
    },
    batch: (fn) => {
      startWriteBatch();
      fn();
      endWriteBatch();
    },
    finish: disposeAll
  },
  Alien: { terminal: (fn) => effect$2(fn), src: signal$4, set: (s2, v2) => s2(v2), sread: (s2) => s2(), calc: (fn) => computed$6(() => fn()), read: (d2) => d2(), observe: (d2, fn) => effect$2(() => fn(d2())), batch: (fn) => {
    startBatch$2();
    fn();
    endBatch$2();
  } },
  Preact: { terminal: (fn) => m$1(fn), src: c, set: (s2, v2) => s2.value = v2, sread: (s2) => s2.value, calc: (fn) => b$1(() => fn()), read: (d2) => d2.value, observe: (d2, fn) => m$1(() => fn(d2.value)), batch: n },
  r3: { flush: stabilize$1, terminal: (fn) => {
    computed$5(fn);
    return noop;
  }, src: signal$3, set: setSignal$1, sread: read$1, calc: (fn) => computed$5(() => fn()), read: read$1, observe: (d2, fn) => {
    computed$5(() => fn(read$1(d2)));
    return noop;
  }, batch: (fn) => {
    fn();
    stabilize$1();
  } },
  Tansu: { src: writable, set: (s2, v2) => s2.set(v2), sread: (s2) => s2(), calc: (fn) => computed$4(() => fn()), read: (d2) => d2(), observe: (d2, fn) => d2.subscribe(fn), batch: batch$3 }
};
const runtime = (name) => raw[name] ?? siteAdapter(name);
const libraries = [
  "Pico",
  "Alien Signals",
  "Preact Signals",
  "Angular Signals",
  "Compostate",
  "MobX",
  "Pota",
  "r3",
  "Reactively",
  "S.js",
  "SolidJS",
  "Svelte",
  "Tansu",
  "Vue",
  "x-reactivity"
];
const canonicalEngines = /* @__PURE__ */ new Set(["Pico", "Alien", "Preact", "r3", "Tansu"]);
const noEffect = /* @__PURE__ */ new Set(["Pico", "Tansu"]);
const engines = libraries.map((name) => name === "Alien Signals" ? "Alien" : name === "Preact Signals" ? "Preact" : name);
engines.flatMap((name) => {
  const algorithms = canonicalEngines.has(name) ? ["walk", "table"] : ["walk"];
  const policies = noEffect.has(name) ? ["pull", "watch"] : ["pull", "watch", "fused"];
  return algorithms.flatMap((algorithm) => policies.map((policy) => ({ name, algorithm, policy })));
});
function stream(seed, domain) {
  let state2 = (seed ^ domain) >>> 0;
  function word() {
    state2 = state2 + 2654435769 >>> 0;
    let result = state2 ^ state2 >>> 16;
    result = Math.imul(result, 569420461);
    result = Math.imul(result ^ result >>> 15, 1935289751);
    return (result ^ result >>> 15) >>> 0;
  }
  return (count) => {
    const upper = 2 ** 32 - 2 ** 32 % count;
    let value2;
    do
      value2 = word();
    while (value2 >= upper);
    return value2 % count;
  };
}
function tape(size, seed, groups, updates2, queries = 8, maxSteps = size) {
  const links = stream(seed, 608135816);
  const source2 = stream(seed, 2242054355);
  const target = stream(seed, 320440878);
  const vertex = stream(seed, 57701188);
  const distance = stream(seed, 2752067618);
  return {
    initial: Int32Array.from({ length: size }, () => links(size)),
    from: Int32Array.from({ length: groups * updates2 }, () => source2(size)),
    to: Int32Array.from({ length: groups * updates2 }, () => target(size)),
    requests: Array.from({ length: queries }, () => [vertex(size), distance(maxSteps) + 1])
  };
}
function cycleWalk(size, read2) {
  const stamps = new Float64Array(size);
  const positions2 = new Int32Array(size);
  const path = new Int32Array(size);
  let stamp = 0;
  return (vertex, steps, context2) => {
    stamp++;
    let distance = 0;
    while (distance < steps) {
      if (stamps[vertex] === stamp) {
        const cycleStart = positions2[vertex];
        return path[cycleStart + (steps - cycleStart) % (distance - cycleStart)];
      }
      stamps[vertex] = stamp;
      positions2[vertex] = distance;
      path[distance++] = vertex;
      vertex = read2(vertex, context2);
    }
    return vertex;
  };
}
function createDynamic(input, { name, algorithm, policy }) {
  var _a;
  const api = runtime(name);
  const sources2 = Array.from(input.initial, (value2) => api.src(value2));
  const disposers = [];
  Math.max(...input.requests.map(([, steps]) => steps));
  let requests;
  {
    const walk = cycleWalk(sources2.length, (vertex, context2) => api.sread(sources2[vertex], context2));
    requests = input.requests.map(([vertex, steps]) => (context2) => walk(vertex, steps, context2));
  }
  const values2 = new Int32Array(requests.length);
  const outputs = [];
  const setInBatch = api.setInBatch ?? api.set;
  const pending = name === "S.js" ? /* @__PURE__ */ new Map() : void 0;
  function batch2(from, to, start, count) {
    if (pending) {
      for (let j = start; j < start + count; j++) pending.set(from[j], to[j]);
      api.batch(() => {
        for (const [id, target] of pending) setInBatch(sources2[id], target);
      });
      pending.clear();
    } else {
      api.batch(() => {
        for (let j = start; j < start + count; j++) setInBatch(sources2[from[j]], to[j]);
      });
    }
  }
  for (const [index, calculate] of requests.entries()) {
    if (policy === "fused") {
      disposers.push(api.terminal(() => {
        values2[index] = calculate();
      }));
    } else {
      const node = api.calc(calculate);
      outputs.push(node);
      if (policy === "watch") disposers.push(api.observe(node, (value2) => {
        values2[index] = value2;
      }));
      else values2[index] = api.read(node);
    }
  }
  (_a = api.flush) == null ? void 0 : _a.call(api);
  return {
    values: values2,
    update(from, to, start, count) {
      var _a2;
      if (count === 1) {
        api.set(sources2[from[start]], to[start]);
        (_a2 = api.flush) == null ? void 0 : _a2.call(api);
      } else {
        batch2(from, to, start, count);
      }
      if (policy === "pull") {
        for (let index = 0; index < outputs.length; index++) values2[index] = api.read(outputs[index]);
      }
    },
    dispose() {
      var _a2;
      for (const dispose2 of disposers) dispose2();
      (_a2 = api.finish) == null ? void 0 : _a2.call(api);
    }
  };
}
function oracle(graph, vertex, steps) {
  for (let i2 = 0; i2 < steps; i2++) vertex = graph[vertex];
  return vertex;
}
function sameEndpoints(input, graph, values2, group) {
  for (const [index, [vertex, steps]] of input.requests.entries()) {
    const expected = oracle(graph, vertex, steps);
    if (values2[index] !== expected) {
      throw Error(`Group ${group}, vertex ${vertex}, step ${steps}: ${values2[index]} rather than ${expected}`);
    }
  }
}
function check(input, config2, groups) {
  const state2 = createDynamic(input, config2);
  const graph = input.initial.slice();
  try {
    sameEndpoints(input, graph, state2.values, -1);
    for (let group = 0; group < groups; group++) {
      const offset = group * config2.updates;
      state2.update(input.from, input.to, offset, config2.updates);
      for (let index = offset; index < offset + config2.updates; index++) graph[input.from[index]] = input.to[index];
      sameEndpoints(input, graph, state2.values, group);
    }
  } finally {
    state2.dispose();
  }
}
function collectPathActivity(input, updates2, groups) {
  let editNoops = 0;
  let touchedPathBatches = 0;
  let changedEndpointBatches = 0;
  const graph = input.initial.slice();
  let pathVertices = 0;
  for (let group = 0; group < groups; group++) {
    const active = /* @__PURE__ */ new Set();
    for (const [start, steps] of input.requests) {
      const visited = /* @__PURE__ */ new Set();
      let vertex = start;
      for (let step = 0; step < steps && !visited.has(vertex); step++) {
        visited.add(vertex);
        active.add(vertex);
        vertex = graph[vertex];
      }
    }
    pathVertices += active.size;
    const previous = input.requests.map(([vertex, steps]) => oracle(graph, vertex, steps));
    let touched = false;
    for (let edit = group * updates2; edit < (group + 1) * updates2; edit++) {
      if (graph[input.from[edit]] === input.to[edit]) editNoops++;
      else if (active.has(input.from[edit])) touched = true;
      graph[input.from[edit]] = input.to[edit];
    }
    if (touched) touchedPathBatches++;
    if (input.requests.some(([vertex, steps], i2) => oracle(graph, vertex, steps) !== previous[i2])) changedEndpointBatches++;
  }
  return { editNoops, touchedPathBatches, changedEndpointBatches, meanPathVertices: pathVertices / groups, groups };
}
function dynamic(config2) {
  const { size, seed, updates: updates2, rounds = 2048, checkOnly } = config2;
  const checked = Math.min(rounds, 128);
  const warmup = Math.min(rounds, 8192);
  const input = tape(size, seed, rounds, updates2, config2.queries, config2.maxSteps);
  check(input, config2, checked);
  if (checkOnly) return { verified: checked, ...collectPathActivity(input, updates2, Math.min(rounds, 512)) };
  function sample3(groups) {
    const state2 = createDynamic(input, config2);
    let digest = 0;
    try {
      const entered = performance.now();
      for (let index = 0; index < groups; index++) {
        state2.update(input.from, input.to, index * updates2, updates2);
        for (let query = 0; query < state2.values.length; query++) {
          digest = Math.imul(digest, 31) + state2.values[query] | 0;
        }
      }
      const elapsed = performance.now() - entered;
      const graph = input.initial.slice();
      for (let i2 = 0; i2 < groups * updates2; i2++) graph[input.from[i2]] = input.to[i2];
      sameEndpoints(input, graph, state2.values, groups - 1);
      return { digest, elapsed, hz: groups * 1e3 / elapsed, rounds: groups, edits: groups * updates2, queries: groups * input.requests.length };
    } finally {
      state2.dispose();
    }
  }
  sample3(warmup);
  return { ...sample3(rounds), verified: checked };
}
function staticQueries({ size, seed, name, algorithm, rounds = 65536 }) {
  var _a;
  const input = tape(size, seed, 0, 0, rounds);
  const api = runtime(name);
  let lookup;
  {
    const nodes = Array.from(input.initial, (value2) => api.src(value2));
    lookup = cycleWalk(nodes.length, (vertex) => api.sread(nodes[vertex]));
  }
  try {
    let run4 = function(count) {
      let digest = 0;
      const entered = performance.now();
      for (let i2 = 0; i2 < count; i2++) {
        const [vertex, steps] = input.requests[i2];
        digest = Math.imul(digest, 31) + lookup(vertex, steps) | 0;
      }
      return { digest, elapsed: performance.now() - entered };
    };
    var run3 = run4;
    const verified = Math.min(rounds, 256);
    for (const [vertex, steps] of input.requests.slice(0, verified)) {
      if (lookup(vertex, steps) !== oracle(input.initial, vertex, steps)) throw Error("Static endpoint differs");
    }
    run4(Math.min(rounds, 8192));
    const result = run4(rounds);
    return { ...result, rounds, verified, hz: rounds * 1e3 / result.elapsed };
  } finally {
    (_a = api.finish) == null ? void 0 : _a.call(api);
  }
}
function directDigest({ size, seed, updates: updates2, rounds, queries, maxSteps, static: staticGraph }) {
  if (staticGraph) {
    const input2 = tape(size, seed, 0, 0, rounds);
    let digest2 = 0;
    for (const [vertex, steps] of input2.requests) {
      digest2 = Math.imul(digest2, 31) + oracle(input2.initial, vertex, steps) | 0;
    }
    return { digest: digest2 };
  }
  const input = tape(size, seed, rounds, updates2, queries, maxSteps);
  const current = input.initial.slice();
  let digest = 0;
  for (let group = 0; group < rounds; group++) {
    for (let index = group * updates2; index < (group + 1) * updates2; index++) {
      current[input.from[index]] = input.to[index];
    }
    for (const [vertex, steps] of input.requests) {
      digest = Math.imul(digest, 31) + oracle(current, vertex, steps) | 0;
    }
  }
  return { digest };
}
function sample2(config2) {
  if (config2.oracleOnly) return directDigest(config2);
  return config2.static ? staticQueries(config2) : dynamic(config2);
}
function serveBenchmark(measure) {
  self.addEventListener("message", (event2) => {
    let reply;
    try {
      reply = { kind: "result", result: measure(event2.data) };
    } catch (error) {
      reply = { kind: "error", message: error instanceof Error ? error.message : String(error) };
    }
    self.postMessage(reply);
  });
}
serveBenchmark(({ name, policy, size, seed, updates: updates2, queries, maxSteps }) => {
  const result = sample2({
    name,
    policy,
    size,
    seed,
    algorithm: "walk",
    updates: updates2,
    queries,
    maxSteps,
    rounds: 65536
  });
  return { hz: result.hz, checksum: result.digest };
});
