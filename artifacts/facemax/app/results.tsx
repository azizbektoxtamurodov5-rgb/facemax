import { Feather } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { Image } from "expo-image";
import { useLocalSearchParams, useRouter } from "expo-router";
import React, { useEffect } from "react";
import {
  Dimensions,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from "react-native";
import Animated, {
  FadeIn,
  FadeInDown,
  FadeInUp,
} from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";

const { width } = Dimensions.get("window");

interface AnalysisResult {
  jawline: number;
  eyebrows: number;
  eyes: number;
  nose: number;
  lips: number;
  hair: number;
  overall: number;
  symmetry: number;
  rating: string;
}

const FEATURE_LABELS: Record<string, { label: string; icon: string }> = {
  jawline: { label: "Jag'", icon: "smile" },
  eyebrows: { label: "Qoshlar", icon: "minus" },
  eyes: { label: "Ko'zlar", icon: "eye" },
  nose: { label: "Burun", icon: "navigation" },
  lips: { label: "Lablar", icon: "meh" },
  hair: { label: "Soch", icon: "user" },
};

function getScoreColor(
  score: number,
  colors: ReturnType<typeof useColors>
): string {
  if (score >= 6) return colors.scoreGreen;
  if (score >= 4) return colors.scoreYellow;
  return colors.scoreRed;
}

function ScoreBar({ score, color }: { score: number; color: string }) {
  const percent = (score / 10) * 100;
  return (
    <View style={styles.barContainer}>
      <View
        style={[
          styles.barFill,
          { width: `${percent}%` as any, backgroundColor: color },
        ]}
      />
    </View>
  );
}

function FeatureCard({
  featureKey,
  score,
  delay,
}: {
  featureKey: string;
  score: number;
  delay: number;
}) {
  const colors = useColors();
  const color = getScoreColor(score, colors);
  const meta = FEATURE_LABELS[featureKey];

  return (
    <Animated.View
      entering={FadeInDown.delay(delay).springify()}
      style={[
        styles.featureCard,
        { backgroundColor: colors.card, borderColor: colors.border },
      ]}
    >
      <View style={styles.featureCardHeader}>
        <Feather
          name={meta.icon as any}
          size={14}
          color={colors.mutedForeground}
        />
        <Text style={[styles.featureLabel, { color: colors.mutedForeground }]}>
          {meta.label}
        </Text>
      </View>
      <Text style={[styles.featureScore, { color }]}>{score.toFixed(1)}</Text>
      <ScoreBar score={score} color={color} />
    </Animated.View>
  );
}

export default function ResultsScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const params = useLocalSearchParams<{ result: string; imageUri: string }>();

  const result: AnalysisResult = JSON.parse(params.result ?? "{}");
  const imageUri = params.imageUri ?? "";

  useEffect(() => {
    Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, []);

  const overallColor = getScoreColor(result.overall, colors);
  const features = ["jawline", "eyebrows", "eyes", "nose", "lips", "hair"];

  const topPad = Platform.OS === "web" ? 67 : insets.top;
  const bottomPad = Platform.OS === "web" ? 34 : insets.bottom;

  return (
    <View style={[styles.container, { backgroundColor: colors.background }]}>
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingTop: topPad + 16, paddingBottom: bottomPad + 24 },
        ]}
      >
        {/* Header */}
        <Animated.View
          entering={FadeInUp.delay(0).springify()}
          style={styles.header}
        >
          <TouchableOpacity
            onPress={() => router.back()}
            style={[
              styles.backBtn,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
              },
            ]}
          >
            <Feather name="arrow-left" size={20} color={colors.foreground} />
          </TouchableOpacity>
          <Text style={[styles.headerTitle, { color: colors.foreground }]}>
            Tahlil Natijalari
          </Text>
          <View style={styles.backBtn} />
        </Animated.View>

        {/* Overall Score Card */}
        <Animated.View
          entering={FadeInDown.delay(100).springify()}
          style={[
            styles.overallCard,
            { backgroundColor: colors.card, borderColor: colors.border },
          ]}
        >
          {/* Photo left + Score right */}
          <View style={styles.overallTop}>
            {/* Photo */}
            <View style={styles.photoWrap}>
              {imageUri ? (
                <Image
                  source={{ uri: imageUri }}
                  style={styles.thumbnail}
                  contentFit="cover"
                  cachePolicy="memory"
                />
              ) : (
                <View
                  style={[
                    styles.thumbnail,
                    { backgroundColor: colors.surface },
                  ]}
                >
                  <Feather
                    name="user"
                    size={32}
                    color={colors.mutedForeground}
                  />
                </View>
              )}
            </View>

            {/* Score info */}
            <View style={styles.overallInfo}>
              <Text
                style={[styles.ratingLabel, { color: colors.primary }]}
              >
                {result.rating}
              </Text>
              <Text style={[styles.overallScore, { color: overallColor }]}>
                {result.overall.toFixed(1)}
              </Text>
              <Text
                style={[
                  styles.overallSubtitle,
                  { color: colors.mutedForeground },
                ]}
              >
                Umumiy Ball
              </Text>
            </View>
          </View>

          {/* Symmetry bar */}
          <View style={styles.symmetryRow}>
            <Text
              style={[
                styles.symmetryLabel,
                { color: colors.mutedForeground },
              ]}
            >
              Simmetriya
            </Text>
            <View style={styles.symmetryBarWrap}>
              <View
                style={[
                  styles.symmetryBarFill,
                  {
                    width: `${result.symmetry}%` as any,
                    backgroundColor: getScoreColor(
                      result.symmetry / 10,
                      colors
                    ),
                  },
                ]}
              />
            </View>
            <Text
              style={[
                styles.symmetryPct,
                {
                  color: getScoreColor(result.symmetry / 10, colors),
                },
              ]}
            >
              {result.symmetry}%
            </Text>
          </View>
        </Animated.View>

        {/* Feature Grid */}
        <View style={styles.grid}>
          {features.map((key, i) => (
            <FeatureCard
              key={key}
              featureKey={key}
              score={result[key as keyof AnalysisResult] as number}
              delay={200 + i * 80}
            />
          ))}
        </View>

        {/* Branding */}
        <Animated.Text
          entering={FadeIn.delay(800)}
          style={[styles.branding, { color: colors.mutedForeground }]}
        >
          Developed by{" "}
          <Text style={{ color: colors.primary }}>Azizcek</Text>
        </Animated.Text>
      </ScrollView>
    </View>
  );
}

