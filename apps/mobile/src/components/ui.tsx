import type { ReactNode } from "react";
import {
  ActivityIndicator,
  Image,
  Modal,
  Pressable,
  ScrollView,
  type StyleProp,
  StyleSheet,
  Text,
  TextInput,
  type TextInputProps,
  View,
  type ViewStyle,
} from "react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { colors } from "../theme";

const skyBands = Array.from({ length: 48 }, (_, i) => {
  const t = i / 47;
  return `rgb(${Math.round(22 + 43 * t)},${Math.round(37 + 27 * t)},${Math.round(125 + 59 * t)})`;
});
const stars = [
  { x: 8, y: 9, s: 4 },
  { x: 83, y: 7, s: 3 },
  { x: 62, y: 18, s: 5 },
  { x: 19, y: 32, s: 3 },
  { x: 91, y: 43, s: 5 },
  { x: 48, y: 57, s: 3 },
  { x: 12, y: 76, s: 5 },
  { x: 72, y: 87, s: 4 },
];
export function NightSky() {
  return (
    <View
      pointerEvents="none"
      aria-hidden
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      style={[StyleSheet.absoluteFill, { overflow: "hidden" }]}
    >
      <View style={[StyleSheet.absoluteFill, { backgroundColor: colors.sky }]} />
      {skyBands.map((color, i) => (
        <View
          key={color}
          style={{
            position: "absolute",
            top: `${(i * 100) / 48}%`,
            height: `${100 / 48 + 0.15}%`,
            left: 0,
            right: 0,
            backgroundColor: color,
          }}
        />
      ))}
      {stars.map((a) => (
        <Text
          key={`${a.x}-${a.y}`}
          style={{
            position: "absolute",
            left: `${a.x}%`,
            top: `${a.y}%`,
            fontSize: a.s * 3,
            color: "white",
            opacity: 0.65,
          }}
        >
          ✦
        </Text>
      ))}
      <View style={[s.cloud, { left: -56, bottom: 40 }]} />
      <View style={[s.cloud, { right: -70, top: 210, opacity: 0.14 }]} />
    </View>
  );
}
export function Screen({
  children,
  scroll = true,
  style,
  contentStyle,
}: {
  children: ReactNode;
  scroll?: boolean;
  style?: StyleProp<ViewStyle>;
  contentStyle?: StyleProp<ViewStyle>;
}) {
  return (
    <View style={[s.screen, style]}>
      <NightSky />
      <SafeAreaView style={{ flex: 1 }} edges={["top", "left", "right"]}>
        {scroll ? (
          <ScrollView
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={[s.content, contentStyle]}
          >
            {children}
          </ScrollView>
        ) : (
          <View style={[s.content, { flex: 1 }, contentStyle]}>{children}</View>
        )}
      </SafeAreaView>
    </View>
  );
}
export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[s.card, style]}>{children}</View>;
}
export function Button({
  label,
  onPress,
  variant = "primary",
  disabled = false,
  loading = false,
  icon,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: "primary" | "secondary" | "ghost";
  disabled?: boolean;
  loading?: boolean;
  icon?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const primary = variant === "primary";
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: disabled || loading, busy: loading }}
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [
        s.button,
        {
          backgroundColor: primary
            ? colors.navy
            : variant === "secondary"
              ? colors.secondary
              : "transparent",
          borderColor: primary ? colors.navy : colors.cardEdge,
          opacity: disabled ? 0.5 : pressed ? 0.8 : 1,
        },
        style,
      ]}
    >
      {loading ? <ActivityIndicator color={primary ? "white" : colors.navy} /> : icon}
      <Text style={[s.buttonText, { color: primary ? "white" : colors.navy }]}>{label}</Text>
    </Pressable>
  );
}
export function Field({ label, style, ...props }: TextInputProps & { label: string }) {
  return (
    <View style={{ gap: 8 }}>
      <Text style={s.label}>{label}</Text>
      <TextInput
        accessibilityLabel={label}
        placeholderTextColor={colors.muted}
        {...props}
        style={[s.input, style]}
      />
    </View>
  );
}
export function Heading({
  title,
  subtitle,
  action,
}: { title: string; subtitle?: string; action?: ReactNode }) {
  return (
    <View style={s.row}>
      <View style={{ flex: 1, gap: 6 }}>
        <Text accessibilityRole="header" style={s.title}>
          {title}
        </Text>
        {subtitle && <Text style={s.subtitle}>{subtitle}</Text>}
      </View>
      {action}
    </View>
  );
}
export function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
}: { title: string; description?: string; actionLabel?: string; onAction?: () => void }) {
  return (
    <Card>
      <View style={{ alignItems: "center", gap: 12, paddingVertical: 16 }}>
        <Image
          source={require("../../assets/mascot/Ln3.png")}
          style={{ width: 104, height: 104 }}
          resizeMode="contain"
          accessible={false}
        />
        <Text style={s.cardTitle}>{title}</Text>
        {description && <Text style={s.description}>{description}</Text>}
        {actionLabel && onAction && <Button label={actionLabel} onPress={onAction} />}
      </View>
    </Card>
  );
}
export function Avatar({
  uri,
  name,
  size = 64,
}: { uri?: string | null; name?: string; size?: number }) {
  return uri ? (
    <Image
      accessibilityLabel={name}
      source={{ uri }}
      style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: colors.paper }}
    />
  ) : (
    <View
      accessibilityLabel={name}
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.paper,
        alignItems: "center",
        justifyContent: "center",
      }}
    >
      <Text style={{ fontSize: size * 0.4, color: colors.navy, fontWeight: "800" }}>
        {name?.trim().slice(0, 1).toUpperCase() || "○"}
      </Text>
    </View>
  );
}
export function Status({
  children,
  tone = "neutral",
}: { children: ReactNode; tone?: "neutral" | "success" | "error" | "warning" }) {
  return (
    <View
      style={{
        alignSelf: "flex-start",
        borderRadius: 999,
        paddingVertical: 6,
        paddingHorizontal: 12,
        backgroundColor: colors.paper,
      }}
    >
      <Text
        style={{
          color:
            tone === "error" ? colors.danger : tone === "success" ? colors.success : colors.navy,
          fontWeight: "700",
        }}
      >
        {tone === "success" ? "✓ " : tone === "error" ? "! " : "• "}
        {children}
      </Text>
    </View>
  );
}
export function Dialog({
  visible,
  onClose,
  title,
  children,
  closeLabel = "Close",
  sheet = false,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  closeLabel?: string;
  sheet?: boolean;
}) {
  return (
    <Modal visible={visible} transparent animationType="none" onRequestClose={onClose}>
      <View style={[s.overlay, sheet && { justifyContent: "flex-end", paddingBottom: 0 }]}>
        <Pressable
          style={StyleSheet.absoluteFill}
          accessibilityLabel={closeLabel}
          onPress={onClose}
        />
        <View
          accessibilityViewIsModal
          style={[
            s.card,
            { width: "100%", maxWidth: 520, maxHeight: "90%" },
            sheet && { borderBottomLeftRadius: 0, borderBottomRightRadius: 0, paddingBottom: 32 },
          ]}
        >
          <View style={s.row}>
            <Text accessibilityRole="header" style={[s.cardTitle, { flex: 1 }]}>
              {title}
            </Text>
            <Button label={closeLabel} variant="ghost" onPress={onClose} />
          </View>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 16 }}>
            {children}
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
const s = StyleSheet.create({
  screen: { flex: 1, backgroundColor: colors.sky, overflow: "hidden" },
  glow: {
    position: "absolute",
    height: "58%",
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: colors.skyBottom,
    opacity: 0.7,
  },
  cloud: {
    position: "absolute",
    width: 210,
    height: 68,
    borderRadius: 100,
    backgroundColor: "#B2B4FF",
    opacity: 0.18,
    transform: [{ rotate: "-12deg" }],
  },
  content: {
    padding: 16,
    paddingBottom: 32,
    gap: 20,
    width: "100%",
    maxWidth: 1200,
    alignSelf: "center",
    flexGrow: 1,
  },
  card: {
    borderRadius: 24,
    borderWidth: 1,
    borderColor: colors.cardEdge,
    backgroundColor: "white",
    padding: 20,
    gap: 16,
    shadowColor: colors.darkDeep,
    shadowOpacity: 0.12,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 6 },
    elevation: 3,
  },
  button: {
    minHeight: 48,
    paddingVertical: 12,
    paddingHorizontal: 20,
    borderRadius: 18,
    borderWidth: 1,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 10,
  },
  buttonText: { fontSize: 16, fontWeight: "800", textAlign: "center", flexShrink: 1 },
  label: { fontSize: 14, fontWeight: "700", color: colors.navy },
  input: {
    minHeight: 52,
    paddingHorizontal: 16,
    paddingVertical: 12,
    borderWidth: 1,
    borderColor: colors.cardEdge,
    borderRadius: 16,
    backgroundColor: colors.paper,
    color: colors.navy,
    fontSize: 16,
  },
  row: { flexDirection: "row", alignItems: "center", gap: 12 },
  title: { color: "white", fontWeight: "800", fontSize: 28 },
  subtitle: { color: "#EDF1FF", fontSize: 15, lineHeight: 22 },
  cardTitle: { color: colors.navy, fontSize: 22, fontWeight: "800", textAlign: "center" },
  description: { color: colors.muted, fontSize: 15, lineHeight: 23, textAlign: "center" },
  overlay: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
    backgroundColor: "rgba(9,22,62,0.72)",
    padding: 20,
  },
});
