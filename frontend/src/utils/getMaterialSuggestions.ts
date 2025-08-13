// src/utils/getMaterialSuggestions.ts
export function getMaterialSuggestions({
  soilType,
  ph,
  moisture,
  temperature,
  rainfall,
  sunlight,
}: {
  soilType: string;
  ph: number;
  moisture: number;
  temperature: number;
  rainfall: number;
  sunlight: number;
}) {
  const suggestions: string[] = [];

  if (soilType.toLowerCase().includes("clay")) {
    suggestions.push("Use Stabilized Mud Blocks", "Fly Ash Bricks");
  } else if (soilType.toLowerCase().includes("sandy")) {
    suggestions.push("Use Cement Blocks", "Consider Rammed Earth Walls");
  }

  if (ph < 5.5) {
    suggestions.push("Use Lime Treatment for Acidic Soil");
  }

  if (moisture > 50) {
    suggestions.push("Use Elevated Foundations or Moisture Barriers");
  }

  if (rainfall > 1000) {
    suggestions.push("Use Waterproof Concrete & Sloped Roofing");
  }

  return suggestions;
}
