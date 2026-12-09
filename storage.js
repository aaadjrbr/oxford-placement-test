(() => {
  const P = window.Placement = window.Placement || {};
  const key = 'wordmark.oxford3000.progress.v1';
  const format = 'wordmark-oxford-progress';
  const now = () => new Date().toISOString();
  const validIds = (value, total) => [...new Set((Array.isArray(value) ? value : []).map(Number).filter(id => Number.isInteger(id) && id >= 1 && id <= total))];
  P.storage = {
    key, lastError: '', conflict: false,
    fresh(total) { return {format, formatVersion: 1, sourceId: P.data.sourceId, wordCount: total, revision: 0, createdAt: now(), updatedAt: now(), lastCompletedAt: null, knownIds: [], unknownIds: [], history: [], activeSession: null, lastResult: null}; },
    load(total) {
      try {
        const raw = localStorage.getItem(key);
        if (!raw) return this.fresh(total);
        const saved = JSON.parse(raw);
        if (!saved || saved.format !== format || saved.formatVersion !== 1 || saved.sourceId !== P.data.sourceId || saved.wordCount !== total) { this.lastError = 'Saved progress is from a different word-list version. Upload its matching progress file.'; return this.fresh(total); }
        return this.normalize(saved, total);
      } catch { this.lastError = 'Saved progress could not be read. You can restore it with a progress file.'; return this.fresh(total); }
    },
    normalize(saved, total) {
      const state = {...this.fresh(total), ...saved, knownIds: validIds(saved.knownIds, total).sort((a,b) => a-b), unknownIds: validIds(saved.unknownIds, total).sort((a,b) => a-b), history: Array.isArray(saved.history) ? saved.history.slice(-100) : []};
      const run = saved.activeSession;
      if (run) {
        const ids = validIds(run.ids, total);
        const index = Math.max(0, Math.trunc(Number(run.index) || 0));
        const completed = run.completed === true && index === ids.length;
        if (ids.length && (index < ids.length || completed)) {
          const previous = run.previousCompletion || {};
          const trail = (Array.isArray(run.trail) ? run.trail : []).filter(step => typeof step === 'boolean' || (step && ids.includes(Number(step.id)) && typeof step.wasKnown === 'boolean')).slice(0, index);
          state.activeSession = {...run, ids, index, completed, trail, previousCompletion: {lastCompletedAt: previous.lastCompletedAt || null, lastResult: previous.lastResult || null, historyLength: Math.max(0, Math.trunc(Number(previous.historyLength ?? state.history.length) || 0)), unknownIds: validIds(previous.unknownIds ?? state.unknownIds, total)}};
        }
        else state.activeSession = null;
      }
      return state;
    },
    save(state) {
      state.updatedAt = now();
      if (this.conflict) return false;
      const priorRevision = Number(state.revision || 0);
      try {
        const current = JSON.parse(localStorage.getItem(key) || 'null');
        if (current && Number(current.revision || 0) > priorRevision) { this.conflict = true; this.lastError = 'Progress changed in another tab. Reload before continuing, or download a backup.'; return false; }
        state.revision = priorRevision + 1;
        localStorage.setItem(key, JSON.stringify(state));
        this.lastError = '';
        return true;
      } catch { state.revision = priorRevision; this.lastError = 'Browser storage is unavailable. Keep a downloaded progress file to protect this session.'; return false; }
    },
    importFile(data, total) {
      if (!data || data.format !== format || data.formatVersion !== 1 || data.sourceId !== P.data.sourceId || data.wordCount !== total || !Array.isArray(data.knownIds) || !Array.isArray(data.unknownIds)) throw new Error('That file is not a matching Wordmark progress file.');
      const state = this.normalize(data, total);
      try { const current = JSON.parse(localStorage.getItem(key) || 'null'); state.revision = Math.max(state.revision || 0, Number(current?.revision || 0)); } catch { state.revision = 0; }
      this.conflict = false;
      this.save(state);
      if (this.conflict) throw new Error(this.lastError || 'Progress changed in another tab. Reload before continuing.');
      return state;
    },
    download(name, text, type) {
      const url = URL.createObjectURL(new Blob([text], {type}));
      try { const link = document.createElement('a'); link.href = url; link.download = name; document.body.append(link); link.click(); link.remove(); }
      finally { setTimeout(() => URL.revokeObjectURL(url), 1000); }
    },
    export(state, words) {
      const knownWords = state.knownIds.map(id => words[id - 1].word);
      const unknownWords = state.unknownIds.map(id => words[id - 1].word);
      return JSON.stringify({...state, knownWords, unknownWords, totals: {known: knownWords.length, remaining: unknownWords.length}});
    },
    timestamp: now
  };
})();
