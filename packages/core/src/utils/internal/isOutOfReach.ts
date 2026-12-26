/** Whether asking cannot help any more. */
export const isOutOfReach = ({ status }: { status: string }) =>
  status === "blocked" || status === "unavailable";
