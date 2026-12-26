import { Pressable, Text } from "react-native";
import { styles } from "src/components/internal/styles";

type PanelButtonProps = {
  label: string;
  isSelected: boolean;
  onPress: () => void;
};

export const PanelButton = ({
  label,
  isSelected,
  onPress,
}: PanelButtonProps) => (
  <Pressable
    aria-selected={isSelected}
    onPress={onPress}
    role="button"
    style={[styles.button, isSelected ? styles.selectedButton : null]}
  >
    <Text style={isSelected ? styles.selectedLabel : styles.label}>
      {label}
    </Text>
  </Pressable>
);
