import { useIris } from "@priemskiyyy/iris-react";
import { useSyncExternalStore } from "react";
import { Text } from "react-native";
import { styles } from "src/components/internal/styles";
import { explain } from "src/utils/explain";

/** Why a permission says what it says, and it goes on while somebody reads. */
export const Explanation = ({ kind }: { kind: string }) => {
  const iris = useIris();
  const read = () => explain(iris, kind);
  const text = useSyncExternalStore(iris.diagnostics.subscribe, read, read);

  return (
    <Text selectable style={styles.text}>
      {text}
    </Text>
  );
};
