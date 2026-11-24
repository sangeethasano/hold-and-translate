const assert = require("node:assert/strict");
const fs = require("node:fs");
const http = require("node:http");
const path = require("node:path");
const { chromium } = require("playwright");
const project = path.resolve(__dirname, "..");
const edge = process.argv.includes("--edge");
const screenshotDir = path.join(project, "store", ...(edge ? ["edge"] : []));
const delay = ms => new Promise(resolve => setTimeout(resolve, ms));

async function until(read, description) {
  for (let i = 0; i < 80; i++) {
    const value = await read();
    if (value) return value;
    await delay(100);
  }
  throw Error("Timed out waiting for " + description);
}

async function test() {
  const html = fs.readFileSync(path.join(__dirname, "reading.html"));
  const server = http.createServer((req, res) => {
    res.setHeader("Content-Type", "text/html; charset=utf-8");
    res.end(html);
  });
  await new Promise(resolve => server.listen(0, "127.0.0.1", resolve));
  let context;
  try {
    context = await chromium.launchPersistentContext("", {
      channel: edge ? "msedge" : "chrome", headless: true,
      ignoreDefaultArgs: ["--disable-extensions", "--disable-component-update", "--disable-background-networking"],
      args: ["--enable-unsafe-extension-debugging"], viewport: { width: 1280, height: 800 }
    });
    const browser = await context.browser().newBrowserCDPSession();
    const { id } = await browser.send("Extensions.loadUnpacked", { path: path.join(project, "extension") });
    const page = context.pages()[0];
    const cdp = await context.newCDPSession(page);
    const contexts = [];
    const errors = [];
    page.on("pageerror", e => errors.push(e.message));
    cdp.on("Runtime.executionContextCreated", ({ context }) => contexts.push(context));
    await cdp.send("Runtime.enable");
    await page.goto("http://127.0.0.1:" + server.address().port);

    // DevTools can inspect the closed shadow root used to isolate the card from site CSS.
    async function cardField(tag, fn, index = 0) {
      const { root } = await cdp.send("DOM.getDocument", { depth: -1, pierce: true });
      const found = [];
      function visit(node) {
        if (node.nodeName === tag) found.push(node);
        for (const child of [...(node.children || []), ...(node.shadowRoots || [])]) visit(child);
      }
      visit(root);
      if (!found[index]) return null;
      const { object } = await cdp.send("DOM.resolveNode", { nodeId: found[index].nodeId });
      const { result } = await cdp.send("Runtime.callFunctionOn", {
        objectId: object.objectId, functionDeclaration: fn, returnByValue: true
      });
      return result.value;
    }
    const output = () => cardField("OUTPUT", "function(){return this.textContent}");
    async function hold() {
      const box = await page.locator("#word").boundingBox();
      await page.mouse.move(box.x + 10, box.y + box.height / 2);
      await page.mouse.down();
      await delay(700);
      await page.mouse.up();
    }
    await hold();
    await until(async () => (await output())?.includes("Which language would"), "first-use prompt");
    assert.equal(await cardField("BLOCKQUOTE", "function(){return this.textContent}"), "garden");
    if (process.argv.includes("--screenshot")) {
      fs.mkdirSync(screenshotDir, { recursive: true });
      await page.screenshot({ path: path.join(screenshotDir, "choose-language.png") });
    }
    await cardField("SELECT", 'function(){this.value="fr"; this.dispatchEvent(new Event("change"))}', 1);
    const extension = contexts.find(c => c.origin === "chrome-extension://" + id || c.name === "Hold to Translate");
    assert.ok(extension, "extension content script loaded");
    async function inExtension(expression) {
      const { result, exceptionDetails } = await cdp.send("Runtime.evaluate", {
        expression, contextId: extension.id, awaitPromise: true, returnByValue: true
      });
      assert.ok(!exceptionDetails, exceptionDetails?.exception?.description);
      return result.value;
    }
    console.log("Native English–French availability:", await inExtension('Translator.availability({sourceLanguage:"en",targetLanguage:"fr"})'));
    if (process.argv.includes("--native")) {
      const initial = await until(async () => {
        const value = await output();
        return value && (value.includes("download a language pack") || /jardin/i.test(value)) && value;
      }, "English–French model or download prompt");
      async function clickCardAction() {
        const point = await cardField("BUTTON", "function(){const r=this.getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}", 1);
        await page.mouse.click(...point);
      }
      if (initial.includes("download")) await clickCardAction();
      const deadline = Date.now() + 120000;
      let translated;
      let retries = 0;
      while (Date.now() < deadline) {
        translated = await output();
        if (/jardin|can’t/i.test(translated)) break;
        if (translated?.includes("couldn’t")) {
          if (retries >= 2) break;
          retries++;
          await clickCardAction();
        }
        await delay(500);
      }
      assert.match(translated, /jardin/i, "native translation: " + translated);
      console.log("Native translation for garden:", translated);
      await page.keyboard.press("Escape");
      await hold();
      await until(async () => /jardin/i.test(await output()), "native translation using saved French");
      if (process.argv.includes("--screenshot")) {
        await page.screenshot({ path: path.join(screenshotDir, "translation.png") });
      }
    }
    const popup = await context.newPage();
    await popup.goto("chrome-extension://" + id + "/popup.html");
    await popup.waitForSelector("select:enabled");
    await popup.getByText(/isn’t active on this page/).waitFor();
    await page.bringToFront();
    await popup.reload();
    await popup.getByText("Ready on this page.").waitFor();
    assert.equal(await popup.locator("select").inputValue(), "fr");
    await popup.selectOption("select", "ta");
    await popup.getByText("Default language saved.").waitFor();
    await popup.close();
    await page.bringToFront();
    await page.keyboard.press("Escape");
    await hold();
    await until(async () => (await cardField("SELECT", "function(){return this.value}", 1)) === "ta", "saved toolbar choice");

    // Clean profiles may lack models. A test double makes the result-path assertions deterministic.
    await inExtension('globalThis.Translator = class { static async availability(){return "available"} static async create(pair){globalThis.lastSource = pair.sourceLanguage;return {translate:async text=>pair.targetLanguage+" / "+text,destroy(){}}} }');
    await page.keyboard.press("Escape");
    await page.locator("#word").dblclick();
    await until(async () => (await output()) === "ta / garden", "automatic word translation");
    // Exercise the real copy button without changing the user's system clipboard.
    await inExtension('Object.defineProperty(navigator.clipboard, "writeText", {value: async text => {globalThis.copiedText = text}})');
    await cardField("BUTTON", "function(){this.click()}", 2);
    assert.equal(await inExtension("copiedText"), "ta / garden");
    assert.equal(await cardField("BUTTON", "function(){return this.textContent}", 2), "Copied");
    await cardField("SELECT", 'function(){this.value="de";this.dispatchEvent(new Event("change"))}', 0);
    await page.keyboard.press("Escape");
    await page.locator("article").click({ clickCount: 3 });
    await until(async () => (await output())?.startsWith("ta / By the old"), "phrase translation");
    assert.equal(await cardField("SELECT", "function(){return this.value}"), "de");
    assert.equal(await inExtension("lastSource"), "de");
    await cardField("SELECT", 'function(){this.value="";this.dispatchEvent(new Event("change"))}', 0);
    await page.keyboard.press("Escape");
    await hold();
    assert.equal(await cardField("SELECT", "function(){return this.selectedOptions[0].textContent}"), "Auto · English");
    await until(async () => (await inExtension("lastSource")) === "en", "automatic source restored");
    await page.keyboard.press("Escape");
    await page.evaluate(() => document.body.prepend(Object.assign(document.createElement("textarea"), { value: "private" })));
    await page.locator("textarea").dblclick();
    assert.equal(await output(), null);
    assert.deepEqual(errors, []);
    console.log("Hold, highlight, saved target, page status, copy action, source override, auto-detection and editable-field checks passed.");
  } finally {
    try { await context?.close(); } finally { server.closeAllConnections(); server.close(); }
  }
}
test().catch(error => { console.error(error); process.exitCode = 1; });
