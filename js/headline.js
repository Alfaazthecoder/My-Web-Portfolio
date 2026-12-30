/** The headline starts as code symbols, then each letter settles in turn. It plays once. */
const SYMBOLS = "{}<>/=;01#*+[]";
const STEP = 45; // milliseconds between changes
const PER_LETTER = 4; // changes before the next letter settles
export async function resolveFromCode(headline) {
    const text = headline.textContent.trim();
    // Joined scripts, such as Arabic, cannot be split into single letters.
    if (!/^[\p{Script=Latin}\s'.-]{2,14}$/u.test(text))
        return;
    await document.fonts.ready;
    headline.setAttribute("aria-label", text); // screen readers only ever hear the name
    headline.textContent = "";
    const letters = [...text].map((letter) => {
        const box = document.createElement("span");
        box.textContent = letter === " " ? "\u00a0" : letter;
        box.setAttribute("aria-hidden", "true");
        headline.append(box);
        return { box, letter: box.textContent };
    });
    // Lock each width first, so the headline does not shake while the symbols change.
    const widths = letters.map(({ box }) => box.offsetWidth);
    letters.forEach(({ box }, i) => { box.className = "code"; box.style.width = `${widths[i]}px`; });
    for (let step = 0; step <= (letters.length + 1) * PER_LETTER; step++) {
        letters.forEach(({ box, letter }, i) => {
            const settled = step >= (i + 2) * PER_LETTER;
            const next = settled ? letter : SYMBOLS[Math.floor(Math.random() * SYMBOLS.length)];
            if (box.textContent !== next)
                box.textContent = next;
        });
        await new Promise((done) => setTimeout(done, STEP));
    }
    headline.textContent = text; // back to plain text, exactly as it was
    headline.removeAttribute("aria-label");
}
