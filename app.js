const icon = (n) =>
  `<svg class="ic" aria-hidden="true"><use href="media/icons.svg#${n}"/></svg>`;
const btn = (label, action, cls = "", title = "") =>
  `<button type="button" class="${cls}" onclick="${action}" ${title ? 'aria-label="' + title + '" title="' + title + '"' : ""}>${label}</button>`;
const tool = (n, act, title) => btn(icon(n), act, "tool", title);
const dialog = $("#panel"),
  closeModal = () => dialog.close();
function modal(title, body) {
  dialog.innerHTML = `<header><h2>${esc(title)}</h2>${tool("x", "closeModal()", "Fechar")}</header>${body}`;
  dialog.showModal();
  dialog.scrollTop = 0;
  photos();
}
const field = (label, name, value = "", attr = "required") =>
  `<label>${label}<input name="${name}" value="${esc(value)}" ${attr}></label>`;
const select = (label, name, options, v) =>
  `<label>${label}<select name="${name}">${options.map(([k, t]) => `<option value="${esc(k)}" ${k == v ? "selected" : ""}>${esc(t)}</option>`).join("")}</select></label>`;
const form = (body, fn, label = "Salvar") =>
  `<form onsubmit="event.preventDefault();${fn}(Object.fromEntries(new FormData(this)),this)">${body}<button class="primary">${label}</button></form>`;
const empty = (t) => `<p class="empty">${t}</p>`,
  pair = (a, b) => `<div class="pair">${a + b}</div>`;
const pages = [
  ["house", "Início"],
  ["dumbbell", "Treinos"],
  ["chart-no-axes-combined", "Evolução"],
  ["pill", "Hábitos"],
  ["user-round", "Perfil"],
];
let page = 0,
  selected = today(),
  period = 30,
  filter = 0;
