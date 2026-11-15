const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const ts = require('typescript');

// Execute the actual TS modules with isolated storage/browser adapters. Never contacts Blob.
function load(file, overrides = {}, globals = {}, memo = new Map()) {
  const filename = path.resolve(file);
  if (memo.has(filename)) return memo.get(filename);
  const module = { exports: {} };
  memo.set(filename, module.exports);
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  vm.runInNewContext(code, {
    module, exports: module.exports, console, URL, Response, Promise, Date,
    process: { env: { BLOB_READ_WRITE_TOKEN: 'test-only' }, cwd: () => process.cwd() },
    require(id) {
      if (Object.hasOwn(overrides, id)) return overrides[id];
      if (id.startsWith('.')) return load(path.resolve(path.dirname(filename), `${id}.ts`), overrides, globals, memo);
      return require(id);
    },
    ...globals,
  }, { filename });
  return module.exports;
}

function storage() {
  const cache = new Map();
  const counts = { head: 0, get: 0, put: 0 };
  let value = { title: 'Original' };
  let failure;
  let options;
  class BlobNotFoundError extends Error {}
  const api = load('lib/blobJson.ts', {
    '@vercel/blob': {
      BlobNotFoundError,
      async head() {
        counts.head++;
        await Promise.resolve();
        if (failure) throw failure;
        return { url: 'https://example.test/settings.json', etag: String(counts.put) };
      },
      async put(_pathname, body, config) {
        counts.put++;
        assert.equal(config.addRandomSuffix, false);
        assert.equal(config.allowOverwrite, true);
        value = JSON.parse(body);
      },
    },
    'node:fs': { promises: { async readFile() { throw new Error('No local snapshot'); } } },
    'next/cache': {
      unstable_cache(fn, keys, config) {
        options = config;
        const key = keys.join('|');
        return async () => {
          if (cache.has(key)) return cache.get(key);
          const result = await fn();
          cache.set(key, result);
          return result;
        };
      },
      revalidateTag() { cache.clear(); },
    },
  }, {
    console: { error() {} },
    fetch: async () => { counts.get++; return Response.json(value); },
  });
  const read = (strict = false) => api.loadStored({
    blobPath: 'site/test.json', localPath: 'unused', parse: v => v,
    fallback: () => ({ title: 'Fallback' }), strict,
  });
  return { api, counts, read, options: () => options, fail: e => { failure = e; }, BlobNotFoundError };
}

test('20 concurrent cold renders share one HEAD and one GET; warm reads do no I/O', async () => {
  const s = storage();
  await Promise.all(Array.from({ length: 20 }, () => s.read()));
  await s.read(true);
  assert.deepEqual(s.counts, { head: 1, get: 1, put: 0 });
  assert.equal(s.options().revalidate, 86400);
});

test('saving invalidates cached settings and the next reader sees the change', async () => {
  const s = storage();
  await s.read();
  await s.api.saveStored({ blobPath: 'site/test.json', localPath: 'unused', value: { title: 'Updated' } });
  assert.equal((await s.read(true)).title, 'Updated');
  assert.deepEqual(s.counts, { head: 2, get: 2, put: 1 });
});

test('blocked Blob falls back publicly, blocks admin, and suppresses repeated requests', async () => {
  const s = storage();
  s.fail(new Error('Quota exceeded'));
  assert.equal((await s.read()).title, 'Fallback');
  await assert.rejects(s.read(true), /Quota exceeded/);
  await s.read();
  assert.equal(s.counts.head, 1);
});

test('a missing document uses defaults even for the administrator', async () => {
  const s = storage();
  s.fail(new s.BlobNotFoundError());
  assert.equal((await s.read(true)).title, 'Fallback');
});

test('browser requests are deduplicated, expire, and retry after failures', async () => {
  let calls = 0, fail = false, now = 0;
  const api = load('lib/publicDataClient.ts', {}, {
    Date: class extends Date { static now() { return now; } },
    fetch: async () => { calls++; return Response.json({ products: [] }, { status: fail ? 503 : 200 }); },
  });
  await Promise.all([api.readPublicCatalog(), api.readPublicCatalog()]);
  await api.readPublicCatalog();
  assert.equal(calls, 1);
  now = 61_000;
  fail = true;
  await assert.rejects(api.readPublicCatalog());
  fail = false;
  await api.readPublicCatalog();
  assert.equal(calls, 3);
});

function imageHarness(encode) {
  const attempts = [];
  let closed = false;
  const canvas = {
    width: 0, height: 0,
    getContext: () => ({ drawImage() {}, fillRect() {} }),
    toBlob(callback, type, quality) {
      attempts.push({ width: canvas.width, height: canvas.height, type, quality });
      callback(encode(attempts.length, type));
    },
  };
  const api = load('lib/optimizeImage.ts', {}, {
    document: { createElement: () => canvas },
    createImageBitmap: async (_file, options) => {
      assert.equal(options.imageOrientation, 'from-image');
      return { width: 4000, height: 3000, close() { closed = true; } };
    },
  });
  return { api, attempts, closed: () => closed };
}

test('photos are resized and compressed before upload and bitmap memory is released', async () => {
  const h = imageHarness(n => ({ type: 'image/webp', size: n === 1 ? 800_000 : 400_000 }));
  const result = await h.api.optimizeImage({ type: 'image/jpeg', size: 5_000_000 });
  assert.equal(result.size, 400_000);
  assert.equal(h.attempts[0].width, 1600);
  assert.equal(h.attempts[0].height, 1200);
  assert.equal(h.attempts[1].quality, 0.7);
  assert.equal(h.closed(), true);
});

test('compression reduces dimensions if adjusting quality is not enough', async () => {
  const h = imageHarness(n => ({ type: 'image/webp', size: n <= 3 ? 900_000 : 300_000 }));
  await h.api.optimizeImage({ type: 'image/png', size: 5_000_000 });
  assert.equal(h.attempts[3].width, 1280);
});

// Safari on iPhone ignores image/webp in toBlob and hands back a PNG.
const noWebp = (size) => (_n, type) => ({ type: type === 'image/webp' ? 'image/png' : type, size: size(type) });

test('browsers without WebP encoding fall back to JPEG for photos', async () => {
  const h = imageHarness(noWebp(() => 300_000));
  const result = await h.api.optimizeImage({ type: 'image/jpeg', size: 5_000_000 });
  assert.equal(result.type, 'image/jpeg');
  assert.equal(h.attempts.filter(a => a.type === 'image/webp').length, 1);
  assert.equal(h.api.imageExtension(result), 'jpg');
  assert.equal(h.closed(), true);
});

test('without WebP, small transparent images stay PNG and large ones become JPEG', async () => {
  const small = imageHarness(noWebp(() => 300_000));
  const logo = await small.api.optimizeImage({ type: 'image/png', size: 200_000 });
  assert.equal(logo.type, 'image/png');

  const big = imageHarness(noWebp(type => (type === 'image/png' ? 5_000_000 : 300_000)));
  const screenshot = await big.api.optimizeImage({ type: 'image/png', size: 8_000_000 });
  assert.equal(screenshot.type, 'image/jpeg');
});

test('failed encoders and oversized sources are rejected instead of uploading originals', async () => {
  const h = imageHarness(() => null);
  await assert.rejects(h.api.optimizeImage({ type: 'image/png', size: 1000 }), /comprimir/);
  assert.equal(h.closed(), true);
  await assert.rejects(h.api.optimizeImage({ type: 'image/jpeg', size: 31 * 1024 * 1024 }), /30 MB/);
});
