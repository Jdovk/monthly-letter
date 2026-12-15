import assert from "node:assert/strict";
import fs from "node:fs";
import vm from "node:vm";
import path from "node:path";

const root = process.cwd();
const html = fs.readFileSync(path.join(root, "index.html"), "utf8");

assert.match(html, /<title>Moon & Lune — The Clockwork Sea<\/title>/, "page title should match current edition");
assert.equal((html.match(/<script\b/g) || []).length, (html.match(/<\/script>/g) || []).length, "script tags should be balanced");

const ids = [...html.matchAll(/\bid="([^"]+)"/g)].map(m => m[1]);
assert.equal(new Set(ids).size, ids.length, "HTML IDs should be unique");
const missingIds = [...new Set([...html.matchAll(/getElementById\("([^"]+)"\)/g)].map(m => m[1]).filter(id => !ids.includes(id)))];
assert.deepEqual(missingIds, [], "all statically referenced DOM IDs should exist");

const scripts = [...html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/gi)].map(m => m[1]).filter(s => s.trim());
assert.ok(scripts.length, "at least one inline script should exist");
for (const script of scripts) new vm.Script(script, { filename: "index.html:inline-script" });

const sceneMatch = html.match(/const scenes=(\[[\s\S]*?\]);\s*let index=/);
assert.ok(sceneMatch, "story scene data should be present");
const scenes = vm.runInNewContext(sceneMatch[1]);
assert.ok(scenes.length >= 8, "story should contain a substantial number of scenes");
assert.equal(scenes.at(-1).letter, true, "the personal letter must be the final scene");
assert.ok(scenes.slice(0, -1).every(s => s.title && s.body && s.image), "every story scene should have a title, text, and background image");

assert.match(html, /src="assets\/music\/background\.mp3"/, "default soundtrack path should be configured");
assert.match(html, /audio\.volume\s*=\s*\.2/, "default soundtrack volume should be 20%");
const audioPath = path.join(root, "assets", "music", "background.mp3");
assert.ok(fs.existsSync(audioPath), "default soundtrack file should exist in the repository");
assert.ok(fs.statSync(audioPath).size > 100_000, "default soundtrack should not be an empty placeholder");
assert.match(html, /type="file"[^>]*accept="audio\/\*"/, "local audio upload control should exist");
assert.match(html, /open\.spotify\.com\/embed\//, "Spotify embed support should exist");

console.log("Smoke tests passed:", {
  scenes: scenes.length,
  uniqueDomIds: ids.length,
  inlineScripts: scripts.length,
  soundtrackBytes: fs.statSync(audioPath).size
});
