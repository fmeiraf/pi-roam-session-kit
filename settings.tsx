import { type FacetSelf, PI_WORKSPACE } from "@earendil-works/pi-roam/v1";
import {
	ErrorLine,
	OpenInFullIcon,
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
	PaneFocusEnabled,
	ProjectMarkersEnabled,
	SessionKitSettings,
	SessionTabsEnabled,
	SidebarStylingEnabled,
	TabsBesideChat,
} from "./contract.ts";
import { messages } from "./messages.ts";

export function sessionKitSettings(self: FacetSelf) {
	preferenceSection(self, {
		name: "session-kit",
		title: messages.message("title"),
		icon: OpenInFullIcon,
		component: Settings,
	});
}

function Settings() {
	const { t } = useMessages(messages);
	const me = useMe();
	const [paneFocus, setPaneFocus] = usePreference(PaneFocusEnabled);
	const paneAction = useAction();
	const [besideChat, setBesideChat] = usePreference(TabsBesideChat);
	const besideAction = useAction();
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
					label={t("paneFocus")}
					description={t("paneDescription")}
					checked={paneFocus}
					disabled={paneAction.pending}
					onChange={(value) => void paneAction.run((ctx) => setPaneFocus(value, ctx))}
				/>
				<ErrorLine text={paneAction.error} />
				<SwitchRow
					label={t("besideChat")}
					description={t("besideChatDescription")}
					checked={besideChat}
					disabled={besideAction.pending}
					onChange={(value) => void besideAction.run((ctx) => setBesideChat(value, ctx))}
				/>
				<ErrorLine text={besideAction.error} />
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
