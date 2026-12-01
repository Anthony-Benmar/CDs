// Project metadata and locally bundled artwork populate the carousel and case-study overlay.
const projects = [
  {
    slug: "remyshoots",
    title: "RemyShoots",
    year: 2026,
    description: "Built to get the work seen, and recognised with four CSSDA awards",
    discipline: "Web Design • Development",
    sleeve: "assets/projects/remyshoots-sleeve.webp",
    cover: "assets/projects/remyshoots-cover.webp"
  },
  {
    slug: "depthfirst",
    title: "DepthFirst",
    year: 2025,
    description: "Leading all design from pre-seed to a $500m valuation",
    discipline: "Web Design • Web App",
    sleeve: "assets/projects/depthfirst-sleeve.webp",
    cover: "assets/projects/depthfirst-cover.webp"
  },
  {
    slug: "makereign-academy",
    title: "MakeReign Academy",
    year: 2023,
    description: "A 3D web experience meets talent acquisition at MakeReign",
    discipline: "Web Design • Webflow Development",
    sleeve: "assets/projects/makereign-academy-sleeve.webp",
    cover: "assets/projects/makereign-academy-cover.webp"
  },
  {
    slug: "refresh",
    title: "Refresh",
    year: 2024,
    description: "Boosting online presence with a bold interactive one-pager",
    discipline: "Web Design",
    sleeve: "assets/projects/refresh-sleeve.webp",
    cover: "assets/projects/refresh-cover.webp"
  },
  {
    slug: "scza",
    title: "SCZA",
    year: 2023,
    description: "An online home for South Africa's fastest-growing startup community.",
    discipline: "Web Design • Development",
    sleeve: "assets/projects/scza-sleeve.webp",
    cover: "assets/projects/scza-cover.webp"
  },
  {
    slug: "rumor",
    title: "Rumor",
    year: 2026,
    description: "Event infrastructure powering 1,000+ of the most exclusive events",
    discipline: "UI/UX Design",
    sleeve: "assets/projects/rumor-sleeve.webp",
    cover: "assets/projects/rumor-cover.webp"
  },
  {
    slug: "pollen",
    title: "Pollen",
    year: 2025,
    description: "An agentic platform turning your top customers into social proof",
    discipline: "Brand • UI/UX Design",
    sleeve: "assets/projects/pollen-sleeve.webp",
    cover: "assets/projects/pollen-cover.webp"
  }
];

const headlines = [
  "arcmarumo.com wins CSSDA Website of the Day",
  "arcmarumo.com wins CSSDA Best UI Design / Best UX Design / Best Innovation",
  "arcmarumo.com featured on Codrops",
  "arcmarumo.com is an Awwwards Nominee",
  "DepthFirst raised $80 Million Series B",
  "RemyShoots wins CSSDA Special Kudos"
];

const track = document.querySelector("#project-track");
const carousel = document.querySelector("#carousel");
const dragHint = document.querySelector("#drag-hint");
const caseOverlay = document.querySelector("#case-overlay");
const screen = document.querySelector("#screen");
const carouselTransitionMs = window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 20 : 920;
let activeIndex = 0;
let queuedActiveIndex = null;
let isCarouselAnimating = false;
let dragStartX = 0;
let dragDelta = 0;
let isDragging = false;
let dragCaptureTarget = null;
let newsGlobe = null;
let currentView = null;
let channelChangeTimer = 0;
let visitStartedAt = Date.now();
try {
  visitStartedAt = Number(sessionStorage.getItem("arc:visit")) || visitStartedAt;
  sessionStorage.setItem("arc:visit", String(visitStartedAt));
} catch (error) {
  console.warn("Session timing is unavailable in this browser.", error);
}

