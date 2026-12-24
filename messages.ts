import { sessionKit } from "./plugin.ts";

export const messages = sessionKit.messages({
	en: {
		title: "Session Kit",
		paneFocus: "Pane Focus",
		besideChat: "Tabs beside Chat",
		besideChatDescription:
			"Open new views next to Chat. Pin a tab to the right; thoughts and tool details open there automatically.",
		sessionTabs: "Session Tabs",
		archiveAction: "Archive",
		archiveSession: (name: string) => `Archive “${name}”`,
		deleteAction: "Delete",
		deleteSession: (name: string) => `Delete “${name}”`,
		confirmDeleteSession: (name: string) => `Delete “${name}”?`,
		deleteSessionWarning:
			"This permanently deletes the session, including its chats, documents, and other contents. It can’t be undone.",
		sidebarStyling: "Sidebar styling",
		sidebarStylingDescription: "Show stronger project headings, layer icons, and quieter session rows in Coding.",
		projectMarkers: "Project markers",
		projectMarkersDescription:
			"Show project colors on sidebar headings and open tabs, with a subtle tint on the active session.",
		sessionTabsDescription: "Keep open Coding sessions in a tab bar and return to each session’s last view.",
		paneDescription: "Show expand and restore controls beside the active tab in a split pane.",
		namer: "Session Namer",
		namerDescription: "Give new Coding sessions a short title after their first reply.",
		privacy:
			"When enabled for this Pi, a short excerpt of the opening exchange goes to the selected provider. The model must be available to the session. Manually chosen titles stay as they are.",
		choose: "Choose a fast, low-cost model before enabling Session Namer.",
		owner: "Only the Pi owner can configure Session Namer.",
		loading: "Loading Session Namer settings…",
		unavailable: "Session Namer settings aren’t available.",
		chats: "Chats",
		chatMentions: "Chats in this session",
		chatMention: "session chat",
		currentChat: "Current chat",
		chat: "Chat",
		main: "Main chat",
		create: "New chat",
		name: "Chat name (optional)",
		shared:
			"Each chat has its own history and model. Files and documents belong to the session and can be used in any chat here.",
		empty: "No additional chats yet.",
		missing: "This chat is not available.",
		needEdit: "Session editors can create a chat.",
		loadingChats: "Loading chats…",
		failure: "Couldn’t load chats.",
	},
});
