import { Text, View } from "react-native";
import { Button } from "src/components/Button";
import { styles } from "src/styles";
import { askInBetween } from "src/utils/askInBetween";

type CollisionCardProps = {
  /** Asks for the camera with Iris. */
  ensure: () => Promise<{ status: string }>;
  run: (name: string, action: () => unknown) => void;
};

/** Two prompts of the app itself in a row, and one of Iris that has to wait. */
export const CollisionCard = ({ ensure, run }: CollisionCardProps) => (
  <View aria-label="collision" role="group" style={styles.card}>
    <Text role="heading" style={styles.title}>
      The app asks twice without Iris
    </Text>
    <Text style={styles.text}>
      The microphone, the calendar, and then the camera with Iris. Three
      prompts, one after the other.
    </Text>
    <Button
      label="Ask for three"
      onPress={() => run("three prompts", () => askInBetween(ensure))}
    />
  </View>
);
