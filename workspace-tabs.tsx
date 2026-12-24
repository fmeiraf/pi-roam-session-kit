import { IconButton } from "@earendil-works/elanor-react";
import { arr, obj, str, type ViewId, WorkspaceId } from "@earendil-works/pi-roam/v1";
import {
	ChatBubbleIcon,
	CloseSmallIcon,
	DockToRightIcon,
	homePath,
	navigate,
	plugin,
	slotOf,
	useHost,
	useLinks,
	useMe,
	useNarrowViewport,
	usePageSlot,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { useRoute } from "@earendil-works/pi-roam/v1/web/kit";
import { type PaneId, panesOf, paneTree } from "@earendil-works/pi-roam/v1/web/layout";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { type Area, CHAT, isInChatGroup, isTranscriptDetail, parseArea, placeNew, toggleDock } from "./area-layout.ts";
import { SessionTabsEnabled, TabsBesideChat } from "./contract.ts";
import { sessionKit } from "./plugin.ts";
import { ProjectMark, useSessionProjectColor } from "./project-markers.tsx";
import { ChatsPanel } from "./session-chats.tsx";
import styles from "./workspace-tabs.module.css";

const CODING = "pi.coding.app" as ViewId;
const ACTIVE_TABS = ":scope > [data-pane-layout][data-form=split] [data-pane-tabs] [data-pane-tab][data-active]";
const FRAME = "[data-coding-session]";
const START = "[data-coding-start]";
const AREA = ":scope > [data-coding-area]";
const INFO = ["info"] as const;
const MAX_SESSIONS = 24;

const Areas = plugin("pi.coding").pageSlot<Area>("area", {
	initial: { tree: paneTree([CHAT]), views: {}, lastThing: null, unseen: [], recent: [] },
	stored: { version: 1, parse: parseArea },
});
const RecentSessions = plugin(sessionKit.name).pageSlot<readonly SessionTab[]>("open-sessions", {
	initial: [],
	stored: { version: 1, schema: arr(obj({ session: WorkspaceId, piece: arr(str()) }), { max: MAX_SESSIONS }) },
});
type SessionTab = { readonly session: WorkspaceId; readonly piece: readonly string[] };

/** An archived or deleted session should no longer be offered as an open tab. */
export function useForgetSessionTab() {
	const host = useHost();
	return (session: WorkspaceId) => {
		const handle = slotOf(host, RecentSessions);
		const before = handle.read();
		if (before.some((tab) => tab.session === session)) handle.set(before.filter((tab) => tab.session !== session));
	};
}

export function WorkspaceTabsHold() {
	const [enabled] = usePreference(SessionTabsEnabled);
	const [place] = usePreference(TabsBesideChat);
	const narrow = useNarrowViewport();
	const route = useRoute();
	// Coding's rail Settings link can briefly arrive as an at-address or a Settings face
	// before the app replaces it with its own Settings tab. Keep watching the same area.
	const target =
		(route.kind === "target" || route.kind === "at") &&
		route.target.kind === "workspace" &&
		(route.face.kind === "none" ||
			(route.face.kind === "settings" && (route.face.from === undefined || route.face.from === CODING)) ||
			(route.face.kind === "app" && route.face.app === CODING))
			? route.target.workspace
			: undefined;
	const settled = route.kind === "target" && route.face.kind === "app" && route.face.app === CODING;
	const home = route.kind === "home" && route.app?.app === CODING;
	const selector = target ? `${FRAME}[data-coding-session="${CSS.escape(target)}"]` : home ? START : undefined;
	const frame = useMount(selector, enabled || (place && !narrow));
	const valid = frame && selector && frame.matches(selector) ? frame : null;
	return (
		<>
			{enabled && valid ? (
				<SessionStrip frame={valid} active={target} piece={settled ? route.piece : undefined} />
			) : null}
			{place && !narrow && target && valid ? <DocumentTabs key={target} session={target} frame={valid} /> : null}
		</>
	);
}

function useMount(selector: string | undefined, enabled: boolean) {
	const [element, setElement] = useState<HTMLElement | null>(null);
	useLayoutEffect(() => {
		if (!enabled || !selector) {
			setElement(null);
			return;
		}
		const scan = () => setElement(document.querySelector<HTMLElement>(selector));
		const observer = new MutationObserver((records) => {
			if (
				records.some((record) =>
					[...record.addedNodes, ...record.removedNodes].some(
						(node) => node instanceof Element && (node.matches(selector) || node.querySelector(selector)),
					),
				)
			)
				scan();
		});
		observer.observe(document.body, { childList: true, subtree: true });
		scan();
		return () => observer.disconnect();
	}, [selector, enabled]);
	return element;
}

function DocumentTabs({ session, frame }: { readonly session: WorkspaceId; readonly frame: HTMLElement }) {
	const handle = slotOf(useHost(), Areas, session);
	const [area] = usePageSlot(Areas, session);
	const [tabs, setTabs] = useState<readonly HTMLElement[]>([]);
	useLayoutEffect(() => {
		const container = frame.querySelector<HTMLElement>(AREA);
		if (!container) return;
		// Observe the committed native tree, rather than pretending that opening a document is a drag.
		let before = new Set(panesOf(handle.read().tree));
		let lastFocus: PaneId | undefined = handle.read().recent[0];
		let pending: number | undefined;
		const detach = handle.subscribe(() => {
			if (pending !== undefined) return;
			pending = requestAnimationFrame(() => {
				pending = undefined;
				const current = handle.read();
				const focused = current.recent[0] ?? (container.dataset.codingArea as PaneId | undefined);
				const next = placeNew(current, before, focused, lastFocus);
				lastFocus = focused;
				before = new Set(panesOf(next.tree));
				if (next !== current && container.isConnected) handle.set(next);
			});
		});
		const scan = () => {
			const next = [...container.querySelectorAll<HTMLElement>(ACTIVE_TABS)].filter(
				(tab) => tab.closest("[data-pane-layout]")?.parentElement === container && tab.dataset.paneTab !== CHAT,
			);
			setTabs((previous) =>
				previous.length === next.length && previous.every((tab, i) => tab === next[i]) ? previous : next,
			);
		};
		const observer = new MutationObserver((records) => {
			if (
				records.some((record) =>
					record.type === "attributes"
						? (record.target as Element).hasAttribute("data-pane-tab")
						: [...record.addedNodes, ...record.removedNodes].some(
								(node) =>
									node instanceof Element &&
									(node.hasAttribute("data-pane-tab") || node.querySelector("[data-pane-tab]")),
							),
				)
			)
				scan();
		});
		observer.observe(container, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ["data-active"],
		});
		scan();
		return () => {
			observer.disconnect();
			detach();
			if (pending !== undefined) cancelAnimationFrame(pending);
		};
	}, [frame, handle]);
	return tabs.map((tab) => {
		const pane = tab.dataset.paneTab as PaneId | undefined;
		if (!pane || isTranscriptDetail(pane)) return null;
		const inline = isInChatGroup(area, pane);
		const label = inline ? "Pin to the right" : "Move beside Chat";
		return createPortal(
			<IconButton
				className={styles.dock}
				type="button"
				aria-label={label}
				title={label}
				onClick={() => handle.set((current) => toggleDock(current, pane))}
			>
				{inline ? <DockToRightIcon /> : <DockToRightIcon className={styles.undock} />}
			</IconButton>,
			tab,
			pane,
		);
	});
}

