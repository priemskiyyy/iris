import { useIris, usePermissions } from "@priemskiyyy/iris-react";
import { Text, View } from "react-native";
import { Button } from "src/components/Button";
import { styles } from "src/styles";

type GroupCardProps = {
  run: (name: string, action: () => unknown) => void;
};

/** Three permissions with one tap. */
export const GroupCard = ({ run }: GroupCardProps) => {
  const { status } = usePermissions("camera", "microphone", "location");
  const group = useIris().group("camera", "microphone", "location");

  return (
    <View aria-label="together" role="group" style={styles.card}>
      <Text role="heading" style={styles.title}>
        camera, microphone and location: {status}
      </Text>
      <Text style={styles.text}>
        One prompt after the other, and none after the first no.
      </Text>
      <Button
        label="Ensure all three"
        onPress={() => run("all three ensure", group.ensure)}
      />
    </View>
  );
};
