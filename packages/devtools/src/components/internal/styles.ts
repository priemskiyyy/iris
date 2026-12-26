import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  panel: { backgroundColor: "#111111", gap: 16, padding: 16 },
  row: { gap: 8 },
  title: { color: "#ffffff", fontSize: 16, fontWeight: "600" },
  text: { color: "#d4d4d4", fontSize: 12 },
  asked: { color: "#fde047", fontSize: 14 },
  buttons: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  button: {
    borderColor: "#737373",
    borderRadius: 8,
    borderWidth: 1,
    justifyContent: "center",
    minHeight: 44,
    paddingHorizontal: 12,
  },
  selectedButton: { backgroundColor: "#ffffff", borderColor: "#ffffff" },
  label: { color: "#ffffff", fontSize: 14 },
  selectedLabel: { color: "#111111", fontSize: 14 },
});
