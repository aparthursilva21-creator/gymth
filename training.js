let editing, position, ctx;
const details = (e) =>
  `${demo(e)}${e.notes ? "<p>" + esc(e.notes) + "</p>" : ""}${e.machine != null ? machineInfo(db.machines[e.machine]) : ""}`;
function items(p, edit = false) {
  return p.items
    .map(
      (e, i) =>
        `<details><summary><span>${i + 1}. ${esc(e.name)}<small>${e.count} × ${esc(e.target)} · ${esc(e.kg) || "—"} kg · ${e.rest}s</small></span>${icon("chevron-right")}</summary>${details(e)}${edit ? `<div class="actions">${btn("Editar / trocar", "exercise(" + i + ")")}${tool("arrow-up", "move(" + i + ",-1)", "Subir")}${tool("arrow-down", "move(" + i + ",1)", "Descer")}${tool("trash-2", "move(" + i + ",0)", "Remover")}</div>` : ""}</details>`,
    )
    .join("");
}
function training() {
  return `<div class="layout"><section><header><h2>Minhas fichas</h2>${btn(icon("plus") + "Nova ficha", "edit()", "primary")}</header>${db.draft ? btn("Retomar " + esc(db.draft.title), "go(5)", "primary") : ""}${db.sheets.map((p, i) => btn(`<span><strong>${esc(p.title)}</strong><small>${days.filter((_, d) => db.schedule[d] === i).join(", ") || "Livre"} · ${p.items.length} exercícios</small></span>${icon("chevron-right")}`, "sheet(" + i + ")", "row")).join("")}</section><div class="stack"><section>${btn(icon("camera") + " Meus aparelhos", "machines()", "row")}</section><section><h2>Semana</h2>${form(
    days
      .map((_, i) => (i + 1) % 7)
      .map((i) =>
        select(
          days[i],
          i,
          [
            [-1, "Descanso"],
            ...db.sheets.map((p, j) => [j, j + 1 + " · " + p.title]),
          ],
          db.schedule[i],
        ),
      )
      .join(""),
    "schedule",
    "Salvar semana",
  )}</section></div></div>`;
}
function schedule(v) {
  db.schedule = days.map((_, i) => +v[i]);
  save();
  go(0);
}
function sheet(i) {
  let p = db.sheets[i];
  modal(
    p.title,
    pair(
      btn("Editar ficha", "edit(" + i + ")"),
      btn("Iniciar treino", "start(" + i + ")", "primary"),
    ) + items(p),
  );
}
function edit(i = -1) {
  position = i;
  editing = i < 0 ? { title: "", items: [] } : structuredClone(db.sheets[i]);
  editor();
}
function editor() {
  modal(
    "Personalizar ficha",
    field(
      "Nome da ficha",
      "title",
      editing.title,
      'oninput="editing.title=this.value" maxlength="80"',
    ) +
      items(editing, true) +
      btn(icon("plus") + "Adicionar exercício", "exercise()", "row") +
      btn("Salvar ficha", "saveSheet()", "primary"),
  );
}
function saveSheet() {
  if (!editing.title.trim() || !editing.items.length)
    return alert("Informe o nome e adicione exercícios.");
  db.sheets[position < 0 ? db.sheets.length : position] = editing;
  save();
  go(1);
}
function move(i, d) {
  let arr = editing.items;
  if (!d) {
    if (confirm("Remover da ficha?")) arr.splice(i, 1);
  } else if (arr[i + d]) [arr[i], arr[i + d]] = [arr[i + d], arr[i]];
  editor();
}
function exercise(i = -1, option = null) {
  const e =
    option === null
      ? editing.items[i] || catalog[0]
      : catalog[option] || {
          name: "",
          count: 3,
          target: "8–12",
          rest: 90,
          group: "Outros",
        };
  const j = catalog.findIndex((a) => a.name === e.name && a.id === e.id);
  modal(
    "Exercício",
    form(
      select(
        "Movimento",
        "choice",
        [...catalog.map((x, k) => [k, x.name]), [-1, "Personalizado"]],
        j,
      ).replace("<select", `<select onchange="exercise(${i},this.value)"`) +
        (j < 0
          ? field("Nome", "name", e.name) +
            field("Grupo muscular", "group", e.group)
          : demo(e)) +
        pair(
          field(
            "Séries",
            "count",
            e.count,
            'type="number" min="1" max="40" required',
          ),
          field("Reps ou tempo", "target", e.target),
        ) +
        pair(
          field("Carga (kg)", "kg", e.kg, 'type="number" min="0" step="any"'),
          field(
            "Descanso (s)",
            "rest",
            e.rest,
            'type="number" min="0" max="1800" required',
          ),
        ) +
        select(
          "Aparelho",
          "machine",
          [["", "Nenhum"], ...db.machines.map((m, k) => [String(k), m.name])],
          String(e.machine ?? ""),
        ) +
        field("Observações", "notes", e.notes, "") +
        field("", "idx", i, 'type="hidden"'),
      "applyExercise",
      "Aplicar",
    ) + btn("Voltar à ficha", "editor()", "link"),
  );
}
function applyExercise({
  idx,
  choice,
  count,
  target,
  rest,
  kg,
  notes,
  machine,
  name,
  group,
}) {
  editing.items[idx < 0 ? editing.items.length : +idx] = {
    ...(catalog[choice] || { name, group }),
    count: +count,
    target,
    rest: +rest,
    kg,
    notes,
    machine: machine === "" ? null : +machine,
  };
  editor();
}
function start(i = db.schedule[date(today()).getDay()], k = today()) {
  if (db.draft) {
    if (confirm("Há um treino em andamento. Retomar?")) go(5);
    return;
  }
  const p = structuredClone(db.sheets[i]);
  db.draft = {
    ...p,
    dateKey: k,
    index: 0,
    started: Date.now(),
    sets: p.items.map((e) =>
      Array.from({ length: e.count }, () => ({
        kg: e.kg || "",
        reps: "",
        done: false,
      })),
    ),
  };
  save();
  go(5);
}
const setText = (x, i) =>
  x.sets[i]
    .filter((s) => s.done)
    .map(
      (s) =>
        (s.kg || "—") +
        " kg × " +
        (s.reps || "—") +
        (x.items?.[i]?.id === 546 ? " s" : ""),
    )
    .join(" · ");
