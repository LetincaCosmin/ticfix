import assert from 'node:assert/strict';
import { beforeEach, test } from 'node:test';
import vm from 'node:vm';
import { getTheme, setTheme, toggleTheme, subscribeTheme, THEME_INIT_SCRIPT } from '../src/lib/theme.ts';

let saved;
beforeEach(() => {
  saved = new Map();
  globalThis.document = { documentElement: { dataset: {}, style: {} } };
  globalThis.window = new EventTarget();
  window.localStorage = { getItem: key => saved.get(key) ?? null, setItem: (key, value) => saved.set(key, value) };
});

test('repeated toggles read the visible theme and persist each choice', () => {
  document.documentElement.dataset.theme = 'dark';
  toggleTheme();
  assert.equal(getTheme(), 'light');
  assert.equal(saved.get('ticfix-theme'), 'light');
  toggleTheme();
  assert.equal(getTheme(), 'dark');
  assert.equal(saved.get('ticfix-theme'), 'dark');
  // Changing the DOM between clicks must not leave the handler using stale state.
  document.documentElement.dataset.theme = 'light';
  toggleTheme();
  assert.equal(getTheme(), 'dark');
});

test('theme still changes if local storage is blocked', () => {
  window.localStorage.setItem = () => { throw new Error('Storage blocked'); };
  setTheme('light');
  assert.equal(getTheme(), 'light');
  assert.equal(document.documentElement.style.colorScheme, 'light');
});

test('subscribers receive updates and unsubscribe cleanly', () => {
  let updates = 0;
  const unsubscribe = subscribeTheme(() => updates++);
  setTheme('light');
  assert.equal(updates, 1);
  unsubscribe();
  setTheme('dark');
  assert.equal(updates, 1);
});

test('saved preferences are restored before paint; invalid values fall back to dark', () => {
  for (const [stored, expected] of [['light', 'light'], ['dark', 'dark'], ['invalid', 'dark'], [null, 'dark']]) {
    vm.runInNewContext(THEME_INIT_SCRIPT, { document, localStorage: { getItem: () => stored } });
    assert.equal(document.documentElement.dataset.theme, expected);
    assert.equal(document.documentElement.style.colorScheme, expected);
  }
});

test('theme changes in another tab synchronize without writing back', () => {
  let updates = 0;
  const unsubscribe = subscribeTheme(() => updates++);
  const event = new Event('storage');
  Object.assign(event, { key: 'ticfix-theme', newValue: 'light' });
  window.dispatchEvent(event);
  assert.equal(getTheme(), 'light');
  assert.equal(updates, 1);
  assert.equal(saved.size, 0);
  unsubscribe();
});
