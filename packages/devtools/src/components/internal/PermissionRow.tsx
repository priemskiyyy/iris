import { useIris, usePermission } from "@priemskiyyy/iris-react";
import { useState, useSyncExternalStore } from "react";
import { Text, View } from "react-native";
import { Explanation } from "src/components/internal/Explanation";
import { PanelButton } from "src/components/internal/PanelButton";
import { styles } from "src/components/internal/styles";
import type { Simulator } from "src/types/Simulator";
import { listStatuses } from "src/utils/internal/listStatuses";

type PermissionRowProps = {
  kind: string;
  reason: string;
  simulator: Simulator<string>;
};

/** One permission: what it is, what it can be made to be, and why it is so. */
export const PermissionRow = ({
  kind,
  reason,
  simulator,
}: PermissionRowProps) => {
  const { release, set, state } = simulator;
  const { status } = usePermission(useIris().permission(kind));

  const { asked, held } = useSyncExternalStore(
    state.subscribe,
    state.get,
    state.get,
  );

  const [isExplained, setIsExplained] = useState(false);

  return (
    <View aria-label={kind} role="group" style={styles.row}>
      <Text role="heading" style={styles.title}>
        {kind} is {status}
      </Text>
      {asked.includes(kind) ? (
        <Text role="alert" style={styles.asked}>
          The app asks: &quot;{reason}&quot;. Pick what the person answers.
        </Text>
      ) : null}
      <View style={styles.buttons}>
        <PanelButton
          isSelected={held[kind] === undefined}
          label="real"
          onPress={() => release(kind)}
        />
        {listStatuses(kind).map((option) => (
          <PanelButton
            isSelected={held[kind] === option}
            key={option}
            label={option}
            onPress={() => set(kind, option)}
          />
        ))}
        <PanelButton
          isSelected={isExplained}
          label="why?"
          onPress={() => setIsExplained(!isExplained)}
        />
      </View>
      {isExplained ? <Explanation kind={kind} /> : null}
    </View>
  );
};
