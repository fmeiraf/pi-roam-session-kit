import { checkValue, type FacetSelf, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import { LayersIcon, pageHold, useLocate } from "@earendil-works/pi-roam/v1/web";
import { usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { type CSSProperties, useEffect, useLayoutEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ProjectMarkersEnabled, SidebarStylingEnabled } from "./contract.ts";
import styles from "./project-markers.module.css";
import sidebar from "./sidebar-styling.module.css";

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
	return <ProjectDot location={useLocate({ kind: "workspace", workspace })} />;
}

function ProjectDot({ location }: { readonly location: ReturnType<typeof useLocate> }) {
	if (location.kind !== "ready") return null;
	const own = location.path.at(-1);
	if (own?.kind !== Project.name && own?.kind !== SessionWorkspace.name) return null;
	const project = location.path.findLast((row) => row.kind === Project.name);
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
	const [styled] = usePreference(SidebarStylingEnabled);
	return enabled || styled ? <RailMarks markers={enabled} styled={styled} /> : null;
}

function RailMarks({ markers, styled }: { readonly markers: boolean; readonly styled: boolean }) {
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
		return (
			<RailRowAppearance
				key={`${group}:${workspace}`}
				name={name}
				workspace={workspace as WorkspaceId}
				markers={markers}
				styled={styled}
			/>
		);
	});
}

function RailRowAppearance({
	name,
	workspace,
	markers,
	styled,
}: {
	readonly name: HTMLElement;
	readonly workspace: WorkspaceId;
	readonly markers: boolean;
	readonly styled: boolean;
}) {
	const location = useLocate({ kind: "workspace", workspace });
	const kind = location.kind === "ready" ? location.path.at(-1)?.kind : undefined;
	const project =
		markers && location.kind === "ready" ? location.path.findLast((row) => row.kind === Project.name) : undefined;
	const accent = project && colorOf(project.workspace);
	const showProjectDot = markers && !styled && kind === Project.name;
	const [markMount, setMarkMount] = useState<HTMLElement>();
	const [iconMount, setIconMount] = useState<Element>();
	useLayoutEffect(() => {
		if (!showProjectDot || !name.isConnected) return;
		// A native title update replaces the name's textContent, so never mount inside it.
		const mount = document.createElement("span");
		mount.className = styles.railMount;
		name.before(mount);
		setMarkMount(mount);
		return () => mount.remove();
	}, [name, showProjectDot]);
	useLayoutEffect(() => {
		if (!styled || (kind !== Project.name && kind !== SessionWorkspace.name)) return;
		const link = name.closest(NATIVE_ROW);
		const line = link?.parentElement;
		if (!line) return;
		if (accent) line.style.setProperty("--sessionkit-rail-accent", accent);
		if (kind === SessionWorkspace.name) {
			line.classList.add(sidebar.sessionLine);
			return () => {
				line.classList.remove(sidebar.sessionLine);
				line.style.removeProperty("--sessionkit-rail-accent");
			};
		}
		const item = link.closest('[data-coding-item-of="place"]');
		// The fold's first span holds the normal icon; the next one is the native disclosure chevron.
		const icon = line.querySelector(":scope > [data-coding-fold] > span:first-child");
		line.classList.add(sidebar.projectLine);
		if (accent) line.classList.add(sidebar.projectSwatch);
		item?.classList.add(sidebar.projectItem);
		if (icon) setIconMount(icon);
		return () => {
			line.classList.remove(sidebar.projectLine, sidebar.projectSwatch);
			line.style.removeProperty("--sessionkit-rail-accent");
			item?.classList.remove(sidebar.projectItem);
		};
	}, [accent, kind, name, styled]);
	return (
		<>
			{showProjectDot && markMount?.isConnected ? createPortal(<ProjectDot location={location} />, markMount) : null}
			{styled && iconMount?.isConnected
				? createPortal(
						<span className={sidebar.projectGlyph} aria-hidden="true">
							<LayersIcon />
						</span>,
						iconMount,
					)
				: null}
		</>
	);
}