const CARD_WIDTH = (width - 48 - 12) / 2;

const styles = StyleSheet.create({
  container: { flex: 1 },
  scrollContent: { paddingHorizontal: 16 },
  header: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 20,
  },
  backBtn: {
    width: 40,
    height: 40,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  headerTitle: {
    fontSize: 18,
    fontFamily: "Inter_600SemiBold",
  },
  overallCard: {
    borderRadius: 20,
    borderWidth: 1,
    padding: 20,
    marginBottom: 16,
  },
  overallTop: {
    flexDirection: "row",
    alignItems: "center",
    gap: 20,
    marginBottom: 20,
  },
  photoWrap: {
    borderRadius: 16,
    overflow: "hidden",
  },
  thumbnail: {
    width: 90,
    height: 110,
    borderRadius: 16,
    alignItems: "center",
    justifyContent: "center",
  },
  overallInfo: {
    flex: 1,
    justifyContent: "center",
  },
  ratingLabel: {
    fontSize: 13,
    fontFamily: "Inter_600SemiBold",
    letterSpacing: 1,
    textTransform: "uppercase",
    marginBottom: 2,
  },
  overallScore: {
    fontSize: 56,
    fontFamily: "Inter_700Bold",
    lineHeight: 62,
  },
  overallSubtitle: {
    fontSize: 13,
    fontFamily: "Inter_400Regular",
    marginTop: 2,
  },
  symmetryRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  symmetryLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    width: 72,
  },
  symmetryBarWrap: {
    flex: 1,
    height: 6,
    backgroundColor: "#2A2A38",
    borderRadius: 3,
    overflow: "hidden",
  },
  symmetryBarFill: {
    height: "100%",
    borderRadius: 3,
  },
  symmetryPct: {
    fontSize: 12,
    fontFamily: "Inter_600SemiBold",
    width: 40,
    textAlign: "right",
  },
  grid: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    marginBottom: 24,
  },
  featureCard: {
    width: CARD_WIDTH,
    borderRadius: 16,
    borderWidth: 1,
    padding: 16,
    gap: 4,
  },
  featureCardHeader: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginBottom: 4,
  },
  featureLabel: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
  },
  featureScore: {
    fontSize: 32,
    fontFamily: "Inter_700Bold",
  },
  barContainer: {
    height: 4,
    backgroundColor: "#2A2A38",
    borderRadius: 2,
    overflow: "hidden",
    marginTop: 6,
  },
  barFill: {
    height: "100%",
    borderRadius: 2,
  },
  branding: {
    fontSize: 12,
    fontFamily: "Inter_400Regular",
    textAlign: "center",
  },
});
