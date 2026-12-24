import { IconButton } from "@earendil-works/elanor-react";
import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { OpenInFullIcon, pageHold, useNarrowViewport } from "@earendil-works/pi-roam/v1/web";
import { commandsAt } from "@earendil-works/pi-roam/v1/web/kit";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./pane-focus.module.css";

const LAYOUT = '[data-coding-area] > [data-pane-layout][data-form="split"]';
const BAND = "[data-pane-tabs]";
const STRUCTURE = `[data-coding-area], [data-pane-layout], [data-pane-group], ${BAND}, [data-pane-tab]`;
const ZOOM = "pi.layout.zoom";

import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { chatMentionPage } from "./chat-mention-web.tsx";
import { PaneFocusEnabled } from "./contract.ts";
import { creation } from "./creation.tsx";
import { messages } from "./messages.ts";
import { projectMarkers } from "./project-markers.tsx";
import { projectNameFromFolder } from "./project-name-web.tsx";
import { railSessionActions } from "./rail-session-actions.tsx";
import { searchFooter } from "./search-footer.tsx";
import { sessionChatsViews } from "./session-chats.tsx";
import { sessionKitSettings } from "./settings.tsx";
import { WorkspaceTabsHold } from "./workspace-tabs.tsx";

import "./subagents-panel.module.css";

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	pageHold(self, PaneFocusHold);
	pageHold(self, WorkspaceTabsHold);
	projectMarkers(self);
	projectNameFromFolder(self);
	creation(self);
	searchFooter(self);
	railSessionActions(self);
	sessionKitSettings(self);
	sessionChatsViews(self);
	chatMentionPage(self);
});

function PaneFocusHold() {
	const [enabled] = usePreference(PaneFocusEnabled);
	const narrow = useNarrowViewport();
	return narrow || !enabled ? null : <SplitControls />;
}

// Portal a sibling of the native tab button, never a button inside it.
function SplitControls() {
	const [tabs, setTabs] = useState<readonly HTMLElement[]>([]);
	useEffect(() => {
		function scan() {
			const next = [
				...document.querySelectorAll<HTMLElement>(`${LAYOUT} ${BAND} [data-pane-tab][data-active]`),
			].filter((tab) => {
				const layout = tab.closest("[data-pane-layout]");
				const group = tab.closest("[data-pane-group]");
				return (
					layout?.matches(LAYOUT) &&
					group &&
					(group.hasAttribute("data-zoomed") || group.parentElement?.parentElement !== layout)
				);
			});
			setTabs((previous) =>
				previous.length === next.length && previous.every((tab, i) => tab === next[i]) ? previous : next,
			);
		}
		const observer = new MutationObserver((records) => {
			if (
				records.some(
					(record) =>
						record.type === "attributes" ||
						[...record.addedNodes, ...record.removedNodes].some(
							(node) => node instanceof Element && (node.matches(STRUCTURE) || node.querySelector(STRUCTURE)),
						),
				)
			)
				scan();
		});
		observer.observe(document.body, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ["data-active", "data-zoomed"],
		});
		scan();
		return () => observer.disconnect();
	}, []);
	return tabs.map((tab) => {
		const layout = tab.closest(LAYOUT);
		const group = tab.closest<HTMLElement>("[data-pane-group]");
		if (!layout || !group) return null;
		return createPortal(
			<FocusButton group={group} />,
			tab,
			`${layout.getAttribute("data-pane-layout")}:${group.dataset.paneGroup}`,
		);
	});
}

function FocusButton({ group }: { readonly group: HTMLElement }) {
	const [zoomed, setZoomed] = useState(() => group.hasAttribute("data-zoomed"));
	const [requestedPane, setRequestedPane] = useState<string>();
	useEffect(() => {
		const sync = () => setZoomed(group.hasAttribute("data-zoomed"));
		const observer = new MutationObserver(sync);
		observer.observe(group, {
			attributes: true,
			attributeFilter: ["data-zoomed"],
		});
		sync();
		return () => observer.disconnect();
	}, [group]);
	useEffect(() => {
		if (requestedPane === undefined) return;
		const tryZoom = () => {
			const body = paneBody(group);
			if (!group.isConnected || !group.hasAttribute("data-focused") || body?.dataset.pane !== requestedPane) return;
			observer.disconnect();
			toggleZoom(body);
			setRequestedPane(undefined);
		};
		const observer = new MutationObserver(tryZoom);
		observer.observe(group, {
			attributes: true,
			attributeFilter: ["data-focused"],
		});
		tryZoom();
		const expiry = window.setTimeout(() => setRequestedPane(undefined), 1500);
		return () => {
			observer.disconnect();
			window.clearTimeout(expiry);
		};
	}, [group, requestedPane]);

	const label = zoomed ? "Restore split view" : "Expand pane";
	return (
		<IconButton
			aria-label={label}
			className={styles.button}
			data-pane-focus-button=""
			aria-disabled={requestedPane !== undefined}
			onClick={() => {
				if (requestedPane !== undefined) return;

				const body = paneBody(group);
				const pane = body?.dataset.pane;
				if (!body || !pane) return;
				if (group.hasAttribute("data-focused")) {
					toggleZoom(body);
					return;
				}
				const tab = group.querySelector<HTMLElement>(
					`:scope > ${BAND} [data-pane-tab="${CSS.escape(pane)}"] [role="tab"]`,
				);
				if (!tab) return;
				// The host follows a tab click through its route. Wait for its new focus before running Zoom.
				setRequestedPane(pane);
				tab.click();
			}}
			title={label}
			type="button"
		>
			{zoomed ? <RestoreIcon /> : <OpenInFullIcon />}
		</IconButton>
	);
}

function paneBody(group: HTMLElement) {
	return group.querySelector<HTMLElement>(":scope > [data-pane-body]");
}

function toggleZoom(body: HTMLElement) {
	commandsAt(body)
		.find(({ command }) => command === ZOOM)
		?.handler.run(undefined);
}

function RestoreIcon() {
	return (
		<svg aria-hidden="true" viewBox="0 0 24 24" width="16" height="16" fill="currentColor">
			<path d="M4 18.6 8.6 14H5v-2h7v7h-2v-3.6L5.4 20 4 18.6ZM20 5.4 15.4 10H19v2h-7V5h2v3.6L18.6 4 20 5.4Z" />
		</svg>
	);
}
