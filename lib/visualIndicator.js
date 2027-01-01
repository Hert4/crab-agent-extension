/**
 * What the user sees on the tab the agent works in: a frame around the page and a bar with a Stop button.
 *
 * It lives in a closed shadow root, so the page's CSS cannot break it and the page (and the agent's own
 * element lists) cannot reach the button. Everything is looked up by id instead of kept in variables:
 * the script can be injected twice into one page, and both copies must act on the same overlay.
 */
(function () {
  'use strict';
  if (window.__crabOverlay && Date.now() - window.__crabOverlay < 2000) return; // injected twice at once
  window.__crabOverlay = Date.now();

  const ID = 'crab-agent-overlay';
  const MAX_MISSED_HEARTBEATS = 3; // the service worker may be slow to answer; 15 s without one means it is gone
  let heartbeat = null;
  let missed = 0;

  const overlay = () => document.getElementById(ID);
  const hide = () => { clearInterval(heartbeat); overlay()?.remove(); };
  overlay()?.remove(); // left behind by the extension before a reload

  // Pixel-stepped outline: four shadows, no corners. Same look as the side panel.
  const outline = (width, color) => `box-shadow:0 -${width}px ${color},0 ${width}px ${color},-${width}px 0 ${color},${width}px 0 ${color}`;
  const HTML = `
    <style>
      .frame { position: fixed; inset: 4px; ${outline(4, '#d97757')}; }
      .bar { position: fixed; left: 50%; bottom: 20px; transform: translateX(-50%); display: flex; align-items: center; gap: 10px;
        padding: 8px 8px 8px 12px; background: #1b1f26; color: #f4f3ef; ${outline(2, '#d97757')};
        font: 500 13px/1.3 system-ui, sans-serif; white-space: nowrap; }
      button { all: unset; box-sizing: border-box; display: flex; align-items: center; gap: 8px; margin: 2px; padding: 6px 12px;
        pointer-events: auto; cursor: pointer; background: #242a33; color: #f58a7e; font-weight: 600; ${outline(2, '#f58a7e')}; }
      button:hover { background: #2f3641; }
      button:focus-visible { outline: 2px solid #e3b341; outline-offset: 4px; }
      i { width: 8px; height: 8px; background: currentColor; }
    </style>
    <div class="frame"></div>
    <div class="bar" role="status">
      <svg width="30" height="20" viewBox="0 5 15 10" shape-rendering="crispEdges" aria-hidden="true">
        <path fill="#d97757" d="M2 6h11v7H2zM0 9h2v2H0zM13 9h2v2h-2zM3 13h1v2H3zM5 13h1v2H5zM9 13h1v2H9zM11 13h1v2h-1z"/>
        <path fill="#1b1f26" d="M4 8h1v2H4zM10 8h1v2h-1z"/>
      </svg>
      <span>Crab is working in this tab</span>
      <button type="button"><i></i>Stop</button>
    </div>`;

  function show() {
    missed = 0;
    clearInterval(heartbeat);
    heartbeat = setInterval(async () => {
      const ok = await chrome.runtime.sendMessage({ type: 'STATIC_INDICATOR_HEARTBEAT' }).then((r) => r?.success, () => false);
      missed = ok ? 0 : missed + 1;
      if (missed >= MAX_MISSED_HEARTBEATS) hide();
    }, 5000);
    if (overlay()) return;

    const host = document.createElement('div');
    host.id = ID;
    host.style.cssText = 'all:initial;position:fixed;inset:0;z-index:2147483647;pointer-events:none';
    const root = host.attachShadow({ mode: 'closed' });
    root.innerHTML = HTML;
    root.querySelector('button').addEventListener('click', () => {
      chrome.runtime.sendMessage({ type: 'STOP_AGENT' }).catch(hide);
    });
    document.documentElement.appendChild(host);
  }

  chrome.runtime.onMessage.addListener((message, _sender, sendResponse) => {
    if (message.type === 'SHOW_AGENT_INDICATORS') show();
    else if (message.type === 'HIDE_AGENT_INDICATORS') hide();
    // Out of the way for a click or a screenshot
    else if (message.type === 'HIDE_FOR_TOOL_USE') overlay()?.style.setProperty('display', 'none');
    else if (message.type === 'SHOW_AFTER_TOOL_USE') overlay()?.style.removeProperty('display');
    else return;
    sendResponse({ success: true });
  });
})();
