import { StyleSheet } from "react-native";

export const styles = StyleSheet.create({
  app: {
    flex: 1,
    backgroundColor: "#ffffff",
    paddingTop: 56,
    paddingBottom: 48,
  },
  tabs: { flexDirection: "row", flexWrap: "wrap", gap: 8, padding: 12 },
  page: { gap: 12, padding: 12 },
  card: { gap: 8, borderRadius: 12, backgroundColor: "#f4f4f5", padding: 12 },
  title: { color: "#18181b", fontSize: 17, fontWeight: "600" },
  text: { color: "#3f3f46", fontSize: 15 },
  record: { color: "#18181b", fontFamily: "Courier", fontSize: 12 },
  button: {
    minHeight: 44,
    justifyContent: "center",
    borderRadius: 8,
    backgroundColor: "#e4e4e7",
    paddingHorizontal: 14,
  },
  selected: { backgroundColor: "#18181b" },
  label: { color: "#18181b", fontSize: 15 },
  selectedLabel: { color: "#ffffff" },
});
