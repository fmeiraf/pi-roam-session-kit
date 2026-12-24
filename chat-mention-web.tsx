import type { FacetSelf, Static } from "@earendil-works/pi-roam/v1";
import { CodingApp } from "@earendil-works/pi-roam/v1/coding";
import { rankLabel } from "@earendil-works/pi-roam/v1/mentions";
import { ChatBubbleIcon, useHeld, useMessages } from "@earendil-works/pi-roam/v1/web";
import { mentionType, type SourceProps } from "@earendil-works/pi-roam/v1/web/mentions";
import { useEffect } from "react";
import { ChatMention, type ChatSubject, SessionChats } from "./contract.ts";
import { messages } from "./messages.ts";
import { ChatPane } from "./session-chats.tsx";

const READ = ["chats"] as const;

export function chatMentionPage(self: FacetSelf) {
	mentionType(self, ChatMention, {
		title: messages.message("chatMentions"),
		icon: ChatBubbleIcon,
		source: ChatSource,
		describe: () => messages.message("chatMention"),
		open: ({ session, conversation }) => ({
			kind: "target",
			target: { kind: "workspace", workspace: session },
			to: { kind: "app", app: CodingApp, piece: ["~side", ChatPane.part, conversation] },
		}),
	});
}

function ChatSource({
	base,
	query,
	report,
	where: { conversation, session },
}: SourceProps<Static<typeof ChatSubject>>) {
	const { t } = useMessages(messages);
	const own = base ? session : undefined;
	const held = useHeld(SessionChats, own === undefined ? undefined : { session: own }, READ);
	const rows = held.kind === "ready" ? held.held.data.chats : undefined;
	const loading = held.kind === "loading";
	const currentHint = t("currentChat");
	useEffect(() => {
		if (own === undefined) return report({ query, items: [], done: true });
		if (loading) return report({ query, items: [], done: false });
		const needle = query.trim();
		const items = (rows ?? [])
			.flatMap(({ conversation: key, name }, index) => {
				const score = needle === "" ? 1 : rankLabel(needle, name);
				if (needle !== "" && score < 50) return [];
				return [
					{
						key,
						subject: { session: own, conversation: key },
						label: name,
						hint: key === conversation ? currentHint : undefined,
						score: score + index / 1000,
					},
				];
			})
			.sort((a, b) => b.score - a.score)
			.slice(0, 20);
		report({ query, items, done: true });
	}, [conversation, currentHint, loading, own, query, report, rows]);
	return null;
}
