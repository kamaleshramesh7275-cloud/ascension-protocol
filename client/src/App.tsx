import { Switch, Route, Redirect, useLocation } from "wouter";
import { queryClient, persisterOptions } from "./lib/queryClient";
import { useQuery } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { Activity, RefreshCw, Terminal, ArrowLeft } from "lucide-react";
import { audioEngine } from "@/lib/audio-engine";
import { TacticalCommandPalette } from "@/components/tactical-command-palette";
import { FocusFloatingButton } from "@/components/focus-floating-button";
import { NotificationCenter } from "@/components/notification-center";
import { MobileBottomNav } from "@/components/mobile-bottom-nav";
import { AppSidebar } from "@/components/app-sidebar";
import { SidebarProvider, SidebarTrigger } from "@/components/ui/sidebar";
import { AuthProvider, useAuth } from "@/hooks/use-auth";
import { ThemeProvider } from "@/hooks/use-theme";
import { ThemeToggle } from "@/components/theme-toggle";
import { useToast } from "@/hooks/use-toast";
import { AppTour } from "@/components/AppTour";
import { User } from "@shared/schema";
import { AnimationProvider, useAnimations } from "@/context/animation-context";
import { useState, useEffect } from "react";
import { TelemetryTracker } from "@/components/telemetry-tracker";
import { Seo } from "@/components/seo";
import { WorkoutProvider } from "@/context/workout-context";
import { NetworkStatus } from "@/components/network-status";
import { useSwUpdate } from "@/hooks/use-sw-update";
import { Button } from "@/components/ui/button";
import { motion, AnimatePresence } from "framer-motion";
import { Capacitor } from "@capacitor/core";
import { InAppUpdater } from "@/components/in-app-updater";
import { StatusBar, Style } from "@capacitor/status-bar";
import { App as CapApp } from "@capacitor/app";
import { AdminErrorBoundary } from "@/components/admin-error-boundary";

function NativeAppBridge() {
  const [location, setLocation] = useLocation();

  useEffect(() => {
    if (!Capacitor.isNativePlatform()) return;

    // Set dark OLED status bar matching the app palette
    try {
      StatusBar.setStyle({ style: Style.Dark });
      StatusBar.setBackgroundColor({ color: "#020617" });
    } catch (e) {
      console.warn("[NativeBridge] StatusBar error:", e);
    }

    // Android hardware back button handler
    let backListener: any;
    try {
      backListener = CapApp.addListener("backButton", ({ canGoBack }) => {
        if (location === "/" || location === "/mission-command" || location === "/dashboard") {
          CapApp.exitApp();
        } else if (canGoBack || window.history.length > 1) {
          window.history.back();
        } else {
          setLocation("/mission-command");
        }
      });
    } catch (e) {
      console.warn("[NativeBridge] BackButton error:", e);
    }

    return () => {
      if (backListener?.remove) backListener.remove();
    };
  }, [location, setLocation]);

  return null;
}

// Service worker is now registered by vite-plugin-pwa (via use-sw-update hook)

const withSeo = (Component: React.ComponentType<any>, seoProps: { title: string; description?: string; url?: string }) => {
  return (props: any) => (
    <>
      <Seo {...seoProps} />
      <Component {...props} />
    </>
  );
};

