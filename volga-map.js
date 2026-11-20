const mapSlide = document.querySelector("#volga");
const mapFrame = mapSlide.querySelector(".map-frame");
const mapCanvas = mapSlide.querySelector("#volga-map");
const atlas = mapCanvas.getContext("2d");
const pinLayer = mapSlide.querySelector(".city-pins");
const cityCard = mapSlide.querySelector(".city-card");
const cardImage = cityCard.querySelector("img");
const cardTitle = cityCard.querySelector("h3");
const cardFact = cityCard.querySelector(".city-card-fact");
const cardSource = cityCard.querySelector(".city-card-source");

const cities = [
  {
    name: "Чебоксары",
    chuvash: "Шупашкар",
    point: [47.246, 56.13218],
    image: "cheboksary",
    alt: "Рисунок Чебоксарского залива и Красной площади",
    fact: "Столица Чувашии на правом берегу Волги. В Музее чувашской вышивки хранятся старинные рубахи с нагрудными узорами кӗскӗ.",
    source: "https://chnmuseum.ru/branches/музей-чувашской-вышивки/"
  },
  {
    name: "Новочебоксарск",
    point: [47.47755, 56.11095],
    image: "novocheboksarsk",
    alt: "Рисунок Чебоксарской ГЭС со стороны Волги",
    fact: "Рядом с городом построили Чебоксарскую ГЭС. Её первый гидроагрегат запустили в 1980 году.",
    source: "https://www.hydropower.ru/hydropower/stations/detail.php?ELEMENT_ID=2052"
  },
  {
    name: "Мариинский Посад",
    point: [47.71805, 56.11497],
    image: "mariinsky-posad",
    alt: "Рисунок Мариинского Посада и Волги с Государевой горы",
    fact: "В особняке XIX века на волжской набережной работает Музей купеческого и мещанского быта.",
    source: "https://www.culture.ru/institutes/61113/muzei-kupecheskogo-i-meshanskogo-byta"
  },
  {
    name: "Козловка",
    point: [48.24920, 55.84284],
    image: "kozlovka",
    alt: "Рисунок голубого дома-музея Николая Лобачевского",
    fact: "В городе на Волге есть дом-музей ",
    person: {
      name: "Николая Лобачевского",
      url: "https://www.prlib.ru/Great_Russia/outstanding_scientists_XIX/Lobachevskiyi",
      continuation: ". Экспозиция посвящена жизни математика и его неевклидовой геометрии."
    },
    source: "https://www.culture.ru/institutes/20511/dom-muzei-n-i-lobachevskogo"
  },
  {
    name: "Канаш",
    point: [47.49127, 55.50962],
    image: "kanash",
    alt: "Рисунок железнодорожного вокзала и путей в Канаше",
    fact: "Город вырос вокруг станции Шихраны и стал железнодорожным узлом на магистрали Москва – Казань.",
    source: "https://kanash-mo.cap.ru/about/obschaya-informaciya",
    inland: true
  }
];

// This rotation puts the Volga's downstream direction toward the bottom of the map.
// Keep the projection aligned with the baked relief image.
const mapAngle = 55 * Math.PI / 180;
const eastward = Math.sin(mapAngle);
const northward = Math.cos(mapAngle);

function mapPosition([lon, lat]) {
  const east = (lon - 47.35) * .56;
  const south = 55.95 - lat;
  return [
    .46 + (east * northward - south * eastward) / 1.5,
    .40 + (east * eastward + south * northward) / 1.21
  ];
}

let activeCity = null;
let cardMode = null;
let closeTimer = 0;
let restoringFocus = false;
let mapProgress = 0;
let mapRequest = 0;
let mapWidth = 0;
let mapHeight = 0;
let province, water, riverPaint;
const cityEntrance = .17;

