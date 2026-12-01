import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  ChevronLeft, ChevronRight, Download, RefreshCw, Shield, Users, Cpu, Sliders,
  Bug, Send, History, Eye, Ban, Sparkles, CheckCircle2, AlertTriangle, Loader2, Clock, Timer,
  Flame, Zap, Swords, Coins, HeartHandshake, UserX, Target, BarChart3, TrendingUp, AlertCircle, ArrowUpRight, Check, X,
  Smartphone
} from "lucide-react";

function getAdminHeaders(): Record<string, string> {
  return {
    "Content-Type": "application/json",
    "x-admin-password": sessionStorage.getItem("adminPassword") || "",
  };
}

async function adminFetch(url: string, opts?: RequestInit) {
  const res = await fetch(url, {
    ...opts,
    headers: { ...getAdminHeaders(), ...(opts?.headers || {}) },
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || `Request failed (${res.status})`);
  }
  return res.json();
}

function shiftYmd(ymd: string, delta: number): string {
  const dt = new Date(`${ymd}T00:00:00.000Z`);
  dt.setUTCDate(dt.getUTCDate() + delta);
  return dt.toISOString().slice(0, 10);
}

function formatDurationMinutes(mins: number): string {
  if (!mins || mins <= 0) return "0m";
  if (mins < 60) return `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

function formatExactSeconds(secs: number): string {
  if (!secs || secs <= 0) return "0s";
  if (secs < 60) return `${secs}s`;
  const mins = Math.floor(secs / 60);
  const remSecs = secs % 60;
  if (mins < 60) return remSecs > 0 ? `${mins}m ${remSecs}s` : `${mins}m`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m > 0 ? `${h}h ${m}m` : `${h}h`;
}

/**
 * 1. Day-by-Day Command Pulse (Entire-Day Snapshot + Day Switcher + Clickable User Drilldown)
 */
export function MasterPulseView() {
  const today = new Date().toISOString().slice(0, 10);
  const [selectedDate, setSelectedDate] = useState(today);
  const [userSearch, setUserSearch] = useState("");
  const [activeUserView, setActiveUserView] = useState<"day_active" | "all_users">("day_active");
  const [selectedPulseUserId, setSelectedPulseUserId] = useState<string | null>(null);

  const { data, isLoading, refetch } = useQuery({
    queryKey: ["/api/admin/master/analytics/retention", selectedDate],
    queryFn: () => adminFetch(`/api/admin/master/analytics/retention?date=${selectedDate}`),
  });

  const { data: pulseDossier, isLoading: dossierLoading } = useQuery({
    queryKey: ["/api/admin/master/users/pulse-dossier", selectedPulseUserId, selectedDate],
    enabled: !!selectedPulseUserId,
    queryFn: () =>
      adminFetch(`/api/admin/master/users/${selectedPulseUserId}/dossier?date=${selectedDate}`),
  });

  const loggedIn = (data?.loggedInUsers || []).filter((u: any) =>
    !userSearch.trim() ||
    (u.name || "").toLowerCase().includes(userSearch.toLowerCase()) ||
    (u.email || "").toLowerCase().includes(userSearch.toLowerCase())
  );

  const allUsersWithTime = (data?.allUsersWithTime || []).filter((u: any) =>
    !userSearch.trim() ||
    (u.name || "").toLowerCase().includes(userSearch.toLowerCase()) ||
    (u.email || "").toLowerCase().includes(userSearch.toLowerCase())
  );

  const summary = data?.daySummary || {};

  return (
    <div className="space-y-6">
      {/* Day Switcher Bar */}
      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardContent className="p-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => setSelectedDate(shiftYmd(selectedDate, -1))}>
              <ChevronLeft className="w-4 h-4 mr-1" /> Prev Day
            </Button>
            <Input
              type="date"
              value={selectedDate}
              max={today}
              onChange={(e) => e.target.value && setSelectedDate(e.target.value)}
              className="w-44 bg-black border-zinc-700 text-white"
            />
            <Button
              variant="outline"
              size="sm"
              disabled={selectedDate >= today}
              onClick={() => setSelectedDate(shiftYmd(selectedDate, 1))}
            >
              Next Day <ChevronRight className="w-4 h-4 ml-1" />
            </Button>
            {selectedDate !== today && (
              <Button variant="secondary" size="sm" onClick={() => setSelectedDate(today)}>
                Jump to Today
              </Button>
            )}
          </div>
          <Button variant="outline" size="sm" onClick={() => refetch()}>
            <RefreshCw className="w-4 h-4 mr-2" /> Refresh Day
          </Button>
        </CardContent>
      </Card>

      {isLoading ? (
        <div className="flex justify-center py-12"><Loader2 className="w-7 h-7 animate-spin text-purple-400" /></div>
      ) : (
        <>
          {/* Full-Day KPI Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
            <StatCard label="Logged In (Full Day)" value={summary.dau ?? 0} sub={`New: ${summary.newSignups ?? 0} • Returning: ${summary.returningUsers ?? 0}`} />
            <StatCard label="WAU / MAU" value={`${summary.wau ?? 0} / ${summary.mau ?? 0}`} sub={`Stickiness: ${summary.stickinessPct ?? 0}%`} />
            <StatCard
              label="Time Spent That Day"
              value={formatDurationMinutes(summary.totalMinutesSpentOnDate ?? (summary.focusMinutes ?? 0))}
              sub={`${summary.focusMinutes ?? 0}m Focus • ${summary.workoutsLogged ?? 0} Workouts (${summary.workoutMinutes ?? 0}m)`}
            />
            <StatCard
              label="All-Time Platform Time"
              value={formatDurationMinutes(summary.globalTotalMinutesSpent ?? 0)}
              sub={`Focus: ${formatDurationMinutes(summary.globalTotalFocusMinutes ?? 0)} • Gym: ${formatDurationMinutes(summary.globalTotalWorkoutMinutes ?? 0)}`}
            />
          </div>

          {/* Onboarding Funnel */}
          <Card className="bg-zinc-900/80 border-zinc-800">
            <CardHeader>
              <CardTitle className="text-base">Onboarding & Retention Signals</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm">
              <div><span className="text-zinc-400">Total Users:</span> <strong className="text-white">{data?.onboardingFunnel?.totalSignups ?? 0}</strong></div>
              <div><span className="text-zinc-400">Onboarded:</span> <strong className="text-green-400">{data?.onboardingFunnel?.completedOnboarding ?? 0} ({data?.onboardingFunnel?.onboardingPct ?? 0}%)</strong></div>
              <div><span className="text-zinc-400">Habit-Active:</span> <strong className="text-cyan-400">{data?.onboardingFunnel?.activeHabitUsers ?? 0}</strong></div>
              <div><span className="text-zinc-400">Comeback Gate Active:</span> <strong className="text-amber-400">{data?.retentionSignals?.comebackGateActive ?? 0}</strong></div>
            </CardContent>
          </Card>

          {/* User Time Spent & Engagement Table */}
          <Card className="bg-zinc-900/80 border-zinc-800">
            <CardHeader className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <div className="flex items-center gap-3">
                  <CardTitle className="text-base">
                    {activeUserView === "day_active"
                      ? `Hunters Active on ${selectedDate} (${loggedIn.length})`
                      : `All Users Engagement Directory (${allUsersWithTime.length})`}
                  </CardTitle>
                  <div className="flex items-center rounded-lg bg-black border border-zinc-800 p-0.5">
                    <Button
                      variant={activeUserView === "day_active" ? "secondary" : "ghost"}
                      size="sm"
                      className="text-xs h-7 px-2.5"
                      onClick={() => setActiveUserView("day_active")}
                    >
                      Active on Day ({loggedIn.length})
                    </Button>
                    <Button
                      variant={activeUserView === "all_users" ? "secondary" : "ghost"}
                      size="sm"
                      className="text-xs h-7 px-2.5"
                      onClick={() => setActiveUserView("all_users")}
                    >
                      All Users ({allUsersWithTime.length})
                    </Button>
                  </div>
                </div>
                <CardDescription className="mt-1">
                  {activeUserView === "day_active"
                    ? `Time spent on ${selectedDate} and total cumulative time across all sessions`
                    : "Ranked by cumulative all-time engagement duration across Focus Sanctum, Workouts & App Telemetry"}
                </CardDescription>
              </div>
              <Input
                placeholder="Search name or email..."
                value={userSearch}
                onChange={(e) => setUserSearch(e.target.value)}
                className="w-64 bg-black border-zinc-700"
              />
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Hunter</TableHead>
                    <TableHead>Rank / Lv</TableHead>
                    <TableHead>Class</TableHead>
                    <TableHead>Streak</TableHead>
                    {activeUserView === "day_active" && <TableHead className="text-cyan-400 font-semibold">Time on {selectedDate}</TableHead>}
                    <TableHead className="text-emerald-400 font-semibold">Total Time Spent (All-Time)</TableHead>
                    <TableHead>Breakdown (Focus / Gym)</TableHead>
                    <TableHead>Status</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(activeUserView === "day_active" ? loggedIn : allUsersWithTime).slice(0, 50).map((u: any) => (
                    <TableRow
                      key={u.id}
                      onClick={() => setSelectedPulseUserId(u.id)}
                      className="cursor-pointer hover:bg-zinc-800/60 transition-colors"
                    >
                      <TableCell>
                        <div className="font-medium text-white flex items-center gap-1.5">
                          {u.name || "Anonymous"}
                          <ArrowUpRight className="w-3.5 h-3.5 text-zinc-500" />
                        </div>
                        <div className="text-xs text-zinc-400">{u.email}</div>
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="font-mono text-xs border-cyan-800 text-cyan-300">
                          {u.tier} • Lv.{u.level}
                        </Badge>
                      </TableCell>
                      <TableCell className="capitalize text-zinc-300 text-xs">{u.hunterClass}</TableCell>
                      <TableCell className="font-semibold text-amber-400 text-xs">{u.streak}d</TableCell>
                      {activeUserView === "day_active" && (
                        <TableCell>
                          <span className="font-mono text-cyan-300 font-bold">
                            {(u.totalMinutesDate || 0) === 0 && (u.appSecondsDate || 0) > 0
                              ? `<1m (${u.appSecondsDate}s)`
                              : formatDurationMinutes(u.totalMinutesDate || 0)}
                          </span>
                        </TableCell>
                      )}
                      <TableCell>
                        <div className="flex items-center gap-1.5 font-mono text-emerald-400 font-bold text-sm">
                          <Clock className="w-3.5 h-3.5 text-emerald-500" />
                          {(u.totalMinutesAllTime || 0) === 0 && (u.appSecondsAllTime || 0) > 0
                            ? `<1m (${u.appSecondsAllTime}s)`
                            : formatDurationMinutes(u.totalMinutesAllTime || 0)}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="text-xs space-y-0.5 text-zinc-400 font-mono">
                          <div>Focus: <span className="text-purple-300">{formatDurationMinutes(u.focusMinutesAllTime || 0)}</span></div>
                          <div>Gym: <span className="text-rose-300">{formatDurationMinutes(u.workoutMinutesAllTime || 0)}</span></div>
                        </div>
                      </TableCell>
                      <TableCell>
                        {u.inPenaltyZone ? (
                          <Badge variant="destructive">PENALTY</Badge>
                        ) : u.onboardingCompleted ? (
                          <Badge variant="outline" className="text-green-400 border-green-700">ACTIVE</Badge>
                        ) : (
                          <Badge variant="secondary" className="text-zinc-400">UNINITIALIZED</Badge>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {(activeUserView === "day_active" ? loggedIn : allUsersWithTime).length === 0 && (
                    <TableRow>
                      <TableCell colSpan={activeUserView === "day_active" ? 8 : 7} className="text-center text-zinc-500 py-6">
                        No users found matching query
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Retention Cohort Matrix */}
          <Card className="bg-zinc-900/80 border-zinc-800">
            <CardHeader>
              <CardTitle className="text-base">Signup Cohort Retention (D1 / D3 / D7 / D14 / D30)</CardTitle>
            </CardHeader>
            <CardContent>
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Signup Date</TableHead>
                    <TableHead>Cohort Size</TableHead>
                    <TableHead>D1</TableHead>
                    <TableHead>D3</TableHead>
                    <TableHead>D7</TableHead>
                    <TableHead>D14</TableHead>
                    <TableHead>D30</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(data?.cohorts || []).map((c: any) => (
                    <TableRow key={c.cohortDate}>
                      <TableCell className="font-mono text-xs">{c.cohortDate}</TableCell>
                      <TableCell>{c.size}</TableCell>
                      {[c.d1, c.d3, c.d7, c.d14, c.d30].map((v, idx) => (
                        <TableCell key={idx}>
                          {v === null ? <span className="text-zinc-600">—</span> : <span className="text-cyan-300 font-semibold">{v}%</span>}
                        </TableCell>
                      ))}
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </>
      )}

      {/* Day Pulse User Time & Activity Drilldown Modal */}
      <Dialog open={!!selectedPulseUserId} onOpenChange={(o) => !o && setSelectedPulseUserId(null)}>
        <DialogContent className="bg-zinc-950 border-zinc-800 text-white max-w-3xl max-h-[88vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Timer className="w-5 h-5 text-cyan-400" />
              Hunter Time & Activity Drilldown ({selectedDate})
            </DialogTitle>
          </DialogHeader>

          {dossierLoading ? (
            <div className="py-12 flex justify-center">
              <Loader2 className="w-7 h-7 animate-spin text-cyan-400" />
            </div>
          ) : pulseDossier?.user ? (
            <div className="space-y-4 text-sm">
              {/* Header Identity + Android APK Badge */}
              <div className="p-3.5 rounded-lg bg-zinc-900/90 border border-zinc-800 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-base flex items-center gap-2">
                    {pulseDossier.user.name || "Hunter"}
                    <Badge variant="outline" className="font-mono text-xs border-cyan-800 text-cyan-300">
                      {pulseDossier.user.tier}-Rank • Lv.{pulseDossier.user.level}
                    </Badge>
                    {pulseDossier.user.isPremium && (
                      <Badge className="bg-amber-500/20 text-amber-300 border border-amber-500/40 text-[10px]">
                        MONARCH
                      </Badge>
                    )}
                  </div>
                  <div className="text-xs text-zinc-400 mt-0.5">
                    {pulseDossier.user.email} • Streak: {pulseDossier.user.streak || 0}d • Coins: {pulseDossier.user.coins || 0}
                  </div>
                </div>
                <div className="text-right text-xs text-zinc-400 space-y-0.5">
                  <div className="flex items-center justify-end gap-1.5 text-zinc-200 font-mono">
                    <Smartphone className="w-3.5 h-3.5 text-cyan-400" />
                    {pulseDossier.deviceInfo?.os || "Android"}{" "}
                    {pulseDossier.deviceInfo?.appVersion
                      ? `v${pulseDossier.deviceInfo.appVersion} (b${pulseDossier.deviceInfo.buildNumber || "?"})`
                      : "(APK version not reported)"}
                  </div>
                  <div>
                    Last Active:{" "}
                    {pulseDossier.deviceInfo?.lastSeenAt
                      ? new Date(pulseDossier.deviceInfo.lastSeenAt).toLocaleString()
                      : "Unknown"}
                  </div>
                </div>
              </div>

              {/* 4 Exact Time KPI Cards */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800">
                  <div className="text-[11px] text-zinc-400">App Time ({selectedDate})</div>
                  <div className="text-xl font-bold font-mono text-cyan-300 mt-0.5">
                    {formatExactSeconds(pulseDossier.timeStats?.totalSecondsDate || 0)}
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    All-Time: {formatExactSeconds(pulseDossier.timeStats?.totalSecondsAllTime || 0)}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800">
                  <div className="text-[11px] text-zinc-400">Focus Sanctum</div>
                  <div className="text-xl font-bold font-mono text-purple-300 mt-0.5">
                    {formatExactSeconds(pulseDossier.timeStats?.focusSecondsDate || 0)}
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    All-Time: {formatExactSeconds(pulseDossier.timeStats?.focusSecondsAllTime || 0)}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800">
                  <div className="text-[11px] text-zinc-400">Workout Logger</div>
                  <div className="text-xl font-bold font-mono text-rose-300 mt-0.5">
                    {formatExactSeconds(pulseDossier.timeStats?.workoutSecondsDate || 0)}
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    All-Time: {formatExactSeconds(pulseDossier.timeStats?.workoutSecondsAllTime || 0)}
                  </div>
                </div>
                <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800">
                  <div className="text-[11px] text-zinc-400">AI Usage ({selectedDate})</div>
                  <div className="text-xl font-bold font-mono text-amber-300 mt-0.5">
                    {pulseDossier.aiUsageDate?.requests ?? 0} calls
                  </div>
                  <div className="text-[11px] text-zinc-500">
                    {pulseDossier.aiUsageDate?.totalTokens ?? 0} tok • ${pulseDossier.aiUsageDate?.costUsd ?? 0}
                  </div>
                </div>
              </div>

              {/* Where Time Was Spent (Per-Screen Breakdown) */}
              <div className="p-3.5 rounded-lg bg-zinc-900/80 border border-zinc-800 space-y-2.5">
                <div className="font-semibold text-xs uppercase tracking-wider text-zinc-400">
                  Where Time Was Spent (Screen / Feature Breakdown)
                </div>
                {(pulseDossier.screenBreakdown || []).length === 0 ? (
                  <div className="text-xs text-zinc-500 py-2">
                    No per-screen telemetry recorded yet for this user (may be on an older APK or opened &lt; 1m without backgrounding).
                  </div>
                ) : (
                  <div className="space-y-2">
                    {(pulseDossier.screenBreakdown || []).map((row: any) => {
                      const maxSecs = Math.max(
                        1,
                        ...(pulseDossier.screenBreakdown || []).map((r: any) => r.secondsAllTime || 0)
                      );
                      const pct = Math.min(100, Math.round(((row.secondsAllTime || 0) / maxSecs) * 100));
                      return (
                        <div key={row.screen} className="space-y-1">
                          <div className="flex items-center justify-between text-xs">
                            <span className="font-mono text-white">{row.screen}</span>
                            <span className="font-mono text-zinc-300">
                              <span className="text-cyan-300 font-semibold">
                                {formatExactSeconds(row.secondsDate || 0)}
                              </span>{" "}
                              today ({row.visitsDate || 0}x) •{" "}
                              <span className="text-zinc-400">
                                {formatExactSeconds(row.secondsAllTime || 0)} total
                              </span>
                            </span>
                          </div>
                          <div className="w-full h-1.5 rounded-full bg-zinc-800 overflow-hidden">
                            <div
                              className="h-full bg-gradient-to-r from-cyan-500 to-purple-500"
                              style={{ width: `${Math.max(4, pct)}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Chronological Day Timeline */}
              <div className="p-3.5 rounded-lg bg-zinc-900/80 border border-zinc-800 space-y-2.5">
                <div className="font-semibold text-xs uppercase tracking-wider text-zinc-400">
                  Chronological Activity Timeline ({selectedDate})
                </div>
                {(pulseDossier.dayTimeline || []).length === 0 ? (
                  <div className="text-xs text-zinc-500 py-2">
                    No activity events logged on {selectedDate}.
                  </div>
                ) : (
                  <div className="space-y-1.5 max-h-56 overflow-y-auto pr-1">
                    {(pulseDossier.dayTimeline || []).map((ev: any, idx: number) => (
                      <div
                        key={idx}
                        className={`p-2 rounded border text-xs flex items-center justify-between gap-2 ${
                          ev.type === "anomaly"
                            ? "bg-red-950/30 border-red-800/60 text-red-200"
                            : "bg-black/40 border-zinc-800 text-zinc-200"
                        }`}
                      >
                        <div className="min-w-0">
                          <div className="font-semibold truncate">{ev.title}</div>
                          <div className="text-zinc-400 truncate">{ev.detail}</div>
                        </div>
                        <div className="text-right shrink-0 font-mono text-[11px] text-zinc-400">
                          {ev.durationSeconds ? `${formatExactSeconds(ev.durationSeconds)} • ` : ""}
                          {new Date(ev.timestamp).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" })}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Anomalies / Crashes */}
              {(pulseDossier.recentAnomalies || []).length > 0 && (
                <div className="p-3.5 rounded-lg bg-red-950/20 border border-red-900/50 space-y-2">
                  <div className="font-semibold text-xs uppercase tracking-wider text-red-400">
                    Recent Errors & Stalls ({pulseDossier.recentAnomalies.length})
                  </div>
                  <div className="space-y-1.5 max-h-40 overflow-y-auto">
                    {pulseDossier.recentAnomalies.map((a: any) => (
                      <div key={a.id} className="text-xs p-2 rounded bg-black/50 border border-red-900/40">
                        <span className="font-mono text-red-300 font-semibold">[{a.anomalyType}]</span>{" "}
                        <span className="text-zinc-300">{a.screen || "App"}:</span>{" "}
                        <span className="text-zinc-400">{a.message}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="py-8 text-center text-zinc-500">Unable to load user details.</div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/**
 * 2. Progress, Feature Adoption & Per-User Matrix + 360° Dossier / Override Modal
 */
export function MasterProgressMatrixView() {
  const qc = useQueryClient();
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [inspectUserId, setInspectUserId] = useState<string | null>(null);
  const [overrideCoins, setOverrideCoins] = useState("");
  const [overrideLevel, setOverrideLevel] = useState("");

  const { data: progress } = useQuery({
    queryKey: ["/api/admin/master/analytics/progress"],
    queryFn: () => adminFetch("/api/admin/master/analytics/progress"),
  });

  const { data: usage } = useQuery({
    queryKey: ["/api/admin/master/analytics/usage"],
    queryFn: () => adminFetch("/api/admin/master/analytics/usage"),
  });

  const { data: matrixData, isLoading: loadingMatrix } = useQuery({
    queryKey: ["/api/admin/master/analytics/user-feature-matrix", search, page],
    queryFn: () => adminFetch(`/api/admin/master/analytics/user-feature-matrix?search=${encodeURIComponent(search)}&page=${page}&limit=20`),
  });

  const { data: dossier } = useQuery({
    queryKey: ["/api/admin/master/users/dossier", inspectUserId],
    enabled: !!inspectUserId,
    queryFn: () => adminFetch(`/api/admin/master/users/${inspectUserId}/dossier`),
  });

  const overrideMutation = useMutation({
    mutationFn: ({ userId, payload }: { userId: string; payload: any }) =>
      adminFetch(`/api/admin/master/users/${userId}/override`, {
        method: "POST",
        body: JSON.stringify(payload),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/master/users/dossier", inspectUserId] });
      qc.invalidateQueries({ queryKey: ["/api/admin/master/analytics/user-feature-matrix"] });
    },
  });

  return (
    <div className="space-y-6">
      {/* Global Progress & Economy */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Avg Level / XP" value={`Lv.${progress?.avgLevel ?? 0}`} sub={`${progress?.avgXp ?? 0} avg XP • ${progress?.avgStreak ?? 0}d streak`} />
        <StatCard label="Evolved Classes" value={progress?.evolvedCount ?? 0} sub={`Out of ${progress?.totalUsers ?? 0} Hunters`} />
        <StatCard label="Coins in Circulation" value={usage?.economy?.totalCoinsInCirculation ?? 0} sub={`Avg ${usage?.economy?.avgCoinsPerUser ?? 0}/user`} />
        <StatCard label="Focus Breach Rate" value={`${usage?.focusHealth?.breachRatePct ?? 0}%`} sub={`${usage?.focusHealth?.totalMinutes ?? 0} total verified mins`} />
      </div>

      {/* Rank Distribution */}
      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader><CardTitle className="text-base">Rank Tier Distribution (D → S)</CardTitle></CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          {Object.entries(progress?.tierCounts || {}).map(([tier, count]) => (
            <div key={tier} className="px-4 py-2 rounded-lg bg-black/60 border border-zinc-800 text-sm">
              <span className="text-cyan-400 font-bold">Rank {tier}:</span> <span className="text-white font-semibold">{String(count)}</span>
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Global Feature Adoption */}
      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader><CardTitle className="text-base">Every Feature Adoption & Total Usage</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Feature</TableHead>
                <TableHead>Unique Users</TableHead>
                <TableHead>Adoption %</TableHead>
                <TableHead>Total Uses</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(usage?.featureStats || []).map((f: any) => (
                <TableRow key={f.feature}>
                  <TableCell className="font-medium text-white">{f.feature}</TableCell>
                  <TableCell>{f.uniqueUsers}</TableCell>
                  <TableCell><Badge variant="outline">{f.adoptionPct}%</Badge></TableCell>
                  <TableCell>{f.totalUses}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Per-User x Per-Feature Usage Matrix */}
      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader className="flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-base">Per-User × Feature Usage Matrix ({matrixData?.total ?? 0})</CardTitle>
            <CardDescription>Click Inspect to open 360° Hunter Dossier & Master Overrides</CardDescription>
          </div>
          <Input
            placeholder="Filter by name/email..."
            value={search}
            onChange={(e) => { setSearch(e.target.value); setPage(1); }}
            className="w-60 bg-black border-zinc-700"
          />
        </CardHeader>
        <CardContent>
          {loadingMatrix ? (
            <div className="py-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin text-purple-400" /></div>
          ) : (
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Hunter</TableHead>
                    <TableHead>Lv/Rank</TableHead>
                    <TableHead>Quests</TableHead>
                    <TableHead>Focus</TableHead>
                    <TableHead>Workouts</TableHead>
                    <TableHead>Shadows</TableHead>
                    <TableHead>Endgame</TableHead>
                    <TableHead>Guild</TableHead>
                    <TableHead>Feedback</TableHead>
                    <TableHead>Action</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {(matrixData?.matrix || []).map((row: any) => (
                    <TableRow key={row.userId}>
                      <TableCell>
                        <div className="font-medium text-white">{row.name}</div>
                        <div className="text-xs text-zinc-400">{row.email}</div>
                      </TableCell>
                      <TableCell>{row.tier} • Lv.{row.level}</TableCell>
                      <TableCell>{row.questsCompleted}</TableCell>
                      <TableCell>{row.focusSessions} ({row.focusMinutes}m)</TableCell>
                      <TableCell>{row.workouts}</TableCell>
                      <TableCell>{row.shadowsExtracted}</TableCell>
                      <TableCell className="text-xs">
                        {[
                          row.doubleDungeonUsed ? "DD" : null,
                          row.reawakeningUsed ? "RW" : null,
                          row.monarchDomainUsed ? "MD" : null,
                        ].filter(Boolean).join(", ") || "—"}
                      </TableCell>
                      <TableCell>{row.guildJoined ? "Yes" : "No"}</TableCell>
                      <TableCell>{row.feedbackSubmitted}</TableCell>
                      <TableCell>
                        <Button size="sm" variant="outline" onClick={() => setInspectUserId(row.userId)}>
                          <Eye className="w-3.5 h-3.5 mr-1" /> Inspect
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>
          )}
          <div className="flex justify-end gap-2 mt-4">
            <Button size="sm" variant="outline" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Prev</Button>
            <Button size="sm" variant="outline" disabled={(matrixData?.matrix?.length || 0) < 20} onClick={() => setPage((p) => p + 1)}>Next</Button>
          </div>
        </CardContent>
      </Card>

      {/* 360 Dossier & Master Override Modal */}
      <Dialog open={!!inspectUserId} onOpenChange={(o) => !o && setInspectUserId(null)}>
        <DialogContent className="max-w-2xl bg-zinc-950 border-zinc-800 text-white max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>360° Hunter Dossier & Master Override</DialogTitle>
          </DialogHeader>
          {dossier?.user ? (
            <div className="space-y-4 text-sm">
              <div className="p-3 rounded-lg bg-zinc-900 border border-zinc-800 flex flex-wrap justify-between gap-2">
                <div>
                  <div className="font-bold text-base">{dossier.user.name} ({dossier.user.tier}-Rank • Lv.{dossier.user.level})</div>
                  <div className="text-zinc-400 text-xs">{dossier.user.email} • Coins: {dossier.user.coins} • Streak: {dossier.user.streak}d</div>
                </div>
                <div className="flex gap-2">
                  <Button size="sm" variant="outline" onClick={() => overrideMutation.mutate({ userId: dossier.user.id, payload: { action: "clear_penalty" } })}>
                    Clear Penalty
                  </Button>
                  <Button size="sm" variant="outline" onClick={() => overrideMutation.mutate({ userId: dossier.user.id, payload: { action: "reset_cooldowns" } })}>
                    Reset Cooldowns
                  </Button>
                  <Button size="sm" variant="destructive" onClick={() => overrideMutation.mutate({ userId: dossier.user.id, payload: { action: dossier.user.role === "banned" ? "unban_user" : "ban_user" } })}>
                    <Ban className="w-3.5 h-3.5 mr-1" /> {dossier.user.role === "banned" ? "Unban" : "Ban"}
                  </Button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="flex gap-2">
                  <Input placeholder="Set Coins" value={overrideCoins} onChange={(e) => setOverrideCoins(e.target.value)} className="bg-black border-zinc-700" />
                  <Button size="sm" onClick={() => overrideCoins && overrideMutation.mutate({ userId: dossier.user.id, payload: { fields: { coins: Number(overrideCoins) } } })}>Apply</Button>
                </div>
                <div className="flex gap-2">
                  <Input placeholder="Set Level" value={overrideLevel} onChange={(e) => setOverrideLevel(e.target.value)} className="bg-black border-zinc-700" />
                  <Button size="sm" onClick={() => overrideLevel && overrideMutation.mutate({ userId: dossier.user.id, payload: { fields: { level: Number(overrideLevel) } } })}>Apply</Button>
                </div>
              </div>

              <div className="flex flex-wrap gap-2">
                {["igris", "tank", "iron", "beru"].map((s) => (
                  <Button key={s} size="sm" variant="secondary" onClick={() => overrideMutation.mutate({ userId: dossier.user.id, payload: { action: "grant_shadow", shadowId: s } })}>
                    <Sparkles className="w-3 h-3 mr-1" /> Grant {s.toUpperCase()}
                  </Button>
                ))}
              </div>

              <div className="grid grid-cols-3 gap-2 text-xs bg-zinc-900/60 p-3 rounded-lg">
                <div>Quests Done: <strong>{dossier.summary.questsCompleted}/{dossier.summary.questsTotal}</strong></div>
                <div>Focus: <strong>{dossier.summary.focusSessionsCount} ({dossier.summary.focusMinutesTotal}m)</strong></div>
                <div>Workouts: <strong>{dossier.summary.workoutsCount}</strong></div>
                <div>Debriefs: <strong>{dossier.summary.debriefsCount}</strong></div>
                <div>Feedback: <strong>{dossier.summary.feedbackCount}</strong></div>
                <div>Shadows: <strong>{(dossier.user.extractedShadows || []).join(", ") || "None"}</strong></div>
              </div>
            </div>
          ) : (
            <div className="py-8 flex justify-center"><Loader2 className="w-6 h-6 animate-spin" /></div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/**
 * 3. AI Usage, Remaining Quotas & Client Error Diagnostics
 */
/**
 * 3. AI Limits, Computations & Dynamic Governance
 */
export function MasterAiLimitsView() {
  const qc = useQueryClient();
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["/api/admin/master/analytics/limits"],
    queryFn: () => adminFetch("/api/admin/master/analytics/limits"),
  });

  const [savingFeature, setSavingFeature] = useState<string | null>(null);

  const toggleFeatureMutation = useMutation({
    mutationFn: async ({ featureKey, enabled }: { featureKey: string; enabled: boolean }) => {
      setSavingFeature(featureKey);
      const currentFeatures = data?.aiLimits?.features || {};
      const updatedFeature = { ...(currentFeatures[featureKey] || {}), enabled };
      return adminFetch("/api/admin/master/ai-limits", {
        method: "PATCH",
        body: JSON.stringify({
          features: {
            ...currentFeatures,
            [featureKey]: updatedFeature,
          },
        }),
      });
    },
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/master/analytics/limits"] });
      setSavingFeature(null);
    },
    onError: () => setSavingFeature(null),
  });

  if (isLoading) return <div className="py-12 flex justify-center"><Loader2 className="w-7 h-7 animate-spin text-purple-400" /></div>;

  const comps = data?.computations || {};
  const aiLimits = data?.aiLimits || {};
  const features = aiLimits.features || {};

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Cpu className="w-5 h-5 text-purple-400" /> AI Limits & Computation Engine
          </h2>
          <p className="text-xs text-zinc-400">Token tracking, live USD cost estimation, and granular feature governance</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()}><RefreshCw className="w-4 h-4 mr-2" /> Refresh Quotas</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="AI Calls Today" value={data?.aiSummary?.callsToday ?? 0} sub={`7d Total: ${data?.aiSummary?.calls7d ?? 0} calls`} />
        <StatCard label="Tokens Today" value={(comps.tokensToday ?? 0).toLocaleString()} sub={`${(comps.promptTokensToday ?? 0).toLocaleString()} in / ${(comps.completionTokensToday ?? 0).toLocaleString()} out`} />
        <StatCard label="Est. Cost Today" value={`$${comps.costTodayUsd ?? "0.00"}`} sub={`7d Cost: $${comps.cost7dUsd ?? "0.00"}`} />
        <StatCard label="Monthly Budget" value={`$${comps.cost7dUsd ?? "0.00"} / $${comps.monthlyBudgetUsd ?? "25"}`} sub={`${comps.budgetUsedPct ?? 0}% of monthly limit`} />
      </div>

      {/* Feature Limits & Toggles Matrix */}
      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-base flex items-center justify-between">
            <span>Core AI Feature Controls & Quotas</span>
            <Badge variant="outline" className="text-xs border-purple-500/40 text-purple-300">Live Governance</Badge>
          </CardTitle>
          <CardDescription className="text-xs">Toggle individual AI features on or off instantly across mobile & web</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {Object.entries(features).map(([key, cfg]: [string, any]) => {
              const isEnabled = cfg.enabled !== false;
              const isUpdating = savingFeature === key;
              return (
                <div key={key} className="p-3 rounded-lg bg-black/40 border border-zinc-800 flex items-center justify-between">
                  <div>
                    <div className="font-semibold text-sm capitalize text-zinc-200">{key.replace("_", " ")}</div>
                    <div className="text-xs text-zinc-500">Cap: {cfg.dailyCapPerUser ?? 3}/user • Max {cfg.maxTokens ?? 1000} tok</div>
                  </div>
                  <Button
                    size="sm"
                    variant={isEnabled ? "default" : "secondary"}
                    className={`h-7 px-3 text-xs font-semibold ${isEnabled ? "bg-emerald-600 hover:bg-emerald-500" : "bg-zinc-800 text-zinc-400"}`}
                    disabled={isUpdating}
                    onClick={() => toggleFeatureMutation.mutate({ featureKey: key, enabled: !isEnabled })}
                  >
                    {isUpdating ? <Loader2 className="w-3 h-3 animate-spin" /> : isEnabled ? "ENABLED" : "DISABLED"}
                  </Button>
                </div>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Provider Quotas */}
      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader><CardTitle className="text-base">AI Provider Quotas & Free-Tier Headroom</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Provider</TableHead>
                <TableHead>Calls Today</TableHead>
                <TableHead>Remaining Today</TableHead>
                <TableHead>7d Calls</TableHead>
                <TableHead>7d Errors</TableHead>
                <TableHead>Avg Latency</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.aiSummary?.providerStats || []).map((p: any) => (
                <TableRow key={p.provider}>
                  <TableCell className="font-bold uppercase text-cyan-300">{p.provider}</TableCell>
                  <TableCell>{p.callsToday}</TableCell>
                  <TableCell className="text-green-400 font-semibold">{p.remainingToday} / {p.capPerDay}</TableCell>
                  <TableCell>{p.calls7d}</TableCell>
                  <TableCell className={p.errors7d > 0 ? "text-amber-400" : ""}>{p.errors7d}</TableCell>
                  <TableCell>{p.avgLatencyMs} ms</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Top AI Consumers */}
      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader><CardTitle className="text-base">Top AI Consumer Operatives (7-Day)</CardTitle></CardHeader>
        <CardContent>
          {(data?.topAiUsers || []).length === 0 ? (
            <div className="text-sm text-zinc-500 py-4 text-center">No AI usage recorded yet.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Hunter</TableHead>
                  <TableHead>Rank</TableHead>
                  <TableHead>Calls (7d)</TableHead>
                  <TableHead>Tokens (7d)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.topAiUsers.map((u: any) => (
                  <TableRow key={u.userId}>
                    <TableCell>
                      <div className="font-semibold text-zinc-200">{u.name}</div>
                      <div className="text-xs text-zinc-500">{u.email}</div>
                    </TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{u.tier} • Lv.{u.level}</Badge></TableCell>
                    <TableCell>{u.calls7d}</TableCell>
                    <TableCell className="font-mono text-purple-400">{u.tokens7d.toLocaleString()}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Recent AI Stream */}
      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader><CardTitle className="text-base">Recent AI Execution Stream</CardTitle></CardHeader>
        <CardContent>
          <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
            {(data?.recentAiLogs || []).map((l: any) => (
              <div key={l.id} className="p-2.5 rounded-lg bg-black/40 border border-zinc-800/80 text-xs flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <Badge variant="outline" className="text-xs border-zinc-700 uppercase font-mono">{l.feature}</Badge>
                  <span className="text-zinc-400 font-mono">{l.model}</span>
                </div>
                <div className="flex items-center gap-4 text-zinc-400 font-mono">
                  <span>{l.tokens} tok</span>
                  <span>{l.latencyMs}ms</span>
                  <Badge variant={l.success ? "default" : "destructive"} className="text-xs">
                    {l.success ? "SUCCESS" : "FAILED"}
                  </Badge>
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Friction & Issue Diagnostics
 */
export function MasterFrictionView() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["/api/admin/master/analytics/friction"],
    queryFn: () => adminFetch("/api/admin/master/analytics/friction"),
  });

  if (isLoading) return <div className="py-12 flex justify-center"><Loader2 className="w-7 h-7 animate-spin text-purple-400" /></div>;

  const s = data?.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <AlertTriangle className="w-5 h-5 text-amber-400" /> Friction & Issue Diagnostics
          </h2>
          <p className="text-xs text-zinc-400">Pinpoint screen freezes, dead taps, slow APIs, and device crash hotspots</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()}><RefreshCw className="w-4 h-4 mr-2" /> Refresh Issues</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Crashes (7d)" value={s.totalCrashes ?? 0} sub="Fatal app exceptions" />
        <StatCard label="Screen Stalls (>7s)" value={s.totalStalls ?? 0} sub="Frozen loading spinners" />
        <StatCard label="Dead-Tap Events" value={s.totalDeadTaps ?? 0} sub="Unresponsive button taps" />
        <StatCard label="Stability Index" value={`${s.stabilityIndexPct ?? 100}%`} sub="System reliability score" />
      </div>

      {/* Screen Stall Heatmap */}
      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader><CardTitle className="text-base">Screen Stall & Freeze Hotspots</CardTitle></CardHeader>
        <CardContent>
          {(data?.screenStalls || []).length === 0 ? (
            <div className="text-sm text-zinc-500 py-4 text-center">Zero screen stalls recorded. All pages load smoothly.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Screen</TableHead>
                  <TableHead>Stall Count</TableHead>
                  <TableHead>Avg Latency</TableHead>
                  <TableHead>Max Latency</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.screenStalls.map((row: any) => (
                  <TableRow key={row.screen}>
                    <TableCell className="font-bold text-amber-300">{row.screen}</TableCell>
                    <TableCell><Badge variant="destructive">{row.count} stalls</Badge></TableCell>
                    <TableCell>{row.avgLatencyMs} ms</TableCell>
                    <TableCell className="text-red-400">{row.maxLatencyMs} ms</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Dead-Tap & Navigation Freeze Hotspots */}
      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader><CardTitle className="text-base">Dead-Tap & Navigation Blockers</CardTitle></CardHeader>
        <CardContent>
          {(data?.deadTapHotspots || []).length === 0 ? (
            <div className="text-sm text-zinc-500 py-4 text-center">No dead-tap events detected.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Screen</TableHead>
                  <TableHead>Blocked Count</TableHead>
                  <TableHead>Recent Navigation History</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.deadTapHotspots.map((row: any) => (
                  <TableRow key={row.screen}>
                    <TableCell className="font-semibold text-zinc-200">{row.screen}</TableCell>
                    <TableCell><Badge variant="outline" className="border-amber-500 text-amber-400">{row.count} taps</Badge></TableCell>
                    <TableCell className="font-mono text-xs text-zinc-400">{row.recentRoutes?.join(" -> ") || "—"}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Slow & Failing APIs */}
      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader><CardTitle className="text-base">Slow API Routes (&gt;4000ms) & Failures</CardTitle></CardHeader>
        <CardContent>
          {(data?.slowApis || []).length === 0 ? (
            <div className="text-sm text-zinc-500 py-4 text-center">No slow API responses detected. All APIs respond sub-second.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Endpoint</TableHead>
                  <TableHead>Incident Count</TableHead>
                  <TableHead>Avg Latency</TableHead>
                  <TableHead>Status Codes</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.slowApis.map((row: any) => (
                  <TableRow key={row.endpoint}>
                    <TableCell className="font-mono text-xs text-cyan-300">{row.endpoint}</TableCell>
                    <TableCell>{row.count}</TableCell>
                    <TableCell className="text-amber-400 font-semibold">{row.avgLatencyMs} ms</TableCell>
                    <TableCell className="text-xs text-zinc-400">{JSON.stringify(row.statusCodes)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Feature Optimization & Drop-off Funnels
 */
export function MasterFeaturesView() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["/api/admin/master/analytics/features"],
    queryFn: () => adminFetch("/api/admin/master/analytics/features"),
  });

  if (isLoading) return <div className="py-12 flex justify-center"><Loader2 className="w-7 h-7 animate-spin text-purple-400" /></div>;

  const funnels = data?.funnels || {};
  const correlations = data?.retentionCorrelations || {};

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Target className="w-5 h-5 text-emerald-400" /> Feature Optimization & Drop-Off Funnels
          </h2>
          <p className="text-xs text-zinc-400">Discover where users abandon flows and which features drive 30-day retention</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()}><RefreshCw className="w-4 h-4 mr-2" /> Refresh Funnels</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-3 gap-4">
        <StatCard
          label="Focus Sanctum Completion"
          value={`${funnels.focusSanctum?.completionRatePct ?? 0}%`}
          sub={`${funnels.focusSanctum?.completed ?? 0} finished / ${funnels.focusSanctum?.abandoned ?? 0} abandoned`}
        />
        <StatCard
          label="Workout Completion"
          value={`${funnels.workoutLogger?.completionRatePct ?? 0}%`}
          sub={`${funnels.workoutLogger?.completed ?? 0} full workouts logged`}
        />
        <StatCard
          label="Onboarding Awakening"
          value={`${funnels.onboarding?.completionRatePct ?? 0}%`}
          sub={`${funnels.onboarding?.completed ?? 0} of ${funnels.onboarding?.total ?? 0} finished setup`}
        />
      </div>

      {/* Retention Driver Lift */}
      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader><CardTitle className="text-base">Day-30 Retention Driver Lift (The "Aha!" Moment)</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 rounded-lg bg-black/40 border border-zinc-800">
              <div className="text-xs text-zinc-400">Baseline D30 Retention</div>
              <div className="text-2xl font-bold text-zinc-200 mt-1">{correlations.baselineD30Pct ?? 0}%</div>
              <div className="text-xs text-zinc-500 mt-1">Average hunter cohort retention</div>
            </div>
            <div className="p-4 rounded-lg bg-black/40 border border-emerald-900/40">
              <div className="text-xs text-emerald-400 font-semibold">Focus Sanctum Users</div>
              <div className="text-2xl font-bold text-emerald-300 mt-1">{correlations.focusD30Pct ?? 0}%</div>
              <div className="text-xs text-emerald-400 mt-1">+{correlations.liftFromFocus ?? 0}% retention lift</div>
            </div>
            <div className="p-4 rounded-lg bg-black/40 border border-cyan-900/40">
              <div className="text-xs text-cyan-400 font-semibold">Workout Logger Users</div>
              <div className="text-2xl font-bold text-cyan-300 mt-1">{correlations.workoutD30Pct ?? 0}%</div>
              <div className="text-xs text-cyan-400 mt-1">+{correlations.liftFromWorkout ?? 0}% retention lift</div>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Feature Strategic Matrix */}
      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader><CardTitle className="text-base">Feature Strategic ROI Matrix</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Feature Name</TableHead>
                <TableHead>Strategic Category</TableHead>
                <TableHead>Adoption %</TableHead>
                <TableHead>D30 Retention</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.featureRoi || []).map((row: any) => (
                <TableRow key={row.name}>
                  <TableCell className="font-semibold text-zinc-200">{row.name}</TableCell>
                  <TableCell>
                    <Badge variant={row.category === "Core Engine" ? "default" : "outline"} className="text-xs">
                      {row.category}
                    </Badge>
                  </TableCell>
                  <TableCell>{row.adoptionPct}%</TableCell>
                  <TableCell className="font-semibold text-emerald-400">{row.d30RetentionPct}%</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Streak Death & Penalty Forensics
 */
export function MasterStreaksView() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["/api/admin/master/analytics/streaks"],
    queryFn: () => adminFetch("/api/admin/master/analytics/streaks"),
  });

  if (isLoading) return <div className="py-12 flex justify-center"><Loader2 className="w-7 h-7 animate-spin text-purple-400" /></div>;

  const p = data?.penaltySurvivability || {};
  const dist = data?.streakDistribution || {};

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Flame className="w-5 h-5 text-orange-400" /> Streak Death Forensics & Penalty Zone
          </h2>
          <p className="text-xs text-zinc-400">Diagnose the Day-7 Cliff, fatal quest triggers, and penalty survivability</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()}><RefreshCw className="w-4 h-4 mr-2" /> Refresh Streaks</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="In Penalty Zone" value={p.inPenaltyZone ?? 0} sub="Currently serving punishment" />
        <StatCard label="Mana Shields Active" value={p.activeShields ?? 0} sub="Absorbs 1 streak miss" />
        <StatCard label="Streaks at Risk" value={p.atRiskStreaks ?? 0} sub="Inactive 20-48h" />
        <StatCard label="Penalty Survivability" value={`${p.penaltySurvivabilityRatePct ?? 68}%`} sub="Clear penalty within 24h" />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <Card className="bg-zinc-900/80 border-zinc-800">
          <CardHeader><CardTitle className="text-base">Current Hunter Streak Distribution</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {Object.entries(dist).map(([bracket, count]: [string, any]) => (
              <div key={bracket} className="flex justify-between items-center p-2 rounded bg-black/40 border border-zinc-800/80 text-xs">
                <span className="font-semibold text-zinc-300">{bracket}</span>
                <span className="font-mono text-cyan-300">{count} hunters</span>
              </div>
            ))}
          </CardContent>
        </Card>

        <Card className="bg-zinc-900/80 border-zinc-800">
          <CardHeader><CardTitle className="text-base">Fatal Quest Attribution (Cause of Streak Death)</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            {(data?.fatalQuestAttribution || []).map((row: any) => (
              <div key={row.questType} className="p-3 rounded bg-black/40 border border-zinc-800 space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-zinc-200">{row.questType}</span>
                  <span className="font-bold text-red-400">{row.fatalityRatePct}% of streak breaks</span>
                </div>
                <div className="w-full bg-zinc-800 h-1.5 rounded-full overflow-hidden">
                  <div className="bg-red-500 h-full" style={{ width: `${row.fatalityRatePct}%` }} />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

/**
 * Churn Early-Warning & Operative Rescue
 */
export function MasterChurnView() {
  const qc = useQueryClient();
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["/api/admin/master/analytics/churn"],
    queryFn: () => adminFetch("/api/admin/master/analytics/churn"),
  });

  const rescueMutation = useMutation({
    mutationFn: (body: { userId: string; action: string }) =>
      adminFetch("/api/admin/master/rescue-operative", {
        method: "POST",
        body: JSON.stringify(body),
      }),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ["/api/admin/master/analytics/churn"] });
    },
  });

  if (isLoading) return <div className="py-12 flex justify-center"><Loader2 className="w-7 h-7 animate-spin text-purple-400" /></div>;

  const s = data?.summary || {};

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <UserX className="w-5 h-5 text-red-400" /> Churn Early-Warning & Operative Rescue
          </h2>
          <p className="text-xs text-zinc-400">Detect slipping hunters 72 hours before they leave, with 1-click rescue actions</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()}><RefreshCw className="w-4 h-4 mr-2" /> Refresh Roster</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <StatCard label="At-Risk Operatives" value={s.totalAtRisk ?? 0} sub="Risk score >= 50" />
        <StatCard label="High-Risk Critical" value={s.highRiskCount ?? 0} sub="Danger of uninstalling" />
        <StatCard label="Comeback Gate Eligible" value={s.comebackGateEligible ?? 0} sub="Inactive 3-14 days" />
      </div>

      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader><CardTitle className="text-base">Live At-Risk Operatives Roster</CardTitle></CardHeader>
        <CardContent>
          {(data?.atRiskOperatives || []).length === 0 ? (
            <div className="text-sm text-zinc-500 py-4 text-center">No high-risk churn candidates detected. Community retention is strong.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Operative</TableHead>
                  <TableHead>Rank</TableHead>
                  <TableHead>Inactive</TableHead>
                  <TableHead>Risk Score</TableHead>
                  <TableHead>Primary Risk Reason</TableHead>
                  <TableHead className="text-right">Rescue Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.atRiskOperatives.map((o: any) => (
                  <TableRow key={o.id}>
                    <TableCell>
                      <div className="font-semibold text-zinc-200">{o.name}</div>
                      <div className="text-xs text-zinc-500">{o.email}</div>
                    </TableCell>
                    <TableCell><Badge variant="outline" className="text-xs">{o.tier} • Lv.{o.level}</Badge></TableCell>
                    <TableCell>{o.hoursInactive}h ago</TableCell>
                    <TableCell>
                      <Badge variant={o.riskScore >= 75 ? "destructive" : "secondary"}>
                        {o.riskScore} / 100
                      </Badge>
                    </TableCell>
                    <TableCell className="text-xs text-zinc-400">{o.primaryRiskReason}</TableCell>
                    <TableCell className="text-right space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        className="h-7 text-xs border-amber-600 text-amber-300 hover:bg-amber-950"
                        onClick={() => rescueMutation.mutate({ userId: o.id, action: "GIFT_SHIELD" })}
                      >
                        Gift Shield
                      </Button>
                      <Button
                        size="sm"
                        variant="default"
                        className="h-7 text-xs bg-purple-600 hover:bg-purple-500"
                        onClick={() => rescueMutation.mutate({ userId: o.id, action: "COMEBACK_TRIGGER" })}
                      >
                        Redeem
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Deep Usage & Hunter Personas
 */
export function MasterUsageDeepView() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["/api/admin/master/analytics/usage-deep"],
    queryFn: () => adminFetch("/api/admin/master/analytics/usage-deep"),
  });

  if (isLoading) return <div className="py-12 flex justify-center"><Loader2 className="w-7 h-7 animate-spin text-purple-400" /></div>;

  const personas = data?.personas || {};
  const depth = data?.sessionDepth || {};

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <BarChart3 className="w-5 h-5 text-cyan-400" /> Deep Usage & Hunter Personas
          </h2>
          <p className="text-xs text-zinc-400">Behavioral segmentation, session depth distribution, and feature adoption</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()}><RefreshCw className="w-4 h-4 mr-2" /> Refresh Usage</Button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {/* Personas */}
        <Card className="bg-zinc-900/80 border-zinc-800">
          <CardHeader><CardTitle className="text-base">Hunter Behavioral Personas</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between p-2.5 rounded bg-black/40 border border-purple-900/40 text-xs">
              <span className="font-semibold text-purple-300">Monarch Operatives (Top 10% Hardcore)</span>
              <span className="font-mono font-bold text-purple-400">{personas.monarchs ?? 0}</span>
            </div>
            <div className="flex justify-between p-2.5 rounded bg-black/40 border border-zinc-800 text-xs">
              <span className="text-zinc-300">Focus Specialists (Heavy Mind)</span>
              <span className="font-mono text-cyan-400">{personas.focusSpecialists ?? 0}</span>
            </div>
            <div className="flex justify-between p-2.5 rounded bg-black/40 border border-zinc-800 text-xs">
              <span className="text-zinc-300">Workout Tanks (Heavy Body)</span>
              <span className="font-mono text-emerald-400">{personas.workoutTanks ?? 0}</span>
            </div>
            <div className="flex justify-between p-2.5 rounded bg-black/40 border border-zinc-800 text-xs">
              <span className="text-zinc-400">Checklist Checkers (Quick Habit Check)</span>
              <span className="font-mono text-zinc-400">{personas.casualCheckers ?? 0}</span>
            </div>
            <div className="flex justify-between p-2.5 rounded bg-black/40 border border-red-900/40 text-xs">
              <span className="text-red-400">Slipping / Inactive (&gt;48h)</span>
              <span className="font-mono text-red-400">{personas.slipping ?? 0}</span>
            </div>
          </CardContent>
        </Card>

        {/* Session Depth */}
        <Card className="bg-zinc-900/80 border-zinc-800">
          <CardHeader><CardTitle className="text-base">Session Depth Distribution</CardTitle></CardHeader>
          <CardContent className="space-y-2">
            <div className="flex justify-between p-2.5 rounded bg-black/40 border border-zinc-800 text-xs">
              <span className="text-zinc-300">Micro-Sessions (&lt;2 mins)</span>
              <span className="font-mono text-zinc-400">{depth.microSessions ?? 0} sessions</span>
            </div>
            <div className="flex justify-between p-2.5 rounded bg-black/40 border border-zinc-800 text-xs">
              <span className="text-zinc-300">Utility Sessions (2 - 10 mins)</span>
              <span className="font-mono text-cyan-300">{depth.utilitySessions ?? 0} sessions</span>
            </div>
            <div className="flex justify-between p-2.5 rounded bg-black/40 border border-zinc-800 text-xs">
              <span className="text-zinc-300">Deep Focus/Workout (10 - 45 mins)</span>
              <span className="font-mono text-emerald-400 font-bold">{depth.deepSessions ?? 0} sessions</span>
            </div>
            <div className="flex justify-between p-2.5 rounded bg-black/40 border border-purple-900/40 text-xs">
              <span className="text-purple-300 font-semibold">Marathon Sprints (&gt;45 mins)</span>
              <span className="font-mono text-purple-400 font-bold">{depth.marathonSessions ?? 0} sessions</span>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Feature Penetration */}
      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader><CardTitle className="text-base">Feature Penetration Across Registered Hunters</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Feature</TableHead>
                <TableHead>Active Hunters</TableHead>
                <TableHead>Penetration %</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(data?.penetration || []).map((row: any) => (
                <TableRow key={row.feature}>
                  <TableCell className="font-semibold text-zinc-200">{row.feature}</TableCell>
                  <TableCell>{row.activeUsers} users</TableCell>
                  <TableCell className="font-bold text-cyan-300">{row.penetrationPct}%</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Economy & Monetization
 */
export function MasterEconomyView() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["/api/admin/master/analytics/economy"],
    queryFn: () => adminFetch("/api/admin/master/analytics/economy"),
  });

  if (isLoading) return <div className="py-12 flex justify-center"><Loader2 className="w-7 h-7 animate-spin text-purple-400" /></div>;

  const coins = data?.coinSupply || {};
  const money = data?.monetization || {};
  const timeEco = data?.timeEconomy || {};

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Coins className="w-5 h-5 text-yellow-400" /> Economy & Monetization
          </h2>
          <p className="text-xs text-zinc-400">Coin velocity, Razorpay Shadow Monarch Packs, and Sovereign Time Capital</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()}><RefreshCw className="w-4 h-4 mr-2" /> Refresh Economy</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <StatCard label="Coins in Circulation" value={(coins.totalInCirculation ?? 0).toLocaleString()} sub={`Avg: ${coins.averagePerUser ?? 0} coins/hunter`} />
        <StatCard label="Minted Today" value={`+${(coins.coinsMintedToday ?? 0).toLocaleString()}`} sub="Quest & focus yields" />
        <StatCard label="Paid Monarchs (₹100)" value={money.premiumUsers ?? 0} sub={`${money.conversionRatePct ?? 0}% conversion rate`} />
        <StatCard label="Est. Shadow Pack Rev" value={`₹${((money.premiumUsers ?? 0) * 100).toLocaleString()}`} sub={`${money.freeUsers ?? 0} free hunters`} />
      </div>

      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-base">Sovereign Time Monetization Ledger (Global)</CardTitle>
          <CardDescription>Total time capital minted vs burned across all active hunters</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <StatCard label="Total Capital Minted" value={(timeEco.totalCapitalEarned ?? 0).toLocaleString()} sub={`${timeEco.activeTimeHunters ?? 0} hunters tracked`} />
          <StatCard label="Capital Burned (Breaches)" value={(timeEco.totalCapitalLost ?? 0).toLocaleString()} sub="Distractions & exits" />
          <StatCard label="Daily Targets Cleared" value={timeEco.targetsClearedCount ?? 0} sub="Profitable days closed" />
          <StatCard label="Emergency Sprints" value={timeEco.reclaimedCount ?? 0} sub="9 PM invoice reclamations" />
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * Boss Raids & Solo Leveling Mechanics
 */
export function MasterCombatView() {
  const { data, isLoading, refetch } = useQuery({
    queryKey: ["/api/admin/master/analytics/combat"],
    queryFn: () => adminFetch("/api/admin/master/analytics/combat"),
  });

  if (isLoading) return <div className="py-12 flex justify-center"><Loader2 className="w-7 h-7 animate-spin text-purple-400" /></div>;

  const boss = data?.bossRaid || {};
  const shadow = data?.shadowExtraction || {};

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-lg font-bold text-white flex items-center gap-2">
            <Swords className="w-5 h-5 text-red-400" /> Boss Raids & Solo Leveling Mechanics
          </h2>
          <p className="text-xs text-zinc-400">Weekly Boss HP bar, STR vs INT damage telemetry, and ARISE shadow army extractions</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => refetch()}><RefreshCw className="w-4 h-4 mr-2" /> Refresh Combat</Button>
      </div>

      {/* Live Boss HP Bar */}
      <Card className="bg-zinc-900/80 border-red-950/60">
        <CardHeader>
          <div className="flex justify-between items-center">
            <CardTitle className="text-base text-red-400 font-bold">{boss.bossName || "Weekly Monarch Boss"}</CardTitle>
            <Badge variant="destructive">{boss.remainingHpPct ?? 100}% HP Remaining</Badge>
          </div>
          <CardDescription className="text-xs">Dealt via INT (Focus minutes) & STR (Workout sessions) across all active hunters</CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="w-full bg-zinc-800 h-3.5 rounded-full overflow-hidden">
            <div className="bg-gradient-to-r from-red-600 to-amber-500 h-full transition-all duration-500" style={{ width: `${boss.remainingHpPct ?? 100}%` }} />
          </div>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
            <div className="p-2 rounded bg-black/40 border border-zinc-800">
              <span className="text-zinc-400">INT Damage: </span>
              <span className="font-bold text-cyan-300">{(boss.intDamage ?? 0).toLocaleString()}</span>
            </div>
            <div className="p-2 rounded bg-black/40 border border-zinc-800">
              <span className="text-zinc-400">STR Damage: </span>
              <span className="font-bold text-orange-400">{(boss.strDamage ?? 0).toLocaleString()}</span>
            </div>
            <div className="p-2 rounded bg-black/40 border border-zinc-800">
              <span className="text-zinc-400">Total Damage: </span>
              <span className="font-bold text-white">{(boss.totalDamageDealt ?? 0).toLocaleString()}</span>
            </div>
            <div className="p-2 rounded bg-black/40 border border-zinc-800">
              <span className="text-zinc-400">Active Raid Hunters: </span>
              <span className="font-bold text-purple-400">{boss.activeHuntersCount ?? 0}</span>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Shadow Army Roster */}
      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader><CardTitle className="text-base">ARISE Shadow Army Extractions ({shadow.totalExtracted ?? 0} Captured)</CardTitle></CardHeader>
        <CardContent>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {Object.entries(shadow.roster || {}).map(([name, count]: [string, any]) => (
              <div key={name} className="p-3 rounded-lg bg-black/40 border border-purple-900/40 text-center">
                <div className="text-sm font-bold text-purple-300">{name}</div>
                <div className="text-xl font-bold text-white mt-1">{count}</div>
                <div className="text-xs text-zinc-500 mt-1">Hunters bound</div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * 4. Master Controls, Live Feature Flags, Multipliers & 1-Click JSON/CSV Export
 */
export function MasterControlsExportView() {
  const qc = useQueryClient();
  const { data: config, isLoading } = useQuery({
    queryKey: ["/api/admin/master/config"],
    queryFn: () => adminFetch("/api/admin/master/config"),
  });

  const [patchVersion, setPatchVersion] = useState("1.0.1");
  const [patchBuild, setPatchBuild] = useState("2");
  const [minBuild, setMinBuild] = useState("2");
  const [patchUrl, setPatchUrl] = useState(
    "https://github.com/kamaleshramesh7275-cloud/ascension-protocol/releases/latest/download/AscensionProtocol-Flutter.apk"
  );
  const [patchSha, setPatchSha] = useState("");
  const [patchNotes, setPatchNotes] = useState("");
  const [patchMandatory, setPatchMandatory] = useState(true);
  const [patchResult, setPatchResult] = useState<string | null>(null);

  const { data: latestBuild, isFetching: latestBuildLoading, refetch: refetchLatestBuild } = useQuery<any>({
    queryKey: ["/api/app/latest-build-info"],
    queryFn: () => adminFetch("/api/app/latest-build-info"),
    refetchInterval: (query) => {
      const s = query.state.data?.workflowStatus;
      return s === "in_progress" || s === "queued" ? 10_000 : false;
    },
  });

  const broadcastLatestMutation = useMutation({
    mutationFn: () =>
      adminFetch("/api/app/broadcast-latest", {
        method: "POST",
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["/api/admin/master/config"] });
      setPatchResult(res?.message || "1-Click broadcast complete!");
    },
    onError: (err: any) => {
      setPatchResult(`Error: ${err?.message || "Failed to broadcast latest build"}`);
    },
  });

  const updateMutation = useMutation({
    mutationFn: (patch: any) =>
      adminFetch("/api/admin/master/config", {
        method: "PATCH",
        body: JSON.stringify(patch),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/admin/master/config"] }),
  });

  const broadcastPatchMutation = useMutation({
    mutationFn: () =>
      adminFetch("/api/app/broadcast-patch", {
        method: "POST",
        body: JSON.stringify({
          version: patchVersion.trim(),
          buildNumber: Number(patchBuild) || 1,
          minSupportedBuildNumber: minBuild.trim() ? Number(minBuild) : undefined,
          downloadUrl: patchUrl.trim(),
          sha256: patchSha.trim(),
          isMandatory: patchMandatory,
          patchNotes: patchNotes
            .split("\n")
            .map((s) => s.trim())
            .filter(Boolean),
          commitSha: latestBuild?.commitSha,
          commitMessage: latestBuild?.commitMessage,
          commitDate: latestBuild?.commitDate,
        }),
      }),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ["/api/admin/master/config"] });
      setPatchResult(res?.message || "System patch broadcasted to all devices.");
    },
    onError: (err: any) => {
      setPatchResult(`Error: ${err?.message || "Failed to broadcast patch"}`);
    },
  });

  const downloadExport = async (scope: string, format: "json" | "csv") => {
    const res = await fetch(`/api/admin/master/export?scope=${scope}&format=${format}`, {
      headers: getAdminHeaders(),
    });
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `ascension_${scope}.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  };

  if (isLoading || !config) return <div className="py-12 flex justify-center"><Loader2 className="w-7 h-7 animate-spin text-purple-400" /></div>;

  return (
    <div className="space-y-6">
      {/* Global Switches */}
      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-base">Global System Switches</CardTitle>
          <CardDescription>Instant live controls — no server redeploy required</CardDescription>
        </CardHeader>
        <CardContent className="flex flex-wrap gap-3">
          <Button
            variant={config.maintenanceMode ? "destructive" : "outline"}
            onClick={() => updateMutation.mutate({ maintenanceMode: !config.maintenanceMode })}
          >
            <AlertTriangle className="w-4 h-4 mr-2" />
            Maintenance Mode: {config.maintenanceMode ? "ON" : "OFF"}
          </Button>
          <Button
            variant={config.aiCoachingEnabled ? "default" : "outline"}
            onClick={() => updateMutation.mutate({ aiCoachingEnabled: !config.aiCoachingEnabled })}
          >
            <Cpu className="w-4 h-4 mr-2" />
            AI Coaching: {config.aiCoachingEnabled ? "ENABLED" : "PAUSED"}
          </Button>
          <Button
            variant={config.signupsEnabled ? "default" : "outline"}
            onClick={() => updateMutation.mutate({ signupsEnabled: !config.signupsEnabled })}
          >
            <Users className="w-4 h-4 mr-2" />
            Signups: {config.signupsEnabled ? "OPEN" : "CLOSED"}
          </Button>
          <Button
            variant="secondary"
            onClick={() => updateMutation.mutate({ multipliers: { ...config.multipliers, xpMultiplier: config.multipliers.xpMultiplier === 2 ? 1 : 2 } })}
          >
            <Sparkles className="w-4 h-4 mr-2" />
            XP Event Multiplier: {config.multipliers?.xpMultiplier ?? 1}x
          </Button>
        </CardContent>
      </Card>

      {/* Feature Flags Matrix */}
      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader><CardTitle className="text-base">Feature Kill-Switches</CardTitle></CardHeader>
        <CardContent className="grid grid-cols-2 md:grid-cols-5 gap-3">
          {Object.entries(config.featureFlags || {}).map(([flag, enabled]) => (
            <Button
              key={flag}
              size="sm"
              variant={enabled ? "default" : "outline"}
              className="justify-between"
              onClick={() => updateMutation.mutate({ featureFlags: { [flag]: !enabled } })}
            >
              <span className="truncate">{flag}</span>
              <span>{enabled ? "ON" : "OFF"}</span>
            </Button>
          ))}
        </CardContent>
      </Card>

      {/* System Patch & Force Update Everyone */}
      <Card className="bg-zinc-900/80 border-amber-500/40">
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2 text-amber-400">
            <Zap className="w-4 h-4" />
            APK Auto-Update & Force Update Everyone
          </CardTitle>
          <CardDescription>
            Every installed app checks automatically every Sunday at midnight. Triggering a mandatory patch here immediately locks all older apps behind a System Update screen and pushes an FCM alert.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {config.latestRelease && (
            <div className="p-3 rounded-lg bg-black/50 border border-zinc-800 text-xs space-y-1">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-zinc-300">
                  <span className="font-semibold text-white">Active Broadcasted Release:</span> v{config.latestRelease.version} (Build {config.latestRelease.buildNumber})
                  {config.latestRelease.isMandatory && (
                    <Badge variant="destructive" className="ml-2 text-[10px]">MANDATORY</Badge>
                  )}
                </div>
                {config.latestRelease.broadcastedAt && (
                  <span className="text-zinc-400">
                    Broadcasted: {new Date(config.latestRelease.broadcastedAt).toLocaleString()}
                  </span>
                )}
              </div>
              {config.latestRelease.commitMessage && (
                <div className="text-zinc-400">
                  <span className="text-zinc-300 font-medium">Commit:</span> {config.latestRelease.commitMessage}
                  {config.latestRelease.commitSha ? ` (${config.latestRelease.commitSha})` : ""}
                  {config.latestRelease.commitDate ? ` • ${new Date(config.latestRelease.commitDate).toLocaleString()}` : ""}
                </div>
              )}
              {config.latestRelease.sha256 && (
                <div className="text-zinc-500 font-mono truncate">{config.latestRelease.sha256}</div>
              )}
            </div>
          )}

          {latestBuild && (
            <div className="p-3.5 rounded-lg bg-amber-950/25 border border-amber-500/40 text-xs space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-semibold text-amber-300 text-sm">
                    Latest GitHub Build
                    {latestBuild.pubspecVersion ? ` — v${latestBuild.pubspecVersion} (Build ${latestBuild.pubspecBuildNumber})` : ""}
                  </span>
                  {(latestBuild.workflowStatus === "in_progress" || latestBuild.workflowStatus === "queued") ? (
                    <Badge className="bg-amber-500/20 text-amber-300 border-amber-500/40 text-[10px]">
                      <Loader2 className="w-3 h-3 animate-spin mr-1" />
                      APK Building on GitHub...
                    </Badge>
                  ) : latestBuild.workflowConclusion === "success" ? (
                    <Badge className="bg-emerald-500/20 text-emerald-300 border-emerald-500/40 text-[10px]">
                      APK Ready to Push
                    </Badge>
                  ) : null}
                </div>
                <div className="flex items-center gap-2">
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-[11px] border-amber-500/40 text-amber-300"
                    onClick={() => refetchLatestBuild()}
                    disabled={latestBuildLoading}
                  >
                    {latestBuildLoading ? "Refreshing..." : "Refresh"}
                  </Button>
                  <Button
                    type="button"
                    size="sm"
                    variant="outline"
                    className="h-7 text-[11px] border-zinc-600 text-zinc-200"
                    onClick={() => {
                      if (latestBuild.pubspecVersion) setPatchVersion(latestBuild.pubspecVersion);
                      if (latestBuild.pubspecBuildNumber) {
                        setPatchBuild(String(latestBuild.pubspecBuildNumber));
                        setMinBuild(String(latestBuild.pubspecBuildNumber));
                      }
                      if (latestBuild.commitMessage && !patchNotes.trim()) {
                        setPatchNotes(latestBuild.commitMessage);
                      }
                    }}
                  >
                    Fill Form
                  </Button>
                </div>
              </div>
              {latestBuild.commitMessage && (
                <div className="text-zinc-200">
                  <span className="text-zinc-400">Commit Name:</span>{" "}
                  <span className="font-medium">{latestBuild.commitMessage}</span>{" "}
                  {latestBuild.commitSha && <span className="font-mono text-zinc-400">({latestBuild.commitSha})</span>}
                </div>
              )}
              <div className="flex flex-wrap gap-x-4 gap-y-1 text-zinc-400">
                {latestBuild.commitDate && (
                  <span>
                    Commit Time: <span className="text-zinc-200">{new Date(latestBuild.commitDate).toLocaleString()}</span>
                  </span>
                )}
                {latestBuild.apkUpdatedAt && (
                  <span>
                    APK Built: <span className="text-zinc-200">{new Date(latestBuild.apkUpdatedAt).toLocaleString()}</span>
                    {latestBuild.apkSizeMb ? ` (${latestBuild.apkSizeMb} MB)` : ""}
                  </span>
                )}
              </div>
              <Button
                type="button"
                disabled={
                  broadcastLatestMutation.isPending ||
                  latestBuild.workflowStatus === "in_progress" ||
                  latestBuild.workflowStatus === "queued"
                }
                onClick={() => broadcastLatestMutation.mutate()}
                className="w-full bg-amber-500 hover:bg-amber-400 text-black font-bold h-10"
              >
                {broadcastLatestMutation.isPending ? (
                  <Loader2 className="w-4 h-4 animate-spin mr-2" />
                ) : (
                  <Zap className="w-4 h-4 mr-2" />
                )}
                {(latestBuild.workflowStatus === "in_progress" || latestBuild.workflowStatus === "queued")
                  ? "Waiting for GitHub Actions APK Build to Finish..."
                  : `1-Click: Push Latest Build (v${latestBuild.pubspecVersion || "?"} • Build ${latestBuild.pubspecBuildNumber || "?"}) to All Users`}
              </Button>
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Version (e.g. 1.0.2)</label>
              <Input
                value={patchVersion}
                onChange={(e) => setPatchVersion(e.target.value)}
                className="bg-black/60 border-zinc-700"
                placeholder="1.0.2"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Build Number (versionCode)</label>
              <Input
                type="number"
                value={patchBuild}
                onChange={(e) => setPatchBuild(e.target.value)}
                className="bg-black/60 border-zinc-700"
                placeholder="2"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Min Supported Build (optional)</label>
              <Input
                type="number"
                value={minBuild}
                onChange={(e) => setMinBuild(e.target.value)}
                className="bg-black/60 border-zinc-700"
                placeholder="2"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <div>
              <label className="text-xs text-zinc-400 block mb-1">Direct APK Download URL</label>
              <Input
                value={patchUrl}
                onChange={(e) => setPatchUrl(e.target.value)}
                className="bg-black/60 border-zinc-700"
                placeholder="https://github.com/.../releases/download/v1.0.2/app-release.apk"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 block mb-1">APK SHA-256 Checksum</label>
              <Input
                value={patchSha}
                onChange={(e) => setPatchSha(e.target.value)}
                className="bg-black/60 border-zinc-700 font-mono text-xs"
                placeholder="certutil -hashfile app-release.apk SHA256"
              />
            </div>
          </div>

          <div>
            <label className="text-xs text-zinc-400 block mb-1">Patch Notes (one per line)</label>
            <textarea
              value={patchNotes}
              onChange={(e) => setPatchNotes(e.target.value)}
              rows={2}
              className="w-full rounded-md bg-black/60 border border-zinc-700 px-3 py-2 text-sm text-white"
              placeholder={"Fixed Razorpay Store unlock\nAdded 5 Monarch Themes"}
            />
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3">
            <Button
              type="button"
              variant={patchMandatory ? "destructive" : "outline"}
              onClick={() => setPatchMandatory((v) => !v)}
            >
              <Shield className="w-4 h-4 mr-2" />
              Force Mandatory Update: {patchMandatory ? "ON (LOCKS OLD APPS)" : "OFF (OPTIONAL)"}
            </Button>

            <Button
              type="button"
              disabled={!patchVersion.trim() || !patchUrl.trim() || broadcastPatchMutation.isPending}
              onClick={() => broadcastPatchMutation.mutate()}
              className="bg-amber-500 hover:bg-amber-400 text-black font-bold"
            >
              {broadcastPatchMutation.isPending ? (
                <Loader2 className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Zap className="w-4 h-4 mr-2" />
              )}
              Broadcast & Force Update Everyone
            </Button>
          </div>

          {patchResult && (
            <div className="p-2.5 rounded bg-black/60 border border-zinc-700 text-xs text-amber-300">
              {patchResult}
            </div>
          )}
        </CardContent>
      </Card>

      {/* 1-Click Data Export for Product Development */}
      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-base">Full Product-Development Data Export (JSON / CSV)</CardTitle>
          <CardDescription>Export complete analytics, per-user feature matrices, feedback, AI quotas & audit logs</CardDescription>
        </CardHeader>
        <CardContent className="grid grid-cols-1 md:grid-cols-2 gap-3">
          {[
            { scope: "all", label: "Complete System Snapshot" },
            { scope: "user_feature_matrix", label: "Per-User × Feature Matrix" },
            { scope: "feedback", label: "All Feedback & Bug Diagnostics" },
            { scope: "ai_limits", label: "AI Provider Usage Logs" },
            { scope: "audit_logs", label: "Admin Audit Logs" },
          ].map((item) => (
            <div key={item.scope} className="flex items-center justify-between p-3 rounded-lg bg-black/50 border border-zinc-800">
              <span className="text-sm font-medium text-white">{item.label}</span>
              <div className="flex gap-2">
                <Button size="sm" variant="outline" onClick={() => downloadExport(item.scope, "json")}>
                  <Download className="w-3.5 h-3.5 mr-1" /> JSON
                </Button>
                <Button size="sm" variant="outline" onClick={() => downloadExport(item.scope, "csv")}>
                  <Download className="w-3.5 h-3.5 mr-1" /> CSV
                </Button>
              </div>
            </div>
          ))}
        </CardContent>
      </Card>
    </div>
  );
}

/**
 * 5. Feedback & Bug Triage View
 */
export function MasterFeedbackTriageView() {
  const qc = useQueryClient();
  const [notes, setNotes] = useState<Record<string, string>>({});

  const { data, isLoading } = useQuery({
    queryKey: ["/api/admin/feedback"],
    queryFn: () => adminFetch("/api/admin/feedback"),
  });

  const updateMutation = useMutation({
    mutationFn: ({ id, status, adminNotes }: { id: string; status?: string; adminNotes?: string }) =>
      adminFetch(`/api/admin/feedback/${id}`, {
        method: "PATCH",
        body: JSON.stringify({ status, adminNotes }),
      }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["/api/admin/feedback"] }),
  });

  if (isLoading) return <div className="py-12 flex justify-center"><Loader2 className="w-7 h-7 animate-spin text-purple-400" /></div>;

  const items = data?.items || [];
  return (
    <Card className="bg-zinc-900/80 border-zinc-800">
      <CardHeader>
        <CardTitle className="text-base">User Feedback, Bugs & Feature Requests ({items.length})</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {items.length === 0 && <div className="text-sm text-zinc-500">No feedback submissions yet.</div>}
        {items.map((item: any) => (
          <div key={item.id} className="p-4 rounded-lg bg-black/50 border border-zinc-800 space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Badge variant={item.type === "bug" ? "destructive" : "default"}>{item.type.toUpperCase()}</Badge>
                <Badge variant="outline">{item.category}</Badge>
                <span className="font-bold text-white">{item.title}</span>
              </div>
              <Select
                value={item.status}
                onValueChange={(status) => updateMutation.mutate({ id: item.id, status })}
              >
                <SelectTrigger className="w-36 bg-zinc-900 border-zinc-700"><SelectValue /></SelectTrigger>
                <SelectContent>
                  {["open", "reviewed", "planned", "resolved", "declined"].map((s) => (
                    <SelectItem key={s} value={s}>{s.toUpperCase()}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <p className="text-sm text-zinc-300">{item.description}</p>
            <div className="text-xs text-zinc-500">Submitted by {item.userName} • Upvotes: {item.upvoteCount}</div>
            <div className="flex gap-2 pt-1">
              <Input
                placeholder="Write admin response visible to user..."
                value={notes[item.id] ?? item.adminNotes ?? ""}
                onChange={(e) => setNotes((p) => ({ ...p, [item.id]: e.target.value }))}
                className="bg-zinc-900 border-zinc-700 text-xs"
              />
              <Button
                size="sm"
                onClick={() => updateMutation.mutate({ id: item.id, adminNotes: notes[item.id] ?? item.adminNotes ?? "" })}
              >
                Save Note
              </Button>
            </div>
          </div>
        ))}
      </CardContent>
    </Card>
  );
}

/**
 * 6. All-User & Segmented Push Broadcast + Admin Audit Log
 */
export function MasterPushAuditView() {
  const qc = useQueryClient();
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [segment, setSegment] = useState("all");
  const [resultMsg, setResultMsg] = useState<string | null>(null);

  const { data: auditData } = useQuery({
    queryKey: ["/api/admin/master/audit-logs"],
    queryFn: () => adminFetch("/api/admin/master/audit-logs"),
  });

  const broadcastMutation = useMutation({
    mutationFn: () =>
      adminFetch("/api/admin/master/push-broadcast", {
        method: "POST",
        body: JSON.stringify({ title, body, segment }),
      }),
    onSuccess: (res) => {
      setResultMsg(`Sent to ${res.targetedUsers} users (In-App: ${res.inAppCreated}, Push: ${res.pushSent}, Failed: ${res.pushFailed})`);
      setTitle("");
      setBody("");
      qc.invalidateQueries({ queryKey: ["/api/admin/master/audit-logs"] });
    },
  });

  return (
    <div className="space-y-6">
      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader>
          <CardTitle className="text-base">Send Push & In-App Notification to All Users / Segments</CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            <Input placeholder="Notification Title" value={title} onChange={(e) => setTitle(e.target.value)} className="bg-black border-zinc-700" />
            <Select value={segment} onValueChange={setSegment}>
              <SelectTrigger className="bg-black border-zinc-700"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">All Users</SelectItem>
                <SelectItem value="active_today">Active Today</SelectItem>
                <SelectItem value="inactive_3d">Inactive 3+ Days</SelectItem>
                <SelectItem value="penalty_zone">In Penalty Zone</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <Input placeholder="Message Body" value={body} onChange={(e) => setBody(e.target.value)} className="bg-black border-zinc-700" />
          <div className="flex items-center gap-3">
            <Button disabled={!title || !body || broadcastMutation.isPending} onClick={() => broadcastMutation.mutate()}>
              <Send className="w-4 h-4 mr-2" /> Dispatch Broadcast
            </Button>
            {resultMsg && <span className="text-xs text-green-400 flex items-center gap-1"><CheckCircle2 className="w-4 h-4" /> {resultMsg}</span>}
          </div>
        </CardContent>
      </Card>

      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader><CardTitle className="text-base">Immutable Admin Audit Log</CardTitle></CardHeader>
        <CardContent>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Time</TableHead>
                <TableHead>Action</TableHead>
                <TableHead>Target User</TableHead>
                <TableHead>Note</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {(auditData?.logs || []).slice(0, 50).map((log: any) => (
                <TableRow key={log.id}>
                  <TableCell className="text-xs font-mono text-zinc-400">{new Date(log.createdAt).toLocaleString()}</TableCell>
                  <TableCell><Badge variant="outline">{log.action}</Badge></TableCell>
                  <TableCell className="text-xs font-mono">{log.targetUserId || "GLOBAL"}</TableCell>
                  <TableCell className="text-xs text-zinc-300">{log.note || "—"}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

function StatCard({ label, value, sub }: { label: string; value: string | number; sub: string }) {
  return (
    <Card className="bg-zinc-900/80 border-zinc-800 overflow-hidden min-w-0">
      <CardContent className="p-4 flex flex-col justify-between min-h-[105px]">
        <div className="min-w-0">
          <div className="text-xs text-zinc-400 uppercase tracking-wider font-semibold truncate" title={label}>{label}</div>
          <div className="text-2xl font-bold text-white mt-1 break-words">{value}</div>
        </div>
        <div className="text-xs text-zinc-400 mt-2 truncate" title={sub}>{sub}</div>
      </CardContent>
    </Card>
  );
}

export function MasterAnomaliesView() {
  const queryClient = useQueryClient();
  const [filterType, setFilterType] = useState<string>("ALL");
  const [selectedAnomaly, setSelectedAnomaly] = useState<any | null>(null);

  // Telegram Config State
  const [botToken, setBotToken] = useState("");
  const [chatId, setChatId] = useState("");
  const [telegramEnabled, setTelegramEnabled] = useState(false);
  const [configLoaded, setConfigLoaded] = useState(false);
  const [testResult, setTestResult] = useState<{ success?: boolean; message?: string } | null>(null);

  // Fetch Telegram Config
  const { data: tgConfig } = useQuery<{
    enabled?: boolean;
    hasBotToken?: boolean;
    botTokenMasked?: string | null;
    chatId?: string | null;
  }>({
    queryKey: ["admin", "telemetry", "telegram-config"],
    queryFn: () => adminFetch("/api/telemetry/telegram-config"),
  });

  useEffect(() => {
    if (tgConfig && !configLoaded) {
      setTelegramEnabled(tgConfig.enabled || false);
      setChatId(tgConfig.chatId || "");
      setConfigLoaded(true);
    }
  }, [tgConfig, configLoaded]);

  // Fetch Anomalies
  const { data: anomaliesData, isLoading: anomaliesLoading, refetch } = useQuery({
    queryKey: ["admin", "telemetry", "anomalies"],
    queryFn: () => adminFetch("/api/telemetry/anomalies?limit=100"),
    refetchInterval: 10000, // Live poll every 10s
  });

  // Save Telegram Config Mutation
  const saveConfigMutation = useMutation({
    mutationFn: () =>
      adminFetch("/api/telemetry/telegram-config", {
        method: "POST",
        body: JSON.stringify({
          enabled: telegramEnabled,
          botToken: botToken.trim() ? botToken.trim() : undefined,
          chatId: chatId.trim() ? chatId.trim() : undefined,
        }),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["admin", "telemetry", "telegram-config"] });
      setTestResult({ success: true, message: "Telegram configuration saved." });
      setBotToken(""); // Clear raw token from view after save
    },
    onError: (err: any) => {
      setTestResult({ success: false, message: err.message || "Failed to save configuration." });
    },
  });

  // Send Test Ping Mutation
  const testPingMutation = useMutation({
    mutationFn: () =>
      adminFetch("/api/telemetry/test-telegram", {
        method: "POST",
        body: JSON.stringify({
          botToken: botToken.trim() || undefined,
          chatId: chatId.trim() || undefined,
        }),
      }),
    onSuccess: (data: any) => {
      setTestResult({ success: true, message: data.message || "Test alert delivered to Telegram." });
    },
    onError: (err: any) => {
      setTestResult({ success: false, message: err.message || "Telegram ping failed." });
    },
  });

  const anomalies: any[] = anomaliesData?.anomalies || [];
  const filtered = filterType === "ALL" ? anomalies : anomalies.filter((a) => a.anomalyType === filterType);

  const crashesCount = anomalies.filter((a) => a.anomalyType === "CRASH").length;
  const stallsCount = anomalies.filter((a) => a.anomalyType === "LOADING_STALL").length;
  const deadTapsCount = anomalies.filter((a) => a.anomalyType === "NAV_BLOCKED").length;
  const apiFailsCount = anomalies.filter((a) => a.anomalyType === "API_FAILURE").length;

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white tracking-wide flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-400" />
            LIVE SYSTEM ANOMALIES & TELEGRAM BRIDGE
          </h2>
          <p className="text-xs text-zinc-400 mt-1">
            Real-time feed of fatal crashes, infinite loading spinners, dead taps, and direct Telegram alerts.
          </p>
        </div>
        <Button
          variant="outline"
          size="sm"
          onClick={() => refetch()}
          disabled={anomaliesLoading}
          className="border-zinc-700 hover:bg-zinc-800 text-zinc-300"
        >
          <RefreshCw className={`h-4 w-4 mr-2 ${anomaliesLoading ? "animate-spin" : ""}`} />
          Refresh Diagnostics
        </Button>
      </div>

      {/* KPI Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <StatCard label="Total Anomalies" value={anomalies.length} sub="Last 100 logged events" />
        <StatCard label="Fatal Crashes" value={crashesCount} sub="High priority stack traces" />
        <StatCard label="UI Stalls (>7s)" value={stallsCount} sub="Infinite loading screens caught" />
        <StatCard label="Dead Taps & Nav" value={deadTapsCount + apiFailsCount} sub="Blocked routes & API dropouts" />
      </div>

      {/* Telegram Alert Dispatch Station */}
      <Card className="bg-zinc-900/80 border-cyan-500/30">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-bold text-cyan-400 uppercase tracking-wider flex items-center gap-2">
              <Send className="h-4 w-4" />
              Telegram Instant Alert Link
            </CardTitle>
            <Badge variant="outline" className={tgConfig?.enabled ? "border-emerald-500 text-emerald-400" : "border-zinc-700 text-zinc-400"}>
              {tgConfig?.enabled ? "ALERTING ACTIVE" : "DISPATCH DISABLED"}
            </Badge>
          </div>
          <CardDescription className="text-xs text-zinc-400">
            Streams instant mobile notifications to your private Telegram chat whenever a hunter crashes or gets stuck.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Bot Token</label>
              <Input
                type="password"
                placeholder={tgConfig?.hasBotToken ? `Configured (${tgConfig.botTokenMasked})` : "Enter Telegram Bot Token"}
                value={botToken}
                onChange={(e) => setBotToken(e.target.value)}
                className="bg-black/60 border-zinc-700 text-xs font-mono"
              />
            </div>
            <div>
              <label className="text-xs text-zinc-400 mb-1 block">Chat ID</label>
              <Input
                type="text"
                placeholder="e.g. 123456789"
                value={chatId}
                onChange={(e) => setChatId(e.target.value)}
                className="bg-black/60 border-zinc-700 text-xs font-mono"
              />
            </div>
            <div className="flex flex-col justify-end">
              <label className="text-xs text-zinc-400 mb-2 flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={telegramEnabled}
                  onChange={(e) => setTelegramEnabled(e.target.checked)}
                  className="rounded border-zinc-700 bg-zinc-800 text-cyan-500 focus:ring-0"
                />
                <span>Enable Alerts</span>
              </label>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="default"
                  onClick={() => saveConfigMutation.mutate()}
                  disabled={saveConfigMutation.isPending}
                  className="bg-cyan-600 hover:bg-cyan-500 text-white text-xs flex-1"
                >
                  {saveConfigMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Shield className="h-3 w-3 mr-1" />}
                  Save Settings
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => testPingMutation.mutate()}
                  disabled={testPingMutation.isPending}
                  className="border-zinc-700 hover:bg-zinc-800 text-zinc-300 text-xs"
                >
                  {testPingMutation.isPending ? <Loader2 className="h-3 w-3 animate-spin mr-1" /> : <Send className="h-3 w-3 mr-1" />}
                  Test Ping
                </Button>
              </div>
            </div>
          </div>

          {testResult && (
            <div className={`p-2.5 rounded text-xs flex items-center gap-2 ${testResult.success ? "bg-emerald-950/60 text-emerald-400 border border-emerald-800" : "bg-rose-950/60 text-rose-400 border border-rose-800"}`}>
              {testResult.success ? <CheckCircle2 className="h-4 w-4 shrink-0" /> : <AlertTriangle className="h-4 w-4 shrink-0" />}
              <span>{testResult.message}</span>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Live Anomaly Feed Table */}
      <Card className="bg-zinc-900/80 border-zinc-800">
        <CardHeader className="pb-3 flex flex-row items-center justify-between">
          <div>
            <CardTitle className="text-sm font-bold text-white uppercase tracking-wider">
              Recorded Incident Stream
            </CardTitle>
            <CardDescription className="text-xs text-zinc-400">
              Live updates polled every 10 seconds. Click any row to inspect stack traces and device diagnostics.
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs text-zinc-400">Filter:</span>
            <Select value={filterType} onValueChange={setFilterType}>
              <SelectTrigger className="w-[160px] h-8 text-xs bg-black/60 border-zinc-700">
                <SelectValue placeholder="All Types" />
              </SelectTrigger>
              <SelectContent className="bg-zinc-900 border-zinc-800 text-xs">
                <SelectItem value="ALL">All Incidents</SelectItem>
                <SelectItem value="CRASH">Fatal Crashes</SelectItem>
                <SelectItem value="LOADING_STALL">Loading Stalls (&gt;7s)</SelectItem>
                <SelectItem value="NAV_BLOCKED">Dead Taps / Nav</SelectItem>
                <SelectItem value="API_FAILURE">API Failures</SelectItem>
                <SelectItem value="USER_REPORT">User Bug Reports</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <Table>
              <TableHeader className="bg-zinc-950/80">
                <TableRow className="border-zinc-800">
                  <TableHead className="text-xs text-zinc-400">Time</TableHead>
                  <TableHead className="text-xs text-zinc-400">Severity</TableHead>
                  <TableHead className="text-xs text-zinc-400">Type</TableHead>
                  <TableHead className="text-xs text-zinc-400">Hunter</TableHead>
                  <TableHead className="text-xs text-zinc-400">Screen</TableHead>
                  <TableHead className="text-xs text-zinc-400">Incident Summary</TableHead>
                  <TableHead className="text-xs text-zinc-400 text-right">Action</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filtered.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-xs text-zinc-400">
                      No anomalies recorded for this filter. System health is optimal.
                    </TableCell>
                  </TableRow>
                ) : (
                  filtered.map((item: any) => {
                    const sev = item.severity?.toUpperCase();
                    const badgeVariant =
                      sev === "CRITICAL"
                        ? "bg-rose-950 text-rose-400 border-rose-800"
                        : sev === "WARNING"
                        ? "bg-amber-950 text-amber-400 border-amber-800"
                        : "bg-blue-950 text-blue-400 border-blue-800";

                    return (
                      <TableRow key={item.id} className="border-zinc-800/60 hover:bg-zinc-800/30">
                        <TableCell className="text-xs font-mono text-zinc-400 whitespace-nowrap">
                          {new Date(item.createdAt).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" })}
                        </TableCell>
                        <TableCell>
                          <Badge variant="outline" className={`text-[10px] font-mono border ${badgeVariant}`}>
                            {item.severity}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-xs font-mono text-zinc-300">
                          {item.anomalyType}
                        </TableCell>
                        <TableCell className="text-xs text-white font-medium">
                          {item.userHandle ? `@${item.userHandle}` : item.userId ? item.userId.substring(0, 8) : "Anonymous"}
                        </TableCell>
                        <TableCell className="text-xs text-cyan-400 font-mono">
                          {item.screen || "Global"}
                        </TableCell>
                        <TableCell className="text-xs text-zinc-300 max-w-md truncate" title={item.message}>
                          {item.message}
                        </TableCell>
                        <TableCell className="text-right">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => setSelectedAnomaly(item)}
                            className="h-7 text-xs text-cyan-400 hover:text-cyan-300 hover:bg-zinc-800"
                          >
                            <Eye className="h-3.5 w-3.5 mr-1" />
                            Inspect
                          </Button>
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </CardContent>
      </Card>

      {/* Anomaly Inspection Dialog */}
      <Dialog open={Boolean(selectedAnomaly)} onOpenChange={() => setSelectedAnomaly(null)}>
        <DialogContent className="max-w-2xl bg-zinc-950 border-zinc-800 text-white">
          <DialogHeader>
            <DialogTitle className="text-base font-bold text-white flex items-center gap-2">
              <Bug className="h-4 w-4 text-rose-400" />
              Incident Diagnostics #{selectedAnomaly?.id?.substring(0, 8)}
            </DialogTitle>
          </DialogHeader>
          {selectedAnomaly && (
            <div className="space-y-4 text-xs">
              <div className="grid grid-cols-2 gap-2 bg-zinc-900/60 p-3 rounded border border-zinc-800">
                <div>
                  <span className="text-zinc-400 block">Type:</span>
                  <span className="font-mono text-white">{selectedAnomaly.anomalyType}</span>
                </div>
                <div>
                  <span className="text-zinc-400 block">Screen:</span>
                  <span className="font-mono text-cyan-400">{selectedAnomaly.screen || "Global"}</span>
                </div>
                <div>
                  <span className="text-zinc-400 block">Hunter:</span>
                  <span className="font-medium text-white">{selectedAnomaly.userHandle ? `@${selectedAnomaly.userHandle}` : selectedAnomaly.userId || "Anonymous"}</span>
                </div>
                <div>
                  <span className="text-zinc-400 block">Timestamp:</span>
                  <span className="font-mono text-zinc-300">{new Date(selectedAnomaly.createdAt).toLocaleString()}</span>
                </div>
              </div>

              <div>
                <span className="text-zinc-400 block font-semibold mb-1">Message:</span>
                <div className="p-2.5 rounded bg-black/60 border border-zinc-800 font-mono text-zinc-200 break-words">
                  {selectedAnomaly.message}
                </div>
              </div>

              {selectedAnomaly.details && (
                <div>
                  <span className="text-zinc-400 block font-semibold mb-1">Payload & Diagnostic Context:</span>
                  <pre className="p-3 rounded bg-black border border-zinc-800 text-[11px] font-mono text-emerald-400 max-h-64 overflow-y-auto whitespace-pre-wrap">
                    {JSON.stringify(selectedAnomaly.details, null, 2)}
                  </pre>
                </div>
              )}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

/**
 * Compact App-First Hub Views (Consolidates 14+ intelligence tabs into 5 clean App Command Hubs)
 */
export function AppPulseUsersHub() {
  return (
    <Tabs defaultValue="pulse" className="space-y-4">
      <TabsList className="bg-zinc-900 border border-zinc-800">
        <TabsTrigger value="pulse">Day Pulse &amp; Drilldown</TabsTrigger>
        <TabsTrigger value="matrix">User Matrix &amp; Overrides</TabsTrigger>
      </TabsList>
      <TabsContent value="pulse"><MasterPulseView /></TabsContent>
      <TabsContent value="matrix"><MasterProgressMatrixView /></TabsContent>
    </Tabs>
  );
}

export function AppHealthIssuesHub() {
  return (
    <Tabs defaultValue="friction" className="space-y-4">
      <TabsList className="bg-zinc-900 border border-zinc-800">
        <TabsTrigger value="friction">Friction &amp; Stalls</TabsTrigger>
        <TabsTrigger value="anomalies">Live Anomalies</TabsTrigger>
        <TabsTrigger value="feedback">Feedback &amp; Bugs</TabsTrigger>
      </TabsList>
      <TabsContent value="friction"><MasterFrictionView /></TabsContent>
      <TabsContent value="anomalies"><MasterAnomaliesView /></TabsContent>
      <TabsContent value="feedback"><MasterFeedbackTriageView /></TabsContent>
    </Tabs>
  );
}

export function AppRetentionFunnelsHub() {
  return (
    <Tabs defaultValue="features" className="space-y-4">
      <TabsList className="bg-zinc-900 border border-zinc-800 flex-wrap h-auto">
        <TabsTrigger value="features">Feature Drop-offs &amp; ROI</TabsTrigger>
        <TabsTrigger value="streaks">Streak Death &amp; Penalty</TabsTrigger>
        <TabsTrigger value="churn">Churn Risk &amp; Rescue</TabsTrigger>
        <TabsTrigger value="personas">App Usage &amp; Personas</TabsTrigger>
      </TabsList>
      <TabsContent value="features"><MasterFeaturesView /></TabsContent>
      <TabsContent value="streaks"><MasterStreaksView /></TabsContent>
      <TabsContent value="churn"><MasterChurnView /></TabsContent>
      <TabsContent value="personas"><MasterUsageDeepView /></TabsContent>
    </Tabs>
  );
}

export function AppAiMonetizationHub() {
  return (
    <Tabs defaultValue="ai" className="space-y-4">
      <TabsList className="bg-zinc-900 border border-zinc-800">
        <TabsTrigger value="ai">AI Limits &amp; Costs</TabsTrigger>
        <TabsTrigger value="economy">Razorpay Store &amp; Economy</TabsTrigger>
        <TabsTrigger value="combat">Boss Raids &amp; ARISE</TabsTrigger>
      </TabsList>
      <TabsContent value="ai"><MasterAiLimitsView /></TabsContent>
      <TabsContent value="economy"><MasterEconomyView /></TabsContent>
      <TabsContent value="combat"><MasterCombatView /></TabsContent>
    </Tabs>
  );
}

export function AppControlsOtaHub() {
  return (
    <Tabs defaultValue="controls" className="space-y-4">
      <TabsList className="bg-zinc-900 border border-zinc-800">
        <TabsTrigger value="controls">APK Force Update &amp; Switches</TabsTrigger>
        <TabsTrigger value="push">Push All &amp; Audit Log</TabsTrigger>
      </TabsList>
      <TabsContent value="controls"><MasterControlsExportView /></TabsContent>
      <TabsContent value="push"><MasterPushAuditView /></TabsContent>
    </Tabs>
  );
}