import NotFound from "@/pages/not-found";
import AuthPage from "@/pages/auth";
import OnboardingPage from "@/pages/onboarding";
import Dashboard from "@/pages/dashboard";
import QuestsPage from "@/pages/quests";
import StatsPage from "@/pages/stats";
import ProfilePage from "@/pages/profile";
import LibraryPage from "@/pages/library";
import ContentDetailPage from "@/pages/content-detail";
// import GuildsPage from "@/pages/guilds";
import PartnersPage from "@/pages/partners";
import GlobalChatPage from "@/pages/global-chat";
import SessionPage from "@/pages/session";
import AdminDashboard from "@/pages/admin/dashboard";
import AccountSelection from "@/pages/account-selection";
import Register from "@/pages/register";
import Login from "@/pages/login";
import FocusSanctum from "@/pages/focus";
import StorePage from "@/pages/store";
import RoadmapPage from "@/pages/roadmap";
import PaymentRedirect from "@/pages/pay-redirect";
import { FeatureLockOverlay } from "@/components/premium/feature-lock-overlay";
import ReferralRedirect from "@/pages/referral-redirect";
import ContactPage from "@/pages/contact";
import WorkoutPage from "@/pages/workout";
import GangsPage from "@/pages/gangs";
import BriefingRoom from "@/pages/briefing-room";
import MissionCommand from "@/pages/mission-command";
import AirGapFocus from "@/pages/air-gap-focus";
import EveningDebrief from "@/pages/evening-debrief";
import SquadPactPage from "@/pages/squad-pact";
import CommitmentContractPage from "@/pages/commitment-contract";
import PerformanceCourtPage from "@/pages/performance-court";
import PublicCommitmentsPage from "@/pages/public-commitments";
import HallOfAscensionPage from "@/pages/hall-of-ascension";
import CovenantViewPage from "@/pages/covenant-view";
import AchievementsPage from "@/pages/achievements";
import PrivacyPolicyPage from "@/pages/privacy";
import TermsOfServicePage from "@/pages/terms";
import DownloadPage from "@/pages/download";
import AboutPage from "@/pages/about";

function TierWatcher() {
  const { user } = useAuth();
  const { data: backendUser } = useQuery<User>({
    queryKey: ["/api/user"],
    enabled: !!user
  });
  const { showTierUpgrade } = useAnimations();
  const [prevTier, setPrevTier] = useState<string | null>(null);

  useEffect(() => {
    if (backendUser?.tier) {
      if (prevTier && prevTier !== backendUser.tier) {
        showTierUpgrade(backendUser.tier);
      }
      setPrevTier(backendUser.tier);
    }
  }, [backendUser?.tier, prevTier, showTierUpgrade]);

  return null;
}

function NotificationWatcher() {
  const { user } = useAuth();
  const [lastNotificationId, setLastNotificationId] = useState<string | null>(null);
  const { toast } = useToast();

  const { data: notifications = [] } = useQuery<any[]>({
    queryKey: ["/api/notifications"],
    enabled: !!user,
    refetchInterval: 3600000, // Reduced to 60m (rely on Push Notifications)
    staleTime: 3600000,
  });

  useEffect(() => {
    if (!notifications) return;

    // Get unread notifications
    const unreadNotifications = notifications.filter((n: any) => !n.read);
    
    // Web Badging API for unread notifications
    if ('setAppBadge' in navigator) {
      if (unreadNotifications.length > 0) {
        navigator.setAppBadge(unreadNotifications.length).catch(console.error);
      } else {
        navigator.clearAppBadge().catch(console.error);
      }
    }

    if (unreadNotifications.length === 0) return;

    // Get the most recent notification
    const latestNotification = unreadNotifications[0];

    // Only show toast if this is a new notification we haven't seen before
    if (lastNotificationId && latestNotification.id === lastNotificationId) return;

    // Update last seen notification
    setLastNotificationId(latestNotification.id);

    // Don't show toast on initial load (when lastNotificationId is null)
    if (lastNotificationId === null) return;

    // Show toast for new notification
    const isPartnerRequest = latestNotification.type === "partner_request";
    toast({
      title: latestNotification.title,
      description: latestNotification.message,
      variant: isPartnerRequest ? "default" : "default",
      duration: 5000,
    });
  }, [notifications, lastNotificationId, toast]);

  return null;
}
function ServerStorefrontBypass({ to }: { to?: string }) {
  useEffect(() => {
    const dest = to || (window.location.pathname + window.location.search);
    const url = dest.includes("?") ? `${dest}&_r=1` : `${dest}?_r=1`;
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.getRegistrations().then((regs) => {
        Promise.all(regs.map((r) => r.update().catch(() => {}))).finally(() => {
          window.location.replace(url);
        });
      });
    } else {
      window.location.replace(url);
    }
  }, [to]);
  return null;
}

