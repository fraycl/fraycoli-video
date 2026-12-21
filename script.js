const html = document.documentElement;
const clock = document.getElementById("clock");
const player = document.getElementById("player");
const playerBox = document.getElementById("player-box");
const playerClose = document.getElementById("player-close");
const intro = document.getElementById("intro");
const playhead = document.getElementById("playhead");
const flash = document.getElementById("flash");
const render = document.getElementById("render");
const renderFill = document.getElementById("render-fill");
const renderPercent = document.getElementById("render-percent");
const renderPhoto = document.getElementById("render-photo");

const languageButtons = document.querySelectorAll(".lang-btn");
const filterButtons = document.querySelectorAll(".filter");
const work = document.getElementById("work");
const scene = document.getElementById("scene");
const stackCards = document.querySelectorAll(".stack .card");
const nowCount = document.getElementById("now-count");
const nowTitle = document.getElementById("now-title");
const nowMeta = document.getElementById("now-meta");
const translatableTexts = document.querySelectorAll("[data-it]");
const heroVideo = document.getElementById("hero-video");

const header = document.getElementById("header");

// i video che possono partire nel video grande: solo animazioni, ne sceglie uno a caso.
// id = l'id di YouTube, light = true se il video è chiaro (allora header e testo diventano neri)
const heroVideos = [
  // animazione
  { id: "tVa90_mTikE", light: true },
  { id: "_RszATNE2ig", light: true },
  { id: "lCyuJ7S_0WY", light: true },
  { id: "KxUiPDN_UdM", light: true },
  { id: "qCUuH4zLjyA", light: true },
  { id: "CzBg-v3ZCFk", light: true },
  { id: "x9by4Dwv1p4", light: true },
  { id: "3RIg8wcJX2c", light: true },
  { id: "ART62ERdShI", light: true },
  { id: "eOHJYRurmUc", light: true },
  { id: "iSRODFHS_DQ", light: true },
  { id: "Q_0YYyKeIJA", light: true },
  { id: "aH3GU19tQ9Q", light: true },
  { id: "PFqrkwvkjMM", light: true },
  { id: "j6u4P7L2D60", light: true },
  { id: "Om8rJQE27Hg", light: true },
  { id: "DEGHg0CmWHk", light: true },
];

// il titolo della scheda che cambia, come nel portfolio
const originalTitle = document.title;
const titleWords = ["cuts", "frames", "edits", "renders", "keyframes", "subtitles"];
let titleIndex = 0;



// ---------- lingua ----------

// il testo nei tag è in inglese, data-it contiene l'italiano
function setLanguage(language) {
  for (const text of translatableTexts) {
    // la prima volta salvo il testo inglese in data-en
    if (!text.dataset.en) {
      text.dataset.en = text.innerHTML;
    }
    if (language === "it") {
      text.innerHTML = text.dataset.it;
    } else {
      text.innerHTML = text.dataset.en;
    }
  }

  html.lang = language;

  // la frase dell'intro rientra a scatti anche cambiando lingua
  cutIn(intro, 0.25);

  for (const button of languageButtons) {
    button.classList.toggle("is-active", button.dataset.lang === language);
  }

  // il browser si ricorda la lingua
  try {
    localStorage.setItem("language", language);
  } catch (error) {}
}

for (const button of languageButtons) {
  button.addEventListener("click", () => {
    setLanguage(button.dataset.lang);
  });
}


// ---------- la pila 3D ----------

// quanto si scorre per passare da un video al successivo (in pixel)
const scrollStep = 90;

// i video che si vedono adesso (cambiano coi filtri)
let shownCards = [];
let activeIndex = 0;

