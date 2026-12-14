const deck = document.querySelector(".deck");
const slides = [...deck.querySelectorAll(".slide")];
const progress = document.querySelector(".progress");
const chapters = document.querySelector(".chapter-list");
const sourceList = document.querySelector(".source-list");
const current = document.querySelector("#current");
const prev = document.querySelector("#prev");
const next = document.querySelector("#next");
const reducedMotion = matchMedia("(prefers-reduced-motion: reduce)");
const chapterButtons = [];
const progressButtons = [];
const slideThumbnails = [];
let activeIndex = -1;
let nextScrollFrame = 0;

progress.style.setProperty("--steps", slides.length);
document.querySelector("#total").textContent = slides.length;

const formatIndex = index => String(index + 1).padStart(2, "0");
const limitIndex = index => Math.max(0, Math.min(slides.length - 1, index));

const exhibit = document.querySelector("#exhibit");
const exhibitImage = exhibit.querySelector(".exhibit-image");
const exhibitTitle = exhibit.querySelector("h2");
const exhibitBody = exhibit.querySelector(".exhibit-body");
const exhibitGroup = exhibit.querySelector(".exhibit-group");
const exhibitSource = exhibit.querySelector(".exhibit-source");

function openExhibit(button, { image, title, group, body, source }) {
  exhibitImage.src = image.src;
  exhibitImage.alt = image.alt;
  exhibitTitle.textContent = title;
  exhibitGroup.textContent = group;
  exhibitBody.replaceChildren(...Array.from(body.childNodes, node => node.cloneNode(true)));
  exhibitSource.hidden = !source;
  if (source) exhibitSource.href = source;
  else exhibitSource.removeAttribute("href");
  button.focus({ preventScroll: true });
  exhibit.showModal();
  exhibit.querySelector(".exhibit-layout").scrollTop = 0;
}


slides.forEach((slide, index) => {
  const heading = slide.querySelector("h1, h2");
  const title = slide.dataset.title ?? heading.innerText.replace(/\s+/g, " ").trim();
  const label = slide.dataset.topic;
  const marker = document.createElement("button");
  marker.type = "button";
  marker.dataset.go = index;
  marker.setAttribute("aria-label", `Слайд ${index + 1}. ${title}`);
  marker.dataset.preview = `${formatIndex(index)} · ${label}`;
  progress.append(marker);
  progressButtons.push(marker);

  const chapter = document.createElement("li");
  const chapterButton = document.createElement("button");
  const number = document.createElement("span");
  chapterButton.type = "button";
  chapterButton.dataset.go = index;
  number.textContent = formatIndex(index);
  number.setAttribute("aria-hidden", "true");
  const thumbnail = new Image();
  thumbnail.alt = "";
  thumbnail.className = "chapter-thumbnail";
  thumbnail.decoding = "async";
  slideThumbnails.push(thumbnail);
  chapterButton.append(thumbnail, number, title);
  chapter.append(chapterButton);
  chapters.append(chapter);
  chapterButtons.push(chapterButton);

  const references = document.createElement("details");
  references.name = "source-chapter";
  const referenceTitle = document.createElement("summary");
  const referenceNumber = number.cloneNode(true);
  referenceTitle.append(referenceNumber, title);
  references.className = "source-entry";
  references.append(referenceTitle, slide.querySelector("template.refs").content.cloneNode(true));
  references.querySelectorAll("a").forEach(link => {
    link.target = "_blank";
    link.rel = "noopener noreferrer";
  });
  sourceList.append(references);
});

function setCurrent(index) {
  if (index === activeIndex) return;
  activeIndex = index;

  slides.forEach((slide, position) => {
    const isActive = index === position;
    slide.classList.toggle("is-active", isActive);
    slide.inert = !isActive;
    progressButtons[position].classList.toggle("is-past", position < index);
    [progressButtons[position], chapterButtons[position]].forEach(button => {
      if (isActive) button.setAttribute("aria-current", "step");
      else button.removeAttribute("aria-current");
    });
  });

  current.textContent = formatIndex(index);
  current.setAttribute("aria-label", `Слайд ${index + 1} из ${slides.length}`);
  prev.disabled = index === 0;
  next.disabled = index === slides.length - 1;
  const destination = new URL(location.href);
  destination.hash = index === 0 ? "" : slides[index].id;
  history.replaceState(null, "", destination);
}

function goTo(index, instantly = false) {
  const destination = limitIndex(index);
  const distance = Math.abs(destination - activeIndex);
  if (distance === 0 && !instantly) return;
  const behavior = instantly || distance > 1 || reducedMotion.matches ? "instant" : "smooth";
  deck.scrollTo({ top: slides[destination].offsetTop, behavior });
  if (behavior === "instant") setCurrent(destination);
}

function requestedIndex() {
  const hash = location.hash.slice(1);
  const id = ["tukhya", "huplu"].includes(hash) ? "vyshivka" : hash;
  return Math.max(0, slides.findIndex(slide => slide.id === id));
}

deck.addEventListener("scroll", () => {
  if (nextScrollFrame) return;
  nextScrollFrame = requestAnimationFrame(() => {
    nextScrollFrame = 0;
    // A fullscreen change can queue a snap scroll before ResizeObserver restores the current slide.
    if (lastWidth !== deck.clientWidth || lastHeight !== deck.clientHeight) return;
    const midpoint = deck.scrollTop + deck.clientHeight / 2;
    const nextIndex = slides.findIndex(slide => slide.offsetTop + slide.offsetHeight > midpoint);
    setCurrent(nextIndex === -1 ? slides.length - 1 : nextIndex);
  });
}, { passive: true });

