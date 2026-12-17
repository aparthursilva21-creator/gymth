// IDs correspond to the bundled photo pairs, independent of translated labels.
const groups = {
  Costas: "upper-back",
  Bíceps: "biceps",
  Peito: "chest",
  Tríceps: "triceps",
  Quadríceps: "quadriceps",
  Posteriores: "hamstring",
  Panturrilhas: "calves",
  Abdômen: "abs",
  Ombros: "front-deltoids",
  "Ombros posteriores": "back-deltoids",
};
const moves = [
  [871, 0, "Puxe a barra até a parte alta do peito, cotovelos para baixo."],
  [634, 0, "Traga o puxador ao abdômen sem balançar o tronco."],
  [
    490,
    0,
    "Apoie mão e joelho e leve o cotovelo ao quadril. Alterne os lados.",
  ],
  [
    45,
    1,
    "Flexione os cotovelos com a barra, mantendo os braços junto ao tronco.",
  ],
  [311, 1, "Palmas frente a frente, suba os halteres sem impulso."],
  [463, 2, "Ajuste as alças na altura do peito e empurre para a frente."],
  [346, 2, "No banco inclinado, empurre os halteres para cima."],
  [112, 2, "Aproxime as mãos à frente em arco, cotovelos semiflexionados."],
  [838, 3, "Fixe os cotovelos junto ao corpo e estenda os braços para baixo."],
  [
    661,
    3,
    "Com o halter atrás da cabeça, estenda os cotovelos sem arquear a lombar.",
  ],
  [
    419,
    4,
    "Mantenha o quadril apoiado e flexione os joelhos na direção dos pés. Empurre sem travá-los.",
  ],
  [417, 4, "Alinhe os joelhos ao eixo e estenda as pernas sem impulso."],
  [455, 5, "Flexione os joelhos aproximando os calcanhares do quadril."],
  [761, 6, "Eleve os calcanhares mantendo o apoio na frente dos pés."],
  [113, 7, "Ajoelhado, aproxime as costelas da pelve sem puxar com as mãos."],
  [
    546,
    7,
    "Apoie os antebraços e alinhe cabeça, quadril e calcanhares. Sustente sem prender o ar.",
  ],
  [855, 0, "Com as palmas frente a frente, traga o triângulo ao peito."],
  [426, 0, "Com o peito apoiado, puxe as alças levando os cotovelos atrás."],
  [
    804,
    0,
    "Leve a barra em arco até as coxas mantendo os braços quase estendidos.",
  ],
  [465, 1, "Braços apoiados no banco Scott, flexione os cotovelos."],
  [
    343,
    1,
    "Mantenha as costas no encosto inclinado e suba os halteres sem avançar os ombros.",
  ],
  [466, 8, "Empurre as alças acima da cabeça com o tronco apoiado."],
  [674, 8, "Eleve os halteres lateralmente até a linha dos ombros."],
  [601, 9, "Com o peito apoiado, abra os braços até a linha do tronco."],
  [275, 7, "Eleve as pernas sem perder o controle da lombar."],
];
const catalog = Object.values(plans)
  .flatMap((p) => p.items)
  .map(([name, count, target, photoId]) => {
    const [id,g,tip] = moves.find(([key])=>key===photoId);
    return {
      id,
      name,
      count,
      target,
      group: Object.keys(groups)[g],
      tip,

      rest: 90,
      kg: "",
      notes: "",
    };
  });
function demo(e) {
  const ref = catalog.find((x) => x.id === e.id);
  if (!ref) return "<p>Sem demonstração cadastrada para este movimento.</p>";
  const muscle = groups[ref.group],
    body = posteriorData.some((m) => m.muscle === muscle)
      ? posteriorData
      : anteriorData;
  return `<div class="demo">${[0, 1].map((j, i) => `<figure><button type="button" aria-label="Ampliar posição ${i + 1}" onclick="zoom(${e.id},${j})"><img loading="lazy" src="media/${e.id}-${j}.jpg" alt="${ref.name}, posição ${i + 1}"></button><figcaption>${i ? (e.id === 546 ? "Sustente" : "Final") : "Início →"}</figcaption></figure>`).join("")}<svg viewBox="0 0 105 225" aria-label="${ref.group}">${body.map((m) => m.svgPoints.map((p) => `<polygon fill="${m.muscle === muscle ? "#125efa" : "#bbc7d9"}" points="${p}"/>`).join("")).join("")}</svg></div><p><b>${ref.group}</b> · ${ref.tip} ${e.id === 546 ? "" : "Retorne com controle."}</p>`;
}
function zoom(id, j) {
  const el = $("#zoom"),
    ref = catalog.find((e) => e.id === id);
  el.innerHTML = `<header><h2>${ref.name}</h2>${tool("x", "document.querySelector('#zoom').close()", "Fechar imagem")}</header><img class="machine" src="media/${id}-${j}.jpg" alt="${ref.name}"><p>${ref.tip}</p>${btn(j ? "← Ver início" : "Ver segunda posição →", "zoom(" + id + "," + (1 - j) + ")", "primary")}`;
  el.showModal();
}
