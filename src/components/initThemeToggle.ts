export function initThemeToggle() {
  const button = document.getElementById('theme-toggle');
  if (!button) return;
  const { lightLabel, darkLabel } = button.dataset;
  if (!lightLabel || !darkLabel) return;

  const classes = document.documentElement.classList;
  const syncButton = (dark: boolean) => {
    button.setAttribute('aria-pressed', String(dark));
    button.setAttribute('aria-label', dark ? lightLabel : darkLabel);
  };

  syncButton(classes.contains('dark'));
  button.onclick = () => {
    const dark = classes.toggle('dark');
    syncButton(dark);
    try {
      localStorage.setItem('theme', dark ? 'dark' : 'light');
    } catch {}
  };
}
