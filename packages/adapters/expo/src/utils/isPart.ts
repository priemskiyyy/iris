import type { ExpoResponse } from "src/types/ExpoResponse";

/** Each module has its own word for "only a part". */
export const isPart = ({ accessPrivileges, android, ios }: ExpoResponse) =>
  accessPrivileges === "limited" ||
  android?.accuracy === "coarse" ||
  ios?.accuracy === "reduced";
