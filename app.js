// ===================== Tab navigation =====================
const tabButtons = document.querySelectorAll('.tab-btn');
const tabs = document.querySelectorAll('.tab');
tabButtons.forEach(btn => {
  btn.addEventListener('click', () => {
    tabButtons.forEach(b => b.classList.remove('active'));
    tabs.forEach(t => t.classList.remove('active'));
    btn.classList.add('active');
    document.getElementById('tab-' + btn.dataset.tab).classList.add('active');
  });
});

// ===================== Conversation =====================
const chatWindow = document.getElementById('chat-window');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const scenarioSelect = document.getElementById('scenario-select');
const resetChatBtn = document.getElementById('reset-chat');
const micBtn = document.getElementById('mic-btn');
const chatHint = document.getElementById('chat-hint');

let history = []; // {role: 'user'|'assistant', content: string}

const scenarioIntros = {
  libero: "Va bene, di cosa vuoi parlare oggi? Raccontami qualcosa di te.",
  bar: "Ciao! Benvenuto al bar. Cosa prendi da bere?",
  ristorante: "Buonasera! Ha già scelto o vuole qualche consiglio dal menù?",
  viaggio: "Buongiorno, benvenuto in albergo. Ha una prenotazione a suo nome?",
  shopping: "Buongiorno, posso aiutarla a trovare qualcosa?",
  indicazioni: "Mi scusi, posso aiutarla? Sta cercando qualcosa?",
  lavoro: "Allora, raccontami: di cosa ti occupi nel tuo lavoro?",
  "tempo-libero": "Cosa ti piace fare nel tempo libero?"
};

function addMessage(role, text) {
  const el = document.createElement('div');
  el.className = 'msg ' + role;
  el.textContent = text;
  chatWindow.appendChild(el);
  chatWindow.scrollTop = chatWindow.scrollHeight;
  return el;
}

function addSystemNote(text) {
  const el = document.createElement('div');
  el.className = 'msg system-note';
  el.textContent = text;
  chatWindow.appendChild(el);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

function startScenario(scenarioId) {
  chatWindow.innerHTML = '';
  history = [];
  const intro = scenarioIntros[scenarioId] || scenarioIntros.libero;
  addMessage('assistant', intro);
  history.push({ role: 'assistant', content: intro });
}

scenarioSelect.addEventListener('change', () => startScenario(scenarioSelect.value));
resetChatBtn.addEventListener('click', () => startScenario(scenarioSelect.value));

chatForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;
  chatInput.value = '';
  chatInput.style.height = 'auto';
  addMessage('user', text);
  history.push({ role: 'user', content: text });

  const loadingEl = document.createElement('div');
  loadingEl.className = 'msg assistant loading';
  loadingEl.textContent = '...';
  chatWindow.appendChild(loadingEl);
  chatWindow.scrollTop = chatWindow.scrollHeight;
  chatHint.textContent = '';

  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ messages: history, scenario: scenarioSelect.value })
    });
    const data = await res.json();
    loadingEl.remove();
    if (!res.ok) {
      addSystemNote('Fehler: ' + (data.error?.message || data.error || 'Unbekannter Fehler'));
      return;
    }
    const reply = data.content?.[0]?.text || '(keine Antwort)';
    addMessage('assistant', reply);
    history.push({ role: 'assistant', content: reply });
  } catch (err) {
    loadingEl.remove();
    addSystemNote('Verbindungsfehler: ' + err.message);
  }
});

chatInput.addEventListener('input', () => {
  chatInput.style.height = 'auto';
  chatInput.style.height = Math.min(chatInput.scrollHeight, 100) + 'px';
});

// Speech-to-text (where supported, e.g. Chrome Android)
const SpeechRecognitionCtor = window.SpeechRecognition || window.webkitSpeechRecognition;
if (SpeechRecognitionCtor) {
  const recognition = new SpeechRecognitionCtor();
  recognition.lang = 'it-IT';
  recognition.interimResults = false;
  let recording = false;

  micBtn.addEventListener('click', () => {
    if (recording) { recognition.stop(); return; }
    recognition.start();
    recording = true;
    micBtn.classList.add('recording');
  });
  recognition.addEventListener('result', (e) => {
    const transcript = e.results[0][0].transcript;
    chatInput.value = (chatInput.value + ' ' + transcript).trim();
  });
  recognition.addEventListener('end', () => {
    recording = false;
    micBtn.classList.remove('recording');
  });
  recognition.addEventListener('error', () => {
    recording = false;
    micBtn.classList.remove('recording');
  });
} else {
  micBtn.style.display = 'none';
  chatHint.textContent = 'Spracheingabe wird von diesem Browser nicht unterstützt – einfach tippen.';
}

