import type { Permission } from "src/types/Permission";

export const isUsable = ({ status }: Permission) =>
  status === "granted" || status === "limited";