// Keep two hidden cassettes mounted beyond each edge so each move can flow into view.
function renderCarousel() {
  track.replaceChildren();
  for (let offset = -3; offset <= 3; offset += 1) {
    const card = document.createElement("button");
    const image = document.createElement("img");
    card.type = "button";
    card.className = "project-card";
    card.setAttribute("aria-describedby", "carousel-help");
    image.draggable = false;
    image.loading = "eager";
    const spine = document.createElement("span");
    spine.className = "case-spine";
    spine.setAttribute("aria-hidden", "true");
    card.append(image, spine);
    card.addEventListener("click", () => {
      if (isDragging) return;
      const index = Number(card.dataset.index);
      if (index === activeIndex) openCase(projects[index]);
      else {
        setActive(index);
        carousel.focus({ preventScroll: true });
      }
    });
    updateCardProject(card, (activeIndex + offset + projects.length) % projects.length);
    updateCardOffset(card, offset);
    track.append(card);
    requestAnimationFrame(() => card.classList.add("is-visible"));
  }
  updateCaption();
}

function updateCardProject(card, index) {
  const project = projects[index];
  card.dataset.index = String(index);
  card.setAttribute("aria-label", `${project.title}, ${project.year}`);
  card.querySelector("img").src = project.sleeve;
  card.querySelector("img").alt = `${project.title} VHS cover`;
  card.querySelector(".case-spine").textContent = `${project.title} • VHS`;
}

function updateCardOffset(card, offset) {
  card.dataset.offset = String(offset);
  card.classList.toggle("is-selected", offset === 0);
  card.setAttribute("aria-hidden", String(Math.abs(offset) > 2));
  card.tabIndex = Math.abs(offset) > 2 ? -1 : 0;
}

function setActive(index) {
  queuedActiveIndex = (index + projects.length) % projects.length;
  animateCarouselStep();
}

function getNavigationBaseIndex() {
  return queuedActiveIndex === null ? activeIndex : queuedActiveIndex;
}

function animateCarouselStep() {
  if (isCarouselAnimating || queuedActiveIndex === null) return;
  const forwardSteps = (queuedActiveIndex - activeIndex + projects.length) % projects.length;
  if (forwardSteps === 0) {
    queuedActiveIndex = null;
    return;
  }

  const backwardSteps = projects.length - forwardSteps;
  const direction = forwardSteps <= backwardSteps ? 1 : -1;
  activeIndex = (activeIndex + direction + projects.length) % projects.length;
  try {
    sessionStorage.setItem("arc:tape", projects[activeIndex].slug);
  } catch (error) {
    console.warn("Could not save the selected project for this session.", error);
  }

  isCarouselAnimating = true;
  track.querySelectorAll(".project-card").forEach((card) => {
    updateCardOffset(card, Number(card.dataset.offset) - direction);
  });
  updateCaption();

  window.setTimeout(() => {
    const departingOffset = direction === 1 ? -4 : 4;
    const departingCard = track.querySelector(`.project-card[data-offset="${departingOffset}"]`);
    if (departingCard) {
      departingCard.classList.add("is-recycling");
      const enteringOffset = direction === 1 ? 3 : -3;
      updateCardOffset(departingCard, enteringOffset);
      updateCardProject(
        departingCard,
        (activeIndex + enteringOffset + projects.length) % projects.length
      );
      void departingCard.offsetWidth;
      departingCard.classList.remove("is-recycling");
    }
    isCarouselAnimating = false;
    animateCarouselStep();
  }, carouselTransitionMs);
}

function updateCaption() {
  const project = projects[activeIndex];
  document.querySelector("#caption-name").textContent = project.title;
  document.querySelector("#caption-description").textContent = project.description;
  document.querySelector("#caption-discipline").textContent = project.discipline;
}

function openCase(project) {
  document.querySelector("#case-image").src = project.cover;
  document.querySelector("#case-image").alt = `${project.title} project preview`;
  document.querySelector("#case-year").textContent = `Project ${project.year}`;
  document.querySelector("#case-title").textContent = project.title;
  document.querySelector("#case-description").textContent = project.description;
  document.querySelector("#case-link").href = `https://www.arcmarumo.com/work/${project.slug}`;
  caseOverlay.hidden = false;
  document.querySelector("#case-close").focus();
}

