"use strict";

const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const { execFileSync } = require("node:child_process");
const fs = require("node:fs");
const os = require("node:os");
const path = require("node:path");
const nc = require("..");

const windows = process.platform === "win32";

let root;
let count = 0;
before(() => {
  root = fs.realpathSync(fs.mkdtempSync(path.join(os.tmpdir(), "nc-fs-links-")));
});
after(() => {
  fs.rmSync(root, { recursive: true, force: true });
});

/** A new folder, with the given files in it. */
const work = (files) => {
  const dir = path.join(root, `work${count++}`);
  fs.mkdirSync(dir);
  for (const [name, content] of Object.entries(files)) {
    fs.mkdirSync(path.dirname(path.join(dir, name)), { recursive: true });
    fs.writeFileSync(path.join(dir, name), content);
  }
  return (...parts) => path.join(dir, ...parts);
};
const text = (file) => fs.readFileSync(file, "utf8");
const link = (target, at) => {
  fs.mkdirSync(path.dirname(at), { recursive: true });
  fs.symlinkSync(target, at, "junction");
};

describe("fs: a destination that leads back into the source", () => {
  it("copy() and move() refuse it and keep the source", () => {
    for (const run of [
      (s, d) => nc.fs.copy(s, d),
      (s, d) => nc.fs.copy(s, d, { overwrite: false }),
      (s, d) => nc.fs.move(s, d, { filter: () => true }),
    ]) {
      const at = work({ "s/sub/f.txt": "precious", "s/z.txt": "z" });
      link(at("s", "sub"), at("d", "sub"));
      assert.equal(run(at("s"), at("d")), false);
      assert.equal(text(at("s", "sub", "f.txt")), "precious");
      assert.equal(text(at("s", "z.txt")), "z");
    }
  });

  it("nor does a file of the source take the place of another", () => {
    for (const run of [(s, d) => nc.fs.copy(s, d), (s, d) => nc.fs.move(s, d, { filter: () => true })]) {
      const at = work({ "s/one/f.txt": "one", "s/two/f.txt": "two" });
      link(at("s", "two"), at("d", "one"));
      assert.equal(run(at("s"), at("d")), false);
      assert.equal(text(at("s", "one", "f.txt")), "one");
      assert.equal(text(at("s", "two", "f.txt")), "two");
    }
  });

  it("a link that leads elsewhere is still written through", () => {
    const at = work({ "s/sub/f.txt": "new", "other/keep.txt": "keep" });
    link(at("other"), at("d", "sub"));
    assert.equal(nc.fs.copy(at("s"), at("d")), true);
    assert.equal(text(at("other", "f.txt")), "new");
    assert.equal(text(at("other", "keep.txt")), "keep");
  });

  it("the deprecated names leave those files alone", () => {
    for (const name of ["copyFilesIn", "moveFilesIn"]) {
      const at = work({ "s/sub/f.txt": "precious", "s/z.txt": "z" });
      link(at("s", "sub"), at("d", "sub"));
      assert.equal(nc.fs[name]({ path: at("s"), dest: at("d"), force: true }), 1, name);
      assert.equal(text(at("s", "sub", "f.txt")), "precious", name);
      assert.equal(text(at("d", "z.txt")), "z", name);
    }
  });
});

describe("fs: force with a destination that holds the source", () => {
  it("copyFolder() and moveFolder() refuse it", () => {
    for (const name of ["copyFolder", "moveFolder"]) {
      const at = work({ "a/sub/f.txt": "f", "a/o.txt": "o" });
      assert.equal(nc.fs[name]({ path: at("a", "sub"), dest: at("a"), force: true, recursive: true, withFiles: true }), false, name);
      assert.equal(text(at("a", "sub", "f.txt")), "f", name);
      assert.equal(text(at("a", "o.txt")), "o", name);
    }
  });

  it("moveFoldersIn() keeps the folder that can't move, and moves the others", () => {
    const at = work({ "a/b/b/f.txt": "f", "a/b/c/g.txt": "g" });
    assert.equal(nc.fs.moveFoldersIn({ path: at("a", "b"), dest: at("a"), force: true, withFiles: true }), 1);
    assert.equal(text(at("a", "b", "b", "f.txt")), "f");
    assert.equal(text(at("a", "c", "g.txt")), "g");
    assert.equal(fs.existsSync(at("a", "b", "c")), false);
  });
});

