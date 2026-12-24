import { checkValue, type FacetSelf, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { pageHold, useLocate } from "@earendil-works/pi-roam/v1/web";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { type CSSProperties, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ProjectMarkersEnabled } from "./contract.ts";
import styles from "./project-markers.module.css";

const SELECTOR =
	':is([data-coding-item-of="session"], [data-coding-pinned-item]) [data-coding-row] [data-coding-row-name]';
const PALETTE = ["#e06873", "#c8882c", "#4a9d70", "#389aac", "#5d8ee0", "#966cce", "#c35e9b", "#83a342"] as const;

export function projectMarkers(self: FacetSelf) {
	pageHold(self, RailProjectMarks);
}

export function ProjectMark({ session, rail = false }: { readonly session: WorkspaceId; readonly rail?: boolean }) {
	const [enabled] = usePreference(ProjectMarkersEnabled);
	return enabled ? <LocatedProjectMark session={session} rail={rail} /> : null;
}

function LocatedProjectMark({ session, rail }: { readonly session: WorkspaceId; readonly rail: boolean }) {
	const located = useLocate({ kind: "workspace", workspace: session });
	if (located.kind !== "ready") return null;
	const project = located.path.findLast((row) => row.kind === Project.name);
	const label = project ? `Project: ${project.name}` : "No project";
	const color = project ? colorOf(project.workspace) : "var(--semantic-color-text-secondary)";
	return (
		<span
			aria-label={label}
			role="img"
			title={label}
			className={rail ? `${styles.dot} ${styles.railDot}` : styles.dot}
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
		let pending: number | undefined;
		const observer = new MutationObserver((records) => {
			if (pending !== undefined) return;
			if (
				records.some((record) =>
					[...record.addedNodes, ...record.removedNodes].some(
						(node) =>
							node instanceof Element &&
							(node.matches("[data-coding-row], [data-coding-row-name]") ||
								node.querySelector("[data-coding-row]")),
					),
				)
			) {
				pending = requestAnimationFrame(() => {
					pending = undefined;
					scan();
				});
			}
		});
		observer.observe(document.body, { childList: true, subtree: true });
		scan();
		return () => {
			observer.disconnect();
			if (pending !== undefined) cancelAnimationFrame(pending);
		};
	}, []);
	return names.map((name) => {
		const session = name.closest<HTMLElement>("[data-coding-row]")?.dataset.codingRow;
		return session && checkValue(WorkspaceId, session) === undefined
			? createPortal(<LocatedProjectMark session={session as WorkspaceId} rail />, name)
			: null;
	});
}
