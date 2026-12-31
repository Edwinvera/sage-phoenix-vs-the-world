// Takes the pictures for the cards on the showdown screen and saves them in pictures/.
// Changed how someone looks? Run:  node tests/pictures.js [names...]
// The big cut-outs on the title screen are called title-sage, title-phoenix, title-theWorld, title-left and title-right.
// It needs Playwright, a robot web browser:  npm install playwright
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), here = path.join(__dirname, "..");
(async () => {
  const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader"] }), page = await browser.newPage({ viewport: { width: 640, height: 400 } });
  page.on("pageerror", e => console.log(e.stack));
  await page.goto("file://" + path.join(here, "index.html") + "?still"); await page.waitForSelector("body.ready", { timeout: 60000 });
  const all = await page.evaluate(() => Object.keys(LOOKS).concat("theWorld", Object.keys(STAGES).map(name => "place-" + name))), wanted = process.argv.slice(2);
  const titles = ["title-sage", "title-phoenix", "title-theWorld", "title-left", "title-right"], isTitle = name => name.startsWith("title-");
  fs.mkdirSync(path.join(here, "pictures"), { recursive: true });
  for (const name of (wanted.length ? wanted : [...all, ...titles]).filter(name => !isTitle(name))) {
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
  // The title screen's cut-outs have no background. The trick: take one photo on black and one on
  // white. Where they match, something solid is there. Where they don't, you can see through it!
  for (const name of (wanted.length ? wanted : titles).filter(isTitle)) {
    const photo = await page.evaluate(name => {
      const crews = { left: [["poopiest", -1.75, -1.2, 0.45], ["unclePoop", -0.1, -0.2, 0.35], ["pooperton", -2.75, 0, 0.5], ["blocky", 1.35, -0.9, 0.2], ["butt", -1.35, 0.9, 0.35], ["redy", 1.0, 0.7, 0.3], ["babyBear", 2.35, 0.9, 0.2]],
        right: [["cleanQueen", 0.4, -0.8, -0.35], ["otis", 1.7, -0.2, -0.6], ["gingy", -0.95, -0.4, -0.3], ["daisy", 0.2, 1.0, -0.6], ["beard", -1.75, 0.9, -0.3], ["bumblebee", 1.95, 1.1, -0.7]] };
      const solo = { sage: ["cartwheel", 12, 0.5, "shout"], phoenix: ["portal", 6, -0.3, "smile"] }, who = name.slice(6), crew = crews[who] || [[who, 0, 0, -0.45]];
      const [w, h, middle, tall] = { sage: [760, 800, 1.08, 2.5], phoenix: [760, 800, 1.08, 2.5], theWorld: [900, 900, 2.0, 5.0], left: [1000, 420, 1.12, 3.0], right: [1000, 420, 1.12, 3.0] }[who];
      for (const view of Object.values(cast)) view.show(false); effects.clear(); picking = false; match = new Match(["sage", "phoenix"], { stage: "coachwood" }); match.idle = true; stage.group.visible = false; scene.fog = null; setLight(showdown.light);
      const lens = new THREE.PerspectiveCamera(18, w / h, 0.1, 200), away = tall / 2 / Math.tan(9 * Math.PI / 180); lens.position.set(0, middle + 0.25, away); lens.lookAt(0, middle, 0);
      const looks = crew.map(([kind, x, z, face]) => { const look = getFighter(kind); look.follow(makeFighter(match, 0, kind, 0, 1), "", "#fff"); for (let i = 0; i < 90; i++) look.update(1 / 60);
        if (solo[kind]) { const [move, frame, turn, face] = solo[kind], act = new Actor(look); act.turn = turn; act.face = face; for (let i = 0; i < 40; i++) { act.strike(move, frame); look.perform(1 / 60, act); } }
        else { look.pivot.position.x = x; look.pivot.position.z = z; look.pivot.rotation.y = face; } look.spot.visible = false; if (look.satellite) look.satellite.visible = false; look.pivot.updateMatrixWorld(true); for (const thing of look.body.puppet ? look.body.puppet.swings : []) if (thing.beforeDraw) thing.beforeDraw(); look.pivot.visible = true; return look; });
      renderer.setPixelRatio(1); renderer.setSize(w * 2, h * 2, false);
      const shoot = color => { scene.background = new THREE.Color(color); renderer.render(scene, lens); const canvas = document.createElement("canvas"); canvas.width = w; canvas.height = h; const c = canvas.getContext("2d"); c.imageSmoothingQuality = "high"; c.drawImage(renderer.domElement, 0, 0, w, h); return [canvas, c, c.getImageData(0, 0, w, h)]; };
      const [canvas, c, dark] = shoot("#000000"), [, , light] = shoot("#ffffff"), a = dark.data, b = light.data;
      for (let i = 0; i < a.length; i += 4) { const solid = 1 - Math.max(0, b[i] - a[i], b[i + 1] - a[i + 1], b[i + 2] - a[i + 2]) / 255; for (let k = 0; k < 3; k++) a[i + k] = solid > 0.004 ? Math.min(255, a[i + k] / solid) : 0; a[i + 3] = solid * 255; }
      c.putImageData(dark, 0, 0); for (const look of looks) look.show(false); return canvas.toDataURL("image/webp", 0.88);
    }, name);
    fs.writeFileSync(path.join(here, "pictures", name + ".webp"), Buffer.from(photo.split(",")[1], "base64"));
  }
  await browser.close();
})();
