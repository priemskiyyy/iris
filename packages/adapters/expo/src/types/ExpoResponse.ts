// What the modules answer. Only some of them say that a part was granted.
export type ExpoResponse = {
  status: string;
  granted: boolean;
  canAskAgain: boolean;
  accessPrivileges?: "all" | "limited" | "none";
  ios?: { accuracy?: string };
  android?: { accuracy?: string };
};