function SessionStrip({
	frame,
	active,
	piece,
}: {
	readonly frame: HTMLElement;
	readonly active: WorkspaceId | undefined;
	readonly piece: readonly string[] | undefined;
}) {
	const [tabs, setTabs] = usePageSlot(RecentSessions);
	const host = useHost();
	const handle = useMemo(() => slotOf(host, RecentSessions), [host]);
	const links = useLinks();
	const me = useMe();

	const accent = useSessionProjectColor(active);
	useLayoutEffect(() => {
		if (!accent) return;
		frame.style.setProperty("--sessionkit-tab-accent", accent);
		frame.setAttribute("data-sessionkit-tab-accent", "");
		return () => {
			frame.style.removeProperty("--sessionkit-tab-accent");
			frame.removeAttribute("data-sessionkit-tab-accent");
		};
	}, [accent, frame]);

	const current = useRef<HTMLAnchorElement>(null);
	// Save the current in-session location, including its selected document or Settings tab.
	useEffect(() => {
		if (!active || !piece || me?.kind !== "person") return;
		const before = handle.read();
		const tab = before.find((item) => item.session === active);
		if (!tab) {
			const next = before.length < MAX_SESSIONS ? before : before.slice(1);
			setTabs([...next, { session: active, piece }]);
		} else if (tab.piece.length !== piece.length || tab.piece.some((segment, index) => segment !== piece[index])) {
			setTabs(before.map((item) => (item === tab ? { session: active, piece } : item)));
		}
	}, [active, handle, me, piece, setTabs]);
	const currentTabOpen = tabs.some((tab) => tab.session === active);
	useEffect(() => {
		if (active && currentTabOpen) current.current?.scrollIntoView({ inline: "nearest", block: "nearest" });
	}, [active, currentTabOpen]);
	if (tabs.length === 0) return null;
	function close(tab: SessionTab) {
		const at = tabs.indexOf(tab);
		const next = tabs.filter((item) => item !== tab);
		setTabs(next);
		if (active !== tab.session) return;
		const selected = next[at] ?? next.at(-1);
		if (selected)
			links.open(
				{ kind: "workspace", workspace: selected.session },
				{ kind: "app", app: CODING, piece: selected.piece },
			);
		else navigate(homePath([], CODING));
	}
	return createPortal(
		<nav aria-label="Open sessions" className={styles.strip} data-sessionkit-strip="">
			<div className={styles.sessions} data-sessionkit-session-tabs="">
				{tabs.map((tab) => (
					<SessionLink
						key={tab.session}
						tab={tab}
						active={tab.session === active}
						current={tab.session === active ? current : undefined}
						href={links.href(
							{ kind: "workspace", workspace: tab.session },
							{ kind: "app", app: CODING, piece: tab.piece },
						)}
						close={() => close(tab)}
					/>
				))}
			</div>
			{active ? (
				<button
					className={styles.chatsShortcut}
					type="button"
					onClick={() =>
						links.open(
							{ kind: "workspace", workspace: active },
							{ kind: "app", app: CODING, piece: ["~side", ChatsPanel.part] },
						)
					}
				>
					<ChatBubbleIcon /> Chats
				</button>
			) : null}
		</nav>,
		frame,
	);
}

function SessionLink({
	tab,
	active,
	current,
	href,
	close,
}: {
	readonly tab: SessionTab;
	readonly active: boolean;
	readonly current?: React.Ref<HTMLAnchorElement>;
	readonly href: string;
	readonly close: () => void;
}) {
	const held = useWorkspace(tab.session, INFO);
	const label =
		held.kind === "ready"
			? held.held.data.info.name
			: held.kind === "unavailable"
				? "Unavailable session"
				: "Session";
	return (
		<div className={styles.session} data-current={active ? "" : undefined}>
			<a
				aria-current={active ? "page" : undefined}
				aria-label={label}
				className={styles.link}
				href={href}
				ref={current}
				title={label}
				onClick={(event) => {
					if (event.button !== 0 || event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return;
					event.preventDefault();
					if (!active) navigate(href);
				}}
			>
				<ProjectMark session={tab.session} />
				<span className={styles.sessionName}>{label}</span>
			</a>
			<IconButton
				className={styles.close}
				aria-label={`Close ${label} tab`}
				title="Close session tab"
				type="button"
				onClick={close}
			>
				<CloseSmallIcon />
			</IconButton>
		</div>
	);
}
