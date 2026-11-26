import { canvasClasses, ImageData, CanvasGradient, CanvasPattern, CanvasRenderingContext2D, flushCanvases } from './canvas.js';
import { GPUCanvasContext, installWebGPU, gpuTick } from './webgpu.js';
import { installAudio, audioTick } from './audio.js';

// The browser the game expects, on the native core: window, document and its elements (each one mirrored into the core's own
// document, engine/core/src/page.rs, which styles, lays out and draws the page over the frame), events (the keyboard, the mouse on
// what the page has under it, the pad), timers, storage, fetch (files from the game's folder), the page's canvases and images
// (canvas.js), and stand-ins for what is not here yet (sound). What the game reaches for that isn't here is counted (missing()), so
// a run says where the native game still falls apart.
//   import './dom.js' first, before anything that reads the browser.

const G = globalThis;
// A page's hidden frame (an iframe, core.realmOpen: the solo partner's game) runs this file again in a realm of its own, told so by its
// globals: { search, parent, top }. It has no page of its own on screen, no input and no storage (its core answers so: frameCore below).
const FRAME = G.__frame || null;
if (FRAME && core.__global === null) core.__global = G; // (the frame's core runs its scripts here)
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
// Events go the DOM's way: down the target's path through the capturing listeners (the window first), the target's own, then back up
// through the bubbling ones (the window last, when the target is on the page). stopPropagation ends it after the node it is at.
// (Without the capture phase, a window listener added with capture, which hears a key before anything on the page, heard it last or
// not at all: the first launch's flash notice never closed.)
const pathOf = (t) => { const p = []; for (let n = t; n; n = n.parentNode || n.host) p.push(n); if (t !== G && p[p.length - 1] === G.document) p.push(G); return p; };
const captures = (o) => o === true || !!(o && o.capture);
function fire(node, e, phase) { // phase: 1 capturing, 2 at the target, 3 bubbling
  e.currentTarget = node; e.eventPhase = phase;
  const l = node.__ls && node.__ls[e.type];
  if (l) for (const x of [...l]) {
    if ((phase === 1 && !x.capture) || (phase === 3 && x.capture)) continue;
    if (x.once) node.removeEventListener(e.type, x.fn, x.capture);
    try { typeof x.fn === 'function' ? x.fn.call(node, e) : x.fn.handleEvent(e); } catch (err) { console.error(`[dom] a ${e.type} listener threw: ${err && err.stack || err}`); }
    if (e.__stop) return;
  }
  if (phase !== 1) { const on = node['on' + e.type]; if (typeof on === 'function') { try { on.call(node, e); } catch (err) { console.error(`[dom] on${e.type} threw: ${err && err.stack || err}`); } } }
}
function dispatchAlong(path, e) {
  if (!e.target) e.target = path[0];
  for (let i = path.length - 1; i > 0 && !e.__stopUp; i--) fire(path[i], e, 1);
  if (!e.__stopUp) fire(path[0], e, 2);
  if (e.bubbles) for (let i = 1; i < path.length && !e.__stopUp; i++) fire(path[i], e, 3);
  e.currentTarget = null; e.eventPhase = 0;
  return !e.defaultPrevented;
}
class EventTarget {
  addEventListener(type, fn, opts) { if (!fn) return; const capture = captures(opts); const l = (this.__ls || (this.__ls = {}))[type] || (this.__ls[type] = []); if (!l.some((e) => e.fn === fn && e.capture === capture)) l.push({ fn, once: !!(opts && opts.once), capture }); }
  removeEventListener(type, fn, opts) { const capture = captures(opts); const l = this.__ls && this.__ls[type]; if (l) this.__ls[type] = l.filter((e) => !(e.fn === fn && e.capture === capture)); }
  dispatchEvent(e) { return dispatchAlong(pathOf(this), e); }
}
class Event {
  constructor(type, o = {}) { Object.assign(this, o); this.type = type; this.bubbles = !!o.bubbles; this.defaultPrevented = false; this.timeStamp = performance.now(); }
  preventDefault() { this.defaultPrevented = true; }
  stopPropagation() { this.__stopUp = true; }
  stopImmediatePropagation() { this.__stop = this.__stopUp = true; }
}
G.EventTarget = EventTarget; G.Event = Event;
for (const k of ['CustomEvent', 'KeyboardEvent', 'MouseEvent', 'PointerEvent', 'WheelEvent', 'TouchEvent', 'FocusEvent', 'UIEvent', 'GamepadEvent']) G[k] = class extends Event {};

// ---- the page: every node is a node of the core's document too (engine/core/src/page.rs: Blitz), kept in step, so the page is
// styled, laid out and drawn by the core, and read back from it (sizes, computed styles, what is under the pointer) ----
const rootDir = String((core.args.find((x) => x.startsWith('--root=')) || '--root=.').slice(7));
const PAGE = core.pageStart(core.getInfo().width, core.getInfo().height, rootDir, rootDir.replace(/\/?$/, '/') + 'engine/game/fonts', core.getInfo().scale || 1);
const byPage = new Map(); // the page's id -> the node (weakly): where an event at a point goes
const dropNode = new FinalizationRegistry((id) => { byPage.delete(id); core.pageDrop(id); });
function adopt(node, id) { node.__p = id; if (id !== null && id !== undefined) { byPage.set(id, new WeakRef(node)); if (id !== PAGE) dropNode.register(node, id); } }
export function nodeOf(id) { const r = id === null || id === undefined ? null : byPage.get(id); const n = r ? r.deref() : null; return n && n.nodeType === 3 ? n.parentNode : n || null; }

const camel = (s) => s.replace(/-([a-z])/g, (_, c) => c.toUpperCase());
const kebab = (k) => (k.startsWith('--') ? k : k === 'cssFloat' ? 'float' : k.replace(/^(webkit|moz|ms)(?=[A-Z])/, '-$1').replace(/[A-Z]/g, (c) => '-' + c.toLowerCase()));
const decls = (t) => String(t || '').split(';').map((d) => { const i = d.indexOf(':'); return i < 0 ? null : [d.slice(0, i).trim().toLowerCase(), d.slice(i + 1).trim()]; }).filter((d) => d && d[0] && d[1] !== '');

class ClassList {
  constructor(el) { this.el = el; this.s = new Set(); }
  __set(v) { this.s = new Set(String(v).split(/\s+/).filter(Boolean)); }
  __sync() { const v = [...this.s].join(' '); this.el.attributes.class = v; core.pageAttr(this.el.__p, 'class', v); }
  add(...c) { const n = this.s.size; c.forEach((x) => this.s.add(String(x))); if (this.s.size !== n) this.__sync(); }
  remove(...c) { let ch = false; c.forEach((x) => { ch = this.s.delete(String(x)) || ch; }); if (ch) this.__sync(); }
  toggle(c, on) { const v = on === undefined ? !this.s.has(c) : !!on; if (v !== this.s.has(c)) { v ? this.s.add(c) : this.s.delete(c); this.__sync(); } return v; }
  contains(c) { return this.s.has(c); }
  replace(a, b) { if (this.s.delete(a)) { this.s.add(b); this.__sync(); return true; } return false; }
  item(i) { return [...this.s][i] ?? null; }
  forEach(f) { [...this.s].forEach(f); }
  get length() { return this.s.size; }
  get value() { return [...this.s].join(' '); }
  toString() { return this.value; }
  [Symbol.iterator]() { return this.s.values(); }
}

// an element's inline style: what the page's code sets goes to the core's document as it is set
function styleOf(el) {
  const vals = new Map();
  const api = {
    setProperty(k, v) { k = kebab(String(k)); v = v === null || v === undefined ? '' : String(v); if (v === '') { if (vals.delete(k)) core.pageStyle(el.__p, k, null); } else if (vals.get(k) !== v) { vals.set(k, v); core.pageStyle(el.__p, k, v); } },
    getPropertyValue(k) { return vals.get(kebab(String(k))) || ''; },
    getPropertyPriority() { return ''; },
    removeProperty(k) { k = kebab(String(k)); const old = vals.get(k) || ''; if (vals.delete(k)) core.pageStyle(el.__p, k, null); return old; },
    item(i) { return [...vals.keys()][i] || ''; },
    get length() { return vals.size; },
    get cssText() { return [...vals].map(([k, v]) => `${k}: ${v};`).join(' '); },
    set cssText(t) { t = String(t ?? ''); vals.clear(); for (const [k, v] of decls(t)) vals.set(k, v); el.attributes.style = t; core.pageAttr(el.__p, 'style', t); },
    __parse(t) { vals.clear(); for (const [k, v] of decls(t)) vals.set(k, v); },
  };
  return new Proxy(api, {
    get(t, k) { if (k in t) return t[k]; if (typeof k !== 'string') return undefined; return vals.get(kebab(k)) ?? ''; },
    set(t, k, v) { if (k === 'cssText') t.cssText = v; else t.setProperty(k, v); return true; },
  });
}