function ProtectedRoute({ component: Component }: { component: React.ComponentType }) {
  const { user, loading: authLoading } = useAuth();
  const { data: backendUser, isLoading: userLoading } = useQuery<User>({
    queryKey: ["/api/user"],
    enabled: !!user
  });

  // We rely on authLoading for the initial session check.
  // userLoading (background fetch) should NOT block the UI, as we have the user from useAuth.
  if (authLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <Redirect to="/" />;
  }

  // Check onboarding status
  const onboardingCompleted = backendUser?.onboardingCompleted;

  // Only enforce onboarding for guests. Registered users should have completed it.
  // If a registered user has onboardingCompleted=false, it's likely a data glitch, so we let them through.
  if (user.isAnonymous && onboardingCompleted === false && window.location.pathname !== "/onboarding") {
    return <Redirect to="/onboarding" />;
  }

  if (onboardingCompleted && window.location.pathname === "/onboarding") {
    return <Redirect to="/dashboard" />;
  }

  // If user is registered (not anonymous) and on onboarding page, redirect to dashboard
  if (!user.isAnonymous && window.location.pathname === "/onboarding") {
    return <Redirect to="/dashboard" />;
  }

  // Check for expired trial (Nuclear Option)
  const isExpired = user && !user.isPremium && !user.isTrial;
  const isNewRegistration = sessionStorage.getItem("isNewRegistration") === "true";
  const hasSeenOverlay = sessionStorage.getItem("hasSeenPaywallOverlay") === "true";

  if (isExpired) {
    if (window.location.pathname === "/pay-redirect") {
      return <Component />;
    }

    // Only show overlay if: user is not new AND hasn't seen it yet this session
    if (!isNewRegistration && !hasSeenOverlay) {
      return (
        <div className="relative w-full h-full">
          <Component />
          <FeatureLockOverlay />
        </div>
      );
    }
  }

  return <Component />;
}

export function isMobilePhoneBrowser(): boolean {
  if (typeof window === "undefined") return false;
  // If running inside Capacitor native Android/iOS shell, it is the NATIVE APP, not mobile web!
  if (Capacitor.isNativePlatform()) return false;

  // Bypass if explicitly requested via query parameter (?web=1 or ?desktop=1) for testing
  if (window.location.search.includes("web=1") || window.location.search.includes("desktop=1")) {
    return false;
  }

  const ua = (navigator.userAgent || navigator.vendor || (window as any).opera || "").toLowerCase();
  const isMobileUA = /android|webos|iphone|ipad|ipod|blackberry|iemobile|opera mini|mobile|crios|samsungbrowser/i.test(ua);
  const isMobileScreen = window.innerWidth <= 800 && ('ontouchstart' in window || navigator.maxTouchPoints > 0);

  return isMobileUA || isMobileScreen;
}

