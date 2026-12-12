const savedTheme = localStorage.getItem('dream-theme');
const preferredTheme = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  localStorage.setItem('dream-theme', theme);

  const button = document.querySelector('#theme-toggle');
  if (button) {
    button.textContent = theme === 'dark' ? '☀️' : '🌙';
    button.setAttribute('aria-label', theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
  }
}

applyTheme(savedTheme || preferredTheme);

document.addEventListener('DOMContentLoaded', () => {
  const topbar = document.querySelector('.topbar');
  if (topbar) {
    const controls = document.createElement('div');
    controls.className = 'topbar-controls';

    const status = topbar.querySelector('.status');
    if (status) status.classList.add('theme-status');

    const button = document.createElement('button');
    button.id = 'theme-toggle';
    button.className = 'theme-toggle';
    button.type = 'button';

    button.addEventListener('click', () => {
      applyTheme(document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark');
    });

    controls.append(status || document.createComment('status'), button);
    topbar.append(controls);
    applyTheme(document.documentElement.dataset.theme);
  }
});
