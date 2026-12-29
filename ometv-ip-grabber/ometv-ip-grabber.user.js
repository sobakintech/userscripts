// ==UserScript==
// @name         OmeTV IP Grabber
// @namespace    sobakintech
// @version      4
// @description  See the IP addresses of strangers on ome.tv.
// @match        *://ome.tv/*
// @match        *://*.ome.tv/*
// @run-at       document-start
// @grant        none
// @author       sobakintech
// @license      MIT
// @homepageURL  https://github.com/sobakintech/userscripts/tree/main/ometv-ip-grabber
// @supportURL   https://github.com/sobakintech/userscripts/issues
// @downloadURL  https://raw.githubusercontent.com/sobakintech/userscripts/main/ometv-ip-grabber/ometv-ip-grabber.user.js
// @updateURL    https://raw.githubusercontent.com/sobakintech/userscripts/main/ometv-ip-grabber/ometv-ip-grabber.user.js
// ==/UserScript==

(() => {
  'use strict';

  // Geo/ISP lookup for a detected IP.
  //
  // We resolve each srflx IP to a location + network via ipwho.is: it's HTTPS (ome.tv is HTTPS),
  // CORS-enabled, and keyless, so a plain `fetch` works with the userscript's `grant: none`. Results
  // are cached per IP for the page's lifetime so re-encountering the same stranger (or a repeat
  // candidate) doesn't re-hit the API.

  const cache = new Map(); // ip -> Promise<info|null>
  const ENDPOINT = (ip) => `https://ipwho.is/${encodeURIComponent(ip)}`;

  // Normalize ipwho.is's payload into the flat shape the UI renders. Returns null on any failure
  // (network error, rate limit, `success:false`) so callers can just fall back to showing the bare IP.
  function normalize(d) {
    if (!d || d.success === false) return null;
    const conn = d.connection || {};
    return {
      city: d.city || '',
      region: d.region || '',
      country: d.country || '',
      isp: conn.isp || conn.org || '',
    };
  }

  function lookup(ip) {
    if (cache.has(ip)) return cache.get(ip);
    const p = fetch(ENDPOINT(ip), { referrerPolicy: 'no-referrer' })
      .then((r) => (r.ok ? r.json() : null))
      .then(normalize)
      .catch(() => null);
    cache.set(ip, p);
    return p;
  }

  // WebRTC IP sniffer for ome.tv.
  //
  // ome.tv pairs you with a stranger over a direct browser-to-browser WebRTC connection. To find a path
  // between the two peers, each side runs ICE: it gathers candidate transport addresses and sends them to
  // the other side. The candidate we care about is the remote peer's *server-reflexive* one (`typ srflx`),
  // the address a STUN server saw the peer arrive from, i.e. its real public IP. Those remote candidates
  // reach us either trickled in through `RTCPeerConnection.addIceCandidate`, or baked into the SDP passed
  // to `setRemoteDescription`. We hook both.
  //
  // An ICE candidate line is space-delimited and fixed-layout (RFC 5245):
  //
  //   candidate:<foundation> <component> <proto> <priority> <IP> <port> typ <cand-type> raddr <..> ...
  //   index:     0            1           2       3          4    5      6   7          ...
  //
  // so the IP is field[4] and the type follows the `typ` keyword. We parse it structurally and fall back
  // to an IPv4 regex if a browser ever reorders things. Only `srflx`/`prflx` (public reflexive) candidates
  // are reported; `host` candidates are LAN IPs or mDNS `.local` placeholders and `relay` is just the TURN
  // server, neither of which is the stranger's real address.
  //
  // This module is logic-only: every detected IP is pushed to subscribers and dispatched as a
  // `ometv-ip` CustomEvent on `window`, so a separate UI layer can render it without touching this code.

  const DEBUG = false;
  const log = (...a) => DEBUG && console.log('[OmeTV IP]', ...a);

  const IPV4 = /^(?:(?:25[0-5]|2[0-4]\d|[01]?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d?\d)$/;
  const IPV4_G = /(?:(?:25[0-5]|2[0-4]\d|[01]?\d?\d)\.){3}(?:25[0-5]|2[0-4]\d|[01]?\d?\d)/g;

  // The reflexive candidate types that expose the peer's public address.
  const PUBLIC_TYPES = new Set(['srflx', 'prflx']);

  function isPrivateIP(ip) {
    const p = ip.split('.').map(Number);
    return (
      p[0] === 10 ||
      p[0] === 127 ||
      (p[0] === 172 && p[1] >= 16 && p[1] <= 31) ||
      (p[0] === 192 && p[1] === 168) ||
      (p[0] === 169 && p[1] === 254) ||
      (p[0] === 100 && p[1] >= 64 && p[1] <= 127)
    );
  }

  // Pull { ip, type } out of a single candidate line, or null if it isn't a usable public candidate.
  function parseCandidate(line) {
    if (typeof line !== 'string' || line.indexOf('candidate:') === -1) return null;

    const fields = line.split(' ');
    const typIdx = fields.indexOf('typ');
    const type = typIdx !== -1 ? fields[typIdx + 1] : null;
    if (!type || !PUBLIC_TYPES.has(type)) return null;

    let ip = fields[4];
    if (!IPV4.test(ip || '')) {
      const m = line.match(IPV4_G);
      ip = m ? m[0] : null;
    }
    if (!ip || isPrivateIP(ip)) return null;

    return { ip, type };
  }

  // --- subscriber plumbing (what the UI layer hooks into) ---------------------------------------------

  const subscribers = new Set();
  const history = [];

  function emit(hit) {
    history.push(hit);
    console.log(`[OmeTV IP] ${hit.ip} (${hit.type})`);
    for (const cb of subscribers) {
      try {
        cb(hit);
      } catch (e) {}
    }
    try {
      window.dispatchEvent(new CustomEvent('ometv-ip', { detail: hit }));
    } catch (e) {}
  }

  // Scan any candidate string; dedupe per peer connection so one stranger's repeats don't spam.
  function inspect(line, seen) {
    const parsed = parseCandidate(line);
    if (!parsed || seen.has(parsed.ip)) return;
    seen.add(parsed.ip);
    emit({ ...parsed, at: Date.now() });
  }

  // Wrap a single RTCPeerConnection instance so we see the remote peer's candidates.
  function hookConnection(pc) {
    const seen = new Set();

    const realAddIce = pc.addIceCandidate.bind(pc);
    pc.addIceCandidate = function (candidate, ...rest) {
      try {
        const line = typeof candidate === 'string' ? candidate : candidate && candidate.candidate;
        if (line) inspect(line, seen);
      } catch (e) {}
      return realAddIce(candidate, ...rest);
    };

    const realSetRemote = pc.setRemoteDescription.bind(pc);
    pc.setRemoteDescription = function (desc, ...rest) {
      try {
        const sdp = (desc && desc.sdp) || '';
        for (const l of sdp.split(/\r?\n/)) {
          if (l.startsWith('a=candidate:')) inspect(l.slice(2), seen);
        }
      } catch (e) {}
      return realSetRemote(desc, ...rest);
    };

    return pc;
  }

  function installSniffer() {
    const Original = window.RTCPeerConnection || window.webkitRTCPeerConnection;
    if (!Original) {
      log('no RTCPeerConnection in this environment');
      return;
    }

    // Replace the global constructor so every connection ome.tv opens is hooked. Doing this at
    // document-start means we win before ome.tv captures its own reference.
    function Patched(...args) {
      const pc = new Original(...args);
      return hookConnection(pc);
    }
    Patched.prototype = Original.prototype;

    try {
      window.RTCPeerConnection = Patched;
      if ('webkitRTCPeerConnection' in window) window.webkitRTCPeerConnection = Patched;
      log('RTCPeerConnection hook installed at document-start');
    } catch (e) {
      log('failed to install hook', e);
    }

    // Public API for the (separate) UI layer.
    window.OmeTVIPGrabber = {
      onIP(cb) {
        subscribers.add(cb);
        return () => subscribers.delete(cb);
      },
      getLast: () => history[history.length - 1] || null,
      getHistory: () => history.slice(),
    };
  }

  // Show the connected peer's IP by injecting it straight into ome.tv's own "Connection established."
  // chat line, with no separate UI.
  //
  // That system line is uniquely built from `i.flag.message-flag` (the peer's country flag) next to
  // `span.tr-country` (the country name); regular chat messages have neither. Because the line already
  // *is* the peer's country, appending the IP right after the country name pairs IP and country
  // perfectly, so the whole class of "which IP goes with which flag" timing bugs disappears.
  //
  // The srflx IP comes from the sniffer (window.OmeTVIPGrabber). The IP is detected during ICE, a beat
  // before ome.tv renders this line, so it's normally ready when the line appears; we also handle the
  // reverse order by remembering the line until the IP arrives.
  //
  // Right after the IP we show a "City, Region, Country · ISP" summary from the lookup above, so the
  // whole picture sits inline in the connect line with nothing to hover or open.

  const STYLE_ID = 'ometv-ip-style';
  const INJECT = 'ometv-ip-inject';
  const SEP = 'ometv-ip-sep';
  const SUMMARY = 'ometv-ip-summary';
  const ACCENT = '#f8834f'; // ome.tv orange

  function injectStyle() {
    if (document.getElementById(STYLE_ID)) return;
    const s = document.createElement('style');
    s.id = STYLE_ID;
    s.textContent = `
      .${INJECT}{font-family:ui-monospace,Consolas,monospace;font-weight:700;color:${ACCENT};cursor:pointer;}
      .${INJECT}:hover{text-decoration:underline;}
      .${SEP}{margin:0 6px;opacity:.4;}
      .${SUMMARY}{font-size:.85em;opacity:.7;margin-left:6px;}
      .${SUMMARY}::before{content:"·";margin-right:6px;opacity:.5;}
    `;
    document.head.appendChild(s);
  }

  let readyIP = null; // an IP detected but not yet placed in a line
  let pendingLine = null; // a country line rendered but still waiting for its IP

  function place(container, ip) {
    if (!container || container.__ometvIp) return;
    container.__ometvIp = ip;

    // A neutral separator dot, kept outside the IP span so it isn't orange and doesn't underline/copy
    // when you hover the IP.
    const sep = document.createElement('span');
    sep.className = SEP;
    sep.textContent = '·';

    const span = document.createElement('span');
    span.className = INJECT;
    span.textContent = ip;
    span.title = 'Click to copy IP';
    span.addEventListener('click', (e) => {
      e.stopPropagation();
      try {
        navigator.clipboard.writeText(ip);
      } catch (_) {}
      const t = span.textContent;
      span.textContent = 'copied!';
      setTimeout(() => (span.textContent = t), 700);
    });

    const summary = document.createElement('span');
    summary.className = SUMMARY;

    const frag = document.createDocumentFragment();
    frag.append(sep, span, summary);

    const country = container.querySelector('.tr-country');
    if (country) country.after(frag);
    else container.appendChild(frag);

    // Resolve geo asynchronously; the bare IP is already visible, so this only enriches it.
    lookup(ip).then((data) => {
      if (!data) return;
      const location = [data.city, data.region, data.country].filter(Boolean).join(', ');
      summary.textContent = [location, data.isp].filter(Boolean).join(' · ');
    });
  }

  // A country line just rendered (we trigger on the country-name span, so the flag sibling is already
  // present). Inject now if we have the IP, otherwise remember the line for the next IP.
  function onCountryLine(countryEl) {
    const container = countryEl.parentElement;
    if (!container || container.__ometvIp) return;
    if (!container.querySelector('.flag, .message-flag')) return; // confirm it's the connect line
    if (readyIP) {
      place(container, readyIP);
      readyIP = null;
      pendingLine = null;
    } else {
      pendingLine = container;
    }
  }

  function onIP(ip) {
    if (pendingLine && !pendingLine.__ometvIp) {
      place(pendingLine, ip);
      pendingLine = null;
      readyIP = null;
    } else {
      readyIP = ip;
    }
  }

  // ome.tv reuses one persistent system bubble: on match it appends the flag + country into it, and on
  // disconnect it removes them again. Our injected nodes aren't ome.tv's, so they'd linger between
  // strangers, so we drop them the moment the bubble no longer has a `.tr-country`, and reset the bubble
  // so the next match re-injects cleanly.
  function cleanup() {
    for (const span of document.querySelectorAll('.' + INJECT)) {
      const bubble = span.closest('.message-bubble');
      if (!bubble || !bubble.querySelector('.tr-country')) {
        if (bubble) {
          delete bubble.__ometvIp;
          bubble.querySelectorAll('.' + SEP + ', .' + SUMMARY).forEach((el) => el.remove());
        }
        span.remove();
      }
    }
    if (pendingLine && !pendingLine.querySelector('.tr-country')) pendingLine = null;
  }

  function watch() {
    injectStyle();
    const SEL = '.tr-country';
    const attach = () => {
      const log = document.querySelector('.chat__messages');
      if (!log || log.__ometvWatch) return;
      log.__ometvWatch = true;
      new MutationObserver((muts) => {
        for (const m of muts) {
          for (const n of m.addedNodes) {
            if (n.nodeType !== 1) continue;
            if (n.matches && n.matches(SEL)) onCountryLine(n);
            if (n.querySelectorAll) n.querySelectorAll(SEL).forEach(onCountryLine);
          }
        }
        cleanup(); // ome.tv cleared the connect line (between strangers) -> drop our leftover IP
      }).observe(log, { childList: true, subtree: true });
      log.querySelectorAll(SEL).forEach(onCountryLine); // catch one already present
    };
    attach();
    setInterval(attach, 1000); // re-attach if ome.tv rebuilds the message log
  }

  function installUI() {
    const api = window.OmeTVIPGrabber;
    if (api) api.onIP((h) => onIP(h.ip));
    else window.addEventListener('ometv-ip', (e) => onIP(e.detail.ip));
    watch();
  }

  installSniffer();
  installUI();
})();
