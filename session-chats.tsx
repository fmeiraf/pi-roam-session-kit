import { Button } from "@earendil-works/elanor-react";
import { checkValue, type FacetSelf } from "@earendil-works/pi-roam/v1";
import { ConversationKey } from "@earendil-works/pi-roam/v1/harness";
import { AgentConversation } from "@earendil-works/pi-roam/v1/sessions";
import {
	ChatBubbleIcon,
	ErrorLine,
	plugin,
	RowHeading,
	RowList,
	RowNote,
	useAction,
	useHeld,
	useMessages,
	ValueRow,
} from "@earendil-works/pi-roam/v1/web";
import { useSessionTabs } from "@earendil-works/pi-roam/v1/web/coding";
import {
	AttachDrop,
	type Quote,
	SessionCommands,
	SessionComposer,
	type SessionComposerHandle,
	SessionParts,
	type SidePartProps,
	type SideTabNameProps,
	sidePart,
	Transcript,
	TranscriptDock,
	useSessionSide,
} from "@earendil-works/pi-roam/v1/web/transcript";
import { useCallback, useEffect, useRef, useState } from "react";
import { CHAT } from "./area-layout.ts";
import { SessionChats } from "./contract.ts";
import { messages } from "./messages.ts";
import { sessionKit } from "./plugin.ts";
import styles from "./session-chats.module.css";

const web = plugin(sessionKit.name);
export const ChatsPanel = web.sidePart<undefined>("chats");
export const ChatPane = web.sidePart<ConversationKey>("chat");
const READ = ["chats"] as const;

export function sessionChatsViews(self: FacetSelf) {
	self.contribute(SessionParts, [
		sidePart({ token: ChatsPanel, title: messages.message("chats"), icon: ChatBubbleIcon, component: ChatList }),
		sidePart({
			token: ChatPane,
			title: messages.message("chat"),
			icon: ChatBubbleIcon,
			component: NamedChat,
			tabs: "each",
			opens: "open",
			tabName: ChatLabel,
			keepMounted: true,
			route: {
				parse: (segments) => {
					const [key] = segments;
					return segments.length === 1 && key && checkValue(ConversationKey, key) === undefined
						? { value: key as ConversationKey, inner: [] }
						: undefined;
				},
				format: (key) => [key],
			},
		}),
	]);
}

function ChatList({ session }: SidePartProps<undefined>) {
	const { t } = useMessages(messages);
	const side = useSessionSide();
	const tabs = useSessionTabs();
	const hold = useHeld(SessionChats, { session }, READ);
	const [name, setName] = useState("");
	const action = useAction(hold.kind === "ready" ? hold.held.plain : undefined);
	if (hold.kind === "loading") return <RowNote>{t("loadingChats")}</RowNote>;
	if (hold.kind !== "ready") return <ErrorLine text={hold.kind === "failed" ? hold.error : t("failure")} />;
	const create = hold.held.can.configure?.create;
	const chats = hold.held.data.chats ?? [];
	return (
		<div className={styles.manager}>
			<RowList>
				<RowHeading>{t("chats")}</RowHeading>
				<RowNote>{t("shared")}</RowNote>
				<ValueRow label={t("main")} onChoose={() => tabs?.show(CHAT)} />
				{chats.map((chat) => (
					<ValueRow
						key={chat.conversation}
						label={chat.name}
						onChoose={() => side?.open(ChatPane, chat.conversation)}
					/>
				))}
				{chats.length === 0 ? <RowNote>{t("empty")}</RowNote> : null}
			</RowList>
			{create ? (
				<form
					className={styles.create}
					onSubmit={(event) => {
						event.preventDefault();
						void action
							.run((ctx) => create({ name }, ctx))
							.then((result) => {
								if (result.kind !== "done") return;
								setName("");
								side?.open(ChatPane, result.value.conversation);
							});
					}}
				>
					<label className={styles.label}>
						{t("name")}
						<input
							value={name}
							maxLength={80}
							className={styles.input}
							onChange={(event) => setName(event.currentTarget.value)}
						/>
					</label>
					<Button type="submit" disabled={action.pending}>
						{t("create")}
					</Button>
				</form>
			) : (
				<RowNote>{t("needEdit")}</RowNote>
			)}
			<ErrorLine text={action.error} />
		</div>
	);
}

function ChatLabel({ session, value, onName }: SideTabNameProps<ConversationKey>) {
	const hold = useHeld(SessionChats, { session }, READ);
	const label =
		hold.kind === "ready" ? hold.held.data.chats?.find((chat) => chat.conversation === value)?.name : undefined;
	useEffect(() => onName(label), [label, onName]);
	return null;
}

function NamedChat({ session, route }: SidePartProps<ConversationKey>) {
	const { t } = useMessages(messages);
	const hold = useHeld(SessionChats, { session }, READ);
	const chat =
		hold.kind === "ready" ? hold.held.data.chats?.find((item) => item.conversation === route.value) : undefined;
	if (hold.kind === "loading") return <RowNote>{t("loadingChats")}</RowNote>;
	if (!chat) return <RowNote>{t("missing")}</RowNote>;
	return <ChatScreen key={chat.conversation} session={session} conversation={chat.conversation} />;
}

function ChatScreen({
	session,
	conversation,
}: {
	readonly session: SidePartProps<ConversationKey>["session"];
	readonly conversation: ConversationKey;
}) {
	const feed = useHeld(AgentConversation, { session, conversation }, []);
	const writes = feed.kind === "ready" && feed.held.can.send !== undefined;
	const composer = useRef<SessionComposerHandle>(null);
	const quote = useCallback((item: Quote) => composer.current?.quote(item), []);
	const pick = useCallback(() => composer.current?.pickModel(), []);
	return (
		<AttachDrop to={composer}>
			<div className={styles.chat} data-sessionkit-chat={conversation}>
				<SessionCommands session={session} conversation={conversation} />
				<Transcript
					session={session}
					conversation={conversation}
					onQuote={writes ? quote : undefined}
					onPickModel={writes ? pick : undefined}
				/>
				{writes ? (
					<TranscriptDock>
						<SessionComposer session={session} conversation={conversation} ref={composer} />
					</TranscriptDock>
				) : null}
			</div>
		</AttachDrop>
	);
}
