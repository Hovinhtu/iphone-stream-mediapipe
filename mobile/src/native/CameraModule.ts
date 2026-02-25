import { NativeModules } from "react-native";

type CameraModuleType = {
  start: () => void;
  stop: () => void;
};

export const CameraModule = NativeModules.CameraModule as CameraModuleType;
