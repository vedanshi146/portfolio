// Full-screen viewer for drawings and renders.
// Any <button class="zoom"> that contains an image opens it here.
(() => {
  const buttons = document.querySelectorAll("button.zoom");
  if (!buttons.length) return;

  const viewer = document.createElement("dialog");
  viewer.className = "viewer";
  viewer.setAttribute("aria-label", "Image viewer");
  viewer.innerHTML = `
    <div class="viewer-bar">
      <p></p>
      <button type="button" data-do="out" aria-label="Zoom out">&minus;</button>
      <button type="button" data-do="in" aria-label="Zoom in">+</button>
      <button type="button" data-do="fit">Fit</button>
      <button type="button" data-do="close">Close</button>
    </div>
    <div class="viewer-stage"><img alt="" draggable="false"></div>`;
  document.body.append(viewer);

  const stage = viewer.querySelector(".viewer-stage");
  const image = stage.querySelector("img");
  const title = viewer.querySelector("p");
  let scale = 1;

  const fitScale = () =>
    Math.min(stage.clientWidth / image.naturalWidth, stage.clientHeight / image.naturalHeight);

  // Change the zoom while keeping the given point of the stage still.
  function setScale(next, x = stage.clientWidth / 2, y = stage.clientHeight / 2) {
    const fit = fitScale();
    next = Math.min(Math.max(next, fit), Math.max(2, fit * 4));
    const before = image.getBoundingClientRect();
    const box = stage.getBoundingClientRect();
    const u = (box.left + x - before.left) / before.width;
    const v = (box.top + y - before.top) / before.height;
    scale = next;
    image.style.width = `${image.naturalWidth * scale}px`;
    const after = image.getBoundingClientRect();
    stage.scrollLeft += after.left + u * after.width - (box.left + x);
    stage.scrollTop += after.top + v * after.height - (box.top + y);
  }

  async function open(button) {
    const source = button.querySelector("img");
    image.src = source.src;
    image.alt = source.alt;
    title.textContent = source.alt;
    viewer.showModal();
    await image.decode().catch(() => {});
    setScale(0);
  }

  buttons.forEach((button) => button.addEventListener("click", () => open(button)));

  viewer.addEventListener("click", (event) => {
    const action = event.target.dataset.do;
    if (action === "in") setScale(scale * 1.5);
    if (action === "out") setScale(scale / 1.5);
    if (action === "fit") setScale(0);
    if (action === "close") viewer.close();
  });

  stage.addEventListener("wheel", (event) => {
    event.preventDefault();
    const box = stage.getBoundingClientRect();
    setScale(scale * Math.exp(-event.deltaY * 0.0015), event.clientX - box.left, event.clientY - box.top);
  }, { passive: false });

  // Drag to move with a mouse. Touch screens scroll on their own.
  let drag = null;
  stage.addEventListener("pointerdown", (event) => {
    if (event.pointerType !== "mouse") return;
    drag = { x: event.clientX, y: event.clientY, left: stage.scrollLeft, top: stage.scrollTop };
    stage.setPointerCapture(event.pointerId);
    stage.classList.add("dragging");
  });
  stage.addEventListener("pointermove", (event) => {
    if (!drag) return;
    stage.scrollLeft = drag.left - (event.clientX - drag.x);
    stage.scrollTop = drag.top - (event.clientY - drag.y);
  });
  const stop = () => { drag = null; stage.classList.remove("dragging"); };
  stage.addEventListener("pointerup", stop);
  stage.addEventListener("pointercancel", stop);
  window.addEventListener("resize", () => { if (viewer.open) setScale(scale); });
})();
