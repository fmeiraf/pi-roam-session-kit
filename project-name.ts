import { lastName, NAME_MAX } from "@earendil-works/pi-roam/v1";

/** A suggestion, not a fallback for a filesystem root or an unresolved home. */
export function nameFromFolder(path: string | undefined): string | undefined {
	if (!path || path === "~") return undefined;
	// The location picker preserves the machine's separator when it shortens paths below home.
	const name = lastName(path.startsWith("~/") ? path.slice(1) : path)
		.trim()
		.replace(/[\r\n]/g, " ");
	return [...name].slice(0, NAME_MAX).join("").trim() || undefined;
}

/** Read one argument from the location picker's localized folder + machine label. */
export function folderFromLabel<T>(
	label: string,
	machines: readonly { readonly name: string; readonly machine: T }[],
	format: (folder: string, machine: string) => string,
): { readonly folder: string; readonly machine: T } | undefined {
	let match: { folder: string; machine: T } | undefined;
	const mark = "\uE000";
	for (const { name, machine } of machines) {
		const pattern = format(mark, name);
		const at = pattern.indexOf(mark);
		if (at < 0 || pattern.lastIndexOf(mark) !== at) continue;
		const head = pattern.slice(0, at);
		const tail = pattern.slice(at + 1);
		if (!label.startsWith(head) || !label.endsWith(tail)) continue;
		const folder = label.slice(head.length, label.length - tail.length);
		// A matching longer machine label leaves less text in the folder argument.
		if (folder && (!match || folder.length < match.folder.length)) match = { folder, machine };
	}
	return match;
}
