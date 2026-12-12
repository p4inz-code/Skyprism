/* Preview only: switch the screen and the preview width. No game code here. */

const tabs = Array.from(document.querySelectorAll('.tab'));
const panels = Array.from(document.querySelectorAll('.screen'));
const chips = Array.from(document.querySelectorAll('.chip'));
const stage = document.querySelector('#stage');

function showScreen(name) {
  for (const tab of tabs) {
    tab.setAttribute('aria-selected', String(tab.dataset.screen === name));
  }
  for (const panel of panels) {
    panel.hidden = panel.id !== `panel-${name}`;
  }
  if (stage) {
    stage.dataset.screen = name;
  }
}

for (const tab of tabs) {
  tab.addEventListener('click', () => showScreen(tab.dataset.screen));
}

tabs.forEach((tab, index) => {
  tab.addEventListener('keydown', (event) => {
    if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return;
    event.preventDefault();
    const next = tabs[(index + (event.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length];
    next.focus();
    next.click();
  });
});

if (stage) {
  for (const chip of chips) {
    chip.addEventListener('click', () => {
      for (const other of chips) {
        other.setAttribute('aria-pressed', String(other === chip));
      }
      stage.dataset.widthMode = chip.dataset.width;
    });
  }
}
