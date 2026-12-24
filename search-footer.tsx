import { IconButton } from "@earendil-works/elanor-react";
import type { FacetSelf } from "@earendil-works/pi-roam/v1";
import { pageHold, SearchIcon } from "@earendil-works/pi-roam/v1/web";
import { CommandMenuButton } from "@earendil-works/pi-roam/v1/web/commands";
import { useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./search-footer.module.css";

const RAIL = "[data-coding-sidebar], [data-coding-drawer-kept]";
const FOOT = "[data-coding-rail-foot]";
const SOURCE = "[data-coding-rail-actions] [data-command-menu-button]";
const SETTINGS = "[data-coding-pi-settings]";
const CHANGES = `${RAIL}, ${FOOT}, [data-command-menu-button], ${SETTINGS}`;

type Mount = {
	readonly foot: HTMLElement;
	readonly source: HTMLButtonElement;
	readonly drawer: boolean;
	readonly compact: boolean;
};

export function searchFooter(self: FacetSelf) {
	pageHold(self, SearchFooters);
}

function SearchFooters() {
	const [mounts, setMounts] = useState<readonly Mount[]>([]);
	useEffect(() => {
		const scan = () => {
			const next = [...document.querySelectorAll<HTMLElement>(RAIL)].flatMap((rail) => {
				const foot = rail.querySelector<HTMLElement>(FOOT);
				const source = rail.querySelector<HTMLButtonElement>(SOURCE);
				return foot && source
					? [
							{
								foot,
								source,
								drawer: rail.hasAttribute("data-coding-drawer-kept"),
								compact: rail.hasAttribute("data-collapsed"),
							},
						]
					: [];
			});
			setMounts((before) =>
				before.length === next.length &&
				before.every(
					(item, i) =>
						item.foot === next[i].foot && item.source === next[i].source && item.compact === next[i].compact,
				)
					? before
					: next,
			);
		};
		const observer = new MutationObserver((records) => {
			if (
				records.some((record) =>
					[...record.addedNodes, ...record.removedNodes].some(
						(node) => node instanceof Element && (node.matches(CHANGES) || node.querySelector(CHANGES)),
					),
				)
			)
				scan();
		});
		observer.observe(document.body, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ["data-collapsed"],
		});
		scan();
		return () => observer.disconnect();
	}, []);
	return mounts.map((mount) => <FooterSearch key={mount.drawer ? "drawer" : "desktop"} {...mount} />);
}

function FooterSearch({ foot, source, drawer, compact }: Mount) {
	const settings = foot.querySelector(SETTINGS);
	const [slot, setSlot] = useState<HTMLElement>();
	useLayoutEffect(() => {
		const slot = document.createElement("span");
		slot.className = styles.slot;
		slot.setAttribute("data-sessionkit-footer-search", "");
		foot.insertBefore(slot, settings?.parentElement === foot ? settings : null);
		setSlot(slot);
		return () => slot.remove();
	}, [foot, settings]);
	if (!slot?.isConnected) return null;
	return createPortal(
		drawer ? (
			// The original drawer button closes its own sheet before opening Search. Keep that handler.
			<IconButton
				aria-label={source.getAttribute("aria-label") ?? "Search"}
				className={styles.touch}
				hierarchy="tertiary"
				onClick={() => source.click()}
			>
				<SearchIcon />
			</IconButton>
		) : (
			<CommandMenuButton tipSide={compact ? "inline-end" : "top"} />
		),
		slot,
	);
}
