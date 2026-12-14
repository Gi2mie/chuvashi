const costumeSlide = document.querySelector("#vyshivka");
let openCostumeNote = null;
let costumeCloseTimer = 0;

function showCostumeNote(note) {
  clearTimeout(costumeCloseTimer);
  if (openCostumeNote === note) return;
  if (openCostumeNote) {
    openCostumeNote.classList.remove("is-open");
    openCostumeNote.querySelector("button").setAttribute("aria-expanded", "false");
    openCostumeNote.querySelector(".costume-popup").setAttribute("aria-hidden", "true");
  }
  openCostumeNote = note;
  if (!note) return;
  note.classList.add("is-open");
  note.querySelector("button").setAttribute("aria-expanded", "true");
  note.querySelector(".costume-popup").setAttribute("aria-hidden", "false");
}

costumeSlide.querySelectorAll(".costume-note").forEach(note => {
  const button = note.querySelector("button");
  button.setAttribute("aria-haspopup", "dialog");

  // Wait for the mouse to move over an item. Changing slides under a still cursor
  // should not cover the new scene with a preview.
  let previewTimer;
  button.addEventListener("pointermove", event => {
    if (event.pointerType !== "mouse" || previewTimer || openCostumeNote === note) return;
    previewTimer = setTimeout(() => {
      previewTimer = null;
      if (button.matches(":hover") && !document.querySelector("dialog[open]")) showCostumeNote(note);
    }, 180);
  });
  button.addEventListener("pointerleave", () => {
    clearTimeout(previewTimer);
    previewTimer = null;
  });
  note.addEventListener("pointerenter", () => {
    if (openCostumeNote === note) clearTimeout(costumeCloseTimer);
  });
  note.addEventListener("pointerleave", event => {
    if (event.pointerType !== "mouse" || openCostumeNote !== note) return;
    costumeCloseTimer = setTimeout(() => {
      if (openCostumeNote === note && !note.matches(":hover") && !button.matches(":focus-visible")) {
        showCostumeNote(null);
      }
    }, 160);
  });
  button.addEventListener("focus", () => {
    if (button.matches(":focus-visible")) showCostumeNote(note);
  });
  button.addEventListener("blur", () => {
    if (openCostumeNote === note && !note.matches(":hover")) showCostumeNote(null);
  });
  button.addEventListener("click", () => {
    const figure = note.querySelector("figure");
    const caption = figure.querySelector("figcaption");
    const title = caption.querySelector("strong").textContent;
    const body = document.createElement("p");
    const description = caption.textContent.slice(title.length).trim().replace(/^[–—-]\s*/, "");
    body.textContent = description.charAt(0).toLocaleUpperCase("ru") + description.slice(1);
    showCostumeNote(null);
    openExhibit(button, {
      image: figure.querySelector("img"),
      title,
      group: note.classList.contains("dish-note") ? "Праздничный стол" : "Чувашский костюм",
      body
    });
  });
});

document.addEventListener("pointerdown", event => {
  if (openCostumeNote && !openCostumeNote.contains(event.target)) showCostumeNote(null);
});
document.addEventListener("fullscreenchange", () => showCostumeNote(null));
costumeSlide.addEventListener("keydown", event => {
  if (event.key === "Escape" && openCostumeNote) showCostumeNote(null);
});
new MutationObserver(() => {
  if (!costumeSlide.classList.contains("is-active")) showCostumeNote(null);
}).observe(costumeSlide, { attributes: true, attributeFilter: ["class"] });
