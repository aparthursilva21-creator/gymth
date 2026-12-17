const { chromium } = require("playwright"),
  assert = require("node:assert/strict");
(async () => {
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
    args: ["--no-sandbox"],
  });
  try {
    for (let width of [390, 320, 1360]) {
      const p = await browser.newPage({
        viewport: { width, height: 900 },
        isMobile: width < 600,
        hasTouch: width < 600,
      });
      p.setDefaultTimeout(2400);
      const errors = [];
      p.on("pageerror", (e) => {
        console.log(e.message);
        errors.push(e);
      });
      p.on("dialog", (d) => d.accept());
      const click = (name) =>
          p.getByRole("button", { name, exact: true }).first().click(),
        fill = (key, value) =>
          p
            .locator('[name="' + key + '"]')
            .last()
            .fill(value),
        state = () => p.evaluate(() => JSON.parse(localStorage.gymth_v8));
      const check = async () =>
        assert(
          await p.evaluate(
            () =>
              document.documentElement.scrollWidth <= innerWidth &&
              (!document.querySelector("dialog[open]") ||
                document.querySelector("dialog").scrollWidth <=
                  document.querySelector("dialog").clientWidth + 1),
          ),
        );
      await p.goto(process.env.URL || "http://127.0.0.1:8123/gymth/");
      await p.evaluate(() => navigator.serviceWorker.ready.then(() => true));
      await check();
      await p.screenshot({ path: "/tmp/home" + width + ".png" });
      await click("Próximo mês");
      await p.locator(".cal button").first().click();
      await check();
      await click("Fechar");
      await p.locator(".metric").first().click();
      await fill("value", "70");
      await click("Registrar peso");
      await p.locator(".metric").first().click();
      await click("Editar peso");
      await fill("value", "71");
      await click("Salvar alteração");
      await p.locator(".metric").first().click();
      await fill("value", "72");
      await click("Registrar peso");
      assert.equal((await state()).weights.length, 2);
      await click("Treinos");
      await click("Nova ficha");
      await fill("title", "Teste");
      await click("Adicionar exercício");
      await fill("count", "2");
      await fill("rest", "75");
      await click("Aplicar");
      await click("Salvar ficha");
      await p.getByText("Teste", { exact: true }).first().click();
      await click("Editar ficha");
      await click("Adicionar exercício");
      await p.selectOption("[name=choice]", "3");
      await click("Aplicar");
      await p.locator("summary").last().click();
      await click("Subir");
      await click("Salvar ficha");
      await p.getByText("Teste", { exact: true }).first().click();
      await click("Iniciar treino");
      await check();
      await p.waitForTimeout(250);
      await p.screenshot({ path: "/tmp/train" + width + ".png" });
      await p.getByLabel("kg 1").fill("12.5");
      await p.getByLabel("reps 1").fill("10");
      await click("Série 1");
      await click("+15s");
      await click("Pausar ou continuar");
      assert((await state()).draft.pause > 90000);
      await p.reload();
      await click("Continuar treino");
      await click("Pular");
      await click("Próximo exercício");
      await click("Finalizar treino");
      assert.equal((await state()).log[0].done, 1);
      await click("Fechar");
      await click("Evolução");
      await click("Tudo");
      await check();
      assert((await p.locator(".graph").count()) > 0);
      await click("Hábitos");
      await fill("amount", "3");
      await click("Salvar rotina");
      await click("Registrar dose de hoje");
      await fill("name", "Água");
      await click("Adicionar hábito");
      await p.getByText("Água").click();
      await click("Perfil");
      await click("Aparelhos");
      await click("Cadastrar aparelho");
      await fill("name", "Polia");
      await p.setInputFiles("#panel [type=file]", "media/192.png");
      await p.locator("#panel form button").click();
      await p.waitForSelector(".machine[src]");
      await click("Fechar");
      await p.context().setOffline(true);
      await p.reload();
      await click("Perfil");
      await click("Aparelhos");
      await p.waitForSelector(".machine[src]");
      await click("Fechar");
      await click("Início");
      await p.locator(".metric").first().click();
      await click("Excluir peso");
      assert.equal((await state()).weights.length, 1);
      assert.deepEqual(errors, []);
      console.log("OK", width);
      await p.close();
    }
  } finally {
    await browser.close();
  }
})();
