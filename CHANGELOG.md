# Changelog

All notable changes to this project are documented here. The format follows
[Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project uses
[Semantic Versioning](https://semver.org/).

## [3.1.1] - 2026-12-19

Bug fixes, some of which could lose files: update if you use `fs.copy()` or `fs.move()` on folders that
hold links. Nothing to change in your code.

### Fixed

- **fs**: `copy()`, and `move()` with a `filter`, could delete files of the source when the destination held a
  link back into it, like a workspace package linked in `node_modules`. They now return `false` and leave
  the source as it was. The deprecated `copyFilesIn()`, `moveFilesIn()`, `copyFoldersIn()`, `moveFoldersIn()`,
  `copyFolder()` and `moveFolder()` skip or refuse these folders too.
- **fs**: the deprecated `copyFolder()` and `moveFolder()` with `force` deleted everything when the destination
  was a parent of the source. They now return `false`.
- **fs**: `move()` with a `filter`, or to another drive, deleted the links it had not been able to copy. With a
  `filter` they stay in the source; to another drive, the move fails and everything stays in place.
- **fs**: `write()` failed for file names longer than 233 characters, `move()` to an existing folder written
  with a trailing separator and an absolute path, and `copy()` of a folder that is itself a Windows junction.
- **fs**: `glob()` returned a file twice when absolute patterns overlapped, and ignored absolute patterns in
  `ignore`.
- **json**: with `comments: true`, `json.parse()` and `fs.readJSON()` removed commas inside strings, like in
  `"[a-z,]"`.
- **circuit**: while half-open, every call went through instead of one trial at a time. The others now reject
  with a `CircuitOpenError`, until the trial answers or `resetTimeout` has passed. Calls started before the
  circuit opened no longer close it, or keep it open longer.
- **quota**: `consume(key, 0)` and a refused hit no longer start the window of a new key.
- **async**: `poll()` ignored its `timeout` and its `signal` while a try was pending.
- **async**, **cli**: `abortable()`, `series()` and `cli.spin()` with an aborted signal left the error of the promise
  unhandled, which stops the process. `cli.spin()` never ended when the task itself aborted the signal.
- **async**: `when()` and `rateLimit()` with durations over 24.8 days fired at once or in a loop; `when()` could
  emit `"error"` after `stop()`.
- **async**: `mutex().isLocked` is `true` as soon as a task asks for the lock, and releasing twice no longer marks
  the next holder's lock as free.
- **logger**: milliseconds in a `timestamp` pattern were frozen for a second, and a time zone set with
  `config.set()` waited for the next one. A logger created with an unknown `level` hid every message, `fatal`
  included: it now uses the default level.
- **emitter**: a `once()` listener could run twice when emits overlapped.
- **func**: `throttle()` lost a call made from inside the throttled function.
- **is**: `list.filter(nc.is.ip)` rejected everything.
- **str**: `count()` never ended when given a number to look for.

## [3.1.0] - 2026-11-19

### Added

- **Namespaces**: `quota` and `circuit`, each with its entry point (`@ix-xs/node-comfort/quota`,
  `@ix-xs/node-comfort/circuit`) that exports the class with a static `create`.
- **quota**: `create({ limit, window })` returns a `Quota` that counts hits per key in a fixed window
  starting at the key's first hit. `consume(key, cost)` returns `{ allowed, remaining, resetMs }`; a
  refused hit is not counted; finished windows are dropped every 1000 hits; `reset(key)` and `size`. It
  answers at once, unlike `async.rateLimit()`, which makes calls wait.
- **circuit**: `create(options)` returns a `Circuit`, a circuit breaker. `execute(fn)` rejects with a
  `CircuitOpenError` while the circuit is open; after `resetTimeout` the next call is a trial (half-open).
  Options `failureThreshold` (5), `resetTimeout` (`"30s"`), `successThreshold` (1), `isFailure`, `onOpen`
  and `onClose`; `status` is `"closed"`, `"open"` or `"half-open"`.
- **errors**: `CircuitOpenError`, code `ERR_CIRCUIT_OPEN`.

## [3.0.0] - 2026-11-19

One way to call everything: `nc.<namespace>.<member>`. The root holds the 25 namespaces and nothing
else. Every name of 2.x keeps working as a deprecated alias: it calls the 2.2 implementation, warns once,
is struck through in editors, and is removed in 4.0. The few behaviour changes are listed under
"Changed". [Upgrading to 3.0](https://ix-xs.github.io/node-comfort/help/upgrade-3-0/) has the table of
every old name.

### Added

- **Namespaces**: `config` (language and time zone shared by `num`, `time`, `str.plural()`,
  `arr.toSentence()` and the logger timestamps: `set({ locale, timeZone })`, `get()`), `is` (the checks of
  `checker` without their `is` prefix: `nc.is.email()`), `assert` (callable, `nc.assert(value, message)`,
  plus `nc.assert.type(value, guard)`), `json` (`parse`, `stringify`), `cache` (`create()`, `Cache`),
  `emitter` (`create()`, `Emitter`) and `sqlite` (`open()`, `SQLite`, `op`). Each has its entry point,
  like `@ix-xs/node-comfort/is`.
- **fs**: 26 functions instead of 46. `read`, `write`, `append`, `size` (a file, or the total of a
  folder), `hash`, `list(folder, { type, recursive, filter })`, `copy` and `move` (a file or a folder,
  with `filter`), `remove(path, { contents, filter })`, `temp`, `resolve`.
- **logger**: `create()`; `configure({ timestamp, delimiter })` replaces `setTimestamp()` and
  `setDelimiter()`.
- **async**: `when` and `to` (from `utils` and `func`); `activeCount` and `pendingCount` on every queue
  and limiter; `clear()` on limiters; `signal` on `series`, `queue.add` and `when`; `off()` on `when`
  tasks.
- **sys**: `dontCrash` (from `utils`).
- **time**: `timeZones()`; `every()` and `cron()` take a `signal`; `ScheduledTask.stop()` returns the
  task.
- **cli**: every prompt and `spin` take a `signal`; `spinner` `interval` accepts `"80ms"`.
- **cache**: `getOrSet` takes a `signal`; `clear()` returns the cache.
- **fs**: `Watcher.off()`; `Watcher.stop()` returns the watcher.
- **env**: `boolean()`; `load()` accepts `overwrite` as a synonym of `override`.
- **color**: `create({ level })` besides `create(level)`.
- **arr**: `count`, `partition`, `remove`, `takeWhile` and `dropWhile` take a property name, like
  `groupBy`; `paginate(array, { page, perPage })` besides the positional form.
- **http**: `jitter` accepts a number from 0 to 1; `retry` `jitter: true` means 0.5. `false` and
  `Infinity` both mean "no limit" for `timeout` and `maxResponseSize`.
- **Types**: `is.port` is a type guard, `arr.toMap` keeps the key type, overloads for
  `num.factorial(n, asBigInt)` and `stopwatch().stop(format)`, TOTP `algorithm` in lower case,
  `compose`, `curry`, `pipeAsync` and `promisify` typed.

### Changed

- **Language**: `num` and `time` share one setting. `num.setLocale()` now also changes the language of
  `time`, and `str.plural()` and `arr.toSentence()` follow `config.set({ locale })` (English until it is
  set). `config.set()` checks the language and the zone and throws `RangeError` or `TypeError`.
- **fs**: `copy()` and `move()` of a file onto an existing folder, or to a `dest` ending with `/`, put
  it inside the folder. 2.2 replaced the whole folder by the file (`move`), created a file named like the
  folder path, or overwrote silently.
- **fs**: `remove()`, `copy()` and `move()` refuse an empty path or destination and return `false`. 2.2
  resolved it to the working directory, which `remove("")` could delete.
- **Errors**: runtime failures carry a `code`, and stay `instanceof Error` with the same message:
  `cli` prompts on closed input reject with an `AbortError` coded `ERR_INPUT_CLOSED`;
  `env.load(file, { required: true })` throws a `NodeComfortError` coded `ERR_ENV_FILE_MISSING`;
  `sys.open()` of a missing path throws a `NodeComfortError` coded `ERR_NOT_FOUND`; the `TypeError`s of
  `cli.args()` for a bad command line get `code: "ERR_CLI_ARGS"`.
- **crypto**: `totpURI()` writes the algorithm in capitals (`SHA256`), as authenticator apps expect.

### Deprecated

Each name below warns once (`DeprecationWarning`, code `NODE_COMFORT_DEP_<NAME>`, silenced by
`node --no-deprecation`), keeps its 2.2 behaviour, and is removed in 4.0.

- Every helper at the root (146 names): `nc.info()` -> `nc.logger.info()`, `nc.readFile()` ->
  `nc.fs.read()`, `nc.isEmail()` -> `nc.is.email()`, `nc.wait()` -> `nc.async.sleep()`, `nc.JSONParse()`
  -> `nc.json.parse()`, `nc.dontCrash()` -> `nc.sys.dontCrash()`...
- `nc.checker` -> `nc.is` and `nc.assert`; `nc.utils` -> `nc.async`, `nc.sys` and `nc.json`.
- `nc.SQLite`, `nc.Cache`, `nc.Emitter` -> `nc.sqlite.open()`, `nc.cache.create()`, `nc.emitter.create()`
  (the classes are `nc.sqlite.SQLite`, `nc.cache.Cache`, `nc.emitter.Emitter`).
- `nc.nc`, `nc.nodeComfort` -> the package itself.
- **logger**: `setTimestamp()`, `setDelimiter()` -> `configure()`; `createLogger()` -> `create()`.
- **fs**: `readFile`, `writeFile`, `appendFile`, `fileSize`, `folderSize`, `hashFile`, `getFilesIn`,
  `getFoldersIn`, `copyFile`, `copyFolder`, `copyFilesIn`, `copyFoldersIn`, `moveFile`, `moveFolder`,
  `moveFilesIn`, `moveFoldersIn`, `deleteFile`, `deleteFolder`, `deleteFilesIn`, `deleteFoldersIn`,
  `emptyFolder`, `createFile`, `createFolder`, `tempFolder`, `createPath`, `getFile`, `getFolder`,
  `getEnv`.
- **num**: `setLocale()`, `getLocale()` -> `nc.config`. **time**: `setLocale()`, `setTimezone()`,
  `getConfig()` -> `nc.config`; `timezones()` -> `timeZones()`.
- **id**: `hash()`, `hmac()`, `safeEqual()` -> `nc.crypto`. **func**: `retry()`, `timeout()`, `to()` ->
  `nc.async`. **http**: `HttpError` -> `nc.errors.HttpError`. **env**: `bool()` -> `boolean()`.
  **obj**: `isEmpty()` -> `nc.is.empty()`, which returns `false` for numbers and booleans.
- **async**: `queue.pending` -> `activeCount`, `queue.size` -> `pendingCount`, `limiter.clearQueue()` ->
  `clear()`.
- **sqlite**: `db.set()` -> `db.upsert()` (it needs a unique conflict column);
  `TableDefinition.options` -> `columns`.

### Fixed

- **async**: `when({ timeout: Infinity })` fired its timeout after about 1 ms. It now means no limit.

### Documentation

- The site is a plain documentation: it opens on the installation, then the configuration, the
  concepts (organisation, conventions, errors, resources), a page per namespace, a generated page of all
  functions, and help (upgrading to 3.0, troubleshooting). The project built page by page, the complete
  examples and the terminal scenes are gone; their addresses redirect to the pages that replace them.

## [2.2.1] - 2026-11-08

### Security

- **logger**: a logged message made of thousands of new lines followed by spaces could block the process
  for seconds while the blank lines around it were trimmed. They are now trimmed in one pass.
- **time**: a format pattern full of `[` (from a configuration file, for instance) was read in quadratic
  time. It is now linear; literals in brackets work as before.
- **cli**: in a Markdown table (`border: "markdown"`), a backslash before a pipe let the pipe end the
  cell. Backslashes are now escaped too.
- **sys**: on Windows, the shell for batch files comes from `ComSpec` only when it names a `cmd.exe`.
- **fs**: `ensureFile()` no longer checks before it writes, so nothing can change in between. It still
  leaves an existing file as it is.

### Documentation

- The site opens on a guide that builds one project page by page, with terminal scenes that show what
  the package really prints, and the API reference has a page per function, method, class and type,
  in English and French.

## [2.2.0] - 2026-11-03

A security release. Three audits went through every module looking for what an attacker could do with the
values a program receives: a request body, a header, a file name, a `.env` in a cloned repository, a log
line. More than fifty problems came out of them, a few serious ones. They are all fixed, each with a test
that failed before. Most fixes change nothing for code that works today, and the ones you could notice are
listed under "Changed". The package also makes use of what Node.js 26 brings.

### Security

- **JWT**: a public key could be used as an HMAC secret when it was read from a file with a BOM, had text
  before its PEM header, or was in DER form, so anyone could sign `HS256` tokens with it. Anything that looks
  like an asymmetric key is now refused as a secret, and `HS*` secrets need at least 32 bytes (RFC 7518).
  An invalid `clockTolerance` or `now` no longer turns the expiry check off, signatures must be written in
  canonical Base64URL, and a `crit` header is refused unless you list it in `options.crit`.
- **sys**: on Windows, an argument passed to an npm command (`npm.cmd`, global shims) could run another
  command (the "BatBadBut" problem). Arguments are now escaped twice for every `.cmd` or `.bat` that passes
  them on, and a line break, which can't be escaped, is refused.
- **SQLite**: `update()`, `delete()` and `increment()` with a filter whose values were all `undefined`
  (`{ id: undefined }`, `{ $or: [{}] }`, `{ id: { notIn: [] } }`) changed or deleted the whole table. They
  now throw. A filter value taken from a JSON body could also become an operator (`{ "ne": "x" }` matched
  every row): the new `operators: "tagged"` option and `SQLite.op` close that door, see "Added".
- **http**: with a `baseURL`, a path like `"https://evil.example"`, `"\\evil.example"` or `"../../admin"`
  left the base and took the client's `auth` header with it. Paths now stay under the base. Responses are
  limited to 100 MB once decompressed (a 500 KB gzip bomb used to fill 512 MB), redirects to another origin
  drop `x-api-key` and the other secret headers, the temporary file of `download()` has an unguessable name,
  and an `HttpError` no longer shows query-string secrets or cookies in its message and `toJSON()`.
- **env**: the `.env` loaded automatically at startup set `NODE_OPTIONS` (code run in every child process),
  `NODE_TLS_REJECT_UNAUTHORIZED` and other dangerous variables. They are now left out, with one warning on
  stderr. `env.parse()` no longer reads `process.env` for `${VAR}`, and a value that expands to more than
  64 KB is refused.
- **Denial of service**: a few hundred bytes could block the process for seconds or minutes in
  `isMimeType()`, the duration parser (`"5m"`, behind every `timeout`, `ttl` and `expiresIn`), `time.add()`,
  the case converters of `str`, the paths of `obj`, a recursive `schema.union()`, `.env` comments and
  expansion, `time.parse()`, `obj.set()` with a key like `"a.4000000000"`, `arr.unzip()`, `num.parseBytes()`
  and `fs.sanitizeFilename()`. All of them are now linear.
- **logger and cli**: a logged value could send escape sequences to the terminal (write to the clipboard,
  change the title, clear the screen), forge a log line with `\r` or `\n`, or be read as markup. They are now
  shown as text, and the colors and links you add with `nc.color` still work. `redact` also covers `Map`,
  `Set` and the causes of errors, and log files are created readable by their owner only.
- **id**: a program started from a startup snapshot (`node --build-snapshot`, single executable
  applications) printed the same ids at each start. They are now drawn again in each process.
- **memoize**: `func.memoize()`, `func.dedupe()` and `cache.wrap()` could give one call the cached result of
  another, for example `{ role: "admin" }` and `{ role: "guest" }` held in a `Set`.
- **fs**: copying or moving a file onto itself, or a folder into itself, deleted it. `copy()` followed
  junctions out of the folder on Windows, `emptyFolder()` emptied the folder a junction pointed to, and
  `sanitizeFilename()` let `COM¹`, `CONIN$` and right-to-left characters through.
- **Smaller fixes**: TOTP secrets need 10 bytes (16 for new ones from `totpSecret()`) and the window is
  capped at 10, `verifyPassword()` refuses hashes that would take minutes, `safeEqual("", "")` is `false`, `str.mask()` no longer shows a short
  secret in full, `isURL()` and `schema.string().url()` refuse text that only parses once cleaned
  (`https://a.com/"><script>`), `sys.open()` only opens web and mail links, and `obj.set()` converts each
  key once, so a key object can't pass the `__proto__` check and then change.

### Added

- **crypto**: Argon2id passwords, with `hashPassword(password, { algorithm: "argon2id" })` (Node.js 24.7 or
  later). The hashes use the standard PHC format, so other libraries can read them. `verifyPassword()` reads
  both kinds, and `needsRehash()` says when a hash should move to the algorithm you ask for.
- **crypto**: `totpStep()` gives the time step of a valid code, and `verifyTOTP({ after })` refuses a code
  that was already used. `verifyJWT()` takes `typ` and `crit`, and `clockTolerance` takes text like `"30s"`.
- **SQLite**: `SQLite.op` builds operators (`SQLite.op.gte(18)`, `SQLite.op.in([1, 2])`) that a value from
  JSON can't imitate, and `new SQLite(path, { operators: "tagged" })` only accepts those. In that mode, a read
  throws on an `undefined` filter value too, so a missing field can't drop its condition.
- **http**: `maxResponseSize`, `allowAbsoluteUrls` and `sensitiveHeaders` options, and the client follows
  redirects itself (`redirect: "follow" | "manual" | "error"`).
- **sys**: `open(target, { protocols, allowUNC })` and `which(command, { cwd })`.
- **schema**: `parse()`, `safeParse()` and `is()` take `{ maxDepth }` (1000 by default), and a value nested
  deeper gets a `"too_deep"` issue instead of a stack overflow.
- **str**: `levenshtein(a, b, { maxDistance })` and `closest(..., { maxDistance })` stop counting early.
- **checker**: `isDataURL(value, { types })` limits the accepted media types.
- **logger**: the `mode` of log files (`0o600` by default).
- **`using`**: watchers, schedules (`every()`, `cron()`), spinners, progress bars, `when()` tasks,
  `dontCrash()`, and the functions returned by `emitter.on()`, `onAny()` and `sys.onShutdown()` work with
  `using` (Node.js 24 and later): they stop at the end of the block.
- **time**: dates can be `Temporal` objects (`Temporal.Instant`, `Temporal.ZonedDateTime`).

### Changed

- **Node.js 22.23.4, 24.22.1, 26.12.1 or a later version of these lines is required** (`engines`). Older
  versions can be crashed by a single malicious HTTP response, which no package can prevent (2.1.1 only
  warned about it). Node.js 25 is not supported.
- **Faster on Node.js 26**: time zones go through `Temporal`, and `time.add()` or `time.startOf()` with a
  zone are more than twice as fast.
- JWT `HS*` secrets shorter than 32 bytes throw a `TypeError`, when signing and when verifying.
- TOTP secrets shorter than 10 bytes throw, `totpSecret()` needs at least 16 bytes, and `window` must be an
  integer from 0 to 10.
- `update()`, `delete()`, `increment()` and `set()` of SQLite throw on an `undefined` filter value, an empty
  `$and` or `$or`, or a filter that matches every row (use `clearTable()` to empty a table).
- `http`: with a `baseURL`, a URL outside it throws a `TypeError` unless you pass `allowAbsoluteUrls: true`,
  and then the client's `auth`, `headers` and `query` stay home. A `params` value of `.` or `..` throws.
  Bodies over 100 MB throw `ERR_RESPONSE_TOO_LARGE`, and `redirect: "error"` throws `ERR_REDIRECT`, which
  is not retried.
- `sys.run()` on Windows rejects a line break in an argument to a `.cmd` or `.bat`. A relative command is
  looked up from `options.cwd`, and `extendEnv: false` without `env` gives an empty environment.
- `sys.open()` throws for a scheme other than `http:`, `https:` and `mailto:`, for a path that doesn't
  exist, for a control character and, on Windows, for a network path or a double quote.
- `env.parse()` only expands `${VAR}` from the text itself and the `env` option: pass `{ env: process.env }`
  for the old behaviour. `env.load()` is unchanged.
- The logger shows control characters as text, indents the lines of a message after the first one even
  without a timestamp (but not for `log()` with no scope and no timestamp, which prints like `console.log`),
  and reads markup in the first argument only. Without colors (and in files), colors
  are removed from logged strings. In JSON, a logged object can't replace `time`, `level`, `scope` or `msg`.
- `color.strip()` also removes `\r`, `\b` and every other control character but tabs and new lines.
- `str.mask()` hides everything when `start` and `end` would show the whole text, `arr.pluck()` and the
  other string iteratees ignore what an item inherits from `Object.prototype`, and `obj.get({}, "toString")`
  is `undefined`.
- `obj.set()` and `obj.unflatten()` make an object, not an array, for a number key above 10000.
- `isURL()` and `schema.string().url()` refuse spaces, double quotes, `<`, `>`, backticks and backslashes, and
  `isEmail()`, `isHostname()`, `isMimeType()` and `isCron()` are stricter on look-alike characters, label
  lengths, line breaks and trailing garbage. `time.cron()` refuses `"*/5/x"` too.
- `memoize`, `dedupe` and `cache.wrap()` compare `Set`, `Map` and class instances given as arguments by
  identity.
- `fs.copyFile()`, `moveFile()`, `copy()`, `move()` and the folder helpers return `false` (or `0`) instead
  of losing data when the destination is the source or inside it.
- `schema.union()` stops checking an option at its first issue, and `is()` stops at the first issue: the
  refinements after it no longer run.
- `crypto.verifyPassword()` throws a `RangeError` for a hash that asks for more work than allowed (scrypt
  with `p` over 16, Argon2 with more than 1 GiB of memory), without doing that work: the password may be
  right, the hash has to be replaced.

### Fixed

- `fs.move()` keeps the destination when the move fails, `findUp({ stopAt })` honors a path with a trailing
  separator or another letter case, and `color.link()` can't be cut short by its own text.
- `fs.moveFilesIn()` deleted every selected file, even one whose copy failed. Now a file that can't be
  copied stays where it is, and `moveFile()` can change only the letter case of a name on Windows and macOS.
- A response body is cancelled when `onDownloadProgress` throws, so the connection doesn't stay open.
- `s.literal(5n)` and enums of bigints report a failure instead of throwing.

### Repository

- Every GitHub Action is pinned to a commit, the jobs keep no git credentials, and CodeQL scans the code and
  the workflows on each pull request. Dependabot keeps the tools up to date.
- `scripts/bench.js` measures 63 hot paths and compares two runs.

## [2.1.1] - 2026-10-30

### Security

- **Update Node.js if your program calls servers you don't control.** Versions of Node.js before 22.23.4,
  24.22.1 and 26.12.1 can be crashed by a single malicious HTTP response (GHSA-xjj6-f33q-929c,
  CVE-2026-109869), in the copy of undici behind their `fetch()`. `nc.http` uses that `fetch()`, so it is
  exposed like any other client: the error can be caught, but the process stops right after, and no code in
  a package can prevent it. The package still accepts older versions of Node.js. Node.js 25 has no fix.

### Documentation

- The reference is now in French too, like the rest of the website, and the landing page and the page for
  an address that does not exist no longer have English left in them.
- A dozen sentences of the JSDoc were wrong or unclear, among them the parameter of `func.throttle()` and
  the options of `fs.move()`, `fs.hashFile()` and `fs.sanitizeFilename()`. Your editor now shows the right ones.

## [2.1.0] - 2026-10-12

Every module was read again, line by line. The result: about sixty new functions and options, a hot path
that is several times faster almost everywhere, a long list of edge cases fixed, and a new documentation
website. Nothing has to change in a project that used 2.0 the documented way. The few behaviours that
did change are listed under "Changed".

### Added

- **logger**: `redact` hides the keys you name in everything that is logged, `onLog` receives each entry
  (`LogEntry`) to forward it to another service, and `DEBUG=db,http:*` chooses which scopes print their
  debug lines.
- **fs**: `fs.findUp()` (also `nc.findUp()`) walks up the folders to find a file, `writeFile()` and
  `writeJSON()` take `fsync` to wait for the disk, and watchers emit `"error"`.
- **checker**: `isHostname`, `isMACAddress`, `isIBAN`, `isE164`, `isObjectId`, `isULID`, `isDataURL`,
  `isMimeType`, `isTimeZone`, `isLocale`, `isCron` and `isASCII`.
- **env**: `env.example()` writes a `.env.example` from your specification, and `load({ cascade })` reads
  `.env`, `.env.local`, `.env.{mode}` and `.env.{mode}.local` in the usual order.
- **schema**: `pipe()`, `discriminatedUnion()`, `toJSONSchema()`, object `required()`, `merge()` and
  `keyof()`, number `gt()`, `lt()` and `safe()`, string `date()`, `slug()`, `hex()`, `base64()`, `ulid()`,
  `semver()` and `hostname()`. `safeParse()` gives the list of `issues` without building an error.
- **http**: `params` fills a path such as `"users/:id"`, `schema` validates the response and gives
  `data` its type,
  `cookies` lists every `Set-Cookie`, headers can be a `Headers` object or pairs, and retries take `jitter`
  and text delays (`"2s"`).
- **SQLite**: filters and sorts on JSON paths (`"settings.theme"`), `paginate()`, `increment()`,
  `onConflict` for `insert()` and `insertMany()`, `defaultExpression` for columns,
  `transaction({ immediate })`, a `synchronous` option, and reads from views and temporary tables.
- **time**: `time.parse()` reads a date from text with a pattern, `isSame()`, `range()`, `fromUnix()`, the
  `Do` and `z` tokens, and `formatDuration()` accepts text such as `"90m"`.
- **id**: `uuidv5()`, `objectId()` and `prefixed()`.
- **crypto**: `verifyHmac()` for webhook signatures, `generateKeyPair()`, and JSON Web Tokens signed with
  RSA, ECDSA or Ed25519 keys (`RS256`, `PS256`, `ES256`, `EdDSA`...).
- **cli**: `cli.tree()`, `cli.spin()` runs a promise under a spinner, `args()` learns commands
  (`commands`), `env` fallbacks, `examples` in the help and `choices` for numbers. Tables accept cells of
  several lines. Menus understand Home, End, Page Up, Page Down and Escape.
- **color**: `color.truncate()` cuts colored text to a width without breaking its colors.
- **sys**: `shutdown()`, `freePort()` and `localIP()`.
- **func**: `batch()` groups calls into one, `dedupe()` shares a call that is already running, and
  `pipeAsync()`.
- **async**: `parallel()`, `rateLimit()` and `abortable()`.
- **Cache**: `getOrSet(..., { staleWhileRevalidate })` answers with the old value while the new one loads,
  and `resetStats()`.
- **Emitter**: `on()` and `once()` take `{ signal }`, and `listeners()`.
- **str**: `upperFirst`, `lowerFirst`, `humanize` and `chunk`. **num**: `pad`, `percentChange` and
  `product`. **arr**: `duplicates`, `xor`, `takeWhile`, `dropWhile` and `toSentence`. **obj**: `update`,
  `sortKeys` and `paths`.
- **Durations are text everywhere.** The last options that only took milliseconds (`debounce`, `throttle`,
  `memoize`, `retry`, `timeout`, `delay`, `waitFor`...) accept `"5m"` or `"1.5s"` like the rest of the
  package.
- Errors serialize with `JSON.stringify()` (name, code, message, fields and cause), and `instanceof` works
  across two copies of the package.

### Faster

Measured on the same machine, before and after, with Node 24.

| Operation | Speedup |
| --- | --- |
| `nc.info()` | 124x |
| `time.parseDuration("5m")` | 68x |
| `str.plural()` | 57x |
| `time.format()` with month and day names | 39x |
| `id.code()` | 39x |
| `id.uuidv7()` | 28x |
| `num.format()` | 23x |
| `checker.isIP()` | 19x |
| `obj.get()` with a dot path | 14x |
| `emitter.emit()` | 10x |
| `schema.is()` on invalid data | 9x |
| `schema.safeParse()` on invalid data | 5x |
| `db.get()` and `db.getAll()` | 3x to 4x |

`sys.which("node")` went from 23 ms to 0.13 ms on Windows. What is slow in JavaScript (`Intl` objects,
random bytes, stack traces, prepared statements) is now created once and reused.

### Changed

Behaviours that differ from 2.0. Each one fixes something that was wrong or unsafe.

- **logger**: `DEBUG=name` only turns on the debug lines of the scopes it names (it used to turn on all
  of them). `DEBUG=*`, `DEBUG=1` and `LOG_LEVEL=debug` show everything.
- **time**: `startOf()`, `endOf()`, `add()` and `diff()` follow `setTimezone()` instead of the system zone.
  Adding whole days or weeks keeps the time of day when the clocks change in between (it added 24 hours
  per day); `"24h"` stays exact. `add(date, "soon")` throws a `TypeError` (unreadable text used to add
  nothing), and so does a unit that does not exist (it was read as milliseconds).
- **crypto**: `decrypt()` always fails with a `NodeComfortError` whose code is `ERR_DECRYPT` (malformed
  input used to throw a `TypeError`), and refuses shortened authentication tags. `hash()` and `hmac()`
  throw a `TypeError` for `null`, `undefined`, plain objects and empty secrets. `safeEqual()` returns
  `false` when a value is missing. A wrong key type for a token is a `TypeError`, and the algorithms a
  token may use follow from the key that verifies it.
- **cli**: leaving a menu or a password prompt with Ctrl+C or Escape rejects with an `AbortError`.
  `cli.table([])` returns `""`. The
  `LineReader` type is gone from the public types.
- **http**: the query and headers of a call are added to those of the client instead of replacing them.
  A request whose body is a stream is never retried. With `responseType: "stream"` the timeout stops when
  the headers arrive. `download()` writes to a temporary file first, so a failed download never destroys
  the file that was there.
- **schema**: `pick()`, `omit()`, `partial()` and `extend()` keep `strict()`. Names inherited from
  `Object.prototype` (`toString`, `constructor`) are never read from the input.
- **SQLite**: a column whose default is `CURRENT_TIMESTAMP` gets the time of the insert (it used to store
  that text), and with `dates: true` the dates SQLite writes itself are read as UTC. Columns of joins and renamed columns are converted like the others, with Node 22.16 or later.
- **env**: in `load()`, the first file that defines a variable wins, whatever `override` says. `override`
  only decides whether files may replace what was already in the environment. A file you load yourself
  wins over the `.env` loaded at startup, so `.env.local` and `cascade` work without turning anything off.
  A reference such as `${HOST}` takes the value `HOST` really ends up with.
- **sys**: `run()` rejects on a timeout it cannot read (it used to mean no timeout), and on Windows a
  timeout or an abort stops the whole process tree.
- **fs**: an atomic write keeps the permissions of the file it replaces.
- **func**: `retry()` stops as soon as the function is aborted. `memoize()` no longer confuses
  `f(undefined)` with `f(null)`, and accepts `bigint` arguments.
- **num**: `min()` and `max()` return `NaN` when one value is `NaN`, like `Math.min()`. `sum([0.1, 0.2, 0.3])`
  is `0.6`.
- **obj**: `isEmpty()` looks inside a `Map` and a `Set`, and is `false` for a `Date`, a `RegExp` and an
  `Error`. `unset()` on an array index removes the item instead of leaving a hole. `clone()` keeps class
  instances and copies buffers. `merge()` never shares a nested object with its inputs.
- **checker**: `isEmpty()` is `false` for a `Date`, a `RegExp` and an `Error`.
- **utils**: `JSONString()` never throws, and writes an error with its name, message and stack.

### Fixed

- Timers longer than 24.8 days (`wait("30d")`, cache expiry, `timeout()`) no longer fire at once.
- Object helpers (`pick`, `omit`, `filter`, `mapValues`, `flatten`, `groupBy`, `keyBy`, `countBy`, `props`,
  `env.parse`...) are safe with keys named `__proto__`, `constructor` or `toString`.
- `safeEqual()` no longer reveals the length of the secret.
- `str.stripTags()` leaves `a < b and c > d` alone, `unescapeHTML()` accepts invalid code points,
  `capitalize()` handles letters outside the basic plane, and padding counts what you see.
- `num.formatBytes()` and `num.abbreviate()` change unit when rounding reaches the next one (`"1 MB"`,
  not `"1024 KB"`).
- `isYesterday()` and `isTomorrow()` are right on the days the clocks change.
- `cache.getOrSet()` respects a `delete()`, a `clear()` or a `set()` made while the value was loading.
- A shutdown handler that never finishes can no longer let the process end with a success code.
- `sys.run()` and `sys.exec()` settle after a timeout or an abort even when something the command started
  keeps its output open. They used to wait for it.
- An async `onLog` hook that fails no longer stops the process.
- Deleting a watched folder on Windows sent events without end. The watcher now reports it once and stops.
- `http.download()` reports a connection cut in the middle as an `HttpError` with the code `ERR_NETWORK`.
- `str.truncate()` never returns more than the length asked for, even when the omission is longer.
- `emitter.off()` removes a listener added with `once()`.
- `http` keeps every `Set-Cookie` header and reads the status of an error response in all cases.
- Tables no longer fail on very large inputs, and progress bars print labels that contain `$`.

### Documentation

- A new website, in English and in French, with a search, a page for every namespace generated from the
  types, and a landing page whose examples are real files, run at every build.
- The old addresses (`/guide/logger.html`, `/api/str.html`) redirect to the new pages.
- `docs/API.md` is gone: the reference lives on the website, and in your editor.

## [2.0.0] - 2026-09-12

node-comfort becomes a complete, zero-dependency standard library for Node.js: 23 namespaces and classes,
more than 500 documented and typed functions, and an editor experience checked on every commit.

### Security

- **Prototype pollution fixed** in `obj.set()` and `obj.unflatten()` (1.2.0). A path such as
  `"__proto__.isAdmin"` coming from user input could modify `Object.prototype`. Every object helper
  (`set`, `unset`, `merge`, `mergeWith`, `defaults`, `unflatten`, `clone`, `fromEntries`...) now ignores
  `__proto__`, `constructor` and `prototype` keys. **Upgrade if you pass user-controlled paths or objects
  to these functions.**
- The 1.x filesystem helpers searched the whole folder tree for a file with the same name when a relative
  path did not exist, which could read, overwrite or delete the wrong file. This implicit search is gone
  (see `fs` below).
- `id.code()` no longer has a modulo bias (rejection sampling).

### Breaking changes

Each item explains what to change. Most projects only need the SQLite and Node.js items.

1. **Node.js 22.13 or newer is required** (`engines`). Node 20 reaches end of life, and 1.x already
   required `node:sqlite`, which is only available without a flag since Node 22.13.
2. **Deep imports are no longer allowed**: the package defines an `exports` map. Replace
   `require("@ix-xs/node-comfort/src/Logger")` by `require("@ix-xs/node-comfort").logger`, or by the
   official entry point of the namespace: `require("@ix-xs/node-comfort/logger")`.
3. **SQLite methods throw instead of returning `{ error }`.** Failures throw a `nc.errors.SQLiteError`
   (with `sql` and `sqliteCode`, for example `"SQLITE_CONSTRAINT_UNIQUE"`). Success values are unchanged.
   ```js
   // 1.x
   const result = await db.insert("users", data);
   if (result.error) console.error(result.error);
   // 2.0
   try {
     db.insert("users", data);
   } catch (error) {
     if (error.sqliteCode === "SQLITE_CONSTRAINT_UNIQUE") console.error("Email already used");
   }
   ```
   `db.transaction()` re-throws the error after rolling back (it used to return `{ error }`).
4. **SQLite methods are synchronous.** They return values directly, like the underlying engine. `await`
   keeps working, but `.then()` chains on their results must be removed. `db.transaction()` still accepts
   async callbacks (it then returns a promise).
5. **`db.getAll()` no longer limits to 50 rows and no longer sorts by default.** Pass `{ limit: 50 }` to keep
   a limit, and `{ orderBy: "id", direction: "DESC" }` to keep the old order. When `orderBy` is given without
   `direction`, the order is now ascending (it was descending).
6. **SQLite tables are read from the database file.** 1.x only knew the tables created with `createTable()`
   in the same process (`get()` returned `undefined` and `getAll()` returned `[]` for the others). Tables are
   now found through `sqlite_master`, and an unknown table throws a `SQLiteError`.
7. **SQLite `BOOLEAN` and `JSON` columns are converted.** Reading a `BOOLEAN` column returns `true`/`false`
   (it returned `1`/`0`) and a `JSON` column returns the parsed value. Writing booleans, objects, arrays and
   dates now works (1.x threw "cannot be bound"). Disable with `new nc.SQLite(path, { booleans: false, json: false })`.
8. **`warn`, `error` and `fatal` logs are written to stderr**, like `console.warn` and `console.error`.
   Colors are disabled when the output is not a terminal (files, pipes, CI logs) and with `NO_COLOR`;
   use `FORCE_COLOR=1` to force them.
9. **Logger markup: `overline` draws a real overline.** It used to strike the text through; use
   `strikethrough` for that.
10. **`func.timeout()` rejects with a `nc.errors.TimeoutError`.** It is still an `Error` with the same
    message; only `error.name` (`"TimeoutError"`) and `error.code` (`"ETIMEDOUT"`) are new.
11. **`num.round()` rounds negative halves away from zero** (`-2.5` gives `-3`, it gave `-2`), consistently
    with positive numbers, and never returns `-0`. Decimal precision is fixed: `round(1.005, 2)` is `1.01`.
12. **`str.length()`, `str.reverse()`, `str.truncate()` and `str.center()` count graphemes**, not UTF-16
    code units: `str.length("👨‍👩‍👧")` is `1`, and emoji or accents are never cut in half.
13. **The filesystem helpers no longer search the folder tree** when a relative path does not exist
    (see Security). Use the new `nc.find("config.json")` to search explicitly.
14. **`dontCrash()` only removes the listeners it added.** 1.x removed every `uncaughtException`, `exit`
    and signal listener of the process, including those of other libraries. Calling it again replaces the
    previous handlers, and the returned controller has `dispose()`.
15. **Stricter or more complete validators**: `isEmail()` accepts international addresses but rejects
    consecutive or trailing dots; `isUUID()` accepts versions 1 to 8 and the nil/max UUIDs (use
    `{ version }` to restrict); `isURL()` accepts an options object (`protocols`, `requireTld`).
16. **`JSONString()` converts `Map` to objects and `Set` to arrays** (they gave `{}`), and an object used
    twice is serialized twice instead of being replaced by `"[Circular]"` (only real cycles are).

### Deprecated

- `id.hash()`, `id.hmac()` and `id.safeEqual()` moved to `nc.crypto` (same signatures). The aliases keep
  working and will be removed in 3.0.0.

### Added

**Packaging and editor experience**
- Lazy loading: `require("@ix-xs/node-comfort")` takes about 3 ms, and each namespace is loaded the first
  time it is used. A script that only logs never loads the database, the HTTP client or the crypto code.
- An entry point per namespace (`@ix-xs/node-comfort/str`, `/http`, `/sqlite`...), which keeps ES module
  imports light and makes bundling easier.
- A documentation website at https://ix-xs.github.io/node-comfort/: guides for every namespace, the full
  API reference, recipes, and search.
- Complete TypeScript declarations generated from the JSDoc: hover documentation with examples for every
  function, parameter and option, completion after `nc.` and `nodeComfort.`, auto-import of `nc`,
  `nodeComfort` and every flat helper, type guards, typed dot paths, schema inference, generic caches,
  typed events, SQLite columns suggested in `where` filters.
- ES module named imports (`import { str, isEmail, nc } from "@ix-xs/node-comfort"`) and
  `const { nc } = require(...)`.
- `docs/API.md`, a complete API reference generated from the types.
- Tests (`node --test`) and CI on Linux, macOS and Windows with Node 22, 24 and the latest release;
  editor checks with TypeScript 5.9, 6 and 7.

**New namespaces and classes**
- `nc.crypto`: `hashPassword`/`verifyPassword`/`needsRehash` (scrypt), `encrypt`/`decrypt` (AES-256-GCM),
  `signJWT`/`verifyJWT`/`decodeJWT` (HS256/384/512), `totp`/`verifyTOTP`/`totpSecret`/`totpURI` (2FA),
  `hash`, `hmac`, `safeEqual`, `generateKey`, `randomBytes`, `randomInt`, `toBase64`, `fromBase64`.
- `nc.color`: chainable terminal colors (`color.red.bold("x")`), hex/RGB/256 colors, automatic level
  detection and downgrade, `strip`, `width`, `link`, `gradient`, `create`.
- `nc.cli`: typed `args` with generated `--help`, `prompt`, `password`, `confirm`, `select`,
  `multiselect`, `spinner`, `progress`, `table`, `box`, `isInteractive`, `size`, `clear`.
- `nc.sys`: `run` (no shell, Windows-safe arguments), `exec`, `which`, `open`, `onShutdown` (graceful
  shutdown), `isWindows`, `isMac`, `isLinux`, `isCI`, `isDocker`, `isWSL`, `info`, `memory`.
- `nc.async`: `map`/`forEach`/`filter` with a concurrency limit, `series`, `limit`, `queue` (priorities,
  timeouts), `mutex`, `deferred`, `settle`, `props`, `poll`, `sleep`.
- `nc.schema`: schema validation with TypeScript inference (`string`, `number`, `boolean`, `bigint`, `date`,
  `literal`, `enum`, `array`, `object`, `union`, `tuple`, `record`, `lazy`, `instanceOf`, `custom`, `coerce`,
  `refine`, `transform`, `default`, `catch`...).
- `nc.http`: HTTP client on top of `fetch` with JSON, query objects, auth, timeouts, retries with
  `Retry-After`, hooks, clients (`create`/`extend`), downloads with progress.
- `nc.env`: `.env` parser and loader, typed getters (`number`, `bool`, `port`, `url`, `duration`, `list`,
  `json`, `oneOf`) and `validate()` reporting every invalid variable at once. `NODE_COMFORT_DOTENV=false`
  disables the automatic `.env` loading.
- `nc.errors`: `NodeComfortError`, `AssertionError`, `TimeoutError`, `AbortError`, `ValidationError`,
  `HttpError`, `JWTError`, `ProcessError`, `SQLiteError`, each with a stable `code`.
- `nc.Cache`: LRU cache with TTL, `getOrSet` (concurrent loads shared), `wrap`, `prune`, `stats`.
- `nc.Emitter`: typed event emitter with `once`, `onAny`, `emitAsync`, `waitFor`, `iterate`.

**Existing modules**
- Logger: `trace`, `fatal` and `silent` levels, `LOG_LEVEL`, `LOG_FORMAT=json`, structured fields,
  `createLogger` with scope, file output with rotation, `child` (its `fields` are added to the parent's,
  for per-request loggers), `table`, `box`, `divider`, markup colors in
  hex and RGB, `setLevel`, `configure`; every function returns the logger for chaining.
- FS: `glob` (relative patterns, or absolute ones that search where they point), `find`, `readLines`,
  `writeFile` (atomic), `ensureFolder`, `ensureFile`, `touch`, `remove`,
  `copy`, `move`, `isFile`, `isFolder`, `folderSize`, `tempFolder`, `sanitizeFilename`, chunked
  `hashFile`, `readJSON` with comments, atomic `writeJSON`, debounced `watch`.
- Checker: about 30 new guards (`isIP`, `isPort`, `isSemver`, `isJWT`, `isHexColor`, `isBase64`,
  `isCreditCard`, `isArrayOf`, `isOneOf`, `isClass`, `isBlank`...), `assert` and `assertType`.
- `str`, `num`, `arr`, `obj`, `func`, `time`, `id`: more than 120 new functions, among them `str.dedent`,
  `str.wrap`, `str.plural`, `str.closest`, `str.mask`, `num.currency`, `num.percentile`, `num.parseBytes`,
  `arr.paginate`, `arr.windows`, `arr.cartesian`, `obj.diff`, `obj.mergeWith`, `func.pipe`,
  `time.setLocale`/`time.setTimezone` (every date function in any language and time zone),
  `time.calendar`, `time.cron`, `time.every`, `time.nextRun`, `id.uuidv7`, `id.snowflake`.
- `num.setLocale()` sets the default language of `format`, `currency`, `percent`, `abbreviate`,
  `ordinal` and `formatBytes`, like `time.setLocale()` does for dates.
- SQLite: rich `where` operators (`gt`, `in`, `like`, `between`, `$or`...), `insertMany`, `exists`,
  `tables`, `columns`, `hasTable`, `table()` handles, `migrate()` (versioned with `user_version`),
  `backup()`, `vacuum()`, `iterate()`, `fn()` (SQL functions in JavaScript), nested transactions with
  savepoints, prepared statement cache, `readOnly`/`busyTimeout` options, `using` support.

### Fixed

- `const { merge } = nc.obj` (and any destructured helper) threw because functions relied on `this`.
- `titleCase()` broke words with accented letters.
- Logger groups were not indented consistently, and logging a circular object crashed.
- `unescapeHTML()` now decodes numeric entities (`&#39;`, `&#x27;`) and `&nbsp;`.
- `memoize()` no longer keeps rejected promises: a failed call is retried next time.
- `watch()` follows the real path of what it watches, so a short (8.3) or symlinked path no longer
  crashes the watcher on Windows.
- Dates, maps, sets and plain objects coming from a worker or a `vm` context are recognized by
  `obj`, `schema`, `time`, `checker.isPlainObject` and `JSONString` (1.x compared prototypes, which
  are not shared between realms).

### Migration checklist

1. Upgrade Node.js to 22.13+.
2. Replace deep imports by the namespaces (`nc.logger`, `nc.fs`...).
3. SQLite: replace `if (result.error)` checks by `try/catch`, add `{ limit, orderBy, direction: "DESC" }`
   where you relied on the old `getAll()` defaults, and check code that compared `BOOLEAN` columns to `1`/`0`.
4. If you parse your application's output, remember that warnings and errors now go to stderr.
5. Replace `nc.id.hash/hmac/safeEqual` by `nc.crypto.hash/hmac/safeEqual` (optional until 3.0).

## [1.2.0]

### Added

- Namespaces `str`, `num`, `arr`, `obj`, `func`, `time` and `id`.
- Checker: 22 new guards (`isEmail`, `isURL`, `isUUID`, `isEmpty`, `isPlainObject`...).
- Logger: `info`, `success`, `warn`, `error` and `debug` levels.
- FS: `readJSON`, `writeJSON`, `appendFile`, `exists`, `stat`, `fileSize`, `hashFile`, `emptyFolder`.
- SQLite: `:memory:` databases.

### Fixed

- SQLite: the folder of the database was created in one place and the file opened in another.

[2.1.1]: https://github.com/ix-xs/node-comfort/compare/v2.1.0...v2.1.1
[2.1.0]: https://github.com/ix-xs/node-comfort/compare/v2.0.0...v2.1.0
[2.0.0]: https://github.com/ix-xs/node-comfort/compare/v1.2.0...v2.0.0
[1.2.0]: https://github.com/ix-xs/node-comfort/releases/tag/v1.2.0
