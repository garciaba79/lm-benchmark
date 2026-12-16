/**
 * Fields the Inference settings form can edit for one model.
 * Names match the LM Studio load and chat requests.
 * `baseline` is the value shown when the user has not overridden the field.
 */

import type { InferenceValue } from "./inferenceOverride.js";

export const inferenceGroups = [
	"sampling",
	"penalties",
	"generation",
	"load",
] as const;

export type InferenceGroup = (typeof inferenceGroups)[number];

export const inferenceControls = [
	"number",
	"integer",
	"boolean",
	"text",
	"select",
] as const;

export type InferenceFieldControl = (typeof inferenceControls)[number];

/** Where a saved override is applied. */
export const inferenceApplies = ["chat", "load"] as const;

export type InferenceApply = (typeof inferenceApplies)[number];

export const inferenceSources = ["lm-studio", "default"] as const;

export type InferenceSource = (typeof inferenceSources)[number];

export interface InferenceField {
	key: string;
	group: InferenceGroup;
	control: InferenceFieldControl;
	apply: InferenceApply;
	step: number | null;
	min: number | null;
	max: number | null;
	choices: string[] | null;
	baseline: InferenceValue | null;
	source: InferenceSource;
}

export interface InferenceFieldsPayload {
	model: string;
	/** False when LM Studio did not answer. The fields are then the documented defaults. */
	available: boolean;
	fields: InferenceField[];
}
