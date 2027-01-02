import { followFinger } from './finger.js';
import { followKeyboard } from './keyboard.js';
import { followNewest } from './newest.js';

/** Puts on the glass what the page describes, and tells what a person does there. It decides nothing. */

/** What the page draws with. Anything else would be a mistake, and stands as a plain piece of text. */
const TAGS = new Set(['a', 'b', 'bdi', 'br', 'button', 'code', 'div', 'em', 'figcaption', 'figure', 'h1', 'h2', 'h3', 'h4', 'header', 'i', 'iframe', 'img', 'input', 'li', 'ol', 'p', 'pre', 'q', 'section', 'small', 'span', 'strong', 'table', 'tbody', 'td', 'textarea', 'th', 'thead', 'tr', 'u', 'ul']);
/** What each element was made from, so that only a difference touches it. */
const drawnAs = new WeakMap();
const NEW = { look: '', children: [] };
/** What was fetched for this page, by the address under which it is drawn. */
const given = new Map();
const kindOf = (one) => typeof one === 'string' ? 'text' : one.icon ? `icon ${one.icon}` : one.key === undefined ? one.tag : `${one.tag} ${one.key}`;

function made(one) {
  if (typeof one === 'string') return document.createTextNode('');
  if (one.tag !== 'icon') return document.createElement(TAGS.has(one.tag) ? one.tag : 'span');
  /** The document holds one of each. */
  const icon = document.getElementById('icons').content.getElementById(one.icon).cloneNode(true);
  icon.removeAttribute('id');
  return icon;
}

/** Every attribute by its own name. One that the drawing does not know is never set. */
function dress(node, one, was) {
  const differs = (name) => one[name] !== was[name];
  const { dataset } = node;
  if (differs('look')) node.setAttribute('class', one.look);
  if (differs('act')) { if (one.act) dataset.act = one.act; else delete dataset.act; }
  if (differs('value')) { if (typeof one.value === 'string') dataset.value = one.value; else delete dataset.value; }
  if (differs('field')) { if (one.field === undefined) delete dataset.field; else dataset.field = one.field; }
  if (differs('question')) { if (one.question === undefined) delete dataset.question; else dataset.question = one.question; }
  if (differs('print')) { if (one.print === undefined) delete dataset.print; else dataset.print = one.print; }
  if (differs('scrolls')) { if (one.scrolls === undefined) delete dataset.scrolls; else dataset.scrolls = one.scrolls; }
  if (differs('top')) { if (one.top === undefined) delete dataset.top; else dataset.top = one.top; }
  if (differs('device')) { if (one.device === undefined) delete dataset.device; else dataset.device = one.device; }
  if (differs('asks')) node.toggleAttribute('data-asks', one.asks === true);
  if (differs('some')) node.toggleAttribute('data-some', one.some === true);
  if (differs('ends')) node.toggleAttribute('data-ends', one.ends === true);
  if (differs('off')) node.disabled = one.off === true;
  if (differs('inert')) node.inert = one.inert === true;
  if (differs('label')) node.ariaLabel = one.label ?? null;
  if (differs('expanded')) node.ariaExpanded = one.expanded === undefined ? null : String(one.expanded);
  if (differs('checked')) node.ariaChecked = one.checked === undefined ? null : String(one.checked);
  if (differs('pressed')) node.ariaPressed = one.pressed === undefined ? null : String(one.pressed);
  if (differs('number')) { if (one.number === undefined) node.removeAttribute('value'); else node.value = one.number; }
  if (differs('role')) node.role = one.role ?? null;
  if (differs('placeholder')) node.placeholder = one.placeholder;
  if (differs('inputmode')) node.inputMode = one.inputmode;
  if (differs('style')) {
    if (was.style) node.style.removeProperty(was.style.split(': ')[0]);
    if (one.style) { const [name, value] = one.style.split(': '); node.style.setProperty(name, value); }
  }
  if (differs('alt')) node.alt = one.alt;
  /** A frame is locked before anything is loaded into it. */
  if (differs('sandbox')) node.setAttribute('sandbox', one.sandbox);
  if (differs('src')) { node.dataset.from = one.src ?? ''; if (given.has(one.src)) node.setAttribute('src', given.get(one.src)); else node.removeAttribute('src'); }
  if (differs('href')) { if (one.href) node.setAttribute('href', one.href); else node.removeAttribute('href'); }
  if (differs('away')) { node.target = '_blank'; node.rel = 'noopener noreferrer'; }
  if (one.tag === 'textarea' && was === NEW) node.rows = 1;
  if (one.tag === 'button' && was === NEW) node.type = 'button';
}

