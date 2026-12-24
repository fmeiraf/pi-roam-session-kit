// Pi Roam 1.10 compatibility adapter. The public SessionModels.definition does not return the
// revision that built-in providers require on authorize(). Keep the matching private wire shape
// isolated here; a declined definition or authorization means no request, never a fallback key.
import {
	type Api,
	type Context,
	lit,
	type Model,
	method,
	obj,
	plugin,
	Server,
	str,
	union,
	unknown,
	WorkspaceId,
	withAbortSignal,
} from "@earendil-works/pi-roam/v1";
import { ModelId, type ModelProvider, ProviderId } from "@earendil-works/pi-roam/v1/providers";
import {
	anthropicMessagesApi,
	chord,
	googleGenerativeAIApi,
	isModelType,
	mergeHeaders,
	mistralConversationsApi,
	openAICompletionsApi,
	openAIResponsesApi,
	type ProviderStreams,
	type SimpleStreamOptions,
	type TranscriptContext,
} from "@earendil-works/pi-roam/v1/worker";
import type { InterfaceHeld } from "@earendil-works/pi-roam/v1/worker/harness";
import type { ModelProviderRequests } from "@earendil-works/pi-roam/v1/worker/providers";

const Definitions = plugin("pi.providers").remote("worker-definitions", {
	version: 1,
	params: { workspace: WorkspaceId },
	hostAddress: () => Server(),
	admission: obj({}),
	state: {},
	methods: {
		definition: method(
			obj({ provider: ProviderId, model: ModelId }),
			union([
				obj({ kind: lit("bound"), definition: unknown(), revision: str() }),
				obj({ kind: lit("plain"), definition: unknown() }),
			]),
		),
	},
	ticks: { worker: { gives: ["definition"] } },
});

const compatible: Readonly<Partial<Record<Api, () => ProviderStreams>>> = {
	"openai-completions": openAICompletionsApi,
	"openai-responses": openAIResponsesApi,
	"anthropic-messages": anthropicMessagesApi,
	"google-generative-ai": googleGenerativeAIApi,
	"mistral-conversations": mistralConversationsApi,
};

export async function completeTitle(
	definition: ModelProviderRequests,
	held: InterfaceHeld<typeof ModelProvider>,
	model: ModelId,
	prompt: TranscriptContext,
	options: SimpleStreamOptions & { signal: AbortSignal },
	context: Context,
) {
	if (!held.granted.has("use")) return undefined;
	const provider = await definition.load();
	return chord(
		async (ctx) => {
			if (ctx.principal?.kind !== "worker") return undefined;
			const definitions = await ctx.get(Definitions, { workspace: ctx.principal.session });
			const found = await definitions.definition?.({ provider: held.thing, model }, ctx);
			if (!found?.definition || typeof found.definition !== "object") return undefined;
			const raw = found.definition as Model<Api>;
			if (!isModelType(raw, "chat") || raw.id !== model) return undefined;
			const fits =
				provider.chatApis?.includes(raw.api) || provider.getModels().some((entry) => entry.api === raw.api);
			const streams = fits ? provider : compatible[raw.api]?.();
			if (!streams) return undefined;
			const auth = await held.ref.authorize?.(
				found.kind === "bound" ? { model, revision: found.revision } : {},
				ctx,
			);
			if (!auth || options.signal.aborted) return undefined;
			const { headers, ...rest } = raw;
			return streams
				.streamSimple({ ...rest, provider: provider.id, baseUrl: auth.auth.baseUrl ?? raw.baseUrl }, prompt, {
					...options,
					apiKey: auth.auth.apiKey,
					headers: mergeHeaders(headers, auth.auth.headers),
					env: auth.env,
				})
				.result();
		},
		withAbortSignal(options.signal, context),
	);
}
