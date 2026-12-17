// A single local avatar. Keep the binary out of the workout autosave path.
const avatarKey = "profile:avatar";
let portrait = "",
  avatarBusy = false,
  avatarError = "";
function avatarMarkup() {
  return portrait
    ? `<img src="${portrait}" alt="Foto de perfil">`
    : db.profile.name.trim()
      ? esc(Array.from(db.profile.name.trim())[0].toUpperCase())
      : icon("user-round");
}
function portraitControls() {
  return `<div class="portrait-block">
    <div class="portrait">${avatarMarkup()}</div>
    <div><h2>Foto de perfil</h2>
    <input hidden type="file" id="photoFile" accept="image/jpeg,image/png,image/webp" onchange="choosePortrait(this)">
    <div class="portrait-buttons">
      ${btn(icon("camera") + (portrait ? "Trocar foto" : "Adicionar foto"), "document.getElementById('photoFile').click()")}
      ${portrait ? tool("trash-2", "removePortrait()", "Remover foto") : ""}
    </div></div>
    <small>JPG, PNG ou WebP · até 15 MB · salva neste navegador</small>
    <div id="avatarStatus" role="status"></div>
  </div>`;
}
function refreshPortrait(message = "") {
  document
    .querySelectorAll("button.avatar")
    .forEach((el) => (el.innerHTML = avatarMarkup()));
  const block = $(".portrait-block");
  if (block) block.outerHTML = portraitControls();
  const status = $("#avatarStatus");
  if (status) {
    status.textContent = avatarError || message;
    status.classList.toggle("error", !!avatarError);
    status
      .closest(".portrait-block")
      .setAttribute("aria-busy", String(avatarBusy));
    document
      .querySelectorAll(".portrait-buttons button")
      .forEach((b) => (b.disabled = avatarBusy));
  }
}
async function restorePortrait() {
  avatarBusy = true;
  try {
    const src = await imageDB(avatarKey);
    if (
      typeof src === "string" &&
      /^data:image\/jpeg;base64,[a-z0-9+/=]+$/i.test(src)
    )
      portrait = src;
  } catch {
    avatarError =
      "Não foi possível ler a foto. Confira o acesso ao armazenamento local.";
  } finally {
    avatarBusy = false;
    refreshPortrait();
  }
}
async function storePortrait(data) {
  if (avatarBusy) return;
  avatarBusy = true;
  avatarError = "";
  refreshPortrait("Salvando…");
  try {
    await imageDB(avatarKey, data || null);
    portrait = data;
  } catch {
    avatarError =
      "Não foi possível salvar. Confira o espaço disponível e tente novamente.";
  } finally {
    avatarBusy = false;
    refreshPortrait(data ? "Foto atualizada." : "Foto removida.");
    $(".portrait-buttons button")?.focus({ preventScroll: true });
  }
}
function removePortrait() {
  if (confirm("Remover a foto de perfil deste navegador?")) storePortrait("");
}
async function choosePortrait(input) {
  const file = input.files[0];
  input.value = "";
  if (!file || avatarBusy) return;
  avatarError = "";
  if (!["image/jpeg", "image/png", "image/webp"].includes(file.type))
    avatarError = "Formato inválido. Selecione JPG, PNG ou WebP.";
  else if (file.size > 15 * 1024 ** 2)
    avatarError = "Foto muito grande. Use uma imagem de até 15 MB.";
  if (avatarError) return refreshPortrait();
  const pageRoot = $(".layout");
  avatarBusy = true;
  refreshPortrait("Preparando imagem…");
  const url = URL.createObjectURL(file);
  try {
    const picture = new Image();
    picture.src = url;
    await picture.decode();
    if (!pageRoot.isConnected) return;
    if (picture.naturalWidth * picture.naturalHeight > 50000000)
      avatarError = "Escolha uma imagem de até 50 megapixels.";
    else cropPortrait(picture);
  } catch {
    avatarError = "Não foi possível abrir a imagem. Tente outra foto.";
  } finally {
    URL.revokeObjectURL(url);
    avatarBusy = false;
    refreshPortrait();
  }
}
function cropPortrait(image) {
  modal(
    "Ajustar foto",
    `<div class="crop">
    <canvas width="512" height="512" tabindex="0" aria-label="Prévia circular. Arraste ou use as setas para ajustar."></canvas>
    <p>Arraste para posicionar ou use as setas do teclado.</p>
    <label>Zoom<input type="range" min="1" max="4" step="0.01" value="1"></label>
    ${pair(btn("Cancelar", "closeModal()"), '<button type="button" class="primary" id="commitPhoto">Salvar foto</button>')}
  </div>`,
  );
  const canvas = $(".crop canvas"),
    ctx = canvas.getContext("2d"),
    slider = $(".crop input");
  let x = 0,
    y = 0,
    drag;
  function draw() {
    const scale =
      (512 * Number(slider.value)) /
      Math.min(image.naturalWidth, image.naturalHeight);
    const w = image.naturalWidth * scale,
      h = image.naturalHeight * scale;
    const limit = (v, size) =>
      Math.max(256 - size / 2, Math.min(size / 2 - 256, v));
    x = limit(x, w);
    y = limit(y, h);
    ctx.fillStyle = "#e7efff";
    ctx.fillRect(0, 0, 512, 512);
    ctx.drawImage(image, 256 - w / 2 + x, 256 - h / 2 + y, w, h);
  }
  slider.oninput = draw;
  canvas.onpointerdown = (e) => {
    canvas.setPointerCapture(e.pointerId);
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY };
  };
  canvas.onlostpointercapture = () => (drag = null);
  canvas.onpointermove = (e) => {
    if (drag?.id !== e.pointerId) return;
    const ratio = 512 / canvas.clientWidth;
    x += (e.clientX - drag.x) * ratio;
    y += (e.clientY - drag.y) * ratio;
    drag.x = e.clientX;
    drag.y = e.clientY;
    draw();
  };
  canvas.onkeydown = (e) => {
    const delta = {
      ArrowLeft: [-12, 0],
      ArrowRight: [12, 0],
      ArrowUp: [0, -12],
      ArrowDown: [0, 12],
    }[e.key];
    if (delta) {
      e.preventDefault();
      x += delta[0];
      y += delta[1];
      draw();
    }
  };
  $("#commitPhoto").onclick = () => {
    const encoded = canvas.toDataURL("image/jpeg", 0.87);
    if (!encoded.startsWith("data:image/jpeg;base64,")) {
      alert("Não foi possível preparar a foto. Tente uma imagem menor.");
      return;
    }
    closeModal();
    storePortrait(encoded);
  };
  draw();
}
// The close event can arrive after another crop was opened in the same dialog.
// Only release the subtree of a closed editor, never the current preview.
dialog.addEventListener("close", () => {
  if (!dialog.open && dialog.querySelector(".crop")) dialog.replaceChildren();
});
