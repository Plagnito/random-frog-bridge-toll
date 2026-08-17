(() => {
  'use strict';

  const SHIFT_TIME = 50;
  const REQUIRED_CROSSINGS = 5;
  const routeLength = 3;
  const pads = [
    { id: 'moss', label: 'Moss', glyph: '☘' },
    { id: 'reed', label: 'Reed', glyph: '♒' },
    { id: 'moon', label: 'Moon', glyph: '◐' },
    { id: 'bell', label: 'Bell', glyph: '✦' },
    { id: 'stone', label: 'Stone', glyph: '●' },
    { id: 'lily', label: 'Lily', glyph: '❋' },
    { id: 'rain', label: 'Rain', glyph: '⌁' },
    { id: 'sun', label: 'Sun', glyph: '☼' },
    { id: 'prism', label: 'Prism', glyph: '◇' }
  ];

  const frogs = [
    { name: 'Mildred', mood: 'Prefers a route with no surprises.' },
    { name: 'Basil', mood: 'Has packed a very small lunch.' },
    { name: 'Tilly', mood: 'Will not cross on a pad that looks smug.' },
    { name: 'Orson', mood: 'Believes bridges are a form of theatre.' },
    { name: 'Juniper', mood: 'The final passenger. Please be formal.' }
  ];

  const riverScene = document.querySelector('#riverScene');
  const padsEl = document.querySelector('#pads');
  const padRegister = document.querySelector('#padRegister');
  const routeEl = document.querySelector('#route');
  const routeStatus = document.querySelector('#routeStatus');
  const tollLog = document.querySelector('#tollLog');
  const frogEl = document.querySelector('#frog');
  const frogName = document.querySelector('#frogName');
  const frogMood = document.querySelector('#frogMood');
  const stepCounter = document.querySelector('#stepCounter');
  const sceneCaption = document.querySelector('#sceneCaption');
  const bridgeHint = document.querySelector('#bridgeHint');
  const riverState = document.querySelector('#riverState');
  const crossedEl = document.querySelector('#crossed');
  const timeEl = document.querySelector('#time');
  const coinsEl = document.querySelector('#coins');
  const progressEl = document.querySelector('#progress');
  const resetButton = document.querySelector('#reset');
  const resultModal = document.querySelector('#resultModal');
  const resultKicker = document.querySelector('#resultKicker');
  const resultTitle = document.querySelector('#resultTitle');
  const resultCopy = document.querySelector('#resultCopy');
  const finalCoins = document.querySelector('#finalCoins');
  const finalScore = document.querySelector('#finalScore');
  const againButton = document.querySelector('#again');

  let crossed = 0;
  let coins = 0;
  let mistakes = 0;
  let timeLeft = SHIFT_TIME;
  let currentRoute = [];
  let currentStep = 0;
  let accepting = true;
  let started = false;
  let finished = false;
  let timerId = null;
  let transitionId = null;

  function padById(id) {
    return pads.find((pad) => pad.id === id);
  }

  function makeRoute(round) {
    const start = (round * 2 + 1) % pads.length;
    return [0, 3, 6].map((offset, index) => pads[(start + offset + round + index) % pads.length].id);
  }

  function makeRegister() {
    padRegister.innerHTML = '';
    padsEl.innerHTML = '';
    pads.forEach((pad, index) => {
      const button = document.createElement('button');
      button.className = 'register-pad';
      button.type = 'button';
      button.dataset.pad = pad.id;
      button.dataset.key = String(index + 1);
      button.setAttribute('aria-label', `${pad.label} lily pad, key ${index + 1}`);
      button.innerHTML = `<span class="glyph">${pad.glyph}</span><small>${pad.label}</small><span class="number">${index + 1}</span>`;
      button.addEventListener('click', () => selectPad(pad.id));
      padRegister.append(button);

      const scenePad = document.createElement('button');
      scenePad.className = 'pad';
      scenePad.type = 'button';
      scenePad.dataset.pad = pad.id;
      scenePad.style.setProperty('--pad-index', String(index));
      scenePad.setAttribute('aria-label', `${pad.label} lily pad`);
      scenePad.innerHTML = `<span class="pad-glyph">${pad.glyph}</span><span class="pad-number">${index + 1}</span>`;
      scenePad.addEventListener('click', () => selectPad(pad.id));
      padsEl.append(scenePad);
    });
  }

  function renderRoute() {
    routeEl.innerHTML = '';
    currentRoute.forEach((id, index) => {
      const pad = padById(id);
      const chip = document.createElement('div');
      chip.className = 'route-pad';
      chip.dataset.step = String(index + 1);
      chip.innerHTML = `<span class="glyph">${pad.glyph}</span>`;
      if (index < currentStep) chip.classList.add('done');
      if (index === currentStep && accepting) chip.classList.add('current');
      routeEl.append(chip);
    });
    stepCounter.textContent = `STEP ${Math.min(currentStep + 1, routeLength)} / ${routeLength}`;
  }

  function updateHud() {
    crossedEl.textContent = String(crossed);
    timeEl.textContent = String(timeLeft).padStart(2, '0');
    coinsEl.textContent = String(coins);
    progressEl.style.width = `${(crossed / REQUIRED_CROSSINGS) * 100}%`;
  }

  function writeLog(message) {
    tollLog.innerHTML = `<p><b>LOG</b> ${message}</p>`;
  }

  function setStatus(message, type = '') {
    routeStatus.textContent = message;
    routeStatus.className = `route-status ${type}`.trim();
  }

  function startShift() {
    if (started || finished) return;
    started = true;
    sceneCaption.classList.add('fade');
    bridgeHint.textContent = 'Watch the sequence. Trust the frog.';
    riverState.textContent = 'FLOW: OBSERVED';
    writeLog('The first passenger has approached the bridge.');
    timerId = window.setInterval(() => {
      timeLeft -= 1;
      updateHud();
      if (timeLeft <= 0) finish(false);
    }, 1000);
  }

  function selectPad(id) {
    if (finished || !accepting) return;
    startShift();
    const requested = currentRoute[currentStep];
    if (id !== requested) {
      mistakes += 1;
      timeLeft = Math.max(0, timeLeft - 2);
      currentStep = 0;
      renderRoute();
      updateHud();
      setStatus(`No. ${padById(id).label} is not on this frog's route. Start again.`, 'bad');
      bridgeHint.textContent = 'Two seconds deducted for an avoidable splash.';
      writeLog('A pad was selected out of sequence. The frog has opinions.');
      if (timeLeft <= 0) finish(false);
      return;
    }

    currentStep += 1;
    renderRoute();
    if (currentStep < routeLength) {
      setStatus(`${padById(id).label} accepted. Continue to the next pad.`, 'good');
      bridgeHint.textContent = `${routeLength - currentStep} step${routeLength - currentStep === 1 ? '' : 's'} remaining.`;
      return;
    }

    accepting = false;
    renderRoute();
    setStatus('Route accepted. The passenger is crossing.', 'good');
    bridgeHint.textContent = 'Please allow the frog to complete the crossing.';
    riverState.textContent = 'FLOW: PASSENGER ON BRIDGE';
    frogEl.classList.add('hop', 'crossing');
    writeLog(`${frogs[crossed].name} has paid the toll and is proceeding.`);
    transitionId = window.setTimeout(crossFrog, 1050);
  }

  function crossFrog() {
    if (finished) return;
    frogEl.classList.remove('hop');
    crossed += 1;
    coins += 3;
    updateHud();
    if (crossed >= REQUIRED_CROSSINGS) {
      finish(true);
      return;
    }
    riverState.textContent = 'FLOW: POLITE';
    bridgeHint.textContent = 'A new passenger is checking the paperwork.';
    window.setTimeout(nextFrog, 450);
  }

  function nextFrog() {
    if (finished) return;
    const frog = frogs[crossed];
    currentRoute = makeRoute(crossed);
    currentStep = 0;
    accepting = true;
    frogName.textContent = frog.name;
    frogMood.textContent = frog.mood;
    frogEl.classList.remove('crossing');
    frogEl.style.top = `${49 + (crossed % 3) * 8}%`;
    renderRoute();
    setStatus('Awaiting the first pad.');
    sceneCaption.textContent = `${frog.name} is reviewing its route.`;
    sceneCaption.classList.remove('fade');
    window.setTimeout(() => sceneCaption.classList.add('fade'), 950);
    writeLog(`${frog.name} has joined the queue. Route issued.`);
  }

  function finish(success) {
    if (finished) return;
    finished = true;
    accepting = false;
    if (timerId) window.clearInterval(timerId);
    if (transitionId) window.clearTimeout(transitionId);
    const score = Math.max(0, crossed * 150 + coins * 20 + timeLeft * 10 - mistakes * 20);
    finalCoins.textContent = String(coins).padStart(3, '0');
    finalScore.textContent = String(score).padStart(4, '0');
    resultKicker.textContent = success ? 'Shift report / approved' : 'Shift report / incomplete';
    resultTitle.textContent = success ? 'All passengers crossed.' : 'The bridge is closing for dusk.';
    resultCopy.textContent = success
      ? `Five frogs reached Fern Bank without a single unscheduled swim. The Riverside Crossing Authority thanks you for your patience.`
      : `${crossed} of ${REQUIRED_CROSSINGS} frogs crossed before the shift ended. The remaining passengers have filed a very small complaint.`;
    resultModal.hidden = false;
    againButton.focus();
  }

  function reset() {
    if (timerId) window.clearInterval(timerId);
    if (transitionId) window.clearTimeout(transitionId);
    crossed = 0;
    coins = 0;
    mistakes = 0;
    timeLeft = SHIFT_TIME;
    currentStep = 0;
    started = false;
    finished = false;
    accepting = true;
    currentRoute = makeRoute(0);
    makeRegister();
    const frog = frogs[0];
    frogName.textContent = frog.name;
    frogMood.textContent = frog.mood;
    frogEl.classList.remove('crossing', 'hop');
    frogEl.style.top = '55%';
    renderRoute();
    updateHud();
    setStatus('Awaiting the first pad.');
    bridgeHint.textContent = 'The crossing is open.';
    riverState.textContent = 'FLOW: POLITE';
    sceneCaption.textContent = 'A frog is reviewing its route.';
    sceneCaption.classList.remove('fade');
    writeLog('Shift started. The river has been notified.');
    resultModal.hidden = true;
  }

  document.addEventListener('keydown', (event) => {
    if (event.key >= '1' && event.key <= '9') {
      const pad = pads[Number(event.key) - 1];
      if (pad) selectPad(pad.id);
    }
  });
  resetButton.addEventListener('click', reset);
  againButton.addEventListener('click', reset);

  reset();
})();