// data-* attributes as el.dataset
const dataKey = (k) => 'data-' + String(k).replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
function datasetOf(el) {
  return new Proxy({}, {
    get(_, k) { return typeof k === 'string' ? el.attributes[dataKey(k)] : undefined; },
    set(_, k, v) { el.setAttribute(dataKey(k), v); return true; },
    deleteProperty(_, k) { el.removeAttribute(dataKey(k)); return true; },
    has(_, k) { return dataKey(k) in el.attributes; },
    ownKeys() { return Object.keys(el.attributes).filter((a) => a.startsWith('data-')).map((a) => camel(a.slice(5))); },
    getOwnPropertyDescriptor(_, k) { const v = el.attributes[dataKey(k)]; return v === undefined ? undefined : { value: v, enumerable: true, configurable: true, writable: true }; },
  });
}

// ---- shadow trees: the core's document has none, so their styles are kept apart the way polyfills do it. In the core's copy of
// the page (only there), an element in a shadow tree carries data-sh="N" and its host data-shhost="N"; a shadow tree's stylesheets
// are rewritten to match only inside it (:host meaning its host), and the document's stylesheets not to match inside any. ----
let shadows = 0;
// the top-level pieces of `s` split at `sep` (not inside brackets, parentheses or quotes)
function splitTop(s, sep) {
  const out = []; let depth = 0, q = null, last = 0;
  for (let i = 0; i < s.length; i++) {
    const c = s[i];
    if (q) { if (c === '\\') i++; else if (c === q) q = null; continue; }
    if (c === '"' || c === "'") q = c;
    else if (c === '(' || c === '[') depth++;
    else if (c === ')' || c === ']') depth--;
    else if (depth === 0 && c === sep) { out.push(s.slice(last, i)); last = i + 1; }
  }
  out.push(s.slice(last));
  return out;
}
// a selector's compounds and the combinators between them: ['a', ' ', 'b.c', '>', 'd']
function compounds(sel) {
  const out = []; let cur = '', depth = 0, q = null;
  const flush = () => { if (cur.trim()) out.push(cur.trim()); cur = ''; };
  for (let i = 0; i < sel.length; i++) {
    const c = sel[i];
    if (q) { cur += c; if (c === '\\') { cur += sel[++i] || ''; } else if (c === q) q = null; continue; }
    if (c === '"' || c === "'") { q = c; cur += c; continue; }
    if (c === '(' || c === '[') depth++;
    if (c === ')' || c === ']') depth--;
    if (depth === 0 && (c === '>' || c === '+' || c === '~')) { flush(); out.push(c); continue; }
    if (depth === 0 && /\s/.test(c)) { if (cur.trim()) { flush(); if (!/^[>+~ ]$/.test(out[out.length - 1] || '')) out.push(' '); } continue; }
    cur += c;
  }
  flush();
  while (out.length && /^[>+~ ]$/.test(out[out.length - 1])) out.pop();
  return out;
}
// an attribute test added to a compound, before its pseudo-element
function withAttr(compound, attr) {
  const m = /(::?(?:before|after|first-line|first-letter|placeholder|selection|marker|backdrop|-webkit-[\w-]+))$/i.exec(compound);
  return m ? compound.slice(0, m.index) + attr + m[1] : compound + attr;
}
function scopeSelector(sel, n) {
  const parts = compounds(sel), mark = `[data-sh="${n}"]`, host = `[data-shhost="${n}"]`;
  return parts.map((c) => {
    if (/^[>+~ ]$/.test(c)) return c === ' ' ? ' ' : ` ${c} `;
    let m;
    if ((m = /^:host-context\((.*)\)(.*)$/.exec(c))) return `${m[1]} ${host}${m[2]}`;
    if ((m = /^:host\((.*)\)(.*)$/.exec(c))) return `${host}${m[1]}${m[2]}`;
    if (c.startsWith(':host')) return host + c.slice(5);
    if ((m = /^::slotted\((.*)\)$/.exec(c))) return `${host} > ${m[1]}`;
    return withAttr(c, mark);
  }).join('');
}
function documentSelector(sel) {
  const parts = compounds(sel);
  if (!parts.length) return sel;
  parts[parts.length - 1] = withAttr(parts[parts.length - 1], ':not([data-sh])');
  return parts.map((c) => (c === ' ' ? ' ' : /^[>+~]$/.test(c) ? ` ${c} ` : c)).join('');
}
// a stylesheet with each rule's selectors passed through f; @media and the like looked into, @keyframes and @font-face kept
export function rewriteCss(css, f) {
  css = String(css).replace(/\/\*[\s\S]*?\*\//g, '');
  let out = '', i = 0;
  const next = (from, ch) => { let q = null; for (let k = from; k < css.length; k++) { const c = css[k]; if (q) { if (c === '\\') k++; else if (c === q) q = null; continue; } if (c === '"' || c === "'") q = c; else if (c === ch) return k; } return -1; };
  const close = (open) => { let depth = 0, q = null; for (let k = open; k < css.length; k++) { const c = css[k]; if (q) { if (c === '\\') k++; else if (c === q) q = null; continue; } if (c === '"' || c === "'") q = c; else if (c === '{') depth++; else if (c === '}' && --depth === 0) return k; } return css.length - 1; };
  while (i < css.length) {
    const b = next(i, '{'), semi = next(i, ';');
    if (b < 0) { out += css.slice(i); break; }
    if (semi >= 0 && semi < b && css.slice(i, semi).trim().startsWith('@')) { out += css.slice(i, semi + 1); i = semi + 1; continue; }
    const prelude = css.slice(i, b).trim(), end = close(b), body = css.slice(b + 1, end);
    if (prelude.startsWith('@')) out += /^@(media|supports|layer|container|document)/i.test(prelude) ? `${prelude}{${rewriteCss(body, f)}}` : `${prelude}{${body}}`;
    else out += splitTop(prelude, ',').map((x) => (x.trim() ? f(x.trim()) : x)).join(', ') + `{${body}}`;
    i = end + 1;
  }
  return out;
}
const cssCache = new Map(); // (a stylesheet's text and scope -> as the core's document gets it)
function styleText(text, n) {
  const key = n + '\u0001' + text;
  let v = cssCache.get(key);
  if (v === undefined) { v = rewriteCss(text, n ? (x) => scopeSelector(x, n) : documentSelector); if (cssCache.size > 512) cssCache.clear(); cssCache.set(key, v); }
  return v;
}
// a node (and what is in it) put into shadow tree n (0: the document): its mark in the core's copy, its stylesheets rewritten
function enterShadow(node, n) {
  if ((node.__sh || 0) === n) return;
  node.__sh = n;
  if (node.nodeType === 1) {
    core.pageAttr(node.__p, 'data-sh', n ? String(n) : null);
    if (node.localName === 'style') for (const t of node.childNodes) if (t.nodeType === 3) core.pageText(t.__p, styleText(t.__data, n));
  }
  for (const c of node.childNodes) enterShadow(c, n);
}

const rectOf = (r) => (r ? { x: r[0], y: r[1], left: r[0], top: r[1], width: r[2], height: r[3], right: r[0] + r[2], bottom: r[1] + r[3] } : { x: 0, y: 0, left: 0, top: 0, width: 0, height: 0, right: 0, bottom: 0 });

let nodes = 0;
// kind: 0 an element (tag), 1 text, 2 a comment, 11 a fragment, 9 the document
class Node extends EventTarget {
  constructor(tag, kind = 0, value = '') {
    super();
    this.childNodes = []; this.parentNode = null; this.__n = nodes++;
    if (kind === 0) {
      const t = String(tag || 'div').toLowerCase();
      this.nodeType = 1; this.localName = t; this.tagName = this.nodeName = t.toUpperCase();
      this.attributes = {}; this.style = styleOf(this); this.classList = new ClassList(this); this.dataset = datasetOf(this);
      adopt(this, core.pageNew(0, t));
    } else if (kind === 1 || kind === 2) {
      this.nodeType = kind === 1 ? 3 : 8; this.nodeName = kind === 1 ? '#text' : '#comment'; this.__data = String(value);
      adopt(this, core.pageNew(kind, this.__data));
    } else {
      this.nodeType = kind; this.nodeName = kind === 9 ? '#document' : '#document-fragment';
      this.attributes = {}; this.__p = kind === 9 ? PAGE : null;
      if (kind === 9) byPage.set(PAGE, new WeakRef(this));
    }
  }
  // ---- the tree ----
  get parentElement() { return this.parentNode && this.parentNode.nodeType === 1 ? this.parentNode : null; }
  get children() { return this.childNodes.filter((n) => n.nodeType === 1); }
  get firstChild() { return this.childNodes[0] || null; }
  get lastChild() { return this.childNodes[this.childNodes.length - 1] || null; }
  get firstElementChild() { return this.children[0] || null; }
  get lastElementChild() { const c = this.children; return c[c.length - 1] || null; }
  get childElementCount() { return this.children.length; }
  get nextSibling() { const p = this.parentNode; return p ? p.childNodes[p.childNodes.indexOf(this) + 1] || null : null; }
  get previousSibling() { const p = this.parentNode; return p ? p.childNodes[p.childNodes.indexOf(this) - 1] || null : null; }
  get nextElementSibling() { let n = this.nextSibling; while (n && n.nodeType !== 1) n = n.nextSibling; return n; }
  get previousElementSibling() { let n = this.previousSibling; while (n && n.nodeType !== 1) n = n.previousSibling; return n; }
  get isConnected() { let n = this; while (n.parentNode || n.host) n = n.parentNode || n.host; return n === document; }
  get ownerDocument() { return document; }
  getRootNode() { let n = this; while (n.parentNode) n = n.parentNode; return n; }
  // the node the page's children of this one go under (a shadow root's are its host's)
  get __pageParent() { return this.host ? this.host.__p : this.__p; }
  __insert(c, ref) {
    if (!c || c === this) return c;
    if (c.nodeType === 11 && !c.host) { for (const k of [...c.childNodes]) this.__insert(k, ref); return c; }
    if (c.parentNode) c.parentNode.__detach(c);
    const i = ref ? this.childNodes.indexOf(ref) : -1;
    if (i >= 0) this.childNodes.splice(i, 0, c); else this.childNodes.push(c);
    c.parentNode = this;
    const pp = this.__pageParent;
    if (c.__p !== null && c.__p !== undefined) {
      if (pp !== null && pp !== undefined) {
        // before the next of its new siblings that the page has
        let next = i >= 0 ? this.childNodes[i + 1] : null;
        while (next && (next.__p === null || next.__p === undefined)) next = next.nextSibling;
        core.pageInsert(pp, c.__p, next ? next.__p : null);
      } else core.pageRemove(c.__p);
    }
    // (its shadow tree: the parent's, or the shadow root's own; a stylesheet's text as that tree's)
    const n = this.__shadowId || this.__sh || 0;
    if (c.nodeType === 1 || c.nodeType === 11) enterShadow(c, n);
    if (this.localName === 'style' && c.nodeType === 3) core.pageText(c.__p, styleText(c.__data, n));
    if (c.tagName === 'SCRIPT' && c.textContent && this.isConnected) core.runScript(c.textContent, c.__name || 'inline script');
    else if (c.tagName === 'SCRIPT' && this.isConnected && c.getAttribute('src') && !c.__ran) loadScript(c);
    if (c.localName === 'iframe' && this.isConnected) openFrame(c);
    return c;
  }
  __detach(c) { const i = this.childNodes.indexOf(c); if (i >= 0) this.childNodes.splice(i, 1); c.parentNode = null; if (c.__p !== null && c.__p !== undefined) core.pageRemove(c.__p); if (c.localName === 'iframe') closeFrame(c); }
  appendChild(c) { return this.__insert(c, null); }
  insertBefore(c, ref) { return this.__insert(c, ref || null); }
  removeChild(c) { if (c && c.parentNode === this) this.__detach(c); return c; }
  remove() { if (this.parentNode) this.parentNode.__detach(this); }
  replaceChild(n, o) { this.__insert(n, o); this.removeChild(o); return o; }
  append(...cs) { for (const c of cs) this.__insert(typeof c === 'object' && c ? c : document.createTextNode(c), null); }
  prepend(...cs) { const first = this.firstChild; for (const c of cs) this.__insert(typeof c === 'object' && c ? c : document.createTextNode(c), first); }
  after(...cs) { const p = this.parentNode; if (!p) return; const next = this.nextSibling; for (const c of cs) p.__insert(typeof c === 'object' && c ? c : document.createTextNode(c), next); }
  before(...cs) { const p = this.parentNode; if (!p) return; for (const c of cs) p.__insert(typeof c === 'object' && c ? c : document.createTextNode(c), this); }
  replaceWith(...cs) { const p = this.parentNode; if (!p) return; this.before(...cs); p.__detach(this); }
  replaceChildren(...cs) { for (const c of [...this.childNodes]) this.__detach(c); this.append(...cs); }
  insertAdjacentElement(where, c) { const w = String(where).toLowerCase(); if (w === 'beforebegin') this.before(c); else if (w === 'afterbegin') this.prepend(c); else if (w === 'afterend') this.after(c); else this.appendChild(c); return c; }
  insertAdjacentHTML(where, html) { const f = document.createDocumentFragment(); parseInto(f, String(html)); this.insertAdjacentElement(where, f); }
  insertAdjacentText(where, text) { this.insertAdjacentElement(where, document.createTextNode(text)); }
  contains(n) { while (n) { if (n === this) return true; n = n.parentNode || n.host; } return false; }
  hasChildNodes() { return this.childNodes.length > 0; }
  cloneNode(deep) {
    let n;
    if (this.nodeType === 3) return document.createTextNode(this.__data);
    if (this.nodeType === 8) return document.createComment(this.__data);
    if (this.nodeType === 11) n = document.createDocumentFragment();
    else { n = document.createElement(this.localName); for (const [k, v] of Object.entries(this.attributes)) n.setAttribute(k, v); }
    if (deep) for (const c of this.childNodes) n.appendChild(c.cloneNode(true));
    return n;
  }
  // ---- text ----
  get data() { return this.__data ?? ''; }
  set data(v) {
    this.__data = String(v ?? '');
    if (this.nodeType === 3) core.pageText(this.__p, this.parentNode && this.parentNode.localName === 'style' ? styleText(this.__data, this.parentNode.__sh || 0) : this.__data);
  }
  get nodeValue() { return this.nodeType === 3 || this.nodeType === 8 ? this.__data : null; }
  set nodeValue(v) { if (this.nodeType === 3 || this.nodeType === 8) this.data = v; }
  get length() { return (this.__data || '').length; }
  get textContent() { if (this.nodeType === 3 || this.nodeType === 8) return this.__data; let t = ''; for (const c of this.childNodes) if (c.nodeType !== 8) t += c.textContent; return t; }
  set textContent(v) {
    if (this.nodeType === 3 || this.nodeType === 8) { this.data = v; return; }
    v = v === null || v === undefined ? '' : String(v);
    // (text replacing text: the one node changes, as a HUD's counter does every frame)
    if (this.childNodes.length === 1 && this.childNodes[0].nodeType === 3) { if (this.childNodes[0].__data !== v) this.childNodes[0].data = v; return; }
    for (const c of [...this.childNodes]) this.__detach(c);
    if (v !== '') this.__insert(document.createTextNode(v), null);
  }
  get innerText() { return this.textContent; } set innerText(v) { this.textContent = v; }
  get innerHTML() { return this.childNodes.map(serialize).join(''); }
  set innerHTML(v) { v = String(v ?? ''); for (const c of [...this.childNodes]) this.__detach(c); if (v) parseInto(this, v); }
  get outerHTML() { return serialize(this); }
  // ---- attributes ----
  get id() { return this.attributes ? this.attributes.id ?? '' : ''; } set id(v) { this.setAttribute('id', v); }
  get className() { return this.attributes ? this.attributes.class ?? '' : ''; } set className(v) { this.setAttribute('class', v); }
  get hidden() { return !!this.attributes && 'hidden' in this.attributes; } set hidden(v) { if (v) this.setAttribute('hidden', ''); else this.removeAttribute('hidden'); }
  get disabled() { return !!this.attributes && 'disabled' in this.attributes; } set disabled(v) { if (v) this.setAttribute('disabled', ''); else this.removeAttribute('disabled'); }
  get title() { return this.attributes ? this.attributes.title ?? '' : ''; } set title(v) { this.setAttribute('title', v); }
  get tabIndex() { return +(this.attributes && this.attributes.tabindex) || 0; } set tabIndex(v) { this.setAttribute('tabindex', v); }
  setAttribute(k, v) {
    if (!this.attributes) return;
    k = String(k).toLowerCase(); v = String(v);
    this.attributes[k] = v;
    if (k === 'class') this.classList.__set(v);
    else if (k === 'style') this.style.__parse(v);
    core.pageAttr(this.__p, k, v);
  }
  getAttribute(k) { return this.attributes ? this.attributes[String(k).toLowerCase()] ?? null : null; }
  hasAttribute(k) { return !!this.attributes && String(k).toLowerCase() in this.attributes; }
  removeAttribute(k) {
    k = String(k).toLowerCase();
    if (!this.attributes || !(k in this.attributes)) return;
    delete this.attributes[k];
    if (k === 'class') this.classList.__set('');
    else if (k === 'style') this.style.__parse('');
    core.pageAttr(this.__p, k, null);
  }
  toggleAttribute(k, on) { const v = on === undefined ? !this.hasAttribute(k) : !!on; v ? this.setAttribute(k, '') : this.removeAttribute(k); return v; }
  getAttributeNames() { return Object.keys(this.attributes || {}); }
  // ---- selectors ----
  matches(sel) { return match(this, sel); }
  closest(sel) { let n = this; while (n && n.nodeType === 1) { if (match(n, sel)) return n; n = n.parentNode; } return null; }
  querySelector(sel) { return query(this, sel, true); }
  querySelectorAll(sel) { return query(this, sel, false); }
  getElementsByTagName(t) { return query(this, t, false); }
  getElementsByClassName(c) { return query(this, String(c).trim().split(/\s+/).map((x) => '.' + x).join(''), false); }
  getElementById(id) { return query(this, '#' + id, true); }
  // ---- layout, from the core's document ----
  getBoundingClientRect() { return rectOf(this.__p !== null && this.__p !== undefined && this.isConnected ? core.pageRect(this.__p) : null); }
  getClientRects() { const r = this.getBoundingClientRect(); return r.width || r.height ? [r] : []; }
  get offsetWidth() { return Math.round(this.getBoundingClientRect().width); } get offsetHeight() { return Math.round(this.getBoundingClientRect().height); }
  get offsetLeft() { return Math.round(this.getBoundingClientRect().left); } get offsetTop() { return Math.round(this.getBoundingClientRect().top); }
  get offsetParent() { return this.parentElement; }
  get clientWidth() { return this === document.documentElement ? G.innerWidth : this.offsetWidth; } get clientHeight() { return this === document.documentElement ? G.innerHeight : this.offsetHeight; }
  get scrollWidth() { return this.offsetWidth; } get scrollHeight() { return this.offsetHeight; }
  get scrollTop() { return this.__st || 0; } set scrollTop(v) { const d = +v - (this.__st || 0); this.__st = +v; if (d) core.pageScrollBy(this.__p, 0, d); }
  get scrollLeft() { return this.__sl || 0; } set scrollLeft(v) { const d = +v - (this.__sl || 0); this.__sl = +v; if (d) core.pageScrollBy(this.__p, d, 0); }
  scrollTo(x, y) { if (typeof x === 'object' && x) { y = x.top; x = x.left; } if (y !== undefined) this.scrollTop = y; if (x !== undefined) this.scrollLeft = x; }
  scroll(x, y) { this.scrollTo(x, y); }
  scrollBy(x, y) { if (typeof x === 'object' && x) { y = x.top; x = x.left; } core.pageScrollBy(this.__p, +x || 0, +y || 0); }
  scrollIntoView() {}
  // ---- focus and the rest ----
  focus() { if (document.activeElement !== this) { const was = document.activeElement; document.activeElement = this; core.pageFocus(this.__p); if (was && was !== this) was.dispatchEvent(new Event('blur')); this.dispatchEvent(new Event('focus')); } }
  blur() { if (document.activeElement === this) { document.activeElement = document.body; this.dispatchEvent(new Event('blur')); } }
  click() { this.dispatchEvent(new Event('click', { bubbles: true, cancelable: true })); }
  animate() { note('element.animate'); const a = { finished: Promise.resolve(), cancel() {}, finish() {}, play() {}, pause() {}, onfinish: null }; G.setTimeout(() => a.onfinish && a.onfinish(), 0); return a; }
  getAnimations() { return []; }
  requestPointerLock() { return askLock(this); }
  requestFullscreen() { return Promise.resolve(); }
  setPointerCapture() {} releasePointerCapture() {} hasPointerCapture() { return false; }
  // a shadow root: its children are drawn as the host's (the core's document has no shadow trees yet)
  attachShadow() { const r = new Node('', 11); r.host = this; r.mode = 'open'; r.__shadowId = ++shadows; this.shadowRoot = r; core.pageAttr(this.__p, 'data-shhost', String(r.__shadowId)); return r; }
  showModal() { this.open = true; } show() { this.open = true; } close() { this.open = false; }
  play() { return Promise.resolve(); } pause() {} load() {} canPlayType() { return ''; }
  select() {} setSelectionRange() {} checkValidity() { return true; } reportValidity() { return true; }
}

const VOIDS = /^(area|base|br|col|embed|hr|img|input|link|meta|source|track|wbr)$/;
const esc = (t) => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
function serialize(n) {
  if (n.nodeType === 3) return esc(n.__data);
  if (n.nodeType === 8) return `<!--${n.__data}-->`;
  if (n.nodeType !== 1) return n.childNodes.map(serialize).join('');
  const attrs = Object.entries(n.attributes).map(([k, v]) => ` ${k}="${String(v).replace(/"/g, '&quot;')}"`).join('');
  return VOIDS.test(n.localName) ? `<${n.localName}${attrs}>` : `<${n.localName}${attrs}>${n.childNodes.map(serialize).join('')}</${n.localName}>`;
}

// selectors: tag, #id, .class, [attr], [attr=value], :not(), comma lists, descendants and children
function simple(el, s) {
  if (el.nodeType !== 1) return false;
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
    for (let i = parts.length - 2; i >= 0; i--) { while (n && n.nodeType === 1 && !simple(n, parts[i])) n = n.parentNode; if (!n || n.nodeType !== 1) return false; n = n.parentNode; }
    return true;
  });
}
const made = new Map();
function query(root, sel, first) {
  const out = [];
  const walk = (n) => { for (const c of n.childNodes) { if (c.nodeType !== 1) continue; if (match(c, sel)) { out.push(c); if (first) return true; } if (walk(c)) return true; if (c.shadowRoot && c.shadowRoot !== root && walk(c.shadowRoot)) return true; } return false; };
  walk(root);
  if (first) {
    if (out[0]) return out[0];
    const id = sel.match(/^#([\w-]+)$/); if (id && root === document) return document.getElementById(id[1]);
    note(sel + ' (not on the page)');
    return null;
  }
  return out;
}

// ---- canvases and images: drawn and decoded by the core (canvas.js over engine/core/src/canvas2d.rs) ----
const { HTMLCanvasElement, OffscreenCanvas, HTMLImageElement, ImageBitmap, createImageBitmap } = canvasClasses({
  Node, Event, note, GPUCanvasContext,
  readUrl: (url) => core.readFile(fileOf(url)),
  later: (fn) => G.setTimeout(fn, 0),
});
Object.assign(G, { HTMLCanvasElement, OffscreenCanvas, HTMLImageElement, Image: HTMLImageElement, ImageBitmap, createImageBitmap, ImageData, CanvasGradient, CanvasPattern, CanvasRenderingContext2D });
G.HTMLElement = G.Element = Node;
// each kind of element its own class, as the DOM has them: instanceof by the element's tag. (With one class for every element, every
// canvas and image was a video to three.js, which took a video's size, none, and made every image texture one pixel: Earth's photograph,
// every canvas the game draws a texture on, flat.)
const tagClass = (...tags) => class extends Node {
  constructor() { super(tags[0]); }
  static [Symbol.hasInstance](o) { return !!o && o.nodeType === 1 && tags.includes(o.localName); }
};
Object.assign(G, { HTMLDivElement: tagClass('div'), HTMLSpanElement: tagClass('span'), HTMLInputElement: tagClass('input'), HTMLButtonElement: tagClass('button'),
  HTMLSelectElement: tagClass('select'), HTMLTextAreaElement: tagClass('textarea'), HTMLAnchorElement: tagClass('a'), HTMLVideoElement: tagClass('video'),
  HTMLAudioElement: tagClass('audio'), HTMLMediaElement: tagClass('video', 'audio') });
G.Node = Node; G.Text = Node; G.DocumentFragment = Node; G.ShadowRoot = Node;
Object.assign(Node, { ELEMENT_NODE: 1, TEXT_NODE: 3, COMMENT_NODE: 8, DOCUMENT_NODE: 9, DOCUMENT_FRAGMENT_NODE: 11 });
// ---- form controls, as HTML has them: attributes reflected as properties (type, min, max, step, name ...); an input's value is its value
// attribute until the page sets it (then its own: the attribute stays), a range's kept within min and max on its step, a checkbox's
// checked the same with its checked attribute; a select's options, selectedIndex and value from its options. The core's page is told
// what a control now shows (its value and checked attributes there), so what it draws follows. (The settings tool reads inp.type, min,
// max and value to draw each row: without them every row was a slider at its left end.)
const prop = (name, get, set) => Object.defineProperty(Node.prototype, name, { configurable: true, get, set });
const attrOf = (el, a) => (el.attributes ? el.attributes[a] : undefined);
for (const [n, a] of [['name'], ['min'], ['max'], ['step'], ['placeholder'], ['htmlFor', 'for'], ['href'], ['alt'], ['rel'], ['target'], ['lang'], ['dir'], ['accessKey', 'accesskey'], ['autocomplete'], ['inputMode', 'inputmode'], ['pattern'], ['download'], ['action'], ['method'], ['defaultValue', 'value']]) {
  const at = a || n.toLowerCase();
  prop(n, function () { return attrOf(this, at) ?? ''; }, function (v) { this.setAttribute(at, v); });
}
for (const [n, a] of [['required'], ['readOnly', 'readonly'], ['multiple'], ['autofocus'], ['noValidate', 'novalidate'], ['defaultChecked', 'checked'], ['defaultSelected', 'selected'], ['open'], ['inert']]) {
  const at = a || n.toLowerCase();
  prop(n, function () { return !!this.attributes && at in this.attributes; }, function (v) { if (v) this.setAttribute(at, ''); else this.removeAttribute(at); });
}
const INPUT_TYPES = new Set(['text', 'search', 'tel', 'url', 'email', 'password', 'date', 'month', 'week', 'time', 'datetime-local', 'number', 'range', 'color', 'checkbox', 'radio', 'file', 'submit', 'image', 'reset', 'button', 'hidden']);
prop('type', function () {
  const a = attrOf(this, 'type');
  switch (this.localName) {
    case 'input': { const t = a ? String(a).toLowerCase() : 'text'; return INPUT_TYPES.has(t) ? t : 'text'; }
    case 'button': { const t = a ? String(a).toLowerCase() : 'submit'; return t === 'reset' || t === 'button' ? t : 'submit'; }
    case 'select': return this.multiple ? 'select-multiple' : 'select-one';
    case 'textarea': return 'textarea';
    default: return a ?? '';
  }
}, function (v) { this.setAttribute('type', v); });
// a range's value: a number within [min, max] (0 and 100 by default), on its step from min (1 by default, 'any' none); its middle when unset
const num = (v, d) => { const x = parseFloat(v); return Number.isFinite(x) ? x : d; };
const rangeValue = (el, v) => {
  const mn = num(attrOf(el, 'min'), 0), mx = Math.max(mn, num(attrOf(el, 'max'), 100)), sa = attrOf(el, 'step');
  const st = sa === 'any' ? 0 : num(sa, 1) > 0 ? num(sa, 1) : 1;
  let x = num(v, NaN); if (!Number.isFinite(x)) x = mn + (mx - mn) / 2;
  if (st) { x = mn + Math.round((x - mn) / st) * st; while (x > mx + 1e-9) x -= st; }
  return String(+Math.min(mx, Math.max(mn, x)).toFixed(10));
};
const told = (el, k, v) => { if (el.__p != null) core.pageAttr(el.__p, k, v); }; // (the core's page only: the attributes the page reads stay its own)
prop('value', function () {
  switch (this.localName) {
    case 'select': { const o = this.options[this.selectedIndex]; return o ? o.value : ''; }
    case 'option': return attrOf(this, 'value') ?? this.text;
    case 'textarea': return this.__dirty ? this.__value : this.textContent;
    case 'input': {
      const t = this.type;
      if (t === 'checkbox' || t === 'radio') return attrOf(this, 'value') ?? 'on';
      const v = this.__dirty ? this.__value : attrOf(this, 'value') ?? '';
      return t === 'range' ? rangeValue(this, v) : v;
    }
    default: return this.attributes ? attrOf(this, 'value') ?? '' : undefined;
  }
}, function (v) {
  v = v == null ? '' : String(v);
  const t = this.localName;
  if (t === 'select') { this.selectedIndex = this.options.findIndex((o) => o.value === v); return; }
  if (t === 'textarea' || (t === 'input' && this.type !== 'checkbox' && this.type !== 'radio')) {
    this.__dirty = true; this.__value = t === 'input' && this.type === 'range' ? rangeValue(this, v) : v;
    told(this, 'value', this.__value); return;
  }
  if (this.attributes) this.setAttribute('value', v);
});
prop('valueAsNumber', function () { const x = parseFloat(this.value); return Number.isFinite(x) ? x : NaN; }, function (v) { this.value = String(v); });
prop('checked', function () { return this.__checkedSet ? !!this.__checked : !!this.attributes && 'checked' in this.attributes; }, function (v) {
  v = !!v; this.__checkedSet = true; this.__checked = v;
  // (one radio of a name checked at a time, in its form or its tree)
  if (v && this.localName === 'input' && this.type === 'radio' && this.name) {
    let root = this; while (root.parentNode && root.localName !== 'form') root = root.parentNode;
    const walk = (n) => { for (const c of n.childNodes || []) { if (c !== this && c.localName === 'input' && c.type === 'radio' && c.name === this.name) { c.__checkedSet = true; c.__checked = false; told(c, 'checked', null); } walk(c); } };
    walk(root);
  }
  told(this, 'checked', v ? '' : null);
});
prop('indeterminate', function () { return !!this.__indet; }, function (v) { this.__indet = !!v; });
// a select's options (its option children and those in its optgroups), which is selected, and an option's own
prop('options', function () {
  if (this.localName !== 'select' && this.localName !== 'datalist') return undefined;
  const out = []; const walk = (n) => { for (const c of n.childNodes) { if (c.localName === 'option') out.push(c); else if (c.localName === 'optgroup') walk(c); } };
  walk(this); out.item = (i) => out[i] ?? null; out.namedItem = (k) => out.find((o) => o.id === k || o.name === k) ?? null;
  return out;
});
prop('selectedIndex', function () {
  const o = this.options; if (!o) return undefined;
  const i = o.findIndex((x) => x.selected); if (i >= 0 || this.multiple) return i;
  return o.findIndex((x) => !x.disabled); // (a single select shows its first option when none is chosen)
}, function (i) { const o = this.options; if (!o) return; i = +i; o.forEach((x, k) => { x.__selSet = true; x.__sel = k === i; told(x, 'selected', k === i ? '' : null); }); });
prop('selectedOptions', function () { const o = this.options; return o ? (this.multiple ? o.filter((x) => x.selected) : [o[this.selectedIndex]].filter(Boolean)) : undefined; });
prop('selected', function () { return this.__selSet ? !!this.__sel : !!this.attributes && 'selected' in this.attributes; }, function (v) {
  v = !!v; this.__selSet = true; this.__sel = v; told(this, 'selected', v ? '' : null);
  if (v) { const sel = this.closest && this.closest('select'); if (sel && !sel.multiple) for (const o of sel.options) if (o !== this) { o.__selSet = true; o.__sel = false; told(o, 'selected', null); } }
});
prop('index', function () { const sel = this.localName === 'option' && this.closest && this.closest('select'); return sel ? sel.options.indexOf(this) : 0; });
prop('text', function () { return this.localName === 'option' ? this.textContent.replace(/\s+/g, ' ').trim() : this.textContent; }, function (v) { this.textContent = v; });
prop('form', function () { return this.closest ? this.closest('form') : null; });
prop('src', function () { return attrOf(this, 'src') ?? ''; }, function (v) { this.setAttribute('src', v); });
prop('contentWindow', function () { return this.localName === 'iframe' ? this.__win || null : undefined; });
prop('contentDocument', function () { return this.localName === 'iframe' && this.__win ? this.__win.document : undefined; });

// ---- the document, made from the game's page ----
class Document extends Node {
  constructor() {
    super('', 9);
    this.documentElement = new Node('html'); this.head = new Node('head'); this.body = new Node('body');
    this.documentElement.appendChild(this.head); this.documentElement.appendChild(this.body); this.appendChild(this.documentElement);
    this.byId = new Map(); this.activeElement = this.body; this.pointerLockElement = null; this.fullscreenElement = null;
    this.readyState = 'loading'; this.visibilityState = 'visible'; this.hidden = false; this.cookie = ''; this.title = 'Counterstance';
    this.fonts = { load: () => Promise.resolve([]), ready: Promise.resolve(), check: () => true, add() {}, addEventListener() {} };
  }
  createElement(tag) { tag = String(tag).toLowerCase(); return tag === 'canvas' ? new HTMLCanvasElement() : tag === 'img' ? new HTMLImageElement() : new Node(tag); }
  createElementNS(ns, tag) { return this.createElement(tag); }
  createTextNode(t) { return new Node('', 1, String(t)); }
  createDocumentFragment() { return new Node('', 11); }
  createComment(t = '') { return new Node('', 2, String(t)); }
  getElementById(id) {
    let el = this.byId.get(id);
    if (el && el.isConnected && el.id === id) return el;
    el = query(this, '#' + String(id).replace(/([^\w-])/g, '\\$1'), false)[0] || null;
    if (el) this.byId.set(id, el); else note('#' + id + ' (not on the page)');
    return el;
  }
  elementFromPoint(x, y) { return nodeOf(core.pageHit(x, y)); }
  exitPointerLock() { endLock(); }
  exitFullscreen() { return Promise.resolve(); }
  hasFocus() { return true; }
  execCommand() { return false; }
}
const document = new Document();
G.document = document;

// the page's elements, from its HTML: its head (styles, the fonts it links) and its body, as written; scripts are run by main.js
export function buildPage(html) {
  const head = /<head[^>]*>([\s\S]*?)<\/head>/i.exec(html);
  if (head) parseInto(document.head, head[1], true);
  const b = html.indexOf('<body');
  parseInto(document.body, html.slice(html.indexOf('>', b) + 1, html.lastIndexOf('</body>')), true);
  const attrs = /<body([^>]*)>/i.exec(html);
  if (attrs) for (const a of attrs[1].matchAll(/([\w-]+)(?:="([^"]*)")?/g)) document.body.setAttribute(a[1], a[2] ?? '');
  return document;
}

const ENTITIES = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: '\u00a0', middot: '\u00b7', mdash: '\u2014', ndash: '\u2013', hellip: '\u2026', times: '\u00d7', copy: '\u00a9', rarr: '\u2192', larr: '\u2190', uarr: '\u2191', darr: '\u2193', bull: '\u2022', deg: '\u00b0', rsquo: '\u2019', lsquo: '\u2018', ldquo: '\u201c', rdquo: '\u201d' };
const unescape = (t) => t.replace(/&(#x[0-9a-f]+|#\d+|\w+);/gi, (m, e) => (e[0] === '#' ? String.fromCodePoint(e[1] === 'x' || e[1] === 'X' ? parseInt(e.slice(2), 16) : +e.slice(1)) : ENTITIES[e] ?? m));

// HTML into nodes under `into` (the page, or what the game sets as innerHTML): elements, their text, <style> with its CSS;
// scripts and templates are left out
function parseInto(into, html, page = false) {
  const re = /<!--[\s\S]*?-->|<(\/?)([a-zA-Z][\w-]*)((?:"[^"]*"|'[^']*'|[^'">])*?)(\/?)>/g;
  const stack = [into];
  let m, last = 0;
  const text = (t) => { if (!t) return; const top = stack[stack.length - 1]; if (!/\S/.test(t) && (page || top === into)) return; top.__insert(document.createTextNode(unescape(t)), null); };
  while ((m = re.exec(html))) {
    text(html.slice(last, m.index)); last = m.index + m[0].length;
    if (m[0].startsWith('<!--')) continue;
    const [, close, tag, attrs, self] = m, t = tag.toLowerCase();
    if (close) { for (let i = stack.length - 1; i > 0; i--) if (stack[i].localName === t) { stack.length = i; break; } continue; }
    if (t === 'script' || t === 'template' || t === 'style' || t === 'textarea' || t === 'title') {
      // raw text up to the closing tag
      const end = html.toLowerCase().indexOf(`</${t}`, last);
      const body = html.slice(last, end < 0 ? html.length : end);
      last = end < 0 ? html.length : html.indexOf('>', end) + 1; re.lastIndex = last;
      if (t === 'script' || t === 'template') continue;
      if (t === 'title') { document.title = unescape(body.trim()); continue; }
      const el = document.createElement(t);
      for (const a of attrs.matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) el.setAttribute(a[1], unescape(a[2] ?? a[3] ?? a[4] ?? ''));
      if (body) el.__insert(document.createTextNode(t === 'style' ? body : unescape(body)), null);
      stack[stack.length - 1].__insert(el, null);
      continue;
    }
    const el = document.createElement(t);
    for (const a of attrs.matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+)))?/g)) el.setAttribute(a[1], unescape(a[2] ?? a[3] ?? a[4] ?? ''));
    stack[stack.length - 1].__insert(el, null);
    if (!self && !VOIDS.test(t)) stack.push(el);
  }
  text(html.slice(last));
}

