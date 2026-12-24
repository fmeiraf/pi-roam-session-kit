import assert from "node:assert/strict";
import { test } from "node:test";
import {
	activatePane,
	groupOf,
	groupsOf,
	openPane,
	type PaneId,
	panesOf,
	paneTree,
	splitPane,
} from "@earendil-works/pi-roam/v1/web/layout";
import { type Area, CHAT, placeNew, toggleDock } from "../area-layout.ts";

const DOC = "thing:document" as PaneId;
const SETTINGS = "side:pi.coding.session-settings" as PaneId;
const STEPS = "side:pi.transcript.steps" as PaneId;
const NOTE = "side:pi.transcript.note/conversation/456" as PaneId;
const area = (tree: Area["tree"]): Area => ({ tree, views: {}, lastThing: null, unseen: [], recent: [] });
const separate = (...panes: PaneId[]) => {
	const tree = paneTree(panes);
	return splitPane(tree, panes.at(-1)!, tree.paneGroup, "right");
};

test("opens new documents and Settings as tabs of Chat without pulling over an existing split", () => {
	const before = separate(CHAT, STEPS);
	const withSettings = openPane(openPane(before, DOC, CHAT), SETTINGS, CHAT);
	const tree = placeNew(area(withSettings), new Set(panesOf(before)), SETTINGS).tree;
	assert.deepEqual(
		groupsOf(tree).map((group) => group.tabs),
		[[CHAT, DOC, SETTINGS], [STEPS]],
	);
	assert.deepEqual(groupOf(tree, CHAT)?.tabs, [CHAT, DOC, SETTINGS]);
	assert.equal(groupOf(tree, CHAT)?.active, SETTINGS);
	const prior = separate(CHAT, SETTINGS);
	assert.equal(placeNew(area(prior), new Set(panesOf(prior)), SETTINGS).tree, prior);
});

test("preserves the visible Chat tab when a document opens in the background", () => {
	const tree = placeNew(area(separate(CHAT, DOC)), new Set([CHAT]), CHAT).tree;
	assert.equal(groupOf(tree, CHAT)?.active, CHAT);
	assert.deepEqual(groupOf(tree, CHAT)?.tabs, [CHAT, DOC]);
});

test("opens Steps and handoff details on the right when opened from Chat", () => {
	for (const pane of [STEPS, NOTE]) {
		const inline = activatePane(paneTree([CHAT, pane]), pane);
		const now = placeNew(area(inline), new Set([CHAT]), pane, CHAT);
		assert.deepEqual(
			groupsOf(now.tree).map((group) => group.active),
			[CHAT, pane],
		);
	}
});

test("pins a document to the existing right-hand split and moves it back without closing Steps", () => {
	const original = area(separate(CHAT, DOC, STEPS));
	const pinned = toggleDock(original, DOC);
	assert.deepEqual(
		groupsOf(pinned.tree).map((group) => group.tabs),
		[[CHAT], [STEPS, DOC]],
	);
	const returned = toggleDock(pinned, DOC);
	assert.deepEqual(
		groupsOf(returned.tree).map((group) => group.tabs),
		[[CHAT, DOC], [STEPS]],
	);
});
