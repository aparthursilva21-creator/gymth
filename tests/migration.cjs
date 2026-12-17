const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const b = await chromium.launchPersistentContext("", {
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    const p = await b.newPage({
      viewport: { width: 390, height: 840 },
      isMobile: true,
    });
    p.setDefaultTimeout(4000);
    const base = process.env.URL || "http://127.0.0.1:8123/gymth/";
    await p.goto(base);
    await p.evaluate(() => {
      const legacy = {
        weightHistory: [{ timestamp: "2025-08-11T10:00:00Z", value: 67 }],
        creatine: { "Mon Aug 11 2025": true },
        history: [
          {
            date: "11/08/2025",
            title: "Legado",
            sets: [[{ kg: "15", reps: "8", done: true }]],
            done: 1,
            total: 1,
          },
        ],
        customPlans: {
          1: { title: "Personalizada", items: [["Rosca direta", 1, "8"]] },
        },
        draft: {
          day: 1,
          title: "Em curso",
          dateKey: "2025-08-12",
          sets: [[{ kg: "9", reps: "6", done: false }]],
        },
        machines: [{ name: "Real" }],
      };
      for (const [k, v] of Object.entries(legacy))
        localStorage.setItem("gymth_" + k, JSON.stringify(v));
    });
    await p.reload();
    assert(
      await p.evaluate(
        () =>
          db.weights[0].value === 67 &&
          db.log[0].dateKey === "2025-08-11" &&
          db.sheets[0].title === "Personalizada" &&
          db.doses["2025-08-11"] &&
          db.machines[0].name === "Real" &&
          volume(db.log[0]) === 120,
      ),
    );
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).first().click();
    await click("Continuar treino");
    await click("Ampliar posição 1");
    await click("Ver segunda posição →");
    await click("Fechar imagem");
    await click("Série 1");
    await click("Finalizar treino");
    await click("Fechar");
    await p.reload();
    assert(
      await p.evaluate(
        () =>
          db.log.length === 2 &&
          db.log[0].items[0].id === 45 &&
          localStorage.gymth_history &&
          db.draft === null,
      ),
    );
    await click("Treinos");
    await p.selectOption('[name="0"]', "0");
    await click("Salvar semana");
    assert(await p.evaluate(() => db.schedule[0] === 0));
    await click("Meu perfil");
    await p.fill('[name="name"]', "Teste");
    await click("Salvar");
    await p.getByText(/, Teste!/).waitFor();
    const client = await p.context().newCDPSession(p);
    await client.send("Page.enable");
    assert.deepEqual(
      (await client.send("Page.getInstallabilityErrors")).installabilityErrors,
      [],
    );
    assert(
      await p.evaluate(async () => {
        const cache = await caches.open(
          (await caches.keys()).find((n) => n.startsWith("gymth-v8")),
        );
        return (
          catalog.length === 26 &&
          (
            await Promise.all(
              catalog.flatMap((e) =>
                [0, 1].map((j) =>
                  cache.match("media/" + e.id + "-" + j + ".jpg"),
                ),
              ),
            )
          ).every(Boolean)
        );
      }),
    );
    console.log("OK migration, calendar, photos, zoom, profile");
  } finally {
    await b.close();
  }
})();