// ---- the window ----
// Its size in CSS pixels, as a browser has it: the window's pixels over Windows' display scale (core.getInfo().scale, 1.5 at 150%), which
// is devicePixelRatio. (2026-11-26, the user on an RTX 4060 laptop at a high scale: the menus "scaled far too small", clicks missing them,
// with the page laid out in the window's own pixels)
const info = core.getInfo();
const cssSize = (i) => { const dpr = i.scale > 0 ? i.scale : 1; return { dpr, w: Math.round(i.width / dpr), h: Math.round(i.height / dpr) }; };
const css0 = cssSize(info);
Object.assign(G, {
  window: G, top: FRAME ? FRAME.top : G, parent: FRAME ? FRAME.parent : G, frames: G, devicePixelRatio: css0.dpr,
  innerWidth: css0.w, innerHeight: css0.h, outerWidth: css0.w, outerHeight: css0.h,
  screen: { width: css0.w, height: css0.h, availWidth: css0.w, availHeight: css0.h, orientation: { type: 'landscape-primary', angle: 0, addEventListener() {} } },
  visualViewport: { width: css0.w, height: css0.h, scale: 1, offsetTop: 0, offsetLeft: 0, addEventListener() {} },
  scrollX: 0, scrollY: 0, scrollTo() {}, scroll() {}, focus() {}, blur() {}, print() {}, alert: (t) => console.log('[alert] ' + t), confirm: () => false, prompt: () => null,
  open: () => null, close() {}, postMessage() {}, isSecureContext: true, crossOriginIsolated: true, origin: 'file://', // (isolated: SharedArrayBuffer is shared with the workers, as on the live site)
  // computed styles, from the core's document
  getComputedStyle: (el) => {
    const get = (k) => (el && el.__p !== null && el.__p !== undefined && el.isConnected ? core.pageComputed(el.__p, kebab(String(k))) : '');
    return new Proxy({ getPropertyValue: get, getPropertyPriority: () => '' }, { get: (t, k) => (k in t ? t[k] : typeof k === 'string' ? get(k) : undefined) });
  },
  matchMedia: (q) => ({ matches: /dark|fine|hover|landscape/.test(q) && !/coarse|reduce|portrait|none/.test(q), media: q, addEventListener() {}, removeEventListener() {}, addListener() {}, removeListener() {} }),
});
for (const k of ['addEventListener', 'removeEventListener', 'dispatchEvent']) G[k] = (...a) => EventTarget.prototype[k].apply(G, a); // (called bare too: addEventListener('keydown', ...))

