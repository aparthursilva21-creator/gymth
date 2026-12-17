// Run from repo root. Use ENGINE=webkit or ENGINE=chromium for a single browser.
const pw = require("playwright"),
  assert = require("node:assert/strict"),
  fs = require("node:fs");
const base = process.env.URL || "http://127.0.0.1:8123/gymth/";
const shots = process.env.SHOTS;
if (shots) fs.mkdirSync(shots, { recursive: true });
async function checkPage(p) {
  const problem = await p.evaluate(() => {
    const main = document.querySelector("main");
    const rect = (el) => el.getBoundingClientRect();
    if (
      document.documentElement.scrollWidth > innerWidth ||
      main.scrollWidth > main.clientWidth
    )
      return "page overflow";
    for (const el of document.querySelectorAll(
      ".demo img,.muscle-map,.series input,.series button,.movement,.portrait,.avatar,nav button,#timer button,dialog[open] canvas",
    )) {
      let r = rect(el);
      if (!r.width) continue;
      let parent = el.closest(".demo,.series,nav,#timer,dialog[open]") || main;
      const bounds = rect(parent);
      if (r.left < bounds.left - 1 || r.right > bounds.right + 1)
        return el.tagName + " " + el.className + " out of bounds";
      if (el.matches("input,button") && r.height < 43.9)
        return "small touch target";
      if (el.matches(".muscle-map") && (r.height > 91 || r.width > 43))
        return "oversized diagram";
      if (el.matches(".series button") && r.width < 44)
        return "narrow completion button";
    }
    if (innerWidth <= 780) {
      const available =
        main.clientWidth -
        parseFloat(getComputedStyle(main).paddingLeft) -
        parseFloat(getComputedStyle(main).paddingRight);
      for (const block of document.querySelectorAll(
        "main .layout section, .home .pair",
      )) {
        if (Math.abs(rect(block).width - available) > 1)
          return "card not filling main: " + block.outerHTML.slice(0, 80);
      }
      const panel = document.querySelector("dialog[open]");
      if (
        panel &&
        (Math.abs(rect(panel).width - innerWidth) > 1 ||
          Math.abs(rect(panel).height - innerHeight) > 1 ||
          panel.scrollWidth > panel.clientWidth + 1)
      )
        return "dialog size";
      const timer = document.querySelector("#timer");
      const nav = rect(document.querySelector("nav"));
      if (rect(main).bottom > nav.top + 1 || nav.bottom > innerHeight + 1)
        return "nav overlap";
      if (
        timer.children.length &&
        (rect(timer).top < rect(main).bottom - 1 ||
          rect(timer).bottom > nav.top + 1)
      )
        return "timer overlap";
      const card = document.querySelector(".movement");
      if (card && rect(card).width < innerWidth - 32) return "narrow card";
    }
  });
  assert.equal(problem, undefined, problem);
}
async function exerciseTest(browser, engine, width, height) {
  const mobile = width < 1000;
  const p = await browser.newPage({
    viewport: { width, height },
    hasTouch: mobile,
    isMobile: mobile,
    deviceScaleFactor: 1,
    ...(mobile
      ? {
          userAgent:
            pw.devices[engine === "webkit" ? "iPhone 13" : "Pixel 5"].userAgent,
        }
      : {}),
  });
  const errors = [];
  p.setDefaultTimeout(9000);
  p.on("pageerror", (e) => errors.push(e.message));
  p.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  p.on("dialog", (d) => d.accept());
  const click = async (name) => {
    const button = p.getByRole("button", { name, exact: true }).first();
    await (mobile ? button.tap() : button.click());
  };
  const shot = async (name) => {
    if (!shots) return;
    await p.waitForFunction(() =>
      document.getAnimations().every((a) => a.playState !== "running"),
    );
    await p.screenshot({
      path: shots + "/" + name + ".png",
      animations: "disabled",
    });
  };
  try {
    await p.goto(base);
    await p.waitForSelector(".hero");
    await checkPage(p);
    if (width <= 780) {
      await p.locator(".week button").first().tap();
      await checkPage(p);
      await click("Fechar");
      await p.locator(".metric").first().tap();
      await checkPage(p);
      await click("Fechar");
    }
    await p.evaluate(() => start(3));
    for (const [index, label] of [
      [0, "puxada"],
      [2, "pullover"],
      [4, "rosca"],
    ]) {
      await p.evaluate((i) => jump(i), index);
      await p.waitForFunction(() =>
        [...document.querySelectorAll(".demo img")].every(
          (img) => img.naturalWidth > 0,
        ),
      );
      await checkPage(p);
      if (engine === "webkit" && width === 390) await shot(label);
      if (width === 1440 && index === 2 && engine === "chromium")
        await shot("desktop");
    }
    await p.getByLabel("kg 1").fill("9.5");
    await p.getByLabel("reps 1").fill("10");
    await click("Série 1");
    await checkPage(p);
    assert.equal(await p.getAttribute(".track", "aria-valuenow"), "1");
    assert.equal(
      await p.getAttribute(".series button", "aria-pressed"),
      "true",
    );
    await click("Pular");
    await p.getByLabel("reps 2").fill("9");
    await click("Série 2");
    await p.waitForSelector("#completed:not(:empty)");
    await checkPage(p);
    if (width === 390 && engine === "webkit") await shot("descanso");
    await click("Pular");
    await p.emulateMedia({ reducedMotion: "reduce" });
    await click("Anterior");
    assert(await p.evaluate(() => document.getAnimations().length === 0));
    for (const tab of ["Início", "Treinos", "Evolução", "Hábitos", "Perfil"]) {
      await click(tab);
      await checkPage(p);
    }
    if ([390, 1440].includes(width)) {
      await p.fill("[name=name]", "Exemplo");
      const file = async (data) => p.setInputFiles("#photoFile", data);
      await file({
        name: "bad.svg",
        mimeType: "image/svg+xml",
        buffer: Buffer.from("<svg/>"),
      });
      await p.locator("#avatarStatus.error").waitFor();
      await file({
        name: "invalid.png",
        mimeType: "image/png",
        buffer: Buffer.from("invalid"),
      });
      await p.getByText(/Não foi possível abrir/).waitFor();
      await p.evaluate(() => {
        const f = new File([new Uint8Array(16 * 1024 * 1024)], "large.jpg", {
          type: "image/jpeg",
        });
        return choosePortrait({ files: [f] });
      });
      await p.getByText(/Foto muito grande/).waitFor();
      await file("media/hero.jpg");
      await p.waitForSelector(".crop canvas");
      await checkPage(p);
      await click("Cancelar");
      assert.equal(await p.locator(".portrait img").count(), 0);
      await file("media/hero.jpg");
      const canvas = p.locator(".crop canvas");
      await canvas.waitFor();
      await p.locator(".crop input").fill("1.4");
      const before = await canvas.evaluate((c) => c.toDataURL());
      await canvas.press("ArrowLeft");
      assert.notEqual(before, await canvas.evaluate((c) => c.toDataURL()));
      if (width === 390 && engine === "webkit") await shot("recorte");
      await click("Salvar foto");
      await p.getByText("Foto atualizada.").waitFor();
      assert.equal(await p.inputValue("[name=name]"), "Exemplo");
      const saved = await p.getAttribute(".portrait img", "src");
      await p.reload();
      await p.waitForFunction(
        () => document.querySelector("button.avatar img")?.naturalWidth === 512,
      );
      await click("Meu perfil");
      assert.equal(await p.getAttribute(".portrait img", "src"), saved);
      await checkPage(p);
      if (width === 390 && engine === "webkit") await shot("perfil");
      await file("media/192.png");
      await click("Salvar foto");
      await p.getByText("Foto atualizada.").waitFor();
      assert.notEqual(await p.getAttribute(".portrait img", "src"), saved);
      await click("Remover foto");
      await p.getByText("Foto removida.").waitFor();
      await p.reload();
      await p.waitForFunction(() => !avatarBusy);
      assert.equal(await p.locator(".avatar img").count(), 0);
      assert.equal(await p.evaluate(() => imageDB(avatarKey)), undefined);
      assert.equal(await p.evaluate(() => db.draft.sets[4][0].kg), "9.5");
    }
    assert.deepEqual(errors, []);
    console.log("OK", engine, width, height);
  } catch (e) {
    console.log(engine, width, height);
    await p.screenshot({ path: "/tmp/" + engine + "-error.png" });
    throw e;
  } finally {
    await p.close();
  }
}
(async () => {
  for (const engine of process.env.ENGINE
    ? [process.env.ENGINE]
    : ["chromium", "webkit"]) {
    const browser = await pw[engine].launch(
      engine === "chromium"
        ? {
            executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
            args: ["--no-sandbox"],
          }
        : {},
    );
    try {
      for (const [w, h] of [
        [390, 844],
        [320, 568],
        [360, 800],
        [430, 932],
        [768, 1024],
        [820, 1180],
        [844, 390],
        [1024, 768],
        [1440, 960],
      ])
        await exerciseTest(browser, engine, w, h);
    } finally {
      await browser.close();
    }
  }
})();
