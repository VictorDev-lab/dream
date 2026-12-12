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
  const trailProgress = document.querySelector('#trail-progress');
  const questRank = document.querySelector('#quest-rank');
  const trailSteps = [...document.querySelectorAll('.trail-step')];

  let totalVictories = Number(localStorage.getItem('dream-quest-victories') || 0);
  let currentQuestComplete = false;
  let lastQuest = '';

  function updateVictoryState() {
    completedCount.textContent = totalVictories;

    const progress = Math.min(100, 18 + totalVictories * 14);
    trailProgress.style.width = progress + '%';
    trailProgress.style.height = progress + '%';

    trailSteps.forEach((step, index) => {
      step.classList.toggle('active', index === 0 || (index === 1 && totalVictories >= 2) || (index === 2 && totalVictories >= 5));
    });

    if (totalVictories >= 6) questRank.textContent = 'Legend quest';
    else if (totalVictories >= 3) questRank.textContent = 'Explorer quest';
    else questRank.textContent = 'Trail quest';
  }

  function createConfetti() {
    const colors = ['#77a98f', '#d4b46b', '#e6a27d', '#f4f1e8'];
    const burst = document.createElement('div');
    burst.className = 'confetti-burst';
    burst.setAttribute('aria-hidden', 'true');

    for (let index = 0; index < 18; index += 1) {
      const piece = document.createElement('span');
      piece.style.setProperty('--x', (Math.random() * 220 - 110) + 'px');
      piece.style.setProperty('--y', (Math.random() * -180 - 40) + 'px');
      piece.style.setProperty('--r', (Math.random() * 540 - 270) + 'deg');
      piece.style.background = colors[index % colors.length];
      piece.style.animationDelay = (Math.random() * 120) + 'ms';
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

    try {
      challengeText.textContent = 'Choosing a tiny quest…';
      const response = await fetch('/api/challenge', { cache: 'no-store' });
      if (!response.ok) throw new Error('Challenge unavailable');

      const data = await response.json();
      if (data.challenge === lastQuest) {
        const responseAgain = await fetch('/api/challenge', { cache: 'no-store' });
        if (responseAgain.ok) {
          const next = await responseAgain.json();
          data.challenge = next.challenge;
        }
      }

      lastQuest = data.challenge;
      challengeText.textContent = data.challenge;
    } catch (error) {
      challengeText.textContent = 'Take a ten-minute walk without checking your phone.';
    }

    completeButton.focus({ preventScroll: true });
  }

  updateVictoryState();
  loadChallenge(false);

  challengeButton.addEventListener('click', () => {
    loadChallenge(currentQuestComplete);
  });

  completeButton.addEventListener('click', () => {
    if (currentQuestComplete) return;

    currentQuestComplete = true;
    totalVictories += 1;
    localStorage.setItem('dream-quest-victories', String(totalVictories));

    const progress = JSON.parse(localStorage.getItem('dream-progress') || '{}');
    progress.xp = Number(progress.xp || 0) + 25;
    progress.lastActiveDate = new Date().toISOString().slice(0, 10);
    localStorage.setItem('dream-progress', JSON.stringify(progress));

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
}