function closeCase() {
  const shouldRestoreFocus = !caseOverlay.hidden && !document.querySelector("#home").hidden;
  caseOverlay.hidden = true;
  if (shouldRestoreFocus) carousel.focus();
}

// Pointer gestures use a small threshold so ordinary clicks still open a tape.
carousel.addEventListener("pointerdown", (event) => {
  dragStartX = event.clientX;
  dragDelta = 0;
  isDragging = false;
  dragCaptureTarget = event.target.closest(".project-card") || carousel;
  dragCaptureTarget.setPointerCapture(event.pointerId);
});

carousel.addEventListener("pointermove", (event) => {
  const bounds = carousel.getBoundingClientRect();
  dragHint.style.left = `${event.clientX - bounds.left}px`;
  dragHint.style.top = `${event.clientY - bounds.top}px`;

  if (!dragCaptureTarget || !dragCaptureTarget.hasPointerCapture(event.pointerId)) return;
  dragDelta = event.clientX - dragStartX;
  if (Math.abs(dragDelta) > 10) {
    isDragging = true;
    carousel.classList.add("is-dragging");
  }
});

carousel.addEventListener("pointerup", (event) => {
  if (dragCaptureTarget && dragCaptureTarget.hasPointerCapture(event.pointerId)) {
    dragCaptureTarget.releasePointerCapture(event.pointerId);
  }
  if (isDragging) setActive(getNavigationBaseIndex() + (dragDelta < 0 ? 1 : -1));
  carousel.classList.remove("is-dragging");
  dragCaptureTarget = null;
  window.setTimeout(() => { isDragging = false; }, 0);
});

carousel.addEventListener("pointercancel", (event) => {
  if (dragCaptureTarget && dragCaptureTarget.hasPointerCapture(event.pointerId)) {
    dragCaptureTarget.releasePointerCapture(event.pointerId);
  }
  dragCaptureTarget = null;
  isDragging = false;
  carousel.classList.remove("is-dragging");
});

carousel.addEventListener("wheel", (event) => {
  const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
  if (Math.abs(delta) < 14) return;
  event.preventDefault();
  setActive(getNavigationBaseIndex() + (delta > 0 ? 1 : -1));
}, { passive: false });

carousel.addEventListener("keydown", (event) => {
  if (event.key === "ArrowRight") {
    event.preventDefault();
    setActive(getNavigationBaseIndex() + 1);
  } else if (event.key === "ArrowLeft") {
    event.preventDefault();
    setActive(getNavigationBaseIndex() - 1);
  } else if (event.key === "Enter") {
    event.preventDefault();
    const selectedCard = track.querySelector(".project-card.is-selected");
    if (selectedCard) selectedCard.click();
  }
});

document.querySelector("#case-close").addEventListener("click", closeCase);
caseOverlay.addEventListener("click", (event) => {
  if (event.target === caseOverlay) closeCase();
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !caseOverlay.hidden) closeCase();
});

// The page tabs follow the original site's compact single-screen navigation.
function showView() {
  const route = location.hash.slice(1) || "home";
  const selected = ["home", "profile", "news-watch"].includes(route) ? route : "home";
  if (currentView !== null && currentView !== selected) {
    window.clearTimeout(channelChangeTimer);
    screen.classList.remove("is-channel-changing");
    void screen.offsetWidth;
    screen.classList.add("is-channel-changing");
    channelChangeTimer = window.setTimeout(() => {
      screen.classList.remove("is-channel-changing");
    }, 760);
  }
  currentView = selected;
  document.querySelectorAll(".view").forEach((view) => {
    const visible = view.id === selected;
    view.hidden = !visible;
    view.classList.toggle("is-active", visible);
    if (visible) {
      view.classList.remove("is-entering");
      requestAnimationFrame(() => view.classList.add("is-entering"));
    }
  });
  document.querySelectorAll(".nav-link").forEach((link) => {
    if (link.hash === `#${selected}`) link.setAttribute("aria-current", "page");
    else link.removeAttribute("aria-current");
  });
  setNewsGlobeActive(selected === "news-watch");
  closeCase();
}
window.addEventListener("hashchange", showView);

