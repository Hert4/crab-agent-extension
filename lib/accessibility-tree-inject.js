/**
 * Crab-Agent Accessibility Tree Injector
 * Injected into all pages at document_start.
 * Generates a lightweight accessibility tree with ref_ids for element targeting.
 * Ported from Claude Extension's approach with Crab-Agent enhancements.
 */

(function() {
  'use strict';

  // Prevent double injection, but allow re-injection after extension reload
  {
    const now = Date.now();
    if (window.__crabAccessibilityTreeInjected && (now - window.__crabAccessibilityTreeTime) < 2000) {
      return;
    }
    window.__crabAccessibilityTreeInjected = true;
    window.__crabAccessibilityTreeTime = now;
  }

  // Element tracking via WeakRef
  window.__crabElementMap = window.__crabElementMap || {};
  window.__crabRefCounter = window.__crabRefCounter || 0;
  const refByElement = window.__crabRefs = window.__crabRefs || new WeakMap();

  // Everything the extension itself draws on the page (lib/visualIndicator.js, src/content/index.ts)
  const OWN_UI = '#crab-agent-overlay, #crab-agent-som-container';

  // ========== Role Mapping ==========

  const TAG_TO_ROLE = {
    a: 'link',
    button: 'button',
    select: 'combobox',
    textarea: 'textbox',
    h1: 'heading', h2: 'heading', h3: 'heading',
    h4: 'heading', h5: 'heading', h6: 'heading',
    img: 'image',
    nav: 'navigation',
    main: 'main',
    header: 'banner',
    footer: 'contentinfo',
    section: 'region',
    article: 'article',
    aside: 'complementary',
    form: 'form',
    table: 'table',
    ul: 'list', ol: 'list',
    li: 'listitem',
    label: 'label',
    details: 'group',
    summary: 'button'
  };

  const INPUT_TYPE_TO_ROLE = {
    submit: 'button',
    button: 'button',
    checkbox: 'checkbox',
    radio: 'radio',
    file: 'button'
  };

  const INTERACTIVE_TAGS = new Set([
    'a', 'button', 'input', 'select', 'textarea', 'details', 'summary'
  ]);

  const INTERACTIVE_ROLES = new Set([
    'button', 'link', 'checkbox', 'radio', 'tab', 'menuitem',
    'menuitemcheckbox', 'menuitemradio', 'option', 'switch',
    'textbox', 'combobox', 'listbox', 'searchbox',
    'treeitem', 'slider', 'spinbutton', 'gridcell'
  ]);

  const SKIP_TAGS = new Set([
    'script', 'style', 'meta', 'link', 'title', 'noscript'
  ]);

  const LANDMARK_TAGS = new Set([
    'h1', 'h2', 'h3', 'h4', 'h5', 'h6',
    'nav', 'main', 'header', 'footer', 'section', 'article', 'aside'
  ]);

  // ========== Utility Functions ==========

  function getRole(el) {
    const explicit = el.getAttribute('role');
    if (explicit) return explicit;

    const tag = el.tagName.toLowerCase();
    if (tag === 'input') {
      const type = (el.getAttribute('type') || 'text').toLowerCase();
      return INPUT_TYPE_TO_ROLE[type] || 'textbox';
    }
    // Detect contenteditable as textbox (e.g. Facebook Messenger, Slack)
    if (el.isContentEditable && !['body', 'html'].includes(tag)) {
      return 'textbox';
    }
    return TAG_TO_ROLE[tag] || 'generic';
  }

  function getLabel(el) {
    const tag = el.tagName.toLowerCase();

    // aria-label
    const ariaLabel = (el.getAttribute('aria-label') || '').trim();
    if (ariaLabel) return ariaLabel;

    const fieldLabel = getFieldLabel(el);
    if (fieldLabel) return fieldLabel;

    // placeholder
    const placeholder = (el.getAttribute('placeholder') || '').trim();
    if (placeholder) return placeholder;

    // data-placeholder (used by Facebook, Slack, etc.)
    const dataPlaceholder = (el.getAttribute('data-placeholder') || '').trim();
    if (dataPlaceholder) return dataPlaceholder;

    // title
    const title = (el.getAttribute('title') || '').trim();
    if (title) return title;

    // alt (for images)
    const alt = (el.getAttribute('alt') || '').trim();
    if (alt) return alt;

    // Fields show their content as value="...", see getState. On a button the value is the label
    if (tag === 'input') return /^(submit|button|reset)$/.test(el.type) ? el.value.trim() : '';
    if (tag === 'textarea' || tag === 'select') return '';

    // Direct text for buttons, links, headings, summary
    if (['button', 'a', 'summary'].includes(tag) || tag.match(/^h[1-6]$/)) {
      let directText = '';
      for (const child of el.childNodes) {
        if (child.nodeType === Node.TEXT_NODE) {
          directText += child.textContent;
        }
      }
      directText = directText.trim();
      if (directText) return directText.substring(0, 100);

      // Fallback: full textContent for headings
      if (tag.match(/^h[1-6]$/)) {
        const full = (el.textContent || '').trim();
        if (full) return full.substring(0, 100);
      }
    }

    // Image without alt
    if (tag === 'img') return '';

    // Generic: try direct text children
    let directText = '';
    for (const child of el.childNodes) {
      if (child.nodeType === Node.TEXT_NODE) {
        directText += child.textContent;
      }
    }
    directText = directText.trim();
    if (directText) {
      return directText.length > 100 ? directText.substring(0, 100) + '...' : directText;
    }

    // SVG: check <title> child element (standard accessible name for SVG)
    const svgTitle = el.querySelector('svg > title') || el.querySelector('title');
    if (svgTitle?.textContent?.trim()) return svgTitle.textContent.trim().substring(0, 60);

    // data-tooltip, data-tip (common tooltip attributes on web apps)
    const tooltip = (el.getAttribute('data-tooltip') || el.getAttribute('data-tip') || el.getAttribute('data-original-title') || '').trim();
    if (tooltip) return tooltip.substring(0, 60);

    // aria-describedby
    const describedBy = el.getAttribute('aria-describedby');
    if (describedBy) {
      const descEl = document.getElementById(describedBy);
      if (descEl?.textContent?.trim()) return descEl.textContent.trim().substring(0, 60);
    }

    // SVG-only child: describe based on SVG presence (icon buttons without text)
    if (!directText && el.querySelector('svg') && !el.querySelector('img')) {
      const svg = el.querySelector('svg');
      const svgClass = svg.getAttribute('class')?.toString() || '';
      // Try to extract icon name from common SVG class patterns (e.g. icon-more, emoji_icon)
      const iconMatch = svgClass.match(/icon[-_]?(\w+)|(\w+)[-_]?icon|ic[-_](\w+)/i);
      if (iconMatch) {
        const iconName = (iconMatch[1] || iconMatch[2] || iconMatch[3]).replace(/[-_]/g, ' ');
        return `[${iconName} icon]`;
      }

      // Check parent element for tooltip/label hints (common: wrapper div has tooltip, SVG inside)
      const parent = el.parentElement;
      if (parent) {
        const parentTooltip = (
          parent.getAttribute('title') ||
          parent.getAttribute('aria-label') ||
          parent.getAttribute('data-tooltip') ||
          parent.getAttribute('data-tip') ||
          parent.getAttribute('data-original-title') ||
          ''
        ).trim();
        if (parentTooltip) return parentTooltip.substring(0, 60);

        // Check sibling tooltip element (MISA/AntD pattern: .tooltip-body sibling)
        const tooltipSibling = parent.querySelector(
          '.tooltip-body, [class*=tooltip-body], [class*=tooltip__content], [class*=tooltip__inner]'
        );
        if (tooltipSibling?.textContent?.trim()) {
          return tooltipSibling.textContent.trim().substring(0, 60);
        }
      }

      return '[icon]';
    }

    return '';
  }

  /** Text of the <label> of a form field, without the options or text of the field itself. */
  function getFieldLabel(el) {
    for (const label of el.labels || []) {
      const walker = document.createTreeWalker(label, NodeFilter.SHOW_TEXT);
      let text = '';
      while (walker.nextNode()) {
        if (!walker.currentNode.parentElement.closest('select, textarea, script, style')) text += walker.currentNode.data + ' ';
      }
      text = text.replace(/\s+/g, ' ').trim();
      if (text) return text;
    }
    return '';
  }

  const quote = (text, max) => {
    text = text.replace(/\s+/g, ' ').trim();
    return `"${(text.length > max ? text.slice(0, max) + '…' : text).replace(/"/g, '\\"')}"`;
  };

  /** What a user sees in a control besides its label: content, ticked, chosen, open, greyed out. */
  function getState(el) {
    // The label of a tick box stands for the box itself, which is often invisible
    const field = /^(checkbox|radio)$/.test(el.control?.type) ? el.control : el;
    const tag = field.tagName.toLowerCase();
    const aria = (name) => field.getAttribute(`aria-${name}`);
    let state = '';

    if (tag === 'select') {
      const options = Array.from(field.options, (o) => o.text.trim().slice(0, 40));
      state += ` value=${quote(Array.from(field.selectedOptions, (o) => o.text).join(', '), 80)}`;
      state += ` options=[${options.slice(0, 20).join('|')}${options.length > 20 ? `|+${options.length - 20} more` : ''}]`;
    } else if (field.type === 'checkbox' || field.type === 'radio') {
      if (field.checked) state += ' checked';
    } else if (field.type === 'password') {
      if (field.value) state += ' value="•••"';
    } else if (tag === 'textarea' || (tag === 'input' && !/^(submit|button|reset|image)$/.test(field.type))) {
      if (field.value) state += ` value=${quote(field.value, 80)}`;
    } else if (field.isContentEditable && field.innerText.trim()) {
      state += ` value=${quote(field.innerText, 80)}`;
    }
    if (aria('checked')) state += aria('checked') === 'true' ? ' checked' : ` checked=${aria('checked')}`;
    if (aria('selected') === 'true') state += ' selected';
    if (aria('expanded')) state += ` expanded=${aria('expanded')}`;
    if (field.matches(':disabled, [aria-disabled="true"]')) state += ' disabled';
    if (field.readOnly) state += ' readonly';
    return state;
  }

  function isVisible(el) {
    if (!(el instanceof Element)) return false;
    const style = window.getComputedStyle(el);
    if (style.display === 'none') return false;
    if (style.visibility === 'hidden' || style.visibility === 'collapse') return false;
    if (style.opacity === '0') return false;
    if (el.offsetWidth <= 0 || el.offsetHeight <= 0) return false;
    return true;
  }

  function isInteractive(el) {
    if (!(el instanceof Element)) return false;
    const tag = (el.tagName || '').toLowerCase();
    if (INTERACTIVE_TAGS.has(tag)) return true;
    const role = (el.getAttribute('role') || '').toLowerCase();
    if (INTERACTIVE_ROLES.has(role)) return true;
    if (el.getAttribute('onclick') !== null) return true;
    const tabindex = el.getAttribute('tabindex');
    if (tabindex !== null && tabindex !== '-1') return true;
    if (el.isContentEditable) return true;
    // Check for event listeners via common framework patterns
    if (el.getAttribute('data-action') !== null) return true;
    if (el.getAttribute('ng-click') !== null) return true;
    if (el.getAttribute('v-on:click') !== null || el.getAttribute('@click') !== null) return true;

    // Vue 3 runtime event listeners (_vei = Vue Event Invokers)
    if (el._vei && (el._vei.onClick || el._vei.onPointerdown || el._vei.onMousedown)) return true;

    // Vue 2 component instance
    if (el.__vue__) {
      const listeners = el.__vue__.$listeners || el.__vue__._events;
      if (listeners && (listeners.click || listeners.mousedown)) return true;
    }

    // React 16+ synthetic event detection via fiber
    try {
      const reactKey = Object.keys(el).find(k =>
        k.startsWith('__reactFiber') || k.startsWith('__reactInternalInstance')
      );
      if (reactKey) {
        let fiber = el[reactKey];
        for (let i = 0; i < 3 && fiber; i++) {
          if (fiber.memoizedProps?.onClick || fiber.pendingProps?.onClick) return true;
          fiber = fiber.return;
        }
      }
    } catch (e) {}

    // jQuery event data
    try {
      const jqKey = Object.keys(el).find(k => /^jQuery\d+$/.test(k));
      if (jqKey && el[jqKey]?.events?.click) return true;
    } catch (e) {}

    // Class-name patterns for common UI frameworks (MISA, Ant Design, Element UI, Vuetify, etc.)
    if (el.className && typeof el.className === 'string') {
      if (/menu-?item|trigger|toggle|toolbar-?item|controlpanel-?item|dropdown-?item|nav-?item|action-?item|clickable/i.test(el.className)) return true;
    }

    // Custom 'type' attribute on divs (MISA pattern: <div type="NPS">)
    if (el.tagName === 'DIV' && el.hasAttribute('type') && el.textContent?.trim()) return true;

    // Check cursor style - pointer cursor usually means clickable
    try {
      const cursor = window.getComputedStyle(el).cursor;
      if (cursor === 'pointer') return true;
      // For leaf-level elements (SVG/path/icon) — check nearest ancestor with inline pointer style
      if (el.children.length <= 3 && el.closest('[style*="cursor: pointer"], [style*="cursor:pointer"]')) {
        return true;
      }
    } catch (e) {}
    return false;
  }

  function isLandmark(el) {
    const tag = (el.tagName || '').toLowerCase();
    if (LANDMARK_TAGS.has(tag)) return true;
    const role = el.getAttribute('role');
    return role !== null && role !== 'generic';
  }

  function shouldInclude(el, filter) {
    const tag = (el.tagName || '').toLowerCase();
    if (SKIP_TAGS.has(tag)) return false;
    if (filter !== 'all' && el.getAttribute('aria-hidden') === 'true') return false;
    if (!isVisible(el)) return false;

    if (filter === 'interactive') return isInteractive(el);
    if (isInteractive(el)) return true;
    if (isLandmark(el)) return true;
    if (getLabel(el).length > 0) return true;

    const role = getRole(el);
    return role !== null && role !== 'generic' && role !== 'image';
  }

  function getOrCreateRef(el) {
    // By element, never by an attribute: pages clone nodes, and the copy must get its own ref
    let refId = refByElement.get(el);
    if (!refId || !window.__crabElementMap[refId]) {
      refId = 'ref_' + (++window.__crabRefCounter);
      refByElement.set(el, refId);
      window.__crabElementMap[refId] = new WeakRef(el);
    }
    return refId;
  }

  // ========== Frames ==========

  // Which child of its parent this frame is. By window identity: URLs repeat, and executeScript returns
  // frames in no fixed order.
  // ponytail: window.frames leaves out iframes in a shadow root, those go by URL and two equal ones stay unresolved
  function getFrameKey() {
    for (let i = 0; i < parent.length; i++) if (parent[i] === window) return i;
    return location.href;
  }

  /** The iframes of this document and where the content of each one starts in this frame's viewport. */
  function getChildFrames() {
    const found = [];
    const visit = (root) => {
      for (const el of root.querySelectorAll('*')) {
        if (el.shadowRoot) visit(el.shadowRoot);
        if (!/^I?FRAME$/.test(el.tagName)) continue;
        let key = el.src;
        for (let i = 0; i < window.length; i++) if (window[i] === el.contentWindow) key = i;
        const box = el.getBoundingClientRect();
        const css = getComputedStyle(el);
        found.push({
          el, key,
          x: box.x + el.clientLeft + parseFloat(css.paddingLeft),
          y: box.y + el.clientTop + parseFloat(css.paddingTop),
          width: box.width, height: box.height
        });
      }
    };
    visit(document);
    return found;
  }

  // Shared with lib/buildDomTree.js and the functions the tools inject
  window.__crab = { OWN_UI, getOrCreateRef, getRole, getFieldLabel, getState, getFrameKey, getChildFrames };

  // ========== Main Tree Builder ==========

  /**
   * Generate accessibility tree (Claude extension compatible).
   * @param {string} filter - "all" | "interactive"
   * @param {number} maxDepth - Max tree depth (default 15)
   * @param {string|null} focusRefId - Focus on subtree of this ref
   * @param {boolean} includeCoords - Include coordinates in output (default true)
   * @param {number} maxChars - Max output chars (default Infinity - no limit)
   * @returns {{ success: boolean, lines: string[], nodeCount: number, truncated: boolean }}
   */
  window.__generateAccessibilityTree = function(filter, maxDepth, focusRefId, includeCoords, maxChars) {
    filter = filter || 'all';
    maxDepth = maxDepth != null ? maxDepth : 50;
    includeCoords = includeCoords !== false;  // Default true
    maxChars = maxChars || Infinity;  // No char limit by default

    const lines = [];
    let nodeCount = 0;
    let charCount = 0;
    let truncated = false;
    const MAX_NODES = Infinity;  // No node limit

    // Cleanup stale refs
    for (const [refId, weakRef] of Object.entries(window.__crabElementMap)) {
      const el = weakRef.deref ? weakRef.deref() : weakRef;
      if (!el || !el.isConnected) {
        delete window.__crabElementMap[refId];
      }
    }

    // Find root element
    let root = document.body;
    if (focusRefId) {
      const map = window.__crabElementMap;
      const weakRef = map[focusRefId];
      const el = weakRef?.deref ? weakRef.deref() : weakRef;
      if (el && el.isConnected) {
        root = el;
      } else {
        return { success: false, error: `Ref ${focusRefId} not found. Use read_page or find to get fresh refs.` };
      }
    }

    function walk(node, depth) {
      if (truncated || !(node instanceof Element)) return;
      if (nodeCount >= MAX_NODES) { truncated = true; return; }
      if (charCount >= maxChars) { truncated = true; return; }
      if (depth > maxDepth) return;
      if (node.matches(OWN_UI)) return;

      const include = shouldInclude(node, filter);

      if (include) {
        nodeCount++;
        const role = getRole(node);
        const label = getLabel(node).replace(/\s+/g, ' ').substring(0, 100);
        const refId = getOrCreateRef(node);
        const indent = ' '.repeat(depth);

        let line = `${indent}${role}`;
        if (label) line += ` "${label.replace(/"/g, '\\"')}"`;
        line += ` [${refId}]`;

        // Extra attributes
        const href = node.getAttribute('href');
        if (href) line += ` href="${href.substring(0, 80)}"`;

        const type = node.getAttribute('type');
        if (type) line += ` type="${type}"`;

        const placeholder = node.getAttribute('placeholder');
        if (placeholder && !label.includes(placeholder)) line += ` placeholder="${placeholder.substring(0, 50)}"`;

        line += getState(node);

        // Add coordinates if requested (for click targeting)
        if (includeCoords) {
          try {
            const rect = node.getBoundingClientRect();
            const cx = Math.round(rect.x + rect.width / 2);
            const cy = Math.round(rect.y + rect.height / 2);
            const w = Math.round(rect.width);
            const h = Math.round(rect.height);
            // Include size for small interactive elements to help distinguish icons from containers
            if (isInteractive(node) && (w <= 60 || h <= 60)) {
              line += ` ${w}×${h} @(${cx},${cy})`;
            } else {
              line += ` @(${cx},${cy})`;
            }
          } catch(e) {}
        }

        // Check char limit before adding
        if (charCount + line.length > maxChars) {
          truncated = true;
          return;
        }

        lines.push(line);
        charCount += line.length + 1;

        if (node.tagName === 'SELECT') return; // its options are in the line already
      }

      // Recurse children
      for (const child of [...(node.shadowRoot?.children || []), ...node.children]) {
        walk(child, include ? depth + 1 : depth);
        if (truncated) break;
      }
    }

    walk(root, 0);

    if (lines.length === 0) {
      lines.push('(no matching elements)');
    }

    return { success: true, lines, nodeCount, truncated, filter, depth: maxDepth };
  };

  /**
   * Resolve a ref_id to element info (coordinates, tag, text).
   */
  window.__resolveRef = function(refId) {
    // Not a DOM ref: the service worker's accessibility tree holds it, so nothing can be said here
    if (/^ref_ax/.test(refId)) return { visible: true, interactive: true };
    const map = window.__crabElementMap;
    if (!map) return null;

    const weakRef = map[refId];
    if (!weakRef) return null;

    const el = weakRef.deref ? weakRef.deref() : weakRef;
    if (!el || !el.isConnected) {
      delete map[refId];
      return null;
    }

    const rect = el.getBoundingClientRect();
    // Compensate for page zoom — getBoundingClientRect returns visual coords,
    // CDP events expect layout viewport coords
    const pageZoom = window.visualViewport?.scale || 1;
    return {
      x: Math.round((rect.x + rect.width / 2) / pageZoom),
      y: Math.round((rect.y + rect.height / 2) / pageZoom),
      width: Math.round(rect.width / pageZoom),
      height: Math.round(rect.height / pageZoom),
      tag: (el.tagName || '').toLowerCase(),
      text: (el.innerText || el.textContent || '').replace(/\s+/g, ' ').trim().substring(0, 80),
      visible: isVisible(el),
      interactive: isInteractive(el)
    };
  };

  /**
   * Extract readable text content from page.
   */
  window.__getPageText = function(maxLength) {
    maxLength = maxLength || 50000;

    // Try to find article content first
    const articleSelectors = [
      'article', '[role="main"]', 'main',
      '.article-body', '.post-content', '.entry-content',
      '#content', '.content', '.story-body'
    ];

    for (const selector of articleSelectors) {
      const el = document.querySelector(selector);
      if (el) {
        const text = el.innerText?.trim();
        if (text && text.length > 100) {
          return text.substring(0, maxLength);
        }
      }
    }

    // Fallback: entire body text
    const bodyText = document.body?.innerText?.trim() || '';
    return bodyText.substring(0, maxLength);
  };

})();