export function setLocation(search, hash = '') {
  const href = 'http://native.local/index.html' + search + hash;
  G.location = { href, search, hash, pathname: '/index.html', origin: 'http://native.local', protocol: 'http:', host: 'native.local', hostname: 'native.local', port: '', reload: () => console.log('[dom] the game asked to reload the page: not here'), assign() {}, replace() {}, toString: () => href };
}
// the page's address: ?gpu=1 (the game's WebGPU path, which the core takes over) and whatever --q= adds (--q=air=0&x=1)
const q = (core.args.find((a) => a.startsWith('--q=')) || '').slice(4);
// --hash=arcade/20/clyde: a route into the game (js/route.js), as the address's #arcade/20/clyde
const route = (core.args.find((x) => x.startsWith('--hash=')) || '').slice(7);
if (FRAME) setLocation(FRAME.search || '');
else setLocation('?gpu=1&core=1' + (q ? '&' + q.replace(/^[?&]/, '') : ''), route ? '#' + route.replace(/^#/, '') : '');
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
installWebGPU(G.navigator); // (navigator.gpu: WebGPU on the core's device, for a canvas the page draws with three.js itself)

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
G.localStorage = storage(FRAME ? null : STORE); G.sessionStorage = storage(null); // (a hidden frame keeps nothing: the partner's game writes nothing to the player's)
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
  // a blob's URL: kept, so a Worker (or an image) made from it finds its bytes
  static createObjectURL(b) { const u = 'blob:native/' + (++blobCount); blobs.set(u, b); return u; }
  static revokeObjectURL(u) { blobs.delete(String(u)); }
};
G.atob = (s) => { const k = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; let o = '', b = 0, n = 0; for (const ch of String(s).replace(/[^A-Za-z0-9+/]/g, '')) { b = (b << 6) | k.indexOf(ch); n += 6; if (n >= 8) { n -= 8; o += String.fromCharCode((b >> n) & 255); } } return o; };
G.btoa = (s) => { const k = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/'; let o = ''; for (let i = 0; i < s.length; i += 3) { const a = s.charCodeAt(i), b = s.charCodeAt(i + 1), c = s.charCodeAt(i + 2); o += k[a >> 2] + k[((a & 3) << 4) | (b >> 4 || 0)] + (i + 1 < s.length ? k[((b & 15) << 2) | (c >> 6 || 0)] : '=') + (i + 2 < s.length ? k[c & 63] : '='); } return o; };
G.structuredClone = (v) => (v === undefined ? v : JSON.parse(JSON.stringify(v)));
G.crypto = { getRandomValues: (a) => { for (let i = 0; i < a.length; i++) a[i] = Math.floor(Math.random() * 2 ** (a.BYTES_PER_ELEMENT * 8)); return a; }, randomUUID: () => 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => ((Math.random() * 16) | (c === 'y' ? 8 : 0)).toString(16)), subtle: anything('crypto.subtle') };
G.Blob = class {
  constructor(parts = [], o = {}) {
    const chunks = parts.map((p) => (p instanceof G.Blob ? p.__bytes : typeof p === 'string' ? new TextEncoder().encode(p) : p instanceof ArrayBuffer ? new Uint8Array(p) : ArrayBuffer.isView(p) ? new Uint8Array(p.buffer, p.byteOffset, p.byteLength) : new TextEncoder().encode(String(p))));
    const n = chunks.reduce((k, c) => k + c.length, 0), b = new Uint8Array(n); let at = 0;
    for (const c of chunks) { b.set(c, at); at += c.length; }
    this.__bytes = b; this.size = n; this.type = o.type || '';
  }
  text() { return Promise.resolve(new TextDecoder().decode(this.__bytes)); }
  arrayBuffer() { return Promise.resolve(this.__bytes.slice().buffer); }
  bytes() { return Promise.resolve(this.__bytes.slice()); }
  slice(a = 0, b = this.size, type = '') { const x = new G.Blob([], { type }); x.__bytes = this.__bytes.slice(a, b); x.size = x.__bytes.length; return x; }
};
G.File = G.Blob; G.FormData = class { append() {} };

// ---- timers: the core's setTimeout; intervals, animation frames and idle callbacks on top of it ----
const blobs = new Map(); let blobCount = 0; // (blob URLs and their blobs)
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
// sound: Web Audio on the core (audio.js over engine/core/src/audio.rs)
installAudio({ EventTarget, Event });
G.Audio = class extends Node { constructor(src) { super('audio'); this.src = src; this.volume = 1; this.paused = true; } };
for (const k of ['ResizeObserver', 'MutationObserver', 'IntersectionObserver', 'PerformanceObserver']) G[k] = class { constructor(cb) { this.cb = cb; } observe() {} unobserve() {} disconnect() {} takeRecords() { return []; } };
G.WebSocket = class extends EventTarget { constructor(u) { super(); note('WebSocket'); this.url = u; this.readyState = 3; G.setTimeout(() => { this.dispatchEvent(new Event('error')); this.dispatchEvent(new Event('close')); }, 0); } send() {} close() {} };
G.RTCPeerConnection = function () { note('RTCPeerConnection'); return anything('RTCPeerConnection'); };
G.BroadcastChannel = class { postMessage() {} close() {} addEventListener() {} };
// MessageChannel: two ports, a message posted on one arriving at the other after this task
class MessagePort extends EventTarget {
  postMessage(data) { const other = this.__other; G.setTimeout(() => { const e = new Event('message'); e.data = data; other.dispatchEvent(e); }, 0); }
  start() {} close() {}
}
G.MessageChannel = class { constructor() { this.port1 = new MessagePort(); this.port2 = new MessagePort(); this.port1.__other = this.port2; this.port2.__other = this.port1; } };
G.MessagePort = MessagePort;
// Web Workers: each a V8 of its own on a thread of its own in the core (engine/core/src/worker.rs), its messages V8's structured clone,
// a SharedArrayBuffer shared; what workers send comes in each frame (workerTick)
G.Worker = class extends EventTarget {
  constructor(url) {
    super();
    url = String(url);
    const b = blobs.get(url);
    const src = b ? new TextDecoder().decode(b.__bytes) : (() => { const f = core.readFile(fileOf(url)); return f ? new TextDecoder().decode(f) : null; })();
    if (src === null) throw new Error(`Failed to construct 'Worker': ${url} was not found.`);
    this.__id = core.workerStart(src, b ? `worker (${url})` : url);
    this.__kb = Math.round(src.length / 1024); this.__in = 0; this.__out = 0; // (for the run's report: workerInfo)
    workers.set(this.__id, this);
    this.onmessage = null; this.onerror = null;
  }
  postMessage(v) { this.__out++; core.workerPost(this.__id, v); }
  terminate() { core.workerTerminate(this.__id); workers.delete(this.__id); }
};
const workers = new Map();
export function workerTick() {
  for (const [id, data, err] of core.workerPoll()) {
    const w = workers.get(id);
    if (!w) continue;
    if (err !== undefined) { const e = new Event('error'); e.message = String(err).split('\n')[0]; e.error = err; console.error(`[worker] ${String(err).split('\n').slice(0, 3).join(' | ')}`); w.dispatchEvent(e); continue; }
    w.__in++; const e = new Event('message'); e.data = data; w.dispatchEvent(e);
  }
}
// each worker: [id, its script's size in kB, messages sent to it, messages from it]
export const workerInfo = () => [...workers.values()].map((w) => [w.__id, w.__kb, w.__out, w.__in]);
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
let held = new Set(), buttons = 0, mx = css0.w / 2, my = css0.h / 2;
const keyOf = (code) => (/^Key[A-Z]$/.test(code) ? code.slice(3).toLowerCase() : /^Digit\d$/.test(code) ? code.slice(5) : { Space: ' ', Escape: 'Escape', Enter: 'Enter', Tab: 'Tab', Backspace: 'Backspace', ArrowUp: 'ArrowUp', ArrowDown: 'ArrowDown', ArrowLeft: 'ArrowLeft', ArrowRight: 'ArrowRight', ShiftLeft: 'Shift', ShiftRight: 'Shift', ControlLeft: 'Control', ControlRight: 'Control', AltLeft: 'Alt', AltRight: 'Alt' }[code] || code);
// an input event, at its target and along its path to the window (by way of the document even when the target has left the page)
function send(target, type, o) {
  const e = new Event(type, { bubbles: true, cancelable: true, ...o }); e.target = target;
  let path = pathOf(target); if (target !== G && !path.includes(document)) path = [...path, document, G];
  dispatchAlong(path, e); return e;
}
// a key's default, as a browser has it: Enter on a focused button or link clicks it as it goes down, Space on a button, checkbox or
// radio as it comes up (unless the page prevented it)
const pressable = (n, k) => n && n.nodeType === 1 && !n.disabled && (n.localName === 'button' || (n.localName === 'input' && (k === 'Enter' ? /^(button|submit|reset|image)$/ : /^(button|submit|reset|image|checkbox|radio)$/).test(n.type)) || (k === 'Enter' && n.localName === 'a' && n.hasAttribute('href')));
export const injected = new Set(); // keys held by a script (main.js --keys)
export const pointer = { x: null, y: null }; // where a script puts the mouse (main.js --clicks)
let hovered = null;
const downAt = [null, null, null];
const chainOf = (n) => { const out = []; while (n) { out.push(n); n = n.parentNode || n.host; } return out; };
function common(a, b) { const up = chainOf(a); for (let n = b; n; n = n.parentNode || n.host) if (up.includes(n)) return n; return b; }
// what a mouse press focuses: the nearest button, input, link or element given a tab index
function focusable(n) { for (; n && n.nodeType === 1; n = n.parentNode || n.host) if (/^(button|input|select|textarea|a)$/.test(n.localName) || n.hasAttribute('tabindex')) return n; return null; }
// the pointer moved onto t: out and over where it was and is, leave and enter for each element it left or entered
function hoverTo(t, o) {
  if (t === hovered) return;
  const old = hovered; hovered = t;
  if (old) { send(old, 'pointerout', o); send(old, 'mouseout', o); }
  if (t) { send(t, 'pointerover', o); send(t, 'mouseover', o); }
  const was = old ? chainOf(old) : [], is = t ? chainOf(t) : [];
  for (const n of was) if (!is.includes(n)) { n.dispatchEvent(new Event('pointerleave', o)); n.dispatchEvent(new Event('mouseleave', o)); }
  for (const n of is.reverse()) if (!was.includes(n)) { n.dispatchEvent(new Event('pointerenter', o)); n.dispatchEvent(new Event('mouseenter', o)); }
}
// ---- the pointer lock, as a browser has it: asked for by the page (the core locks the cursor only then), the page's once the core has
// it (pointerlockchange), an error if it never comes; ended by the page, by Escape or by the window losing focus (pointerlockchange
// again: the game pauses on it). Until this, the core locked the cursor on any click, and the menus couldn't be used.
let lockAsk = null; // { el, frames, ok, no }: asked, not yet had
function askLock(el) {
  if (document.pointerLockElement === el) return Promise.resolve();
  if (lockAsk) lockAsk.no(new Error('superseded'));
  core.setMouseLock(true);
  return new Promise((ok, no) => { lockAsk = { el, frames: 0, ok, no }; });
}
function endLock() {
  if (lockAsk) { lockAsk.no(new Error('ended')); lockAsk = null; }
  core.setMouseLock(false);
  if (document.pointerLockElement) { document.pointerLockElement = null; G.setTimeout(() => document.dispatchEvent(new Event('pointerlockchange')), 0); }
}
function followLock(locked) {
  if (lockAsk) {
    if (locked) { const a = lockAsk; lockAsk = null; document.pointerLockElement = a.el; document.dispatchEvent(new Event('pointerlockchange')); a.ok(); }
    else if (++lockAsk.frames > 30) { const a = lockAsk; lockAsk = null; core.setMouseLock(false); document.dispatchEvent(new Event('pointerlockerror')); a.no(new Error('no pointer lock')); }
  } else if (document.pointerLockElement && !locked) { document.pointerLockElement = null; document.dispatchEvent(new Event('pointerlockchange')); }
}
core.setMouseLock(false); // (the page holds the lock from the start: the core no longer locks on a click)
export function pumpInput(canvas) {
  const s = core.pollInput();
  followLock(!!s.locked);
  for (const k of injected) if (k === 'Mouse0') s.buttons |= 1; else if (k === 'Mouse2') s.buttons |= 2; // (pollInput's bits: left 1, right 2)
  if (pointer.x !== null) { s.x = pointer.x; s.y = pointer.y; } else { s.x /= G.devicePixelRatio; s.y /= G.devicePixelRatio; } // (the core's are the window's pixels)
  const now = new Set([...s.keys, ...[...injected].filter((k) => !k.startsWith('Mouse'))]), mods = { shiftKey: now.has('ShiftLeft') || now.has('ShiftRight'), ctrlKey: now.has('ControlLeft') || now.has('ControlRight'), altKey: now.has('AltLeft') || now.has('AltRight'), metaKey: false };
  const at = document.activeElement && document.activeElement !== document.body ? document.activeElement : document.body;
  for (const k of now) if (!held.has(k)) { const e = send(at, 'keydown', { code: k, key: keyOf(k), repeat: false, ...mods }); if (k === 'Enter' && !e.defaultPrevented && pressable(at, 'Enter')) at.click(); }
  for (const k of held) if (!now.has(k)) { const e = send(at, 'keyup', { code: k, key: keyOf(k), ...mods }); if (k === 'Space' && !e.defaultPrevented && pressable(at, 'Space')) at.click(); }
  held = now;
  // the mouse: its events go to what the page has under it (or to the element holding the pointer lock); its moves hover
  const moved = s.dx || s.dy || s.x !== mx || s.y !== my;
  if (moved) { mx = s.x; my = s.y; if (!document.pointerLockElement) core.pageHover(mx, my); }
  const target = document.pointerLockElement || nodeOf(core.pageHit(mx, my)) || document.body;
  const o = { clientX: mx, clientY: my, pageX: mx, pageY: my, offsetX: mx, offsetY: my, screenX: mx, screenY: my, movementX: s.dx, movementY: s.dy, buttons: s.buttons, pointerType: 'mouse', pointerId: 1, isPrimary: true, ...mods };
  if (moved) {
    if (!document.pointerLockElement) hoverTo(target, o);
    send(target, 'pointermove', o); send(target, 'mousemove', o);
  }
  for (let b = 0; b < 3; b++) {
    const bit = 1 << b, was = buttons & bit, is = s.buttons & bit;
    if (was === is) continue;
    const button = b === 1 ? 2 : b === 2 ? 1 : 0; // (pollInput's bits: left, right, middle; the page's button numbers: left 0, middle 1, right 2)
    const e = { ...o, button, buttons: s.buttons };
    if (is) {
      downAt[button] = target;
      send(target, 'pointerdown', e); send(target, 'mousedown', e);
      const f = focusable(target); if (f && f !== document.activeElement) f.focus();
    } else {
      send(target, 'pointerup', e); send(target, 'mouseup', e);
      const from = downAt[button]; downAt[button] = null;
      const at = from ? common(from, target) : target;
      if (button === 0) send(at, 'click', e); else if (button === 2) send(at, 'contextmenu', e); else send(at, 'auxclick', e);
    }
  }
  buttons = s.buttons;
  if (s.wheel) {
    const e = send(target, 'wheel', { ...o, deltaX: 0, deltaY: s.wheel * 100, deltaZ: 0, deltaMode: 0 });
    if (!e.defaultPrevented) { for (let n = target; n && n.nodeType === 1; n = n.parentNode) { const ov = getComputedStyle(n).overflowY; if (ov === 'auto' || ov === 'scroll') { core.pageScrollBy(n.__p, 0, s.wheel * 100); break; } } }
  }
  // a gamepad as navigator.getGamepads() gives it (the standard layout)
  if (s.pad) {
    const p = s.pad, b = [];
    for (let i = 0; i < 17; i++) { const v = i === 6 ? p.lt : i === 7 ? p.rt : (p.buttons >> i) & 1; b.push({ pressed: v > 0.5, touched: v > 0, value: +v }); }
    const had = !!pads[0];
    pads[0] = { id: p.id, index: 0, connected: true, mapping: 'standard', timestamp: performance.now(), axes: [p.lx, p.ly, p.rx, p.ry], buttons: b, vibrationActuator: { playEffect: () => Promise.resolve(), reset() {} } };
    if (!had) send(G, 'gamepadconnected', { gamepad: pads[0] });
  } else if (pads[0]) { const gp = pads[0]; pads.length = 0; send(G, 'gamepaddisconnected', { gamepad: gp }); }
}

// ---- a script element with a src, added to the page: its file run, then its load (or error) event, as a browser does (the co-op's
// matchmaker, PeerJS, comes so; its load never came and the connect waited forever) ----
function loadScript(el) {
  el.__ran = true;
  const src = el.getAttribute('src');
  G.setTimeout(() => {
    const b = core.readFile(fileOf(src));
    const ok = !!b && core.runScript(new G.TextDecoder().decode(b), src);
    el.dispatchEvent(new Event(ok ? 'load' : 'error'));
  }, 0);
}

// ---- iframes: a frame's page, a realm of its own on this thread (core.realmOpen), the same game files run again with its address
// (the solo partner's: ?bot=1). It draws nothing, takes no input and keeps nothing; its timers stop when it leaves the page; this
// page ticks it each frame (its animation frames, its timers' microtasks) ----
const frames = new Set();
function frameCore() {
  const c = Object.create(core), none = () => undefined;
  c.__global = null;
  Object.assign(c, {
    args: [], pageStart: () => 0, pageNew: () => null, pageAttr: none, pageStyle: none, pageText: none, pageInsert: none, pageRemove: none, pageDrop: none,
    pageRect: () => null, pageComputed: () => '', pageHit: () => null, pageHover: none, pageFocus: none, pageScrollBy: none, pageViewport: none, pageDraw: none,
    pageCanvas: none, pageInfo: () => new Array(13).fill(0), setFrameCallback: none, setMouseLock: none, quit: none, writeFile: none, shot: none,
    runScript: (code, name) => core.runScript(code, name, c.__global), // (in the frame's realm: its global, set by its dom.js)
    pollInput: () => ({ keys: [], buttons: 0, x: 0, y: 0, dx: 0, dy: 0, wheel: 0, locked: false, pad: null }),
  });
  return c;
}
function openFrame(f) {
  if (f.__win || !core.realmOpen) return;
  const src = f.getAttribute('src') || '', search = (src.match(/\?[^#]*/) || [''])[0];
  const life = { closed: false };
  const timeout = (fn, ms) => coreTimeout(() => { if (!life.closed) fn(); }, ms);
  const win = core.realmOpen('engine/game/frame.js', {
    core: frameCore(), console, performance: { now: () => performance.now() }, setTimeout: timeout, clearTimeout: coreClear, queueMicrotask: G.queueMicrotask,
    __frame: { search, parent: G, top: G.top }, __life: life,
  });
  f.__win = win; f.__life = life; frames.add(win);
  G.setTimeout(() => f.dispatchEvent(new Event('load')), 0);
}
function closeFrame(f) {
  if (!f.__win) return;
  f.__life.closed = true; frames.delete(f.__win); f.__win = null;
}

// ---- one frame: input, then the page's animation-frame callbacks ----
export function runFrame(t, canvas) {
  // the window resized: the page takes the new size, and the game hears of it
  const now = core.getInfo(), { dpr, w: width, h: height } = cssSize(now);
  if (width !== G.innerWidth || height !== G.innerHeight || dpr !== G.devicePixelRatio) {
    Object.assign(G, { innerWidth: width, innerHeight: height, outerWidth: width, outerHeight: height, devicePixelRatio: dpr });
    Object.assign(G.screen, { width, height, availWidth: width, availHeight: height });
    Object.assign(G.visualViewport, { width, height });
    core.pageViewport(now.width, now.height, dpr);
    G.dispatchEvent(new Event('resize'));
  }
  const t0 = performance.now();
  pumpInput(canvas);
  gpuTick();
  audioTick();
  workerTick();
  const t1 = performance.now();
  const cbs = frameCbs; frameCbs = new Map();
  for (const fn of cbs.values()) { try { fn(t); } catch (e) { console.error('[dom] frame callback threw: ' + (e && e.stack || e)); } }
  for (const w of frames) { try { if (w.__tick) w.__tick(t); } catch (e) { console.error('[dom] a frame threw: ' + (e && e.stack || e)); } }
  const t2 = performance.now();
  // the page over the frame (painted again when it changed or a canvas in it was drawn on), the canvases' queued drawing sent first
  flushCanvases();
  core.pageDraw();
  const t3 = performance.now();
  timing.input += t1 - t0; timing.game += t2 - t1; timing.page += t3 - t2; timing.frames++;
}
// where each frame's time went (main.js reports it)
export const timing = { input: 0, game: 0, page: 0, frames: 0 };

export function ready() {
  document.readyState = 'interactive'; document.dispatchEvent(new Event('DOMContentLoaded', { bubbles: true }));
  document.readyState = 'complete'; G.dispatchEvent(new Event('load')); document.dispatchEvent(new Event('readystatechange'));
}
