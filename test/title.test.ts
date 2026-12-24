import assert from "node:assert/strict";
import { test } from "node:test";
import { cleanTitle, initialTitle } from "../title.ts";

test("matches the ordinary first-message session title", () => {
	assert.equal(initialTitle("\tPlease  fix\nkeyboard navigation\0"), "Please fix keyboard navigation");
	assert.equal(initialTitle(`${"x".repeat(99)}😀 tail`), "x".repeat(99));
});

test("accepts short human-readable titles in different languages", () => {
	assert.equal(cleanTitle('  "Keyboard   navigation for settings" '), "Keyboard navigation for settings");
	assert.equal(cleanTitle("Navegação por teclado"), "Navegação por teclado");
	assert.equal(cleanTitle("設定画面のキーボード操作"), "設定画面のキーボード操作");
	assert.equal(cleanTitle("“Blue settings animation”"), "Blue settings animation");
	assert.equal(cleanTitle("Expired sign-in codes"), "Expired sign-in codes");
	assert.equal(cleanTitle("Node.js setup"), "Node.js setup");
	assert.equal(cleanTitle("C++ build"), "C++ build");
});

test("rejects markup, control characters, and multi-line results", () => {
	for (const bad of [
		"",
		"```Keyboard```",
		"Title: Settings",
		"One\nTwo",
		"Open\u202eSettings",
		"<hidden>",
		"a".repeat(81),
	]) {
		assert.equal(cleanTitle(bad), undefined);
	}
});

test("rejects slug-like compounds and titles too long for a tab", () => {
	for (const bad of [
		"blue-animationsseite”",
		"blue-animationsseite",
		"BlueSettingsAnimation",
		"blue_settings_animation",
		"blue--animation",
		"Changes to the settings page animation",
		"Color gradients, animation, and layout",
		"Animation accessibility testing dashboard guide",
	]) {
		assert.equal(cleanTitle(bad), undefined, bad);
	}
});
