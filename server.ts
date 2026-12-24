import {
	allow,
	bool,
	constant,
	defineFacet,
	deny,
	eq,
	json,
	method,
	nullable,
	obj,
	opt,
	queries,
	query,
	SessionId,
	str,
	until,
	Workspace,
	withAbortSignal,
	withTicks,
} from "@earendil-works/pi-roam/v1";
import { admitOwner, ServerRuntime } from "@earendil-works/pi-roam/v1/server";
import { Preferences } from "@earendil-works/pi-roam/v1/server/preferences";
import {
	NamerSettings,
	NamingJob,
	ProjectMarkersEnabled,
	RightPaneControls,
	SessionKitSettings,
	SessionTabsEnabled,
	SidebarStylingEnabled,
	TitleModel,
	TitleText,
} from "./contract.ts";
import { sessionKit } from "./plugin.ts";
import { serveProjectColors } from "./project-colors-server.ts";
import { cleanTitle } from "./title.ts";

const Config = sessionKit.table("config", {
	version: 1,
	columns: { key: str<"namer">(), settings: json(NamerSettings, { version: 1 }) },
	key: ["key"],
});
const Attempts = sessionKit.table("attempts", {
	version: 1,
	columns: { session: SessionId, expected: opt(str()) },
	key: ["session"],
});
const Store = sessionKit.local("store", {
	version: 1,
	params: {},
	members: {
		configs: queries(NamerSettings, { namer: obj({}) }),
		setEnabled: method(obj({ enabled: bool() })),
		setModel: method(obj({ model: nullable(TitleModel) })),
		claim: method(obj({ session: SessionId, current: TitleText }), nullable(TitleModel)),
		consume: method(obj({ session: SessionId, current: TitleText }), nullable(TitleModel)),
	},
});
const DEFAULT = { enabled: false, model: null } as const;
const KEY = { key: "namer" } as const;

export default defineFacet((host, self) => {
	serveProjectColors(host);
	self.contribute(Preferences, [ProjectMarkersEnabled, SessionTabsEnabled, SidebarStylingEnabled, RightPaneControls]);
	host.serve(Store, (_params, store) => {
		const config = store.table(Config);
		const attempts = store.table(Attempts);
		return {
			configs: store.queries(
				config,
				{ reads: ["settings"], map: ({ settings }) => settings },
				{
					namer: (_params: object) => query(Config).where((row) => eq(row.key, KEY.key)),
				},
			),
			setEnabled: ({ enabled }, ctx) =>
				store.tx(async (tx) => {
					const settings = (await tx.get(config, KEY))?.settings ?? DEFAULT;
					tx.put(config, { ...KEY, settings: { ...settings, enabled: enabled && settings.model !== null } });
					return null;
				}, ctx),
			setModel: ({ model }, ctx) =>
				store.tx(async (tx) => {
					const settings = (await tx.get(config, KEY))?.settings ?? DEFAULT;
					tx.put(config, {
						...KEY,
						settings: { ...settings, model, enabled: model !== null && settings.enabled },
					});
					return null;
				}, ctx),
			claim: ({ session, current }, ctx) =>
				store.tx(async (tx) => {
					const settings = (await tx.get(config, KEY))?.settings;
					if (!settings?.enabled || !settings.model || (await tx.get(attempts, { session }))) return null;
					tx.put(attempts, { session, expected: current });
					return settings.model;
				}, ctx),
			consume: ({ session, current }, ctx) =>
				store.tx(async (tx) => {
					const settings = (await tx.get(config, KEY))?.settings;
					const attempt = await tx.get(attempts, { session });
					if (!settings?.enabled || !settings.model || attempt?.expected !== current) return null;
					tx.update(attempts, { session }, { expected: undefined });
					return settings.model;
				}, ctx),
		};
	});
	host.serve(
		SessionKitSettings,
		(_params, _principal, _admission, instance) => {
			const store = instance.get(Store, {});
			const configs = instance.liveQuery(store.configs.namer, {}, { first: 1 });
			return {
				settings: instance.derive([configs], ([{ rows }]) => rows[0] ?? DEFAULT),
				setEnabled: (args, ctx) => store.setEnabled(args, ctx),
				setModel: (args, ctx) => store.setModel(args, ctx),
			};
		},
		{ admit: admitOwner },
	);
	host.serve(
		NamingJob,
		(_params, principal, _admission, instance) => {
			if (principal.kind !== "worker") throw new Error("Session Kit: session workers only");
			const session = principal.session;
			const runtime = instance.registry(ServerRuntime);
			const store = instance.get(Store, {});
			return {
				claim: async ({ current }, ctx) => {
					const [settings] = (await store.configs.namer.page({}, 1, ctx)).items;
					if (!settings?.enabled || !settings.model) return null;
					return runtime.value.host.root(async (root) => {
						const ws = await root.get(Workspace, { workspace: session });
						try {
							// Pi Roam's own first-message name lands independently from the input commit.
							if (ws.info.value.name !== current) {
								const signal = AbortSignal.any([
									AbortSignal.timeout(2000),
									...(root.abortSignal ? [root.abortSignal] : []),
								]);
								await until(ws.info, (info) => info.name === current, withAbortSignal(signal, root));
							}
							return ws.info.value.name === current ? store.claim({ session, current }, ctx) : null;
						} finally {
							ws.release();
						}
					}, ctx);
				},
				finish: async ({ current, title }, ctx) => {
					if (
						cleanTitle(title) !== title ||
						title === current ||
						!(await store.consume({ session, current }, ctx))
					)
						return null;
					await runtime.value.host.root(async (root) => {
						const ws = await root.get(Workspace, { workspace: session });
						if (ws.info.value.name === current) await withTicks(ws, "rename")?.setName({ name: title }, root);
					}, ctx);
					return null;
				},
			};
		},
		{
			admit: (_params, principal) =>
				constant(principal.kind === "worker" ? allow({}) : deny("Session Kit: session workers only")),
		},
	);
});
