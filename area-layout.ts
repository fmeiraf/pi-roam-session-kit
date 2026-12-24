import type { StoredSlotValue } from "@earendil-works/pi-roam/v1/web";
import {
	activatePane,
	applyPaneEdit,
	groupOf,
	groupsOf,
	keepPane,
	neighbourOf,
	type PaneGroupId,
	type PaneId,
	type PaneNode,
	panesOf,
	parsePaneTree,
	splitPane,
	zoomPane,
} from "@earendil-works/pi-roam/v1/web/layout";

export const CHAT = "transcript" as PaneId;

// Pi Roam 1.10's Coding area slot. Only the native tree and its last split target are edited;
// routing, view metadata, unseen marks and history stay with the session frame.
export type Area = {
	readonly tree: PaneNode;
	readonly views: Readonly<Record<string, StoredSlotValue>>;
	readonly lastThing: PaneGroupId | null;
	readonly unseen: readonly PaneId[];
	readonly recent: readonly PaneId[];
};

export function parseArea(value: unknown): Area | undefined {
	if (!value || typeof value !== "object") return undefined;
	const area = value as Record<string, unknown>;
	const tree = parsePaneTree(area.tree);
	if (!tree || !groupOf(tree, CHAT) || !area.views || typeof area.views !== "object" || Array.isArray(area.views))
		return undefined;
	const panes = new Set<string>(panesOf(tree));
	const ids = (value: unknown) =>
		Array.isArray(value) ? value.filter((part): part is PaneId => typeof part === "string" && panes.has(part)) : [];
	return {
		tree,
		views: area.views as Area["views"], // The stored record is JSON; the bridge never changes view metadata.
		lastThing: groupsOf(tree).find((group) => group.paneGroup === area.lastThing)?.paneGroup ?? null,
		unseen: ids(area.unseen),
		recent: ids(area.recent),
	};
}

const DETAILS = new Set(["side:pi.transcript.steps", "side:pi.transcript.summary", "side:pi.transcript.note"]);

export function isTranscriptDetail(pane: PaneId): boolean {
	return DETAILS.has(pane.split("/", 1)[0] ?? "");
}

/** A local HTML file in the native Files pane is addressed by its encoded path. */
export function isHtmlFile(pane: PaneId): boolean {
	if (!pane.startsWith("side:pi.files.file/")) return false;
	try {
		return /\.html?$/iu.test(decodeURIComponent(pane.split("/").at(-1) ?? ""));
	} catch {
		return false;
	}
}

/** Place fresh views on the right, except HTML tabs, which share the main Chat group. */
export function placeNew(
	area: Area,
	before: ReadonlySet<PaneId>,
	focused?: PaneId,
	lastFocus?: PaneId,
	html?: ReadonlySet<PaneId>,
): Area {
	let tree = area.tree;
	let lastThing = area.lastThing;
	for (const pane of panesOf(area.tree)) {
		if (pane === CHAT) continue;
		const fresh = !before.has(pane);
		const detail = isTranscriptDetail(pane);
		if (!fresh && !(detail && pane === focused && focused !== lastFocus)) continue;
		if (fresh) tree = keepPane(tree, pane);
		if (html?.has(pane)) {
			tree = putOnLeft(tree, pane, pane === focused);
			continue;
		}
		const placed = pinRight(tree, pane, pane === focused);
		if (placed !== tree && !detail) lastThing = groupOf(placed, pane)?.paneGroup ?? lastThing;
		tree = fresh && pane === focused ? zoomPane(placed, null) : placed;
	}
	return tree === area.tree ? area : updated(area, tree, lastThing);
}

/** HTML uses the main tab bar at full width; existing side groups stay in the native tree. */
export function showHtml(area: Area, pane: PaneId): Area {
	const tree = putOnLeft(area.tree, pane, true);
	return tree === area.tree ? area : updated(area, tree);
}

/** Chat shares the HTML tab's group; native zoom won't end when focus stays in that group. */
export function leaveHtml(area: Area): Area {
	const tree = groupOf(area.tree, CHAT)?.zoomed ? zoomPane(area.tree, null) : area.tree;
	return tree === area.tree ? area : { ...area, tree };
}

function putOnLeft(tree: PaneNode, pane: PaneId, show: boolean): PaneNode {
	const chat = groupOf(tree, CHAT);
	const source = groupOf(tree, pane);
	if (!chat || !source || pane === CHAT) return tree;
	const next =
		source === chat ? tree : applyPaneEdit(tree, { kind: "move", pane, paneGroup: chat.paneGroup, before: null });
	if (!show) return chat.active ? activatePane(next, chat.active) : next;
	const active = groupOf(next, pane)?.active === pane ? next : activatePane(next, pane);
	return active.kind === "split" ? zoomPane(active, pane) : active;
}

function pinRight(tree: PaneNode, pane: PaneId, show: boolean): PaneNode {
	const chat = groupOf(tree, CHAT);
	if (!chat) return tree;
	const right = neighbourOf(tree, CHAT, "right");
	if (right?.tabs.includes(pane)) return tree;
	const next = right
		? applyPaneEdit(tree, { kind: "move", pane, paneGroup: right.paneGroup, before: null })
		: splitPane(tree, pane, chat.paneGroup, "right");
	if (!show && right?.active) return activatePane(next, right.active);
	return next;
}

/** A legacy tab beside Chat is already full width when its group is the only group. */
export function isFullWidth(area: Area, pane: PaneId): boolean {
	return area.tree.kind === "group" || groupOf(area.tree, pane)?.zoomed === true;
}

export function toggleDock(area: Area, pane: PaneId): Area {
	if (pane === CHAT || !groupOf(area.tree, pane)) return area;
	const tree = keepPane(area.tree, pane);
	if (isFullWidth(area, pane)) {
		const docked = pinRight(zoomPane(tree, null), pane, true);
		return updated(area, docked, groupOf(docked, pane)?.paneGroup);
	}
	return updated(area, zoomPane(activatePane(tree, pane), pane));
}

function updated(area: Area, tree: PaneNode, target = area.lastThing): Area {
	const lastThing = groupsOf(tree).some((group) => !group.tabs.includes(CHAT) && group.paneGroup === target)
		? target
		: null;
	return { ...area, tree, lastThing };
}
