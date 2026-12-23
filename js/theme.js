/* Light is the default; the sun and moon button switches, and the choice is remembered.
 * Loaded in the <head> of both pages, so a saved dark theme is there before the first paint.
 */

(function (root) {
    let saved = null;
    try { saved = localStorage.getItem("grades-theme"); } catch (e) { /* storage blocked */ }
    if (saved === "dark") root.dataset.theme = "dark";
    root.classList.add("has-js");

    document.addEventListener("DOMContentLoaded", () => {
        const button = document.getElementById("theme-toggle");
        function label() {
            const dark = root.dataset.theme === "dark";
            button.textContent = dark ? "☀️" : "🌙";
            const action = dark ? "Switch to the light theme" : "Switch to the dark theme";
            button.setAttribute("aria-label", action);
            button.title = action;
        }
        button.addEventListener("click", () => {
            root.dataset.theme = root.dataset.theme === "dark" ? "light" : "dark";
            try { localStorage.setItem("grades-theme", root.dataset.theme); } catch (e) { /* lasts for this visit */ }
            label();
        });
        label();
    });
})(document.documentElement);