startScenario('libero');

// ===================== Vocab (Flashcards) =====================
const vocabCategorySelect = document.getElementById('vocab-category');
const flashcard = document.getElementById('flashcard');
const flashcardFront = document.querySelector('.flashcard-front');
const flashcardBack = document.querySelector('.flashcard-back');
const vocabProgress = document.getElementById('vocab-progress');
const vocabAgainBtn = document.getElementById('vocab-again');
const vocabKnownBtn = document.getElementById('vocab-known');

let vocabData = null;
let currentVocabWords = [];
let currentVocabIndex = 0;
const VOCAB_PROGRESS_KEY = 'italiano-vocab-known';

function getKnownSet() {
  try { return new Set(JSON.parse(localStorage.getItem(VOCAB_PROGRESS_KEY) || '[]')); }
  catch { return new Set(); }
}
function saveKnownSet(set) {
  localStorage.setItem(VOCAB_PROGRESS_KEY, JSON.stringify([...set]));
}

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function loadVocabCategory(catId) {
  const cat = vocabData.categories.find(c => c.id === catId);
  const known = getKnownSet();
  const unknown = cat.words.filter(w => !known.has(catId + ':' + w.it));
  currentVocabWords = shuffle(unknown.length ? unknown : cat.words);
  currentVocabIndex = 0;
  updateVocabProgress(catId);
  showFlashcard();
}

function updateVocabProgress(catId) {
  const cat = vocabData.categories.find(c => c.id === catId);
  const known = getKnownSet();
  const knownCount = cat.words.filter(w => known.has(catId + ':' + w.it)).length;
  vocabProgress.textContent = `${knownCount}/${cat.words.length} gekonnt`;
}

function showFlashcard() {
  flashcard.classList.remove('flipped');
  if (!currentVocabWords.length) {
    flashcardFront.innerHTML = '🎉<br><span style="font-size:1rem;font-weight:400">Alle Wörter dieser Kategorie gekonnt!</span>';
    flashcardBack.innerHTML = '';
    return;
  }
  const w = currentVocabWords[currentVocabIndex % currentVocabWords.length];
  flashcardFront.textContent = w.it;
  flashcardBack.innerHTML = `${w.de}<div class="example">${w.example}</div>`;
}

flashcard.addEventListener('click', () => flashcard.classList.toggle('flipped'));

vocabAgainBtn.addEventListener('click', () => {
  if (!currentVocabWords.length) return;
  currentVocabIndex = (currentVocabIndex + 1) % currentVocabWords.length;
  showFlashcard();
});

vocabKnownBtn.addEventListener('click', () => {
  if (!currentVocabWords.length) return;
  const catId = vocabCategorySelect.value;
  const w = currentVocabWords[currentVocabIndex % currentVocabWords.length];
  const known = getKnownSet();
  known.add(catId + ':' + w.it);
  saveKnownSet(known);
  currentVocabWords.splice(currentVocabIndex % currentVocabWords.length, 1);
  if (currentVocabIndex >= currentVocabWords.length) currentVocabIndex = 0;
  updateVocabProgress(catId);
  showFlashcard();
});

vocabCategorySelect.addEventListener('change', () => loadVocabCategory(vocabCategorySelect.value));

// ===================== Grammar =====================
const grammarCategorySelect = document.getElementById('grammar-category');
const grammarProgress = document.getElementById('grammar-progress');
const grammarExerciseEl = document.getElementById('grammar-exercise');

let grammarData = null;
let currentGrammarExercises = [];
let currentGrammarIndex = 0;
let grammarScoreCorrect = 0;
let grammarScoreTotal = 0;

function loadGrammarCategory(catId) {
  const cat = grammarData.categories.find(c => c.id === catId);
  currentGrammarExercises = shuffle(cat.exercises);
  currentGrammarIndex = 0;
  grammarScoreCorrect = 0;
  grammarScoreTotal = 0;
  updateGrammarProgress();
  renderGrammarExercise();
}

function updateGrammarProgress() {
  grammarProgress.textContent = `${currentGrammarIndex}/${currentGrammarExercises.length} • ${grammarScoreCorrect} richtig`;
}

