import type { Doc } from "@/convex/_generated/dataModel";

export const CATEGORY_LABELS: Record<Doc<"tools">["category"], string> = {
  power_tools: "Power tools",
  hand_tools: "Hand tools",
  garden: "Garden",
  kitchen: "Kitchen",
  camping: "Camping",
  cleaning: "Cleaning",
  other: "Other",
};

export const CONDITION_LABELS: Record<Doc<"tools">["condition"], string> = {
  new: "New",
  good: "Good",
  fair: "Fair",
  worn: "Worn",
};