function execution() {
  const d = db.draft,
    i = d.index,
    e = d.items[i],
    a = d.sets.flat();
  const prev = previous(e.name, d.dateKey);
  const timed = e.id === 546 || /\d\s*s$/.test(e.target);
  const count = a.filter((s) => s.done).length;
  const arrow = (direction, label, disabled) =>
    `<button type="button" class="tool" aria-label="${label}" onclick="step(${direction})" ${disabled ? "disabled" : ""}>${icon(direction < 0 ? "chevron-left" : "chevron-right")}</button>`;
  return `<div class="layout workout">
  <section class="movement">
    <header class="sequence">
      ${arrow(-1, "Anterior", i === 0)}
      <div><b>Exercício ${i + 1} de ${d.items.length}</b><span id="progressCount">${count}/${a.length} séries</span>
        <div class="track" role="progressbar" aria-label="Séries do treino" aria-valuemin="0" aria-valuemax="${a.length}" aria-valuenow="${count}"><i style="width:${(100 * count) / a.length}%"></i></div>
      </div>
      ${arrow(1, "Próximo", i === d.items.length - 1)}
    </header>
    <h2 tabindex="-1">${esc(e.name)}</h2>
    ${details(e)}
    <div class="targets">
      <div><small>Séries</small><b>${e.count}</b></div>
      <div><small>${timed ? "Duração" : "Repetições"}</small><b>${esc(e.target)}</b></div>
      <div><small>Descanso</small><b>${e.rest} s</b></div>
    </div>
    <div class="last-set">${icon("history")}<span>Último treino · ${prev ? esc(setText(prev.x, prev.i)) : "Sem registro"}</span></div>
    <div class="series">
      <b>Série</b><b>Carga (kg)</b><b>${timed ? "Segundos" : "Reps"}</b><b>Feita</b>
      ${d.sets[i]
        .map(
          (s, j) => `<b>${pad(j + 1)}</b>
      ${["kg", "reps"].map((key) => `<input data-series="${j}" type="number" placeholder="–" min="0" step="${key === "kg" ? "any" : 1}" inputmode="${key === "kg" ? "decimal" : "numeric"}" aria-label="${timed && key === "reps" ? "segundos" : key} ${j + 1}" value="${esc(s[key])}" ${s.done ? "disabled" : ""} oninput="changeSet(${j},'${key}',this)">`).join("")}
      <button type="button" aria-label="Série ${j + 1}" aria-pressed="${s.done}" class="${s.done ? "done" : ""}" onclick="toggleSet(${j})">${icon("check")}</button>`,
        )
        .join("")}
    </div>
    <div id="completed" role="status">${d.sets[i].every((s) => s.done) ? "Exercício concluído" : ""}</div>
    ${i < d.items.length - 1 ? btn("Próximo exercício" + icon("chevron-right"), "step(1)", "primary") : btn("Finalizar treino", "finish()", "primary")}
  </section>
  <section class="queue">
    <h2>${esc(d.title)}</h2>
    <p id="workStats">${count} de ${a.length} séries · ${volume(d)} kg de volume</p>
    ${d.items.map((x, j) => `<button class="row ${j === i ? "current" : ""}" onclick="jump(${j})" ${j === i ? 'aria-current="step"' : ""}><span>${pad(j + 1)}</span><strong>${esc(x.name)}</strong><small>${d.sets[j].filter((s) => s.done).length}/${d.sets[j].length}</small></button>`).join("")}
    ${btn("Finalizar e salvar", "finish()", "primary")}
    ${btn("Sair e continuar depois", "go(0)", "link")}${btn("Descartar", "discard()", "link")}
  </section></div>`;
}
// Preserve focus, scroll, and the already decoded demonstration between sets.
function updateSeries(d, j) {
  const sets = d.sets[d.index],
    done = sets[j].done;
  const button = document.querySelectorAll(".series button")[j];
  button.classList.toggle("done", done);
  button.setAttribute("aria-pressed", done);
  document
    .querySelectorAll(`.series input[data-series="${j}"]`)
    .forEach((input) => (input.disabled = done));
  const all = d.sets.flat(),
    count = all.filter((s) => s.done).length;
  $(".track i").style.width = (count / all.length) * 100 + "%";
  $(".track").setAttribute("aria-valuenow", count);
  $("#progressCount").textContent = count + "/" + all.length + " séries";
  $("#workStats").textContent =
    count + " de " + all.length + " séries · " + volume(d) + " kg de volume";
  $(".queue .current small").textContent =
    sets.filter((s) => s.done).length + "/" + sets.length;
  const complete = sets.every((s) => s.done);
  $("#completed").textContent = complete ? "Exercício concluído" : "";
  if (done && !matchMedia("(prefers-reduced-motion: reduce)").matches)
    navigator.vibrate?.(complete ? [18, 50, 18] : 14);
  paint();
  if (done) button.scrollIntoView({ block: "nearest" });
}
function jump(j) {
  db.draft.index = j;
  save();
  go(5);
}
function step(n) {
  let d = db.draft;
  if (d.items[d.index + n]) jump(d.index + n);
}
function changeSet(j, key, input) {
  let d = db.draft;
  d.sets[d.index][j][key] = input.validity.valid ? input.value : "";
  save();
}
function toggleSet(j) {
  const d = db.draft,
    e = d.items[d.index],
    s = d.sets[d.index][j];
  if (
    !s.done &&
    !document.querySelectorAll(".series input")[j * 2].reportValidity()
  )
    return;
  if (!s.done && !(+s.reps > 0))
    return alert("Informe as repetições ou segundos.");
  s.done = !s.done;
  d.end = s.done && e.rest ? Date.now() + e.rest * 1000 : 0;
  d.length = e.rest;
  d.pause = 0;
  save();
  updateSeries(d, j);
}
function rest(action) {
  let d = db.draft;
  if (action === 0) d.end = d.pause = 0;
  if (action === 1) {
    if (d.pause) {
      d.end = Date.now() + d.pause;
      d.pause = 0;
    } else {
      d.pause = Math.max(1, d.end - Date.now());
      d.end = 0;
    }
  }
  if (action === 2) {
    if (d.pause) d.pause += 15000;
    else d.end += 15000;
    d.length += 15;
  }
  save();
  paint();
}
function sound() {
  db.sound = !db.sound;
  save();
  if (db.sound) beep();
  paint();
}
function beep() {
  try {
    ctx ??= new AudioContext();
    ctx.resume();
    let o = ctx.createOscillator(),
      g = ctx.createGain();
    g.gain.value = 0.09;
    o.connect(g).connect(ctx.destination);
    o.start();
    o.stop(ctx.currentTime + 0.3);
  } catch {
    alert("Som indisponível");
  }
}
function paint() {
  const t = $("#timer"),
    d = db.draft;
  if (!d?.end && !d?.pause) {
    t.replaceChildren();
    return;
  }
  let n = Math.ceil((d.pause || d.end - Date.now()) / 1000);
  if (n <= 0) {
    d.end = 0;
    save();
    if (db.sound) beep();
    t.replaceChildren();
    return;
  }
  // Keep timer buttons mounted while the countdown ticks.
  const markup = `<b role="timer" aria-label="Descanso"></b>${tool(d.pause ? "play" : "pause", "rest(1)", "Pausar ou continuar")}${btn("+15s", "rest(2)")}${btn("Pular", "rest(0)")}${btn(db.sound ? "Com som" : "Sem som", "sound()")}`;
  if (t.dataset.last !== markup || !t.children.length) {
    t.innerHTML = markup;
    t.dataset.last = markup;
  }
  t.firstElementChild.style.setProperty(
    "--progress",
    (100 * n) / d.length + "%",
  );
  t.firstElementChild.textContent = pad(Math.floor(n / 60)) + ":" + pad(n % 60);
}
function discard() {
  if (confirm("Descartar treino em andamento?")) {
    db.draft = null;
    save();
    go(0);
  }
}
function finish() {
  let d = db.draft,
    a = d.sets.flat();
  d.done = a.filter((s) => s.done).length;
  d.total = a.length;
  if (!d.done) return alert("Conclua uma série primeiro.");
  if (d.done < a.length && !confirm("Salvar treino parcial?")) return;
  if (d.started) d.minutes = Math.ceil((Date.now() - d.started) / 60000);
  db.log.unshift(d);
  db.log.sort((a, b) => b.dateKey.localeCompare(a.dateKey));
  db.draft = null;
  save();
  go(0);
  summary(db.log.indexOf(d));
}
function summary(i) {
  const x = db.log[i];
  modal(
    x.title,
    `<p>${fmt(x.dateKey)} · ${x.minutes ?? "—"} min · ${x.done}/${x.total} séries · ${volume(x)} kg de volume</p>` +
      x.sets
        .map((a, j) => {
          const e = x.items?.[j],
            p = e && previous(e.name, x.dateKey, x),
            delta = p && round(volume(x, j) - volume(p.x, p.i));
          return a.some((s) => s.done)
            ? `<hr><strong>${esc(e?.name || "Exercício antigo " + (j + 1))}</strong><p>${esc(setText(x, j))}</p><small>${p ? "Volume vs. anterior: " + (delta > 0 ? "+" : "") + delta + " kg" : ""}</small>`
            : "";
        })
        .join(""),
  );
}