/** `writing` is the field in which letters are still being put together; nobody writes into that one. */
function update(node, one, writing) {
  if (typeof one === 'string') { if (node.data !== one) node.data = one; return; }
  const was = drawnAs.get(node) ?? NEW;
  if (was === one) return;
  if (one.tag === 'icon') node.setAttribute('class', one.look);
  else {
    dress(node, one, was);
    if (one.text !== undefined && node.value !== one.text && node !== writing) node.value = one.text;
    fill(node, one.children, writing);
  }
  drawnAs.set(node, one);
}

/** Children with a key keep their element, the others the next one of their kind. What is gone goes first, so that nothing else has to move. */
function fill(node, children, writing) {
  const old = new Map();
  for (const child of node.childNodes) { const kind = kindOf(drawnAs.get(child) ?? ''); old.set(kind, [...old.get(kind) ?? [], child]); }
  const next = children.map((one) => old.get(kindOf(one))?.shift() ?? made(one));
  for (const left of old.values()) for (const child of left) child.remove();
  let at = node.firstChild;
  next.forEach((child, n) => {
    if (child === at) at = at.nextSibling;
    /** An element that is taken out and put in again forgets how far it was scrolled. */
    else if (child.parentNode === node && node.moveBefore) node.moveBefore(child, at);
    else node.insertBefore(child, at);
    update(child, children[n], writing);
  });
}

/** Less than this is a part of a line, and nothing to read on to. */
const LEFT_OVER = 8;
/** An answer of which more than this lies under the edge counts as one that is not seen. */
const HARDLY_SEEN = 24;
/** Less of a screen than this is not worth a word. */
const WORTH_SAYING = 0.15;
/** So much of a screen goes by at once, so that the last line is still there. */
const STEP = 0.86;
const movement = () => matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth';
const bottomOf = (node) => node.getBoundingClientRect().bottom;

/** Whether the page can stand here: in a browser, with a style that came to its end. Then the sentence that it did not load goes. */
export function standsWhole() {
  if (typeof document !== 'object' || getComputedStyle(document.documentElement).getPropertyValue('--whole').trim() !== '1') return false;
  document.getElementById('not-loaded')?.remove();
  return true;
}
/** Under this width a screen that is touched is that of a phone. */
const PHONE = 600;
export const deviceHere = () => !matchMedia('(pointer: coarse)').matches ? 'computer' : Math.min(screen.width, screen.height) < PHONE ? 'phone' : 'tablet';
/** In a window narrower than this the question and the talk do not fit beside each other. */
const NARROW = 900;
/** And in one of at least this width the agents stand beside what is open. */
const WIDE = 1180;
/** How the parts stand: in a narrow window of a computer as on a tablet. */
export const placesHere = () => deviceHere() === 'computer' && innerWidth < NARROW ? 'tablet' : deviceHere();
export const hostHere = () => location.host;

