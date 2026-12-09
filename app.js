(() => {
  const P = window.Placement = window.Placement || {};
  P.data = window.OxfordPlacementData;
  const words = P.data.words, total = words.length;
  let state = P.storage.load(total), actionLocked = false, importing = false, importToken = 0, noticeTimer;
  const $ = id => document.getElementById(id);
  const screens = ['home-screen', 'test-screen', 'result-screen'];
  const fmt = n => new Intl.NumberFormat('en-US').format(n);
  function show(id) { screens.forEach(name => $(name).classList.toggle('hidden', name !== id)); window.scrollTo({top: 0, behavior: 'smooth'}); }
  function notice(text) { $('notice').textContent = text; clearTimeout(noticeTimer); noticeTimer = setTimeout(() => { $('notice').textContent = ''; }, 5000); }
  function date(value) { return value ? new Date(value).toLocaleDateString('en-US', {month: 'short', day: 'numeric', year: 'numeric'}) : ''; }
  function syncControls() {
    const blocked = actionLocked || importing || P.storage.conflict;
    $('know-button').disabled = blocked; $('dont-know-button').disabled = blocked;
    const run = state.activeSession;
    $('undo-answer').disabled = blocked || !run || !run.trail?.length;
    $('progress-file').disabled = importing;
    ['start-full', 'resume-test', 'exit-test', 'edit-last-answer', 'review-results', 'new-full-test'].forEach(id => { $(id).disabled = blocked; });
    $('review-missed').disabled = blocked || !state.unknownIds.length;
  }
  function renderHome() {
    $('total-count').textContent = fmt(total); $('known-total').textContent = fmt(state.knownIds.length);
    $('unknown-total').textContent = state.lastCompletedAt ? fmt(state.unknownIds.length) : 'Not started';
    $('last-test').textContent = state.lastCompletedAt ? `Last check-in · ${date(state.lastCompletedAt)}` : '';
    $('review-missed').disabled = !state.unknownIds.length || P.storage.conflict;
    const resumable = state.activeSession && !state.activeSession.completed;
    $('resume-test').classList.toggle('hidden', !resumable);
    $('resume-test').textContent = resumable ? `Resume · ${fmt(state.activeSession.index)} of ${fmt(state.activeSession.ids.length)}` : 'Resume test';
    $('start-full').textContent = state.lastCompletedAt ? 'Start a full test' : 'Start placement test';
    syncControls();
  }
  function renderTest(focus = true) {
    const run = state.activeSession;
    if (!run || run.completed) { renderHome(); show('home-screen'); return; }
    if (!Number.isInteger(run.ids[run.index]) || !words[run.ids[run.index] - 1]) { notice('This saved session is incomplete. Start a new placement test.'); state.activeSession = null; P.storage.save(state); renderHome(); show('home-screen'); return; }
    const current = run.index + 1, item = words[run.ids[run.index] - 1];
    $('mode-label').textContent = run.mode === 'review' ? 'MISSED WORDS REVIEW' : 'PLACEMENT TEST';
    $('step-count').textContent = `WORD ${fmt(current)} OF ${fmt(run.ids.length)}`;
    const progress = Math.round(run.index / run.ids.length * 100);
    $('percent-count').textContent = `${progress}%`; $('progress-fill').style.width = `${progress}%`;
    $('word').textContent = item.word; syncControls(); if (focus) $('word').focus({preventScroll: true});
  }
  function renderResults() {
    const result = state.lastResult;
    if (!result) { renderHome(); show('home-screen'); return; }
    const missed = state.unknownIds.map(id => words[id - 1]).filter(Boolean);
    $('result-known').textContent = fmt(result.known); $('result-unknown').textContent = fmt(result.unknown);
    $('result-summary').textContent = result.unknown ? `You marked ${fmt(result.known)} words as known. ${fmt(result.unknown)} ${result.unknown === 1 ? 'word is' : 'words are'} ready for your next review.` : `You marked all ${fmt(total)} words as known.`;
    $('missed-count').textContent = `${fmt(missed.length)} ${missed.length === 1 ? 'word' : 'words'}`;
    const list = $('missed-list'), fragment = document.createDocumentFragment();
    for (const item of missed) { const li = document.createElement('li'); li.textContent = item.word; fragment.append(li); }
    list.replaceChildren(fragment); list.classList.toggle('hidden', !missed.length); $('all-known').classList.toggle('hidden', !!missed.length);
    $('review-results').classList.toggle('hidden', !missed.length); $('download-list').classList.toggle('hidden', !missed.length);
    const canUndo = state.activeSession?.completed && state.activeSession.trail?.length;
    $('edit-last-answer').classList.toggle('hidden', !canUndo); show('result-screen');
  }
  function start(mode) {
    if (actionLocked || importing || P.storage.conflict) return;
    actionLocked = true;
    const started = P.session.start(state, mode, total);
    if (!started) notice(P.storage.conflict ? P.storage.lastError : state.unknownIds.length ? (P.storage.lastError || 'Could not start this test.') : 'There are no missed words to review.');
    else { renderTest(); show('test-screen'); if (P.storage.lastError) notice(P.storage.lastError); }
    setTimeout(() => { actionLocked = false; syncControls(); }, 220);
  }
  function answer(value, event) {
    if (actionLocked || importing || P.storage.conflict || event?.detail > 1) return;
    actionLocked = true; syncControls();
    const outcome = P.session.answer(state, value, total);
    if (!outcome.accepted) notice('That answer was already saved.');
    else if (!outcome.saved) notice(P.storage.lastError || 'Answer kept for this session, but could not be saved. Download a backup.');
    if (outcome.completed) renderResults(); else renderTest();
    setTimeout(() => { actionLocked = false; syncControls(); }, 240);
  }
  function back() {
    if (actionLocked || importing || P.storage.conflict) return;
    actionLocked = true; syncControls();
    const outcome = P.session.undo(state);
    if (!outcome.ok) notice('You are already on the first word.');
    else { renderTest(); show('test-screen'); if (!outcome.saved) notice(P.storage.lastError || 'Change made, but browser storage is unavailable. Download a backup.'); }
    setTimeout(() => { actionLocked = false; syncControls(); }, 240);
  }
  function download(name, text, type) {
    try { P.storage.download(name, text, type); }
    catch { notice('The download could not be created. Check your browser download settings.'); }
  }
  function downloadProgress() { download('wordmark-progress.json', P.storage.export(state, words), 'application/json'); }
  function downloadMissed() { download('words-to-learn.txt', `${state.unknownIds.map(id => words[id - 1]?.word).filter(Boolean).join('\n')}\n`, 'text/plain;charset=utf-8'); }
  async function readFile(file) {
    if (file.text) return file.text();
    return new Promise((resolve, reject) => { const reader = new FileReader(); reader.onload = () => resolve(reader.result); reader.onerror = () => reject(new Error('Could not read that file.')); reader.readAsText(file); });
  }
  async function importProgress(event) {
    const file = event.target.files?.[0], token = ++importToken;
    if (!file) return;
    if (file.size > 2_000_000) { notice('Progress files must be smaller than 2 MB.'); event.target.value = ''; return; }
    importing = true; syncControls();
    try {
      const text = await readFile(file);
      if (token !== importToken) return;
      const imported = P.storage.importFile(JSON.parse(text), total);
      state = imported; importing = false; renderHome();
      if (state.activeSession?.completed) { renderResults(); notice('Progress restored. You can change the last answer or start a review.'); }
      else if (state.activeSession) { renderTest(); show('test-screen'); notice('Progress restored. Your saved test is ready to resume.'); }
      else if (state.unknownIds.length) { notice(`${fmt(state.unknownIds.length)} missed words loaded. Starting your review.`); start('review'); }
      else { show('home-screen'); notice(P.storage.lastError || 'Progress restored. You have no missed words to review.'); }
    } catch (error) { notice(error.message || 'Could not read that progress file.'); }
    finally { if (token === importToken) { importing = false; event.target.value = ''; syncControls(); } }
  }
  $('start-full').addEventListener('click', () => start('full'));
  $('resume-test').addEventListener('click', () => { if (!state.activeSession?.completed) { renderTest(); show('test-screen'); } });
  $('review-missed').addEventListener('click', () => start('review'));
  $('know-button').addEventListener('click', event => answer('know', event));
  $('dont-know-button').addEventListener('click', event => answer('unknown', event));
  $('undo-answer').addEventListener('click', back); $('edit-last-answer').addEventListener('click', back);
  $('exit-test').addEventListener('click', () => { renderHome(); show('home-screen'); notice('Your place is saved.'); });
  $('download-progress').addEventListener('click', downloadProgress); $('download-list').addEventListener('click', downloadMissed);
  $('review-results').addEventListener('click', () => start('review')); $('new-full-test').addEventListener('click', () => start('full'));
  $('progress-file').addEventListener('change', importProgress);
  window.addEventListener('storage', event => {
    if (event.key !== P.storage.key && !(event.key === null && event.storageArea === localStorage)) return;
    if (!event.newValue) { P.storage.conflict = true; P.storage.lastError = 'Progress was cleared in another tab. Reload before continuing.'; notice(P.storage.lastError); syncControls(); return; }
    try {
      const remote = JSON.parse(event.newValue);
      if (Number(remote.revision || 0) <= Number(state.revision || 0)) return;
      P.storage.conflict = true; P.storage.lastError = 'Progress changed in another tab. Reload before continuing, or download a backup.';
      notice(P.storage.lastError); syncControls();
    } catch { P.storage.conflict = true; notice('Progress changed in another tab. Reload before continuing.'); syncControls(); }
  });
  window.addEventListener('keydown', event => {
    if (event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    const testOpen = !$('test-screen').classList.contains('hidden');
    const resultsOpen = !$('result-screen').classList.contains('hidden');
    if (event.key === 'ArrowLeft' && (testOpen || resultsOpen)) { event.preventDefault(); back(); }
    if (!testOpen) return;
    if (event.key === '1' && state.activeSession && !state.activeSession.completed) answer('know');
    if (event.key === '2' && state.activeSession && !state.activeSession.completed) answer('unknown');
  });
  renderHome();
  if (P.storage.lastError) notice(P.storage.lastError);
  if (state.activeSession?.completed) renderResults();
  else if (state.activeSession) { renderTest(); show('test-screen'); }
})();
