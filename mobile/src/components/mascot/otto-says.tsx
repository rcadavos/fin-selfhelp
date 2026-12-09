import { Image } from "expo-image";
import { Text, View } from "react-native";

import { OTTO_FACE, OTTO_FACE_TILT_DEG } from "@/lib/constants/mascot";

/** A line Otto says, in a speech bubble beside his head: the app's counterpart of the web's `OttoSays face`. */
export function OttoSays({ children }: { children: string }) {
  return (
    <View className="flex-row items-center gap-3">
      <Image
        source={OTTO_FACE}
        style={{ width: 52, height: 52, transform: [{ rotate: `${OTTO_FACE_TILT_DEG}deg` }] }}
        contentFit="contain"
        accessible={false}
      />
      <View className="flex-1 rounded-lg border border-hairline-strong bg-card px-3.5 py-2.5">
        <Text className="text-sm leading-snug text-foreground">{children}</Text>
      </View>
    </View>
  );
}
