import { type FacetHost, invalid, type PiRoamPrincipal, until, withTicks } from "@earendil-works/pi-roam/v1";
import { type ConversationKey, conversationKey } from "@earendil-works/pi-roam/v1/harness";
import { admitBySessionAccess, defineDoc, WorkerRuntime } from "@earendil-works/pi-roam/v1/worker";
import { type OpenHarness, SessionHarness, SessionSettings } from "@earendil-works/pi-roam/v1/worker/harness";
import { MAX_CHATS, SessionChats } from "./contract.ts";
import { sessionKit } from "./plugin.ts";

const Chats = defineDoc<{ items: { conversation: ConversationKey; name: string }[] }>({
	kind: sessionKit.id("chats"),
	version: 1,
	scope: "session",
	initial: () => ({ items: [] }),
	checkpointWhen: () => true,
});

export function serveSessionChats(host: FacetHost<PiRoamPrincipal>) {
	host.serve(
		SessionChats,
		({ session }, _principal, _admission, self) => {
			const runtime = self.registry(WorkerRuntime);
			if (runtime.value.session !== session) throw invalid("args", "This chat list belongs to another session.");
			const harness = self.registry(SessionHarness);
			const settings = self.registry(SessionSettings);
			self.retryOn(harness);
			const doc = self.follow(harness, async (open: OpenHarness, observer, context) => {
				const observed = await open.durable.observeDoc(Chats, observer, context);
				if (observed) return observed;
				await open.durable.commit(async (tx) => {
					await tx.doc(Chats);
				}, context);
				return (await open.durable.observeDoc(Chats, observer, context))!;
			});
			const chats = self.derive([doc], ([value]) => value.items);
			return {
				chats: () => chats,
				create: async ({ name }, ctx) => {
					const open = (await until(harness, (value) => value !== undefined, ctx))!;
					await open.ready(ctx);
					if (open.closing || runtime.value.ending) throw invalid("args", "This session is no longer active.");
					const chosen = settings.value;
					const agent = open.objects?.agent;
					const register = agent && withTicks(agent, "spawn")?.addAgent;
					if (!register) throw invalid("args", "This session can’t register another conversation.");
					const chat = await open.durable.commit(async (tx) => {
						const list = await tx.doc(Chats);
						if (list.items.length >= MAX_CHATS) throw invalid("args", "This session has reached its chat limit.");
						const record = await tx.createConversation({ ownership: { kind: "ownerless" } });
						const label = name.replace(/[\s\p{Cc}\p{Cf}]+/gu, " ").trim() || `Chat ${list.items.length + 2}`;
						const item = { conversation: conversationKey(record.id), name: label };
						list.items.push(item);
						return item;
					}, ctx);
					// Register the ownerless chat as a named conversation for native model choice, locations,
					// and the activity reporter. No subagent task is started and nothing is sent to the model.
					await runtime.value.host.root(async (worker) => {
						const model = chosen?.known && !chosen.ended ? chosen.model : undefined;
						try {
							await register({ ...chat, ...(model === undefined ? {} : { model }) }, worker);
						} catch (error) {
							worker.abortSignal?.throwIfAborted();
							// Names from Session Kit can collide with any other named conversation in the session.
							if (error instanceof Error && /named .* exists already|can't be named/u.test(error.message)) {
								await register(
									{
										...chat,
										name: `${chat.name} · ${chat.conversation}`,
										...(model === undefined ? {} : { model }),
									},
									worker,
								);
							} else throw error;
						}
					}, ctx);
					return chat;
				},
			};
		},
		{ admit: admitBySessionAccess(SessionChats) },
	);
}
