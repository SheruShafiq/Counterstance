// The browser the game expects, stood in for on the native core: window, document and its elements, events, timers, storage, fetch
// (files from the game's folder), the keyboard and mouse (from core.pollInput), and stand-ins for what is not here yet (sound, the
// page's 2D canvases, its text). Nothing here draws a page: the menus and HUD exist for the game to write to, unseen. What the game
// reaches for that isn't here is counted (missing()), so a run says where the native game falls apart.
//   import './dom.js' first, before anything that reads the browser.

const G = globalThis;
const asked = new Map(); // what the game used that is only stood in for: name -> times
const note = (what) => asked.set(what, (asked.get(what) || 0) + 1);
export const missing = () => [...asked.entries()].sort((a, b) => b[1] - a[1]);

// ---- a stand-in for anything: every property another stand-in, callable, never a promise, 0 as a number ----
export function anything(name) {
  const f = function () {};
  return new Proxy(f, {
    get(t, k) {
      if (k === 'then' || k === Symbol.iterator || k === 'toJSON') return undefined;
      if (k === Symbol.toPrimitive) return (hint) => (hint === 'string' ? '' : 0);
      if (k in t && k !== 'name' && k !== 'length') return t[k];
      if (typeof k !== 'string') return undefined;
      const kids = t.__kids || (t.__kids = {});
      if (!(k in kids)) kids[k] = anything(name + '.' + k);
      return kids[k];
    },
    set(t, k, v) { (t.__kids || (t.__kids = {}))[k] = v; return true; },
    apply() { note(name + '()'); return anything(name + '()'); },
    construct() { note('new ' + name); return anything(name); },
  });
}

// ---- events ----
class EventTarget {
  addEventListener(type, fn, opts) { if (!fn) return; const l = (this.__ls || (this.__ls = {}))[type] || (this.__ls[type] = []); if (!l.some((e) => e.fn === fn)) l.push({ fn, once: !!(opts && opts.once) }); }
  removeEventListener(type, fn) { const l = this.__ls && this.__ls[type]; if (l) this.__ls[type] = l.filter((e) => e.fn !== fn); }
  dispatchEvent(e) {
    if (!e.target) e.target = this; e.currentTarget = this;
    const l = this.__ls && this.__ls[e.type];
    if (l) for (const x of [...l]) { if (x.once) this.removeEventListener(e.type, x.fn); try { typeof x.fn === 'function' ? x.fn.call(this, e) : x.fn.handleEvent(e); } catch (err) { console.error(`[dom] a ${e.type} listener threw: ${err && err.stack || err}`); } if (e.__stop) break; }
    const on = this['on' + e.type]; if (typeof on === 'function') { try { on.call(this, e); } catch (err) { console.error(`[dom] on${e.type} threw: ${err && err.stack || err}`); } }
    if (e.bubbles && !e.__stopUp && this.parentNode) this.parentNode.dispatchEvent(e);
    else if (e.bubbles && !e.__stopUp && this !== G && this !== document && this.isConnected === undefined) { /* detached */ }
    return !e.defaultPrevented;
  }
}
class Event {
  constructor(type, o = {}) { Object.assign(this, o); this.type = type; this.bubbles = !!o.bubbles; this.defaultPrevented = false; this.timeStamp = performance.now(); }
  preventDefault() { this.defaultPrevented = true; }
  stopPropagation() { this.__stopUp = true; }
  stopImmediatePropagation() { this.__stop = this.__stopUp = true; }
}
G.EventTarget = EventTarget; G.Event = Event;
for (const k of ['CustomEvent', 'KeyboardEvent', 'MouseEvent', 'PointerEvent', 'WheelEvent', 'TouchEvent', 'FocusEvent', 'UIEvent', 'GamepadEvent']) G[k] = class extends Event {};

// ---- elements ----
const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
class ClassList {
  constructor(el) { this.el = el; this.s = new Set(); }
  add(...c) { c.forEach((x) => this.s.add(x)); }
  remove(...c) { c.forEach((x) => this.s.delete(x)); }
  toggle(c, on) { const v = on === undefined ? !this.s.has(c) : !!on; v ? this.s.add(c) : this.s.delete(c); return v; }
  contains(c) { return this.s.has(c); }
  replace(a, b) { if (this.s.delete(a)) this.s.add(b); }
  get length() { return this.s.size; }
  get value() { return [...this.s].join(' '); }
  toString() { return this.value; }
  [Symbol.iterator]() { return this.s.values(); }
}
class Style { setProperty(k, v) { this[camel(k)] = v; } getPropertyValue(k) { return this[camel(k)] || ''; } removeProperty(k) { delete this[camel(k)]; } }