cities.forEach(city => {
  const [x, y] = mapPosition(city.point);
  const button = document.createElement("button");
  button.type = "button";
  button.className = "city-pin";
  button.hidden = true;
  button.style.insetInlineStart = `${x * 100}%`;
  button.style.top = `${y * 100}%`;
  button.setAttribute("aria-label", city.chuvash ? `${city.name}, ${city.chuvash}` : city.name);
  button.setAttribute("aria-controls", cityCard.id);
  button.setAttribute("aria-expanded", "false");

  const dot = document.createElement("span");
  dot.className = "city-pin-dot";
  const label = document.createElement("span");
  label.className = "city-pin-label";
  label.textContent = city.name;
  if (city.chuvash) {
    const sublabel = document.createElement("span");
    sublabel.className = "city-pin-sublabel";
    sublabel.lang = "cv";
    sublabel.textContent = city.chuvash;
    label.append(sublabel);
  }
  button.append(dot, label);
  pinLayer.append(button);
  city.button = button;
  city.position = [x, y];
  city.revealAt = city.inland ? .96 : y;

  let pointerType = "mouse";
  button.addEventListener("pointerdown", event => { pointerType = event.pointerType; });
  button.addEventListener("pointerenter", event => {
    if (event.pointerType === "mouse") showCity(city, "hover");
  });
  button.addEventListener("pointerleave", event => {
    if (event.pointerType === "mouse" && activeCity === city) scheduleClose();
  });
  button.addEventListener("focus", () => {
    if (!restoringFocus && button.matches(":focus-visible")) showCity(city, "keyboard");
  });
  button.addEventListener("click", event => {
    if (event.detail === 0) {
      showCity(city, "keyboard");
      requestAnimationFrame(() => {
        if (activeCity === city && cardMode === "keyboard") cityCard.querySelector("a").focus({ preventScroll: true });
      });
    } else if (pointerType !== "mouse") {
      if (activeCity === city && cardMode === "tap") closeCity();
      else showCity(city, "tap");
    }
  });
});

function positionCard() {
  if (!activeCity) return;
  const [fx, fy] = activeCity.position;
  const x = fx * mapFrame.clientWidth;
  const y = fy * mapFrame.clientHeight;
  const panelWidth = cityCard.offsetWidth;
  const panelHeight = Math.ceil(parseFloat(getComputedStyle(cityCard).height));
  const width = mapFrame.clientWidth;
  const height = mapFrame.clientHeight;
  const edge = 9;
  const gap = 23;
  const below = height - y - gap - edge;
  const above = y - gap - edge;
  let left = x - panelWidth / 2;
  let top = below >= panelHeight || below >= above ? y + gap : y - panelHeight - gap;

  if (x + gap + panelWidth < width - edge || x - gap - panelWidth > edge) {
    left = x + gap + panelWidth < width - edge ? x + gap : x - gap - panelWidth;
    top = y - panelHeight * .36;
  }

  const viewport = mapSlide.parentElement.getBoundingClientRect();
  const mapTop = mapFrame.getBoundingClientRect().top + mapFrame.clientTop;
  const visibleTop = Math.max(edge, viewport.top - mapTop);
  const visibleBottom = Math.min(height - edge, viewport.bottom - mapTop);
  if (visibleTop < visibleBottom) {
    top = Math.max(visibleTop, Math.min(visibleBottom - panelHeight, top));
  }
  cityCard.style.left = `${Math.max(edge, Math.min(width - panelWidth - edge, left))}px`;
  cityCard.style.top = `${Math.max(edge, Math.min(height - panelHeight - edge, top))}px`;
}

function showCity(city, mode) {
  clearTimeout(closeTimer);
  cardMode = mode;
  if (activeCity === city) return;
  activeCity?.button.setAttribute("aria-expanded", "false");
  activeCity = city;
  city.button.setAttribute("aria-expanded", "true");
  cardImage.src = `assets/city-${city.image}-view.webp`;
  cardImage.alt = city.alt;
  cardTitle.textContent = city.chuvash ? `${city.name} · ${city.chuvash}` : city.name;
  cardFact.replaceChildren(city.fact);
  if (city.person) {
    const profile = document.createElement("a");
    profile.href = city.person.url;
    profile.target = "_blank";
    profile.rel = "noopener noreferrer";
    profile.textContent = city.person.name;
    cardFact.append(profile, city.person.continuation);
  }
  cardSource.href = city.source;
  cityCard.inert = false;
  cityCard.setAttribute("aria-hidden", "false");
  cityCard.classList.add("is-open");
  positionCard();
  if (mode !== "hover") cityCard.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
}

function closeCity(returnFocus = false) {
  clearTimeout(closeTimer);
  if (!activeCity) return;
  const button = activeCity.button;
  activeCity = null;
  cardMode = null;
  button.setAttribute("aria-expanded", "false");
  cityCard.classList.remove("is-open");
  cityCard.inert = true;
  cityCard.setAttribute("aria-hidden", "true");
  if (returnFocus) {
    restoringFocus = true;
    button.focus({ preventScroll: true });
    restoringFocus = false;
  }
}

function scheduleClose() {
  if (cardMode !== "hover") return;
  clearTimeout(closeTimer);
  closeTimer = setTimeout(() => {
    if (activeCity && !activeCity.button.matches(":hover") && !cityCard.matches(":hover")) closeCity();
  }, 160);
}

