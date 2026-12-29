// ==UserScript==
// @name         Gmail middle click
// @namespace    gmail-middle-click
// @version      1.0.2
// @description  Middle click an email in the list to open it in a new background tab.
// @icon         https://www.google.com/s2/favicons?sz=64&domain=mail.google.com
// @match        https://mail.google.com/mail/*
// @run-at       document-start
// @noframes
// @grant        GM_openInTab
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

  const threadIdAt = (target) => {
    if (!(target instanceof Element) || target.closest('a[href]')) return null;
    const thread = target.closest('tr.zA')?.querySelector('[data-legacy-thread-id]');
    return thread?.getAttribute('data-legacy-thread-id') || null;
  };

  // Keeps the current label or search, minus the page number, open email and compose window.
  const currentList = () =>
    location.hash
      .replace(/\?.*$/, '')
      .replace(/\/(?:[A-Za-z]{20,}|[0-9a-f]{16})$/, '')
      .replace(/\/p\d+$/, '') || '#inbox';

  const emailUrl = (threadId) =>
    `${location.origin}${location.pathname}${currentList()}/${threadId}`;

  const block = (event) => {
    event.preventDefault();
    event.stopImmediatePropagation();
  };

  // Blocking the press stops the browser's autoscroll from starting.
  for (const type of ['mousedown', 'mouseup']) {
    window.addEventListener(type, (event) => {
      if (event.button === MIDDLE_BUTTON && threadIdAt(event.target)) block(event);
    }, true);
  }

  window.addEventListener('auxclick', (event) => {
    if (event.button !== MIDDLE_BUTTON) return;
    const threadId = threadIdAt(event.target);
    if (!threadId) return;
    block(event);
    GM_openInTab(emailUrl(threadId), { active: false, insert: true, setParent: true });
  }, true);
})();
