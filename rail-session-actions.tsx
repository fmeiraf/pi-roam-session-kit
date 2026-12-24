import { IconButton } from "@earendil-works/elanor-react";
import { type Context, checkValue, type FacetSelf, WorkspaceId } from "@earendil-works/pi-roam/v1";
import { CodingApp } from "@earendil-works/pi-roam/v1/coding";
import { SessionWorkspace } from "@earendil-works/pi-roam/v1/sessions";
import {
	ArchiveIcon,
	ConfirmPopover,
	DeleteIcon,
	ErrorLine,
	pageHold,
	useAction,
	useLinks,
	useLocate,
	useMessages,
	useNarrowViewport,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { useRoute } from "@earendil-works/pi-roam/v1/web/kit";
import { type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { messages } from "./messages.ts";
import styles from "./rail-session-actions.module.css";
import { useForgetSessionTab } from "./workspace-tabs.tsx";

const ITEM = ':is([data-coding-item-of="session"], [data-coding-pinned-item])';
const ROW = `${ITEM} [data-coding-row]:not([hidden])`;
const MORE = "[data-coding-more]";
const CHANGES = `${ITEM}, [data-coding-row], ${MORE}`;
const INFO = ["info"] as const;

type RailMount = { readonly link: HTMLElement; readonly more: HTMLElement; readonly session: WorkspaceId };

export function railSessionActions(self: FacetSelf) {
	pageHold(self, RailActionsHold);
}

function RailActionsHold() {
	const narrow = useNarrowViewport();
	// The compact drawer already exposes these actions in its row menu.
	return narrow ? null : <DesktopRailActions />;
}

function DesktopRailActions() {
	const [rows, setRows] = useState<readonly RailMount[]>([]);
	const route = useRoute();
	const active = useRef<WorkspaceId | undefined>(undefined);
	useLayoutEffect(() => {
		active.current =
			(route.kind === "at" || route.kind === "target") && route.target.kind === "workspace"
				? route.target.workspace
				: undefined;
	}, [route]);
	useEffect(() => {
		const scan = () => {
			const next = [...document.querySelectorAll<HTMLElement>(ROW)].flatMap((link) => {
				const session = link.dataset.codingRow;
				const more = link.parentElement?.querySelector<HTMLElement>(MORE);
				return session && more && checkValue(WorkspaceId, session) === undefined
					? [{ link, more, session: session as WorkspaceId }]
					: [];
			});
			setRows((before) =>
				before.length === next.length &&
				before.every((row, index) => row.link === next[index].link && row.more === next[index].more)
					? before
					: next,
			);
		};
		const observer = new MutationObserver((records) => {
			if (
				records.some((record) =>
					record.type === "attributes"
						? record.target instanceof Element && record.target.matches("[data-coding-row]")
						: [...record.addedNodes, ...record.removedNodes].some(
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
			attributeFilter: ["hidden"],
		});
		scan();
		return () => observer.disconnect();
	}, []);
	return rows.map((row) => (
		<RailRowActions
			key={`${row.session}:${row.link.closest("[data-coding-pinned-item]") ? "pinned" : "main"}`}
			row={row}
			active={active}
		/>
	));
}

function RailRowActions({
	row,
	active,
}: {
	readonly row: RailMount;
	readonly active: RefObject<WorkspaceId | undefined>;
}) {
	const located = useLocate({ kind: "workspace", workspace: row.session });
	const leaf = located.kind === "ready" ? located.path.at(-1) : undefined;
	const session = leaf?.kind === SessionWorkspace.name && leaf.workspace === row.session ? leaf : undefined;
	const parent = session && located.kind === "ready" ? located.path.at(-2)?.workspace : undefined;
	const held = useWorkspace(parent, INFO);
	const move = held.kind === "ready" ? held.held.can.move : undefined;
	const action = useAction(move);
	const forget = useForgetSessionTab();
	const links = useLinks();
	const { t } = useMessages(messages);
	const [mount, setMount] = useState<HTMLElement>();
	const allowed = session !== undefined && move !== undefined;
	useLayoutEffect(() => {
		if (!allowed || !row.more.isConnected) return;
		// Use the native hover/focus reveal, in front of the menu and outside the session link.
		const mount = document.createElement("span");
		mount.className = styles.controls;
		row.more.before(mount);
		setMount(mount);
		return () => mount.remove();
	}, [allowed, row.more]);
	if (!session || !parent || !move || !mount?.isConnected) return null;

	async function change(kind: "archive" | "delete", ctx: Context) {
		if (!move || !parent) return;
		if (kind === "archive") await move.archiveWorkspace({ workspace: row.session, archived: true }, ctx);
		else await move.removeWorkspace({ workspace: row.session }, ctx);
		if (active.current === row.session)
			links.replace({ kind: "workspace", workspace: parent }, { kind: "app", app: CodingApp });
		forget(row.session);
	}

	const item = row.link.closest(ITEM);
	return (
		<>
			{createPortal(
				<>
					<IconButton
						aria-label={t("archiveSession", session.name)}
						title={t("archiveAction")}
						density="compact"
						hierarchy="tertiary"
						disabled={action.pending}
						onClick={() => void action.run((ctx) => change("archive", ctx))}
					>
						<ArchiveIcon />
					</IconButton>
					<ConfirmPopover
						trigger={
							<IconButton
								aria-label={t("deleteSession", session.name)}
								title={t("deleteAction")}
								className={styles.delete}
								density="compact"
								hierarchy="tertiary"
								disabled={action.pending}
							>
								<DeleteIcon />
							</IconButton>
						}
						title={t("confirmDeleteSession", session.name)}
						text={t("deleteSessionWarning")}
						act={t("deleteAction")}
						onConfirm={(ctx) => change("delete", ctx)}
					/>
				</>,
				mount,
			)}
			{item && action.error ? createPortal(<ErrorLine text={action.error} />, item) : null}
		</>
	);
}
