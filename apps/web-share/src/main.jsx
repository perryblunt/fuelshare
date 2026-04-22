import React from "react";
import ReactDOM from "react-dom/client";
import { io } from "socket.io-client";

const API_BASE = import.meta.env.VITE_API_BASE_URL;
const SOCKET_URL = import.meta.env.VITE_SOCKET_URL;

function b64ToBytes(base64url) {
  const b64 = base64url.replace(/-/g, "+").replace(/_/g, "/");
  const bin = atob(b64);
  return Uint8Array.from(bin, (c) => c.charCodeAt(0));
}

async function decryptPayload({ sessionKey, iv, encryptedBlob }) {
  const key = await crypto.subtle.importKey("raw", b64ToBytes(sessionKey), "AES-GCM", false, ["decrypt"]);
  const plain = await crypto.subtle.decrypt(
    { name: "AES-GCM", iv: b64ToBytes(iv) },
    key,
    b64ToBytes(encryptedBlob)
  );
  return JSON.parse(new TextDecoder().decode(plain));
}

function App() {
  const [state, setState] = React.useState({ status: "loading", location: null, meta: null });

  React.useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get("token");
    const parts = window.location.pathname.split("/");
    const shareId = parts[parts.length - 1];
    const fragment = new URLSearchParams(window.location.hash.replace("#", ""));
    const key = fragment.get("k");

    if (!token || !shareId || !key) {
      setState({ status: "invalid" });
      return;
    }

    fetch(`${API_BASE}/api/tripshares/view/${shareId}?token=${encodeURIComponent(token)}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error("Invalid or expired share link."))))
      .then((meta) => {
        setState({ status: "ready", meta, location: null });
        const socket = io(SOCKET_URL, { transports: ["websocket"] });
        socket.emit("tripshare:watch", { tripShareId: shareId, token });
        socket.on("tripshare:location", async (payload) => {
          const location = await decryptPayload({
            sessionKey: key,
            iv: payload.iv,
            encryptedBlob: payload.encryptedBlob
          });
          setState((s) => ({ ...s, location }));
        });
        socket.on("tripshare:revoked", () => setState({ status: "revoked", location: null, meta }));
      })
      .catch((err) => setState({ status: "error", error: err.message }));
  }, []);

  if (state.status === "loading") return <main style={styles.main}>Loading secure trip feed...</main>;
  if (state.status === "invalid") return <main style={styles.main}>Missing token/key material.</main>;
  if (state.status === "error") return <main style={styles.main}>{state.error}</main>;
  if (state.status === "revoked") return <main style={styles.main}>Trip share ended or revoked.</main>;

  return (
    <main style={styles.main}>
      <h1>FuelShare TripShare</h1>
      <p>View-only secure trip tracking.</p>
      <p>Share expires: {new Date(state.meta.expiresAt).toLocaleString()}</p>
      <pre style={styles.box}>
        {state.location ? JSON.stringify(state.location, null, 2) : "Waiting for encrypted location updates..."}
      </pre>
    </main>
  );
}

const styles = {
  main: {
    minHeight: "100vh",
    background: "#03140a",
    color: "#dcfce7",
    fontFamily: "Inter, sans-serif",
    padding: "24px"
  },
  box: { background: "#052e16", padding: "12px", borderRadius: "10px" }
};

ReactDOM.createRoot(document.getElementById("root")).render(<App />);
