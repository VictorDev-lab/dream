const quoteText = document.querySelector('#quote-text');
const quoteBy = document.querySelector('#quote-by');
const quoteButton = document.querySelector('#new-quote');

async function loadQuote() {
  try {
    quoteText.textContent = 'Finding a little wisdom…';
    const response = await fetch('/api/inspiration', { cache: 'no-store' });
    if (!response.ok) throw new Error('Inspiration unavailable');

    const quote = await response.json();
    quoteText.textContent = '“' + quote.text + '”';
    quoteBy.textContent = '— ' + quote.by;
  } catch (error) {
    quoteText.textContent = '“You are allowed to take the next step gently.”';
    quoteBy.textContent = '— Dream';
  }
}

if (quoteButton) {
  loadQuote();
  quoteButton.addEventListener('click', loadQuote);
}

const challengeText = document.querySelector('#challenge-text');
const challengeButton = document.querySelector('#new-challenge');
const completeButton = document.querySelector('#complete-challenge');

if (challengeText) {
  const questCard = document.querySelector('#quest-card');
  const victoryBanner = document.querySelector('#victory-banner');
  const completedCount = document.querySelector('#quests-completed');
  const questStreakDisplay = document.querySelector('#quest-streak');
  const questRank = document.querySelector('#quest-rank');
  const weekStrip = document.querySelector('#week-strip');
  const categoryButtons = [...document.querySelectorAll('.quest-category')];
  const questLevel = document.querySelector('#quest-level');
  const questXp = document.querySelector('#quest-xp');

  let totalVictories = Number(localStorage.getItem('dream-quest-victories') || 0);
  let questHistory = JSON.parse(localStorage.getItem('dream-quest-history') || '[]');
  let streakValue = Number(localStorage.getItem('dream-quest-streak') || 0);
  let currentQuestComplete = false;
  let lastQuest = '';
  let selectedCategory = '';

  function todayKey() {
    const date = new Date();
    return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
  }

  function updateWeekStrip() {
    if (!weekStrip) return;

    const today = new Date();
    const mondayOffset = (today.getDay() + 6) % 7;
    const monday = new Date(today);
    monday.setHours(12, 0, 0, 0);
    monday.setDate(today.getDate() - mondayOffset);

    weekStrip.replaceChildren();

    for (let index = 0; index < 7; index += 1) {
      const date = new Date(monday);
      date.setDate(monday.getDate() + index);
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      const complete = questHistory.includes(key);
      const isToday = key === todayKey();

      const day = document.createElement('span');
      day.className = 'week-day' + (complete ? ' complete' : '') + (isToday ? ' today' : '');
      day.innerHTML = `<small>${date.toLocaleDateString(undefined, { weekday: 'narrow' })}</small><strong>${complete ? '✓' : date.getDate()}</strong>`;
      weekStrip.append(day);
    }
  }

  function updateVictoryState() {
    completedCount.textContent = totalVictories;

    let count = 0;
    const date = new Date();
    for (let index = 0; index < 60; index += 1) {
      const key = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
      if (questHistory.includes(key)) {
        count += 1;
        date.setDate(date.getDate() - 1);
      } else if (count === 0) {
        date.setDate(date.getDate() - 1);
      } else {
        break;
      }
    }
    streakValue = count;
    questStreakDisplay.textContent = count;

    if (totalVictories >= 6) questRank.textContent = 'Legend quest';
    else if (totalVictories >= 3) questRank.textContent = 'Explorer quest';
    else questRank.textContent = 'Trail quest';

    updateWeekStrip();
  }

  function createConfetti() {
    const colors = ['#77a98f', '#d4b46b', '#e6a27d', '#f4f1e8'];
    const burst = document.createElement('div');
    burst.className = 'confetti-burst';
    burst.setAttribute('aria-hidden', 'true');

    for (let index = 0; index < 22; index += 1) {
      const piece = document.createElement('span');
      piece.style.setProperty('--x', (Math.random() * 240 - 120) + 'px');
      piece.style.setProperty('--y', (Math.random() * -210 - 30) + 'px');
      piece.style.setProperty('--r', (Math.random() * 540 - 270) + 'deg');
      piece.style.background = colors[index % colors.length];
      piece.style.animationDelay = (Math.random() * 140) + 'ms';
      burst.append(piece);
    }

    questCard.append(burst);
    window.setTimeout(() => burst.remove(), 1100);
  }

  async function loadChallenge(rememberVictory = false) {
    if (rememberVictory) {
      victoryBanner.querySelector('span').textContent = 'Victory remembered';
      victoryBanner.querySelector('strong').textContent = 'Your completed quest stays with you.';
      victoryBanner.classList.add('show');
      questCard.classList.remove('quest-won');
      window.setTimeout(() => victoryBanner.classList.remove('show'), 3200);
    } else {
      victoryBanner.classList.remove('show');
      questCard.classList.remove('quest-won');
    }

    currentQuestComplete = false;
    completeButton.textContent = 'Complete quest ✓';
    completeButton.classList.remove('completed-action');
    completeButton.setAttribute('aria-pressed', 'false');

    try {
      challengeText.textContent = 'Choosing a tiny quest…';
      const params = new URLSearchParams({ random: 'true' });
      if (selectedCategory) params.set('category', selectedCategory);

      const response = await fetch('/api/challenge?' + params.toString(), { cache: 'no-store' });
      if (!response.ok) throw new Error('Challenge unavailable');

      const data = await response.json();
      if (data.challenge === lastQuest) {
        data.challenge = 'Do five minutes of stretching before returning to your day.';
      }

      lastQuest = data.challenge;
      challengeText.textContent = data.challenge;

      const questMeta = document.querySelector('#quest-rank');
      questMeta.textContent = data.category ? data.category + ' quest' : 'Trail quest';
      document.querySelector('.quest-symbol').textContent = data.icon || '✦';
    } catch (error) {
      challengeText.textContent = 'Take a ten-minute walk without checking your phone.';
      document.querySelector('#quest-rank').textContent = 'Wellness quest';
    }

    const progress = JSON.parse(localStorage.getItem('dream-progress') || '{}');
    const xpValue = Number(progress.xp || 0);
    questXp.textContent = xpValue;
    questLevel.textContent = Math.floor(xpValue / 100) + 1;

    completeButton.focus({ preventScroll: true });
  }

  updateVictoryState();
  loadChallenge(false);

  categoryButtons.forEach(button => {
    button.addEventListener('click', () => {
      categoryButtons.forEach(candidate => candidate.classList.remove('active'));
      button.classList.add('active');
      selectedCategory = button.dataset.category;
      loadChallenge(currentQuestComplete);
    });
  });

  challengeButton.addEventListener('click', () => loadChallenge(currentQuestComplete));

  completeButton.addEventListener('click', () => {
    const key = todayKey();
    if (questHistory.includes(key)) {
      currentQuestComplete = true;
      completeButton.textContent = 'Completed today ✓';
      completeButton.classList.add('completed-action');
      completeButton.disabled = true;
      return;
    }

    currentQuestComplete = true;
    totalVictories += 1;
    localStorage.setItem('dream-quest-victories', String(totalVictories));

    if (!questHistory.includes(key)) questHistory.push(key);
    questHistory = questHistory.slice(-60);
    localStorage.setItem('dream-quest-history', JSON.stringify(questHistory));

    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayKey = `${yesterday.getFullYear()}-${String(yesterday.getMonth() + 1).padStart(2, '0')}-${String(yesterday.getDate()).padStart(2, '0')}`;
    streakValue = questHistory.includes(yesterdayKey) ? streakValue + 1 : 1;
    localStorage.setItem('dream-quest-streak', String(streakValue));

    const progress = JSON.parse(localStorage.getItem('dream-progress') || '{}');
    progress.xp = Number(progress.xp || 0) + 25;
    progress.lastActiveDate = key;
    localStorage.setItem('dream-progress', JSON.stringify(progress));
    questXp.textContent = Number(progress.xp || 0);
    questLevel.textContent = Math.floor(Number(progress.xp || 0) / 100) + 1;

    questCard.classList.add('quest-won');
    victoryBanner.querySelector('span').textContent = 'Victory';
    victoryBanner.querySelector('strong').textContent = 'Quest conquered. +25 XP';
    victoryBanner.classList.add('show');
    completeButton.textContent = 'Quest conquered ✓';
    completeButton.classList.add('completed-action');
    completeButton.setAttribute('aria-pressed', 'true');
    updateVictoryState();
    createConfetti();
  });

  currentQuestComplete = questHistory.includes(todayKey());
  if (currentQuestComplete) {
    completeButton.textContent = 'Completed today ✓';
    completeButton.classList.add('completed-action');
    completeButton.disabled = true;
    completeButton.setAttribute('aria-pressed', 'true');
    questCard.classList.add('quest-won');
  } else {
    completeButton.textContent = 'Complete quest ✓';
    completeButton.classList.remove('completed-action');
    completeButton.disabled = false;
    completeButton.setAttribute('aria-pressed', 'false');
  }
}
