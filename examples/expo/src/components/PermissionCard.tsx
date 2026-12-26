import type { PermissionHandle } from "@priemskiyyy/iris";
import { usePermission } from "@priemskiyyy/iris-react";
import { Text, View } from "react-native";
import { Button } from "src/components/Button";
import { styles } from "src/styles";
import { match } from "ts-pattern";

type PermissionCardProps = {
  permission: PermissionHandle;
  /** Runs what a button does, and writes down how it ended. */
  run: (name: string, action: () => unknown) => void;
};

export const PermissionCard = ({ permission, run }: PermissionCardProps) => {
  const state = usePermission(permission);
  const { kind, reason } = permission;

  return (
    <View aria-label={kind} role="group" style={styles.card}>
      <Text role="heading" style={styles.title}>
        {kind}: {state.status}
      </Text>
      <Text style={styles.text}>{reason}</Text>
      <View style={styles.tabs}>
        {match(state)
          .with({ status: "askable" }, ({ ask }) => (
            <Button label="Ask" onPress={() => run(`${kind} ask`, ask)} />
          ))
          .with({ status: "limited" }, ({ change }) => (
            <Button
              label="Change"
              onPress={() => run(`${kind} change`, change)}
            />
          ))
          .with(
            { status: "blocked", settings: { kind: "open" } },
            ({ settings }) => (
              <Button
                label="Open Settings"
                onPress={() => run(`${kind} settings`, settings.open)}
              />
            ),
          )
          .with({ status: "blocked", settings: { kind: "explain" } }, () => (
            <Text style={styles.text}>Change it in the settings yourself.</Text>
          ))
          .with(
            { status: "unknown" },
            { status: "asking" },
            { status: "granted" },
            { status: "unavailable" },
            () => null,
          )
          .exhaustive()}
        <Button
          label="Ensure"
          onPress={() => run(`${kind} ensure`, permission.ensure)}
        />
      </View>
    </View>
  );
};