document.addEventListener("click", event => {
  const button = event.target.closest("button");
  if (!button) return;
  if ("go" in button.dataset) {
    button.closest("dialog")?.close();
    goTo(Number(button.dataset.go));
  } else if ("dialog" in button.dataset) {
    button.closest("dialog")?.close();
    const dialog = document.getElementById(button.dataset.dialog);
    if (dialog.id === "contents" && !slideThumbnails[0].hasAttribute("src")) {
      slideThumbnails.forEach((thumbnail, index) => {
        thumbnail.src = `assets/chapters/${slides[index].id}.jpg`;
      });
    }
    dialog.showModal();
    if (dialog.id === "sources") {
      const entry = sourceList.children[activeIndex];
      entry.open = true;
      entry.scrollIntoView({ block: "start" });
    } else if (dialog.id === "contents") {
      chapterButtons[activeIndex].focus({ preventScroll: true });
      chapterButtons[activeIndex].scrollIntoView({ block: "nearest" });
    } else if (dialog.id === "primer-view") {
      const viewport = dialog.querySelector(".reader-scroll");
      const print = viewport.querySelector("img");
      // The first reading exercise starts a quarter of the way down the scan.
      viewport.scrollTop = Math.max(0, print.clientHeight * .27 - viewport.clientHeight * .38);
    }
  } else if ("close" in button.dataset) {
    button.closest("dialog")?.close();
  }
});

document.querySelectorAll("dialog").forEach(dialog => {
  dialog.addEventListener("click", event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    const outside = event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom;
    if (outside) dialog.close();
  });
});

prev.addEventListener("click", () => goTo(activeIndex - 1));
next.addEventListener("click", () => goTo(activeIndex + 1));
window.addEventListener("hashchange", () => goTo(requestedIndex(), true));

document.addEventListener("keydown", event => {
  if (event.altKey || event.ctrlKey || event.metaKey || document.querySelector("dialog[open]")) return;
  const slide = slides[activeIndex];
  const isInteractive = event.target.closest?.("button, a, input, textarea, select");
  if (event.code === "KeyF" && !event.repeat && !fullscreen.hidden) {
    event.preventDefault();
    fullscreen.click();
    return;
  }
  if (event.key === " " && isInteractive) return;
  const direction = {
    ArrowRight: 1, ArrowDown: 1, PageDown: 1,
    ArrowLeft: -1, ArrowUp: -1, PageUp: -1,
    " ": event.shiftKey ? -1 : 1
  }[event.key];

  if (direction) {
    const vertical = event.key !== "ArrowRight" && event.key !== "ArrowLeft";
    const overflows = slide.offsetHeight > deck.clientHeight + 2;
    const remaining = slide.offsetTop + slide.offsetHeight - deck.clientHeight - deck.scrollTop;
    const travelled = deck.scrollTop - slide.offsetTop;
    if (vertical && overflows && ((direction > 0 && remaining > 2) || (direction < 0 && travelled > 2))) {
      const step = event.key.startsWith("Arrow") ? 90 : deck.clientHeight - 40;
      const top = direction * Math.min(step, direction > 0 ? remaining : travelled);
      event.preventDefault();
      deck.scrollBy({ top, behavior: reducedMotion.matches ? "instant" : "smooth" });
      return;
    }
    event.preventDefault();
    goTo(activeIndex + direction);
  } else if (event.key === "Home" || event.key === "End") {
    event.preventDefault();
    goTo(event.key === "Home" ? 0 : slides.length - 1);
  }
});

const fullscreen = document.querySelector(".fullscreen");
fullscreen.hidden = !document.fullscreenEnabled;
let hideControlsTimer;

function showControls() {
  clearTimeout(hideControlsTimer);
  document.body.classList.remove("controls-hidden");
  if (!document.fullscreenElement) return;
  hideControlsTimer = setTimeout(() => document.body.classList.add("controls-hidden"), 2200);
}

fullscreen.addEventListener("click", async () => {
  try {
    if (document.fullscreenElement) await document.exitFullscreen();
    else await document.documentElement.requestFullscreen();
  } catch {
    fullscreen.hidden = true;
  }
});
document.addEventListener("fullscreenchange", () => {
  const label = document.fullscreenElement ? "Выйти из полноэкранного режима" : "На весь экран";
  fullscreen.title = label + " (F)";
  fullscreen.setAttribute("aria-label", label);
  if (document.fullscreenElement) {
    deck.focus({ preventScroll: true });
    document.addEventListener("pointermove", showControls);
    document.addEventListener("pointerdown", showControls);
    document.addEventListener("focusin", showControls);
  } else {
    document.removeEventListener("pointermove", showControls);
    document.removeEventListener("pointerdown", showControls);
    document.removeEventListener("focusin", showControls);
  }
  showControls();
});

const firstIndex = requestedIndex();
document.documentElement.classList.toggle("motion", !reducedMotion.matches);
reducedMotion.addEventListener("change", () => {
  document.documentElement.classList.toggle("motion", !reducedMotion.matches);
});
goTo(firstIndex, true);
let lastWidth = deck.clientWidth;
let lastHeight = deck.clientHeight;
new ResizeObserver(() => {
  if (lastWidth !== deck.clientWidth || lastHeight !== deck.clientHeight) {
    lastWidth = deck.clientWidth;
    lastHeight = deck.clientHeight;
    goTo(activeIndex, true);
  }
}).observe(deck);
