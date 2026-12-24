import assert from "node:assert/strict";
import test from "node:test";
import { projectColorCandidates } from "../project-colors.ts";

test("starts with a stable preferred color and offers alternatives for a collision", () => {
	const byPreference = new Map<string, string>();
	let foundPair: [string, string] | undefined;
	for (let i = 0; i < 9; i++) {
		const project = `project-${i}`;
		const first = projectColorCandidates(project).next().value as string;
		const previous = byPreference.get(first);
		if (previous) {
			foundPair = [previous, project];
			break;
		}
		byPreference.set(first, project);
	}
	assert.ok(foundPair);
	const [a, b] = foundPair.map((key) => [...projectColorCandidates(key)]);
	assert.equal(a[0], b[0]);
	assert.ok(b.some((color) => color !== a[0]));
});

test("extends the swatch palette without repeating candidate colors", () => {
	const candidates = [...projectColorCandidates("project")];
	assert.equal(new Set(candidates).size, candidates.length);
	assert.ok(candidates.length > 3000);
});
