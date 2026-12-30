import { createLight } from "./light.js";
import { setUpGallery } from "./gallery.js";
import { setUpForm } from "./form.js";
import { resolveFromCode } from "./headline.js";
const calm = matchMedia("(prefers-reduced-motion: reduce)");
const find = (selector) => document.querySelector(selector);
const scenes = document.querySelectorAll(".scene");
const wall = find(".wall");
const lightCanvas = find("#light");
const menuLinks = [...document.querySelectorAll("nav a")];
let drawLight;
let lastLight = -1;
let frameRequested = false;
/** Where value sits between start and end, kept inside 0 to 1. */
function progress(value, start, end) {
    return Math.min(1, Math.max(0, (value - start) / (end - start)));
}
/** Tell each full-screen photo how far through the screen it is. CSS does the rest. */
function updateScenes() {
    if (calm.matches)
        return;
    for (const scene of scenes) {
        const box = scene.getBoundingClientRect();
        if (box.bottom < 0 || box.top > innerHeight)
            continue;
        scene.style.setProperty("--p", progress(innerHeight - box.top, 0, box.height + innerHeight).toFixed(4));
    }
}
/** The light moves slowly, so 40 steps look smooth. Skip repeats and skip it off screen. */
function updateLight() {
    const box = wall.getBoundingClientRect();
    if (!drawLight || box.top > innerHeight)
        return;
    const scroll = calm.matches ? 0.4 : progress(innerHeight - box.top, 0, box.height);
    const step = Math.round(scroll * 40) / 40;
    if (step === lastLight)
        return;
    lastLight = step;
    drawLight(step);
}
/** Mark the part of the page you are in, so you always know where you are. */
function updateMenu() {
    let current = menuLinks[0];
    for (const link of menuLinks) {
        if (find(link.hash).getBoundingClientRect().top <= innerHeight * 0.4)
            current = link;
    }
    if (scrollY + innerHeight > document.documentElement.scrollHeight - 4)
        current = menuLinks.at(-1);
    if (current.hasAttribute("aria-current"))
        return;
    for (const link of menuLinks)
        link.removeAttribute("aria-current");
    current.setAttribute("aria-current", "true");
}
function update() {
    frameRequested = false;
    updateMenu();
    updateScenes();
    updateLight();
}
function resize() {
    // Light is soft, so a small canvas stretched to fit looks the same and has
    // far fewer pixels to work out.
    const shrink = Math.min(1, 420 / Math.max(innerWidth, innerHeight));
    lightCanvas.width = lightCanvas.clientWidth * shrink;
    lightCanvas.height = lightCanvas.clientHeight * shrink;
    lastLight = -1;
    update();
}
addEventListener("scroll", () => {
    if (frameRequested)
        return;
    frameRequested = true;
    requestAnimationFrame(update);
}, { passive: true });
addEventListener("resize", resize);
resize();
setUpGallery();
setUpForm();
if (!calm.matches && scrollY < innerHeight / 2)
    void resolveFromCode(find("h1"));
// If WebGL is missing, the plain wall behind the canvas shows instead.
createLight(lightCanvas)
    .then((draw) => {
    drawLight = draw;
    draw(0); // draw once now, so the first real draw does not hold up a scroll
    resize();
})
    .catch((reason) => { console.warn(reason); lightCanvas.remove(); });
