import { IconButton, Tooltip } from "@earendil-works/elanor-react";
import {
	checkValue,
	type FacetSelf,
	type KindName,
	mayMake,
	PI_WORKSPACE,
	WorkspaceId,
} from "@earendil-works/pi-roam/v1";
import { CodingApp, Project } from "@earendil-works/pi-roam/v1/coding";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	AddIcon,
	AddThing,
	ChatBubbleIcon,
	command,
	DescriptionIcon,
	homePath,
	KeyboardArrowDownIcon,
	LayersIcon,
	Menu,
	navigate,
	pageHold,
	useCommand,
	useCommandKeys,
	useLinks,
	useLocate,
	useMessages,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { useRoute } from "@earendil-works/pi-roam/v1/web/kit";
import { type ComponentType, useEffect, useLayoutEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import styles from "./creation.module.css";
import { messages } from "./messages.ts";
import { sessionKit } from "./plugin.ts";

const NewSession = {
	id: sessionKit.id("start-session"),
	title: messages.message("newSessionCommand"),
	icon: ChatBubbleIcon,
	keys: ["mod+; n"],
} as const;
const NewProject = {
	id: sessionKit.id("start-project"),
	title: messages.message("newProjectCommand"),
	icon: LayersIcon,
	keys: ["mod+; p"],
} as const;
const Document = { name: "pi.markdown-documents.document" as KindName };
const MAKE = ["info", "makes"] as const;
const RAIL = "[data-coding-rail]";
const NATIVE_NEW = `${RAIL} [data-coding-new]:has([data-coding-new-label])`;
const PLACE = '[data-coding-item-of="place"]';
const ROW = "[data-coding-row]";
const MORE = "[data-coding-more]";
const MOUNTS = `${RAIL}, [data-coding-new], ${PLACE}, ${ROW}, ${MORE}`;
type Place = { readonly workspace: WorkspaceId; readonly name: string };
type Adding = { readonly workspace: WorkspaceId; readonly kind?: KindName };

export function creation(self: FacetSelf) {
	command(self, NewSession);
	command(self, NewProject);
	pageHold(self, CreationHold);
}

function CreationHold() {
	const route = useRoute();
	const coding =
		route.kind === "home"
			? route.app?.app === CodingApp
			: (route.kind === "target" || route.kind === "at") &&
				route.face.kind === "app" &&
				route.face.app === CodingApp;
	return coding ? <CodingCreation /> : null;
}

function CodingCreation() {
	const route = useRoute();
	const links = useLinks();
	const { t } = useMessages(messages);
	const sessionKeys = useCommandKeys(NewSession);
	const projectKeys = useCommandKeys(NewProject);
	const target = route.kind === "target" || route.kind === "at" ? route.target : undefined;
	const located = useLocate(target);
	const path = located.kind === "ready" ? located.path : undefined;
	const preset = route.kind === "home" && route.piece[0] === "~new" ? route.piece[1] : undefined;
	const root = useWorkspace(PI_WORKSPACE, MAKE);
	const rootId = root.kind === "ready" ? root.held.data.info.workspace : undefined;
	const currentProject = path?.findLast((row) => row.kind === Project.name)?.workspace;
	const placeId =
		target && !path
			? undefined
			: (currentProject ??
				(preset && checkValue(WorkspaceId, preset) === undefined ? (preset as WorkspaceId) : rootId));
	const current = useWorkspace(placeId, MAKE);
	const hereId = path?.at(-1)?.workspace ?? placeId;
	const here = useWorkspace(hereId, MAKE);
	const [adding, setAdding] = useState<Adding>();
	const [focus, setFocus] = useState<{ readonly workspace: WorkspaceId }>();
	const [mounts, setMounts] = useState<readonly HTMLElement[]>([]);
	const [rows, setRows] = useState<readonly HTMLElement[]>([]);

	function offered(hold: typeof current, kind: { readonly name: KindName }): Place | undefined {
		if (hold.kind !== "ready" || !hold.held.can.make || !mayMake(hold.held.data.makes, kind)) return undefined;
		return hold.held.data.info;
	}
	const session = offered(current, SessionWorkspace);
	const global = offered(root, SessionWorkspace);
	const project = offered(root, Project);
	const doc = offered(here, Document);
	const more =
		here.kind === "ready" && here.held.can.make && here.held.data.makes.length ? here.held.data.info : undefined;
	const name = (place: Place) => (place.workspace === rootId ? t("creationGlobal") : place.name);
	function start(workspace: WorkspaceId) {
		setFocus({ workspace });
		// Coding’s public “New session” offer uses this same start address, not a make call.
		navigate(homePath(["~new", workspace], CodingApp));
	}
	const newSession = useMemo(
		() =>
			new Map([
				[
					SessionWorkspace.name,
					(workspace: WorkspaceId) => {
						setAdding(undefined);
						setFocus({ workspace });
						navigate(homePath(["~new", workspace], CodingApp));
					},
				],
			]),
		[],
	);

	useCommand(
		NewSession,
		session
			? () => {
					if (!adding && !inOverlay()) start(session.workspace);
				}
			: undefined,
	);
	useCommand(
		NewProject,
		project
			? () => {
					if (!adding && !inOverlay()) setAdding({ workspace: project.workspace, kind: Project.name });
				}
			: undefined,
	);

	useEffect(() => {
		const scan = () => {
			const next = [...document.querySelectorAll<HTMLElement>(NATIVE_NEW)].flatMap((button) =>
				button.parentElement ? [button.parentElement] : [],
			);
			const nextRows = [...document.querySelectorAll<HTMLElement>(`${RAIL} ${PLACE} ${ROW}`)].filter((link) =>
				link.closest("[data-coding-item-of]")?.matches(PLACE),
			);
			setMounts((before) => sameNodes(before, next));
			setRows((before) => sameNodes(before, nextRows));
		};
		const observer = new MutationObserver((records) => {
			if (
				records.some((record) =>
					[...record.addedNodes, ...record.removedNodes].some(
						(node) => node instanceof Element && (node.matches(MOUNTS) || node.querySelector(MOUNTS)),
					),
				)
			)
				scan();
		});
		observer.observe(document.body, { childList: true, subtree: true });
		scan();
		return () => observer.disconnect();
	}, []);

	useEffect(() => {
		if (!focus) return;
		const selector = `[data-coding-start] [data-coding-start-composer="${CSS.escape(focus.workspace)}"] [contenteditable="true"]`;
		const tryFocus = () => {
			const input = document.querySelector<HTMLElement>(selector);
			if (!input?.getClientRects().length || inOverlay()) return;
			observer.disconnect();
			input.focus({ preventScroll: true });
		};
		const observer = new MutationObserver(tryFocus);
		observer.observe(document.body, {
			childList: true,
			subtree: true,
			attributes: true,
			attributeFilter: ["contenteditable", "inert", "hidden", "data-closed"],
		});
		const frame = requestAnimationFrame(tryFocus);
		const timeout = setTimeout(() => observer.disconnect(), 2500);
		return () => {
			observer.disconnect();
			cancelAnimationFrame(frame);
			clearTimeout(timeout);
		};
	}, [focus]);

	const hasChoices = session || global || project || doc || more;
	return (
		<>
			{hasChoices
				? mounts.map((mount) =>
						createPortal(
							<div className={styles.split} data-sessionkit-create="">
								{session ? (
									<Hint label={t("newSessionIn", name(session))} keys={sessionKeys}>
										<button
											className={styles.start}
											type="button"
											aria-label={t("newSessionIn", name(session))}
											onClick={() => start(session.workspace)}
										>
											<AddIcon />
											<span>{t("newSessionLabel")}</span>
											<small>{name(session)}</small>
										</button>
									</Hint>
								) : null}
								<Menu.Root>
									<Menu.Trigger
										render={
											<button
												className={session ? styles.chevron : styles.start}
												type="button"
												aria-label={t("creationOptions")}
												title={t("creationOptions")}
											/>
										}
									>
										{session ? null : (
											<>
												<AddIcon />
												<span>{t("creationNew")}</span>
											</>
										)}
										<KeyboardArrowDownIcon />
									</Menu.Trigger>
									<Menu.Portal>
										<Menu.Positioner anchor={mount} align="start" sideOffset={6}>
											<Menu.Popup className={styles.menu} data-sessionkit-creation-menu="">
												{session || global || project ? (
													<Menu.Group>
														<Menu.GroupLabel className={styles.group}>
															{t("creationStart")}
														</Menu.GroupLabel>
														{session ? (
															<Choice
																icon={ChatBubbleIcon}
																title={t("newSessionIn", name(session))}
																detail={t("creationComposer")}
																keys={sessionKeys}
																onChoose={() => start(session.workspace)}
															/>
														) : null}
														{global && global.workspace !== session?.workspace ? (
															<Choice
																icon={ChatBubbleIcon}
																title={t("newSessionIn", name(global))}
																detail={t("creationComposer")}
																onChoose={() => start(global.workspace)}
															/>
														) : null}
														{project ? (
															<Choice
																icon={LayersIcon}
																title={t("newProjectLabel")}
																detail={t("creationFolder")}
																keys={projectKeys}
																onChoose={() =>
																	setAdding({ workspace: project.workspace, kind: Project.name })
																}
															/>
														) : null}
													</Menu.Group>
												) : null}
												{(session || global || project) && (doc || more) ? <Menu.Separator /> : null}
												{doc || more ? (
													<Menu.Group>
														<Menu.GroupLabel className={styles.group}>
															{t("createAt", name((doc ?? more)!))}
														</Menu.GroupLabel>
														{doc ? (
															<Choice
																icon={DescriptionIcon}
																title={t("newDocumentLabel")}
																detail={
																	path?.at(-1)?.kind === SessionWorkspace.name
																		? t("creationDocument")
																		: t("creationMarkdown")
																}
																onChoose={() =>
																	setAdding({ workspace: doc.workspace, kind: Document.name })
																}
															/>
														) : null}
														{more ? (
															<Choice
																icon={AddIcon}
																title={t("creationMore")}
																detail={t("creationSearch")}
																onChoose={() => setAdding({ workspace: more.workspace })}
															/>
														) : null}
													</Menu.Group>
												) : null}
											</Menu.Popup>
										</Menu.Positioner>
									</Menu.Portal>
								</Menu.Root>
							</div>,
							mount,
							mount.closest("[data-coding-drawer-kept]") ? "drawer" : "sidebar",
						),
					)
				: null}
			{rows.map((link) => {
				const id = link.dataset.codingRow;
				return id && checkValue(WorkspaceId, id) === undefined ? (
					<ProjectStart
						key={`${id}:${link.closest("[data-coding-drawer-kept]") ? "drawer" : "sidebar"}`}
						link={link}
						workspace={id as WorkspaceId}
						keys={session?.workspace === id ? sessionKeys : null}
						start={start}
					/>
				) : null;
			})}
			{adding ? (
				<AddThing
					workspace={adding.workspace}
					start={adding.kind ? { kind: adding.kind } : undefined}
					instead={newSession}
					onClose={() => setAdding(undefined)}
					onAdded={(added) => {
						setAdding(undefined);
						links.open(
							added.kind === "workspace"
								? { kind: "workspace", workspace: added.workspace }
								: { kind: "thing", workspace: adding.workspace, thing: added.thing },
							{ kind: "app", app: CodingApp },
						);
					}}
				/>
			) : null}
		</>
	);
}

function sameNodes(before: readonly HTMLElement[], next: readonly HTMLElement[]) {
	return before.length === next.length && before.every((node, i) => node === next[i]) ? before : next;
}

function inOverlay() {
	return Boolean(document.activeElement?.closest('[role="dialog"], [role="menu"]'));
}

function ProjectStart({
	link,
	workspace,
	keys,
	start,
}: {
	readonly link: HTMLElement;
	readonly workspace: WorkspaceId;
	readonly keys: string | null;
	readonly start: (workspace: WorkspaceId) => void;
}) {
	const held = useWorkspace(workspace, MAKE);
	const { t } = useMessages(messages);
	const info =
		held.kind === "ready" &&
		held.held.data.info.kind === Project.name &&
		held.held.can.make &&
		mayMake(held.held.data.makes, SessionWorkspace)
			? held.held.data.info
			: undefined;
	const more = link.parentElement?.querySelector<HTMLElement>(MORE);
	const [mount, setMount] = useState<HTMLElement>();
	useLayoutEffect(() => {
		if (!info || !more?.isConnected) return;
		const holder = document.createElement("span");
		holder.className = styles.projectAction;
		more.before(holder);
		setMount(holder);
		return () => holder.remove();
	}, [info, more]);
	if (!info || !mount?.isConnected) return null;
	const label = t("newSessionIn", info.name);
	return createPortal(
		<Hint label={label} keys={keys}>
			<IconButton
				aria-label={label}
				density="compact"
				hierarchy="tertiary"
				data-sessionkit-project-start=""
				onClick={() => start(workspace)}
			>
				<AddIcon />
			</IconButton>
		</Hint>,
		mount,
	);
}

function Hint({
	label,
	keys,
	children,
}: {
	readonly label: string;
	readonly keys: string | null;
	readonly children: React.ReactElement;
}) {
	return (
		<Tooltip.Root>
			<Tooltip.Trigger render={children} />
			<Tooltip.Portal>
				<Tooltip.Positioner sideOffset={6}>
					<Tooltip.Popup>
						<span className={styles.hint}>
							{label}
							{keys ? <kbd>{keys}</kbd> : null}
						</span>
					</Tooltip.Popup>
				</Tooltip.Positioner>
			</Tooltip.Portal>
		</Tooltip.Root>
	);
}

function Choice({
	icon: Icon,
	title,
	detail,
	keys,
	onChoose,
}: {
	readonly icon: ComponentType;
	readonly title: string;
	readonly detail: string;
	readonly keys?: string | null;
	readonly onChoose: () => void;
}) {
	return (
		<Menu.Item icon={<Icon />} closeOnClick onClick={onChoose}>
			<span className={styles.choiceWords}>
				<span className={styles.choiceMain}>
					<span>{title}</span>
					{keys ? <kbd className={styles.keys}>{keys}</kbd> : null}
				</span>
				<small>{detail}</small>
			</span>
		</Menu.Item>
	);
}
