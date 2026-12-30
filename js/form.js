/**
 * The form opens the visitor's own email app, so the site needs no server and no
 * secret key. The site cannot know if they press send there, so the tick only
 * says that the message is ready.
 */
export function setUpForm() {
    const form = document.querySelector("#form");
    const status = document.querySelector("#status");
    form.addEventListener("submit", (event) => {
        event.preventDefault();
        const data = new FormData(form);
        const subject = encodeURIComponent(`Message from ${data.get("name")}`);
        const body = encodeURIComponent(String(data.get("message")));
        location.href = `mailto:${form.dataset.email}?subject=${subject}&body=${body}`;
        status.querySelector("span").textContent =
            `Your message is ready. Press send in your email app. If no app opened, write to ${form.dataset.email}.`;
        status.classList.remove("done");
        void status.offsetWidth; // lets the tick draw again on a second press
        status.classList.add("done");
    });
}
