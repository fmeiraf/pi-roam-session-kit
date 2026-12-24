import assert from "node:assert/strict";
import test from "node:test";
import { folderFromLabel, nameFromFolder } from "../project-name.ts";

test("suggests the folder basename with its casing, spaces and punctuation", () => {
	assert.equal(nameFromFolder("/work/Examples · API/"), "Examples · API");
	assert.equal(nameFromFolder("~/repos/Pi Roam"), "Pi Roam");
	assert.equal(nameFromFolder("~/repos/one\\two"), "one\\two");
	assert.equal(nameFromFolder("C:\\Users\\Demo\\Work\\Offline tools"), "Offline tools");
	assert.equal(nameFromFolder("~\\Work\\Offline tools"), "Offline tools");
});

test("has no suggestion for roots or an unresolved home", () => {
	for (const path of [undefined, "", "~", "/", "C:\\"]) assert.equal(nameFromFolder(path), undefined);
});

test("reads the translated label without splitting punctuation in the folder or machine name", () => {
	const machines = [
		{ name: "Remote", machine: 1 },
		{ name: "Studio · Remote", machine: 2 },
	];
	assert.deepEqual(
		folderFromLabel("~/Examples · API · Studio · Remote", machines, (folder, machine) => `${folder} · ${machine}`),
		{ folder: "~/Examples · API", machine: 2 },
	);
	assert.deepEqual(
		folderFromLabel("Remote: ~/Examples", machines, (folder, machine) => `${machine}: ${folder}`),
		{ folder: "~/Examples", machine: 1 },
	);
	assert.equal(
		folderFromLabel("Choose", machines, (folder, machine) => `${folder} · ${machine}`),
		undefined,
	);
});