// sistema ogni card: quella al centro grande e dritta, le altre girate ai lati
function layoutStack() {
  const total = shownCards.length;
  if (total === 0) {
    return;
  }

  // quanto sei andato avanti nella sezione, da 0 alla fine
  const progress = (scrollY - work.offsetTop) / scrollStep;
  const position = Math.min(Math.max(progress, 0), total - 1);
  // la larghezza del video al centro, per sapere quanto spostare le altre
  const mainWidth = Math.min(innerWidth * 0.58, 860);

  for (let i = 0; i < total; i++) {
    const card = shownCards[i];
    const distance = i - position;
    const far = Math.abs(distance);

    // quelle troppo lontane non si vedono
    card.style.visibility = far > 7 ? "hidden" : "visible";

    // tra -1 e 1: quanto la card è "uscita" dal centro
    const side = Math.max(-1, Math.min(1, distance));
    const extra = Math.max(far - 1, 0) * Math.sign(distance);

    const x = side * (mainWidth * 0.62) + extra * 70;
    const z = -Math.abs(side) * 320 - Math.max(far - 1, 0) * 40;
    const turn = -side * 62;

    card.style.transform = "translate(-50%, -50%) translate3d(" + x + "px, 0, " + z + "px) rotateY(" + turn + "deg)";
    // quella al centro sta sopra le altre
    card.style.zIndex = 100 - Math.round(far * 10);
  }

  // il video al centro
  const current = Math.round(position);
  if (current !== activeIndex) {
    for (const card of stackCards) {
      card.classList.remove("is-active");
    }
    activeIndex = current;
    showCurrent();
  }
}

// scrive titolo, tipo e durata del video al centro
function showCurrent() {
  const card = shownCards[activeIndex];
  card.classList.add("is-active");


  const title = card.querySelector("h3");
  const tag = card.querySelector(".tag");
  const time = card.querySelector(".time");

  nowCount.textContent = String(activeIndex + 1).padStart(2, "0") + " / " + String(shownCards.length).padStart(2, "0");
  nowTitle.textContent = title ? title.textContent : "Short";
  nowMeta.textContent = (tag ? tag.textContent : "Short") + (time ? " · " + time.textContent : "");
}

// la sezione è alta quanto serve per scorrere tutti i video
function setStackHeight() {
  work.style.height = (shownCards.length - 1) * scrollStep + innerHeight + "px";
}

// va al video numero index scorrendo la pagina
function goToCard(index) {
  scrollTo({ top: work.offsetTop + index * scrollStep, behavior: "smooth" });
}

// trascinando col mouse (o col dito) la pila scorre
let dragStart = null;
let dragMoved = false;

scene.addEventListener("pointerdown", (event) => {
  dragStart = event.clientX;
  dragMoved = false;
});

window.addEventListener("pointermove", (event) => {
  if (dragStart === null) {
    return;
  }
  const delta = event.clientX - dragStart;
  if (Math.abs(delta) > 3) {
    dragMoved = true;
    scene.classList.add("is-dragging");
    // trascini verso destra = vai avanti
    scrollBy({ top: delta * 1.5, behavior: "instant" });
    dragStart = event.clientX;
  }
});

window.addEventListener("pointerup", () => {
  dragStart = null;
  scene.classList.remove("is-dragging");
});

// con le frecce della tastiera
document.addEventListener("keydown", (event) => {
  if (player.classList.contains("is-open")) {
    return;
  }
  const inStack = scrollY >= work.offsetTop - 10 && scrollY <= work.offsetTop + work.offsetHeight - innerHeight;
  if (!inStack) {
    return;
  }
  if (event.key === "ArrowRight" && activeIndex < shownCards.length - 1) {
    goToCard(activeIndex + 1);
  }
  if (event.key === "ArrowLeft" && activeIndex > 0) {
    goToCard(activeIndex - 1);
  }
});

window.addEventListener("scroll", layoutStack);
window.addEventListener("resize", () => {
  setStackHeight();
  layoutStack();
});


// ---------- filtri ----------

// mostra solo i video della tipologia scelta. In "Tutti" ci sono tutti tranne gli shorts
function filterVideos(filter) {
  for (const button of filterButtons) {
    button.classList.toggle("is-active", button.dataset.filter === filter);
  }

  shownCards = [];
  for (const card of stackCards) {
    // un video può avere più categorie, separate da uno spazio
    const categories = card.dataset.category.split(" ");
    let show = categories.includes(filter);
    if (filter === "all") {
      show = !categories.includes("shorts");
    }
    card.hidden = !show;
    if (show) {
      shownCards.push(card);
    }
  }

  activeIndex = -1;
  setStackHeight();
  // riparto dal primo video della categoria
  scrollTo({ top: work.offsetTop, behavior: "instant" });
  layoutStack();
}

