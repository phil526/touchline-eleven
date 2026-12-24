// Small local-only WebGL check. No reference projects are executed.
const assert = require('node:assert/strict');
const {execFileSync} = require('node:child_process');
const path = require('node:path');
const {chromium} = require('playwright-core');
const build = path.dirname(require.resolve('three'));
const capture = path.resolve(__dirname, '../.agents/skills/nano-code2video/assets/capture.cjs');
new (require('node:vm').Script)(require('node:fs').readFileSync(capture, 'utf8'), {filename:capture});
console.log('Three.js, Playwright Core and NVIDIA capture script syntax OK');
if (!process.argv.includes('--render')) process.exit(0);

async function test() {
  const executablePath = process.env.CHROMIUM || execFileSync('which', ['chromium'], {encoding:'utf8'}).trim();
  const browser = await chromium.launch({executablePath, headless:true, args:['--use-angle=swiftshader']});
  try {
    const page = await browser.newPage();
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
    await page.route('**/*', route => {
      const url = new URL(route.request().url());
      if (url.origin !== 'https://visual-test.invalid') return route.abort();
      if (url.pathname === '/') return route.fulfill({contentType:'text/html', body:'<!doctype html><title>WebGL test</title>'});
      if (['/three.module.js','/three.core.js'].includes(url.pathname))
        return route.fulfill({path:path.join(build, url.pathname.slice(1)), contentType:'text/javascript'});
      return route.fulfill({status:204});
    });
    await page.goto('https://visual-test.invalid/');
    const result = await page.evaluate(async () => {
      const T = await import('/three.module.js');
      const renderer = new T.WebGLRenderer({antialias:false});
      renderer.setSize(96, 96);
      const gl = renderer.getContext();
      const scene = new T.Scene();
      const camera = new T.PerspectiveCamera(48, 1, 0.1, 10);
      camera.position.z = 3;
      const mesh = new T.Mesh(new T.BoxGeometry(1.3, 0.8, 0.4), new T.MeshNormalMaterial());
      scene.add(mesh);
      function frame(t) {
        mesh.rotation.set(0.23, t, 0);
        renderer.render(scene, camera);
        const rgba = new Uint8Array(96 * 96 * 4);
        gl.readPixels(0, 0, 96, 96, gl.RGBA, gl.UNSIGNED_BYTE, rgba);
        if (gl.getError() || gl.isContextLost()) throw Error('WebGL readback failed');
        return rgba;
      }
      const first = frame(0), next = frame(0.8), reset = frame(0);
      const draws = renderer.info.render.calls;
      mesh.geometry.dispose();
      mesh.material.dispose();
      const geometries = renderer.info.memory.geometries;
      renderer.dispose();
      return {draws, geometries, visible:first.some((v,i) => i%4 !== 3 && v > 0),
        changed:next.some((v,i) => v !== first[i]), repeatable:first.every((v,i) => v === reset[i])};
    });
    assert.deepEqual(errors, []);
    assert.deepEqual(result, {draws:1, geometries:0, visible:true, changed:true, repeatable:true});
    console.log('Chromium WebGL2 software render OK', result);
  } finally {
    await browser.close();
  }
}
test().catch(error => { console.error(error); process.exitCode = 1; });