let nodes = 0;
class Node extends EventTarget {
  constructor(tag) {
    super();
    this.tagName = this.nodeName = (tag || 'div').toUpperCase(); this.localName = (tag || 'div').toLowerCase();
    this.nodeType = 1; this.children = []; this.childNodes = this.children; this.parentNode = this.parentElement = null;
    this.style = new Style(); this.classList = new ClassList(this); this.dataset = {}; this.attributes = {};
    this.hidden = false; this.disabled = false; this.value = ''; this.checked = false; this._text = ''; this.id = ''; this.__n = nodes++;
  }
  get className() { return this.classList.value; }
  set className(v) { this.classList.s = new Set(String(v).split(/\s+/).filter(Boolean)); }
  get textContent() { return this._text + this.children.map((c) => c.textContent).join(''); }
  set textContent(v) { this._text = String(v ?? ''); this.children.forEach((c) => (c.parentNode = c.parentElement = null)); this.children.length = 0; }
  get innerText() { return this.textContent; } set innerText(v) { this.textContent = v; }
  get innerHTML() { return this._html || this._text; }
  set innerHTML(v) { this._html = String(v ?? ''); this.textContent = ''; if (this._html.includes('<')) parseInto(this, this._html); else this._text = this._html; }
  get outerHTML() { return this.innerHTML; }
  get firstChild() { return this.children[0] || null; } get lastChild() { return this.children[this.children.length - 1] || null; }
  get firstElementChild() { return this.firstChild; } get lastElementChild() { return this.lastChild; }
  get childElementCount() { return this.children.length; }
  get nextSibling() { const p = this.parentNode; return p ? p.children[p.children.indexOf(this) + 1] || null : null; }
  get previousSibling() { const p = this.parentNode; return p ? p.children[p.children.indexOf(this) - 1] || null : null; }
  get nextElementSibling() { return this.nextSibling; } get previousElementSibling() { return this.previousSibling; }
  get isConnected() { let n = this; while (n.parentNode) n = n.parentNode; return n === document; }
  get ownerDocument() { return document; }
  appendChild(c) {
    if (c && c.__fragment) { [...c.children].forEach((k) => this.appendChild(k)); return c; }
    if (c.parentNode) c.parentNode.removeChild(c);
    this.children.push(c); c.parentNode = c.parentElement = this;
    if (c.tagName === 'SCRIPT' && c.textContent && this.isConnected) core.runScript(c.textContent, c.__name || 'inline script');
    return c;
  }
  append(...cs) { cs.forEach((c) => (typeof c === 'string' ? (this._text += c) : this.appendChild(c))); }
  prepend(...cs) { cs.reverse().forEach((c) => (typeof c === 'string' ? (this._text = c + this._text) : this.insertBefore(c, this.firstChild))); }
  insertBefore(c, ref) { if (!ref) return this.appendChild(c); if (c.parentNode) c.parentNode.removeChild(c); this.children.splice(Math.max(0, this.children.indexOf(ref)), 0, c); c.parentNode = c.parentElement = this; return c; }
  insertAdjacentElement(where, c) { return /begin/i.test(where) ? this.prepend(c) : this.appendChild(c); }
  insertAdjacentHTML(where, html) { const f = document.createDocumentFragment(); parseInto(f, String(html)); const kids = [...f.children]; if (/^afterbegin$/i.test(where)) kids.reverse().forEach((k) => this.insertBefore(k, this.firstChild)); else if (/^beforebegin$/i.test(where)) kids.forEach((k) => this.before(k)); else if (/^afterend$/i.test(where)) kids.reverse().forEach((k) => this.after(k)); else kids.forEach((k) => this.appendChild(k)); }
  insertAdjacentText() {}
  after(...cs) { const p = this.parentNode; if (p) cs.forEach((c) => p.insertBefore(c, this.nextSibling)); }
  before(...cs) { const p = this.parentNode; if (p) cs.forEach((c) => p.insertBefore(c, this)); }
  replaceWith(c) { const p = this.parentNode; if (p) { p.insertBefore(c, this); p.removeChild(this); } }
  replaceChildren(...cs) { this.textContent = ''; this.append(...cs); }
  removeChild(c) { const i = this.children.indexOf(c); if (i >= 0) this.children.splice(i, 1); c.parentNode = c.parentElement = null; return c; }
  remove() { if (this.parentNode) this.parentNode.removeChild(this); }
  replaceChild(n, o) { this.insertBefore(n, o); this.removeChild(o); return o; }
  contains(n) { while (n) { if (n === this) return true; n = n.parentNode; } return false; }
  hasChildNodes() { return this.children.length > 0; }
  cloneNode(deep) { const n = document.createElement(this.localName); n.className = this.className; Object.assign(n.style, this.style); Object.assign(n.dataset, this.dataset); n._text = this._text; if (deep) this.children.forEach((c) => n.appendChild(c.cloneNode(true))); return n; }
  setAttribute(k, v) { v = String(v); this.attributes[k] = v; if (k === 'id') { this.id = v; } else if (k === 'class') this.className = v; else if (k.startsWith('data-')) this.dataset[camel(k.slice(5))] = v; else if (k === 'hidden') this.hidden = true; else if (k === 'style') { for (const d of v.split(';')) { const [a, b] = d.split(':'); if (b) this.style.setProperty(a.trim(), b.trim()); } } }
  getAttribute(k) { if (k === 'id') return this.id || null; if (k === 'class') return this.className; if (k.startsWith('data-')) return this.dataset[camel(k.slice(5))] ?? null; return k in this.attributes ? this.attributes[k] : null; }
  hasAttribute(k) { return this.getAttribute(k) !== null || (k === 'hidden' && this.hidden); }
  removeAttribute(k) { delete this.attributes[k]; if (k === 'hidden') this.hidden = false; if (k.startsWith('data-')) delete this.dataset[camel(k.slice(5))]; }
  toggleAttribute(k, on) { const v = on === undefined ? !this.hasAttribute(k) : on; v ? this.setAttribute(k, '') : this.removeAttribute(k); return v; }
  matches(sel) { return match(this, sel); }
  closest(sel) { let n = this; while (n && n !== document) { if (match(n, sel)) return n; n = n.parentNode; } return null; }
  querySelector(sel) { return query(this, sel, true); }
  querySelectorAll(sel) { return query(this, sel, false); }
  getElementsByTagName(t) { return query(this, t, false); }
  getElementsByClassName(c) { return query(this, '.' + c, false); }
  getElementById(id) { return query(this, '#' + id, true); }
  getBoundingClientRect() { const w = this === document.body || this.tagName === 'CANVAS' ? G.innerWidth : 0, h = this === document.body || this.tagName === 'CANVAS' ? G.innerHeight : 0; return { x: 0, y: 0, left: 0, top: 0, right: w, bottom: h, width: w, height: h }; }
  getClientRects() { return [this.getBoundingClientRect()]; }
  get offsetWidth() { return this.getBoundingClientRect().width; } get offsetHeight() { return this.getBoundingClientRect().height; }
  get clientWidth() { return this.offsetWidth; } get clientHeight() { return this.offsetHeight; }
  get scrollWidth() { return this.offsetWidth; } get scrollHeight() { return this.offsetHeight; }
  get offsetLeft() { return 0; } get offsetTop() { return 0; } get offsetParent() { return this.parentNode; }
  focus() { document.activeElement = this; } blur() { if (document.activeElement === this) document.activeElement = document.body; }
  click() { this.dispatchEvent(new Event('click', { bubbles: true })); }
  scrollIntoView() {} scrollTo() {} scroll() {}
  animate() { note('element.animate'); const a = { finished: Promise.resolve(), cancel() {}, finish() {}, play() {}, pause() {}, onfinish: null }; G.setTimeout(() => a.onfinish && a.onfinish(), 0); return a; }
  getAnimations() { return []; }
  requestPointerLock() { core.setMouseLock(true); document.pointerLockElement = this; G.setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 0); return Promise.resolve(); }
  requestFullscreen() { return Promise.resolve(); }
  setPointerCapture() {} releasePointerCapture() {} hasPointerCapture() { return false; }
  attachShadow() { const r = document.createDocumentFragment(); r.host = this; r.mode = 'open'; this.shadowRoot = r; r.parentNode = null; this.__shadow = r; return r; }
  showModal() { this.open = true; } show() { this.open = true; } close() { this.open = false; }
  play() { return Promise.resolve(); } pause() {} load() {} canPlayType() { return ''; }
  select() {} setSelectionRange() {} checkValidity() { return true; }
}

