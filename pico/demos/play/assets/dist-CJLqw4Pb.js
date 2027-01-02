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
function disposeNext() {
  const node = cleanupQueue.pop();
  if (node !== void 0 && node.firstRetain === void 0 && node.firstDependent === void 0 && node.status !== 0) disposeNode(node, 0, void 0);
  if (cleanupQueue.length > 0) return true;
  scheduleStatus = 0;
  return false;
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
  const length = cleanupQueue.length;
  const now = updateCount;
  let count = boundaryCount;
  if (count > 0 && cleanupQueue[positions[count - 1]] !== marker) count = 0;
  let eligibleEnd = minAge <= 0 ? length : 0;
  if (minAge > 0) {
    for (let index = count - 1; index >= 0; index -= 1) if (now - updates[index] >= minAge) {
      eligibleEnd = positions[index];
      break;
    }
  }
  marker ?? (marker = createDerivedNode(() => void 0));
  const queued = disposeEligibleCleanupEntries(eligibleEnd, positions, count, marker, budget === void 0 ? void 0 : typeof budget === "number" ? () => performance.now() >= budget : () => budget.timeRemaining() <= 0);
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
  if (queued === 0) {
    boundaryCount = 0;
    clearPendingCleanupRequest();
    return 0;
  }
  if (next > 0 && positions[next - 1] === queued) boundaryCount = next;
  else if (next > 0 && updates[next - 1] === now) {
    positions[next - 1] = queued;
    boundaryCount = next;
  } else {
    positions[next] = queued;
    updates[next] = now;
    boundaryCount = next + 1;
  }
  requestCleanupScheduling();
  return queued;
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
function takeUnneeded() {
  const taken = cleanupQueue.filter(isUnneededComputedNode);
  cleanupQueue.length = 0;
  clearPendingCleanupRequest();
  return taken;
}
function isUnneededComputedNode(node) {
  return node.firstRetain === void 0 && node.firstDependent === void 0 && node.status !== 0;
}
function disposeIfUnneeded(node) {
  const mutableNode = node;
  if (!isUnneededComputedNode(mutableNode)) return false;
  const wasEmpty = cleanupQueue.length === 0;
  disposeNode(mutableNode, 0, void 0);
  if (wasEmpty && cleanupQueue.length > 0) requestCleanupScheduling();
  return true;
}
export {
  createDerivedNode,
  createSourceNode,
  disposeAll,
  disposeIfUnneeded,
  disposeNext,
  disposeOlderThanUpdates,
  endWriteBatch,
  readDerived,
  readDerivedOutsideComputation,
  readSource,
  releaseRetain,
  retainDerivedNode,
  scheduler,
  startWriteBatch,
  takeUnneeded,
  writeSource
};
