// ==UserScript==
// @name         Gmail middle click
// @namespace    gmail-middle-click
// @version      1.1.0
// @description  Middle click emails, folders, labels and buttons in Gmail to open them in a new tab, and right click an email to do the same.
// @icon         https://www.google.com/s2/favicons?sz=64&domain=mail.google.com
// @match        https://mail.google.com/mail/*
// @run-at       document-start
// @noframes
// @grant        GM_openInTab
// @grant        GM_addStyle
// @author       sobakintech
// @license      MIT
// @homepageURL  https://github.com/sobakintech/userscripts/tree/main/gmail-middle-click
// @supportURL   https://github.com/sobakintech/userscripts/issues
// @downloadURL  https://raw.githubusercontent.com/sobakintech/userscripts/main/gmail-middle-click/gmail-middle-click.user.js
// @updateURL    https://raw.githubusercontent.com/sobakintech/userscripts/main/gmail-middle-click/gmail-middle-click.user.js
// ==/UserScript==

(() => {
  'use strict';

  const MIDDLE_BUTTON = 1;
  const NEW_WINDOW_ICON = '.J-N-JX.zn';

  // In the sidebar only the text is a link. This stretches it over the whole row, so the
  // browser's own middle click, Ctrl+click and right click menu work there.
  GM_addStyle(`
    .aeN .TN a.n0::after { content: ""; position: absolute; inset: 0; z-index: 1; }
    .aeN .TN > .TH, .aeN .TN > .nL { z-index: 2; }
  `);

  const pageUrl = (hash) => `${location.origin}${location.pathname}${hash}`;

  // The current label or search with its page number, minus any open email or compose window.
  const currentPage = () =>
    location.hash
      .replace(/\?.*$/, '')
      .replace(/\/(?:[A-Za-z]{20,}|[0-9a-f]{16})$/, '') || '#inbox';

  const currentList = () => currentPage().replace(/\/p\d+$/, '');

  const threadIdOf = (row) =>
    row?.querySelector('[data-legacy-thread-id]')?.getAttribute('data-legacy-thread-id') || null;

  const emailUrl = (threadId) => threadId && pageUrl(`${currentList()}/${threadId}`);

  const labelUrl = (name) => {
    const inSidebar = [...document.querySelectorAll('.aeN a.n0')].find((link) =>
      link.textContent.trim() === name ||
      decodeURIComponent(link.hash.replace(/\+/g, ' ')) === `#label/${name}`);
    return inSidebar?.href || pageUrl(`#label/${encodeURIComponent(name).replace(/%20/g, '+')}`);
  };

  const pagerUrl = (button) => {
    if (button.getAttribute('aria-disabled') === 'true') return null;
    const [newer] = button.parentElement.querySelectorAll('.amD');
    const page = Number(currentPage().match(/\/p(\d+)$/)?.[1] || 1) + (button === newer ? -1 : 1);
    if (page < 1) return null;
    return pageUrl(page === 1 ? currentList() : `${currentList()}/p${page}`);
  };

  const TARGETS = [
    ['tr.zA .at[title]', (chip) => labelUrl(chip.title)],
    ['tr.zA', (row) => emailUrl(threadIdOf(row))],
    ['.hN[data-name]', (chip) => labelUrl(chip.dataset.name)],
    ['[role="button"][gh="cm"]', () => pageUrl(`${currentPage()}?compose=new`)],
    ['.lS[act="19"]', () => pageUrl(currentPage())],
    ['.amD[role="button"]', pagerUrl],
    ['button.Tj', () => pageUrl('#settings/general')],
  ];

  const urlAt = (target) => {
    if (!(target instanceof Element) || target.closest('a[href]')) return null;
    for (const [selector, toUrl] of TARGETS) {
      const match = target.closest(selector);
      if (match) return toUrl(match);
    }
    return null;
  };

  const openTab = (url) => GM_openInTab(url, { active: false, insert: true, setParent: true });

  const block = (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  // Blocking the press stops the browser's autoscroll from starting.
  for (const type of ['mousedown', 'mouseup']) {
    window.addEventListener(type, (event) => {
      if (event.button === MIDDLE_BUTTON && urlAt(event.target)) block(event);
    }, true);
  }

  window.addEventListener('auxclick', (event) => {
    if (event.button !== MIDDLE_BUTTON) return;
    const url = urlAt(event.target);
    if (!url) return;
    block(event);
    openTab(url);
  }, true);

  let menuUrls = [];
  let latestMenu = 0;

  // Like Gmail's own menu items, this covers every ticked email if the clicked one is ticked.
  const menuRows = (row) => {
    const ticked = [...document.querySelectorAll('tr.zA')].filter((other) =>
      other.offsetParent && other.querySelector('[role="checkbox"][aria-checked="true"]'));
    return ticked.includes(row) ? ticked : [row];
  };

  const addMenuItem = (newWindowItem) => {
    if (newWindowItem.previousElementSibling?.hasAttribute('data-open-in-tab')) return;

    const item = newWindowItem.cloneNode(true);
    item.removeAttribute('id');
    item.setAttribute('data-open-in-tab', '');
    item.classList.remove('J-N-JT');
    item.querySelector(NEW_WINDOW_ICON).nextSibling.textContent = 'Open in new tab';

    item.addEventListener('mouseenter', () => item.classList.add('J-N-JT'));
    item.addEventListener('mouseleave', () => item.classList.remove('J-N-JT'));
    for (const type of ['mousedown', 'mouseup']) {
      item.addEventListener(type, (event) => event.stopPropagation());
    }
    item.addEventListener('click', (event) => {
      event.stopPropagation();
      item.classList.remove('J-N-JT');
      menuUrls.forEach(openTab);
      // Gmail closes its menu when something outside it is pressed.
      document.body.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));
    });
    newWindowItem.before(item);
  };

  window.addEventListener('contextmenu', async (event) => {
    const row = event.target instanceof Element && event.target.closest('tr.zA');
    if (!row) return;
    const thisMenu = ++latestMenu;
    menuUrls = menuRows(row).map((other) => emailUrl(threadIdOf(other))).filter(Boolean);
    if (!menuUrls.length) return;

    for (let attempt = 0; attempt < 40 && thisMenu === latestMenu; attempt++) {
      const newWindowItem = [...document.querySelectorAll(`[role="menuitem"] ${NEW_WINDOW_ICON}`)]
        .map((icon) => icon.closest('[role="menuitem"]'))
        .find((item) => item.offsetParent && !item.hasAttribute('data-open-in-tab'));
      if (newWindowItem) {
        addMenuItem(newWindowItem);
        return;
      }
      await new Promise((resolve) => setTimeout(resolve, 25));
    }
  }, true);
})();
