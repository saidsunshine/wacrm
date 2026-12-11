"use client";

import { useEffect, useState } from "react";

declare global {
  interface Window {
    FB?: {
      init: (opts: Record<string, unknown>) => void;
      login: (
        cb: (resp: { authResponse?: { code?: string }; status?: string }) => void,
        opts: Record<string, unknown>,
      ) => void;
    };
    fbAsyncInit?: () => void;
  }
}

const APP_ID = "1067923395654681";
const CONFIG_ID = "1154005127249316";

export default function ConnectWhatsAppPage() {
  const [status, setStatus] = useState("Loading Facebook SDK...");
  const [ready, setReady] = useState(false);
  const [events, setEvents] = useState<string[]>([]);

  useEffect(() => {
    const onMessage = (event: MessageEvent) => {
      if (event.origin !== "https://www.facebook.com") return;
      try {
        const data = JSON.parse(event.data as string);
        if (data.type === "WA_EMBEDDED_SIGNUP") {
          setEvents((prev) => [...prev, JSON.stringify(data)]);
          if (data.event === "FINISH" || data.event === "FINISH_WHATSAPP_BUSINESS_APP_ONBOARDING") {
            setStatus("Coexistence onboarding finished. You can close this page.");
          }
        }
      } catch {
        /* ignore non-JSON messages */
      }
    };
    window.addEventListener("message", onMessage);

    window.fbAsyncInit = () => {
      window.FB?.init({ appId: APP_ID, cookie: true, xfbml: false, version: "v23.0" });
      setReady(true);
      setStatus("Ready. Keep your WhatsApp Business app open on your phone, then click the button.");
    };
    const script = document.createElement("script");
    script.src = "https://connect.facebook.net/en_US/sdk.js";
    script.async = true;
    script.defer = true;
    document.body.appendChild(script);
    return () => window.removeEventListener("message", onMessage);
  }, []);

  const launch = () => {
    if (!window.FB) return;
    setStatus("Opening Meta signup...");
    window.FB.login(
      (resp) => {
        if (resp.authResponse?.code) {
          setStatus("Signup returned a code. Waiting for the finish event...");
        } else {
          setStatus(`Signup closed without a code (status: ${resp.status ?? "unknown"}). You can retry.`);
        }
      },
      {
        config_id: CONFIG_ID,
        response_type: "code",
        override_default_response_type: true,
        extras: {
          setup: {},
          featureType: "whatsapp_business_app_onboarding",
          sessionInfoVersion: "3",
          version: "v4",
        },
      },
    );
  };

  return (
    <main style={{ maxWidth: 640, margin: "40px auto", padding: 24, fontFamily: "system-ui, sans-serif" }}>
      <h1>Connect WhatsApp (coexistence)</h1>
      <p>
        This connects the existing WhatsApp Business app number +212 675-153960 to the Arkilex CRM
        while the phone app keeps working. During the Meta flow, choose to use your existing
        WhatsApp Business app number and confirm on your phone when asked.
      </p>
      <button
        onClick={launch}
        disabled={!ready}
        style={{ padding: "12px 20px", fontSize: 16, cursor: ready ? "pointer" : "not-allowed" }}
      >
        Start WhatsApp connection
      </button>
      <p>{status}</p>
      {events.length > 0 && (
        <pre style={{ whiteSpace: "pre-wrap", fontSize: 12 }}>{events.join("\n")}</pre>
      )}
    </main>
  );
}
