import { checkValue, type FacetSelf, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { pageHold, useLocate } from "@earendil-works/pi-roam/v1/web";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { type CSSProperties, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ProjectMarkersEnabled } from "./contract.ts";
import styles from "./project-markers.module.css";

const NATIVE_NAME = "[data-coding-row-name]";
const NATIVE_ROW = "[data-coding-row]";
const SELECTOR = `:is([data-coding-item-of], [data-coding-pinned-item]) ${NATIVE_ROW} ${NATIVE_NAME}`;
const STRUCTURE = `[data-coding-item-of], [data-coding-pinned-item], ${NATIVE_ROW}, ${NATIVE_NAME}`;
const PALETTE = ["#e06873", "#c8882c", "#4a9d70", "#389aac", "#5d8ee0", "#966cce", "#c35e9b", "#83a342"] as const;

export function projectMarkers(self: FacetSelf) {
	pageHold(self, RailProjectMarks);
}

export function ProjectMark({ session }: { readonly session: WorkspaceId }) {
	const [enabled] = usePreference(ProjectMarkersEnabled);
	return enabled ? <LocatedProjectMark workspace={session} /> : null;
}

function LocatedProjectMark({ workspace }: { readonly workspace: WorkspaceId }) {
	const located = useLocate({ kind: "workspace", workspace });
	if (located.kind !== "ready") return null;
	const own = located.path.at(-1);
	if (own?.kind !== Project.name && own?.kind !== SessionWorkspace.name) return null;
	const project = located.path.findLast((row) => row.kind === Project.name);
	const label = project ? `Project: ${project.name}` : "No project";
	const color = project ? colorOf(project.workspace) : "var(--semantic-color-text-secondary)";
	return (
		<span
			aria-label={label}
			role="img"
			title={label}
			className={styles.dot}
			style={{ "--sessionkit-project-color": color } as CSSProperties}
			data-sessionkit-project={project?.workspace ?? ""}
		/>
	);
}

function colorOf(key: string) {
	let hash = 2166136261;
	for (const letter of key) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
	return PALETTE[(hash >>> 0) % PALETTE.length];
}

function RailProjectMarks() {
	const [enabled] = usePreference(ProjectMarkersEnabled);
	return enabled ? <RailMarks /> : null;
}

function RailMarks() {
	const [names, setNames] = useState<readonly HTMLElement[]>([]);
	useEffect(() => {
		function scan() {
			const next = [...document.querySelectorAll<HTMLElement>(SELECTOR)];
			setNames((previous) =>
				previous.length === next.length && previous.every((node, i) => node === next[i]) ? previous : next,
			);
		}
		const observer = new MutationObserver((records) => {
			if (
				records.some((record) =>
					[...record.addedNodes, ...record.removedNodes].some(
						(node) => node instanceof Element && (node.matches(STRUCTURE) || node.querySelector(STRUCTURE)),
					),
				)
			)
				scan();
		});
		observer.observe(document.body, { childList: true, subtree: true });
		scan();
		return () => observer.disconnect();
	}, []);
	return names.map((name) => {
		const row = name.closest<HTMLElement>(NATIVE_ROW);
		const workspace = row?.dataset.codingRow;
		if (!workspace || checkValue(WorkspaceId, workspace) !== undefined) return null;
		const group = row?.closest("[data-coding-pinned-item]") ? "pinned" : "main";
		return <RailMark key={`${group}:${workspace}`} name={name} workspace={workspace as WorkspaceId} />;
	});
}

function RailMark({ name, workspace }: { readonly name: HTMLElement; readonly workspace: WorkspaceId }) {
	const [mount, setMount] = useState<HTMLElement>();
	useLayoutEffect(() => {
		if (!name.isConnected) return;
		// A native title update replaces the name's textContent, so never mount inside it.
		const mount = document.createElement("span");
		mount.className = styles.railMount;
		name.before(mount);
		setMount(mount);
		return () => mount.remove();
	}, [name]);
	return mount?.isConnected ? createPortal(<LocatedProjectMark workspace={workspace} />, mount) : null;
}
