import type { EvaluationProviderId } from "../../../../shared/types/appSettings.js";
import type { ChatMessage, UsageCounts } from "../types.js";

export type Judge = {
	provider: EvaluationProviderId;
	model: string;
	prepare(): Promise<void>;
	release(): Promise<void>;
	generate(messages: readonly ChatMessage[]): Promise<string>;
	usage(): UsageCounts | null;
};
