import React, { useEffect, useMemo, useRef, useState } from "react";
import { Alert, Pressable, StyleSheet, Text, View } from "react-native";
import { io } from "socket.io-client";
import * as Location from "expo-location";
import { useDispatch, useSelector } from "react-redux";
import { clearShare, setShare } from "../store";
import { createTripShare, revokeTripShare } from "../api";
import { encryptLocationPayload } from "../crypto";

const SOCKET_URL = process.env.EXPO_PUBLIC_SOCKET_URL;

export function TripShareScreen() {
  const dispatch = useDispatch();
  const activeShare = useSelector((s) => s.tripShare.activeShare);
  const [sending, setSending] = useState(false);
  const socketRef = useRef(null);
  const timerRef = useRef(null);

  const demoSession = useMemo(
    () => ({
      rideId: "664f53f4f6f8dbe8d9d8a111",
      sharerId: "664f53f4f6f8dbe8d9d8a222",
      sharees: [{ type: "sms", value: "+12035550123" }]
    }),
    []
  );

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (socketRef.current) socketRef.current.disconnect();
    };
  }, []);

  async function startSharing() {
    setSending(true);
    try {
      const result = await createTripShare(demoSession);
      dispatch(setShare(result));

      const url = new URL(result.shareUrl);
      const token = url.searchParams.get("token");
      const keyFragment = new URLSearchParams((url.hash || "").replace("#", ""));
      const sessionKey = keyFragment.get("k");
      if (!token || !sessionKey) throw new Error("Invalid share key material.");

      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== "granted") throw new Error("Location permission required.");

      socketRef.current = io(SOCKET_URL, { transports: ["websocket"] });
      socketRef.current.emit("ride:join", { rideId: demoSession.rideId });

      timerRef.current = setInterval(async () => {
        const current = await Location.getCurrentPositionAsync({});
        const encrypted = await encryptLocationPayload({
          sessionKeyB64Url: sessionKey,
          payload: {
            lat: current.coords.latitude,
            lng: current.coords.longitude,
            timestamp: Date.now()
          }
        });
        socketRef.current.emit("tripshare:location", {
          tripShareId: result.id,
          token,
          ...encrypted,
          timestamp: Date.now()
        });
      }, 30000);

      Alert.alert("TripShare active", "Share link generated and encrypted location relay started.");
    } catch (err) {
      Alert.alert("TripShare failed", err.message);
    } finally {
      setSending(false);
    }
  }

  async function stopSharing() {
    if (!activeShare) return;
    await revokeTripShare(activeShare.id, demoSession.sharerId);
    if (timerRef.current) clearInterval(timerRef.current);
    if (socketRef.current) socketRef.current.disconnect();
    dispatch(clearShare());
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>TripShare Safety</Text>
      <Text style={styles.text}>
        Consent-based live location sharing with expiring, view-only links and encrypted payload relay.
      </Text>
      {!activeShare ? (
        <Pressable style={styles.button} onPress={startSharing} disabled={sending}>
          <Text style={styles.buttonLabel}>{sending ? "Starting..." : "Start Sharing"}</Text>
        </Pressable>
      ) : (
        <>
          <Text style={styles.link}>Active: {activeShare.shareUrl}</Text>
          <Pressable style={[styles.button, styles.stop]} onPress={stopSharing}>
            <Text style={styles.buttonLabel}>Stop Sharing</Text>
          </Pressable>
        </>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, padding: 20, gap: 14, backgroundColor: "#0f172a" },
  title: { color: "#22c55e", fontSize: 22, fontWeight: "700" },
  text: { color: "#cbd5e1", lineHeight: 20 },
  link: { color: "#86efac", fontSize: 12 },
  button: { backgroundColor: "#22c55e", padding: 14, borderRadius: 10, alignItems: "center" },
  stop: { backgroundColor: "#ef4444" },
  buttonLabel: { color: "#052e16", fontWeight: "700" }
});
