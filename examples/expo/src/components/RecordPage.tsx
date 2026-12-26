import { useSyncExternalStore } from "react";
import { ScrollView, Share, Text, View } from "react-native";
import { Button } from "src/components/Button";
import { styles } from "src/styles";
import type { createRecord } from "src/utils/createRecord";

type RecordPageProps = {
  record: ReturnType<typeof createRecord>;
  report: () => string;
};

export const RecordPage = ({ record, report }: RecordPageProps) => {
  const lines = useSyncExternalStore(record.subscribe, record.get);

  return (
    <ScrollView contentContainerStyle={styles.page}>
      <View style={styles.tabs}>
        <Button
          label="Share"
          onPress={() =>
            record.run("share", () => Share.share({ message: report() }))
          }
        />
        <Button label="Clear" onPress={record.clear} />
      </View>
      {lines.map((line) => (
        <Text key={line} style={styles.record}>
          {line}
        </Text>
      ))}
    </ScrollView>
  );
};
