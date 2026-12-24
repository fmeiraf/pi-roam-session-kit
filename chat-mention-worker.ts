import {
	type Ctx,
	type FacetSelf,
	isChordError,
	type PiRoamPrincipal,
	type Static,
	withTicks,
} from "@earendil-works/pi-roam/v1";
import { mentionExpander } from "@earendil-works/pi-roam/v1/worker/mentions";
import { ChatMention, type ChatSubject, SessionChats } from "./contract.ts";

export function chatMentionWorker(self: FacetSelf) {
	mentionExpander(self, ChatMention, {
		ids: ({ session, conversation }) => [
			["session", session],
			["conversation", conversation],
		],
		available: async (subject, _at, ctx) =>
			(await namedChat(subject, ctx)) ? { kind: "readable" } : { kind: "unavailable" },
		expand: async (subject, _at, budget, ctx) => {
			const chat = await namedChat(subject, ctx);
			if (!chat) return { kind: "unavailable", reason: "This chat is not available in the current session." };
			const note =
				"This identifies a chat, not its transcript. If asked to read or message it, match the conversation ID with pi__subagents__tools__list, then use the returned name with pi__subagents__tools__answer or pi__subagents__tools__send.";
			return {
				kind: "expanded",
				attributes: [["name", chat.name]],
				content: budget.bytes >= note.length && budget.lines > 0 ? [{ type: "text", text: note }] : [],
			};
		},
	});
}

async function namedChat({ session, conversation }: Static<typeof ChatSubject>, ctx: Ctx<PiRoamPrincipal>) {
	if (ctx.principal?.kind !== "worker" || ctx.principal.session !== session) return undefined;
	try {
		const reference = await ctx.get(SessionChats, { session });
		return withTicks(reference, "read")?.chats.value.find((chat) => chat.conversation === conversation);
	} catch (error) {
		if (isChordError(error, "forbidden")) return undefined;
		throw error;
	}
}
