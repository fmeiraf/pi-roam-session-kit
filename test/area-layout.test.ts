import assert from "node:assert/strict";
import { test } from "node:test";
import {
	activatePane,
	applyPaneEdit,
	groupOf,
	groupsOf,
	openPane,
	type PaneId,
	panesOf,
	paneTree,
	splitPane,
	zoomedGroup,
} from "@earendil-works/pi-roam/v1/web/layout";
import { type Area, CHAT, isFullWidth, isHtmlFile, leaveHtml, placeNew, showHtml, toggleDock } from "../area-layout.ts";

const DOC = "thing:document" as PaneId;
const HTML = "thing:widget" as PaneId;
const SETTINGS = "side:pi.coding.session-settings" as PaneId;
const STEPS = "side:pi.transcript.steps" as PaneId;
const NOTE = "side:pi.transcript.note/conversation/456" as PaneId;
const area = (tree: Area["tree"]): Area => ({ tree, views: {}, lastThing: null, unseen: [], recent: [] });
const separate = (...panes: PaneId[]) => {
	const tree = paneTree(panes);
	return splitPane(tree, panes.at(-1)!, tree.paneGroup, "right");
};
const tabs = (tree: Area["tree"]) => groupsOf(tree).map((group) => group.tabs);

test("puts fresh views on the right without rearranging existing tabs", () => {
	const before = separate(CHAT, STEPS);
	const withSettings = openPane(openPane(before, DOC, CHAT), SETTINGS, CHAT);
	const tree = placeNew(area(withSettings), new Set(panesOf(before)), SETTINGS).tree;
	assert.deepEqual(tabs(tree), [[CHAT], [STEPS, DOC, SETTINGS]]);
	assert.equal(groupOf(tree, SETTINGS)?.active, SETTINGS);
	const legacy = paneTree([CHAT, DOC]);
	assert.equal(placeNew(area(legacy), new Set(panesOf(legacy)), DOC).tree, legacy);
});

test("a background addition doesn't replace the tab already showing on the right", () => {
	const previous = separate(CHAT, STEPS);
	const split = openPane(previous, DOC, CHAT);
	const withInline = applyPaneEdit(split, {
		kind: "move",
		pane: DOC,
		paneGroup: groupOf(split, CHAT)!.paneGroup,
		before: null,
	});
	const current = activatePane(withInline, CHAT);
	const tree = placeNew(area(current), new Set([CHAT, STEPS]), CHAT).tree;
	assert.deepEqual(tabs(tree), [[CHAT], [STEPS, DOC]]);
	assert.equal(groupOf(tree, DOC)?.active, STEPS);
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

test("the same dock button switches between full width and right without moving or closing other tabs", () => {
	const original = placeNew(area(separate(CHAT, STEPS, DOC)), new Set([CHAT]), DOC);
	const wide = toggleDock(original, DOC);
	assert.equal(isFullWidth(wide, DOC), true);
	assert.equal(zoomedGroup(wide.tree)?.active, DOC);
	assert.deepEqual(tabs(wide.tree), [[CHAT], [DOC, STEPS]]);
	const docked = toggleDock(wide, DOC);
	assert.equal(isFullWidth(docked, DOC), false);
	assert.deepEqual(docked.tree, original.tree);
});

test("HTML goes in the main group and opens full width without disturbing the right group", () => {
	const existing = separate(CHAT, STEPS);
	const opened = placeNew(area(openPane(existing, HTML, STEPS)), new Set([CHAT, STEPS]), HTML, CHAT, new Set([HTML]));
	assert.deepEqual(tabs(opened.tree), [[CHAT, HTML], [STEPS]]);
	assert.equal(zoomedGroup(opened.tree)?.active, HTML);
	assert.equal(showHtml(opened, HTML), opened);
	assert.equal(zoomedGroup(leaveHtml(opened).tree), undefined);
	const next = placeNew(
		area(openPane(opened.tree, DOC, HTML)),
		new Set([CHAT, STEPS, HTML]),
		DOC,
		HTML,
		new Set([HTML]),
	);
	assert.deepEqual(tabs(next.tree), [
		[CHAT, HTML],
		[STEPS, DOC],
	]);
	assert.equal(zoomedGroup(next.tree), undefined);
});

test("only HTML file routes take the HTML exception by file extension", () => {
	assert.equal(isHtmlFile("side:pi.files.file/device/site%20preview.HTML" as PaneId), true);
	assert.equal(isHtmlFile("side:pi.files.file/device/index.htm" as PaneId), true);
	assert.equal(isHtmlFile("side:pi.files.file/device/index.html.md" as PaneId), false);
	assert.equal(isHtmlFile("thing:index.html" as PaneId), false);
});
