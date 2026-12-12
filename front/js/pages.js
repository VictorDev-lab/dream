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

async function loadChallenge() {
  try {
    challengeText.textContent = 'Choosing a tiny quest…';
    const response = await fetch('/api/challenge', { cache: 'no-store' });
    if (!response.ok) throw new Error('Challenge unavailable');

    const data = await response.json();
    challengeText.textContent = data.challenge;
  } catch (error) {
    challengeText.textContent = 'Take a ten-minute walk without checking your phone.';
  }
}

if (challengeButton) {
  loadChallenge();
  challengeButton.addEventListener('click', loadChallenge);

  completeButton.addEventListener('click', () => {
    completeButton.textContent = 'Quest complete — excellent!';
    completeButton.classList.add('completed-action');
  });
}
