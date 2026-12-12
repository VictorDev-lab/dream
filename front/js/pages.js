const quoteText = document.querySelector('#quote-text');
const quoteBy = document.querySelector('#quote-by');
const quoteButton = document.querySelector('#new-quote');

async function loadQuote() {
  const response = await fetch('/api/inspiration');
  if (!response.ok) return;

  const quote = await response.json();
  quoteText.textContent = '“' + quote.text + '”';
  quoteBy.textContent = '— ' + quote.by;
}

if (quoteButton) {
  loadQuote();
  quoteButton.addEventListener('click', loadQuote);
}

const challengeText = document.querySelector('#challenge-text');
const challengeButton = document.querySelector('#new-challenge');
const completeButton = document.querySelector('#complete-challenge');

async function loadChallenge() {
  const response = await fetch('/api/challenge');
  if (!response.ok) return;

  const data = await response.json();
  challengeText.textContent = data.challenge;
}

if (challengeButton) {
  loadChallenge();
  challengeButton.addEventListener('click', loadChallenge);

  completeButton.addEventListener('click', () => {
    completeButton.textContent = 'Quest complete — excellent!';
    completeButton.classList.add('completed-action');
  });
}