// Duplicate the short headlines to make the ticker loop without a visible gap.
const ticker = document.querySelector("#ticker-track");
for (let copy = 0; copy < 2; copy += 1) {
  const run = document.createElement("div");
  run.className = "ticker-run";
  headlines.forEach((headline) => {
    const item = document.createElement("span");
    item.textContent = headline;
    run.append(item);
  });
  ticker.append(run);
}

const bwButton = document.querySelector("#bw-toggle");
function setBlackAndWhite(enabled) {
  document.querySelector("#screen").classList.toggle("is-bw", enabled);
  bwButton.setAttribute("aria-checked", String(enabled));
  bwButton.querySelector("span").textContent = enabled ? "[ON]" : "[OFF]";
}
let startBlackAndWhite = false;
try {
  startBlackAndWhite = localStorage.getItem("bw") === "1";
} catch (error) {
  console.warn("The display preference cannot be read in this browser.", error);
}
setBlackAndWhite(startBlackAndWhite);
bwButton.addEventListener("click", () => {
  const enabled = bwButton.getAttribute("aria-checked") !== "true";
  try {
    localStorage.setItem("bw", enabled ? "1" : "0");
  } catch (error) {
    console.warn("The display preference could not be saved.", error);
  }
  setBlackAndWhite(enabled);
});

// A low-resolution canvas overlay draws the characteristic curved scanlines.
const scanCanvas = document.querySelector(".scanlines");
const scanContext = scanCanvas.getContext("2d");
function drawScanlines() {
  const bounds = scanCanvas.getBoundingClientRect();
  const ratio = Math.min(2, window.devicePixelRatio || 1);
  scanCanvas.width = Math.round(bounds.width * ratio);
  scanCanvas.height = Math.round(bounds.height * ratio);
  scanContext.setTransform(ratio, 0, 0, ratio, 0, 0);
  scanContext.clearRect(0, 0, bounds.width, bounds.height);
  scanContext.fillStyle = "rgba(0, 0, 0, 0.22)";
  const centerX = bounds.width / 2;
  const centerY = bounds.height / 2;
  for (let y = -40; y < bounds.height + 40; y += 3) {
    scanContext.beginPath();
    for (let x = 0; x <= bounds.width; x += 12) {
      const normalizedX = (x - centerX) / centerX;
      const curvedY = centerY + (y - centerY) / (1 + 0.16 * normalizedX * normalizedX);
      if (x === 0) scanContext.moveTo(x, curvedY);
      else scanContext.lineTo(x, curvedY);
    }
    scanContext.lineTo(bounds.width, bounds.height + 40);
    scanContext.lineTo(0, bounds.height + 40);
    scanContext.closePath();
    scanContext.fill();
  }
}
new ResizeObserver(drawScanlines).observe(scanCanvas);
drawScanlines();

const timePad = (number) => String(number).padStart(2, "0");
function updateClocks() {
  const elapsed = Math.floor((Date.now() - visitStartedAt) / 1000);
  document.querySelector("#visit-counter").textContent =
    `${timePad(Math.floor(elapsed / 3600))}:${timePad(Math.floor(elapsed / 60) % 60)}:${timePad(elapsed % 60)}`;
  const now = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Africa/Johannesburg",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false
  }).format(new Date());
  document.querySelector("#sast-clock").textContent = `${now} SAST`;
}
updateClocks();
window.setInterval(updateClocks, 1000);