/** `tell` takes an event of the page, and says whether it did anything. `needs` hears of a file that is drawn, and of what kind its element is. */
export function openScreen(tell, needs, rules) {
  const root = document.getElementById('page');
  /** What came to be drawn while the keyboard of the view before it is still going away. */
  let [next, toFocus] = [null, null];
  let [writing, held, told, ended, measured] = [null, null, '', '', { of: null }];
  /** The elements for which something is on its way. */
  const asked = new WeakSet();
  const find = (what, value) => [...root.querySelectorAll(what)].find(({ dataset }) => value === undefined || dataset.field === value);
  /** Another wording under the same name is another question to the finger. */
  const openQuestion = () => { const open = find('[data-question]'); return open ? `${open.dataset.question} ${open.dataset.print}` : null; };
  const pressed = ({ target }) => { const button = target.closest?.('[data-act]'); return button ? { act: button.dataset.act, value: button.dataset.value ?? null, of: openQuestion() } : null; };

  /** What came to be drawn while a finger was scrolling. */
  let later = null;
  const finger = followFinger(root, () => { if (later) show(...later); else newest.settles(); });
  const newest = followNewest(root, finger.isBusy);
  const keyboard = followKeyboard(root, rules, { rests: () => requestAnimationFrame(look), laid: newest.settles });

  const fitted = new WeakMap();
  /** A table wider than its place stands as one block for each row. */
  function tables() {
    const all = [...root.querySelectorAll('.md .grid')].map((grid) => ({ grid, drawn: drawnAs.get(grid), wide: grid.clientWidth }));
    /** In the letters of the page a table may be wider than in those of the system. Safari forgets who listens for them, so they are counted. */
    const letters = [...document.fonts].filter(({ status }) => status === 'loaded').length;
    /** A long talk may hold many. Each is measured once for what stands in it, the width that it has and the letters, and all of them together. */
    const anew = all.filter(({ grid, drawn, wide }) => { const was = fitted.get(grid); return was?.drawn !== drawn || was.wide !== wide || was.letters !== letters; });
    for (const { grid } of anew) grid.removeAttribute('data-thin');
    const thin = anew.map(({ grid, wide }) => grid.scrollWidth > wide + 1);
    anew.forEach(({ grid, drawn, wide }, n) => { grid.toggleAttribute('data-thin', thin[n]); fitted.set(grid, { drawn, wide, letters }); });
  }
  /** Whether the question fits, how much of it is below, and whether its end was on the screen. */
  function look() {
    const question = find('[data-question]');
    const scroll = question?.querySelector('[data-scrolls=question]');
    if (keyboard.isMoving() || next || !scroll || !scroll.checkVisibility({ visibilityProperty: true }) || scroll.clientHeight === 0 || question.closest('[inert]')) return;
    const id = question.dataset.question;
    const isLong = question.classList.contains('long');
    const wording = `${id} ${question.dataset.print}`;
    /** The question decides this as it was opened, so nothing moves when somebody begins to write, or when it ends. */
    if (measured.of !== wording) measured = { of: wording, wide: innerWidth, next: isLong ? null : question.classList.contains('near') ? 'long' : 'near' };
    if (measured.wide !== innerWidth) { measured = { of: null }; return tell({ what: 'measured', id, fits: 'whole' }); }
    if (!isLong && (measured.next === 'near' || (measured.next === 'long' && question.classList.contains('near')))) {
      const fits = scroll.scrollHeight - scroll.clientHeight > LEFT_OVER ? measured.next : null;
      measured.next = fits === 'near' ? 'long' : null;
      if (fits !== null) return tell({ what: 'measured', id, fits });
    }
    const options = question.querySelector('.foot [data-scrolls=options]');
    /** On a computer the whole foot scrolls, and else only the answers in their drawer. */
    const edge = options ? Math.min(bottomOf(options), bottomOf(question.querySelector('.foot'))) : 0;
    const left = scroll.scrollHeight - scroll.scrollTop - scroll.clientHeight;
    /** "Read on" goes once the end has been seen, and then the text has its place too. */
    const ends = [...question.querySelectorAll('[data-ends]')].at(-1);
    const button = scroll.parentNode.querySelector('.foot > .readon');
    const place = bottomOf(scroll) + (button && getComputedStyle(scroll.parentNode).display === 'flex' ? button.offsetHeight : 0);
    const under = button && ends ? bottomOf(ends) - place : left;
    const high = scroll.clientHeight;
    const screens = !isLong ? 0 : button ? Math.max(1, Math.ceil(under / (high * STEP))) : left > high * WORTH_SAYING ? Math.max(1, Math.round(left / high)) : 0;
    const answers = options ? [...options.children].filter((one) => bottomOf(one) > edge + HARDLY_SEEN).length : 0;
    const now = `${id} ${screens} ${answers}`;
    if (now !== told) { told = now; tell({ what: 'below', id, screens, answers }); }
    /** The page may still have stood at another wording when it heard this, so it hears it again as long as its button stands. */
    if (ends && (wording !== ended || button) && bottomOf(ends) <= place + LEFT_OVER) { ended = wording; tell({ what: 'end', id, print: question.dataset.print }); }
  }

  /** Whatever somebody does means what they see. While a drawing waits the page has gone on, perhaps to another question, so then no press and no key counts. */
  const waits = () => next !== null || later !== null;
  const does = (what) => !waits() && tell(what);
  /** What a key or a screen reader asked for while a drawing waited. A finger can touch once more, and they would never hear that nothing came of it. It counts once that is drawn, if the same still stands there. */
  let kept = null;
  /** When the drawing began to wait. */
  let since = null;
  const stillStands = ({ of, field, act, value }) => of === openQuestion() && (field !== undefined ? document.activeElement?.dataset.field === field
    : [...root.querySelectorAll('[data-act]')].some((one) => one.dataset.act === act && (one.dataset.value ?? null) === value && !one.disabled && !one.closest('[inert]')));
  /** Whatever had to wait is on the glass now. */
  function caughtUp() {
    const [asked, waited] = [kept, performance.now() - since];
    [kept, since] = [null, null];
    /** Not before whoever pressed just now was heard, for they meant what stood there. */
    queueMicrotask(() => { if (asked && stillStands(asked.at)) does(asked.what); tell({ what: 'drawn', waited }); });
  }
  root.addEventListener('pointerdown', (event) => { held = pressed(event); });
  root.addEventListener('click', (event) => {
    /** A key or a screen reader has not said before what stood there, so under them nothing is drawn. */
    if (event.detail !== 0) finger.stops();
    const now = pressed(event);
    /** A touch means what stood there when it began. */
    const meant = event.detail === 0 || (held !== null && ['act', 'value', 'of'].every((name) => held[name] === now?.[name]));
    held = null;
    if (!now || !meant) return;
    const what = { what: 'press', act: now.act, value: now.value };
    if (event.detail === 0 && waits()) kept = { at: now, what }; else does(what);
  });
  root.addEventListener('compositionstart', ({ target }) => { writing = target; });
  root.addEventListener('compositionend', () => { writing = null; });
  root.addEventListener('input', ({ target }) => { if (target.dataset.field) tell({ what: 'write', field: target.dataset.field, text: target.value }); });
  root.addEventListener('scroll', look, { capture: true, passive: true });
  let places = null;
  function fits() {
    const [device, wide, narrow] = [placesHere(), innerWidth > WIDE, innerWidth < PHONE];
    if (`${device} ${wide} ${narrow}` !== places) { places = `${device} ${wide} ${narrow}`; tell({ what: 'places', device, wide, narrow }); }
    tables();
    look();
  }
  addEventListener('resize', fits);
  /** What opens and shuts has moved the rest. */
  for (const moved of ['transitionend', 'animationend']) root.addEventListener(moved, look);
  document.addEventListener('keydown', (event) => {
    if (event.isComposing) return;
    const { key, target, shiftKey: shift } = event;
    const field = target.dataset?.field ?? null;
    const what = { what: 'key', key, field, shift, meta: event.metaKey || event.ctrlKey || event.altKey, onButton: target.closest?.('button, a') !== null };
    if (field !== null && key === 'Enter' && !shift && waits()) kept = { at: { field, of: openQuestion() }, what };
    const did = does(what);
    if (did || (field !== null && key === 'Enter' && !shift)) event.preventDefault();
  });

  /**
   * The talk grows at its end, a list of answers on top, and among the computers a job comes and goes anywhere. What somebody reads away from there stays where it is when something new comes,
   * for not every browser sees to that. What they have just done themselves stands on top of a list, so it goes there. Gives what puts it right once it is drawn anew.
   */
  function steady() {
    const readsUp = newest.begins();
    const list = root.querySelector('.log, .room.holds');
    if (!list) return () => {};
    const { top } = list.dataset;
    const edge = list.getBoundingClientRect().top;
    const topOf = (one) => one.getBoundingClientRect().top;
    /** Among the computers a job may come between two things that are both in sight, and then what stands nearest to the middle stays. */
    const fromMiddle = ([, at]) => Math.abs(at - edge - list.clientHeight / 2);
    const parts = list.matches('.log') ? [...list.firstElementChild?.children ?? []].filter((one) => bottomOf(one) > edge) : [...list.querySelectorAll(':scope > *, .row')];
    const isReading = list.matches('.log:not(.list)') ? readsUp : list.scrollTop !== 0;
    const all = isReading ? parts.map((one) => [one, topOf(one)]) : [];
    const read = list.matches('.log') ? all : all.toSorted((one, other) => fromMiddle(one) - fromMiddle(other));
    return () => {
      if (!list.isConnected) return;
      if (list.dataset.top !== top) { list.scrollTop = 0; return; }
      const [still, was] = read.find(([one]) => one.isConnected) ?? [];
      /** WebKit takes whole points alone and cuts off the rest, which moves the list by almost one. */
      const by = still ? topOf(still) - was : 0;
      if (Math.abs(by) >= 1) list.scrollTop = Math.round(list.scrollTop + by);
    };
  }
  /** A view without the field that has the cursor comes only when the keyboard has gone, or it would be laid out at half its height and jump. */
  const keepsField = (one, field) => one.field === field || Boolean(one.children?.some((child) => keepsField(child, field)));
  function show(drawn, title) {
    later = finger.isBusy() ? [drawn, title] : null;
    if (later) { since ??= performance.now(); return; }
    const field = document.activeElement?.dataset.field;
    if (next || (keyboard.isUp() && field && !keepsField(drawn, field))) {
      if (!next) keyboard.leave().then(() => { const last = later ?? next; next = null; show(...last); });
      next = [drawn, title];
      since ??= performance.now();
      return;
    }
    if (document.title !== title) document.title = title;
    const yesAt = () => root.querySelector('[data-act="setting-yes"]')?.getBoundingClientRect().top ?? null;
    const stood = yesAt();
    const settles = steady();
    fill(root, [drawn], writing);
    settles();
    const stands = yesAt();
    if (stood !== null && stands !== null && Math.abs(stands - stood) > 1) queueMicrotask(() => tell({ what: 'moved' }));
    newest.drawn();
    tables();
    for (const one of root.querySelectorAll('[data-from]')) if (one.dataset.from && !one.hasAttribute('src') && !asked.has(one)) { asked.add(one); needs(one.dataset.from, one.localName); }
    if (toFocus !== null) {
      const field = find('[data-field]', toFocus);
      field?.focus({ preventScroll: true });
      field?.setSelectionRange(field.value.length, field.value.length);
      toFocus = null;
    }
    requestAnimationFrame(look);
    if (since !== null) caughtUp();
  }

  return {
    show,
    /** A file came, and lies at another address than it is drawn with. A page to click opens once, so its address is not kept. */
    give(from, address) {
      for (const one of root.querySelectorAll('[data-from]')) if (one.dataset.from === from) one.setAttribute('src', address);
      if (address.startsWith('blob:')) given.set(from, address);
    },
    /** A field takes the cursor only once it is drawn, which follows at once. */
    focus(field) { toFocus = field; },
    /** Whether something that began here is still going on. */
    busy(is) { root.toggleAttribute('data-busy', is); },
    blur: () => document.activeElement?.blur(),
    readOn(what) {
      const options = find('.foot [data-scrolls=options]');
      const scroll = what === 'text' ? find('[data-scrolls=question]') : options?.scrollHeight > options?.clientHeight ? options : options?.closest('.foot');
      scroll?.scrollBy({ top: scroll.clientHeight * STEP, behavior: movement() });
    },
    goTo(key) { [...root.querySelectorAll('*')].find((one) => drawnAs.get(one)?.key === key)?.scrollIntoView({ block: 'nearest', behavior: movement() }); },
  };
}
