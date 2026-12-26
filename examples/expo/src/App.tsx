import { IrisGallery } from "@priemskiyyy/iris-devtools/react";
import { IrisProvider, useIris } from "@priemskiyyy/iris-react";
import { useState } from "react";
import { Platform, ScrollView, View } from "react-native";
import { Button } from "src/components/Button";
import { CollisionCard } from "src/components/CollisionCard";
import { GroupCard } from "src/components/GroupCard";
import { PermissionCard } from "src/components/PermissionCard";
import { RecordPage } from "src/components/RecordPage";
import { overExpo } from "src/overExpo";
import { overNative } from "src/overNative";
import { styles } from "src/styles";
import { match } from "ts-pattern";

type Page = "Permissions" | "Record" | "Panel" | "Gallery";
type Setup = typeof overExpo | typeof overNative;

const pages: Page[] = ["Permissions", "Record", "Panel", "Gallery"];
const setups: Setup[] = [overExpo, overNative];

const Camera = ({ run }: { run: Setup["record"]["run"] }) => (
  <PermissionCard permission={useIris().permission("camera")} run={run} />
);

const Collision = ({ run }: { run: Setup["record"]["run"] }) => (
  <CollisionCard ensure={useIris().permission("camera").ensure} run={run} />
);

export const App = () => {
  const [setup, setSetup] = useState(setups[0] ?? overExpo);
  const [page, setPage] = useState<Page>("Permissions");
  const { handles, iris, permissions, record, renderPanel, report } = setup;

  return (
    <View style={styles.app}>
      <View style={styles.tabs}>
        {setups.map((option) => (
          <Button
            isSelected={option === setup}
            key={option.name}
            label={option.name}
            onPress={() => setSetup(option)}
          />
        ))}
      </View>
      <View style={styles.tabs}>
        {pages.map((option) => (
          <Button
            isSelected={option === page}
            key={option}
            label={option}
            onPress={() => setPage(option)}
          />
        ))}
      </View>
      <IrisProvider iris={iris}>
        {match(page)
          .with("Permissions", () => (
            <ScrollView contentContainerStyle={styles.page}>
              {handles.map((permission) => (
                <PermissionCard
                  key={permission.kind}
                  permission={permission}
                  run={record.run}
                />
              ))}
              <GroupCard run={record.run} />
              {Platform.OS === "android" ? (
                <Collision run={record.run} />
              ) : null}
            </ScrollView>
          ))
          .with("Record", () => <RecordPage record={record} report={report} />)
          .with("Panel", renderPanel)
          .with("Gallery", () => (
            <ScrollView contentContainerStyle={styles.page}>
              <IrisGallery
                kind="camera"
                permissions={permissions}
                platform={Platform.OS === "ios" ? "ios" : "android"}
              >
                {() => <Camera run={record.run} />}
              </IrisGallery>
            </ScrollView>
          ))
          .exhaustive()}
      </IrisProvider>
    </View>
  );
};