// selectors: tag, #id, .class, [attr], [attr=value], comma lists, descendants (each part tested on the element and up its parents)
function simple(el, s) {
  const m = s.match(/^([a-zA-Z0-9*-]*)((?:[#.][\w-]+|\[[^\]]+\]|:[\w-]+(?:\([^)]*\))?)*)$/);
  if (!m) return false;
  if (m[1] && m[1] !== '*' && el.localName !== m[1].toLowerCase()) return false;
  for (const p of m[2].match(/[#.][\w-]+|\[[^\]]+\]|:[\w-]+(?:\([^)]*\))?/g) || []) {
    if (p[0] === '#' && el.id !== p.slice(1)) return false;
    if (p[0] === '.' && !el.classList.contains(p.slice(1))) return false;
    if (p[0] === '[') { const [k, v] = p.slice(1, -1).split('='); const a = el.getAttribute(k.trim()); if (a === null) return false; if (v !== undefined && a !== v.replace(/['"]/g, '')) return false; }
    if (p.startsWith(':not(')) { if (simple(el, p.slice(5, -1))) return false; }
  }
  return true;
}
function match(el, sel) {
  return sel.split(',').some((one) => {
    const parts = one.trim().replace(/\s*>\s*/g, ' ').split(/\s+/);
    if (!simple(el, parts[parts.length - 1])) return false;
    let n = el.parentNode;
    for (let i = parts.length - 2; i >= 0; i--) { while (n && n !== document && !simple(n, parts[i])) n = n.parentNode; if (!n || n === document) return false; n = n.parentNode; }
    return true;
  });
}
const made = new Map();
function query(root, sel, first) {
  const out = [];
  const walk = (n) => { for (const c of n.children) { if (match(c, sel)) { out.push(c); if (first) return true; } if (walk(c)) return true; } return false; };
  walk(root);
  if (first) {
    if (out[0]) return out[0];
    const id = sel.match(/#([\w-]+)\s*$/); if (id) return document.getElementById(id[1]);
    // an element the page's HTML has but this reading of it missed, or one the game made with innerHTML: one is made up, unattached,
    // for the game to write to (the page isn't drawn, so nothing is lost but the count)
    note(sel + ' (made up)'); const key = sel + '@' + root.__n; return made.get(key) || (made.set(key, Object.assign(document.createElement('div'), { __madeUp: true })), made.get(key));
  }
  return out;
}

// ---- canvases: the game's 2D ones (HUD, labels, textures it paints) are stand-ins; the one WebGL/WebGPU canvas is the core's ----
class Canvas extends Node {
  constructor() { super('canvas'); this.width = 300; this.height = 150; }
  getContext(kind) {
    if (kind === '2d') { note('canvas 2D'); return this.__2d || (this.__2d = context2d(this)); }
    note('canvas ' + kind); return null;
  }
  toDataURL() { return 'data:,'; }
  toBlob(cb) { cb && cb(null); }
  transferControlToOffscreen() { return this; }
  captureStream() { return anything('MediaStream'); }
}
function context2d(canvas) {
  const c = anything('CanvasRenderingContext2D');
  c.canvas = canvas;
  c.measureText = (t) => ({ width: String(t).length * 7, actualBoundingBoxAscent: 8, actualBoundingBoxDescent: 2 });
  c.getImageData = (x, y, w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(Math.max(0, w * h * 4)) });
  c.createImageData = (w, h) => (typeof w === 'object' ? { width: w.width, height: w.height, data: new Uint8ClampedArray(w.width * w.height * 4) } : { width: w, height: h, data: new Uint8ClampedArray(w * h * 4) });
  c.getTransform = () => ({ a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 });
  c.isPointInPath = () => false;
  return c;
}
G.HTMLCanvasElement = Canvas; G.OffscreenCanvas = class extends Canvas { constructor(w, h) { super(); this.width = w; this.height = h; } };
G.HTMLElement = G.Element = G.HTMLDivElement = G.HTMLInputElement = G.HTMLButtonElement = G.HTMLImageElement = G.HTMLVideoElement = G.HTMLAudioElement = G.HTMLMediaElement = Node;
G.Node = Node; G.Text = Node; G.DocumentFragment = Node;

// ---- images: loaded as nothing (no decoder here yet); onload still comes, with a 1x1 size ----
G.Image = class extends Node {
  constructor(w, h) { super('img'); this.width = w || 0; this.height = h || 0; this.complete = false; this.naturalWidth = 0; this.naturalHeight = 0; }
  set src(v) { this._src = v; note('image (not decoded)'); G.setTimeout(() => { this.complete = true; this.width = this.width || 1; this.height = this.height || 1; this.naturalWidth = this.naturalHeight = 1; this.dispatchEvent(new Event('load')); }, 0); }
  get src() { return this._src || ''; }
  decode() { return Promise.resolve(); }
};
G.createImageBitmap = (src) => Promise.resolve({ width: src && src.width || 1, height: src && src.height || 1, close() {} });

// ---- the document, made from the game's page: every element with an id is there, empty, for the game to find and fill ----
class Document extends Node {
  constructor() {
    super('#document'); this.nodeType = 9;
    this.documentElement = new Node('html'); this.head = new Node('head'); this.body = new Node('body');
    this.documentElement.appendChild(this.head); this.documentElement.appendChild(this.body); this.appendChild(this.documentElement);
    this.byId = new Map(); this.activeElement = this.body; this.pointerLockElement = null; this.fullscreenElement = null;
    this.readyState = 'loading'; this.visibilityState = 'visible'; this.hidden = false; this.cookie = ''; this.title = 'Counterstance';
    this.fonts = { load: () => Promise.resolve([]), ready: Promise.resolve(), check: () => true, add() {}, addEventListener() {} };
  }
  createElement(tag) { tag = String(tag).toLowerCase(); return tag === 'canvas' ? new Canvas() : tag === 'img' ? new G.Image() : new Node(tag); }
  createElementNS(ns, tag) { return this.createElement(tag); }
  createTextNode(t) { const n = new Node('#text'); n.nodeType = 3; n._text = String(t); return n; }
  createDocumentFragment() { const f = new Node('#fragment'); f.__fragment = true; return f; }
  createComment() { const n = new Node('#comment'); n.nodeType = 8; return n; }
  getElementById(id) {
    let el = this.byId.get(id);
    if (!el || !el.isConnected) { const found = query(this, '#' + id.replace(/([^\w-])/g, '\\$1'), false)[0]; if (found) el = found; }
    if (!el) { note('#' + id + ' (made up)'); el = this.createElement('div'); el.id = id; this.body.appendChild(el); }
    this.byId.set(id, el); return el;
  }
  exitPointerLock() { core.setMouseLock(false); this.pointerLockElement = null; G.setTimeout(() => this.dispatchEvent(new Event('pointerlockchange')), 0); }
  exitFullscreen() { return Promise.resolve(); }
  hasFocus() { return true; }
  elementFromPoint() { return null; }
  execCommand() { return false; }
}
const document = new Document();
G.document = document;

// the page's elements, from its HTML: tag, id, class, hidden, data-*, nested as written (its text and inline handlers left out)
export function buildPage(html) {
  parseInto(document.body, html.slice(html.indexOf('<body'), html.lastIndexOf('</body>')), true);
  return document;
}

// HTML into elements under el (the page, or what the game sets as innerHTML)
function parseInto(into, body, page = false) {
  const re = /<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*?)(\/?)>/g, VOID = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/i;
  const stack = [into];
  let m, last = 0, skip = null;
  while ((m = re.exec(body))) {
    const [all, close, tag, attrs, self] = m, t = tag.toLowerCase();
    if (skip) { if (close && t === skip) skip = null; continue; }
    const top = stack[stack.length - 1];
    const text = body.slice(last, m.index).replace(/\s+/g, ' ').trim(); last = m.index + all.length;
    if (text && !(page && top === document.body)) { if (top === into && !page) { const n = document.createTextNode(text); n.nodeType = 3; top.children.push(n); n.parentNode = top; } else top._text += text; }
    if (t === 'body') { for (const a of attrs.matchAll(/([\w-]+)(?:="([^"]*)")?/g)) document.body.setAttribute(a[1], a[2] ?? ''); continue; }
    if (close) { for (let i = stack.length - 1; i > 0; i--) if (stack[i].localName === t) { stack.length = i; break; } continue; }
    if (t === 'script' || t === 'style' || t === 'template') { if (!self) skip = t; continue; }
    const el = document.createElement(t);
    for (const a of attrs.matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) el.setAttribute(a[1], a[2] ?? a[3] ?? a[4] ?? '');
    top.appendChild(el);
    if (!self && !VOID.test(t)) stack.push(el);
  }
  const tail = body.slice(last).replace(/<[^>]*>/g, '').replace(/\s+/g, ' ').trim(); if (tail && stack.length > 1) stack[stack.length - 1]._text += tail;
}

// ---- the window ----
const info = core.getInfo();
Object.assign(G, {
  window: G, top: G, parent: G, frames: G, devicePixelRatio: 1,
  innerWidth: info.width, innerHeight: info.height, outerWidth: info.width, outerHeight: info.height,
  screen: { width: info.width, height: info.height, availWidth: info.width, availHeight: info.height, orientation: { type: 'landscape-primary', angle: 0, addEventListener() {} } },
  visualViewport: { width: info.width, height: info.height, scale: 1, offsetTop: 0, offsetLeft: 0, addEventListener() {} },
  scrollX: 0, scrollY: 0, scrollTo() {}, scroll() {}, focus() {}, blur() {}, print() {}, alert: (t) => console.log('[alert] ' + t), confirm: () => false, prompt: () => null,
  open: () => null, close() {}, postMessage() {}, isSecureContext: true, crossOriginIsolated: false, origin: 'file://',
  getComputedStyle: (el) => Object.assign(new Style(), el && el.style, { getPropertyValue: (k) => (el && el.style[camel(k)]) || '' }),
  matchMedia: (q) => ({ matches: /dark|fine|hover|landscape/.test(q) && !/coarse|reduce|portrait|none/.test(q), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
});
for (const k of ['addEventListener', 'removeEventListener', 'dispatchEvent']) G[k] = (...a) => EventTarget.prototype[k].apply(G, a); // (called bare too: addEventListener('keydown', ...))

export function setLocation(search) {
  const href = 'http://native.local/index.html' + search;
  G.location = { href, search, hash: '', pathname: '/index.html', origin: 'http://native.local', protocol: 'http:', host: 'native.local', hostname: 'native.local', port: '', reload: () => console.log('[dom] the game asked to reload the page: not here'), assign() {}, replace() {}, toString: () => href };
}
// the page's address: ?gpu=1 (the game's WebGPU path, which the core takes over) and whatever --q= adds (--q=air=0&x=1)
const q = (core.args.find((a) => a.startsWith('--q=')) || '').slice(4);
setLocation('?gpu=1&core=1' + (q ? '&' + q.replace(/^[?&]/, '') : ''));
G.history = { state: null, length: 1, pushState() {}, replaceState() {}, back() {}, forward() {}, go() {} };

const pads = [];
G.navigator = {
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) cs-core', platform: 'Win32', language: 'en-US', languages: ['en-US'], vendor: 'cs-core',
  hardwareConcurrency: 8, deviceMemory: 8, maxTouchPoints: 0, onLine: true, cookieEnabled: false, webdriver: false,
  getGamepads: () => pads, vibrate: () => false, sendBeacon: () => true,
  clipboard: { writeText: () => Promise.resolve(), readText: () => Promise.resolve('') },
  storage: { persist: () => Promise.resolve(false), estimate: () => Promise.resolve({}) },
  permissions: { query: () => Promise.resolve({ state: 'denied', addEventListener() {} }) },
  mediaSession: { setActionHandler() {}, metadata: null }, wakeLock: { request: () => Promise.reject(new Error('no wake lock')) },
  userActivation: { isActive: true, hasBeenActive: true },
};

// ---- storage: kept in a file beside the boot, between runs ----
const STORE = 'storage.json';
function storage(file) {
  let data = {};
  if (file) { try { const b = core.readFile(file); if (b) data = JSON.parse(new TextDecoder().decode(b)); } catch {} }
  let pending = false;
  const save = () => { if (!file || pending) return; pending = true; G.setTimeout(() => { pending = false; core.writeFile(file, JSON.stringify(data)); }, 500); };
  return {
    getItem: (k) => (k in data ? data[k] : null), setItem: (k, v) => { data[k] = String(v); save(); }, removeItem: (k) => { delete data[k]; save(); },
    clear: () => { data = {}; save(); }, key: (i) => Object.keys(data)[i] ?? null, get length() { return Object.keys(data).length; },
  };
}

// ---- text, URLs, bytes (the browser has these; V8 alone does not) ----
G.TextEncoder = class { encode(s = '') { s = String(s); const out = []; for (let i = 0; i < s.length; i++) { let c = s.codePointAt(i); if (c > 0xffff) i++; if (c < 0x80) out.push(c); else if (c < 0x800) out.push(0xc0 | (c >> 6), 0x80 | (c & 63)); else if (c < 0x10000) out.push(0xe0 | (c >> 12), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); else out.push(0xf0 | (c >> 18), 0x80 | ((c >> 12) & 63), 0x80 | ((c >> 6) & 63), 0x80 | (c & 63)); } return new Uint8Array(out); } };
G.TextDecoder = class {
  decode(b) {
    if (!b) return ''; const u = b instanceof Uint8Array ? b : b.buffer ? new Uint8Array(b.buffer, b.byteOffset, b.byteLength) : new Uint8Array(b);
    let s = '', i = u[0] === 0xef && u[1] === 0xbb && u[2] === 0xbf ? 3 : 0; const parts = [];
    while (i < u.length) {
      const c = u[i++]; let p;
      if (c < 0x80) p = c; else if (c < 0xe0) p = ((c & 31) << 6) | (u[i++] & 63); else if (c < 0xf0) p = ((c & 15) << 12) | ((u[i++] & 63) << 6) | (u[i++] & 63);
      else p = ((c & 7) << 18) | ((u[i++] & 63) << 12) | ((u[i++] & 63) << 6) | (u[i++] & 63);
      s += String.fromCodePoint(p); if (s.length > 8192) { parts.push(s); s = ''; }
    }
    parts.push(s); return parts.join('');
  }
};
G.localStorage = storage(STORE); G.sessionStorage = storage(null);
G.URLSearchParams = class {
  constructor(q = '') { this.p = []; if (typeof q === 'string') { for (const kv of q.replace(/^\?/, '').split('&')) if (kv) { const [k, v = ''] = kv.split('='); this.p.push([decodeURIComponent(k.replace(/\+/g, ' ')), decodeURIComponent(v.replace(/\+/g, ' '))]); } } else if (q) for (const [k, v] of Object.entries(q)) this.p.push([k, String(v)]); }
  get(k) { const e = this.p.find((x) => x[0] === k); return e ? e[1] : null; } getAll(k) { return this.p.filter((x) => x[0] === k).map((x) => x[1]); }
  has(k) { return this.p.some((x) => x[0] === k); } set(k, v) { this.delete(k); this.p.push([k, String(v)]); } append(k, v) { this.p.push([k, String(v)]); }
  delete(k) { this.p = this.p.filter((x) => x[0] !== k); } forEach(f) { this.p.forEach(([k, v]) => f(v, k, this)); }
  entries() { return this.p[Symbol.iterator](); } keys() { return this.p.map((x) => x[0])[Symbol.iterator](); } [Symbol.iterator]() { return this.entries(); }
  toString() { return this.p.map(([k, v]) => encodeURIComponent(k) + '=' + encodeURIComponent(v)).join('&'); }
};
G.URL = class {
  constructor(u, base) {
    u = String(u); if (!/^[a-z]+:/i.test(u) && base) { const b = String(base).replace(/[?#].*$/, ''); u = u.startsWith('/') ? b.replace(/^([a-z]+:\/\/[^/]*).*$/i, '$1') + u : b.replace(/[^/]*$/, '') + u; }
    const m = u.match(/^([a-z]+:)(?:\/\/([^/?#]*))?([^?#]*)(\?[^#]*)?(#.*)?$/i) || [];
    this.protocol = m[1] || ''; this.host = this.hostname = m[2] || ''; this.port = ''; this.pathname = m[3] || '/'; this.search = m[4] || ''; this.hash = m[5] || '';
    this.origin = this.protocol + '//' + this.host; this.href = u; this.searchParams = new G.URLSearchParams(this.search);
  }
  toString() { return this.href; }
  static createObjectURL() { return 'blob:native'; } static revokeObjectURL() {}
};
G.atob = (s) => { const k = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; let o = '', b = 0, n = 0; for (const ch of String(s).replace(/[^A-Za-z0-9+/]/g, '')) { b = (b << 6) | k.indexOf(ch); n += 6; if (n >= 8) { n -= 8; o += String.fromCharCode((b >> n) & 255); } } return o; };
G.btoa = (s) => { const k = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; let o = ''; for (let i = 0; i < s.length; i += 3) { const a = s.charCodeAt(i), b = s.charCodeAt(i + 1), c = s.charCodeAt(i + 2); o += k[a >> 2] + k[((a & 3) << 4) | (b >> 4 || 0)] + (i + 1 < s.length ? k[((b & 15) << 2) | (c >> 6 || 0)] : '=') + (i + 2 < s.length ? k[c & 63] : '='); } return o; };
G.structuredClone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
G.crypto = { getRandomValues: (a) => { for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 2 ** (a.BYTES_PER_ELEMENT * 8)); return a; }, randomUUID: () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => ((Math.random() * 16) | (c === 'y' ? 8 : 0)).toString(16)), subtle: anything('crypto.subtle') };
G.Blob = class { constructor(parts = [], o = {}) { this.parts = parts; this.type = o.type || ''; this.size = parts.reduce((n, p) => n + (p.length || p.byteLength || 0), 0); } text() { return Promise.resolve(this.parts.join('')); } arrayBuffer() { return Promise.resolve(new ArrayBuffer(0)); } };
G.File = G.Blob; G.FormData = class { append() {} };

// ---- timers: the core's setTimeout; intervals, animation frames and idle callbacks on top of it ----
const intervals = new Map(); let nextInterval = 1;
G.setInterval = (fn, ms = 0, ...a) => { const id = nextInterval++; const tick = () => { if (!intervals.has(id)) return; intervals.set(id, G.setTimeout(tick, Math.max(4, ms))); try { fn(...a); } catch (e) { console.error('[dom] interval threw: ' + (e && e.stack || e)); } }; intervals.set(id, G.setTimeout(tick, Math.max(4, ms))); return -id; };
G.clearInterval = (id) => { id = -id; if (intervals.has(id)) { G.clearTimeout(intervals.get(id)); intervals.delete(id); } };
const coreTimeout = G.setTimeout, coreClear = G.clearTimeout;
G.setTimeout = (fn, ms, ...a) => coreTimeout(a.length ? () => fn(...a) : typeof fn === 'function' ? fn : () => {}, ms || 0);
G.clearTimeout = (id) => (id > 0 ? coreClear(id) : id < 0 ? G.clearInterval(id) : undefined);
let frameCbs = new Map(), nextFrame = 1;
G.requestAnimationFrame = (fn) => { const id = nextFrame++; frameCbs.set(id, fn); return id; };
G.cancelAnimationFrame = (id) => frameCbs.delete(id);
G.requestIdleCallback = (fn) => G.setTimeout(() => fn({ didTimeout: false, timeRemaining: () => 8 }), 1);
G.cancelIdleCallback = (id) => G.clearTimeout(id);
G.reportError = (e) => console.error('[dom] reported: ' + (e && e.stack || e));

// ---- fetch: files of the game's folder ----
export let root = '';
export function setRoot(dir) { root = dir.replace(/\/?$/, '/'); }
const fileOf = (u) => { u = String(u).replace(/^https?:\/\/native\.local\//, '').replace(/[?#].*$/, ''); return root + decodeURIComponent(u.replace(/^\.?\//, '')); };
class Response {
  constructor(buf, url) { this.buf = buf; this.ok = !!buf; this.status = buf ? 200 : 404; this.url = url; this.headers = { get: () => null, has: () => false }; }
  arrayBuffer() { return this.buf ? Promise.resolve(this.buf) : Promise.reject(new Error('404 ' + this.url)); }
  text() { return this.arrayBuffer().then((b) => new TextDecoder().decode(b)); }
  json() { return this.text().then(JSON.parse); }
  blob() { return this.arrayBuffer().then((b) => new G.Blob([b])); }
  clone() { return new Response(this.buf, this.url); }
}
G.Response = Response;
G.fetch = (u) => {
  const url = typeof u === 'string' ? u : u && u.url || String(u);
  if (/^(https?:)?\/\//.test(url) && !/native\.local/.test(url)) { note('fetch from the network'); return Promise.reject(new TypeError('no network here: ' + url)); }
  const buf = core.readFile(fileOf(url));
  return new Promise((ok) => coreTimeout(() => ok(new Response(buf, url)), 0));
};
G.XMLHttpRequest = class { open(m, u) { this.u = u; } send() { const b = core.readFile(fileOf(this.u)); this.status = b ? 200 : 404; this.response = b; this.responseText = b ? new TextDecoder().decode(b) : ''; this.readyState = 4; G.setTimeout(() => { this.onload && this.onload(); this.onreadystatechange && this.onreadystatechange(); }, 0); } setRequestHeader() {} addEventListener(t, f) { this['on' + t] = f; } };

// ---- what isn't here yet: sound, the network, workers, observers ----
const audio = () => { note('sound'); const a = anything('AudioContext'); a.state = 'running'; a.currentTime = 0; a.sampleRate = 48000; a.resume = () => Promise.resolve(); a.suspend = () => Promise.resolve(); a.close = () => Promise.resolve(); a.decodeAudioData = (b, ok) => { const buf = anything('AudioBuffer'); buf.duration = 1; buf.length = 48000; buf.numberOfChannels = 2; buf.sampleRate = 48000; buf.getChannelData = () => new Float32Array(48000); if (ok) ok(buf); return Promise.resolve(buf); }; a.createBuffer = (ch, len, rate) => ({ duration: len / rate, length: len, numberOfChannels: ch, sampleRate: rate, getChannelData: () => new Float32Array(len), copyToChannel() {} }); return a; };
G.AudioContext = G.webkitAudioContext = function () { return audio(); };
G.OfflineAudioContext = function () { const a = audio(); a.startRendering = () => Promise.resolve(a.createBuffer(2, 1, 48000)); return a; };
G.Audio = class extends Node { constructor(src) { super('audio'); this.src = src; this.volume = 1; this.paused = true; } };
G.AudioWorkletNode = function () { return anything('AudioWorkletNode'); };
for (const k of ['ResizeObserver', 'MutationObserver', 'IntersectionObserver', 'PerformanceObserver']) G[k] = class { constructor(cb) { this.cb = cb; } observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } };
G.WebSocket = class extends EventTarget { constructor(u) { super(); note('WebSocket'); this.url = u; this.readyState = 3; G.setTimeout(() => { this.dispatchEvent(new Event('error')); this.dispatchEvent(new Event('close')); }, 0); } send() {} close() {} };
G.RTCPeerConnection = function () { note('RTCPeerConnection'); return anything('RTCPeerConnection'); };
G.BroadcastChannel = class { postMessage() {} close() {} addEventListener() {} };
G.Worker = class extends EventTarget { constructor(u) { super(); note('Worker ' + u); } postMessage() {} terminate() {} };
G.SharedArrayBuffer = G.SharedArrayBuffer || ArrayBuffer;
G.caches = { keys: () => Promise.resolve([]), open: () => Promise.reject(new Error('no caches')), delete: () => Promise.resolve(false), match: () => Promise.resolve(undefined) };
G.indexedDB = anything('indexedDB');
G.speechSynthesis = anything('speechSynthesis');
G.performance.mark = () => {}; G.performance.measure = () => {}; G.performance.getEntriesByName = () => []; G.performance.getEntriesByType = () => []; G.performance.timeOrigin = Date.now() - performance.now(); G.performance.memory = { usedJSHeapSize: 0, jsHeapSizeLimit: 4e9, totalJSHeapSize: 0 };
G.CSS = { supports: () => false, escape: (s) => s };
G.DOMParser = class { parseFromString() { return document; } };
G.queueMicrotask = G.queueMicrotask || ((f) => Promise.resolve().then(f));

// ---- input: core.pollInput each frame, as the page's events ----
const MOUSE = ['left', 'middle', 'right'];
let held = new Set(), buttons = 0, mx = info.width / 2, my = info.height / 2;
const keyOf = (code) => (/^Key[A-Z]$/.test(code) ? code.slice(3).toLowerCase() : /^Digit\d$/.test(code) ? code.slice(5) : { Space: ' ', Escape: 'Escape', Enter: 'Enter', Tab: 'Tab', Backspace: 'Backspace', ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Control', ControlRight: 'Control', AltLeft: 'Alt', AltRight: 'Alt' }[code] || code);
function send(target, type, o) { const e = new Event(type, { bubbles: true, cancelable: true, ...o }); e.target = target; target.dispatchEvent(e); if (target !== document && !target.isConnected) document.dispatchEvent(e); if (!e.__stopUp) G.dispatchEvent(e); return e; }
export const injected = new Set(); // keys held by a script (main.js --keys)
export function pumpInput(canvas) {
  const s = core.pollInput();
  for (const k of injected) if (k === 'Mouse0') s.buttons |= 1; else if (k === 'Mouse2') s.buttons |= 2; // (pollInput's bits: left 1, right 2)
  const now = new Set([...s.keys, ...[...injected].filter((k) => !k.startsWith('Mouse'))]), mods = { shiftKey: now.has('ShiftLeft') || now.has('ShiftRight'), ctrlKey: now.has('ControlLeft') || now.has('ControlRight'), altKey: now.has('AltLeft') || now.has('AltRight'), metaKey: false };
  const at = document.activeElement && document.activeElement !== document.body ? document.activeElement : document.body;
  for (const k of now) if (!held.has(k)) send(at, 'keydown', { code: k, key: keyOf(k), repeat: false, ...mods });
  for (const k of held) if (!now.has(k)) send(at, 'keyup', { code: k, key: keyOf(k), ...mods });
  held = now;
  const target = canvas || document.body;
  if (s.dx || s.dy || s.x !== mx || s.y !== my) {
    mx = s.x; my = s.y;
    const o = { clientX: mx, clientY: my, pageX: mx, pageY: my, offsetX: mx, offsetY: my, screenX: mx, screenY: my, movementX: s.dx, movementY: s.dy, buttons: s.buttons, pointerType: 'mouse', pointerId: 1, isPrimary: true, ...mods };
    send(target, 'pointermove', o); send(target, 'mousemove', o);
  }
  for (let b = 0; b < 3; b++) {
    const bit = 1 << b, was = buttons & bit, is = s.buttons & bit;
    if (was === is) continue;
    const button = b === 1 ? 2 : b === 2 ? 1 : 0; // (pollInput's bits: left, right, middle; the page's button numbers: left 0, middle 1, right 2)
    const o = { clientX: mx, clientY: my, offsetX: mx, offsetY: my, button, buttons: s.buttons, pointerType: 'mouse', pointerId: 1, isPrimary: true, ...mods };
    if (is) { send(target, 'pointerdown', o); send(target, 'mousedown', o); } else { send(target, 'pointerup', o); send(target, 'mouseup', o); send(target, 'click', o); }
  }
  buttons = s.buttons;
  if (s.wheel) send(target, 'wheel', { deltaY: s.wheel * 100, deltaMode: 0, clientX: mx, clientY: my });
  // a gamepad as navigator.getGamepads() gives it (the standard layout)
  if (s.pad) {
    const p = s.pad, b = [];
    for (let i = 0; i < 17; i++) { const v = i === 6 ? p.lt : i === 7 ? p.rt : (p.buttons >> i) & 1; b.push({ pressed: v > 0.5, touched: v > 0, value: +v }); }
    const had = !!pads[0];
    pads[0] = { id: p.id, index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes: [p.lx, p.ly, p.rx, p.ry], buttons: b, vibrationActuator: { playEffect: () => Promise.resolve(), reset() {} } };
    if (!had) send(G, 'gamepadconnected', { gamepad: pads[0] });
  } else if (pads[0]) { const gp = pads[0]; pads.length = 0; send(G, 'gamepaddisconnected', { gamepad: gp }); }
}

// ---- one frame: input, then the page's animation-frame callbacks ----
export function runFrame(t, canvas) {
  pumpInput(canvas);
  const cbs = frameCbs; frameCbs = new Map();
  for (const fn of cbs.values()) { try { fn(t); } catch (e) { console.error('[dom] frame callback threw: ' + (e && e.stack || e)); } }
}

export function ready() {
  document.readyState = 'interactive'; document.dispatchEvent(new Event('DOMContentLoaded', { bubbles: true }));
  document.readyState = 'complete'; G.dispatchEvent(new Event('load')); document.dispatchEvent(new Event('readystatechange'));
}
