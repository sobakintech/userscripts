// ==UserScript==
// @name         YouTube saved indicator
// @namespace    youtube-saved-indicator
// @version      1.0.3
// @description  Fills in the Save button when the video is already in one of your playlists.
// @icon         https://www.google.com/s2/favicons?sz=64&domain=youtube.com
// @match        https://www.youtube.com/*
// @run-at       document-idle
// @noframes
// @grant        none
// @author       sobakintech
// @license      MIT
// @homepageURL  https://github.com/sobakintech/userscripts/tree/main/youtube-saved-indicator
// @supportURL   https://github.com/sobakintech/userscripts/issues
// @downloadURL  https://raw.githubusercontent.com/sobakintech/userscripts/main/youtube-saved-indicator/youtube-saved-indicator.user.js
// @updateURL    https://raw.githubusercontent.com/sobakintech/userscripts/main/youtube-saved-indicator/youtube-saved-indicator.user.js
// ==/UserScript==

(() => {
  'use strict';

  const SAVED_ATTRIBUTE = 'data-video-saved';
  const OUTLINE_START = 'M19 2H5a2 2 0 00-2 2v16.887';
  const FILLED = 'M19 2H5a2 2 0 00-2 2v16.887c0 1.266 1.382 2.048 2.469 1.399L12 18.366l6.531 3.919c1.087.652 2.469-.131 2.469-1.397V4a2 2 0 00-2-2Z';

  // Matching the icon in CSS keeps it filled however often YouTube redraws the button.
  const style = document.createElement('style');
  style.textContent = `
    html[${SAVED_ATTRIBUTE}] ytd-watch-metadata path[d^="${OUTLINE_START}"] {
      d: path("${FILLED}");
    }
  `;
  document.head.append(style);

  let currentVideoId = null;
  let checkedVideoId = null;
  let latestCheck = 0;

  const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

  const videoIdFromUrl = () =>
    location.pathname === '/watch' ? new URLSearchParams(location.search).get('v') : null;

  const showSaved = (saved) => document.documentElement.toggleAttribute(SAVED_ATTRIBUTE, saved);

  // YouTube's own app sends the request, so it handles signing in and account switching.
  async function fetchPlaylists(videoId) {
    const app = document.querySelector('ytd-app');
    const detail = {
      actionName: 'yt-service-request',
      args: [app, {
        commandMetadata: {
          webCommandMetadata: { sendPost: true, apiUrl: '/youtubei/v1/playlist/get_add_to_playlist' },
        },
        addToPlaylistServiceEndpoint: { videoId },
      }],
      optionalAction: false,
      returnValue: [],
    };
    app.dispatchEvent(new CustomEvent('yt-action', { bubbles: true, composed: true, detail }));

    const response = await detail.returnValue[0]?.ajaxPromise;
    const playlists = response?.data?.contents?.[0]?.addToPlaylistRenderer?.playlists;
    if (!playlists) throw new Error('YouTube did not return the playlists');
    return playlists.map((playlist) => playlist.playlistAddToOptionRenderer);
  }

  // Right after a page load YouTube's app isn't ready to send requests yet, so keep trying.
  async function check() {
    const videoId = currentVideoId;
    if (!videoId) return;

    const thisCheck = ++latestCheck;
    let lastError;
    for (let attempt = 0; attempt < 10; attempt++) {
      if (attempt > 0) await wait(Math.min(250 * 2 ** (attempt - 1), 4000));
      if (thisCheck !== latestCheck) return;
      if (window.ytcfg?.get('LOGGED_IN') === false) return;

      try {
        const playlists = await fetchPlaylists(videoId);
        if (thisCheck !== latestCheck) return;
        checkedVideoId = videoId;
        showSaved(playlists.some((playlist) => playlist?.containsSelectedVideos === 'ALL'));
        return;
      } catch (error) {
        lastError = error;
      }
    }
    console.warn('[YouTube saved indicator]', lastError);
  }

  function onNavigate() {
    const videoId = videoIdFromUrl();
    if (videoId === currentVideoId) return;
    currentVideoId = videoId;
    checkedVideoId = null;
    latestCheck++;
    showSaved(false);
    check();
  }

  // Every playlist change on the page goes through this request. The first check
  // can return the old state, so check a second time.
  new PerformanceObserver((list) => {
    if (list.getEntries().some((entry) => entry.name.includes('/browse/edit_playlist'))) {
      setTimeout(check, 300);
      setTimeout(check, 2000);
    }
  }).observe({ type: 'resource' });

  document.addEventListener('yt-navigate-finish', onNavigate);
  // A tab opened in the background may not finish loading until it's looked at.
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && checkedVideoId !== currentVideoId) check();
  });
  onNavigate();
})();
