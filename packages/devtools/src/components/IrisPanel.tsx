import type { ReactNode } from "react";
import { ScrollView } from "react-native";
import { PermissionRow } from "src/components/internal/PermissionRow";
import { styles } from "src/components/internal/styles";
import type { IrisPanelProps } from "src/types/IrisPanelProps";

/**
 * A list of the permissions of the app, with a button for every state. Pick
 * one, and the app behaves as if the phone said so. "real" gives it back.
 * When the app asks for a permission that you hold, the panel says so, and
 * the button that you press is the answer. Put it on a screen that only
 * developers reach.
 *
 * @example
 * ```tsx
 * <IrisProvider iris={iris}>
 *   <App />
 *   {__DEV__ ? (
 *     <IrisPanel permissions={permissions} simulator={simulator} />
 *   ) : null}
 * </IrisProvider>
 * ```
 */
export function IrisPanel<TKind extends string>(
  props: IrisPanelProps<TKind>,
): ReactNode;

export function IrisPanel({ permissions, simulator }: IrisPanelProps<string>) {
  return (
    <ScrollView contentContainerStyle={styles.panel}>
      {Object.entries(permissions).map(([kind, { reason }]) => (
        <PermissionRow
          key={kind}
          kind={kind}
          reason={reason}
          simulator={simulator}
        />
      ))}
    </ScrollView>
  );
}
