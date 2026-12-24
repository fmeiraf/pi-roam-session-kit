import { arr, bool, method, nullable, obj, Server, Session, SessionId, str } from "@earendil-works/pi-roam/v1";
import { ConversationKey, ModelChoice } from "@earendil-works/pi-roam/v1/harness";
import { defineMentionType } from "@earendil-works/pi-roam/v1/mentions";
import { sessionKit } from "./plugin.ts";

export const PaneFocusEnabled = sessionKit.preference<boolean>("pane-focus", {
	version: 1,
	schema: bool(),
	default: true,
});
export const TitleModel = ModelChoice;
export const NamerSettings = obj({ enabled: bool(), model: nullable(TitleModel) });
export const TitleText = str({ min: 1, max: 100 });

export const SessionKitSettings = sessionKit.remote("settings", {
	version: 1,
	params: {},
	hostAddress: () => Server(),
	admission: obj({}),
	state: { settings: NamerSettings },
	methods: {
		setEnabled: method(obj({ enabled: bool() })),
		setModel: method(obj({ model: nullable(TitleModel) })),
	},
});

// A worker can claim and update only its own session; no session id is accepted from the caller.
export const NamingJob = sessionKit.remote("naming-job", {
	version: 1,
	params: {},
	hostAddress: () => Server(),
	admission: obj({}),
	state: {},
	methods: {
		claim: method(obj({ current: TitleText }), nullable(TitleModel)),
		finish: method(obj({ current: TitleText, title: TitleText })),
	},
});

export const TabsBesideChat = sessionKit.preference<boolean>("tabs-beside-chat", {
	version: 1,
	schema: bool(),
	default: true,
});
export const SessionTabsEnabled = sessionKit.preference<boolean>("session-tabs", {
	version: 1,
	schema: bool(),
	default: true,
});

export const SidebarStylingEnabled = sessionKit.preference<boolean>("sidebar-styling", {
	version: 1,
	schema: bool(),
	default: true,
});

export const ProjectMarkersEnabled = sessionKit.preference<boolean>("project-markers", {
	version: 1,
	schema: bool(),
	default: true,
});

export const MAX_CHATS = 48;
export const ChatName = str({ max: 80 });
export const ExtraChat = obj({ conversation: ConversationKey, name: ChatName });

/** Separate conversations that still use the enclosing session's access and things. */
export const SessionChats = sessionKit.remote("session-chats", {
	version: 1,
	params: { session: SessionId },
	hostAddress: ({ session }) => Session({ session }),
	admission: obj({}),
	state: { chats: arr(ExtraChat, { max: MAX_CHATS }) },
	methods: { create: method(obj({ name: ChatName }), ExtraChat) },
	ticks: { read: { gives: ["chats"] }, configure: { gives: ["create"] } },
});

export const ChatSubject = obj({ session: SessionId, conversation: ConversationKey });
export const ChatMention = defineMentionType(sessionKit.id("chat"), ChatSubject);