try {
  const lastProject = sessionStorage.getItem("arc:tape");
  const savedIndex = projects.findIndex((project) => project.slug === lastProject);
  if (savedIndex >= 0) activeIndex = savedIndex;
} catch (error) {
  console.warn("Could not restore the selected project for this session.", error);
}
renderCarousel();
showView();

// News Watch uses WebGL; the home tapes use CSS 3D so their artwork stays crisp.
async function initThreeVisuals() {
  try {
    const THREE = await import("https://cdn.jsdelivr.net/npm/three@0.180.0/build/three.module.js");
    await initNewsGlobe(THREE);
  } catch (error) {
    console.warn("Three.js globe could not start; keeping the CSS orbit.", error);
  }
}

async function initNewsGlobe(THREE) {
  const orbit = document.querySelector(".news-orbit");
  const fallbackImages = [...orbit.querySelectorAll(".orbit-card")];
  const renderer = new THREE.WebGLRenderer({ alpha: true, antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.className = "news-three";

  try {
    const loader = new THREE.TextureLoader();
    const textures = await Promise.all(fallbackImages.map((image) => loader.loadAsync(image.src)));
    textures.forEach((texture) => { texture.colorSpace = THREE.SRGBColorSpace; });

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 100);
    camera.position.set(0, 0, 8.7);

    const globe = new THREE.Group();
    const radius = 2.25;
    scene.add(globe);

    const gridMaterial = new THREE.LineBasicMaterial({
      color: 0xc8c8c8,
      transparent: true,
      opacity: 0.34
    });
    const segments = 72;
    for (let latitude = -1.2; latitude <= 1.2; latitude += 0.4) {
      const points = [];
      const ringRadius = radius * Math.cos(latitude);
      const y = radius * Math.sin(latitude);
      for (let step = 0; step < segments; step += 1) {
        const angle = (step / segments) * Math.PI * 2;
        points.push(new THREE.Vector3(Math.cos(angle) * ringRadius, y, Math.sin(angle) * ringRadius));
      }
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      globe.add(new THREE.LineLoop(geometry, gridMaterial));
    }

    for (let longitude = 0; longitude < 8; longitude += 1) {
      const angle = (longitude / 8) * Math.PI;
      const points = [];
      for (let step = 0; step <= segments; step += 1) {
        const latitude = (step / segments) * Math.PI * 2;
        const ringRadius = radius * Math.cos(latitude);
        points.push(new THREE.Vector3(
          Math.sin(angle) * ringRadius,
          radius * Math.sin(latitude),
          Math.cos(angle) * ringRadius
        ));
      }
      const geometry = new THREE.BufferGeometry().setFromPoints(points);
      globe.add(new THREE.Line(geometry, gridMaterial));
    }

    const placements = [
      { longitude: -0.83, latitude: 0.55 },
      { longitude: 0.8, latitude: 0.5 },
      { longitude: -1.12, latitude: -0.16 },
      { longitude: 1.1, latitude: -0.08 },
      { longitude: 0.03, latitude: -0.72 }
    ];
    const cards = textures.map((texture, index) => {
      const ratio = texture.image.width / texture.image.height;
      const cardWidth = 1.12;
      const cardHeight = cardWidth / Math.max(0.7, Math.min(ratio, 1.8));
      const material = new THREE.MeshBasicMaterial({
        map: texture,
        side: THREE.DoubleSide
      });
      const card = new THREE.Mesh(new THREE.PlaneGeometry(cardWidth, cardHeight), material);
      const placement = placements[index];
      const direction = new THREE.Vector3(
        Math.sin(placement.longitude) * Math.cos(placement.latitude),
        Math.sin(placement.latitude),
        Math.cos(placement.longitude) * Math.cos(placement.latitude)
      );
      card.position.copy(direction).multiplyScalar(radius + 0.035);
      card.lookAt(direction.clone().multiplyScalar(radius + 1));
      globe.add(card);
      return card;
    });

    const resize = () => {
      const bounds = orbit.getBoundingClientRect();
      if (!bounds.width || !bounds.height) return;
      renderer.setSize(bounds.width, bounds.height, false);
      camera.aspect = bounds.width / bounds.height;
      camera.position.z = window.matchMedia("(max-width: 700px)").matches ? 10.4 : 8.7;
      camera.updateProjectionMatrix();
      renderer.render(scene, camera);
    };

    orbit.prepend(renderer.domElement);
    orbit.classList.add("has-three-news");
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(orbit);
    window.addEventListener("resize", resize);
    resize();

    newsGlobe = {
      THREE,
      renderer,
      scene,
      camera,
      globe,
      cards,
      active: false,
      frame: 0,
      lastTime: 0,
      pointerX: 0,
      pointerY: 0,
      targetX: 0,
      targetY: 0,
      dragging: false,
      lastPointerX: 0,
      lastPointerY: 0
    };

    renderer.domElement.addEventListener("pointerdown", (event) => {
      newsGlobe.dragging = true;
      newsGlobe.lastPointerX = event.clientX;
      newsGlobe.lastPointerY = event.clientY;
      renderer.domElement.setPointerCapture(event.pointerId);
    });
    renderer.domElement.addEventListener("pointermove", (event) => {
      if (!newsGlobe.dragging) return;
      newsGlobe.targetY += (event.clientX - newsGlobe.lastPointerX) * 0.006;
      newsGlobe.targetX += (event.clientY - newsGlobe.lastPointerY) * 0.004;
      newsGlobe.lastPointerX = event.clientX;
      newsGlobe.lastPointerY = event.clientY;
    });
    renderer.domElement.addEventListener("pointerup", (event) => {
      newsGlobe.dragging = false;
      if (renderer.domElement.hasPointerCapture(event.pointerId)) {
        renderer.domElement.releasePointerCapture(event.pointerId);
      }
    });
    renderer.domElement.addEventListener("pointercancel", () => { newsGlobe.dragging = false; });

    setNewsGlobeActive(!document.querySelector("#news-watch").hidden);
  } catch (error) {
    renderer.dispose();
    console.warn("The News Watch globe could not start; keeping the CSS orbit.", error);
  }
}

function setNewsGlobeActive(active) {
  if (!newsGlobe) return;
  newsGlobe.active = active && !document.hidden;
  if (newsGlobe.active && !newsGlobe.frame) {
    newsGlobe.lastTime = performance.now();
    newsGlobe.frame = requestAnimationFrame(animateNewsGlobe);
  } else if (!newsGlobe.active && newsGlobe.frame) {
    cancelAnimationFrame(newsGlobe.frame);
    newsGlobe.frame = 0;
  }
}

function animateNewsGlobe(time) {
  if (!newsGlobe || !newsGlobe.active) return;
  const delta = Math.min((time - newsGlobe.lastTime) / 1000, 0.05);
  newsGlobe.lastTime = time;
  newsGlobe.targetY += newsGlobe.dragging ? 0 : delta * 0.12;
  newsGlobe.pointerX += (newsGlobe.targetX - newsGlobe.pointerX) * 0.06;
  newsGlobe.pointerY += (newsGlobe.targetY - newsGlobe.pointerY) * 0.06;
  newsGlobe.globe.rotation.x = newsGlobe.pointerX;
  newsGlobe.globe.rotation.y = newsGlobe.pointerY;
  newsGlobe.renderer.render(newsGlobe.scene, newsGlobe.camera);
  newsGlobe.frame = requestAnimationFrame(animateNewsGlobe);
}

document.addEventListener("visibilitychange", () => {
  if (newsGlobe) setNewsGlobeActive(!document.querySelector("#news-watch").hidden);
});

initThreeVisuals();
