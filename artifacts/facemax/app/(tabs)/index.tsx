import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import * as ImagePicker from "expo-image-picker";
import { LinearGradient } from "expo-linear-gradient";
import { useRouter } from "expo-router";
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Dimensions,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

const { width, height } = Dimensions.get("window");

export default function HomeScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();

  const [selectedImage, setSelectedImage] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);

  const buttonScale = useSharedValue(1);
  const animatedBtnStyle = useAnimatedStyle(() => ({
    transform: [{ scale: buttonScale.value }],
  }));

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  async function pickImage() {
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Medium);
    buttonScale.value = withSpring(0.95, {}, () => {
      buttonScale.value = withSpring(1);
    });

    const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (status !== "granted") {
      Alert.alert(
        "Ruxsat kerak",
        "Galereya rasmlarini ko'rish uchun ruxsat bering."
      );
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [3, 4],
      quality: 0.8,
      base64: true,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setSelectedImage(asset.uri);
      analyzeFace(asset.uri, asset.base64 ?? "", asset.mimeType ?? "image/jpeg");
    }
  }

  async function analyzeFace(uri: string, base64: string, mimeType: string) {
    if (!base64) {
      Alert.alert("Xato", "Rasm ma'lumotlarini o'qib bo'lmadi.");
      return;
    }

    setAnalyzing(true);
    Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light);

    try {
      const domain = process.env.EXPO_PUBLIC_DOMAIN;
      const baseUrl = domain ? `https://${domain}` : "";

      const response = await fetch(`${baseUrl}/api/analyze-face`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ imageBase64: base64, mimeType }),
      });

      if (!response.ok) {
        const text = await response.text();
        let errMsg = "Tahlil amalga oshmadi";
        try {
          const err = JSON.parse(text) as { error: string };
          errMsg = err.error ?? errMsg;
        } catch {}
        throw new Error(errMsg);
      }

      const text = await response.text();
      let result: unknown;
      try {
        result = JSON.parse(text);
      } catch {
        throw new Error("Server javobi noto'g'ri formatda");
      }
      Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);

      router.push({
        pathname: "/results",
        params: {
          result: JSON.stringify(result),
          imageUri: uri,
        },
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : "Xato yuz berdi";
      Alert.alert("Xato", msg);
    } finally {
      setAnalyzing(false);
    }
  }

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Background subtle gradient */}
      <LinearGradient
        colors={["#1A1208", colors.background, colors.background]}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.5, y: 0 }}
        end={{ x: 0.5, y: 0.4 }}
      />

      <View
        style={[
          styles.content,
          { paddingTop: topPad + 20, paddingBottom: bottomPad + 20 },
        ]}
      >
        {/* Logo area */}
        <Animated.View entering={FadeInUp.delay(0).springify()} style={styles.logoArea}>
          <Text style={[styles.appName, { color: colors.primary }]}>FACEMAX</Text>
          <Text style={[styles.subtitle, { color: colors.mutedForeground }]}>
            AI Yuz Tahlili
          </Text>
        </Animated.View>

        {/* Image preview or placeholder */}
        <Animated.View
          entering={FadeIn.delay(200).springify()}
          style={styles.previewArea}
        >
          {selectedImage ? (
            <Image
              source={{ uri: selectedImage }}
              style={styles.previewImage}
              contentFit="cover"
            />
          ) : (
            <View
              style={[
                styles.placeholder,
                { backgroundColor: colors.card, borderColor: colors.border },
              ]}
            >
              <View
                style={[
                  styles.placeholderInner,
                  { backgroundColor: colors.surface },
                ]}
              >
                <Feather name="user" size={56} color={colors.mutedForeground} />
              </View>
              <Text
                style={[styles.placeholderText, { color: colors.mutedForeground }]}
              >
                Yuzingiz rasmini yuklang
              </Text>
            </View>
          )}

          {analyzing && (
            <View style={styles.analyzingOverlay}>
              <ActivityIndicator size="large" color={colors.primary} />
              <Text style={[styles.analyzingText, { color: colors.foreground }]}>
                Tahlil qilinmoqda...
              </Text>
            </View>
          )}
        </Animated.View>

        {/* Upload Button */}
        <Animated.View
          entering={FadeInDown.delay(300).springify()}
          style={[animatedBtnStyle, styles.btnWrapper]}
        >
          <TouchableOpacity
            onPress={pickImage}
            disabled={analyzing}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={["#D4AF37", "#C9A227", "#B8901A"]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={styles.uploadBtn}
            >
              {analyzing ? (
                <ActivityIndicator color="#0D0D12" size="small" />
              ) : (
                <>
                  <Feather name="camera" size={20} color="#0D0D12" />
                  <Text style={styles.uploadBtnText}>
                    {selectedImage ? "Boshqa rasm" : "Rasm yuklash"}
                  </Text>
                </>
              )}
            </LinearGradient>
          </TouchableOpacity>
        </Animated.View>

        {/* Branding */}
        <Animated.Text
          entering={FadeIn.delay(500)}
          style={[styles.branding, { color: colors.mutedForeground }]}
        >
          Developed by{" "}
          <Text style={{ color: colors.primary }}>Azizcek</Text>
        </Animated.Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  content: {
    flex: 1,
    paddingHorizontal: 24,
    alignItems: "center",
    justifyContent: "space-between",
  },
  logoArea: {
    alignItems: "center",
  },
  appName: {
    fontSize: 36,
    fontFamily: "Inter_700Bold",
    letterSpacing: 8,
  },
  subtitle: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    letterSpacing: 4,
    marginTop: 4,
    textTransform: "uppercase",
  },
  previewArea: {
    width: width - 48,
    height: height * 0.45,
    borderRadius: 24,
    overflow: "hidden",
  },
  previewImage: {
    width: "100%",
    height: "100%",
  },
  placeholder: {
    flex: 1,
    borderWidth: 1,
    borderRadius: 24,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
  },
  placeholderInner: {
    width: 100,
    height: 100,
    borderRadius: 50,
    alignItems: "center",
    justifyContent: "center",
  },
  placeholderText: {
    fontSize: 14,
    fontFamily: "Inter_400Regular",
  },
  analyzingOverlay: {
    ...StyleSheet.absoluteFillObject,
    backgroundColor: "rgba(13,13,18,0.85)",
    alignItems: "center",
    justifyContent: "center",
    gap: 16,
    borderRadius: 24,
  },
  analyzingText: {
    fontSize: 16,
    fontFamily: "Inter_500Medium",
  },
  btnWrapper: {
    width: "100%",
  },
  uploadBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
    paddingVertical: 18,
    borderRadius: 16,
  },
  uploadBtnText: {
    fontSize: 16,
    fontFamily: "Inter_600SemiBold",
    color: "#0D0D12",
  },
  branding: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
});
