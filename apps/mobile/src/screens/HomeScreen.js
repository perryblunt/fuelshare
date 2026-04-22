import React from "react";
import { View, Text, Pressable, StyleSheet } from "react-native";

export function HomeScreen({ navigation }) {
  return (
    <View style={styles.container}>
      <Text style={styles.title}>FuelShare</Text>
      <Text style={styles.subtitle}>Save fuel costs with verified commuter carpools.</Text>
      <Pressable style={styles.shield} onPress={() => navigation.navigate("TripShare")}>
        <Text style={styles.shieldText}>TripShare Shield</Text>
      </Pressable>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: "center", padding: 20, backgroundColor: "#0f172a" },
  title: { fontSize: 30, color: "#22c55e", fontWeight: "700", marginBottom: 8 },
  subtitle: { fontSize: 15, color: "#cbd5e1", marginBottom: 24 },
  shield: {
    alignItems: "center",
    paddingVertical: 14,
    borderRadius: 12,
    backgroundColor: "#22c55e"
  },
  shieldText: { color: "#052e16", fontWeight: "700" }
});