function renderGrammarExercise() {
  grammarExerciseEl.innerHTML = '';
  if (currentGrammarIndex >= currentGrammarExercises.length) {
    grammarExerciseEl.innerHTML = `<div class="g-card">🎉 Fertig! ${grammarScoreCorrect}/${currentGrammarExercises.length} richtig.<br>
      <button class="g-next" id="g-restart">Nochmal von vorne</button></div>`;
    document.getElementById('g-restart').addEventListener('click', () => loadGrammarCategory(grammarCategorySelect.value));
    return;
  }
  const ex = currentGrammarExercises[currentGrammarIndex];
  const card = document.createElement('div');
  card.className = 'g-card';

  const prompt = document.createElement('div');
  prompt.className = 'g-prompt';
  prompt.textContent = ex.prompt;
  card.appendChild(prompt);

  const feedback = document.createElement('div');
  feedback.className = 'g-feedback';

  if (ex.type === 'mc') {
    const optsWrap = document.createElement('div');
    optsWrap.className = 'g-options';
    ex.options.forEach(opt => {
      const optEl = document.createElement('button');
      optEl.type = 'button';
      optEl.className = 'g-option';
      optEl.textContent = opt;
      optEl.addEventListener('click', () => {
        if (optsWrap.dataset.answered) return;
        optsWrap.dataset.answered = '1';
        const isCorrect = opt === ex.answer;
        optEl.classList.add(isCorrect ? 'correct' : 'wrong');
        if (!isCorrect) {
          [...optsWrap.children].find(c => c.textContent === ex.answer)?.classList.add('correct');
        }
        grammarScoreTotal++;
        if (isCorrect) grammarScoreCorrect++;
        feedback.textContent = (isCorrect ? '✓ Richtig! ' : '✗ ') + (ex.explanation || '');
        feedback.className = 'g-feedback ' + (isCorrect ? 'ok' : 'bad');
        showNextButton();
      });
      optsWrap.appendChild(optEl);
    });
    card.appendChild(optsWrap);
  } else if (ex.type === 'fill') {
    const row = document.createElement('div');
    row.className = 'g-input-row';
    const input = document.createElement('input');
    input.type = 'text';
    input.placeholder = 'Antwort eingeben...';
    input.autocomplete = 'off';
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.textContent = 'Prüfen';
    row.appendChild(input);
    row.appendChild(btn);
    card.appendChild(row);

    const check = () => {
      if (row.dataset.answered) return;
      row.dataset.answered = '1';
      const given = input.value.trim().toLowerCase();
      const accepted = (Array.isArray(ex.answer) ? ex.answer : [ex.answer]).map(a => a.toLowerCase());
      const isCorrect = accepted.includes(given);
      input.disabled = true;
      btn.disabled = true;
      grammarScoreTotal++;
      if (isCorrect) grammarScoreCorrect++;
      feedback.textContent = (isCorrect ? '✓ Richtig! ' : `✗ Richtig wäre: "${ex.answer}". `) + (ex.explanation || '');
      feedback.className = 'g-feedback ' + (isCorrect ? 'ok' : 'bad');
      showNextButton();
    };
    btn.addEventListener('click', check);
    input.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); check(); } });
  }

  card.appendChild(feedback);
  grammarExerciseEl.appendChild(card);

  function showNextButton() {
    updateGrammarProgress();
    const nextBtn = document.createElement('button');
    nextBtn.className = 'g-next';
    nextBtn.textContent = 'Weiter →';
    nextBtn.addEventListener('click', () => {
      currentGrammarIndex++;
      updateGrammarProgress();
      renderGrammarExercise();
    });
    card.appendChild(nextBtn);
  }
}

// ===================== Load data =====================
Promise.all([
  fetch('data/vocab.json').then(r => r.json()),
  fetch('data/grammar.json').then(r => r.json())
]).then(([vocab, grammar]) => {
  vocabData = vocab;
  grammarData = grammar;

  vocabCategorySelect.innerHTML = vocab.categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
  grammarCategorySelect.innerHTML = grammar.categories.map(c => `<option value="${c.id}">${c.name}</option>`).join('');

  loadVocabCategory(vocab.categories[0].id);
  loadGrammarCategory(grammar.categories[0].id);
}).catch(err => {
  console.error('Fehler beim Laden der Inhalte', err);
});

grammarCategorySelect.addEventListener('change', () => loadGrammarCategory(grammarCategorySelect.value));

// ===================== PWA install hint (iOS) =====================
const installBanner = document.getElementById('install-banner');
const installDismiss = document.getElementById('install-dismiss');
const isStandalone = window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone;
const isIos = /iphone|ipad|ipod/i.test(navigator.userAgent);
if (!isStandalone && isIos && !localStorage.getItem('install-banner-dismissed')) {
  installBanner.classList.remove('hidden');
}
installDismiss?.addEventListener('click', () => {
  installBanner.classList.add('hidden');
  localStorage.setItem('install-banner-dismissed', '1');
});

// ===================== Service worker =====================
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('sw.js').catch(() => {});
  });
}
