function evolution() {
  const since = shift(today(), 1 - period),
    arr = db.log.filter((x) => !period || x.dateKey >= since).reverse(),
    weights = db.weights.filter((x) => !period || x.when.slice(0, 10) >= since);
  const byGroup = new Map(),
    byName = new Map(),
    weeks = new Map();
  for (let x of arr) {
    let k = week(x.dateKey);
    if (!weeks.has(k)) weeks.set(k, new Set());
    weeks.get(k).add(x.dateKey);
    x.items?.forEach((e, i) => {
      let a = x.sets[i].filter((s) => s.done);
      if (!a.length) return;
      if (!byGroup.has(e.group)) byGroup.set(e.group, []);
      byGroup.get(e.group).push({ k: x.dateKey, n: a.length });
      if (!byName.has(e.name)) byName.set(e.name, []);
      byName
        .get(e.name)
        .push({ x, i, max: Math.max(...a.map((s) => +s.kg || 0)) });
    });
  }
  const names = [...byName.keys()],
    list = byName.get(names[filter]) || [],
    loads = list.map((o) => o.max);
  const timeline = (entries, unit) =>
    entries.length
      ? chart(entries.map((o) => o.n)) +
        entries
          .slice()
          .reverse()
          .map((o) => `<div class="row">${fmt(o.k)}<b>${o.n} ${unit}</b></div>`)
          .join("")
      : empty("Sem dados neste período.");
  return `<div class="actions">${[7, 30, 90, 0].map((n) => btn(n ? n + " dias" : "Tudo", "period=" + n + ";filter=0;render()", period === n ? "primary" : "")).join("")}</div><div class="layout"><div class="stack"><section><header><h2>Peso · kg</h2>${tool("plus", "weight()", "Registrar peso")}</header>${chart(weights.map((w) => w.value))}${weights.length ? "<p>" + fmt(weights[0].when.slice(0, 10)) + " → " + fmt(weights.at(-1).when.slice(0, 10)) + " · " + round(weights.at(-1).value - weights[0].value) + " kg</p>" : ""}</section>
 <section><h2>Carga por exercício</h2>${
   list.length
     ? select(
         "Exercício",
         "filter",
         names.map((n, i) => [i, n]),
         filter,
       ).replace("<select", '<select onchange="filter=+this.value;render()"') +
       "<h3>Recorde no período · " +
       Math.max(...loads) +
       " kg</h3>" +
       chart(loads) +
       list
         .reverse()
         .map(
           ({ x, i }) =>
             "<p>" + fmt(x.dateKey) + " · " + esc(setText(x, i)) + "</p>",
         )
         .join("")
     : empty("Sem séries identificadas.")
 }</section>
 <section><h2>Volume por sessão</h2><p>Carga externa × repetições</p>${timeline(
   arr.map((x) => ({ k: x.dateKey, n: volume(x) })),
   "kg",
 )}</section></div>
 <div class="stack"><section><h2>Frequência semanal</h2>${timeline(
   [...weeks].map(([k, v]) => ({ k, n: v.size })),
   "dias",
 )}</section><section><h2>Grupos musculares</h2>${
   [...byGroup]
     .map(
       ([g, a]) =>
         `<details><summary>${esc(g)} · ${a.reduce((t, x) => t + x.n, 0)} séries</summary>${timeline(
           [...new Set(a.map((o) => o.k))].map((k) => ({
             k,
             n: a.filter((x) => x.k === k).reduce((t, x) => t + x.n, 0),
           })),
           "séries",
         )}</details>`,
     )
     .join("") || empty("Nenhuma série identificada.")
 }</section><section><h2>Treinos · ${arr.length}</h2>${historyList(arr.reverse())}</section></div></div>`;
}
function profile() {
  const p = db.profile;
  return `<div class="layout"><section>${portraitControls()}<h2>Meu objetivo</h2>${form(field("Nome", "name", p.name, 'maxlength="45"') + field("Altura (cm)", "height", p.height, "required type=number min=1") + pair(field("Referência (kg)", "base", p.base, "required type=number min=1 step=any"), field("Máximo anterior (kg)", "peak", p.peak, "required type=number min=1 step=any")) + field("Objetivo", "goal", p.goal) + field("Prioridades", "priority", p.priority) + field("Ponto forte", "strong", p.strong) + field("Duração desejada", "duration", p.duration), "saveProfile")}</section><section><h2>Biblioteca e dados</h2>${btn(icon("camera") + "Aparelhos", "machines()", "row")}${btn(icon("download") + "Exportar dados e fotos", "backup()", "row")}<p>Dados locais neste navegador, sem sincronização. Exporte antes de limpar os dados ou trocar de aparelho.</p><p>No Safari do iPhone, use Compartilhar → Adicionar à Tela de Início. Confira os registros ao abrir no novo modo.</p></section></div>`;
}
function saveProfile(v) {
  db.profile = v;
  save();
  go(0);
}
function habits() {
  let k = today();
  return `<div class="layout"><section><h2>Creatina</h2>${form(pair(field("Quantidade (g)", "amount", db.amount, 'required type="number" step="any" min=".01"'), field("Horário", "time", db.time, "required type=time")), "saveDose", "Salvar rotina")}${btn(db.doses[k] ? "Desfazer dose de hoje" : "Registrar dose de hoje", "take()", "row")}${btn(icon("bell") + (db.notify ? "Desativar lembrete" : "Ativar lembrete"), "notify()", "row")}<p>Lembrete com o app aberto e ativo. No iPhone, instale na Tela de Início e permita notificações. Não há envio em segundo plano.</p><h3>Consumo</h3>${
    Object.entries(db.doses)
      .sort()
      .reverse()
      .map(
        ([day, d]) =>
          `<p>${fmt(day)} · ${d.time} ${d.amount ? d.amount + " g" : "Registrado"}</p>`,
      )
      .join("") || empty("Sem registros.")
  }</section>
 <section><h2>Hábitos</h2>${db.habits.map((h, i) => btn(`${icon(h.dates.includes(k) ? "circle-check" : "check")}<span>${esc(h.name)}<small>${h.dates.filter((x) => x >= shift(k, -6)).length}/7 dias · ${h.dates.includes(k) ? "Feito hoje" : "Marcar hoje"}</small></span>`, "habit(" + i + ")", "row")).join("")}${form(field("Novo hábito", "name"), "addHabit", "Adicionar hábito")}</section></div>`;
}
function addHabit({ name }) {
  db.habits.push({ name, dates: [] });
  save();
  render();
}
function habit(i) {
  let h = db.habits[i],
    k = today();
  h.dates = h.dates.includes(k)
    ? h.dates.filter((x) => x !== k)
    : [...h.dates, k];
  save();
  render();
}
function saveDose({ amount, time }) {
  Object.assign(db, { amount, time });
  save();
  render();
  alert("Rotina salva.");
}
function take() {
  let k = today();
  if (db.doses[k]) delete db.doses[k];
  else if (db.amount)
    db.doses[k] = { amount: db.amount, time: local(new Date()).slice(11) };
  else return alert("Salve a quantidade primeiro.");
  save();
  render();
}
async function notify() {
  if (db.notify) db.notify = false;
  else if (
    "Notification" in window &&
    (await Notification.requestPermission()) === "granted"
  )
    db.notify = true;
  else return alert("Notificações indisponíveis ou sem permissão.");
  save();
  render();
}
let day = today();
async function clock() {
  paint();
  if (day !== today()) {
    day = today();
    selected = day;
    if (page === 0 || page === 3) render();
  }
  if (
    !db.notify ||
    db.doses[day] ||
    db.sent === day ||
    local(new Date()).slice(11) !== db.time
  )
    return;
  db.sent = day;
  save();
  try {
    const reg = await navigator.serviceWorker.ready;
    await reg.showNotification("Hora da creatina", {
      body: "Registre sua dose no GYMTH.",
      icon: "media/192.png",
    });
  } catch {
    alert("Hora da creatina");
  }
}
function imageDB(key, value) {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open("gymthPhotos", 1);
    req.onupgradeneeded = () => req.result.createObjectStore("photos");
    req.onerror = reject;
    req.onsuccess = () => {
      const t = req.result.transaction(
          "photos",
          value === undefined ? "readonly" : "readwrite",
        ),
        s = t.objectStore("photos"),
        r =
          value === undefined
            ? s.get(key)
            : value === null
              ? s.delete(key)
              : s.put(value, key);
      t.oncomplete = () => {
        resolve(r.result);
        req.result.close();
      };
      t.onabort = () => {
        req.result.close();
        reject(t.error);
      };
    };
  });
}
async function photo(m) {
  return m.key
    ? imageDB(m.key)
    : m.legacy != null
      ? read("machines", [])[m.legacy]?.photo
      : null;
}
function photos() {
  document.querySelectorAll("[data-photo]").forEach(async (img) => {
    try {
      let src = await photo(db.machines[img.dataset.photo]);
      if (src?.startsWith("data:image/")) img.src = src;
    } catch {
      img.alt = "Foto inacessível";
    }
  });
}
function machineInfo(m) {
  if (!m) return "";
  return `<h3>${esc(m.name)}</h3>${m.key || m.legacy != null ? `<img class="machine" alt="Foto do aparelho" data-photo="${db.machines.indexOf(m)}">` : "<p>Sem fotografia cadastrada</p>"}${[
    ["Grupo", "group"],
    ["Ajustes", "adjust"],
    ["Uso", "use"],
    ["Exercícios", "moves"],
    ["Cuidados", "care"],
  ]
    .map(([l, k]) => (m[k] ? "<p>" + l + " · " + esc(m[k]) + "</p>" : ""))
    .join("")}`;
}
function machines() {
  modal(
    "Aparelhos",
    btn(icon("plus") + "Cadastrar aparelho", "machine()", "primary") +
      db.machines
        .map(
          (m, i) =>
            "<hr>" + machineInfo(m) + btn("Editar", "machine(" + i + ")"),
        )
        .join(""),
  );
}
function machine(i = -1) {
  const m = db.machines[i] || {};
  modal(
    "Aparelho",
    form(
      field("Nome", "name", m.name) +
        field("Grupo muscular", "group", m.group, "") +
        field("Ajustes", "adjust", m.adjust, "") +
        field("Uso", "use", m.use, "") +
        field("Exercícios possíveis", "moves", m.moves, "") +
        field("Cuidados", "care", m.care, "") +
        field("Foto", "file", "", 'type=file accept="image/*"') +
        field("", "idx", i, "type=hidden"),
      "saveMachine",
    ),
  );
}
async function saveMachine({ file, idx, ...m }, formEl) {
  const i = idx < 0 ? db.machines.length : +idx;
  formEl.querySelector("button").disabled = true;
  try {
    if (file.size) {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      await img.decode();
      URL.revokeObjectURL(img.src);
      const c = document.createElement("canvas"),
        s = Math.min(1, 1200 / Math.max(img.width, img.height));
      c.width = img.width * s;
      c.height = img.height * s;
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height);
      m.key = db.machines[i]?.key || crypto.randomUUID();
      await imageDB(m.key, c.toDataURL("image/jpeg", 0.8));
    }
    db.machines[i] = { ...db.machines[i], ...m };
    save();
    machines();
  } catch {
    formEl.querySelector("button").disabled = false;
    alert("Confira a imagem e o espaço disponível.");
  }
}
async function backup() {
  try {
    let machines = await Promise.all(
      db.machines.map(async (m) => ({ ...m, photo: await photo(m) })),
    );
    const a = document.createElement("a");
    a.href = URL.createObjectURL(
      new Blob(
        [JSON.stringify({ ...db, machines, avatar: await imageDB(avatarKey) })],
        {
          type: "application/json",
        },
      ),
    );
    a.download = "gymth-" + today() + ".json";
    a.click();
    setTimeout(() => URL.revokeObjectURL(a.href), 5000);
  } catch {
    alert("Falha ao exportar fotos.");
  }
}
if ("serviceWorker" in navigator)
  navigator.serviceWorker
    .register("./sw.js")
    .catch(() => alert("Modo offline indisponível."));
render();
restorePortrait();
setInterval(clock, 1000);