for (const button of filterButtons) {
  button.addEventListener("click", () => {
    filterVideos(button.dataset.filter);
  });
}


// ---------- player ----------

// clic su una card = il video si apre grande e parte
// vertical = true per gli shorts
function openVideo(id, vertical) {
  const iframe = document.createElement("iframe");
  iframe.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&rel=0";
  iframe.allow = "autoplay; fullscreen; picture-in-picture";
  iframe.allowFullscreen = true;

  playerBox.classList.toggle("is-vertical", vertical);
  playerBox.replaceChildren(iframe);
  player.classList.add("is-open");
}

// chiudendo tolgo il video, così smette di suonare
function closeVideo() {
  player.classList.remove("is-open");
  playerBox.replaceChildren();
}

// clic sulla card al centro = parte il video; su un'altra = la porta al centro
stackCards.forEach((card) => {
  card.addEventListener("click", () => {
    // se stavi trascinando non è un clic
    if (dragMoved) {
      return;
    }
    const index = shownCards.indexOf(card);
    if (index === activeIndex) {
      openVideo(card.dataset.video, card.classList.contains("short"));
    } else {
      goToCard(index);
    }
  });
});

playerClose.addEventListener("click", closeVideo);

// clic sul velo scuro fuori dal video = chiude
player.addEventListener("click", (event) => {
  if (event.target === player) {
    closeVideo();
  }
});

document.addEventListener("keydown", (event) => {
  if (event.key === "Escape") {
    closeVideo();
  }
});


// ---------- le cose ironiche ----------

// l'intro: ogni riga diventa uno <span class="cut"> che entra dopo la precedente
function cutIn(element, delay) {
  const lines = element.innerHTML.trim().split(/<br\s*\/?>/);
  let newText = "";

  for (let i = 0; i < lines.length; i++) {
    // ogni riga aspetta un po' di più: sembrano tagli secchi
    newText += '<span class="cut" style="animation-delay: ' + (delay + i * 0.35) + 's">' + lines[i].trim() + "</span>";
    if (i < lines.length - 1) {
      newText += "<br />";
    }
  }

  element.innerHTML = newText;
}

// l'esportazione finta: la barra va da 0 a 100 e poi sparisce
function fakeRender() {
  let percent = 0;

  const renderTimer = setInterval(() => {
    // avanza a salti diversi, come una vera esportazione
    percent += Math.ceil(Math.random() * 12);
    if (percent > 100) {
      percent = 100;
    }
    renderFill.style.width = percent + "%";
    // la foto diventa nitida mentre carica
    renderPhoto.style.filter = "blur(" + (100 - percent) / 5 + "px)";
    renderPercent.textContent = percent + "%";

    if (percent === 100) {
      clearInterval(renderTimer);
      // un attimo per vedere la foto nitida, poi sparisce
      setTimeout(() => {
        render.classList.add("is-done");
      }, 500);
    }
  }, 80);
}

// clic sulla schermata di export = la salti
render.addEventListener("click", () => {
  render.classList.add("is-done");
});

// la testina della timeline segue lo scroll
function updatePlayhead() {
  const total = document.documentElement.scrollHeight - innerHeight;
  playhead.style.width = (scrollY / total) * 100 + "%";
}

window.addEventListener("scroll", updatePlayhead);

// il messaggino in basso per 3 secondi, in inglese o in italiano
const toast = document.createElement("div");
toast.classList.add("toast");
document.body.appendChild(toast);
let toastTimer = null;

function showMessage(textEn, textIt) {
  if (html.lang === "it") {
    toast.textContent = textIt;
  } else {
    toast.textContent = textEn;
  }
  toast.classList.add("is-open");

  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove("is-open");
  }, 3000);
}