function Router() {
  const { user, loading: authLoading } = useAuth();
  const { data: backendUser, isLoading: userLoading } = useQuery<User>({
    queryKey: ["/api/user"],
    enabled: !!user
  });

  // Website-Only Direct Admin Route (ascensions.in/admin)
  // Accessible on desktop & mobile web browsers when directly navigating to /admin,
  // never inside the native Capacitor/mobile app wrapper.
  const rawPath = window.location.pathname.replace(/\/+$/, "") || "/";
  const isAdminRoute = !Capacitor.isNativePlatform() && (rawPath === "/admin" || rawPath.startsWith("/admin/"));

  if (isAdminRoute) {
    return (
      <AdminErrorBoundary>
        <Switch>
          <Route path="/admin" component={withSeo(AdminDashboard, { title: "Admin Control", url: "/admin" })} />
          <Route path="/admin/:rest*">{() => <AdminDashboard />}</Route>
        </Switch>
      </AdminErrorBoundary>
    );
  }

  // Mobile Phone Web Browser:
  // When opened on a phone web browser (NOT inside the native app), ONLY show the download button for the app!
  // All core features, login, briefing room, and missions run exclusively inside the native mobile app.
  if (isMobilePhoneBrowser()) {
    return (
      <Switch>
        <Route path="/templates">{() => <ServerStorefrontBypass to="/templates" />}</Route>
        <Route path="/template">{() => <ServerStorefrontBypass to="/templates" />}</Route>
        <Route path="/kits">{() => <ServerStorefrontBypass to="/kits" />}</Route>
        <Route path="/product/:rest*">{() => <ServerStorefrontBypass />}</Route>
        <Route path="/privacy" component={withSeo(PrivacyPolicyPage, { title: "Privacy Policy", url: "/privacy" })} />
        <Route path="/terms" component={withSeo(TermsOfServicePage, { title: "Terms of Service", url: "/terms" })} />
        <Route path="/about" component={withSeo(AboutPage, { title: "About Ascension Protocol", url: "/about" })} />
        <Route path="/download" component={withSeo(DownloadPage, { title: "Download Android App", url: "/download" })} />
        {/* All other routes on phone web browser display DownloadPage directly */}
        <Route component={withSeo(DownloadPage, { title: "Download Ascension Protocol Mobile App", url: "/download" })} />
      </Switch>
    );
  }

  // Remove blocking check for userLoading


  // Authenticated Routes
  console.log("[Debug] Router state:", { authLoading, userLoading, user: !!user, pathname: window.location.pathname });

  if (!authLoading && user) {
    const onboardingCompleted = backendUser?.onboardingCompleted;

    return (
      <Switch>
        <Route path="/templates">{() => <ServerStorefrontBypass to="/templates" />}</Route>
        <Route path="/template">{() => <ServerStorefrontBypass to="/templates" />}</Route>
        <Route path="/kits">{() => <ServerStorefrontBypass to="/kits" />}</Route>
        <Route path="/product/:rest*">{() => <ServerStorefrontBypass />}</Route>
        <Route path="/" >
          {() => {
            if (backendUser?.onboardingCompleted === false) {
              return <Redirect to="/briefing-room" />;
            }
            return <Redirect to="/mission-command" />;
          }}
        </Route>

        <Route path="/account-selection" component={withSeo(AccountSelection, { title: "Choose Account Type", url: "/account-selection" })} />
        <Route path="/register" component={withSeo(Register, { title: "Register", url: "/register" })} />
        <Route path="/login" component={withSeo(Login, { title: "Login", url: "/login" })} />

        {/* 4 Pillars Execution Protocol Routes */}
        <Route path="/briefing-room" component={() => <ProtectedRoute component={withSeo(BriefingRoom, { title: "The Briefing Room" })} />} />
        <Route path="/mission-command" component={() => <ProtectedRoute component={withSeo(MissionCommand, { title: "Mission Command Center" })} />} />
        <Route path="/air-gap-focus" component={() => <ProtectedRoute component={withSeo(AirGapFocus, { title: "Air-Gap Protocol" })} />} />
        <Route path="/evening-debrief" component={() => <ProtectedRoute component={withSeo(EveningDebrief, { title: "The Evening Debrief" })} />} />
        <Route path="/squad-pact" component={() => <ProtectedRoute component={withSeo(SquadPactPage, { title: "Squad Pact Pool" })} />} />
        <Route path="/commitment-contract" component={() => <ProtectedRoute component={withSeo(CommitmentContractPage, { title: "Weekly Commitment Contract" })} />} />
        <Route path="/performance-court" component={() => <ProtectedRoute component={withSeo(PerformanceCourtPage, { title: "Performance Court" })} />} />
        <Route path="/public-commitments" component={() => <ProtectedRoute component={withSeo(PublicCommitmentsPage, { title: "Public Commitment Wall" })} />} />
        <Route path="/hall-of-ascension" component={() => <ProtectedRoute component={withSeo(HallOfAscensionPage, { title: "Hall of Ascension & Wall of Consequence" })} />} />
        <Route path="/achievements" component={() => <ProtectedRoute component={withSeo(AchievementsPage, { title: "Trophy & Milestone Cabinet" })} />} />

        {/* Core & Legacy Compatible Routes */}
        <Route path="/onboarding" component={() => <ProtectedRoute component={withSeo(BriefingRoom, { title: "The Briefing Room" })} />} />
        <Route path="/dashboard" component={() => <ProtectedRoute component={withSeo(MissionCommand, { title: "Mission Command Center" })} />} />
        <Route path="/legacy-dashboard" component={() => <ProtectedRoute component={withSeo(Dashboard, { title: "Dashboard" })} />} />
        <Route path="/quests" component={() => <ProtectedRoute component={withSeo(QuestsPage, { title: "Quests" })} />} />
        <Route path="/roadmap" component={() => <ProtectedRoute component={withSeo(RoadmapPage, { title: "Roadmap" })} />} />
        <Route path="/workout" component={() => <ProtectedRoute component={withSeo(WorkoutPage, { title: "Workout Tracker" })} />} />
        <Route path="/focus" component={() => <ProtectedRoute component={withSeo(AirGapFocus, { title: "Air-Gap Focus" })} />} />
        <Route path="/stats" component={() => <ProtectedRoute component={withSeo(StatsPage, { title: "Stats" })} />} />
        <Route path="/profile/:id" component={() => <ProtectedRoute component={withSeo(ProfilePage, { title: "Profile" })} />} />
        <Route path="/profile" component={() => <ProtectedRoute component={withSeo(ProfilePage, { title: "Profile" })} />} />
        <Route path="/library" component={() => <ProtectedRoute component={withSeo(LibraryPage, { title: "Library" })} />} />
        <Route path="/library/:id" component={() => <ProtectedRoute component={withSeo(ContentDetailPage, { title: "Library Content" })} />} />
        <Route path="/partners" component={() => <ProtectedRoute component={withSeo(PartnersPage, { title: "Partners", url: "/partners" })} />} />
        <Route path="/global-chat" component={() => <ProtectedRoute component={withSeo(GlobalChatPage, { title: "Global Chat" })} />} />
        <Route path="/store" component={() => <ProtectedRoute component={withSeo(StorePage, { title: "Store" })} />} />
        <Route path="/gangs" component={() => <ProtectedRoute component={withSeo(GangsPage, { title: "Gangs" })} />} />
        <Route path="/about" component={withSeo(AboutPage, { title: "About", description: "The Real-Life Leveling System & Philosophy", url: "/about" })} />
        <Route path="/download" component={withSeo(DownloadPage, { title: "Mobile App Download", description: "Install Ascension Protocol on iOS, Android, and Desktop", url: "/download" })} />
        <Route path="/contact" component={withSeo(ContactPage, { title: "Contact & Support", description: "Ascension Protocol Support Desk & Inquiries", url: "/contact" })} />
        <Route path="/pay-redirect" component={PaymentRedirect} />
        <Route path="/ref/:code" component={ReferralRedirect} />
        <Route path="/session/:id" component={() => <ProtectedRoute component={withSeo(SessionPage, { title: "Session" })} />} />
        <Route path="/covenant/:code" component={withSeo(CovenantViewPage, { title: "Bilateral Peer Covenant" })} />
        <Route path="/admin/dashboard" component={withSeo(AdminDashboard, { title: "Admin Control" })} />
        <Route path="/privacy" component={withSeo(PrivacyPolicyPage, { title: "Privacy Policy", description: "Ascension Protocol Privacy Policy & User Data Protocol", url: "/privacy" })} />
        <Route path="/terms" component={withSeo(TermsOfServicePage, { title: "Terms of Service", description: "Ascension Protocol Terms of Service & Operator Compliance Charter", url: "/terms" })} />
        <Route component={withSeo(NotFound, { title: "404 Not Found" })} />
      </Switch>
    );
  }

  // Unauthenticated Routes
  return (
    <Switch>
      <Route path="/" component={withSeo(AuthPage, { title: "Level Up Your Life", url: "/" })} />
      <Route path="/about" component={withSeo(AboutPage, { title: "About", description: "The Real-Life Leveling System & Philosophy", url: "/about" })} />
      <Route path="/download" component={withSeo(DownloadPage, { title: "Mobile App Download", description: "Install Ascension Protocol on iOS, Android, and Desktop", url: "/download" })} />
      <Route path="/contact" component={withSeo(ContactPage, { title: "Contact & Support", description: "Ascension Protocol Support Desk & Inquiries", url: "/contact" })} />
      <Route path="/account-selection" component={withSeo(AccountSelection, { title: "Choose Account Type", url: "/account-selection" })} />
      <Route path="/register" component={withSeo(Register, { title: "Register", url: "/register" })} />
      <Route path="/login" component={withSeo(Login, { title: "Login", url: "/login" })} />
      <Route path="/ref/:code" component={ReferralRedirect} />
      <Route path="/covenant/:code" component={withSeo(CovenantViewPage, { title: "Bilateral Peer Covenant" })} />
      <Route path="/admin" component={withSeo(AdminDashboard, { title: "Admin Control", url: "/admin" })} />
      <Route path="/admin/dashboard" component={withSeo(AdminDashboard, { title: "Admin Control" })} />
      <Route path="/admin/:rest*">{() => <AdminDashboard />}</Route>
      <Route path="/privacy" component={withSeo(PrivacyPolicyPage, { title: "Privacy Policy", description: "Ascension Protocol Privacy Policy & User Data Protocol", url: "/privacy" })} />
      <Route path="/terms" component={withSeo(TermsOfServicePage, { title: "Terms of Service", description: "Ascension Protocol Terms of Service & Operator Compliance Charter", url: "/terms" })} />

      {/* Server-rendered storefront & kit routes: unregister stale SW and load from server (max 1 reload to prevent loops) */}
      {[
        "/templates",
        "/kits",
        "/kit/:rest*",
        "/neet-kit",
        "/dsa-kit",
        "/focus-reset",
        "/creator-deal-kit",
        "/refund",
      ].map((p) => (
        <Route key={p} path={p}>
          {() => {
            const key = "sw_bust_" + window.location.pathname;
            if (!sessionStorage.getItem(key)) {
              sessionStorage.setItem(key, "1");
              if ("serviceWorker" in navigator) {
                navigator.serviceWorker.getRegistrations().then((regs) => {
                  Promise.all(regs.map((r) => r.unregister())).finally(() => {
                    window.location.replace(window.location.href);
                  });
                });
              } else {
                window.location.replace(window.location.href);
              }
            }
            return (
              <div className="min-h-screen bg-[#050811] text-white flex flex-col items-center justify-center p-6 text-center gap-4">
                <p className="text-slate-300 text-sm">Opening store page...</p>
                <a
                  href={window.location.pathname + window.location.search}
                  onClick={(e) => { e.preventDefault(); window.location.reload(); }}
                  className="px-5 py-2.5 rounded-full bg-sky-400 text-slate-950 font-bold text-sm"
                >
                  Tap to Continue &rarr;
                </a>
              </div>
            );
          }}
        </Route>
      ))}

      {/* Catch-all: Redirect to home */}
      <Route component={() => <Redirect to="/" />} />
    </Switch>
  );
}

