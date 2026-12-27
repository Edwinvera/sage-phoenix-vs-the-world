// Takes the pictures for the cards on the showdown screen and saves them in pictures/.
// Changed how someone looks? Run:  node tests/pictures.js [names...]
// It needs Playwright, a robot web browser:  npm install playwright
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), here = path.join(__dirname, "..");
(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), page = await browser.newPage({ viewport: { width: 640, height: 400 } });
  page.on("pageerror", e => console.log(e.stack));
  await page.goto("file://" + path.join(here, "index.html") + "?still"); await page.waitForSelector("body.ready", { timeout: 60000 });
  const all = await page.evaluate(() => Object.keys(LOOKS).concat("theWorld", Object.keys(STAGES).map(name => "place-" + name))), wanted = process.argv.slice(2);
  fs.mkdirSync(path.join(here, "pictures"), { recursive: true });
  for (const name of wanted.length ? wanted : all) {
    const photo = await page.evaluate(name => {
      const isPlace = name.startsWith("place-"), [w, h] = isPlace ? [320, 180] : [256, 256], lens = new THREE.PerspectiveCamera(isPlace ? 32 : 24, w / h, 0.1, 600);
      for (const view of Object.values(cast)) view.show(false); effects.clear(); picking = false; scene.background = null;
      if (isPlace) {
        const kind = name.slice(6); setStage(kind); stage.update(1 / 60, 3, new Match(["sage", "phoenix"], { stage: kind })); lens.position.set(0, 3.6, 25); lens.lookAt(0, 1.7, 0);
      } else {
        const look = getFighter(name), rules = new Match(["sage", "phoenix"]); match = rules; match.idle = true; look.follow(makeFighter(rules, 0, name, 0, 1), "", "#fff"); for (let i = 0; i < 70; i++) look.update(1 / 60);
        look.pivot.rotation.y = BOSSES[name] ? -0.25 : 0.4; look.pivot.updateMatrixWorld(true); look.spot.visible = false; if (look.satellite) look.satellite.visible = false; for (const thing of look.body.puppet.swings) if (thing.beforeDraw) thing.beforeDraw();
        if (stage) stage.group.visible = false; setLight(showdown.light); scene.fog = null; scene.background = new THREE.Color(lookOf(name).color).lerp(new THREE.Color("#ffffff"), 0.45);
        const tall = look.body.top / 2.1, [high, aim, away] = look.body.portrait || (["sage", "phoenix"].includes(name) ? [1.5, 1.38, 3.7] : [1.3 * tall, 1.1 * tall, 5.6 * tall]); lens.position.set(0, high, away); lens.lookAt(0, aim, 0);
      }
      renderer.setPixelRatio(1); renderer.setSize(w * 2, h * 2, false); renderer.render(scene, lens);          // twice as big, then shrunk: smooth edges
      const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h; const c = canvas.getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(renderer.domElement, 0, 0, w, h); return canvas.toDataURL("image/jpeg", 0.86);
    }, name);
    fs.writeFileSync(path.join(here, "pictures", name + ".jpg"), Buffer.from(photo.split(",")[1], "base64"));
  }
  await browser.close();
})();
