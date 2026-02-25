import { View, Text, Button } from "react-native";
import { CameraModule } from "../src/native/CameraModule";

export default function Home() {
  return (
    <View style={{ flex: 1, justifyContent: "center", alignItems: "center" }}>
      <Text>Camera Stream</Text>

      <Button title="Start Stream" onPress={() => CameraModule.start()} />

      <Button title="Stop Stream" onPress={() => CameraModule.stop()} />
    </View>
  );
}
