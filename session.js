(() => {
  const P = window.Placement = window.Placement || {};
  const idsFor = count => Array.from({length: count}, (_, i) => i + 1);
  function shuffle(items) {
    for (let i = items.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [items[i], items[j]] = [items[j], items[i]]; }
    return items;
  }
  P.session = {
    start(state, mode, total) {
      const ids = mode === 'review' ? state.unknownIds.slice() : idsFor(total);
      if (!ids.length || P.storage.conflict) return false;
      state.activeSession = {mode, ids: shuffle(ids), index: 0, trail: [], completed: false, startedAt: P.storage.timestamp(), previousCompletion: {lastCompletedAt: state.lastCompletedAt, lastResult: state.lastResult, historyLength: state.history.length, unknownIds: state.unknownIds.slice()}};
      P.storage.save(state);
      return !P.storage.conflict;
    },
    answer(state, value, total) {
      const run = state.activeSession;
      if (!run || run.completed || run.index >= run.ids.length) return {accepted: false};
      const id = run.ids[run.index];
      const known = new Set(state.knownIds);
      run.trail.push(known.has(id));
      if (value === 'know') known.add(id); else known.delete(id);
      state.knownIds = [...known].sort((a,b) => a-b);
      run.index++;
      if (run.index < run.ids.length) return {accepted: true, saved: P.storage.save(state), completed: false};
      const unknown = idsFor(total).filter(wordId => !known.has(wordId));
      const completedAt = P.storage.timestamp();
      const result = {mode: run.mode, tested: run.ids.length, known: state.knownIds.length, unknown: unknown.length, completedAt};
      state.unknownIds = unknown; state.lastCompletedAt = completedAt; state.lastResult = result;
      state.history.push(result); state.history = state.history.slice(-100); run.completed = true;
      return {accepted: true, saved: P.storage.save(state), completed: true};
    },
    undo(state) {
      const run = state.activeSession;
      if (!run || !run.trail?.length || P.storage.conflict) return {ok: false};
      if (run.completed) {
        const previous = run.previousCompletion;
        state.history = state.history.slice(0, previous.historyLength);
        state.lastCompletedAt = previous.lastCompletedAt; state.lastResult = previous.lastResult;
        state.unknownIds = previous.unknownIds.slice(); run.completed = false;
      }
      const step = run.trail.pop(), id = run.ids[run.index - 1];
      const known = new Set(state.knownIds);
      const wasKnown = typeof step === 'boolean' ? step : step?.wasKnown === true;
      if (wasKnown) known.add(id); else known.delete(id);
      state.knownIds = [...known].sort((a,b) => a-b);
      run.index--;
      return {ok: true, saved: P.storage.save(state)};
    }
  };
})();
