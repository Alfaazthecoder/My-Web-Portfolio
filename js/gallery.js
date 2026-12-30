/** The photo rows and the viewer. Both work for any number of photos. */
const SHOW_FIRST = 9;
function shortenLongGroups() {
    for (const rows of document.querySelectorAll(".rows")) {
        const extra = [...rows.querySelectorAll(".card")].slice(SHOW_FIRST);
        if (extra.length < 4)
            continue; // not worth a button for a few photos
        for (const card of extra)
            card.hidden = true;
        const button = document.createElement("button");
        button.className = "button more";
        button.textContent = `Show ${extra.length} more`;
        button.addEventListener("click", () => {
            for (const card of extra)
                card.hidden = false;
            extra[0].focus();
            button.remove();
        });
        rows.after(button);
    }
}
/** One photo in the viewer: the sharp picture, and a small blurred copy on top of it. */
function makeSlide(card) {
    const tile = card.querySelector("img");
    const slide = document.createElement("div");
    slide.className = "slide";
    slide.style.setProperty("--ratio", String(Number(tile.getAttribute("width")) / Number(tile.getAttribute("height"))));
    const sharp = new Image();
    sharp.src = tile.currentSrc || card.dataset.small;
    // Start with the size that is already loaded, then swap in the big one.
    const big = new Image();
    big.src = card.href;
    void big.decode().then(() => { sharp.src = card.href; }).catch(() => { });
    // The blur is drawn once and then only fades in and out, so moving stays smooth.
    const soft = new Image();
    soft.src = card.dataset.small;
    soft.className = "soft";
    slide.append(sharp, soft);
    return slide;
}
export function setUpGallery() {
    shortenLongGroups();
    const cards = [...document.querySelectorAll(".card")];
    const viewer = document.querySelector("#viewer");
    const part = (name) => viewer.querySelector(`#${name}`);
    const deck = part("deck");
    const slides = new Map();
    let shown = -1;
    /** Put the photo in the middle, with its neighbours smaller and softer at the sides. */
    function arrange() {
        const count = cards.length;
        const after = Math.min(2, Math.floor(count / 2));
        const before = Math.min(2, Math.floor((count - 1) / 2));
        const wanted = new Map();
        for (let place = -before; place <= after; place++)
            wanted.set((shown + place + count) % count, place);
        for (const [index, slide] of slides) {
            if (!wanted.has(index)) {
                slide.remove();
                slides.delete(index);
            }
        }
        for (const [index, place] of wanted) {
            let slide = slides.get(index);
            if (!slide) {
                slide = makeSlide(cards[index]);
                slides.set(index, slide);
                deck.append(slide);
            }
            slide.dataset.place = String(place);
            slide.querySelector("img").alt = place === 0 ? cards[index].querySelector("img").alt : "";
        }
    }
    function show(index) {
        shown = (index + cards.length) % cards.length;
        const card = cards[shown];
        arrange();
        part("viewer-title").textContent = card.querySelector(".name").textContent;
        part("viewer-caption").textContent = card.dataset.caption ?? "";
        part("viewer-when").textContent = card.dataset.when ?? "";
        if (!viewer.open)
            viewer.showModal();
    }
    // Each photo has its own address, so it can be shared, and the Back button closes it.
    const indexInAddress = () => cards.findIndex((card) => card.id === decodeURIComponent(location.hash.slice(1)));
    function remember(add) {
        const address = `#${cards[shown].id}`;
        try {
            if (add)
                history.pushState({ viewer: true }, "", address);
            else
                history.replaceState(history.state, "", address);
        }
        catch { /* some embedded previews do not allow it, and the viewer works without */ }
    }
    function close() {
        viewer.close();
        cards[shown].focus({ preventScroll: true });
        if (history.state?.viewer)
            history.back();
        else
            try {
                history.replaceState(null, "", "#photos");
            }
            catch { /* same as above */ }
    }
    cards.forEach((card, index) => card.addEventListener("click", (event) => {
        if (event.ctrlKey || event.metaKey || event.shiftKey)
            return; // let people open a new tab
        event.preventDefault();
        show(index);
        remember(true);
    }));
    const step = (by) => { show(shown + by); remember(false); };
    part("previous").addEventListener("click", () => step(-1));
    part("next").addEventListener("click", () => step(1));
    part("close").addEventListener("click", close);
    // Click a side photo to bring it to the middle. On a touch screen you can swipe too.
    let startX = 0;
    deck.addEventListener("pointerdown", (event) => { startX = event.clientX; });
    deck.addEventListener("pointerup", (event) => {
        const moved = event.clientX - startX;
        const place = Number(event.target.closest(".slide")?.dataset.place ?? 0);
        if (cards.length > 1 && Math.abs(moved) > 40)
            step(moved < 0 ? 1 : -1);
        else if (Math.abs(moved) < 8 && place !== 0)
            step(Math.sign(place));
    });
    viewer.addEventListener("cancel", (event) => { event.preventDefault(); close(); }); // the Escape key
    viewer.addEventListener("keydown", (event) => {
        if (event.key === "ArrowLeft")
            step(-1);
        if (event.key === "ArrowRight")
            step(1);
    });
    addEventListener("popstate", () => {
        const index = indexInAddress();
        if (index >= 0)
            show(index);
        else if (viewer.open)
            viewer.close();
    });
    if (indexInAddress() >= 0)
        show(indexInAddress());
    if (cards.length < 2)
        part("previous").hidden = part("next").hidden = true;
}