describe("fs: links that can't be copied", () => {
  it("move({ filter }) keeps a link when a real file has its place", () => {
    const at = work({ "real/f.txt": "f", "src/a.txt": "a", "dst/j": "OLD" });
    link(at("real"), at("src", "j"));
    nc.fs.move(at("src"), at("dst"), { filter: () => true });
    assert.equal(text(at("dst", "j")), "OLD");
    assert.equal(text(at("dst", "a.txt")), "a");
    assert.equal(text(at("src", "j", "f.txt")), "f");
  });

  it("move() to a drive without links fails, with everything left in place", () => {
    const at = work({ "real/f.txt": "f", "src/a.txt": "a" });
    link(at("real"), at("src", "j"));
    const { renameSync, symlinkSync } = fs;
    fs.renameSync = () => {
      throw Object.assign(new Error("cross-device"), { code: "EXDEV" });
    };
    fs.symlinkSync = () => {
      throw Object.assign(new Error("no links here"), { code: "EPERM" });
    };
    try {
      assert.equal(nc.fs.move(at("src"), at("dst")), false);
    } finally {
      fs.renameSync = renameSync;
      fs.symlinkSync = symlinkSync;
    }
    assert.equal(text(at("src", "j", "f.txt")), "f");
    assert.equal(text(at("src", "a.txt")), "a");
    assert.equal(fs.existsSync(at("dst")), false);
  });

  it("a folder that is itself a junction is copied and moved", { skip: !windows && "junctions are a Windows thing" }, () => {
    const at = work({ "real/f.txt": "f" });
    link(at("real"), at("j"));
    assert.equal(nc.fs.copy(at("j"), at("c")), true);
    assert.equal(fs.lstatSync(at("c")).isSymbolicLink(), true);
    assert.equal(text(at("c", "f.txt")), "f");
    assert.equal(nc.fs.move(at("j"), at("m"), { filter: () => true }), true);
    assert.equal(text(at("m", "f.txt")), "f");
    assert.equal(fs.existsSync(at("j")), false);
    assert.equal(text(at("real", "f.txt")), "f");
    // a real folder in the way is never replaced by a link
    const other = work({ "real/f.txt": "f", "busy/g.txt": "g" });
    link(other("real"), other("j"));
    assert.equal(nc.fs.copy(other("j"), other("busy")), false);
    assert.equal(text(other("busy", "g.txt")), "g");
  });
});

describe("fs: names and paths", () => {
  it("write() accepts every name the system accepts", () => {
    const at = work({});
    const file = at(nc.fs.sanitizeFilename(`${"a".repeat(400)}.txt`));
    assert.equal(nc.fs.write(file, "one"), true);
    assert.equal(nc.fs.write(file, "two"), true);
    assert.equal(text(file), "two");
    assert.equal(fs.readdirSync(at()).length, 1, "no temporary file left");
  });

  it("move() replaces an existing folder written with a trailing slash", () => {
    const at = work({ "a/f.txt": "a", "b/g.txt": "b" });
    assert.equal(nc.fs.move(at("a"), `${at("b")}/`), true);
    assert.deepEqual(fs.readdirSync(at()), ["b"]);
    assert.deepEqual(fs.readdirSync(at("b")), ["f.txt"]);
  });

  it("glob() gives each file once, and takes absolute patterns in ignore", () => {
    const at = work({ "a.js": "", "gen/b.js": "" });
    const base = at().replaceAll("\\", "/");
    assert.equal(nc.fs.glob([`${base}/**/*.js`, `${base}/gen/*.js`]).length, 2);
    assert.deepEqual(nc.fs.glob(`${base}/**/*.js`, { ignore: [`${base}/gen/**`] }), [at("a.js")]);
    assert.deepEqual(nc.fs.glob("**/*.js", { cwd: at(), ignore: [`${base}/gen/**`] }), ["a.js"]);
    assert.deepEqual(nc.fs.glob("**/*.js", { cwd: at(), ignore: ["gen/**"] }), ["a.js"]);
  });
});

describe("json: comments and trailing commas", () => {
  const parse = (source) => nc.json.parse(source, undefined, { comments: true });

  it("leaves the content of strings alone", () => {
    assert.deepEqual(parse('{"re":"[a-z,]+","t":"x, }","u":"// no","v":"a\\",]"}'), { re: "[a-z,]+", t: "x, }", u: "// no", v: 'a",]' });
  });

  it("drops trailing commas, whatever follows them", () => {
    assert.deepEqual(parse('{"a":[1,2,],"b":{"c":1 , },}'), { a: [1, 2], b: { c: 1 } });
    assert.deepEqual(parse('[1, // one\n 2, /* two */ ]'), [1, 2]);
    assert.equal(parse('["a",,]'), undefined, "two commas are still an error");
  });
});

describe("cli.spin() with an aborted signal", () => {
  const run = (code) =>
    execFileSync(process.execPath, ["-e", `const nc = require(${JSON.stringify(require.resolve(".."))}); (async () => { ${code} })();`], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
      timeout: 20_000,
      env: { ...process.env, FORCE_COLOR: "0" },
    }).trim();

  it("the error of the promise doesn't stop the process", () => {
    const out = run(`
      const signal = AbortSignal.abort();
      await nc.cli.spin("Loading", Promise.reject(new Error("aborted too")), { signal }).catch((error) => console.log(error.name));
      setTimeout(() => console.log("still here"), 20);`);
    assert.equal(out, "AbortError\nstill here");
  });

  it("rejects when the task itself aborts", () => {
    const out = run(`
      const controller = new AbortController();
      const task = () => { controller.abort(); return new Promise(() => {}); };
      await nc.cli.spin("Loading", task, { signal: controller.signal }).catch((error) => console.log(error.name));`);
    assert.equal(out, "AbortError");
  });
});
