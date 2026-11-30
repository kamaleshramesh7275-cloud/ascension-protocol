import { useEffect, useRef } from "react";
import { useLocation } from "wouter";
import { apiRequest } from "@/lib/queryClient";
import { useAuth } from "@/hooks/use-auth";

// Helper to map route paths to user-friendly tab/page names
export function mapPathToTabName(path: string): string {
  if (path.startsWith("/profile")) return "Profile";
  if (path.startsWith("/library")) return "Library";
  if (path.startsWith("/session")) return "Session Page";
  
  switch (path) {
    case "/dashboard":
      return "Dashboard";
    case "/quests":
      return "Quests";
    case "/roadmap":
      return "Roadmap";
    case "/focus":
      return "Focus Sanctum";
    case "/store":
      return "Store";
    case "/stats":
      return "Stats";
    case "/partners":
      return "Partners";
    case "/global-chat":
      return "Global Chat";
    case "/contact":
      return "Citadel Support";
    case "/onboarding":
      return "Onboarding";
    case "/admin/dashboard":
      return "Admin Dashboard";
    default:
      return "Other";
  }
}

// Global function to track feature usage
export async function trackFeatureUse(featureName: string, duration: number = 0) {
  try {
    await apiRequest("POST", "/api/telemetry", {
      eventType: "feature_usage",
      eventName: featureName,
      duration,
    });
  } catch (error) {
    console.warn(`[Telemetry] Failed to track feature "${featureName}":`, error);
  }
}

// Bind to window for easy access in legacy or non-hook contexts
if (typeof window !== "undefined") {
  (window as any).trackFeatureUse = trackFeatureUse;
}

function getOrCreateAnonDeviceId(): string {
  if (typeof window === "undefined") return "anon_web_default";
  let anonId = localStorage.getItem("ascension_anon_device_id");
  if (!anonId) {
    anonId = `anon_web_${Date.now()}_${Math.random().toString(36).substring(2, 9)}`;
    localStorage.setItem("ascension_anon_device_id", anonId);
  }
  return anonId;
}

export function TelemetryTracker() {
  const [location] = useLocation();
  const { user } = useAuth();
  const locationRef = useRef(location);
  const activeSecondsRef = useRef(0);
  const lastActiveTimestampRef = useRef<number>(Date.now());
  const prevUserRef = useRef(user);
  const userRef = useRef(user);

  useEffect(() => {
    userRef.current = user;
    // When user transitions from unauthenticated -> authenticated, claim pre-auth time!
    if (!prevUserRef.current && user?.id) {
      const anonId = localStorage.getItem("ascension_anon_device_id");
      if (anonId) {
        apiRequest("POST", "/api/telemetry/claim-pre-auth", {
          userId: user.id,
          anonDeviceId: anonId,
        }).catch(() => {});
      }
    }
    prevUserRef.current = user;
  }, [user]);

  useEffect(() => {
    locationRef.current = location;
    // Track SPA route navigation in Google Analytics 4
    if (typeof window !== "undefined" && (window as any).gtag) {
      (window as any).gtag("config", "G-0LC30PK0JL", {
        page_path: location,
      });
    }
  }, [location]);

  useEffect(() => {
    const anonDeviceId = getOrCreateAnonDeviceId();

    const flushAccumulated = async () => {
      const now = Date.now();
      if (document.visibilityState === "visible") {
        const elapsed = Math.round((now - lastActiveTimestampRef.current) / 1000);
        if (elapsed > 0 && elapsed < 60) {
          activeSecondsRef.current += elapsed;
        }
      }
      lastActiveTimestampRef.current = now;

      const secondsToFlush = activeSecondsRef.current;
      if (secondsToFlush < 5) return;

      activeSecondsRef.current = 0;
      const localDate = new Date().toISOString().split("T")[0];
      const currentUser = userRef.current;

      const payload = currentUser?.id
        ? { seconds: Math.min(secondsToFlush, 1800), localDate, userId: currentUser.id }
        : { seconds: Math.min(secondsToFlush, 1800), localDate, anonDeviceId };

      try {
        await apiRequest("POST", "/api/telemetry/session-flush", payload);
      } catch (err) {
        // Restore on error so next flush attempts it
        activeSecondsRef.current += secondsToFlush;
      }
    };

    // Low-overhead local accumulator (0 network calls, 0 DB writes)
    const localTicker = setInterval(() => {
      if (document.visibilityState === "visible") {
        activeSecondsRef.current += 1;
        lastActiveTimestampRef.current = Date.now();
      }
    }, 1000);

    // Flush every 5 minutes (300s) during continuous active browsing
    const safetyFlushInterval = setInterval(() => {
      if (activeSecondsRef.current >= 30) {
        flushAccumulated();
      }
    }, 300000);

    const handleVisibilityChange = () => {
      if (document.visibilityState === "hidden") {
        flushAccumulated();
      } else {
        lastActiveTimestampRef.current = Date.now();
      }
    };

    const handleBeforeUnload = () => {
      const secs = activeSecondsRef.current;
      if (secs >= 5) {
        const localDate = new Date().toISOString().split("T")[0];
        const currentUser = userRef.current;
        const payload = JSON.stringify(
          currentUser?.id
            ? { seconds: Math.min(secs, 1800), localDate, userId: currentUser.id }
            : { seconds: Math.min(secs, 1800), localDate, anonDeviceId }
        );
        if (navigator.sendBeacon) {
          const blob = new Blob([payload], { type: "application/json" });
          navigator.sendBeacon("/api/telemetry/session-flush", blob);
        }
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);
    window.addEventListener("beforeunload", handleBeforeUnload);

    return () => {
      clearInterval(localTicker);
      clearInterval(safetyFlushInterval);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("beforeunload", handleBeforeUnload);
      flushAccumulated();
    };
  }, []);

  return null; // Renderless tracking component
}
