/* Page behaviour: loading charts, the menu, reading progress, back-to-top button, scroll steps,
 * chart entrances, legend filters, data tables. Loaded before the chart files, which use
 * draw(), onStep(), animate(), drawLegend() and addTable().
 */

const calm = window.matchMedia("(prefers-reduced-motion: reduce)");
const phone = window.matchMedia("(max-width: 700px)").matches; // the main charts have a narrow version

/* ---------- Loading: main charts at once, "See more" charts when their box is opened ---------- */

const drawing = [];

function draw(chart, file, fn) {
    const node = document.querySelector(chart);
    const box = node.closest("details.more");
    const go = () => Promise.all([file].flat().map(f => d3.json(f))).then(data => fn(...data)).catch(err => {
        console.error(err);
        d3.select(node).append("p").attr("class", "chart-note")
            .text("This chart could not be loaded. If you opened the file directly, serve the folder over HTTP instead.");
    });
    if (box) box.addEventListener("toggle", go, { once: true });
    else drawing.push(go());
}

/* Charts push the page down as they arrive, so a link into the page lands again once they are in. */
let moved = false;
["wheel", "touchmove", "keydown", "pointerdown"].forEach(type =>
    window.addEventListener(type, () => { moved = true; }, { once: true, passive: true }));
document.addEventListener("DOMContentLoaded", () => Promise.all(drawing).then(() => {
    const target = location.hash && document.getElementById(location.hash.slice(1));
    if (target && !moved) target.scrollIntoView();
    updateReading();
}));
window.addEventListener("beforeprint", () => document.querySelectorAll("details.more").forEach(d => { d.open = true; }));

/* ---------- Menu: marks the chapter being read and how far the reader is ---------- */

const chapters = Array.from(document.querySelectorAll("[data-chapter]"));
const menu = document.getElementById("menu");
const menuButton = document.getElementById("menu-button");
const progress = document.getElementById("progress");

function openMenu(open) {
    menuButton.setAttribute("aria-expanded", open);
    menu.classList.toggle("is-open", open);
}
menuButton.addEventListener("click", () => openMenu(menuButton.getAttribute("aria-expanded") !== "true"));
menu.addEventListener("click", event => { if (event.target.closest("a")) openMenu(false); });
document.addEventListener("click", event => { if (!event.target.closest(".site-header")) openMenu(false); });
document.addEventListener("keydown", event => {
    if (event.key !== "Escape" || !menu.classList.contains("is-open")) return;
    openMenu(false);
    menuButton.focus();
});

function updateReading() {
    const line = window.innerHeight * 0.4;
    const here = chapters.filter(c => c.getBoundingClientRect().top <= line).pop() || chapters[0];
    menu.querySelectorAll("a").forEach(a => {
        if (a.hash === `#${here.id}`) a.setAttribute("aria-current", "location");
        else a.removeAttribute("aria-current");
    });
    document.getElementById("to-top").classList.toggle("is-shown", window.scrollY > window.innerHeight / 2);
    const length = document.documentElement.scrollHeight - window.innerHeight;
    progress.style.setProperty("--read", length > 0 ? Math.min(1, window.scrollY / length) : 0);
}
let queued = false;
function queueReading() {
    if (queued) return;
    queued = true;
    requestAnimationFrame(() => { queued = false; updateReading(); });
}
window.addEventListener("scroll", queueReading, { passive: true });
window.addEventListener("resize", queueReading);

/* ---------- Back to top: only once there is somewhere to go back to ---------- */

document.getElementById("to-top").addEventListener("click", () => {
    window.scrollTo({ top: 0, behavior: calm.matches ? "auto" : "smooth" });
    document.querySelector(".brand").focus({ preventScroll: true });
});

/* ---------- Scroll steps: the picture stays, and changes when the next text reaches the reading line ---------- */

function onStep(steps, fn) {
    // On phones the picture covers the upper part of the screen, so the reading line sits lower.
    const line = phone ? 72 : 55;
    const watcher = new IntersectionObserver(entries => entries.forEach(e => {
        if (e.isIntersecting) fn(e.target.dataset);
    }), { rootMargin: `-${line}% 0px -${100 - line}% 0px` });
    document.querySelectorAll(`${steps} .step`).forEach(step => watcher.observe(step));
}

/* ---------- Chart entrances: each chart builds itself once, when it first comes into view ----------
 * animate() only tags marks; style.css holds the motion, and drops all of it for reduced motion.
 */

function animate(selection, kind, delay = () => 0) {
    return selection.classed(`enter-${kind}`, true).style("--delay", (d, i) => `${Math.round(delay(d, i))}ms`);
}

const entrance = new IntersectionObserver(entries => entries.forEach(e => {
    if (!e.isIntersecting) return;
    e.target.classList.add("is-in");
    entrance.unobserve(e.target);
}), { rootMargin: "0px 0px -15% 0px" });
document.querySelectorAll(".chart").forEach(c => entrance.observe(c));

/* ---------- Legends: pressing an entry singles out its marks; pressing it again shows all ---------- */

function drawLegend(node, items) {
    const buttons = d3.select(node).selectAll("button").data(items).join("button")
        .attr("type", "button").attr("class", "legend-item").attr("aria-pressed", "false")
        .html(d => `<span class="swatch ${d.cls}${d.dot ? " dot" : ""}${d.line ? " line" : ""}"></span>${d.label}`);

    buttons.on("click", function (event, picked) {
        const release = this.getAttribute("aria-pressed") === "true";
        buttons.attr("aria-pressed", d => String(!release && d === picked));
        const svg = d3.select(node.closest("figure")).select(".chart svg");
        items.forEach(d => svg.selectAll(`.${d.cls}`).classed("is-dimmed", !release && d !== picked));
    });
}

/* ---------- Data tables: the numbers behind each chart, for reading without the picture ---------- */

function addTable(chart, header, rows) {
    const figure = d3.select(document.querySelector(chart).closest("figure"));
    const box = figure.append("details").attr("class", "data-table");
    box.append("summary").text("Show the numbers");
    const table = box.append("div").attr("class", "table-scroll").attr("tabindex", 0).append("table");
    table.append("thead").append("tr").selectAll("th").data(header).join("th").attr("scope", "col").text(d => d);
    table.append("tbody").selectAll("tr").data(rows).join("tr").each(function (row) {
        d3.select(this).selectAll("*").data(row).join((enter) => enter.append((d, i) => document.createElement(i ? "td" : "th")))
            .text(d => d);
    });
    table.selectAll("tbody th").attr("scope", "row");
}

/* ---------- Small screens: say so when a chart is wider than its card ---------- */

document.querySelectorAll(".chart").forEach(chart => {
    const hint = document.createElement("p");
    hint.className = "swipe-hint";
    hint.textContent = "Swipe the chart sideways to see all of it.";
    chart.after(hint);
    new ResizeObserver(() => hint.classList.toggle("is-needed", chart.scrollWidth > chart.clientWidth + 4)).observe(chart);
    new MutationObserver(() => hint.classList.toggle("is-needed", chart.scrollWidth > chart.clientWidth + 4)).observe(chart, { childList: true });
});
