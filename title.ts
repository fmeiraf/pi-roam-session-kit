/** Same normalization as Pi Roam's initial title, used only as an eligibility check. */
export function initialTitle(text: string): string {
	const normalized = text.replace(/[\s\p{Cc}]+/gu, " ").trim();
	const cut = normalized.slice(0, 100);
	return cut.replace(/[\uD800-\uDBFF]$/u, "").trimEnd();
}

/** A model result is data, not markup or instructions. Reject prose, truncations, and multiline output. */
export function cleanTitle(text: string): string | undefined {
	const title = text
		.trim()
		.replace(/^["“]|["”]$/gu, "")
		.trim()
		.replace(/ +/g, " ");
	if (!title || title.length > 80 || /[\p{Cc}\p{Cf}\p{Zl}\p{Zp}`<>]/u.test(title)) return undefined;
	if (/^title\s*:/iu.test(title) || !/[\p{L}\p{N}]/u.test(title) || title.split(" ").length > 11) return undefined;
	return title;
}
