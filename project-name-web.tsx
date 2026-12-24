import { checkValue, type FacetSelf, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { Files } from "@earendil-works/pi-roam/v1/files";
import { messages as locationMessages } from "@earendil-works/pi-roam/v1/sessions";
import { pageHold, useHeld, useMessages, useNames } from "@earendil-works/pi-roam/v1/web";
import { useMachines } from "@earendil-works/pi-roam/v1/web/environments";
import { useEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import { folderFromLabel, nameFromFolder } from "./project-name.ts";

const STEP = `[data-things-make-step="${Project.name}"]`;
const FOLDER = "[data-coding-project-make] [data-coding-folder] [data-sessions-location] > :first-child";
const EDIT = "[data-things-make-name]";
const OPEN = "[data-things-make-name-open]";
const HOME = ["home"] as const;

export function projectNameFromFolder(self: FacetSelf) {
	pageHold(self, ProjectNameForms);
}

function ProjectNameForms() {
	const [form, setForm] = useState<HTMLElement | null>(null);
	useEffect(() => {
		const scan = () => setForm(document.querySelector<HTMLElement>(STEP));
		const observer = new MutationObserver((records) => {
			if (
				records.some((record) =>
					[...record.addedNodes, ...record.removedNodes].some(
						(node) => node instanceof Element && (node.matches(STEP) || node.querySelector(STEP)),
					),
				)
			)
				scan();
		});
		observer.observe(document.body, { childList: true, subtree: true });
		scan();
		return () => observer.disconnect();
	}, []);
	const workspace = form?.closest<HTMLElement>("[data-things-add-thing]")?.dataset.thingsAddThing;
	// Leaving and re-entering the native make step starts with a new draft, even in the same sheet.
	return form && workspace && checkValue(WorkspaceId, workspace) === undefined ? (
		<ProjectNameDraft form={form} workspace={workspace as WorkspaceId} />
	) : null;
}

function ProjectNameDraft({ form, workspace }: { readonly form: HTMLElement; readonly workspace: WorkspaceId }) {
	const [label, setLabel] = useState("");
	const manual = useRef(false);
	const lastSuggestion = useRef<string>(undefined);
	const filling = useRef(false);
	const machines = useMachines(workspace);
	const { t } = useMessages(locationMessages);
	const defaultName = useNames().kind(Project.name);
	const selected =
		machines.kind === "ready" ? folderFromLabel(label, machines.rows, t.bind(null, "machineFolder")) : undefined;
	const home = useHeld(Files, selected?.folder === "~" ? { workspace, machine: selected.machine } : undefined, HOME);
	const homeAnswer = home.kind === "ready" ? home.held.data.home : undefined;
	const path =
		selected?.folder !== "~" ? selected?.folder : homeAnswer?.kind === "found" ? homeAnswer.home : undefined;
	const name = path ? (nameFromFolder(path) ?? defaultName) : undefined;

	useEffect(() => {
		manual.current = false;
		lastSuggestion.current = undefined;
		const read = () => setLabel(form.querySelector(FOLDER)?.textContent?.trim() ?? "");
		const edited = (event: Event) => {
			if (!filling.current && event.target instanceof HTMLInputElement && event.target.matches(EDIT))
				manual.current = true;
		};
		const observer = new MutationObserver(read);
		observer.observe(form, { childList: true, characterData: true, subtree: true });
		form.addEventListener("input", edited, true);
		read();
		return () => {
			observer.disconnect();
			form.removeEventListener("input", edited, true);
		};
	}, [form]);

	useEffect(() => {
		if (!name) return;
		const frame = requestAnimationFrame(() => {
			if (manual.current || !form.isConnected || form.querySelector(EDIT)) return;
			const open = form.querySelector<HTMLButtonElement>(OPEN);
			const visibleName = open?.textContent?.trim();
			if (!open || visibleName === name || (visibleName !== defaultName && visibleName !== lastSuggestion.current))
				return;
			const previous = document.activeElement;
			// Pi Roam 1.10 has no extension slot for another plugin to supply ProjectMake's name.
			// Use its own name editor so the suggestion is part of the original, permission-checked make.
			filling.current = true;
			try {
				flushSync(() => open.click());
				const input = form.querySelector<HTMLInputElement>(EDIT);
				if (!input) return;
				const setValue = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")?.set;
				if (setValue) {
					lastSuggestion.current = name;
					flushSync(() => {
						setValue.call(input, name);
						input.dispatchEvent(new Event("input", { bubbles: true }));
					});
				}
				flushSync(() => input.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true })));
				if (
					previous instanceof HTMLElement &&
					previous.isConnected &&
					form.closest("[role=dialog]")?.contains(previous)
				)
					previous.focus({ preventScroll: true });
			} finally {
				filling.current = false;
			}
		});
		return () => cancelAnimationFrame(frame);
	}, [defaultName, form, name]);

	return null;
}
