const PALETTE = [
	"#e06873",
	"#c8882c",
	"#4a9d70",
	"#389aac",
	"#5d8ee0",
	"#966cce",
	"#c35e9b",
	"#83a342",
	"#fc9e78",
	"#e3c659",
	"#73c4af",
	"#a9a5ed",
] as const;

/** Keep an old preferred color when it's free, then try the rest before extending the palette. */
export function* projectColorCandidates(key: string): Generator<string> {
	let hash = 2166136261;
	for (const letter of key) hash = Math.imul(hash ^ letter.charCodeAt(0), 16777619);
	const seed = hash >>> 0;
	const start = seed % 8;
	for (let i = 0; i < PALETTE.length; i++) yield PALETTE[(start + i) % PALETTE.length];
	// The stride is coprime with the hue range, so no fallback repeats within this sequence.
	for (let i = 0; i < 3600; i++) yield `hsl(${((seed + i * 1379) % 3600) / 10} 64% 65%)`;
}
