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
  let pointerType = "mouse";

  button.addEventListener("pointerdown", event => { pointerType = event.pointerType; });
  button.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse") showCostumeNote(note);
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
  button.addEventListener("click", event => {
    if (event.detail === 0) showCostumeNote(note);
    else if (pointerType !== "mouse") showCostumeNote(openCostumeNote === note ? null : note);
  });
});

document.addEventListener("pointerdown", event => {
  if (openCostumeNote && !openCostumeNote.contains(event.target)) showCostumeNote(null);
});
costumeSlide.addEventListener("keydown", event => {
  if (event.key === "Escape" && openCostumeNote) showCostumeNote(null);
});
new MutationObserver(() => {
  if (!costumeSlide.classList.contains("is-active")) showCostumeNote(null);
}).observe(costumeSlide, { attributes: true, attributeFilter: ["class"] });
