import {
	allow,
	constant,
	deny,
	eq,
	type FacetHost,
	invalid,
	method,
	obj,
	type PiRoamPrincipal,
	queries,
	query,
	str,
	WorkspaceId,
} from "@earendil-works/pi-roam/v1";
import { Project } from "@earendil-works/pi-roam/v1/coding";
import { callerOfPrincipal, givesTo, WorkspaceKindOf } from "@earendil-works/pi-roam/v1/server";
import { ProjectColor, ProjectColorValue } from "./contract.ts";
import { sessionKit } from "./plugin.ts";
import { projectColorCandidates } from "./project-colors.ts";

const Assignments = sessionKit.table("project-colors", {
	version: 1,
	columns: { workspace: WorkspaceId, color: str() },
	key: ["workspace"],
});
const Reservations = sessionKit.table("project-color-reservations", {
	version: 1,
	columns: { color: str(), workspace: WorkspaceId },
	key: ["color"],
});
const Colors = sessionKit.local("project-color-store", {
	version: 1,
	params: {},
	members: {
		assignments: queries(ProjectColorValue, { byProject: obj({ workspace: WorkspaceId }) }),
		ensure: method(obj({ workspace: WorkspaceId })),
	},
});
const PRESENT = allow({});
const DENIED = deny("You don’t have access to this project’s color.");

export function serveProjectColors(host: FacetHost<PiRoamPrincipal>) {
	host.serve(Colors, (_params, store) => {
		const assigned = store.table(Assignments);
		const reserved = store.table(Reservations);
		return {
			assignments: store.queries(
				assigned,
				{ reads: ["color"], map: ({ color }) => color },
				{
					byProject: ({ workspace }) => query(Assignments).where((row) => eq(row.workspace, workspace)),
				},
			),
			ensure: ({ workspace }, ctx) =>
				store.tx(async (tx) => {
					if (await tx.get(assigned, { workspace })) return null;
					for (const color of projectColorCandidates(workspace)) {
						if (await tx.get(reserved, { color })) continue;
						// Reserve and publish together: concurrent first views can't claim the same color.
						tx.put(reserved, { color, workspace });
						tx.put(assigned, { workspace, color });
						return null;
					}
					throw invalid("args", "Session Kit has no unused project colors left.");
				}, ctx),
		};
	});
	host.serve(
		ProjectColor,
		({ workspace }, _principal, _admitted, self) => {
			const store = self.get(Colors, {});
			const assigned = self.liveQuery(store.assignments.byProject, { workspace }, { first: 1 });
			return {
				color: self.derive([assigned], ([{ rows }]) => rows[0] ?? null),
				ensure: (_args, ctx) => store.ensure({ workspace }, ctx),
			};
		},
		{
			admit: ({ workspace }, principal, self) => {
				if (principal.kind !== "person") return constant(DENIED);
				const gives = givesTo(self, workspace, callerOfPrincipal(principal));
				const kind = self.get(WorkspaceKindOf, { workspace }).kind;
				return self.derive([gives, kind], ([answers, kind]) =>
					Object.hasOwn(answers, workspace) && kind === Project.name ? PRESENT : DENIED,
				);
			},
		},
	);
}