// Toast component for service worker updates
function SwUpdateToast() {
  const { needRefresh, applyUpdate, dismissUpdate } = useSwUpdate();

  return (
    <AnimatePresence>
      {needRefresh && (
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: 80, opacity: 0 }}
          transition={{ type: "spring", stiffness: 400, damping: 30 }}
          className="fixed bottom-24 md:bottom-6 left-4 right-4 md:left-auto md:right-6 md:w-[380px] z-[100] bg-card/95 backdrop-blur-xl border border-border rounded-2xl p-4 shadow-2xl"
        >
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0 w-10 h-10 rounded-xl bg-primary/15 flex items-center justify-center">
              <RefreshCw className="w-5 h-5 text-primary" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-foreground">New version available</p>
              <p className="text-xs text-muted-foreground mt-0.5">Refresh to get the latest features</p>
            </div>
            <div className="flex items-center gap-2 flex-shrink-0">
              <Button
                variant="ghost"
                size="sm"
                onClick={dismissUpdate}
                className="text-xs text-muted-foreground hover:text-foreground"
              >
                Later
              </Button>
              <Button
                size="sm"
                onClick={applyUpdate}
                className="text-xs bg-primary hover:bg-primary/90 text-primary-foreground rounded-xl px-4"
              >
                Refresh
              </Button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function AppContent() {
  const { user, loading } = useAuth();
  const [location, setLocation] = useLocation();



  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <div className="animate-spin h-8 w-8 border-4 border-primary border-t-transparent rounded-full mx-auto mb-4" />
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  // Show auth page without sidebar
  if (!user) {
    return <Router />;
  }

  // Wraps authenticated app content with necessary providers
  return (
    <>
      <AppTour />
      {location.startsWith("/admin") || location === "/onboarding" || location === "/briefing-room" || location === "/air-gap-focus" || location === "/privacy" || location === "/terms" || location === "/about" || location === "/download" || location === "/contact" ? (
        <Router />
      ) : (
        <SidebarProvider>
          <div className="flex min-h-screen w-full">
            {/* Desktop Sidebar */}
            <AppSidebar />

            {/* Main Content Area */}
            <main className="flex-1 flex flex-col min-h-screen w-full relative">
              {/* Top Header Bar */}
              <header className="sticky top-0 z-50 flex items-center justify-between px-3 py-2 bg-card/80 backdrop-blur-md border-b border-border">
                {/* Desktop: sidebar trigger | Universal Back | Mobile: app branding */}
                <div className="flex items-center gap-2">
                  <SidebarTrigger className="hidden md:flex mr-1" />

                  {/* Universal Back Button for non-root sub-pages */}
                  {location !== "/mission-command" && location !== "/dashboard" && location !== "/" && (
                    <Button
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        audioEngine.playTactileClick();
                        if (window.history.length > 1) {
                          window.history.back();
                        } else {
                          setLocation("/mission-command");
                        }
                      }}
                      className="h-7 px-2.5 text-xs font-mono font-medium text-zinc-300 hover:text-white hover:bg-white/[0.08] border border-white/10 rounded flex items-center gap-1.5 transition-colors cursor-pointer"
                      title="Navigate Back"
                    >
                      <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                      <span className="hidden sm:inline">BACK</span>
                    </Button>
                  )}

                  {/* Mobile-only branding */}
                  <div className="flex md:hidden items-center gap-2">
                    <div className="w-7 h-7 rounded-lg bg-[#141922] border border-white/10 flex items-center justify-center shadow-md shadow-cyan-500/10">
                      <Activity className="w-4 h-4 text-cyan-400" />
                    </div>
                    <span className="text-base font-bold text-white tracking-tight font-display">
                      Ascension
                    </span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => {
                      const event = new KeyboardEvent("keydown", { key: "k", ctrlKey: true });
                      document.dispatchEvent(event);
                    }}
                    className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-mono rounded-lg border border-border bg-card/60 hover:bg-accent/40 text-muted-foreground hover:text-foreground transition-colors cursor-pointer"
                    title="Tactical Command Palette (Ctrl+K)"
                  >
                    <Terminal className="w-3.5 h-3.5 text-cyan-400" />
                    <span className="hidden md:inline font-bold">CMD</span>
                    <kbd className="px-1 py-0.2 rounded bg-muted text-[10px] text-muted-foreground border border-border">Ctrl+K</kbd>
                  </button>
                  <NotificationCenter />
                  <ThemeToggle />
                </div>
              </header>

              {/* Page Content */}
              <div className="flex-1 overflow-y-auto pb-20 md:pb-4 scrollbar-hide" style={{ paddingBottom: 'max(5rem, calc(5rem + env(safe-area-inset-bottom, 0px)))' }} >
                <AnimatePresence mode="wait">
                  <motion.div
                    key={location}
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    transition={{ duration: 0.2 }}
                    className="min-h-full"
                  >
                    <Router />
                  </motion.div>
                </AnimatePresence>
              </div>

              {/* Floating Focus Button (Desktop) */}
              <div className="hidden md:block">
                <FocusFloatingButton />
              </div>

              {/* Mobile Bottom Nav */}
              <div className="fixed bottom-0 left-0 right-0 z-50 md:hidden">
                <MobileBottomNav />
              </div>
            </main>
          </div>
        </SidebarProvider>
      )}
    </>
  );
}


function App() {
  return (
    <PersistQueryClientProvider client={queryClient} persistOptions={persisterOptions}>
      <AuthProvider>
        <ThemeProvider>
          <TooltipProvider>
            <AnimationProvider>
              <WorkoutProvider>
                <NativeAppBridge />
                <TelemetryTracker />
                <TierWatcher />
                <NotificationWatcher />
                <NetworkStatus />
                <SwUpdateToast />
                <InAppUpdater />
                <TacticalCommandPalette />
                <AppContent />
                <Toaster />
              </WorkoutProvider>
            </AnimationProvider>
          </TooltipProvider>
        </ThemeProvider>
      </AuthProvider>
    </PersistQueryClientProvider>
  );
}

export default App;
