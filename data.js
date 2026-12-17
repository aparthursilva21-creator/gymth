const $ = (s) => document.querySelector(s),
  esc = (v) =>
    String(v ?? "")
      .replaceAll("&", "&amp;")
      .replaceAll("<", "&lt;")
      .replaceAll('"', "&quot;")
      .replaceAll(">", "&gt;");
const days = [
  "Domingo",
  "Segunda",
  "Terça",
  "Quarta",
  "Quinta",
  "Sexta",
  "Sábado",
];
const pad = (n) => String(n).padStart(2, "0"),
  local = (d) =>
    new Date(d - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16),
  today = () => local(new Date()).slice(0, 10),
  date = (k) => new Date(k + "T12:00"),
  shift = (k, n) => {
    let d = date(k);
    d.setDate(d.getDate() + n);
    return local(d).slice(0, 10);
  },
  fmt = (k, opts = { day: "numeric", month: "short" }) =>
    date(k).toLocaleDateString("pt-BR", opts),
  week = (k) => shift(k, -((date(k).getDay() + 6) % 7)),
  round = (n) => +n.toFixed(2);
function read(k, d) {
  return JSON.parse(localStorage.getItem("gymth_" + k)) ?? d;
}
function legacyExercise([name, count, target]) {
  return {
    ...(catalog.find((e) => e.name === name) || {
      group: "Outros",
      rest: 90,
      kg: "",
      notes: "",
    }),
    name,
    count: +count,
    target,
  };
}
function load() {
  if (read("v8", null)) return read("v8");
  const custom = read("customPlans", {}),
    sheets = Object.keys(plans).map((i) => {
      const p = custom[i] || plans[i];
      return { title: p.title, items: p.items.map(legacyExercise) };
    });
  const old = read("draft", null),
    rem = read("creatineReminder", null);
  const log = read("history", []).map((x) => ({
    ...x,
    dateKey: x.dateKey || x.date.split("/").reverse().join("-"),
  }));
  const doses = {};
  for (const [k, v] of Object.entries(read("creatine", {})))
    if (v) doses[local(new Date(k)).slice(0, 10)] = { amount: "", time: "" };
  return {
    profile: {
      name: "",
      height: 175,
      base: read("weight", 69),
      peak: 74,
      goal: "Ganhar massa com definição",
      priority: "Bíceps, costas e abdômen",
      strong: "Peito",
      duration: "60–90 min",
    },
    sheets,
    schedule: [-1, 0, 1, 2, 3, 4, -1],
    log,
    weights: read("weightHistory", []).map((w) => ({
      value: +w.value,
      when: w.timestamp
        ? local(new Date(w.timestamp))
        : w.date.split("/").reverse().join("-") + "T" + (w.time || "00:00"),
    })),
    machines: read("machines", []).map(({ name }, i) => ({ name, legacy: i })),
    doses,
    amount: "",
    time: rem?.time || "09:00",
    notify: !!rem,
    habits: [],
    draft: old
      ? {
          ...old,
          items: old.sets.map(
            (a, i) =>
              sheets[old.day - 1]?.items[i] ||
              legacyExercise(["Exercício " + (i + 1), a.length, ""]),
          ),
          index: 0,
        }
      : null,
  };
}
let db;
try {
  db = load();
} catch (err) {
  $("main").textContent =
    "Falha ao ler os dados locais. Preserve o armazenamento e confira as permissões do navegador.";
  throw err;
}
function save() {
  try {
    localStorage.setItem("gymth_v8", JSON.stringify(db));
  } catch (err) {
    alert("Não foi possível salvar. Verifique o espaço e as permissões.");
    location.reload();
    throw err;
  }
}
const plan = (k) => db.sheets[db.schedule[date(k).getDay()]],
  logs = (k) => db.log.filter((x) => x.dateKey === k);
function volume(x, i) {
  return round(
    x.sets.reduce((total, series, j) => {
      if ((i != null && i !== j) || x.items?.[j]?.id === 546) return total;
      return (
        total +
        series.reduce(
          (t, s) => t + (s.done ? Number(s.kg || 0) * Number(s.reps || 0) : 0),
          0,
        )
      );
    }, 0),
  );
}
function previous(name, before, ignore) {
  for (const x of db.log.slice(ignore ? db.log.indexOf(ignore) + 1 : 0)) {
    if (x.dateKey > before) continue;
    const i = x.items?.findIndex((e) => e.name === name);
    if (i >= 0 && x.sets[i].some((s) => s.done)) return { x, i };
  }
}