cityCard.addEventListener("pointerenter", () => clearTimeout(closeTimer));
cityCard.addEventListener("pointerleave", scheduleClose);
document.addEventListener("pointerdown", event => {
  if (!event.target.closest(".city-card, .city-pin")) closeCity();
});
mapFrame.addEventListener("focusout", event => {
  const destination = event.relatedTarget;
  if (activeCity && cardMode === "keyboard" && !activeCity.button.contains(destination) && !cityCard.contains(destination)) {
    closeCity();
  }
});
mapFrame.addEventListener("keydown", event => {
  if (event.key === "Escape" && activeCity) {
    event.stopPropagation();
    closeCity(true);
  } else if (event.target.closest(".city-card")) {
    event.stopPropagation();
  }
});
new ResizeObserver(positionCard).observe(cityCard);
mapSlide.parentElement.addEventListener("scroll", positionCard, { passive: true });

function trace(path, points, closed = false) {
  points.forEach((point, index) => {
    const [x, y] = mapPosition(point);
    if (index === 0) path.moveTo(x * mapWidth, y * mapHeight);
    else path.lineTo(x * mapWidth, y * mapHeight);
  });
  if (closed) path.closePath();
}

function geographyPath(polygons) {
  const path = new Path2D();
  polygons.forEach(polygon => polygon.forEach(ring => trace(path, ring, true)));
  return path;
}

function letter(text, x, y, font, color, halo) {
  atlas.font = font;
  atlas.textAlign = "center";
  atlas.lineJoin = "round";
  atlas.lineWidth = 2.8;
  atlas.strokeStyle = halo;
  atlas.strokeText(text, x, y);
  atlas.fillStyle = color;
  atlas.fillText(text, x, y);
}

function drawCompass() {
  const x = 31;
  const y = 43;
  atlas.save();
  atlas.translate(x, y);
  // The relief plate is resized with the map, so the north arrow takes the same aspect into account.
  atlas.rotate(Math.atan2(eastward * mapWidth / 1.5, northward * mapHeight / 1.21));
  atlas.beginPath();
  atlas.moveTo(0, -14);
  atlas.lineTo(4, 2);
  atlas.lineTo(0, -1);
  atlas.lineTo(-4, 2);
  atlas.closePath();
  atlas.fillStyle = "#423f28";
  atlas.fill();
  atlas.strokeStyle = "#423f28";
  atlas.lineWidth = 1;
  atlas.beginPath();
  atlas.moveTo(0, 0);
  atlas.lineTo(0, 10);
  atlas.stroke();
  atlas.restore();
  letter("С", x + 12, y - 14, "bold 12px Georgia", "#403923", "#d6d1aecc");
}

const settlementBuildings = {
  cheboksary: [
    [-24, 10, 13, 5, "#ecdbb4", "#98785a"],
    [13, 10, 22, 1, "#d6c3a0", "#8d785e"],
    [-13, 26, 13, 7, "#efe0bc", "#986e50"]
  ],
  novocheboksarsk: [
    [-23, 12, 11, 3, "#bdc3b4", "#6d7f79"],
    [-9, 13, 22, 1, "#e2d4b1", "#6d7f79"],
    [5, 15, 17, 1, "#d4d7c1", "#687c7b"]
  ],
  "mariinsky-posad": [
    [-21, 10, 9, 6, "#d9c5a0", "#765e45"],
    [-9, 17, 14, 8, "#e7cc9e", "#885641"],
    [10, 10, 11, 6, "#d5c6a1", "#77917a"]
  ],
  kozlovka: [
    [-22, 10, 9, 5, "#c7ccab", "#738169"],
    [-10, 22, 12, 8, "#88a9ae", "#4c6266"],
    [13, 7, 8, 5, "#ebd8ad", "#927052"]
  ],
  kanash: [
    [-22, 9, 9, 4, "#d3c2a1", "#876951"],
    [-12, 26, 12, 5, "#e2c985", "#936748"],
    [-5, 11, 16, 5, "#ebd596", "#936748"]
  ]
};

function drawSettlement(city, size, opacity) {
  const [x, y] = city.position;
  atlas.save();
  atlas.translate(x * mapWidth, y * mapHeight - 5);
  const scale = (city.chuvash ? 1.13 : .91) * size;
  atlas.scale(scale, scale);
  atlas.globalAlpha = opacity;
  atlas.lineJoin = "round";
  atlas.lineWidth = 1;
  atlas.strokeStyle = "#47382d";
  atlas.fillStyle = "#51402d46";
  atlas.beginPath();
  atlas.ellipse(0, 0, 25, 3, 0, 0, Math.PI * 2);
  atlas.fill();
  for (const [left, width, height, pitch, wall, roof] of settlementBuildings[city.image]) {
    atlas.fillStyle = wall;
    atlas.fillRect(left, -height, width, height);
    atlas.strokeRect(left, -height, width, height);
    atlas.beginPath();
    atlas.moveTo(left - 1, -height);
    atlas.lineTo(left + width / 2, -height - pitch);
    atlas.lineTo(left + width + 1, -height);
    atlas.closePath();
    atlas.fillStyle = roof;
    atlas.fill();
    atlas.stroke();
    atlas.fillStyle = "#514237";
    const windows = Math.max(1, Math.floor(width / 5));
    for (let index = 1; index <= windows; index++) {
      const windowX = left + width / (windows + 1) * index - 1;
      atlas.fillRect(windowX, -height + 3, 2, 3);
      if (height >= 17) atlas.fillRect(windowX, -height + 9, 2, 3);
    }
  }
  atlas.restore();
}

