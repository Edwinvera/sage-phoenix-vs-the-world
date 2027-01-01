// Two robot browsers play each other online, with a slow, jumpy, fake internet in between.
// Run it with:  npm install playwright peer   and then   node tests/online.test.js
// It needs no real internet: "peer" is our own little matchmaker.
const { chromium } = require("playwright"), { PeerServer } = require("peer"), http = require("http"), fs = require("fs"), path = require("path"), here = path.join(__dirname, "..");
const lag = Number(process.argv[2] || 45), port = Number(process.argv[3] || 8200), seconds = Number(process.argv[4] || 25), types = { ".html": "text/html", ".js": "text/javascript", ".webp": "image/webp", ".jpg": "image/jpeg" };
let failed = 0; const check = (name, ok, more = "") => { if (!ok) failed++; console.log((ok ? "ok    " : "FAIL  ") + name + (more !== "" ? "  (" + more + ")" : "")); }, rest = ms => new Promise(done => setTimeout(done, ms));
(async () => {
  const site = http.createServer((q, a) => { const file = path.join(here, decodeURIComponent(q.url.split("?")[0]).replace(/\/$/, "/index.html")); fs.readFile(file, (e, data) => { a.writeHead(e ? 404 : 200, { "content-type": types[path.extname(file)] || "text/plain" }); a.end(data || ""); }); }).listen(port);
  PeerServer({ port: port + 1, path: "/", host: "127.0.0.1" });
  const browsers = [], open = async (name, search = "") => {
    const browser = await chromium.launch({ args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--disable-features=WebRtcHideLocalIpsWithMdns"] }), page = await browser.newPage({ viewport: { width: 420, height: 440 } }); browsers.push(browser);
    page.on("pageerror", e => check(name + " has no errors", false, e.stack));
    await page.addInitScript(([port, lag]) => {
      window.MATCHMAKER = { host: "127.0.0.1", port, path: "/", config: { iceServers: [] } };
      const send = RTCDataChannel.prototype.send; RTCDataChannel.prototype.send = function (data) { const now = performance.now(); this.busy = Math.max(this.busy || 0, now + lag * (0.7 + Math.random() * 0.8)); setTimeout(() => { if (this.readyState === "open") send.call(this, data); }, this.busy - now); };       // slow and jumpy, but in the right order, like the real thing
    }, [port + 1, lag]);
    await page.goto("http://localhost:" + port + "/index.html" + search); await page.waitForSelector("body.awake"); await page.evaluate(() => pressStart()); await page.waitForSelector("body.ready", { timeout: 60000 }); await page.evaluate(() => { setQuality("Low"); }); return page;
  };
  const host = await open("host"); await host.click("#online-tab"); await host.click("#make-room"); await host.waitForSelector("#online-waiting:not([hidden])", { timeout: 10000 });
  const code = await host.textContent("#online-code"); check("the host gets a room code", /^[B-Z]{4}$/.test(code), code);
  const guest = await open("guest", "?join=" + code), both = [host, guest], all = f => Promise.all(both.map(p => p.evaluate(f)));
  for (const p of both) await p.waitForFunction(() => online && online.friend && mode === "online", null, { timeout: 15000 });
  check("the link brings the guest into the room", true); await rest(1500);
  await guest.click("#pick-gingy"); await host.click("#pick-redy"); await rest(800); check("both see both picks", (await all(() => picks.join())).every(x => x === "redy,gingy"));
  await guest.click("#pick-redy"); await rest(600); check("no stealing your friend's fighter", (await all(() => picks.join())).every(x => x === "redy,gingy"));
  await guest.evaluate(() => choosePlace("sewer")); await rest(600); check("the guest can pick the stage", (await all(() => place)).every(x => x === "sewer"));
  for (const p of both) await p.click("#go"); for (const p of both) await p.waitForFunction(() => playing, null, { timeout: 5000 });
  check("both start the same fight", new Set(await all(() => online.fight.seed)).size === 1, "delay " + await host.evaluate(() => online.fight.delay));
  await all(() => { window.masher = setInterval(() => { down.clear(); const f = match.fighters[mySide()], foe = match.fighters[1 - mySide()]; for (const b of ["jump", "attack", "special", "shield", "up", "down"]) if (Math.random() < 0.28) down.add(b); down.add(Math.random() < 0.75 === foe.x > f.x ? "right" : "left"); }, 130); });
  const compareSums = async () => { const [a, b] = await all(() => ({ sums: online.fight.checks, step: online.fight.step, time: match.time })); const steps = Object.keys(a.sums).filter(k => b.sums[k] !== undefined); return { steps: steps.length, wrong: steps.filter(k => a.sums[k] !== b.sums[k]).length, a, b }; };
  await rest(seconds * 1000); let now = await compareSums();
  check("both computers play exactly the same fight", now.steps > 3 && !now.wrong, now.steps + " checks, step " + now.a.step + " and " + now.b.step); check("the referee had nothing to do", (await all(() => online.fight.fixed || 0)).every(x => !x));
  console.log("      " + JSON.stringify(await host.evaluate(() => match.fighters.map(f => [f.kind, Math.round(f.percent), f.lives])))); await host.screenshot({ path: path.join(process.env.SHOTS || "/tmp", "online-host.png") }); await guest.screenshot({ path: path.join(process.env.SHOTS || "/tmp", "online-guest.png") });
  // Cheat! Change the guest's fight and see if the referee fixes it
  if (await guest.evaluate(() => match.winner === null)) {
    await guest.evaluate(() => { match.fighters[0].percent += 55; match.fighters[1].x += 0.5; }); await guest.waitForFunction(() => online.fight.fixed > 0, null, { timeout: 20000 }).catch(() => {}); await rest(5000);
    const sums = await all(() => { const c = online.fight.checks; return Object.entries(c).slice(-3); }), last = sums[0].filter(([k]) => sums[1].some(([j]) => j === k)); check("the referee fixes a fight that went wrong", await guest.evaluate(() => online.fight.fixed === 1) && last.length > 0 && last.every(([k, v]) => sums[1].find(([j]) => j === k)[1] === v), last.length + " checks after");
  }
  if (await host.evaluate(() => match.winner === null)) {
    await guest.evaluate(() => openMenu("pause")); await host.waitForFunction(() => !document.getElementById("waiting").hidden, null, { timeout: 8000 }); check("a pause stops both", /paused/.test(await host.textContent("#waiting")), await host.textContent("#waiting"));
    await guest.click("#resume"); const step = await host.evaluate(() => online.fight.step); await rest(2500); check("and carries on after", await host.evaluate(() => online.fight.step) > step + 10);
  }
  // Finish the fight, then a rematch
  await all(() => { clearInterval(window.masher); down.clear(); }); await rest(500); await all(() => { for (const f of match.fighters) f.lives = 1; }); await guest.evaluate(() => { const go = setInterval(() => { down.clear(); down.add("right"); if (match.winner !== null) { clearInterval(go); down.clear(); } }, 50); });
  for (const p of both) await p.waitForFunction(() => match.winner !== null && !playing, null, { timeout: 40000 }); check("both agree who won", new Set(await all(() => match.winner)).size === 1, (await all(() => $("title").textContent)).join(" / "));
  await host.click("#rematch"); await rest(500); check("a rematch waits for both", await host.evaluate(() => !playing)); await guest.click("#rematch"); for (const p of both) await p.waitForFunction(() => playing && match.countdown > 0 || playing, null, { timeout: 5000 }); check("and then starts for both", true);
  await host.evaluate(() => { openMenu("pause"); $("change").click(); }); await rest(800); check("back to the room together", (await all(() => picking && mode === "online" && !online.fight)).every(Boolean));
  await browsers[0].close(); await guest.waitForFunction(() => !online, null, { timeout: 30000 }).catch(() => {}); check("you notice when your friend leaves", await guest.evaluate(() => !online && picking && mode === "solo"), await guest.textContent("#hint"));
  await guest.click("#online-tab"); await guest.fill("#join-code", "zzzz"); await guest.click("#join-form button"); await guest.waitForSelector("#online-choose:not([hidden])", { timeout: 10000 }); check("a wrong code gets a clear answer", /no room/.test(await guest.textContent("#online-words")), await guest.textContent("#online-words"));
  await browsers[1].close(); site.close(); console.log(failed ? failed + " FAILED" : "All good!"); process.exit(failed ? 1 : 0);
})().catch(e => { console.log("FAIL  " + e.stack); process.exit(1); });
