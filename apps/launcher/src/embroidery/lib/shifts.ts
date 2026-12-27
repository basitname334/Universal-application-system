export type FactoryWorkShift = "day" | "night";

export function shiftsForCount(shiftsPerDay: number): FactoryWorkShift[] {
  return shiftsPerDay >= 2 ? ["day", "night"] : ["day"];
}

export function shiftLabel(shift: string): string {
  if (shift === "night") return "Night";
  if (shift === "general") return "General";
  return "Day";
}
