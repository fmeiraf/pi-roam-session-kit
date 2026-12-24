import { defineFacet, Translations } from "@earendil-works/pi-roam/v1";
import { pageHold } from "@earendil-works/pi-roam/v1/web";
import { chatMentionPage } from "./chat-mention-web.tsx";
import { creation } from "./creation.tsx";
import { messages } from "./messages.ts";
import { projectMarkers } from "./project-markers.tsx";
import { projectNameFromFolder } from "./project-name-web.tsx";
import { railSessionActions } from "./rail-session-actions.tsx";
import { searchFooter } from "./search-footer.tsx";
import { sessionChatsViews } from "./session-chats.tsx";
import { sessionKitSettings } from "./settings.tsx";
import { WorkspaceTabsHold } from "./workspace-tabs.tsx";

import "./subagents-panel.module.css";

export default defineFacet((_host, self) => {
	self.contribute(Translations, messages.translations);
	pageHold(self, WorkspaceTabsHold);
	projectMarkers(self);
	projectNameFromFolder(self);
	creation(self);
	searchFooter(self);
	railSessionActions(self);
	sessionKitSettings(self);
	sessionChatsViews(self);
	chatMentionPage(self);
});
