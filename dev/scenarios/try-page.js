// The pause menu's Try options page as the player sees it (2026-10-06, the re-cut for the bodies): opened over a running dojo, the page's
// text returned. With --screenshot the whole window is saved.
//   node dev/tools/run.mjs dev/scenarios/try-page.js --size 1280x900 --screenshot try_page
Game.startPlayground(9); __run(0.5); Variant.build(); Menu.open('try');
// (the menu fades in on the real clock, which the harness doesn't run: the screenshot would catch it half there)
for (const el of [document.getElementById('try'), document.querySelector('#try > .panel')]) if (el) { el.style.animation = 'none'; el.style.opacity = '1'; }
const rows = [...document.querySelectorAll('#try .try-g, #try .try-row')].map((r) => r.classList.contains('try-g') ? `## ${r.textContent}` : `${r.querySelector('.try-h').textContent}: [${[...r.querySelectorAll('.try-opt')].map((b) => (b.getAttribute('aria-pressed') === 'true' ? '*' : '') + b.textContent).join(' | ')}] ${r.querySelector('.try-what').textContent}`);
return { rows, hud: Variant.active(), picks: Variant.picks() };
