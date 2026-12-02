export const OCR_MODEL_PRESETS = [
  {
    id: "glm-5.3-flash-high",
    label: "GLM 5.3 Flash (High)",
    provider: "zcode",
    model: "GLM-5.3-Flash",
    reasoningEffort: "high",
  },
  {
    id: "sonnet-medium",
    label: "Sonnet (Medium)",
    provider: "claude",
    model: "sonnet",
    reasoningEffort: "medium",
  },
  {
    id: "gpt-6-luna-medium",
    label: "GPT-6-Luna (Medium)",
    provider: "codex",
    model: "gpt-6-luna",
    reasoningEffort: "medium",
  },
] as const

export type OcrModelPreset = (typeof OCR_MODEL_PRESETS)[number]
export type OcrModelPresetId = OcrModelPreset["id"]

export const DEFAULT_OCR_MODEL_PRESET_ID: OcrModelPresetId =
  "glm-5.3-flash-high"

export function findOcrModelPreset(
  id: string | null | undefined
): OcrModelPreset | null {
  if (!id) return null
  return OCR_MODEL_PRESETS.find((preset) => preset.id === id) ?? null
}
