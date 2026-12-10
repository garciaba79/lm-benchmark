/**
 * Validates a settings update, encrypts new secrets, and stores the document.
 */

import type {
	CloudProviderId,
	SecretCipher,
} from "../../../shared/types/appSettings.js";
import {
	ensureSettingsDocument,
	saveSettingsDocument,
} from "../../db/settings/store.js";
import { assertWorkflowIdle } from "../process/busy.js";
import {
	applyPatch,
	parseSettingsPatch,
	type SettingsPatch,
} from "./document.js";
import { encryptSecret } from "./secretBox.js";

export async function updateSettings(body: unknown) {
	const patch = parseSettingsPatch(body);
	if (patchTouchesWorkflow(patch)) {
		await assertWorkflowIdle();
	}
	const current = await ensureSettingsDocument();
	const secrets = await changedSecrets(patch);
	const next = applyPatch(current, patch, secrets);
	await saveSettingsDocument(next);
	return next;
}

function patchTouchesWorkflow(patch: SettingsPatch): boolean {
	return (
		patch.evaluation !== undefined ||
		patch.providers !== undefined ||
		patch.lmStudio !== undefined ||
		patch.benchmark !== undefined ||
		patch.deletion !== undefined
	);
}

async function changedSecrets(patch: SettingsPatch): Promise<{
	providers: Partial<Record<CloudProviderId, SecretCipher | null>>;
	lmStudioToken?: SecretCipher | null;
}> {
	const providers: Partial<Record<CloudProviderId, SecretCipher | null>> = {};
	if (patch.providers) {
		for (const [id, change] of Object.entries(patch.providers)) {
			if (!change) {
				continue;
			}
			const provider = id as CloudProviderId;
			if (change.secret.action === "clear") {
				providers[provider] = null;
			} else if (change.secret.action === "set") {
				providers[provider] = await encryptSecret(change.secret.value);
			}
		}
	}
	let lmStudioToken: SecretCipher | null | undefined;
	if (patch.lmStudio?.token.action === "clear") {
		lmStudioToken = null;
	} else if (patch.lmStudio?.token.action === "set") {
		lmStudioToken = await encryptSecret(patch.lmStudio.token.value);
	}
	return { providers, lmStudioToken };
}