function go(i) {
  document.body.dataset.enter = page === 5 && i === 5 ? "exercise" : "page";
  page = i;
  closeModal();
  render();
  window.scrollTo(0, 0);
  $("main").scrollTop = 0;
  const heading = page === 5 ? $(".movement h2") : $("main h1");
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}
function render() {
  const p = db.profile,
    k = today(),
    h = new Date().getHours();
  const tab = page === 5 ? 1 : page;
  document.body.dataset.page = page;
  $("nav").innerHTML = pages
    .map(([n, t], i) =>
      btn(icon(n) + t, "go(" + i + ")", tab === i ? "on" : ""),
    )
    .join("");
  $("nav .on").setAttribute("aria-current", "page");
  $("#side").innerHTML = btn(icon("book-open") + "Aparelhos", "machines()");
  const avatar = btn(avatarMarkup(), "go(4)", "avatar", "Meu perfil");
  $("main").innerHTML =
    `<div class="mobile-bar"><div class="brand"><img src="icon.svg" alt="">GYMTH</div>${page === 5 ? "<span>Em treino</span>" : ""}${avatar}</div><header class="top"><div><small>${fmt(k, { weekday: "long", day: "numeric", month: "long" })}</small><h1>${page === 0 ? (h < 12 ? "Bom dia" : h < 18 ? "Boa tarde" : "Boa noite") + (p.name ? ", " + esc(p.name.split(" ")[0]) : "") + "!" : pages[page]?.[1] || "Em treino"}</h1></div>${avatar}</header>` +
    [home, training, evolution, habits, profile, execution][page]();
  if (page === 4) refreshPortrait(avatarBusy ? "Carregando…" : "");
  photos();
  paint();
}
function historyList(arr) {
  return (
    arr
      .map((x) =>
        btn(
          `${icon("circle-check")}<span><strong>${esc(x.title)}</strong><small>${fmt(x.dateKey)} · ${x.done}/${x.total} séries${x.minutes != null ? " · " + x.minutes + " min" : ""}</small></span>${icon("chevron-right")}`,
          "summary(" + db.log.indexOf(x) + ")",
          "row",
        ),
      )
      .join("") || empty("Seus treinos salvos aparecerão aqui.")
  );
}
function home() {
  let k = today(),
    p = plan(k),
    d = db.draft,
    w = db.weights.at(-1),
    start = week(k),
    goal = db.schedule.filter((i) => i >= 0).length,
    count = new Set(
      db.log
        .filter((a) => a.dateKey >= start && a.dateKey <= k)
        .map((a) => a.dateKey),
    ).size;
  const hero = `<section class="hero"><small>${icon("dumbbell")}${d ? "Treino em andamento" : logs(k).length ? "Treino registrado" : p ? "Treino de hoje" : "Recuperação"}</small><h2>${esc(d?.title || p?.title || "Dia de descanso")}</h2><p>${d || p ? (d || p).items.length + " exercícios &nbsp; · &nbsp; " + esc(db.profile.duration) : "Confira sua próxima ficha."}</p>${btn(icon("play") + (d ? "Continuar treino" : p && !logs(k).length ? "Iniciar treino" : "Ver treinos"), d ? "go(5)" : p && !logs(k).length ? "start()" : "go(1)", "primary")}</section>`;
  let weights = btn(
    `<span>${icon("scale")}Peso corporal ${icon("arrow-up-right")}</span><b>${(w?.value ?? db.profile.base).toLocaleString("pt-BR")} <em>kg</em></b><small>${w ? fmt(w.when.slice(0, 10)) + " · " + w.when.slice(11) : "Referência · registrar"}</small>${chart(
      db.weights.slice(-15).map((w) => w.value),
      true,
    )}`,
    "weight()",
    "card metric",
  );
  const taken = db.doses[k],
    late = local(new Date()).slice(11) >= db.time;
  let dose = btn(
    `<span>${icon("pill")}Creatina ${icon("arrow-up-right")}</span><b>${taken ? "Tomada" : db.time}</b><small>${taken ? "Amanhã às " + db.time : late ? "Pendente hoje" : "Hoje" + (db.amount ? " · " + db.amount + " g" : "")}</small>`,
    "go(3)",
    "card metric",
  );
  return `<div class="layout home"><div class="stack">${hero}${pair(weights, dose)}<section><header><h2>Atividades recentes</h2>${btn("Ver todas", "allLogs()", "link")}</header>${historyList(db.log.slice(0, 3))}</section></div><div class="stack"><section class="weekly"><header><h2>Meta semanal</h2>${icon("flame")}</header><b class="score">${count} <em>de ${goal} dias</em></b><progress aria-label="Meta semanal" max="${goal || 1}" value="${count}"></progress><div class="week">${Array.from(
    { length: 7 },
    (_, i) => {
      let a = shift(start, i);
      return btn(
        `<span>${days[date(a).getDay()].slice(0, 3)}</span><b>${date(a).getDate()}</b>`,
        `pick('${a}')`,
        logs(a).length ? "done" : k === a ? "active" : "",
        days[date(a).getDay()] +
          ", " +
          fmt(a) +
          (logs(a).length ? ", treino realizado" : k === a ? ", hoje" : ""),
      );
    },
  ).join(
    "",
  )}</div></section><section id="calendar">${calendar()}</section></div></div>`;
}
function allLogs() {
  modal("Histórico de treinos", historyList(db.log));
}
function calendar() {
  const first = selected.slice(0, 8) + "01",
    offset = (date(first).getDay() + 6) % 7;
  let html = `<header>${tool("chevron-left", "month(-1)", "Mês anterior")}<strong>${fmt(first, { month: "long", year: "numeric" })}</strong>${tool("chevron-right", "month(1)", "Próximo mês")}</header><div class="cal">${"STQQSSD"
    .split("")
    .map((t) => "<small>" + t + "</small>")
    .join("")}${"<i></i>".repeat(offset)}`;
  for (let i = 0; i < 31; i++) {
    let k = shift(first, i);
    if (k.slice(0, 7) !== first.slice(0, 7)) break;
    html += btn(
      i + 1,
      `pick('${k}')`,
      (selected === k ? "active " : "") +
        (logs(k).length ? "trained" : plan(k) ? "planned" : ""),
      k,
    );
  }
  const p = plan(selected);
  return (
    html +
    `</div><small class="legend"><i></i> Feito　<i></i> Previsto　○ Descanso</small><hr><header><b>${fmt(selected)} · ${esc(p?.title || "Descanso")}</b>${p ? tool("chevron-right", "detail()", "Ver ficha") : ""}</header>${logs(selected).length ? historyList(logs(selected)) : ""}`
  );
}
function pick(k) {
  selected = k;
  $("#calendar").innerHTML = calendar();
  detail();
}
function detail() {
  const p = plan(selected);
  modal(
    fmt(selected, { day: "numeric", month: "long", year: "numeric" }),
    (logs(selected).length ? historyList(logs(selected)) : "") +
      (p
        ? `<h3>Ficha semanal · ${esc(p.title)}</h3>${items(p)}${selected <= today() ? btn("Iniciar treino", "start(db.schedule[date(selected).getDay()],selected)", "primary") : ""}`
        : empty("Descanso programado.")),
  );
}
function month(n) {
  let d = date(selected.slice(0, 8) + "01");
  d.setMonth(d.getMonth() + n);
  selected = local(d).slice(0, 10);
  $("#calendar").innerHTML = calendar();
}
function chart(values, mini = false) {
  if (values.length < 2)
    return mini
      ? ""
      : empty("Registre pelo menos dois pontos para ver a evolução.");
  let lo = Math.min(...values),
    hi = Math.max(...values),
    points = values.map((v, i) => [
      5 + (390 * i) / (values.length - 1),
      hi === lo ? 54 : 98 - (82 * (v - lo)) / (hi - lo),
    ]);
  return (
    `<svg class="graph" role="img" aria-label="Valores: ${values.join(", ")}" viewBox="0 0 400 110" preserveAspectRatio="none"><polygon points="5,110 ${points.join(" ")} 395,110" fill="#edf5ff"/><polyline points="${points.join(" ")}" fill="none" stroke="#125efa" stroke-width="3"/>${points.map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="4" fill="#125efa"><title>${values[i]}</title></circle>`).join("")}</svg>` +
    (mini
      ? ""
      : `<small>Início ${values[0]} · Último ${values.at(-1)} · Mín. ${lo} · Máx. ${hi}</small>`)
  );
}
function weight(i = -1) {
  let w = db.weights[i],
    now = local(new Date());
  modal(
    "Peso corporal",
    form(
      pair(
        field(
          "Peso (kg)",
          "value",
          w?.value,
          'type="number" min=".1" max="399" step=".1" required',
        ),
        field(
          "Data e hora",
          "when",
          w?.when || now,
          'type="datetime-local" required max="' + now + '"',
        ),
      ) + field("", "idx", i, 'type="hidden"'),
      "saveWeight",
      w ? "Salvar alteração" : "Registrar peso",
    ) +
      chart(db.weights.map((w) => w.value)) +
      db.weights
        .map(
          (x, j) =>
            `<div class="row"><span>${fmt(x.when.slice(0, 10))} · ${x.when.slice(11)}<strong>${x.value} kg</strong></span>${tool("pencil", "weight(" + j + ")", "Editar peso")}${tool("trash-2", "delWeight(" + j + ")", "Excluir peso")}</div>`,
        )
        .reverse()
        .join(""),
  );
}
function saveWeight({ value, when, idx }) {
  db.weights[idx < 0 ? db.weights.length : +idx] = { value: +value, when };
  db.weights.sort((a, b) => a.when.localeCompare(b.when));
  save();
  closeModal();
  render();
}
function delWeight(i) {
  if (confirm("Excluir registro?")) {
    db.weights.splice(i, 1);
    save();
    render();
    weight();
  }
}
