import { type FacetSelf, PI_WORKSPACE } from "@earendil-works/pi-roam/v1";
import {
	DockToRightIcon,
	ErrorLine,
	RowHeading,
	RowList,
	RowNote,
	SwitchRow,
	useAction,
	useHeld,
	useMe,
	useMessages,
	useWorkspace,
} from "@earendil-works/pi-roam/v1/web";
import { preferenceSection, usePreference } from "@earendil-works/pi-roam/v1/web/preferences";
import { ModelPicker, useSessionModels } from "@earendil-works/pi-roam/v1/web/providers";
import {
	ProjectMarkersEnabled,
	RightPaneControls,
	SessionKitSettings,
	SessionTabsEnabled,
	SidebarStylingEnabled,
} from "./contract.ts";
import { messages } from "./messages.ts";

export function sessionKitSettings(self: FacetSelf) {
	preferenceSection(self, {
		name: "session-kit",
		title: messages.message("title"),
		icon: DockToRightIcon,
		component: Settings,
	});
}

function Settings() {
	const { t } = useMessages(messages);
	const me = useMe();
	const [rightPane, setRightPane] = usePreference(RightPaneControls);
	const rightPaneAction = useAction();
	const [sessionTabs, setSessionTabs] = usePreference(SessionTabsEnabled);
	const tabsAction = useAction();
	const [projectMarks, setProjectMarks] = usePreference(ProjectMarkersEnabled);
	const marksAction = useAction();
	const [sidebarStyling, setSidebarStyling] = usePreference(SidebarStylingEnabled);
	const sidebarAction = useAction();
	return (
		<>
			<RowList>
				<SwitchRow
					label={t("rightPane")}
					description={t("rightPaneDescription")}
					checked={rightPane}
					disabled={rightPaneAction.pending}
					onChange={(value) => void rightPaneAction.run((ctx) => setRightPane(value, ctx))}
				/>
				<ErrorLine text={rightPaneAction.error} />
				<SwitchRow
					label={t("sessionTabs")}
					description={t("sessionTabsDescription")}
					checked={sessionTabs}
					disabled={tabsAction.pending}
					onChange={(value) => void tabsAction.run((ctx) => setSessionTabs(value, ctx))}
				/>
				<ErrorLine text={tabsAction.error} />
				<SwitchRow
					label={t("projectMarkers")}
					description={t("projectMarkersDescription")}
					checked={projectMarks}
					disabled={marksAction.pending}
					onChange={(value) => void marksAction.run((ctx) => setProjectMarks(value, ctx))}
				/>
				<ErrorLine text={marksAction.error} />
				<SwitchRow
					label={t("sidebarStyling")}
					description={t("sidebarStylingDescription")}
					checked={sidebarStyling}
					disabled={sidebarAction.pending}
					onChange={(value) => void sidebarAction.run((ctx) => setSidebarStyling(value, ctx))}
				/>
				<ErrorLine text={sidebarAction.error} />
			</RowList>
			<RowList>
				<RowHeading>{t("namer")}</RowHeading>
				{me?.kind === "person" && me.owner ? <Namer /> : <RowNote>{t("owner")}</RowNote>}
			</RowList>
		</>
	);
}

function Namer() {
	const { t } = useMessages(messages);
	const held = useHeld(SessionKitSettings, {}, ["settings"]);
	const global = useWorkspace(PI_WORKSPACE, ["info"]);
	const models = useSessionModels(global.kind === "ready" ? global.held.data.info.workspace : undefined, "new");
	const action = useAction(held.kind === "ready" ? held.held.plain : undefined);
	if (held.kind !== "ready") return <RowNote>{held.kind === "loading" ? t("loading") : t("unavailable")}</RowNote>;
	const { data, plain } = held.held;
	return (
		<>
			<RowNote>{t("privacy")}</RowNote>
			<ModelPicker
				variant="rows"
				models={models.kind === "ready" ? models.rows : undefined}
				value={data.settings.model}
				onChange={(model) => {
					if (action.pending) return;
					const sameModel =
						model.provider === data.settings.model?.provider && model.model === data.settings.model.model;
					void action.run((ctx) =>
						plain.setModel({ model: sameModel ? model : { ...model, thinking: "off" } }, ctx),
					);
				}}
				onNone={() => {
					if (!action.pending) void action.run((ctx) => plain.setModel({ model: null }, ctx));
				}}
			/>
			<SwitchRow
				label={t("namer")}
				description={data.settings.model ? t("namerDescription") : t("choose")}
				checked={data.settings.enabled}
				disabled={action.pending || !data.settings.model}
				onChange={(enabled) => void action.run((ctx) => plain.setEnabled({ enabled }, ctx))}
			/>
			<ErrorLine text={action.error} />
		</>
	);
}