// le scorciatoie dei programmi di montaggio
document.addEventListener("keydown", (event) => {
  // se il video è aperto non faccio niente
  if (player.classList.contains("is-open")) {
    return;
  }

  const key = event.key.toLowerCase();

  // C = lo strumento taglio: flash bianco
  if (key === "c" && !event.metaKey && !event.ctrlKey) {
    flash.classList.remove("is-on");
    void flash.offsetWidth; // trucco per far ripartire l'animazione
    flash.classList.add("is-on");
    showMessage("✂️ Cut!", "✂️ Taglio!");
  }

  // ctrl+z / cmd+z = annulla
  if (key === "z" && (event.metaKey || event.ctrlKey)) {
    showMessage("Ctrl+Z doesn't work in real life, I checked", "Ctrl+Z nella vita vera non funziona, ho controllato");
  }

  // ctrl+s / cmd+s = salva
  if (key === "s" && (event.metaKey || event.ctrlKey)) {
    event.preventDefault();
    showMessage("Saved ✓ (good habit)", "Salvato ✓ (brava/o)");
  }
});


// ---------- video grande ----------

// sceglie un video a caso e lo fa partire muto, in loop, senza controlli
function startHero() {
  const video = heroVideos[Math.floor(Math.random() * heroVideos.length)];
  const id = video.id;

  // video chiaro = testo nero, video scuro = testo bianco
  html.classList.toggle("hero-light", video.light);

  // finché il video non parte si vede la miniatura
  heroVideo.style.backgroundImage = "url(https://i.ytimg.com/vi/" + id + "/maxresdefault.jpg)";

  const iframe = document.createElement("iframe");
  iframe.src = "https://www.youtube-nocookie.com/embed/" + id + "?autoplay=1&mute=1&loop=1&playlist=" + id + "&controls=0&rel=0&playsinline=1&start=20";
  iframe.allow = "autoplay";
  iframe.tabIndex = -1;
  heroVideo.appendChild(iframe);
}

// scorrendo, il video diventa sfocato; quando arrivano i video l'header diventa bianco
function blurHero() {
  const amount = Math.min(scrollY / innerHeight, 1);
  heroVideo.style.filter = "blur(" + amount * 16 + "px) brightness(" + (1 - amount * 0.4) + ")";

  header.classList.toggle("is-solid", scrollY > innerHeight - header.offsetHeight);
}

window.addEventListener("scroll", blurHero);


// ---------- tema e orologio ----------

// il tema segue il computer. Per provarlo: ?night o ?day nell'indirizzo
const darkTheme = matchMedia("(prefers-color-scheme: dark)");

function updateNight() {
  let night = darkTheme.matches;

  if (location.search.includes("night")) {
    night = true;
  }
  if (location.search.includes("day")) {
    night = false;
  }

  html.classList.toggle("night", night);
}

darkTheme.addEventListener("change", updateNight);

// l'orologio nel footer
function updateClock() {
  clock.textContent = new Date().toLocaleTimeString("it-IT", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Rome",
  });
}


// ---------- titolo della scheda ----------

// "fraycoli cuts", "fraycoli frames"...
function changeTitle() {
  if (document.hidden) {
    return;
  }
  titleIndex = (titleIndex + 1) % titleWords.length;
  document.title = "fraycoli " + titleWords[titleIndex];
}

// quando cambi scheda il titolo ti richiama
document.addEventListener("visibilitychange", () => {
  if (!document.hidden) {
    document.title = originalTitle;
  } else if (html.lang === "it") {
    document.title = "Torna qui 🎬";
  } else {
    document.title = "Come back 🎬";
  }
});


// ---------- avvio ----------

// il sito parte in italiano: per partire in inglese scrivi "en"
let savedLanguage = "it";
try {
  savedLanguage = localStorage.getItem("language") || "it";
} catch (error) {}
setLanguage(savedLanguage);

updateNight();
updateClock();
startHero();
blurHero();
filterVideos("all");
scrollTo({ top: 0, behavior: "instant" });
setInterval(updateClock, 30000);

// l'esportazione finta, solo se non hai chiesto di ridurre le animazioni
if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
  render.classList.add("is-done");
} else {
  fakeRender();
}
setInterval(changeTitle, 1800);

console.log("%cfraycoli ✦ video editor", "font-size:16px;font-weight:600");
console.log("Tip: try pressing C, Ctrl+Z or Ctrl+S ✂️");
console.log("Hand-coded by Francesca Coli — coli.francesca06@gmail.com");
