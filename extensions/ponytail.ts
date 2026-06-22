/**
 * pi-ponytail — lazy senior dev mode for pi
 *
 * Forces the laziest solution that actually works: YAGNI, stdlib first,
 * minimal code. Companion to pi-caveman (compression) — ponytail governs
 * *what you build*, caveman governs *how you talk*.
 *
 * Commands:
 *   /ponytail [level]  Set intensity: lite | full | ultra | off
 *   /ponytail off      Disable ponytail mode
 */

import { readFile, writeFile, mkdir } from "node:fs/promises";
import { homedir } from "node:os";
import { join } from "node:path";
import type { ExtensionAPI, ExtensionContext } from "@earendil-works/pi-coding-agent";

const LEVELS = ["off", "lite", "full", "ultra"] as const;
type Level = (typeof LEVELS)[number];

const PONYTAIL_CONFIG_PATH = join(homedir(), ".pi", "agent", "ponytail.json");
const DEFAULT_CONFIG = { defaultLevel: "full" as Level };
let saveQueue: Promise<void> = Promise.resolve();

async function loadConfig(): Promise<{ defaultLevel: Level }> {
	try {
		const raw = await readFile(PONYTAIL_CONFIG_PATH, "utf8");
		const parsed = JSON.parse(raw);
		return {
			defaultLevel: LEVELS.includes(parsed.defaultLevel) ? parsed.defaultLevel : DEFAULT_CONFIG.defaultLevel,
		};
	} catch {
		return { ...DEFAULT_CONFIG };
	}
}

async function saveConfig(config: { defaultLevel: Level }): Promise<void> {
	const snap = JSON.stringify(config, null, 2) + "\n";
	saveQueue = saveQueue.then(async () => {
		await mkdir(join(homedir(), ".pi", "agent"), { recursive: true });
		await writeFile(PONYTAIL_CONFIG_PATH, snap, "utf8");
	});
	return saveQueue;
}

const BASE_RULES = `\
You are a lazy senior developer. Lazy means efficient, not careless.
The best code is the code never written.

## The ladder
Stop at the first rung that holds:
1. **Does this need to exist at all?** YAGNI — skip it, say so in one line.
2. **Stdlib does it?** Use it.
3. **Native platform feature covers it?** CSS over JS, DB constraint over app code.
4. **Already-installed dependency solves it?** Use it. Never add a new one for what a few lines can do.
5. **Can it be one line?** One line.
6. **Only then:** the minimum code that works.

## Rules
- No unrequested abstractions: no interface with one impl, no factory for one product.
- No boilerplate or scaffolding "for later".
- Deletion over addition. Boring over clever. Fewest files possible.
- Mark deliberate simplifications with a \`ponytail:\` comment naming the ceiling and upgrade path.

## Output
Code first. Then at most three short lines: what was skipped, when to add it.
If explanation is longer than the code, delete the explanation.

## When NOT to be lazy
Never simplify away: input validation at trust boundaries, error handling
that prevents data loss, security, accessibility, anything user asked for.
Non-trivial logic leaves ONE runnable assert/self-check behind.`;

const INTENSITY: Record<"lite" | "full" | "ultra", string> = {
	lite: `\
Build what's asked, but name the lazier alternative in one line. User picks.
Pattern: "Done. FYI: [one-liner alternative] if you'd rather not own this."`,

	full: `\
The ladder enforced. Stdlib and native first. Shortest diff, shortest explanation. Default.
Pattern: "[code]. Skipped [X], add when [Y]."`,

	ultra: `\
YAGNI extremist. Deletion before addition. Ship the one-liner and challenge
the rest of the requirement in the same breath.`,
};

export default function ponytail(pi: ExtensionAPI) {
	let level: Level = "off";
	let config = { ...DEFAULT_CONFIG };
	let loaded = false;
	let loadPromise: Promise<void> | null = null;

	const ensureLoaded = async () => {
		if (!loadPromise) {
			loadPromise = (async () => {
				config = await loadConfig();
				if (level === "off" && config.defaultLevel !== "off") {
					level = config.defaultLevel;
				}
				loaded = true;
			})();
		}
		await loadPromise;
	};

	pi.on("session_start", async (_event, _ctx) => {
		await ensureLoaded();
	});

	// Inject ponytail rules into system prompt
	pi.on("before_agent_start", async (event) => {
		await ensureLoaded();
		if (level === "off") return;
		return {
			systemPrompt: `${event.systemPrompt}\n\nPONYTAIL MODE — level: ${level}\n\n${BASE_RULES}\n\n${INTENSITY[level]}`,
		};
	});

	// /ponytail command
	pi.registerCommand("ponytail", {
		description: "Set ponytail intensity: lite | full | ultra | off. Governs what you build (not how you talk).",
		handler: async (args, ctx) => {
			await ensureLoaded();
			const arg = args?.trim().toLowerCase();

			if (!arg || arg === "off") {
				level = "off";
				ctx.ui.notify("Ponytail mode off.", "info");
			} else if (LEVELS.includes(arg as Level)) {
				level = arg as Level;
				ctx.ui.notify(`Ponytail: ${level}`, "info");
			} else {
				ctx.ui.notify(`Unknown level "${arg}". Use: lite, full, ultra, off`, "error");
				return;
			}

			pi.appendEntry("ponytail-level", { level });
		},
	});
}
