/* One scroll, one stage: the wheel, trackpad and Page Up/Down keys move to the next .stop.
 * A stage taller than the screen scrolls normally until its end is visible.
 * Touch screens use CSS scroll snapping instead (style.css); reduced motion turns all of this off.
 */

const stops = Array.from(document.querySelectorAll(".stop"));
const MOVE = 700;   // ms a move takes; scrolling meanwhile is ignored
const PAUSE = 160;  // ms without wheel events that ends a gesture (trackpads keep sending them for a while)

const headerHeight = () => document.querySelector(".site-header").offsetHeight;

/* Where the page stands at each stop. Stops inside a closed "See more" box do not count. */
function stopPositions() {
    const end = document.documentElement.scrollHeight - window.innerHeight;
    return stops.filter(s => !s.closest("details:not([open])")).map(s => Math.min(end, Math.round(
        s.getBoundingClientRect().top + window.scrollY - headerHeight() - parseFloat(getComputedStyle(s).scrollMarginTop))));
}

/* The place one step away, or null when the browser should scroll normally: inside a tall stage or past the last stop. */
function nextPlace(direction) {
    const at = window.scrollY, near = 8;
    const places = stopPositions();
    const view = window.innerHeight - headerHeight();
    if (direction > 0) {
        const next = places.find(p => p > at + near);
        if (next === undefined) return null;
        const left = next - view - at; // how much of this stage is still below the screen
        return left > view * 0.12 ? { limit: next - view } : { to: next };
    }
    const here = places.filter(p => p <= at + near).pop();
    if (here === undefined) return null;
    if (at - here > near) return at - here > view * 0.12 ? { limit: here } : { to: here };
    const before = places.filter(p => p < at - near).pop();
    if (before === undefined) return null;
    return { to: here - before > view * 1.12 ? here - view : before }; // a tall stage is entered from its end
}

let movingUntil = 0;
function moveTo(top) {
    movingUntil = performance.now() + MOVE;
    window.scrollTo({ top, behavior: "smooth" });
}

let lastWheel = 0, strongest = 0, previous = 0, spent = false; // spent: this gesture has already moved one stop

function onWheel(event) {
    if (calm.matches || event.ctrlKey || Math.abs(event.deltaX) > Math.abs(event.deltaY) || !event.deltaY) return;
    const direction = Math.sign(event.deltaY);
    // Tables scroll on their own while they still can.
    const table = event.target.closest(".table-scroll");
    if (table && (direction > 0 ? table.scrollTop + table.clientHeight < table.scrollHeight - 1 : table.scrollTop > 0)) return;

    const now = performance.now();
    const force = Math.abs(event.deltaY) * (event.deltaMode === 1 ? 33 : event.deltaMode === 2 ? 800 : 1);
    const moving = now < movingUntil;
    // A new push: after a pause (a faint one may be the last glide with a hiccup in it), or clearly stronger
    // than the fading tail of the last one, or a wheel kept turning.
    const gap = now - lastWheel;
    const fresh = gap > PAUSE * 3 || (gap > PAUSE && (force >= strongest * 0.9 || force > previous))
        || (!moving && force >= 15 && (force > previous * 1.5 || (force >= 40 && force >= strongest * 0.9)));
    lastWheel = now;
    previous = force;
    if (moving) { event.preventDefault(); return; }
    if (fresh) { spent = false; strongest = 0; }
    strongest = Math.max(strongest, force);

    if (spent) { event.preventDefault(); return; }
    const place = nextPlace(direction);
    if (!place) return;
    if (place.limit !== undefined) {
        if (Math.abs(place.limit - window.scrollY) > force) return; // room left in a tall stage: scroll normally
        event.preventDefault();
        spent = true;
        window.scrollTo({ top: place.limit, behavior: "smooth" });
        return;
    }
    event.preventDefault();
    spent = true;
    moveTo(place.to);
}

function onKey(event) {
    if (calm.matches || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.closest("input, summary, button, a, .table-scroll") && event.key === " ") return;
    const direction = event.key === "PageDown" || (event.key === " " && !event.shiftKey) ? 1
        : event.key === "PageUp" || event.key === " " ? -1 : 0;
    const place = direction && nextPlace(direction);
    if (!place || place.to === undefined) return;
    event.preventDefault();
    if (performance.now() >= movingUntil) moveTo(place.to);
}

window.addEventListener("wheel", onWheel, { passive: false });
window.addEventListener("keydown", onKey);
