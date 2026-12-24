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

/** Only place fresh views, except chat details, which return to the right when opened again. */
export function placeNew(area: Area, before: ReadonlySet<PaneId>, focused?: PaneId, lastFocus?: PaneId): Area {
	const chat = groupOf(area.tree, CHAT);
	if (!chat) return area;
	let tree = area.tree;
	for (const pane of panesOf(area.tree)) {
		if (pane === CHAT || isTranscriptDetail(pane) || before.has(pane)) continue;
		tree = keepPane(tree, pane);
		if (groupOf(tree, pane)?.paneGroup !== chat.paneGroup) {
			tree = applyPaneEdit(tree, { kind: "move", pane, paneGroup: chat.paneGroup, before: null });
		}
	}
	if (tree !== area.tree) {
		const shown = focused && groupOf(tree, focused)?.paneGroup === chat.paneGroup ? focused : chat.active;
		if (shown) tree = activatePane(tree, shown);
	}
	for (const pane of panesOf(area.tree)) {
		if (isTranscriptDetail(pane) && (!before.has(pane) || (pane === focused && focused !== lastFocus))) {
			tree = pinRight(tree, pane, pane === focused);
		}
	}
	return tree === area.tree ? area : updated(area, tree);
}

function pinRight(tree: PaneNode, pane: PaneId, show: boolean): PaneNode {
	const chat = groupOf(tree, CHAT);
	if (!chat) return tree;
	const right = neighbourOf(tree, CHAT, "right");
	if (right?.tabs.includes(pane)) return tree;
	const plain = zoomPane(tree, null);
	const next = right
		? applyPaneEdit(plain, { kind: "move", pane, paneGroup: right.paneGroup, before: null })
		: splitPane(plain, pane, chat.paneGroup, "right");
	return show ? activatePane(activatePane(next, CHAT), pane) : next;
}

export function isInChatGroup(area: Area, pane: PaneId): boolean {
	return groupOf(area.tree, pane)?.tabs.includes(CHAT) === true;
}

export function toggleDock(area: Area, pane: PaneId): Area {
	const chat = groupOf(area.tree, CHAT);
	const source = groupOf(area.tree, pane);
	if (pane === CHAT || !chat || !source) return area;
	const tree = keepPane(zoomPane(area.tree, null), pane);
	if (source.paneGroup === chat.paneGroup) return updated(area, pinRight(tree, pane, true));
	return updated(area, applyPaneEdit(tree, { kind: "move", pane, paneGroup: chat.paneGroup, before: null }));
}

function updated(area: Area, tree: PaneNode): Area {
	const chat = groupOf(tree, CHAT);
	const lastThing =
		area.lastThing !== chat?.paneGroup && groupsOf(tree).some((group) => group.paneGroup === area.lastThing)
			? area.lastThing
			: null;
	return { ...area, tree, lastThing };
}
