import { useEffect, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  StatusBar,
  StyleSheet,
  TouchableOpacity,
  View,
} from "react-native";

import { ThemedText } from "@/components/themed-text";
import * as MediaLibrary from "expo-media-library";
import { Asset } from "expo-media-library";
import { SafeAreaView } from "react-native-safe-area-context";
import {
  Camera,
  useCameraDevice,
  useCameraPermission,
  usePhotoOutput,
} from "react-native-vision-camera";

export default function App() {
  const device = useCameraDevice("back");

  // Request camera permission on mount
  const { hasPermission, requestPermission } = useCameraPermission();
  const [libraryPermission, requestLibraryPermission] =
    MediaLibrary.usePermissions();

  const photoOutput = usePhotoOutput();

  const [isCapturing, setIsCapturing] = useState(false);

  useEffect(() => {
    if (!hasPermission) {
      requestPermission();
    }
  }, [hasPermission, requestPermission]);

  if (!hasPermission) {
    return (
      <View style={styles.container}>
        <ThemedText>Sem permissão para usar a câmera</ThemedText>
      </View>
    );
  }
  if (!device || device == null) {
    return (
      <View style={styles.container}>
        <ThemedText>Carregando câmera...</ThemedText>
      </View>
    );
  }

  const takePhoto = async () => {
    if (isCapturing) return; // Prevent multiple captures

    try {
      setIsCapturing(true);

      let currentLibraryPermission = libraryPermission;
      if (
        !currentLibraryPermission ||
        currentLibraryPermission.status !== "granted"
      ) {
        currentLibraryPermission = await requestLibraryPermission();
      }

      if (currentLibraryPermission.status !== "granted") {
        Alert.alert(
          "Permissão negada",
          "Não é possível salvar a foto sem permissão para acessar a biblioteca de mídia.",
        );
        setIsCapturing(false);
        return;
      }

      const result = await photoOutput.capturePhotoToFile(
        { flashMode: "auto" },
        {},
      );

      const cleanPath = result.filePath.startsWith("file://")
        ? result.filePath
        : `file://${result.filePath}`;

      await Asset.create(cleanPath);

      Alert.alert("Foto capturada", `Foto salva em: ${cleanPath}`);
    } catch (error) {
      console.error("Erro ao capturar foto:", error);
      Alert.alert("Erro", "Ocorreu um erro ao capturar a foto.");
    } finally {
      setIsCapturing(false);
    }
  };

  return (
    <SafeAreaView edges={["bottom"]} style={styles.container}>
      <View style={styles.container}>
        <StatusBar hidden />
        <Camera
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={true}
          outputs={[photoOutput]}
          resizeMode="cover"
        />
        {/* Capture button overlay */}
        <View style={styles.overlay}>
          <TouchableOpacity
            style={(styles.captureButton, isCapturing && styles.disabledButton)}
            onPress={takePhoto}
            disabled={isCapturing}
          >
            {isCapturing ? (
              <ActivityIndicator color="#000" />
            ) : (
              <View style={styles.innerCircle} />
            )}
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#000",
  },
  overlay: {
    position: "absolute",
    bottom: 50,
    left: 0,
    right: 0,
    alignItems: "center",
  },
  captureButton: {
    width: 70,
    height: 70,
    borderRadius: 35,
    borderWidth: 4,
    borderColor: "#fff",
    justifyContent: "center",
    alignItems: "center",
  },
  innerCircle: {
    width: 60,
    height: 60,
    borderRadius: 30,
    backgroundColor: "#fff",
  },
  disabledButton: {
    opacity: 0.5,
    backgroundColor: "#ccc",
  },
});
