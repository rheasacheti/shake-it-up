import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";

const projectRoot = resolve(fileURLToPath(new URL("..", import.meta.url)));
const workerPath = resolve(projectRoot, "dist/server/index.js");
const manifestPath = resolve(projectRoot, "dist/.openai/hosting.json");

const [source, manifest] = await Promise.all([
  readFile(workerPath, "utf8"),
  readFile(manifestPath, "utf8"),
]);
JSON.parse(manifest);

// A data URL forces ESM parsing even though the generated output has no package.json.
const moduleUrl = `data:text/javascript;base64,${Buffer.from(source).toString("base64")}`;
const workerModule = await import(moduleUrl);
assert.equal(
  typeof workerModule.default?.fetch,
  "function",
  `${pathToFileURL(workerPath)} must export default.fetch`,
);

// Exercise the actual packaged HTTP entry point and embedded files.
for (const [path,type] of [['/','text/html'],['/app.js','application/javascript'],['/style.css','text/css'],['/favicon.svg','image/svg+xml']]) {
  const response=await workerModule.default.fetch(new Request('https://artifact.test'+path),{});
  assert.equal(response.status,200,path+' must be embedded');
  assert.ok(response.headers.get('content-type').startsWith(type));
  assert.ok((await response.text()).length>20);
}
const unauthenticated=await workerModule.default.fetch(new Request('https://artifact.test/api/state'),{});
assert.equal(unauthenticated.status,401);
assert.ok(unauthenticated.headers.get('content-security-policy').includes('https://www.youtube-nocookie.com'));

console.log("Artifact is valid ESM; embedded assets, private API, and media policy checks passed");