function paintMap(progress) {
  if (!atlas || !mapWidth) return;
  atlas.clearRect(0, 0, mapWidth, mapHeight);
  atlas.fillStyle = "#f4dea040";
  atlas.fill(province, "evenodd");
  atlas.lineJoin = "round";
  atlas.strokeStyle = "#fff0c9";
  atlas.lineWidth = 4.6;
  atlas.stroke(province);
  atlas.strokeStyle = "#87462e";
  atlas.lineWidth = 2.3;
  atlas.stroke(province);

  atlas.save();
  atlas.beginPath();
  atlas.rect(0, 0, mapWidth, mapHeight * Math.min(1, progress));
  atlas.clip();
  atlas.fillStyle = riverPaint;
  atlas.fill(water, "evenodd");
  atlas.strokeStyle = "#355b6b";
  atlas.lineWidth = 1.1;
  atlas.lineJoin = "round";
  atlas.stroke(water);
  atlas.clip(water, "evenodd");
  atlas.setLineDash([4, 3]);
  atlas.strokeStyle = "#fff0c9da";
  atlas.lineWidth = 1.35;
  atlas.stroke(province);
  atlas.restore();

  const provinceFont = `bold ${mapWidth > 460 ? 19 : 14}px Georgia`;
  const labelFont = `bold ${mapWidth > 460 ? 13 : 10}px Georgia`;
  letter("ЧУВАШИЯ", mapWidth * .24, mapHeight * .43, provinceFont, "#51452a", "#dad9b793");
  letter("МАРИЙ ЭЛ", mapWidth * .79, mapHeight * .145, labelFont, "#554c37", "#deddbb8f");
  letter("ТАТАРСТАН", mapWidth * .82, mapHeight * .87, labelFont, "#554c37", "#deddbb8f");
  if (progress > .16) {
    letter("Волга", mapWidth * .48, mapHeight * .15, "italic bold 13px Georgia", "#294e5b", "#d5dbbcdd");
  }
  drawCompass();

  cities.forEach(city => {
    const visible = progress > city.revealAt;
    if (visible) {
      const fraction = Math.min(1, (progress - city.revealAt) / cityEntrance);
      const eased = 1 - (1 - fraction) ** 3;
      const size = .48 + .52 * eased;
      drawSettlement(city, size, eased);
      city.button.style.scale = size;
      city.button.style.opacity = eased;
    }
    if (city.button.hidden === visible) city.button.hidden = !visible;
  });
}

function fitMap() {
  if (!atlas) return;
  mapWidth = mapFrame.clientWidth;
  mapHeight = mapFrame.clientHeight;
  if (!mapWidth || !mapHeight) return;
  const scale = Math.min(devicePixelRatio || 1, 2);
  mapCanvas.width = Math.round(mapWidth * scale);
  mapCanvas.height = Math.round(mapHeight * scale);
  atlas.setTransform(scale, 0, 0, scale, 0, 0);
  province = geographyPath(volgaGeography.boundary);
  water = geographyPath(volgaGeography.reservoirs);
  riverPaint = atlas.createLinearGradient(mapWidth * .44, 0, mapWidth * .74, mapHeight);
  riverPaint.addColorStop(0, "#5a899b");
  riverPaint.addColorStop(.54, "#487c92");
  riverPaint.addColorStop(1, "#5c8c9e");
  paintMap(mapProgress);
  positionCard();
}

function enterMap() {
  cancelAnimationFrame(mapRequest);
  if (!mapSlide.classList.contains("is-active")) {
    closeCity();
    return;
  }
  const finish = 1 + cityEntrance;
  mapProgress = reducedMotion.matches ? finish : 0;
  fitMap();
  if (reducedMotion.matches) return;
  let start;
  function reveal(now) {
    start ??= now;
    mapProgress = Math.min(finish, (now - start) / 2000);
    paintMap(mapProgress);
    if (mapProgress < finish) mapRequest = requestAnimationFrame(reveal);
  }
  mapRequest = requestAnimationFrame(reveal);
}

new ResizeObserver(fitMap).observe(mapFrame);
new MutationObserver(enterMap).observe(mapSlide, { attributes: true, attributeFilter: ["class"] });
reducedMotion.addEventListener("change", enterMap);
enterMap();
