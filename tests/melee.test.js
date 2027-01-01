// Three robot browsers in one room: a melee over a slow, jumpy, fake internet.
// Run it with:  npm install playwright peer   and then   node tests/melee.test.js
const { chromium } = require("playwright"), { PeerServer } = require("peer"), http = require("http"), fs = require("fs"), path = require("path"), here = path.join(__dirname, "..");
const lag = Number(process.argv[2] || 45), port = Number(process.argv[3] || 8300), seconds = Number(process.argv[4] || 25), types = { ".html": "text/html", ".js": "text/javascript", ".webp": "image/webp", ".jpg": "image/jpeg" };
let failed = 0; const check = (name, ok, more = "") => { if (!ok) failed++; console.log((ok ? "ok    " : "FAIL  ") + name + (more !== "" ? "  (" + more + ")" : "")); }, rest = ms => new Promise(done => setTimeout(done, ms));
(async () => {
  const site = http.createServer((q, a) => { const file = path.join(here, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(file, (e, data) => { a.writeHead(e ? 404 : 200, { "content-type": types[path.extname(file)] || "text/plain" }); a.end(data || ""); }); }).listen(port);
  PeerServer({ port: port + 1, path: "/", host: "127.0.0.1" });
  const browsers = [], open = async (name, search = "") => {
    const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-features=WebRtcHideLocalIpsWithMdns"] }), page = await browser.newPage({ viewport: { width: 420, height: 300 } }); browsers.push(browser);
    page.on("pageerror", e => check(name + " has no errors", false, e.stack));
    await page.addInitScript(([port, lag]) => {
      window.MATCHMAKER = { host: "127.0.0.1", port, path: "/", config: { iceServers: [] } };
      const send = RTCDataChannel.prototype.send; RTCDataChannel.prototype.send = function (data) { const now = performance.now(); this.busy = Math.max(this.busy || 0, now + lag * (0.7 + Math.random() * 0.8)); setTimeout(() => { if (this.readyState === "open") send.call(this, data); }, this.busy - now); };       // slow and jumpy, but in the right order, like the real thing
    }, [port + 1, lag]);
    await page.goto("http://localhost:" + port + "/index.html" + search); await page.waitForSelector("body.awake"); await page.evaluate(() => pressStart()); await page.waitForSelector("body.ready", { timeout: 90000 }); await page.evaluate(() => { setQuality("Low"); renderer.reallyDraw = renderer.render; renderer.render = () => {}; }); return page;       // three games on one computer: no drawing, or it crawls
  };
  const host = await open("host"); await host.evaluate(() => goOnline()); await host.waitForSelector("#online-waiting:not([hidden])", { timeout: 10000 }); const code = await host.textContent("#online-code");
  const one = await open("guest 1", "?join=" + code); await one.waitForFunction(() => online && online.friend, null, { timeout: 15000 }); check("with two it's a normal fight", await host.evaluate(() => picks.length) === 2);
  const two = await open("guest 2", "?join=" + code), trio = [host, one, two], all = f => Promise.all(trio.map(p => p.evaluate(f))), same = list => new Set(list.map(x => JSON.stringify(x))).size === 1;
  for (const p of trio) await p.waitForFunction(() => online && online.friend && picks.length === 3, null, { timeout: 15000 }); await rest(1500);
  check("everybody has their own seat", (await all(() => online.me)).join() === "0,1,2"); check("everybody sees the same three fighters", same(await all(() => picks)), await host.evaluate(() => picks.join()));
  await two.evaluate(() => $("pick-gingy").click()); await one.evaluate(() => $("pick-redy").click()); await rest(900); check("guests can pick", (await all(() => picks.slice(1).join())).every(x => x === "redy,gingy"));
  await two.evaluate(() => $("pick-redy").click()); await rest(600); check("no stealing between guests", (await all(() => picks.slice(1).join())).every(x => x === "redy,gingy"));
  // A fourth friend knocks on the door
  const door = await one.evaluate(code => new Promise(done => { const peer = new Peer(Object.assign({ debug: 0 }, window.MATCHMAKER)); peer.on("open", () => { const line = peer.connect(ROOM_NAME + code, { reliable: true, serialization: "raw" }); line.on("open", () => line.send(JSON.stringify({ t: "hello", rules: fingerprint(), pick: "bear" }))); line.on("data", d => { const t = JSON.parse(d).t; if (t !== "hello") { done(t); peer.destroy(); } }); }); setTimeout(() => done("nothing"), 6000); }), code); check("a fourth friend hears the room is full", door === "full" && await host.evaluate(() => picks.length === 3), door);
  await host.click("#go"); await one.click("#go"); await rest(500); check("it waits for all three", (await all(() => playing)).every(x => !x)); await two.click("#go"); for (const p of trio) await p.waitForFunction(() => playing, null, { timeout: 8000 });
  check("all three start the same fight", same(await all(() => [online.fight.seed, online.fight.delay])), "delay " + await host.evaluate(() => online.fight.delay));
  const mash = () => { for (const f of match.fighters) f.meter = 100; window.masher = setInterval(() => { down.clear(); const f = match.fighters[mySide()], foe = f.other(); for (const b of ["jump", "attack", "special", "shield", "up", "down"]) if (Math.random() < 0.28) down.add(b); down.add(Math.random() < 0.75 === foe.x > f.x ? "right" : "left"); }, 130); };
  await rest(300); await all(() => { const f = online.fight; window.seen = []; });
  await all(mash.toString().replace("for (const f of match.fighters) f.meter = 100;", "").replace(/^\(\) => \{/, "(() => {").concat(")()"));
  let since = 0; const sums = async () => { const list = await all(() => ({ sums: online.fight.checks, step: online.fight.step })); const steps = Object.keys(list[0].sums).filter(k => k > since && list.every(x => x.sums[k] !== undefined)); return { steps: steps.length, wrong: steps.filter(k => !list.every(x => x.sums[k] === list[0].sums[k])).length, at: list.map(x => x.step).join() }; };
  const from = await host.evaluate(() => online.fight.step); await rest(seconds * 1000); const pace = (await host.evaluate(() => online.fight.step) - from) / seconds; let now = await sums(); check("at full speed", pace > 52 || !(await host.evaluate(() => match.winner === null)), Math.round(pace) + " steps a second"); check("all three computers play exactly the same fight", now.steps > 3 && !now.wrong, now.steps + " checks, steps " + now.at); check("the referee had nothing to do", (await all(() => online.fight.fixed || 0)).every(x => !x));
  console.log("      " + JSON.stringify(await host.evaluate(() => match.fighters.map(f => [f.kind, Math.round(f.percent), f.lives])))); await all(() => { renderer.render = renderer.reallyDraw; }); await rest(1500); await Promise.all(trio.map((p, i) => p.screenshot({ path: path.join(process.env.SHOTS || "/tmp", "melee-" + i + ".png") })));
  await all(() => { renderer.render = () => {}; }); const going = () => host.evaluate(() => match.winner === null);
  if (await going()) {
    await two.evaluate(() => { match.fighters[0].percent += 55; match.fighters[1].x += 0.5; }); await two.waitForFunction(() => online.fight.fixed > 0, null, { timeout: 15000 }).catch(() => {}); since = (await two.evaluate(() => online.fight.step)) + 1; for (let i = 0; i < 20 && !(await sums()).steps; i++) await rest(1000); now = await sums();
    check("the referee fixes the third player's fight", await two.evaluate(() => online.fight.fixed > 0) && await one.evaluate(() => !online.fight.fixed) && now.steps > 0 && !now.wrong, now.steps + " checks after");
  }
  if (await going()) {
    await two.evaluate(() => openMenu("pause")); for (const p of [host, one]) await p.waitForFunction(() => /paused/.test(document.getElementById("waiting").textContent), null, { timeout: 8000 }); check("a pause stops everybody", true, await one.textContent("#waiting")); await two.click("#resume"); const before = await all(() => online.fight.step), list = []; for (let i = 0; i < 6; i++) { await rest(500); list.push(await one.evaluate(() => online.fight.step)); } check("and carries on after", list[5] > before[1] + 10 || !(await going()), before.join() + " then " + list.join());
  }
  if (await going()) {     // one guest walks off in the middle
    await all(() => { clearInterval(window.masher); down.clear(); }); await browsers[1].close(); trio.splice(1, 1); const step = await host.evaluate(() => online.fight.step);
    for (const p of trio) await p.waitForFunction(() => match.fighters[1].lives === 0, null, { timeout: 30000 }).catch(() => {}); await rest(3000); now = await sums();
    check("somebody leaves: the other two fight on", (await all(() => match.winner === null && match.fighters[1].lives === 0 && online.fight.step)).every(s => s > step + 30) && !now.wrong, now.at);
    await two.evaluate(() => { setInterval(() => { if (!online || !online.fight || match.fighters.length < 3 || match.winner !== null) return; down.clear(); if (match.fighters[2].lives > 0) down.add("right"); }, 50); });
    for (const p of trio) await p.waitForFunction(() => match.winner !== null && !playing, null, { timeout: 60000 }).catch(() => {}); check("the last one standing wins", (await all(() => match.winner)).every(w => w === 0), (await all(() => $("title").textContent)).join(" / "));
    await host.click("#rematch"); await two.evaluate(() => $("rematch").click()); for (const p of trio) await p.waitForFunction(() => playing && match.fighters.length === 2, null, { timeout: 8000 }); check("the rematch is one-on-one", (await all(() => picks.join())).every(x => /,gingy$/.test(x)), (await all(() => mySide())).join()); since = 0; await rest(4000); now = await sums(); check("and still the same fight", !now.wrong && now.steps > 0);
  }
  await browsers[0].close(); await two.waitForFunction(() => !online, null, { timeout: 30000 }).catch(() => {}); check("the host leaves: the room closes", await two.evaluate(() => !online && picking && mode === "solo" && picks.length === 2), await two.textContent("#hint"));
  await browsers[2].close(); site.close(); console.log(failed ? failed + " FAILED" : "All good!"); process.exit(failed ? 1 : 0);
})().catch(e => { console.log("FAIL  " + e.stack); process.exit(1); });
