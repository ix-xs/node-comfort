"use strict";

// Bugs fixed in 3.1.1, one test each.

const { describe, it } = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const { PassThrough } = require("node:stream");
const nc = require("..");

const never = () => new Promise(() => {});

/** What a logger writes, line by line. */
const capture = (options) => {
  const stream = new PassThrough();
  const chunks = [];
  stream.on("data", (chunk) => chunks.push(String(chunk)));
  const logger = nc.logger.create({ colors: false, stdout: stream, stderr: stream, ...options });
  return { logger, lines: () => chunks.join("").split("\n").filter(Boolean) };
};

describe("async.poll() bounds each try", () => {
  it("a try that never answers doesn't outlive the timeout", async () => {
    const started = Date.now();
    await assert.rejects(nc.async.poll(never, { timeout: 50, interval: 5 }), { name: "TimeoutError", message: "poll() timed out after 50ms" });
    assert.ok(Date.now() - started < 2000);
  });

  it("nor the signal", async () => {
    const controller = new AbortController();
    setTimeout(() => controller.abort("enough"), 20);
    await assert.rejects(nc.async.poll(never, { signal: controller.signal }), { name: "AbortError", cause: "enough" });
  });

  it("the timeout still says why the last finished try failed", async () => {
    let tries = 0;
    const flaky = () => (++tries === 1 ? Promise.reject(new Error("refused")) : never());
    await assert.rejects(nc.async.poll(flaky, { timeout: 60, interval: 5 }), (error) => error.name === "TimeoutError" && error.cause.message === "refused");
  });
});

describe("a promise given with an aborted signal", () => {
  it("doesn't stop the process when it rejects", () => {
    const code = `
      const nc = require(${JSON.stringify(require.resolve(".."))});
      const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      (async () => {
        await nc.async.abortable(Promise.reject(new Error("late")), AbortSignal.abort()).catch((error) => console.log(error.name));
        const controller = new AbortController();
        const step = async () => { controller.abort(); await wait(5); throw new Error("late too"); };
        await nc.async.series([step], { signal: controller.signal }).catch((error) => console.log(error.name));
        await wait(50);
        console.log("still here");
      })();`;
    const out = execFileSync(process.execPath, ["-e", code], { encoding: "utf8", timeout: 20_000, env: { ...process.env, FORCE_COLOR: "0" } });
    assert.equal(out.trim(), "AbortError\nAbortError\nstill here");
  });
});

describe("durations longer than 24.8 days", () => {
  it("when() waits for real", async () => {
    let checks = 0;
    let gaveUp = false;
    const task = nc.async.when(() => { checks++; return false; }, {}, { interval: "30d", timeout: "40d" }).on("timeout", () => (gaveUp = true)).start();
    await nc.async.sleep(60);
    task.stop();
    assert.equal(checks, 1);
    assert.equal(gaveUp, false);
  });

  it("rateLimit() doesn't spin until its window ends", async () => {
    const { setTimeout: original } = globalThis;
    let timers = 0;
    const limiter = nc.async.rateLimit(1, "30d");
    await limiter(() => 1);
    globalThis.setTimeout = /** @type {any} */ ((...args) => {
      timers++;
      return original(.../** @type {[any, any]} */ (args));
    });
    try {
      void limiter(() => 2);
      await new Promise((resolve) => original(resolve, 60));
    } finally {
      globalThis.setTimeout = original;
      limiter.clear();
    }
    assert.equal(timers, 1);
  });
});

describe("async.when() after stop()", () => {
  it("says nothing more, even when the predicate fails late", async () => {
    const errors = [];
    const task = nc.async.when(() => nc.async.sleep(20).then(() => Promise.reject(new Error("late")))).on("error", (error) => errors.push(error)).start();
    await nc.async.sleep(8);
    task.stop();
    await nc.async.sleep(50);
    assert.deepEqual(errors, []);
  });
});

describe("async.mutex().isLocked", () => {
  it("is true as soon as a task asks for it", async () => {
    const lock = nc.async.mutex();
    let runs = 0;
    const job = () => (lock.isLocked ? "skipped" : lock.run(async () => ++runs));
    assert.deepEqual(await Promise.all([job(), job()]), [1, "skipped"]);
    assert.equal(runs, 1);
    assert.equal(lock.isLocked, false, "free as soon as run() resolves");
    await assert.rejects(lock.run(() => Promise.reject(new Error("x"))));
    assert.equal(lock.isLocked, false);
  });

  it("releasing twice doesn't free the next holder", async () => {
    const lock = nc.async.mutex();
    const first = await lock.lock();
    first();
    const second = await lock.lock();
    first();
    assert.equal(lock.isLocked, true);
    second();
    assert.equal(lock.isLocked, false);
  });
});

describe("logger", () => {
  it("milliseconds in the timestamp move", async () => {
    const { logger, lines } = capture({ timestamp: "HH:mm:ss.SSS" });
    for (let i = 0; i < 3; i++) {
      logger.info("x");
      await nc.async.sleep(15);
    }
    assert.equal(new Set(lines().map((line) => line.slice(0, 14))).size, 3);
  });

  it("a new time zone applies to the next line", () => {
    const { logger, lines } = capture({ timestamp: "HH" });
    const before = nc.config.get();
    try {
      nc.config.set({ timeZone: "UTC" });
      logger.info("x");
      nc.config.set({ timeZone: "Asia/Tokyo" });
      logger.info("x");
    } finally {
      nc.config.set(before);
    }
    const [utc, tokyo] = lines().map((line) => Number(line.slice(1, 3)));
    assert.equal((utc + 9) % 24, tokyo);
  });

  it("an unknown level doesn't hide everything", () => {
    const { logger, lines } = capture({ level: /** @type {any} */ ("warning") });
    logger.fatal("f");
    logger.child("db", { level: /** @type {any} */ ("INFO") }).error("e");
    assert.equal(lines().length, 2);
  });
});

describe("emitter.once()", () => {
  it("runs once, even when emits overlap", async () => {
    const nested = nc.emitter.create();
    let depth = 0;
    let calls = 0;
    nested.on("x", () => { if (depth++ === 0) nested.emit("x"); });
    nested.once("x", () => { calls++; });
    nested.emit("x");
    assert.equal(calls, 1);

    const parallel = nc.emitter.create();
    calls = 0;
    parallel.on("x", () => nc.async.sleep(5));
    parallel.once("x", () => { calls++; });
    await Promise.all([parallel.emitAsync("x"), parallel.emitAsync("x")]);
    assert.equal(calls, 1);
  });
});

describe("func, is and str", () => {
  it("throttle() keeps a call made from inside the function", async () => {
    const seen = [];
    const run = nc.func.throttle((n) => {
      seen.push(n);
      if (n < 3) run(n + 1);
    }, 10);
    run(1);
    await nc.async.sleep(120);
    assert.deepEqual(seen, [1, 2, 3]);
  });

  it("is.ip() works as a callback, and still checks a version", () => {
    const list = ["1.1.1.1", "::1", "nope", "8.8.8.8", "9.9.9.9", "::2", "::3"];
    assert.deepEqual(list.filter(/** @type {any} */ (nc.is.ip)), list.filter((ip) => ip !== "nope"));
    assert.equal(nc.is.ip("::1", 4), false);
    assert.equal(nc.is.ip("::1", 6), true);
  });

  it("str.count() ends when it looks for a number", () => {
    assert.equal(nc.str.count("a1b1", /** @type {any} */ (1)), 2);
    assert.equal(nc.str.count("a1b1", ""), 0);
  });
});
