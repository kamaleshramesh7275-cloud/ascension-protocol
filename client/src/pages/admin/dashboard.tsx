import { useState, useEffect } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
    Trash2, Users, TrendingUp, Award, RefreshCw, Shield, ShoppingBag,
    Plus, Search, LogOut, LayoutDashboard, Settings, Activity, MessageSquare, Edit, Bell, Clock, Database, Download, Loader2, Map, Ban,
    ChevronUp, ChevronDown, Check, GitBranch, ChevronLeft, ChevronRight, Calendar, AlertTriangle,
    Cpu, Target, Flame, UserX, BarChart3, Coins, Swords, Zap, Globe
} from "lucide-react";
import { cn } from "@/lib/utils";
import { useLocation } from "wouter";
import { AdminNotificationComposer } from "@/components/admin-notification-composer";
import { AdminNotificationHistory } from "@/components/admin-notification-history";
import { NotificationsTab } from "@/components/admin-push-sender";
import { apiRequest } from "@/lib/queryClient";
import BridgePage from "./bridge";
import {
    AppPulseUsersHub,
    AppHealthIssuesHub,
    AppRetentionFunnelsHub,
    AppAiMonetizationHub,
    AppControlsOtaHub,
    MasterPulseView,
    MasterProgressMatrixView,
    MasterAiLimitsView,
    MasterFrictionView,
    MasterFeaturesView,
    MasterStreaksView,
    MasterChurnView,
    MasterUsageDeepView,
    MasterEconomyView,
    MasterCombatView,
    MasterControlsExportView,
    MasterFeedbackTriageView,
    MasterPushAuditView,
    MasterAnomaliesView,
} from "./components/master-command-center";

// Types
interface User {
    id: string;
    name: string;
    email: string;
    level: number;
    xp: number;
    tier: string;
    streak: number;
    createdAt: string;
    onboardingCompleted: boolean;
    coins: number;
    isPremium: boolean;
    role: string;
    strength?: number;
    agility?: number;
    stamina?: number;
    vitality?: number;
    intelligence?: number;
    willpower?: number;
    charisma?: number;
    isTrial?: boolean;
    trialEndsAt?: string;
    phone?: string;
}

interface PremiumRequest {
    id: string;
    userId: string;
    status: string;
    adminNotes: string | null;
    createdAt: string;
    resolvedAt: string | null;
    user: User;
}

interface Guild {
    id: string;
    name: string;
    description: string;
    memberCount: number;
    level: number;
}

interface ShopItem {
    id: string;
    name: string;
    type: string;
    cost: number;
    rarity: string;
}

interface Referral {
    id: string;
    referrer: {
        id: string;
        name: string;
        email: string;
    };
    referredUser: {
        id: string;
        name: string;
        email: string;
    };
    status: string;
    createdAt: string;
}

export default function AdminDashboard() {
    const [, setLocation] = useLocation();
    const queryClient = useQueryClient();

    // Authentication state
    // Authentication state
    const [isAuthenticated, setIsAuthenticated] = useState(() => {
        return sessionStorage.getItem("adminAuth") === "true";
    });
    const [password, setPassword] = useState("");

    // UI state
    const [activeTab, setActiveTab] = useState("app-pulse");
    const [searchTerm, setSearchTerm] = useState("");
    const [notification, setNotification] = useState<{ type: "success" | "error"; message: string } | null>(null);

    // New Item State
    const [newItem, setNewItem] = useState({ name: "", type: "avatar", cost: 100, rarity: "common", value: "", description: "" });

    // Telemetry State
    const [telemetryDate, setTelemetryDate] = useState<Date>(new Date());

    // User Edit State
    const [editingUser, setEditingUser] = useState<User | null>(null);
    const [editUserDialogOpen, setEditUserDialogOpen] = useState(false);

    // Quest Management State
    const [newQuest, setNewQuest] = useState({
        guildId: "",
        title: "",
        description: "",
        type: "collective_xp",
        targetValue: 1000,
        rewardXP: 50,
        rewardCoins: 10,
        dueAt: ""
    });

    // Roadmap Editor State
    const [editingRoadmap, setEditingRoadmap] = useState<any>(null);
    const [roadmapDialogOpen, setRoadmapDialogOpen] = useState(false);
    const [roadmapDetails, setRoadmapDetails] = useState<{ weeks: any[] } | null>(null);

    // Persist login
    // Persist login - Removed useEffect as we use lazy init
    // useEffect(() => {
    //     const stored = sessionStorage.getItem("adminAuth");
    //     if (stored === "true") setIsAuthenticated(true);
    // }, []);

    const getAdminHeaders = () => {
        const pwd = sessionStorage.getItem("adminPassword");
        return { "x-admin-password": pwd || "" };
    };

    // Queries
    const { data: users = [], isLoading: isLoadingUsers } = useQuery<User[]>({
        queryKey: ["/api/admin/users"],
        enabled: isAuthenticated,
        queryFn: async () => {
            const res = await apiRequest("GET", "/api/admin/users", undefined, getAdminHeaders());
            return res.json();
        },
    });

    const { data: guilds = [] } = useQuery<Guild[]>({
        queryKey: ["/api/admin/guilds"],
        enabled: isAuthenticated && (activeTab === "guilds" || activeTab === "overview" || activeTab === "quests"),
        queryFn: async () => {
            const res = await apiRequest("GET", "/api/admin/guilds", undefined, getAdminHeaders());
            return res.json();
        },
    });

    const { data: items = [] } = useQuery<ShopItem[]>({
        queryKey: ["/api/admin/items"],
        enabled: isAuthenticated && activeTab === "shop",
        queryFn: async () => {
            const res = await apiRequest("GET", "/api/admin/items", undefined, getAdminHeaders());
            return res.json();
        },
    });

    const { data: credentials = [] } = useQuery<any[]>({
        queryKey: ["/api/admin/users-credentials"],
        enabled: isAuthenticated && activeTab === "users",
        queryFn: async () => {
            const res = await apiRequest("GET", "/api/admin/users-credentials", undefined, getAdminHeaders());
            return res.json();
        },
    });

    const { data: guildMessages = [] } = useQuery<any[]>({
        queryKey: ["/api/admin/guild-messages"],
        enabled: isAuthenticated && activeTab === "chat",
        queryFn: async () => {
            const res = await apiRequest("GET", "/api/admin/guild-messages", undefined, getAdminHeaders());
            return res.json();
        },
    });

    const { data: allQuests = [] } = useQuery<any[]>({
        queryKey: ["/api/admin/quests"],
        enabled: isAuthenticated && activeTab === "quests",
        queryFn: async () => {
            const res = await apiRequest("GET", "/api/admin/quests", undefined, getAdminHeaders());
            return res.json();
        },
    });

    const { data: studyLogs = [] } = useQuery<any[]>({
        queryKey: ["/api/admin/study-logs"],
        enabled: isAuthenticated && activeTab === "study-logs",
        queryFn: async () => {
            const res = await apiRequest("GET", "/api/admin/study-logs", undefined, getAdminHeaders());
            return res.json();
        },
    });

    const { data: partnerships = [] } = useQuery<any[]>({
        queryKey: ["/api/admin/partners"],
        enabled: isAuthenticated && activeTab === "partners",
        queryFn: async () => {
            const res = await apiRequest("GET", "/api/admin/partners", undefined, getAdminHeaders());
            return res.json();
        },
    });

    const { data: premiumRequests = [] } = useQuery<PremiumRequest[]>({
        queryKey: ["/api/subscription/admin/requests"],
        enabled: isAuthenticated && activeTab === "requests",
        queryFn: async () => {
            const res = await apiRequest("GET", "/api/subscription/admin/requests", undefined, getAdminHeaders());
            return res.json();
        },
    });

    const { data: allRoadmaps = [], isLoading: isLoadingRoadmaps } = useQuery<any[]>({
        queryKey: ["/api/roadmap/admin/roadmaps"],
        enabled: isAuthenticated && activeTab === "roadmaps",
        queryFn: async () => {
            const res = await apiRequest("GET", "/api/roadmap/admin/roadmaps", undefined, getAdminHeaders());
            return res.json();
        },
    });

    const { data: referralData = { total: 0, referrals: [] } } = useQuery<{ total: number; referrals: Referral[] }>({
        queryKey: ["/api/referrals/admin/all"],
        enabled: isAuthenticated && activeTab === "referrals",
        queryFn: async () => {
            const res = await apiRequest("GET", "/api/referrals/admin/all", undefined, getAdminHeaders());
            return res.json();
        },
    });

    const { data: telemetryStats } = useQuery<any>({
        queryKey: ["/api/admin/telemetry-stats", telemetryDate.toISOString()],
        enabled: isAuthenticated && activeTab === "overview",
        queryFn: async () => {
            const dateStr = telemetryDate.toISOString();
            const res = await apiRequest("GET", `/api/admin/telemetry-stats?date=${encodeURIComponent(dateStr)}`, undefined, getAdminHeaders());
            return res.json();
        },
    });

    const { data: templateStats, isLoading: templateStatsLoading } = useQuery<{
        funnel: { event: string; count: number }[];
        byCountry: { country: string; country_code: string; views: number; see_inside: number; emails: number; checkouts: number; paid: number }[];
        byProduct: { product_id: string; see_inside: number; emails: number; checkouts: number; paid: number }[];
        orders?: { buyer_email: string; product_id: string; status: string; amount_paise: number; currency: string; created_at: string }[];
    }>({
        queryKey: ["/api/templates/stats"],
        enabled: isAuthenticated && activeTab === "template-analytics",
        queryFn: async () => {
            const res = await apiRequest("GET", "/api/templates/stats?key=ascension_stats_2026", undefined, getAdminHeaders());
            return res.json();
        },
    });

    const updateRoadmapWeekMutation = useMutation({
        mutationFn: async ({ weekId, updates }: { weekId: string; updates: any }) => {
            const res = await apiRequest("PATCH", `/api/roadmap/admin/roadmap-weeks/${weekId}`, updates, getAdminHeaders());
            return res.json();
        },
        onSuccess: () => {
            if (editingRoadmap) fetchRoadmapDetails(editingRoadmap.id);
            showNotification("success", "Week updated successfully");
        },
    });

    const updateRoadmapTaskMutation = useMutation({
        mutationFn: async ({ taskId, updates }: { taskId: string; updates: any }) => {
            const res = await apiRequest("PATCH", `/api/roadmap/admin/roadmap-tasks/${taskId}`, updates, getAdminHeaders());
            return res.json();
        },
        onSuccess: () => {
            if (editingRoadmap) fetchRoadmapDetails(editingRoadmap.id);
            showNotification("success", "Task updated successfully");
        },
    });

    const createRoadmapTaskMutation = useMutation({
        mutationFn: async (task: any) => {
            const res = await apiRequest("POST", "/api/roadmap/admin/roadmap-tasks", task, getAdminHeaders());
            return res.json();
        },
        onSuccess: () => {
            if (editingRoadmap) fetchRoadmapDetails(editingRoadmap.id);
            showNotification("success", "Task added successfully");
        },
    });

    const updateRoadmapMutation = useMutation({
        mutationFn: async ({ roadmapId, updates }: { roadmapId: string; updates: any }) => {
            const res = await apiRequest("PATCH", `/api/roadmap/admin/roadmaps/${roadmapId}`, updates, getAdminHeaders());
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/roadmap/admin/roadmaps"] });
            showNotification("success", "Roadmap updated successfully");
        },
    });

    const bulkUpdateRoadmapTasksMutation = useMutation({
        mutationFn: async ({ roadmapId, weekId, dayNumber, completed }: { roadmapId: string; weekId?: string; dayNumber?: number; completed: boolean }) => {
            const res = await apiRequest("POST", `/api/roadmap/admin/roadmaps/${roadmapId}/bulk`, { weekId, dayNumber, completed }, getAdminHeaders());
            return res.json();
        },
        onSuccess: () => {
            if (editingRoadmap) fetchRoadmapDetails(editingRoadmap.id);
            showNotification("success", "Bulk update completed");
        },
    });

    const deleteRoadmapTaskMutation = useMutation({
        mutationFn: async (taskId: string) => {
            await apiRequest("DELETE", `/api/roadmap/admin/roadmap-tasks/${taskId}`, undefined, getAdminHeaders());
        },
        onSuccess: () => {
            if (editingRoadmap) fetchRoadmapDetails(editingRoadmap.id);
            showNotification("success", "Task deleted successfully");
        },
    });

    const fetchRoadmapDetails = async (roadmapId: string) => {
        try {
            const res = await apiRequest("GET", `/api/roadmap/admin/roadmaps/${roadmapId}`, undefined, getAdminHeaders());
            const data = await res.json();
            setRoadmapDetails(data);
        } catch (err) {
            console.error("Failed to fetch roadmap details:", err);
            showNotification("error", "Failed to load roadmap details");
        }
    };

    useEffect(() => {
        if (editingRoadmap) {
            fetchRoadmapDetails(editingRoadmap.id);
        } else {
            setRoadmapDetails(null);
        }
    }, [editingRoadmap]);

    // Mutations
    const deleteUserMutation = useMutation({
        mutationFn: async (id: string) => {
            await apiRequest("DELETE", `/api/admin/users/${id}`, undefined, getAdminHeaders());
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
            showNotification("success", "User deleted successfully");
        },
        onError: () => showNotification("error", "Failed to delete user"),
    });

    const deleteGuildMutation = useMutation({
        mutationFn: async (id: string) => {
            await apiRequest("DELETE", `/api/admin/guilds/${id}`, undefined, getAdminHeaders());
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/admin/guilds"] });
            showNotification("success", "Guild deleted successfully");
        },
    });

    const createItemMutation = useMutation({
        mutationFn: async (item: any) => {
            await apiRequest("POST", "/api/admin/items", item, getAdminHeaders());
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/admin/items"] });
            showNotification("success", "Item created successfully");
            setNewItem({ name: "", type: "avatar", cost: 100, rarity: "common", value: "", description: "" });
        },
    });

    const deleteItemMutation = useMutation({
        mutationFn: async (id: string) => {
            await apiRequest("DELETE", `/api/admin/items/${id}`, undefined, getAdminHeaders());
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/admin/items"] });
            showNotification("success", "Item deleted successfully");
        },
    });

    const updateUserMutation = useMutation({
        mutationFn: async ({ userId, updates }: { userId: string; updates: any }) => {
            const res = await apiRequest("PATCH", `/api/admin/users/${userId}`, updates, getAdminHeaders());
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
            queryClient.invalidateQueries({ queryKey: ["/api/subscription/status"] });
            queryClient.invalidateQueries({ queryKey: ["/api/subscription/admin/requests"] });
            queryClient.invalidateQueries({ queryKey: ["/api/user"] }); // Invalidate user's own query cache
            showNotification("success", "User updated successfully");
            setEditUserDialogOpen(false);
        },
        onError: () => showNotification("error", "Failed to update user"),
    });

    const activatePremiumMutation = useMutation({
        mutationFn: async (userId: string) => {
            const res = await apiRequest("POST", "/api/subscription/admin/activate", { userId }, getAdminHeaders());
            return res.json();
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
            queryClient.invalidateQueries({ queryKey: ["/api/user"] }); // Invalidate user's own query cache
            showNotification("success", data.message || "Premium activated for 30 days");
        },
        onError: () => showNotification("error", "Failed to activate premium"),
    });

    const createQuestMutation = useMutation({
        mutationFn: async (quest: any) => {
            const res = await apiRequest("POST", `/api/admin/guilds/${quest.guildId}/quests`, quest, getAdminHeaders());
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/admin/quests"] });
            showNotification("success", "Quest created successfully");
            setNewQuest({
                guildId: "",
                title: "",
                description: "",
                type: "collective_xp",
                targetValue: 1000,
                rewardXP: 50,
                rewardCoins: 10,
                dueAt: ""
            });
        },
        onError: () => showNotification("error", "Failed to create quest"),
    });

    const deleteQuestMutation = useMutation({
        mutationFn: async (questId: string) => {
            await apiRequest("DELETE", `/api/admin/quests/${questId}`, undefined, getAdminHeaders());
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/admin/quests"] });
            showNotification("success", "Quest deleted successfully");
        },
        onError: () => showNotification("error", "Failed to delete quest"),
    });

    const restoreBackupMutation = useMutation({
        mutationFn: async (file: File) => {
            const text = await file.text();
            const json = JSON.parse(text);
            const res = await apiRequest("POST", "/api/admin/backup/restore", json, getAdminHeaders());
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries();
            showNotification("success", "Data restored successfully");
        },
        onError: () => showNotification("error", "Failed to restore data"),
    });

    const createBackupMutation = useMutation({
        mutationFn: async () => {
            const res = await apiRequest("POST", "/api/admin/backup/create", undefined, getAdminHeaders());
            return res.json();
        },
        onSuccess: () => showNotification("success", "Backup created successfully"),
        onError: () => showNotification("error", "Failed to create backup"),
    });

    const resolveRequestMutation = useMutation({
        mutationFn: async ({ requestId, status, adminNotes }: { requestId: string; status: "approved" | "rejected"; adminNotes?: string }) => {
            const res = await apiRequest("POST", `/api/subscription/admin/requests/${requestId}/resolve`, { status, adminNotes }, getAdminHeaders());
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/subscription/admin/requests"] });
            queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
            showNotification("success", "Request resolved successfully");
        },
        onError: () => showNotification("error", "Failed to resolve request"),
    });

    const syncReferralsMutation = useMutation({
        mutationFn: async () => {
            const res = await apiRequest("POST", "/api/referrals/admin/backfill", undefined, getAdminHeaders());
            return res.json();
        },
        onSuccess: (data) => {
            queryClient.invalidateQueries({ queryKey: ["/api/referrals/admin/all"] });
            showNotification("success", `Referral data synced! Created ${data.created} records.`);
        },
        onError: () => showNotification("error", "Failed to sync referral data"),
    });

    // Helpers
    const showNotification = (type: "success" | "error", message: string) => {
        setNotification({ type, message });
        setTimeout(() => setNotification(null), 3000);
    };

    const handleLogin = async (e: React.FormEvent) => {
        e.preventDefault();
        try {
            const res = await apiRequest("POST", "/api/admin/login", { password });

            if (res.ok) {
                setIsAuthenticated(true);
                sessionStorage.setItem("adminAuth", "true");
                sessionStorage.setItem("adminPassword", password); // Store for headers
                showNotification("success", "Logged in successfully");
            } else {
                showNotification("error", "Invalid password");
            }
        } catch (err) {
            showNotification("error", "Login failed");
        }
    };

    const userList = Array.isArray(users) ? users : [];
    const guildList = Array.isArray(guilds) ? guilds : [];

    const filteredUsers = userList.filter(u =>
        (u.name || "").toLowerCase().includes(searchTerm.toLowerCase()) ||
        (u.email || "").toLowerCase().includes(searchTerm.toLowerCase())
    );

    // Stats
    const stats = {
        totalUsers: userList.length,
        totalGuilds: guildList.length,
        totalXP: userList.reduce((acc, u) => acc + (u.xp || 0), 0),
        activeUsers: userList.filter(u => u.createdAt && new Date(u.createdAt).getTime() > Date.now() - 7 * 24 * 60 * 60 * 1000).length
    };

    if (isAuthenticated && isLoadingUsers) {
        return (
            <div className="min-h-screen bg-black flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-purple-500" />
            </div>
        );
    }

    if (!isAuthenticated) {
        return (
            <div className="min-h-screen flex items-center justify-center bg-black text-white relative overflow-hidden">
                <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1451187580459-43490279c0fa?q=80&w=2072&auto=format&fit=crop')] bg-cover opacity-20" />
                <Card className="w-full max-w-md bg-zinc-900/90 border-zinc-800 backdrop-blur-xl relative z-10">
                    <CardHeader>
                        <CardTitle className="text-3xl text-center font-bold bg-clip-text text-transparent bg-gradient-to-r from-purple-400 to-blue-500">
                            Admin Command
                        </CardTitle>
                        <CardDescription className="text-center text-zinc-400">Restricted Access Protocol</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <form onSubmit={handleLogin} className="space-y-4">
                            <Input
                                type="password"
                                placeholder="Enter access code"
                                value={password}
                                onChange={(e) => setPassword(e.target.value)}
                                className="bg-black/50 border-zinc-700 text-center text-lg tracking-widest"
                                autoFocus
                            />
                            <Button type="submit" className="w-full bg-purple-600 hover:bg-purple-700 transition-all duration-300">
                                Authenticate
                            </Button>
                        </form>
                    </CardContent>
                </Card>
            </div>
        );
    }

    return (
        <div className="min-h-screen bg-black text-white flex">
            {/* Sidebar */}
            <div
                className="w-64 border-r border-zinc-800 bg-zinc-900/50 backdrop-blur-xl p-6 flex flex-col gap-6 fixed h-full z-20"
            >
                <div className="flex items-center gap-2 px-2">
                    <Shield className="w-8 h-8 text-purple-500" />
                    <span className="font-bold text-xl tracking-tight">Admin<span className="text-purple-500">OS</span></span>
                </div>

                <nav className="flex flex-col gap-2 flex-1 overflow-y-auto pr-1">
                    {[
                        { id: "app-pulse", icon: Activity, label: "Day Pulse & Users" },
                        { id: "app-health", icon: AlertTriangle, label: "App Health & Issues" },
                        { id: "app-retention", icon: Target, label: "Retention & Funnels" },
                        { id: "app-monetization", icon: Coins, label: "AI & Monetization" },
                        { id: "template-analytics", icon: Globe, label: "Template Analytics" },
                        { id: "app-controls", icon: Shield, label: "App Controls & OTA" },
                        { id: "users", icon: Users, label: "Raw User CRUD" },
                    ].map((item) => (
                        <button
                            key={item.id}
                            onClick={() => setActiveTab(item.id)}
                            className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all duration-200 ${activeTab === item.id
                                ? "bg-purple-500/20 text-purple-400 border border-purple-500/30"
                                : "text-zinc-400 hover:bg-zinc-800 hover:text-white"
                                }`}
                        >
                            <item.icon className="w-5 h-5" />
                            <span className="font-medium">{item.label}</span>
                        </button>
                    ))}
                </nav>

                <div className="mt-auto">
                    <Button
                        variant="ghost"
                        className="w-full justify-start text-red-400 hover:text-red-300 hover:bg-red-900/20"
                        onClick={() => {
                            sessionStorage.removeItem("adminAuth");
                            sessionStorage.removeItem("adminPassword");
                            setIsAuthenticated(false);
                        }}
                    >
                        <LogOut className="w-5 h-5 mr-3" /> Logout
                    </Button>
                </div>
            </div>

            {/* Main Content */}
            <div className="flex-1 ml-64 p-8 relative">
                {/* Background Gradients */}
                <div className="fixed top-0 left-0 w-full h-full bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-purple-900/20 via-black to-black pointer-events-none -z-10" />

                {/* Notification Toast */}
                {notification && (
                    <div
                        className={`fixed top-4 right-4 px-6 py-4 rounded-lg shadow-2xl z-50 flex items-center gap-3 border ${notification.type === "success"
                            ? "bg-green-900/90 border-green-700 text-green-200"
                            : "bg-red-900/90 border-red-700 text-red-200"
                            }`}
                    >
                        {notification.type === "success" ? <Award className="w-5 h-5" /> : <Shield className="w-5 h-5" />}
                        <span className="font-medium">{notification.message}</span>
                    </div>
                )}

                {/* Content Area */}
                <div className="max-w-6xl mx-auto">
                    <header className="mb-8 flex justify-between items-center">
                        <div>
                            <h1 className="text-3xl font-bold text-white mb-2 capitalize">{activeTab}</h1>
                            <p className="text-zinc-400">System Status: <span className="text-green-400">Operational</span></p>
                        </div>
                        <div className="flex gap-3">
                            {activeTab === "referrals" && (
                                <Button
                                    variant="outline"
                                    onClick={() => syncReferralsMutation.mutate()}
                                    disabled={syncReferralsMutation.isPending}
                                    className="border-blue-700/50 hover:bg-blue-900/20 text-blue-400"
                                >
                                    {syncReferralsMutation.isPending ? <Loader2 className="w-4 h-4 mr-2 animate-spin" /> : <Database className="w-4 h-4 mr-2" />}
                                    Sync Old Data
                                </Button>
                            )}
                            <Button variant="outline" onClick={() => queryClient.invalidateQueries()} className="border-zinc-700 hover:bg-zinc-800">
                                <RefreshCw className="w-4 h-4 mr-2" /> Refresh Data
                            </Button>
                            <Button onClick={() => setLocation("/")}>
                                View Live Site
                            </Button>
                        </div>
                    </header>

                    {activeTab === "template-analytics" && (
                        <div className="space-y-6">
                            <div className="flex flex-wrap items-center justify-between gap-3">
                                <p className="text-sm text-zinc-400">
                                    Live visitor countries, See Inside clicks, email captures, and Razorpay checkouts from <span className="text-sky-400 font-mono">/templates</span>.
                                </p>
                                <Button
                                    variant="outline"
                                    className="border-sky-700/50 text-sky-400 hover:bg-sky-900/20"
                                    onClick={() => window.open("/templates", "_blank")}
                                >
                                    Open Storefront (/templates)
                                </Button>
                            </div>

                            {templateStatsLoading ? (
                                <div className="flex items-center gap-2 text-zinc-400 py-10">
                                    <Loader2 className="w-5 h-5 animate-spin" /> Loading template analytics...
                                </div>
                            ) : (
                                <>
                                    <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
                                        {(() => {
                                            const map: Record<string, number> = {};
                                            (templateStats?.funnel || []).forEach((r) => { map[r.event] = Number(r.count || 0); });
                                            return [
                                                { label: "Page Views", val: map.page_view || 0, color: "text-sky-400" },
                                                { label: "See Inside", val: map.see_inside || 0, color: "text-purple-400" },
                                                { label: "Emails Captured", val: map.email_entered || 0, color: "text-amber-400" },
                                                { label: "Checkouts", val: map.checkout_started || 0, color: "text-blue-400" },
                                                { label: "Paid Orders", val: map.paid || 0, color: "text-emerald-400" },
                                            ].map((k) => (
                                                <Card key={k.label} className="bg-zinc-900/60 border-zinc-800">
                                                    <CardHeader className="pb-2">
                                                        <CardDescription className="text-xs uppercase">{k.label}</CardDescription>
                                                        <CardTitle className={`text-3xl font-bold ${k.color}`}>{k.val}</CardTitle>
                                                    </CardHeader>
                                                </Card>
                                            ));
                                        })()}
                                    </div>

                                    <Card className="bg-zinc-900/60 border-zinc-800">
                                        <CardHeader>
                                            <CardTitle className="text-lg">Traffic by Country</CardTitle>
                                            <CardDescription>Visitor breakdown across countries and funnel steps</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <Table>
                                                <TableHeader>
                                                    <TableRow className="border-zinc-800">
                                                        <TableHead>Country</TableHead>
                                                        <TableHead>Code</TableHead>
                                                        <TableHead>Views</TableHead>
                                                        <TableHead>See Inside</TableHead>
                                                        <TableHead>Emails</TableHead>
                                                        <TableHead>Checkouts</TableHead>
                                                        <TableHead>Paid</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {(templateStats?.byCountry || []).length === 0 ? (
                                                        <TableRow className="border-zinc-800">
                                                            <TableCell colSpan={7} className="text-center text-zinc-500 py-6">No country traffic logged yet.</TableCell>
                                                        </TableRow>
                                                    ) : (
                                                        (templateStats?.byCountry || []).map((c) => (
                                                            <TableRow key={`${c.country}-${c.country_code}`} className="border-zinc-800">
                                                                <TableCell className="font-medium text-white">{c.country}</TableCell>
                                                                <TableCell><Badge variant="outline" className="border-zinc-700 text-zinc-300">{c.country_code}</Badge></TableCell>
                                                                <TableCell>{c.views}</TableCell>
                                                                <TableCell>{c.see_inside}</TableCell>
                                                                <TableCell>{c.emails}</TableCell>
                                                                <TableCell>{c.checkouts}</TableCell>
                                                                <TableCell className="font-bold text-emerald-400">{c.paid}</TableCell>
                                                            </TableRow>
                                                        ))
                                                    )}
                                                </TableBody>
                                            </Table>
                                        </CardContent>
                                    </Card>

                                    <Card className="bg-zinc-900/60 border-zinc-800">
                                        <CardHeader>
                                            <CardTitle className="text-lg">Performance by Template</CardTitle>
                                            <CardDescription>Interest &amp; conversion per Notion OS product</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <Table>
                                                <TableHeader>
                                                    <TableRow className="border-zinc-800">
                                                        <TableHead>Template ID</TableHead>
                                                        <TableHead>See Inside</TableHead>
                                                        <TableHead>Emails</TableHead>
                                                        <TableHead>Checkouts</TableHead>
                                                        <TableHead>Paid</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {(templateStats?.byProduct || []).length === 0 ? (
                                                        <TableRow className="border-zinc-800">
                                                            <TableCell colSpan={5} className="text-center text-zinc-500 py-6">No template interactions logged yet.</TableCell>
                                                        </TableRow>
                                                    ) : (
                                                        (templateStats?.byProduct || []).map((p) => (
                                                            <TableRow key={p.product_id} className="border-zinc-800">
                                                                <TableCell className="font-mono text-sky-400">{p.product_id}</TableCell>
                                                                <TableCell>{p.see_inside}</TableCell>
                                                                <TableCell>{p.emails}</TableCell>
                                                                <TableCell>{p.checkouts}</TableCell>
                                                                <TableCell className="font-bold text-emerald-400">{p.paid}</TableCell>
                                                            </TableRow>
                                                        ))
                                                    )}
                                                </TableBody>
                                            </Table>
                                        </CardContent>
                                    </Card>

                                    <Card className="bg-zinc-900/60 border-zinc-800">
                                        <CardHeader className="flex flex-row items-center justify-between gap-4">
                                            <div>
                                                <CardTitle className="text-lg">Captured Buyer Emails &amp; Orders</CardTitle>
                                                <CardDescription>All emails submitted in /templates &amp; kit checkouts</CardDescription>
                                            </div>
                                            {(templateStats?.orders || []).length > 0 && (
                                                <Button
                                                    variant="outline"
                                                    size="sm"
                                                    className="border-amber-600/50 text-amber-400 hover:bg-amber-900/20"
                                                    onClick={() => {
                                                        const unique = Array.from(new Set((templateStats?.orders || []).map((o) => o.buyer_email).filter(Boolean)));
                                                        navigator.clipboard.writeText(unique.join(", "));
                                                        showNotification("success", `Copied ${unique.length} email(s)`);
                                                    }}
                                                >
                                                    Copy All Emails
                                                </Button>
                                            )}
                                        </CardHeader>
                                        <CardContent>
                                            <Table>
                                                <TableHeader>
                                                    <TableRow className="border-zinc-800">
                                                        <TableHead>Email</TableHead>
                                                        <TableHead>Product</TableHead>
                                                        <TableHead>Status</TableHead>
                                                        <TableHead>Amount</TableHead>
                                                        <TableHead>Date</TableHead>
                                                    </TableRow>
                                                </TableHeader>
                                                <TableBody>
                                                    {(templateStats?.orders || []).length === 0 ? (
                                                        <TableRow className="border-zinc-800">
                                                            <TableCell colSpan={5} className="text-center text-zinc-500 py-6">No buyer emails recorded yet.</TableCell>
                                                        </TableRow>
                                                    ) : (
                                                        (templateStats?.orders || []).map((o, idx) => (
                                                            <TableRow key={`${o.buyer_email}-${idx}`} className="border-zinc-800">
                                                                <TableCell className="font-medium text-amber-300">{o.buyer_email}</TableCell>
                                                                <TableCell className="font-mono text-sky-400">{o.product_id}</TableCell>
                                                                <TableCell>
                                                                    <Badge className={o.status === "paid" ? "bg-emerald-500/20 text-emerald-400" : "bg-zinc-800 text-zinc-300"}>
                                                                        {o.status}
                                                                    </Badge>
                                                                </TableCell>
                                                                <TableCell>{o.currency} {(Number(o.amount_paise || 0) / 100).toFixed(0)}</TableCell>
                                                                <TableCell className="text-zinc-400 text-xs">{o.created_at ? new Date(o.created_at).toLocaleString() : "-"}</TableCell>
                                                            </TableRow>
                                                        ))
                                                    )}
                                                </TableBody>
                                            </Table>
                                        </CardContent>
                                    </Card>
                                </>
                            )}
                        </div>
                    )}

                    {activeTab === "overview" && (
                        <>
                        <div
                            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6"
                        >
                            {[
                                { label: "Total Users", value: stats.totalUsers, icon: Users, color: "text-blue-500" },
                                { label: "Total XP Generated", value: stats.totalXP.toLocaleString(), icon: Award, color: "text-yellow-500" },
                                // { label: "Active Guilds", value: stats.totalGuilds, icon: Activity, color: "text-green-500" },
                                { label: "System Load", value: "Low", icon: TrendingUp, color: "text-purple-500" },
                            ].map((stat, idx) => (
                                <Card key={idx} className="bg-zinc-900/50 border-zinc-800 backdrop-blur-sm hover:bg-zinc-900 transition-colors">
                                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                                        <CardTitle className="text-sm font-medium text-zinc-400">{stat.label}</CardTitle>
                                        <stat.icon className={`w-4 h-4 ${stat.color}`} />
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-3xl font-bold text-white">{stat.value}</div>
                                    </CardContent>
                                </Card>
                            ))}

                            {/* Recent Activity Feed Placeholder */}
                            <Card className="col-span-full md:col-span-2 bg-zinc-900/50 border-zinc-800">
                                <CardHeader>
                                    <CardTitle>System Logs</CardTitle>
                                </CardHeader>
                                <CardContent>
                                    <div className="space-y-4">
                                        {[1, 2, 3].map((i) => (
                                            <div key={i} className="flex items-center gap-4 text-sm text-zinc-400 border-b border-zinc-800 pb-2 last:border-0">
                                                <span className="text-xs font-mono text-zinc-600">{new Date().toLocaleTimeString()}</span>
                                                <span>System check completed successfully.</span>
                                            </div>
                                        ))}
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                        
                        <div className="mt-12 space-y-6">
                            <div className="flex justify-between items-center mb-4">
                                <h2 className="text-2xl font-bold">Analytics Dashboard</h2>
                                <div className="flex items-center gap-4 bg-zinc-900/50 p-2 rounded-lg border border-zinc-800">
                                    <Button 
                                        variant="ghost" 
                                        size="sm" 
                                        onClick={() => {
                                            const prev = new Date(telemetryDate);
                                            prev.setDate(prev.getDate() - 1);
                                            setTelemetryDate(prev);
                                        }}
                                        className="h-8 w-8 p-0"
                                    >
                                        <ChevronLeft className="h-4 w-4" />
                                    </Button>
                                    <div className="flex items-center gap-2 min-w-[140px] justify-center">
                                        <Calendar className="h-4 w-4 text-purple-400" />
                                        <span className="font-medium text-sm">
                                            {telemetryDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}
                                        </span>
                                    </div>
                                    <Button 
                                        variant="ghost" 
                                        size="sm" 
                                        onClick={() => {
                                            const next = new Date(telemetryDate);
                                            next.setDate(next.getDate() + 1);
                                            // Only allow up to today
                                            if (next.toDateString() !== new Date(new Date().getTime() + 86400000).toDateString()) {
                                                setTelemetryDate(next);
                                            }
                                        }}
                                        disabled={telemetryDate.toDateString() === new Date().toDateString()}
                                        className="h-8 w-8 p-0"
                                    >
                                        <ChevronRight className="h-4 w-4" />
                                    </Button>
                                </div>
                            </div>
                            
                            <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
                                <Card className="bg-zinc-900/50 border-zinc-800">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm text-zinc-400">Total Users</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-3xl font-bold text-white">{telemetryStats?.totalUsers || 0}</div>
                                    </CardContent>
                                </Card>
                                <Card className="bg-zinc-900/50 border-zinc-800">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm text-zinc-400">Active Users</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-3xl font-bold text-green-500">{telemetryStats?.activeTodayCount || 0}</div>
                                    </CardContent>
                                </Card>
                                <Card className="bg-zinc-900/50 border-zinc-800">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm text-zinc-400">Most Used Tab</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-xl font-bold text-blue-400 capitalize">{telemetryStats?.mostUsedTab?.name || "None"}</div>
                                        <div className="text-xs text-zinc-500 mt-1">Total time: {Math.round((telemetryStats?.mostUsedTab?.count || 0) / 60)} mins</div>
                                    </CardContent>
                                </Card>
                                <Card className="bg-zinc-900/50 border-zinc-800">
                                    <CardHeader className="pb-2">
                                        <CardTitle className="text-sm text-zinc-400">Most Used Feature</CardTitle>
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-xl font-bold text-purple-400 capitalize">{telemetryStats?.mostUsedFeature?.name || "None"}</div>
                                        <div className="text-xs text-zinc-500 mt-1">{telemetryStats?.mostUsedFeature?.count || 0} uses</div>
                                    </CardContent>
                                </Card>
                            </div>

                            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                                <Card className="bg-zinc-900/50 border-zinc-800">
                                    <CardHeader>
                                        <CardTitle>Tab Usage</CardTitle>
                                        <CardDescription>Average time spent per tab</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <Table>
                                            <TableHeader>
                                                <TableRow className="border-zinc-800">
                                                    <TableHead>Tab Name</TableHead>
                                                    <TableHead className="text-right">Total Time</TableHead>
                                                    <TableHead className="text-right">Avg Time</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {telemetryStats?.tabUsageStats?.map((stat: any, i: number) => (
                                                    <TableRow key={i} className="border-zinc-800">
                                                        <TableCell className="font-medium capitalize">{stat.name}</TableCell>
                                                        <TableCell className="text-right">{Math.round(stat.totalTime / 60)}m</TableCell>
                                                        <TableCell className="text-right">{Math.round(stat.avgTime / 60)}m</TableCell>
                                                    </TableRow>
                                                ))}
                                                {(!telemetryStats?.tabUsageStats || telemetryStats.tabUsageStats.length === 0) && (
                                                    <TableRow className="border-zinc-800">
                                                        <TableCell colSpan={3} className="text-center text-zinc-500 py-4">No data available</TableCell>
                                                    </TableRow>
                                                )}
                                            </TableBody>
                                        </Table>
                                    </CardContent>
                                </Card>

                                <Card className="bg-zinc-900/50 border-zinc-800">
                                    <CardHeader>
                                        <CardTitle>Feature Usage</CardTitle>
                                        <CardDescription>Most frequently used features</CardDescription>
                                    </CardHeader>
                                    <CardContent>
                                        <Table>
                                            <TableHeader>
                                                <TableRow className="border-zinc-800">
                                                    <TableHead>Feature Name</TableHead>
                                                    <TableHead className="text-right">Uses</TableHead>
                                                </TableRow>
                                            </TableHeader>
                                            <TableBody>
                                                {telemetryStats?.featureUsageStats?.sort((a: any, b: any) => b.useCount - a.useCount).map((stat: any, i: number) => (
                                                    <TableRow key={i} className="border-zinc-800">
                                                        <TableCell className="font-medium capitalize">{stat.name.replace(/_/g, " ")}</TableCell>
                                                        <TableCell className="text-right">{stat.useCount}</TableCell>
                                                    </TableRow>
                                                ))}
                                                {(!telemetryStats?.featureUsageStats || telemetryStats.featureUsageStats.length === 0) && (
                                                    <TableRow className="border-zinc-800">
                                                        <TableCell colSpan={2} className="text-center text-zinc-500 py-4">No data available</TableCell>
                                                    </TableRow>
                                                )}
                                            </TableBody>
                                        </Table>
                                    </CardContent>
                                </Card>
                            </div>

                            <Card className="bg-zinc-900/50 border-zinc-800 mt-6">
                                <CardHeader>
                                    <CardTitle>Active Users</CardTitle>
                                    <CardDescription>Users who logged in and their activity duration on {telemetryDate.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' })}</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="border-zinc-800">
                                                <TableHead>User</TableHead>
                                                <TableHead>Email</TableHead>
                                                <TableHead>Last Active</TableHead>
                                                <TableHead className="text-right">Total Duration</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {telemetryStats?.activeTodayUsers?.map((user: any) => (
                                                <TableRow key={user.id} className="border-zinc-800">
                                                    <TableCell className="font-medium">{user.name || 'Anonymous'}</TableCell>
                                                    <TableCell>{user.email}</TableCell>
                                                    <TableCell>{new Date(user.lastActive).toLocaleTimeString()}</TableCell>
                                                    <TableCell className="text-right">{Math.round(user.totalDurationToday / 60)}m</TableCell>
                                                </TableRow>
                                            ))}
                                            {(!telemetryStats?.activeTodayUsers || telemetryStats.activeTodayUsers.length === 0) && (
                                                <TableRow className="border-zinc-800">
                                                    <TableCell colSpan={4} className="text-center text-zinc-500 py-4">No active users on this date</TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        </div>
                        </>
                    )}

                    {activeTab === "users" && (
                        <div
                            className="space-y-6"
                        >
                            <div className="flex gap-4">
                                <div className="relative flex-1">
                                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-zinc-500" />
                                    <Input
                                        placeholder="Search users..."
                                        value={searchTerm}
                                        onChange={(e) => setSearchTerm(e.target.value)}
                                        className="bg-zinc-900 border-zinc-800 pl-10"
                                    />
                                </div>
                            </div>

                            <Card className="bg-zinc-900/50 border-zinc-800">
                                <Table>
                                    <TableHeader>
                                        <TableRow className="border-zinc-800 hover:bg-zinc-900">
                                            <TableHead>User</TableHead>
                                            <TableHead>Phone</TableHead>
                                            <TableHead>Level</TableHead>
                                            <TableHead>Tier</TableHead>
                                            <TableHead>Coins</TableHead>
                                            <TableHead>Premium</TableHead>
                                            <TableHead>Trial Status</TableHead>
                                            <TableHead>Password</TableHead>
                                            <TableHead className="text-right">Actions</TableHead>
                                        </TableRow>
                                    </TableHeader>
                                    <TableBody>
                                        {filteredUsers.map((user) => {
                                            const cred = credentials.find((c: any) => c.userId === user.id);
                                            return (
                                                <TableRow key={user.id} className="border-zinc-800 hover:bg-zinc-800/50">
                                                    <TableCell>
                                                        <div>
                                                            <div className="font-medium text-white">{user.name}</div>
                                                            <div className="text-xs text-zinc-500">{user.email}</div>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell>
                                                        <span className="text-sm text-zinc-300">{user.phone || '—'}</span>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline" className="bg-blue-900/20 text-blue-400 border-blue-800">
                                                            Lv {user.level}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline" className="bg-purple-900/20 text-purple-400 border-purple-800">
                                                            {user.tier}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell className="text-yellow-500 font-mono">{user.coins}</TableCell>
                                                    <TableCell>
                                                        {user.isPremium ? (
                                                            <Badge className="bg-gradient-to-r from-yellow-500 to-amber-600 text-black font-bold">
                                                                PREMIUM
                                                            </Badge>
                                                        ) : (
                                                            <Badge variant="outline" className="text-zinc-500 border-zinc-800">
                                                                Standard
                                                            </Badge>
                                                        )}
                                                    </TableCell>
                                                    <TableCell>
                                                        {user.isPremium ? (
                                                            <span className="text-zinc-500">-</span>
                                                        ) : !user.isTrial || !user.trialEndsAt ? (
                                                            <Badge variant="destructive" className="bg-red-900/20 text-red-400 border-red-800">Expired</Badge>
                                                        ) : (
                                                            (() => {
                                                                const end = new Date(user.trialEndsAt);
                                                                const now = new Date();
                                                                const diff = end.getTime() - now.getTime();
                                                                if (diff <= 0) return <Badge variant="destructive" className="bg-red-900/20 text-red-400 border-red-800">Expired</Badge>;
                                                                const hours = Math.floor(diff / (1000 * 60 * 60));
                                                                const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
                                                                return <Badge variant="outline" className="text-yellow-500 border-yellow-800">{hours}h {minutes}m</Badge>;
                                                            })()
                                                        )}
                                                    </TableCell>
                                                    <TableCell>
                                                        {cred ? (
                                                            <div className="font-mono text-sm bg-zinc-900 p-2 rounded border border-zinc-800">
                                                                <div className="text-purple-400 text-xs mb-1">Username: {cred.username}</div>
                                                                <div className="text-green-400">Password: {cred.password || 'N/A'}</div>
                                                            </div>
                                                        ) : (
                                                            <span className="text-zinc-600">N/A</span>
                                                        )}
                                                    </TableCell>
                                                    <TableCell className="text-right">
                                                        <div className="flex gap-2 justify-end">
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() => {
                                                                    setEditingUser(user);
                                                                    setEditUserDialogOpen(true);
                                                                }}
                                                                className="text-blue-400 hover:text-blue-300 hover:bg-blue-900/20"
                                                            >
                                                                <Edit className="w-4 h-4" />
                                                            </Button>
                                                            {!user.isPremium && (
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={() => activatePremiumMutation.mutate(user.id)}
                                                                    className="text-yellow-500 hover:text-yellow-400 hover:bg-yellow-900/20"
                                                                    title="Activate 30d Premium"
                                                                >
                                                                    <Award className="w-4 h-4" />
                                                                </Button>
                                                            )}
                                                            {user.isPremium && (
                                                                <Button
                                                                    variant="ghost"
                                                                    size="sm"
                                                                    onClick={() => {
                                                                        if (confirm("Are you sure you want to remove premium from this user?")) {
                                                                            updateUserMutation.mutate({ userId: user.id, updates: { isPremium: false, premiumExpiry: null } });
                                                                        }
                                                                    }}
                                                                    className="text-red-500 hover:text-red-400 hover:bg-red-900/20"
                                                                    title="Remove Premium"
                                                                >
                                                                    <Ban className="w-4 h-4" />
                                                                </Button>
                                                            )}
                                                            <Button
                                                                variant="ghost"
                                                                size="sm"
                                                                onClick={() => deleteUserMutation.mutate(user.id)}
                                                                className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
                                                            >
                                                                <Trash2 className="w-4 h-4" />
                                                            </Button>
                                                        </div>
                                                    </TableCell>
                                                </TableRow>
                                            );
                                        })}
                                    </TableBody>
                                </Table>
                            </Card>

                            {/* Edit User Dialog */}
                            <Dialog open={editUserDialogOpen} onOpenChange={setEditUserDialogOpen}>
                                <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-2xl">
                                    <DialogHeader>
                                        <DialogTitle>Edit User: {editingUser?.name}</DialogTitle>
                                    </DialogHeader>
                                    {editingUser && (
                                        <div className="grid grid-cols-2 gap-4 mt-4">
                                            <div>
                                                <Label>Name</Label>
                                                <Input
                                                    value={editingUser.name}
                                                    onChange={(e) => setEditingUser({ ...editingUser, name: e.target.value })}
                                                    className="bg-black border-zinc-700"
                                                />
                                            </div>
                                            <div>
                                                <Label>Email</Label>
                                                <Input
                                                    value={editingUser.email}
                                                    onChange={(e) => setEditingUser({ ...editingUser, email: e.target.value })}
                                                    className="bg-black border-zinc-700"
                                                />
                                            </div>
                                            <div>
                                                <Label>Level</Label>
                                                <Input
                                                    type="number"
                                                    value={editingUser.level}
                                                    onChange={(e) => setEditingUser({ ...editingUser, level: parseInt(e.target.value) })}
                                                    className="bg-black border-zinc-700"
                                                />
                                            </div>
                                            <div>
                                                <Label>XP</Label>
                                                <Input
                                                    type="number"
                                                    value={editingUser.xp}
                                                    onChange={(e) => setEditingUser({ ...editingUser, xp: parseInt(e.target.value) })}
                                                    className="bg-black border-zinc-700"
                                                />
                                            </div>
                                            <div>
                                                <Label>Tier</Label>
                                                <Select
                                                    value={editingUser.tier}
                                                    onValueChange={(v) => setEditingUser({ ...editingUser, tier: v })}
                                                >
                                                    <SelectTrigger className="bg-black border-zinc-700">
                                                        <SelectValue />
                                                    </SelectTrigger>
                                                    <SelectContent className="bg-zinc-900 border-zinc-800 text-white">
                                                        {["D", "C", "B", "A", "S"].map(tier => (
                                                            <SelectItem key={tier} value={tier}>{tier}</SelectItem>
                                                        ))}
                                                    </SelectContent>
                                                </Select>
                                            </div>
                                            <div>
                                                <Label>Coins</Label>
                                                <Input
                                                    type="number"
                                                    value={editingUser.coins}
                                                    onChange={(e) => setEditingUser({ ...editingUser, coins: parseInt(e.target.value) })}
                                                    className="bg-black border-zinc-700"
                                                />
                                            </div>
                                            <div>
                                                <Label>Streak</Label>
                                                <Input
                                                    type="number"
                                                    value={editingUser.streak}
                                                    onChange={(e) => setEditingUser({ ...editingUser, streak: parseInt(e.target.value) })}
                                                    className="bg-black border-zinc-700"
                                                />
                                            </div>

                                            {/* Stats Section */}
                                            <div className="col-span-2">
                                                <h3 className="text-lg font-semibold mb-3 text-purple-400">Character Stats</h3>
                                                <div className="grid grid-cols-3 gap-4">
                                                    {[
                                                        { key: 'strength', label: 'Strength' },
                                                        { key: 'agility', label: 'Agility' },
                                                        { key: 'stamina', label: 'Stamina' },
                                                        { key: 'vitality', label: 'Vitality' },
                                                        { key: 'intelligence', label: 'Intelligence' },
                                                        { key: 'willpower', label: 'Willpower' },
                                                        { key: 'charisma', label: 'Charisma' },
                                                    ].map(({ key, label }) => (
                                                        <div key={key}>
                                                            <Label>{label}</Label>
                                                            <Input
                                                                type="number"
                                                                min="1"
                                                                max="100"
                                                                value={(editingUser as any)[key] || 10}
                                                                onChange={(e) => setEditingUser({ ...editingUser, [key]: parseInt(e.target.value) })}
                                                                className="bg-black border-zinc-700"
                                                            />
                                                        </div>
                                                    ))}
                                                </div>
                                            </div>

                                            <div className="col-span-2 flex gap-3 mt-4">
                                                <Button
                                                    onClick={() => updateUserMutation.mutate({ userId: editingUser.id, updates: editingUser })}
                                                    className="flex-1 bg-purple-600 hover:bg-purple-700"
                                                >
                                                    Save Changes
                                                </Button>
                                                <Button
                                                    variant="outline"
                                                    onClick={() => setEditUserDialogOpen(false)}
                                                    className="flex-1 border-zinc-700"
                                                >
                                                    Cancel
                                                </Button>
                                            </div>
                                        </div>
                                    )}
                                </DialogContent>
                            </Dialog>
                        </div>
                    )}

                    {activeTab === "requests" && (
                        <div className="space-y-6">
                            <Card className="bg-zinc-900/50 border-zinc-800">
                                <CardHeader>
                                    <CardTitle>Premium Verification</CardTitle>
                                    <CardDescription>Verify user payments and approve premium access.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="border-zinc-800">
                                                <TableHead>User</TableHead>
                                                <TableHead>Verification Message</TableHead>
                                                <TableHead>Date</TableHead>
                                                <TableHead>Status</TableHead>
                                                <TableHead className="text-right">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {premiumRequests.length === 0 ? (
                                                <TableRow>
                                                    <TableCell colSpan={4} className="text-center py-8 text-zinc-500">
                                                        No activation requests found.
                                                    </TableCell>
                                                </TableRow>
                                            ) : (
                                                premiumRequests.map((req) => (
                                                    <TableRow key={req.id} className="border-zinc-800 hover:bg-zinc-800/50">
                                                        <TableCell>
                                                            <div>
                                                                <div className="font-medium text-white">{req.user.name}</div>
                                                                <div className="text-xs text-zinc-500">{req.user.email}</div>
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="text-zinc-300 italic">
                                                            "Payment completed via UPI"
                                                        </TableCell>
                                                        <TableCell className="text-zinc-400">
                                                            {new Date(req.createdAt).toLocaleDateString()}
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge
                                                                variant="outline"
                                                                className={
                                                                    req.status === 'approved' ? 'bg-green-900/20 text-green-400 border-green-800' :
                                                                        req.status === 'rejected' ? 'bg-red-900/20 text-red-400 border-red-800' :
                                                                            'bg-yellow-900/20 text-yellow-500 border-yellow-800'
                                                                }
                                                            >
                                                                {req.status}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            {req.status === 'pending' ? (
                                                                <div className="flex gap-2 justify-end">
                                                                    <Button
                                                                        size="sm"
                                                                        onClick={() => resolveRequestMutation.mutate({ requestId: req.id, status: "approved" })}
                                                                        disabled={resolveRequestMutation.isPending}
                                                                        className="bg-emerald-600 hover:bg-emerald-700 text-white"
                                                                    >
                                                                        Approve
                                                                    </Button>
                                                                    <Button
                                                                        size="sm"
                                                                        variant="destructive"
                                                                        onClick={() => {
                                                                            const notes = prompt("Enter rejection reason (optional):");
                                                                            resolveRequestMutation.mutate({ requestId: req.id, status: "rejected", adminNotes: notes || undefined });
                                                                        }}
                                                                        disabled={resolveRequestMutation.isPending}
                                                                    >
                                                                        Reject
                                                                    </Button>
                                                                </div>
                                                            ) : (
                                                                <span className="text-zinc-500 text-xs italic">
                                                                    Resolved {req.resolvedAt ? new Date(req.resolvedAt).toLocaleDateString() : ''}
                                                                </span>
                                                            )}
                                                        </TableCell>
                                                    </TableRow>
                                                ))
                                            )}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {activeTab === "roadmaps" && (
                        <div className="space-y-6">
                            <Card className="bg-zinc-900/50 border-zinc-800">
                                <CardHeader>
                                    <div className="flex justify-between items-center">
                                        <div>
                                            <CardTitle>User Roadmaps</CardTitle>
                                            <CardDescription>Manage daily protocol roadmaps for all premium users.</CardDescription>
                                        </div>
                                        <Button
                                            variant="outline"
                                            className="border-zinc-800 hover:bg-zinc-800"
                                            onClick={() => {
                                                showNotification("success", "Template editor coming soon! For now, edit user roadmaps individually.");
                                            }}
                                        >
                                            <Settings className="w-4 h-4 mr-2" /> Global Template
                                        </Button>
                                    </div>
                                </CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="border-zinc-800 hover:bg-zinc-900">
                                                <TableHead>User</TableHead>
                                                <TableHead>Status</TableHead>
                                                <TableHead>Start Date</TableHead>
                                                <TableHead>Progress</TableHead>
                                                <TableHead className="text-right">Actions</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {isLoadingRoadmaps ? (
                                                <TableRow>
                                                    <TableCell colSpan={5} className="text-center py-8">
                                                        <Loader2 className="w-6 h-6 animate-spin mx-auto text-purple-500" />
                                                    </TableCell>
                                                </TableRow>
                                            ) : allRoadmaps.length === 0 ? (
                                                <TableRow>
                                                    <TableCell colSpan={5} className="text-center text-zinc-500 py-8">No roadmaps found</TableCell>
                                                </TableRow>
                                            ) : (
                                                allRoadmaps.map((roadmap: any) => (
                                                    <TableRow key={roadmap.id} className="border-zinc-800 hover:bg-zinc-800/50">
                                                        <TableCell>
                                                            <div className="font-medium text-white">{roadmap.user?.name}</div>
                                                            <div className="text-xs text-zinc-500">{roadmap.user?.email}</div>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge variant="outline" className={roadmap.status === 'active' ? 'bg-green-900/20 text-green-400 border-green-800' : 'bg-zinc-900/20 text-zinc-500 border-zinc-800'}>
                                                                {roadmap.status}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell className="text-zinc-500">{new Date(roadmap.startDate).toLocaleDateString()}</TableCell>
                                                        <TableCell>
                                                            <div className="flex flex-col gap-1">
                                                                <Badge variant="outline" className="w-fit">Week {roadmap.currentWeek}</Badge>
                                                                {roadmap.progress && (
                                                                    <div className="flex items-center gap-2">
                                                                        <div className="w-20 h-1 bg-zinc-800 rounded-full overflow-hidden">
                                                                            <div
                                                                                className="h-full bg-purple-500"
                                                                                style={{ width: `${(roadmap.progress.completed / roadmap.progress.total) * 100}%` }}
                                                                            />
                                                                        </div>
                                                                        <span className="text-[10px] text-zinc-500">{roadmap.progress.completed}/{roadmap.progress.total}</span>
                                                                    </div>
                                                                )}
                                                            </div>
                                                        </TableCell>
                                                        <TableCell className="text-right">
                                                            <Button
                                                                size="sm"
                                                                variant="outline"
                                                                className="border-zinc-700 hover:bg-zinc-800"
                                                                onClick={() => {
                                                                    setEditingRoadmap(roadmap);
                                                                    setRoadmapDialogOpen(true);
                                                                }}
                                                            >
                                                                <Edit className="w-4 h-4 mr-2" /> Edit Content
                                                            </Button>
                                                        </TableCell>
                                                    </TableRow>
                                                ))
                                            )}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>

                            <Dialog open={roadmapDialogOpen} onOpenChange={setRoadmapDialogOpen}>
                                <DialogContent className="bg-zinc-900 border-zinc-800 text-white max-w-4xl max-h-[90vh] overflow-y-auto">
                                    <DialogHeader>
                                        <DialogTitle className="text-2xl font-bold flex items-center gap-2">
                                            <Map className="text-purple-500" />
                                            Roadmap Editor: {editingRoadmap?.user?.name}
                                        </DialogTitle>
                                        <CardDescription>Customize the 30-day protocol for this specific user.</CardDescription>
                                    </DialogHeader>

                                    {!roadmapDetails ? (
                                        <div className="py-20 flex justify-center">
                                            <Loader2 className="w-10 h-10 animate-spin text-purple-500" />
                                        </div>
                                    ) : (
                                        <div className="space-y-8 mt-6">
                                            {roadmapDetails.weeks.map((week: any) => (
                                                <Card key={week.id} className="bg-black/30 border-zinc-800 overflow-hidden">
                                                    <CardHeader className="bg-zinc-800/20 border-b border-zinc-800">
                                                        <div className="flex flex-col gap-4">
                                                            <div className="flex justify-between items-start">
                                                                <div className="space-y-3 flex-1 mr-4">
                                                                    <div className="flex items-center gap-4">
                                                                        <Badge className="bg-purple-600">Week {week.weekNumber}</Badge>
                                                                        <Input
                                                                            value={week.phaseName}
                                                                            onChange={(e) => updateRoadmapWeekMutation.mutate({ weekId: week.id, updates: { phaseName: e.target.value } })}
                                                                            className="bg-transparent border-zinc-700 text-lg font-bold h-8 px-2 w-auto min-w-[200px]"
                                                                        />
                                                                    </div>
                                                                    <div>
                                                                        <Label className="text-xs text-zinc-500">Weekly Goal</Label>
                                                                        <Input
                                                                            value={week.goal}
                                                                            onChange={(e) => updateRoadmapWeekMutation.mutate({ weekId: week.id, updates: { goal: e.target.value } })}
                                                                            className="bg-transparent border-zinc-700 mt-1"
                                                                        />
                                                                    </div>
                                                                </div>
                                                                <div className="flex flex-col items-end gap-2 text-right">
                                                                    <div className="flex items-center gap-2">
                                                                        <span className="text-xs text-zinc-500">Locked:</span>
                                                                        <Select
                                                                            value={week.isLocked ? "true" : "false"}
                                                                            onValueChange={(v) => updateRoadmapWeekMutation.mutate({ weekId: week.id, updates: { isLocked: v === "true" } })}
                                                                        >
                                                                            <SelectTrigger className="w-24 h-8 bg-zinc-900 border-zinc-700">
                                                                                <SelectValue />
                                                                            </SelectTrigger>
                                                                            <SelectContent className="bg-zinc-900 border-zinc-800 text-white">
                                                                                <SelectItem value="true">Locked</SelectItem>
                                                                                <SelectItem value="false">Unlocked</SelectItem>
                                                                            </SelectContent>
                                                                        </Select>
                                                                    </div>
                                                                    <div className="flex gap-2">
                                                                        <Button
                                                                            variant="outline"
                                                                            className="h-7 px-2 text-[10px] text-emerald-400 border-emerald-900/50 hover:bg-emerald-900/20"
                                                                            onClick={() => bulkUpdateRoadmapTasksMutation.mutate({ roadmapId: (roadmapDetails as any).id, weekId: week.id, completed: true })}
                                                                        >
                                                                            Complete All
                                                                        </Button>
                                                                        <Button
                                                                            variant="outline"
                                                                            className="h-7 px-2 text-[10px] text-red-400 border-red-900/50 hover:bg-red-900/20"
                                                                            onClick={() => bulkUpdateRoadmapTasksMutation.mutate({ roadmapId: (roadmapDetails as any).id, weekId: week.id, completed: false })}
                                                                        >
                                                                            Reset All
                                                                        </Button>
                                                                    </div>
                                                                </div>
                                                            </div>
                                                            <div>
                                                                <Label className="text-xs text-zinc-500">Mission Dossier (Detailed Description)</Label>
                                                                <textarea
                                                                    value={week.description || ""}
                                                                    onChange={(e) => updateRoadmapWeekMutation.mutate({ weekId: week.id, updates: { description: e.target.value } })}
                                                                    className="w-full mt-1 bg-transparent border border-zinc-700 rounded-md p-2 text-sm text-zinc-300 min-h-[80px] focus:ring-1 focus:ring-purple-500 outline-none"
                                                                    placeholder="Enter detailed protocol context for this week..."
                                                                />
                                                            </div>
                                                        </div>
                                                    </CardHeader>
                                                    <CardContent className="p-4 bg-zinc-900/20">
                                                        <div className="space-y-4">
                                                            <h4 className="text-xs font-semibold uppercase tracking-wider text-zinc-500 flex items-center gap-2">
                                                                Daily Tasks <div className="h-px flex-1 bg-zinc-800" />
                                                            </h4>
                                                            <div className="space-y-6">
                                                                {[1, 2, 3, 4, 5, 6, 7].map((dayNum) => (
                                                                    <div key={dayNum} className="space-y-2">
                                                                        <div className="flex items-center justify-between border-b border-zinc-800 pb-2">
                                                                            <h5 className="text-sm font-bold text-zinc-400">Day {dayNum} Protocol</h5>
                                                                            <div className="flex items-center gap-2">
                                                                                <Button
                                                                                    variant="ghost"
                                                                                    className="h-6 px-1.5 text-[9px] text-emerald-400/70 hover:text-emerald-400 hover:bg-emerald-900/20"
                                                                                    onClick={() => bulkUpdateRoadmapTasksMutation.mutate({ roadmapId: (roadmapDetails as any).id, weekId: week.id, dayNumber: dayNum, completed: true })}
                                                                                >
                                                                                    Complete Day
                                                                                </Button>
                                                                                <Button
                                                                                    size="sm"
                                                                                    variant="ghost"
                                                                                    className="h-7 text-purple-400 hover:text-purple-300 hover:bg-purple-900/20"
                                                                                    onClick={() => createRoadmapTaskMutation.mutate({
                                                                                        weekId: week.id,
                                                                                        dayNumber: dayNum,
                                                                                        text: "New Task",
                                                                                        order: (dayNum * 10) + (week.tasks?.filter((t: any) => t.dayNumber === dayNum).length || 0)
                                                                                    })}
                                                                                >
                                                                                    <Plus className="w-3.5 h-3.5 mr-1" /> Add Task
                                                                                </Button>
                                                                            </div>
                                                                        </div>
                                                                        <div className="grid grid-cols-1 gap-2">
                                                                            {week.tasks
                                                                                ?.filter((t: any) => t.dayNumber === dayNum)
                                                                                .sort((a: any, b: any) => (a.order || 0) - (b.order || 0))
                                                                                .map((task: any, idx: number) => (
                                                                                    <div key={task.id} className="flex gap-2 items-center bg-black/40 p-2 rounded border border-zinc-800 group transition-all hover:border-zinc-700">
                                                                                        <button
                                                                                            onClick={() => updateRoadmapTaskMutation.mutate({ taskId: task.id, updates: { completed: !task.completed } })}
                                                                                            className={cn(
                                                                                                "w-6 h-6 rounded flex items-center justify-center transition-colors border",
                                                                                                task.completed
                                                                                                    ? "bg-emerald-500/20 border-emerald-500/50 text-emerald-400"
                                                                                                    : "bg-zinc-900 border-zinc-800 text-zinc-600 hover:border-zinc-600"
                                                                                            )}
                                                                                        >
                                                                                            {task.completed && <Check className="w-3.5 h-3.5" />}
                                                                                        </button>
                                                                                        <div className="flex-1">
                                                                                            <Input
                                                                                                value={task.text}
                                                                                                onChange={(e) => updateRoadmapTaskMutation.mutate({ taskId: task.id, updates: { text: e.target.value } })}
                                                                                                className={cn(
                                                                                                    "bg-transparent border-none p-0 h-auto focus-visible:ring-0 focus-visible:ring-offset-0 text-sm",
                                                                                                    task.completed && "text-zinc-500 line-through decoration-emerald-500/30"
                                                                                                )}
                                                                                            />
                                                                                        </div>
                                                                                        <div className="flex items-center gap-1.5 opacity-40 group-hover:opacity-100 transition-opacity">
                                                                                            <div className="flex flex-col gap-0.5 mr-1">
                                                                                                <button
                                                                                                    onClick={() => updateRoadmapTaskMutation.mutate({ taskId: task.id, updates: { order: (task.order || 0) - 1 } })}
                                                                                                    className="hover:text-purple-400"
                                                                                                >
                                                                                                    <ChevronUp className="w-3 h-3" />
                                                                                                </button>
                                                                                                <button
                                                                                                    onClick={() => updateRoadmapTaskMutation.mutate({ taskId: task.id, updates: { order: (task.order || 0) + 1 } })}
                                                                                                    className="hover:text-purple-400"
                                                                                                >
                                                                                                    <ChevronDown className="w-3 h-3" />
                                                                                                </button>
                                                                                            </div>
                                                                                            <button
                                                                                                onClick={() => updateRoadmapTaskMutation.mutate({ taskId: task.id, updates: { isBoss: !task.isBoss } })}
                                                                                                className={`text-[9px] px-1.5 py-0.5 rounded-full border transition-colors ${task.isBoss
                                                                                                    ? "bg-red-500/20 text-red-400 border-red-500/50"
                                                                                                    : "bg-zinc-800 text-zinc-500 border-zinc-700"
                                                                                                    }`}
                                                                                            >
                                                                                                Boss
                                                                                            </button>
                                                                                            <Button
                                                                                                variant="ghost"
                                                                                                size="icon"
                                                                                                className="h-6 w-6 text-zinc-600 hover:text-red-400"
                                                                                                onClick={() => {
                                                                                                    if (confirm("Delete this task?")) {
                                                                                                        deleteRoadmapTaskMutation.mutate(task.id);
                                                                                                    }
                                                                                                }}
                                                                                            >
                                                                                                <Trash2 className="w-3.5 h-3.5" />
                                                                                            </Button>
                                                                                        </div>
                                                                                    </div>
                                                                                ))}
                                                                        </div>
                                                                    </div>
                                                                ))}
                                                            </div>
                                                        </div>
                                                    </CardContent>
                                                </Card>
                                            ))}
                                        </div>
                                    )}

                                    <div className="mt-8 flex justify-end">
                                        <Button onClick={() => setRoadmapDialogOpen(false)} className="bg-purple-600 hover:bg-purple-700 px-8">
                                            Close Editor
                                        </Button>
                                    </div>
                                </DialogContent>
                            </Dialog>
                        </div>
                    )}


                    {activeTab === "study-logs" && (
                        <div
                            className="space-y-6"
                        >
                            <Card className="bg-zinc-900/50 border-zinc-800">
                                <CardHeader>
                                    <CardTitle>Study Logs Overview</CardTitle>
                                    <CardDescription>Recent study sessions from all users</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="border-zinc-800">
                                                <TableHead>User</TableHead>
                                                <TableHead>Activity</TableHead>
                                                <TableHead>Duration</TableHead>
                                                <TableHead>Time</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {studyLogs.length === 0 ? (
                                                <TableRow>
                                                    <TableCell colSpan={4} className="text-center text-zinc-500 py-4">No study logs found</TableCell>
                                                </TableRow>
                                            ) : (
                                                studyLogs.map((log: any) => (
                                                    <TableRow key={log.id} className="border-zinc-800 hover:bg-zinc-800/50">
                                                        <TableCell className="font-medium text-white">{log.user?.name || "Unknown User"}</TableCell>
                                                        <TableCell>{log.task || "Generic Session"}</TableCell>
                                                        <TableCell className="text-green-400">{log.duration}m</TableCell>
                                                        <TableCell className="text-zinc-500">{new Date(log.completedAt).toLocaleString()}</TableCell>
                                                    </TableRow>
                                                ))
                                            )}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {activeTab === "partners" && (
                        <div
                            className="space-y-6"
                        >
                            <Card className="bg-zinc-900/50 border-zinc-800">
                                <CardHeader>
                                    <CardTitle>Partner Matching Data</CardTitle>
                                    <CardDescription>Active study partnerships and requests</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                                        <Card className="bg-black/40 border-zinc-800">
                                            <CardContent className="p-4 flex items-center justify-between">
                                                <div>
                                                    <p className="text-sm text-zinc-400">Active Pairs</p>
                                                    <p className="text-2xl font-bold text-white">
                                                        {partnerships.filter((p: any) => p.status === "accepted").length}
                                                    </p>
                                                </div>
                                                <Users className="w-8 h-8 text-cyan-500" />
                                            </CardContent>
                                        </Card>
                                        <Card className="bg-black/40 border-zinc-800">
                                            <CardContent className="p-4 flex items-center justify-between">
                                                <div>
                                                    <p className="text-sm text-zinc-400">Pending Requests</p>
                                                    <p className="text-2xl font-bold text-white">
                                                        {partnerships.filter((p: any) => p.status === "pending").length}
                                                    </p>
                                                </div>
                                                <MessageSquare className="w-8 h-8 text-yellow-500" />
                                            </CardContent>
                                        </Card>
                                        <Card className="bg-black/40 border-zinc-800">
                                            <CardContent className="p-4 flex items-center justify-between">
                                                <div>
                                                    <p className="text-sm text-zinc-400">Total Sessions</p>
                                                    <p className="text-2xl font-bold text-white">
                                                        {Math.floor(Math.random() * 100) + 50} {/* Mock for now until real logs linked */}
                                                    </p>
                                                </div>
                                                <Clock className="w-8 h-8 text-purple-500" />
                                            </CardContent>
                                        </Card>
                                    </div>

                                    <Table>
                                        <TableHeader>
                                            <TableRow className="border-zinc-800">
                                                <TableHead>User A</TableHead>
                                                <TableHead>User B</TableHead>
                                                <TableHead>Subject</TableHead>
                                                <TableHead>Status</TableHead>
                                                <TableHead>Started</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {partnerships.length === 0 ? (
                                                <TableRow>
                                                    <TableCell colSpan={5} className="text-center text-zinc-500 py-4">No partnerships found</TableCell>
                                                </TableRow>
                                            ) : (
                                                partnerships.map((p: any) => (
                                                    <TableRow key={p.id} className="border-zinc-800 hover:bg-zinc-800/50">
                                                        <TableCell className="font-medium text-white">{p.user1?.name || "User 1"}</TableCell>
                                                        <TableCell className="font-medium text-white">{p.user2?.name || "User 2"}</TableCell>
                                                        <TableCell>{p.user1?.studySubject || "General"}</TableCell>
                                                        <TableCell>
                                                            <Badge variant="outline" className={
                                                                p.status === 'accepted' ? 'bg-green-900/20 text-green-400 border-green-800' :
                                                                    p.status === 'pending' ? 'bg-yellow-900/20 text-yellow-400 border-yellow-800' :
                                                                        'bg-zinc-900/20 text-zinc-400 border-zinc-800'
                                                            }>
                                                                {p.status}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell className="text-zinc-500">{new Date(p.createdAt).toLocaleDateString()}</TableCell>
                                                    </TableRow>
                                                ))
                                            )}
                                        </TableBody>

                                    </Table>
                                </CardContent>
                            </Card>
                        </div>
                    )}
                    {activeTab === "quests" && (
                        <div className="space-y-6">
                            <Card className="bg-zinc-900/50 border-zinc-800">
                                <CardHeader>
                                    <CardTitle>Create Guild Quest</CardTitle>
                                    <CardDescription>Assign a quest to a specific guild</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <div className="grid grid-cols-2 gap-4">
                                        <div>
                                            <Label>Guild</Label>
                                            <Select
                                                value={newQuest.guildId}
                                                onValueChange={(v) => setNewQuest({ ...newQuest, guildId: v })}
                                            >
                                                <SelectTrigger className="bg-black border-zinc-700">
                                                    <SelectValue placeholder="Select guild" />
                                                </SelectTrigger>
                                                <SelectContent className="bg-zinc-900 border-zinc-800 text-white">
                                                    {guilds.map(guild => (
                                                        <SelectItem key={guild.id} value={guild.id}>{guild.name}</SelectItem>
                                                    ))}
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div>
                                            <Label>Quest Type</Label>
                                            <Select
                                                value={newQuest.type}
                                                onValueChange={(v) => setNewQuest({ ...newQuest, type: v })}
                                            >
                                                <SelectTrigger className="bg-black border-zinc-700">
                                                    <SelectValue />
                                                </SelectTrigger>
                                                <SelectContent className="bg-zinc-900 border-zinc-800 text-white">
                                                    <SelectItem value="collective_xp">Collective XP</SelectItem>
                                                    <SelectItem value="collective_focus">Collective Focus</SelectItem>
                                                    <SelectItem value="member_participation">Member Participation</SelectItem>
                                                    <SelectItem value="raid_boss">Raid Boss</SelectItem>
                                                </SelectContent>
                                            </Select>
                                        </div>
                                        <div className="col-span-2">
                                            <Label>Title</Label>
                                            <Input
                                                value={newQuest.title}
                                                onChange={(e) => setNewQuest({ ...newQuest, title: e.target.value })}
                                                className="bg-black border-zinc-700"
                                                placeholder="Quest title"
                                            />
                                        </div>
                                        <div className="col-span-2">
                                            <Label>Description</Label>
                                            <Input
                                                value={newQuest.description}
                                                onChange={(e) => setNewQuest({ ...newQuest, description: e.target.value })}
                                                className="bg-black border-zinc-700"
                                                placeholder="Quest description"
                                            />
                                        </div>
                                        <div>
                                            <Label>Target Value</Label>
                                            <Input
                                                type="number"
                                                value={newQuest.targetValue}
                                                onChange={(e) => setNewQuest({ ...newQuest, targetValue: parseInt(e.target.value) })}
                                                className="bg-black border-zinc-700"
                                                placeholder="e.g. 1000"
                                            />
                                        </div>
                                        <div>
                                            <Label>Reward XP</Label>
                                            <Input
                                                type="number"
                                                value={newQuest.rewardXP}
                                                onChange={(e) => setNewQuest({ ...newQuest, rewardXP: parseInt(e.target.value) })}
                                                className="bg-black border-zinc-700"
                                            />
                                        </div>
                                        <div>
                                            <Label>Reward Coins</Label>
                                            <Input
                                                type="number"
                                                value={newQuest.rewardCoins}
                                                onChange={(e) => setNewQuest({ ...newQuest, rewardCoins: parseInt(e.target.value) })}
                                                className="bg-black border-zinc-700"
                                            />
                                        </div>
                                    </div>
                                    <Button
                                        className="w-full mt-4 bg-purple-600 hover:bg-purple-700"
                                        onClick={() => createQuestMutation.mutate(newQuest)}
                                        disabled={createQuestMutation.isPending || !newQuest.guildId || !newQuest.title}
                                    >
                                        {createQuestMutation.isPending ? "Creating..." : "Create Quest"}
                                    </Button>
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {
                        activeTab === "guilds" && (
                            <div
                                className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6"
                            >
                                {guilds.map((guild) => (
                                    <Card key={guild.id} className="bg-zinc-900/50 border-zinc-800 hover:border-purple-500/50 transition-all group">
                                        <CardHeader>
                                            <CardTitle className="flex justify-between items-center">
                                                {guild.name}
                                                <Button
                                                    variant="ghost"
                                                    size="icon"
                                                    className="opacity-0 group-hover:opacity-100 text-red-400 hover:text-red-300"
                                                    onClick={() => deleteGuildMutation.mutate(guild.id)}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </CardTitle>
                                            <CardDescription>{guild.description}</CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <div className="flex justify-between text-sm text-zinc-400">
                                                <span>Members: {guild.memberCount}</span>
                                                <span>Level: {guild.level}</span>
                                            </div>
                                        </CardContent>
                                    </Card>
                                ))}
                            </div>
                        )
                    }

                    {
                        activeTab === "chat" && (
                            <div
                                className="space-y-6"
                            >
                                <Card className="bg-zinc-900/50 border-zinc-800">
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="border-zinc-800 hover:bg-zinc-900">
                                                <TableHead>Time</TableHead>
                                                <TableHead>Guild</TableHead>
                                                <TableHead>User</TableHead>
                                                <TableHead>Message</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {guildMessages.map((msg: any) => (
                                                <TableRow key={msg.id} className="border-zinc-800 hover:bg-zinc-800/50">
                                                    <TableCell className="text-zinc-500 text-xs whitespace-nowrap">
                                                        {new Date(msg.createdAt).toLocaleString()}
                                                    </TableCell>
                                                    <TableCell>
                                                        <Badge variant="outline" className="bg-cyan-900/20 text-cyan-400 border-cyan-800">
                                                            {guilds.find(g => g.id === msg.guildId)?.name || msg.guildId}
                                                        </Badge>
                                                    </TableCell>
                                                    <TableCell>
                                                        <div className="flex items-center gap-2">
                                                            {msg.userAvatar && <img src={msg.userAvatar} className="w-6 h-6 rounded-full" />}
                                                            <span className="text-sm font-medium">{msg.userName}</span>
                                                        </div>
                                                    </TableCell>
                                                    <TableCell className="text-zinc-300">
                                                        {msg.message || msg.content}
                                                    </TableCell>
                                                </TableRow>
                                            ))}
                                            {guildMessages.length === 0 && (
                                                <TableRow>
                                                    <TableCell colSpan={4} className="text-center py-8 text-zinc-500">
                                                        No messages found
                                                    </TableCell>
                                                </TableRow>
                                            )}
                                        </TableBody>
                                    </Table>
                                </Card>
                            </div>
                        )
                    }

                    {
                        activeTab === "shop" && (
                            <div
                                className="space-y-6"
                            >
                                <div className="flex justify-end">
                                    <Dialog>
                                        <DialogTrigger asChild>
                                            <Button className="bg-purple-600 hover:bg-purple-700">
                                                <Plus className="w-4 h-4 mr-2" /> Add Item
                                            </Button>
                                        </DialogTrigger>
                                        <DialogContent className="bg-zinc-900 border-zinc-800 text-white">
                                            <DialogHeader>
                                                <DialogTitle>Create New Shop Item</DialogTitle>
                                            </DialogHeader>
                                            <div className="space-y-4 mt-4">
                                                <Input
                                                    placeholder="Item Name"
                                                    value={newItem.name}
                                                    onChange={(e) => setNewItem({ ...newItem, name: e.target.value })}
                                                    className="bg-black border-zinc-700"
                                                />
                                                <Select
                                                    value={newItem.type}
                                                    onValueChange={(v) => setNewItem({ ...newItem, type: v })}
                                                >
                                                    <SelectTrigger className="bg-black border-zinc-700">
                                                        <SelectValue placeholder="Type" />
                                                    </SelectTrigger>
                                                    <SelectContent className="bg-zinc-900 border-zinc-800 text-white">
                                                        <SelectItem value="avatar">Avatar</SelectItem>
                                                        <SelectItem value="badge">Badge</SelectItem>
                                                        <SelectItem value="theme">Theme</SelectItem>
                                                    </SelectContent>
                                                </Select>
                                                <Input
                                                    type="number"
                                                    placeholder="Cost"
                                                    value={newItem.cost}
                                                    onChange={(e) => setNewItem({ ...newItem, cost: parseInt(e.target.value) })}
                                                    className="bg-black border-zinc-700"
                                                />
                                                <Input
                                                    placeholder="Value (URL or ID)"
                                                    value={newItem.value}
                                                    onChange={(e) => setNewItem({ ...newItem, value: e.target.value })}
                                                    className="bg-black border-zinc-700"
                                                />
                                                <Input
                                                    placeholder="Description"
                                                    value={newItem.description}
                                                    onChange={(e) => setNewItem({ ...newItem, description: e.target.value })}
                                                    className="bg-black border-zinc-700"
                                                />
                                                <Button
                                                    onClick={() => createItemMutation.mutate(newItem)}
                                                    className="w-full bg-purple-600 hover:bg-purple-700"
                                                >
                                                    Create Item
                                                </Button>
                                            </div>
                                        </DialogContent>
                                    </Dialog>
                                </div>

                                <div className="grid grid-cols-1 md:grid-cols-3 lg:grid-cols-4 gap-6">
                                    {items.map((item) => (
                                        <Card key={item.id} className="bg-zinc-900/50 border-zinc-800 relative group overflow-hidden">
                                            <div className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 transition-opacity">
                                                <Button
                                                    variant="destructive"
                                                    size="icon"
                                                    className="h-8 w-8"
                                                    onClick={() => deleteItemMutation.mutate(item.id)}
                                                >
                                                    <Trash2 className="w-4 h-4" />
                                                </Button>
                                            </div>
                                            <CardHeader className="pb-2">
                                                <CardTitle className="text-lg">{item.name}</CardTitle>
                                                <Badge variant="outline" className="w-fit capitalize">{item.rarity}</Badge>
                                            </CardHeader>
                                            <CardContent>
                                                <div className="text-2xl font-bold text-yellow-500 flex items-center gap-1">
                                                    {item.cost} <span className="text-xs text-zinc-500 font-normal">Coins</span>
                                                </div>
                                                <p className="text-xs text-zinc-500 mt-2 capitalize">{item.type}</p>
                                            </CardContent>
                                        </Card>
                                    ))}
                                </div>
                            </div>
                        )
                    }

                    {
                        activeTab === "notifications" && (
                            <div
                                className="space-y-6"
                            >
                                <AdminNotificationComposer />
                                <AdminNotificationHistory />
                            </div>
                        )
                    }

                    {activeTab === "data" && (
                        <div
                            className="space-y-6"
                        >
                            <Card className="bg-zinc-900/50 border-zinc-800">
                                <CardHeader>
                                    <CardTitle>Data Persistence</CardTitle>
                                    <CardDescription>Manage server data backups and restoration</CardDescription>
                                </CardHeader>
                                <CardContent className="space-y-6">
                                    <div className="grid md:grid-cols-2 gap-6">
                                        <div className="space-y-4 p-4 rounded-lg border border-zinc-800 bg-black/20">
                                            <div className="flex items-center gap-3">
                                                <div className="p-2 rounded-full bg-blue-500/20 text-blue-400">
                                                    <RefreshCw className="w-6 h-6" />
                                                </div>
                                                <div>
                                                    <h3 className="font-medium text-white">Manual Backup</h3>
                                                    <p className="text-sm text-zinc-400">Trigger an immediate save of all data to disk</p>
                                                </div>
                                            </div>
                                            <Button
                                                onClick={() => createBackupMutation.mutate()}
                                                disabled={createBackupMutation.isPending}
                                                className="w-full bg-blue-600 hover:bg-blue-700"
                                            >
                                                {createBackupMutation.isPending ? "Saving..." : "Create Backup Now"}
                                            </Button>
                                        </div>

                                        <div className="space-y-4 p-4 rounded-lg border border-zinc-800 bg-black/20">
                                            <div className="flex items-center gap-3">
                                                <div className="p-2 rounded-full bg-green-500/20 text-green-400">
                                                    <Download className="w-6 h-6" />
                                                </div>
                                                <div>
                                                    <h3 className="font-medium text-white">Download Data</h3>
                                                    <p className="text-sm text-zinc-400">Download the current backup.json file</p>
                                                </div>
                                            </div>
                                            <Button
                                                variant="outline"
                                                onClick={() => {
                                                    const pwd = sessionStorage.getItem("adminPassword");
                                                    window.open(`/api/admin/backup/download?password=${pwd}`, '_blank');
                                                }}
                                                className="w-full border-zinc-700 hover:bg-zinc-800"
                                            >
                                                Download JSON
                                            </Button>
                                        </div>

                                        <div className="col-span-full space-y-4 p-4 rounded-lg border border-red-900/30 bg-red-900/10">
                                            <div className="flex items-center gap-3">
                                                <div className="p-2 rounded-full bg-red-500/20 text-red-400">
                                                    <Shield className="w-6 h-6" />
                                                </div>
                                                <div>
                                                    <h3 className="font-medium text-white">Restore Data</h3>
                                                    <p className="text-sm text-zinc-400">Upload a backup.json file to replace all current data. <span className="text-red-400 font-bold">WARNING: This will overwrite everything!</span></p>
                                                </div>
                                            </div>
                                            <div className="flex gap-4 items-center">
                                                <Input
                                                    type="file"
                                                    accept=".json"
                                                    onChange={(e) => {
                                                        const file = e.target.files?.[0];
                                                        if (file) {
                                                            if (confirm("Are you sure you want to overwrite all data? This cannot be undone.")) {
                                                                restoreBackupMutation.mutate(file);
                                                            }
                                                            e.target.value = ''; // Reset
                                                        }
                                                    }}
                                                    className="bg-black border-zinc-700"
                                                />
                                            </div>
                                            {restoreBackupMutation.isPending && <p className="text-sm text-yellow-500">Restoring data... please wait...</p>}
                                        </div>
                                    </div>
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {activeTab === "referrals" && (
                        <div className="space-y-6">
                            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                                <Card className="bg-zinc-900/50 border-zinc-800 backdrop-blur-sm">
                                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                                        <CardTitle className="text-sm font-medium text-zinc-400">Total Referral Events</CardTitle>
                                        <Users className="w-4 h-4 text-blue-500" />
                                    </CardHeader>
                                    <CardContent>
                                        <div className="text-3xl font-bold text-white">{referralData?.total || 0}</div>
                                    </CardContent>
                                </Card>
                            </div>

                            <Card className="bg-zinc-900/50 border-zinc-800">
                                <CardHeader>
                                    <CardTitle>Referral Events</CardTitle>
                                    <CardDescription>All successful user referrals tracked by the system.</CardDescription>
                                </CardHeader>
                                <CardContent>
                                    <Table>
                                        <TableHeader>
                                            <TableRow className="border-zinc-800 hover:bg-zinc-900">
                                                <TableHead>Referrer</TableHead>
                                                <TableHead>Referred User</TableHead>
                                                <TableHead>Status</TableHead>
                                                <TableHead>Date</TableHead>
                                            </TableRow>
                                        </TableHeader>
                                        <TableBody>
                                            {referralData?.referrals.length === 0 ? (
                                                <TableRow>
                                                    <TableCell colSpan={4} className="text-center py-8 text-zinc-500">
                                                        No referral events found.
                                                    </TableCell>
                                                </TableRow>
                                            ) : (
                                                referralData?.referrals.map((ref) => (
                                                    <TableRow key={ref.id} className="border-zinc-800 hover:bg-zinc-800/50">
                                                        <TableCell>
                                                            <div className="font-medium text-white">{ref.referrer.name}</div>
                                                            <div className="text-xs text-zinc-500">{ref.referrer.email}</div>
                                                        </TableCell>
                                                        <TableCell>
                                                            <div className="font-medium text-white">{ref.referredUser.name}</div>
                                                            <div className="text-xs text-zinc-500">{ref.referredUser.email}</div>
                                                        </TableCell>
                                                        <TableCell>
                                                            <Badge variant="outline" className="bg-green-900/20 text-green-400 border-green-800">
                                                                {ref.status}
                                                            </Badge>
                                                        </TableCell>
                                                        <TableCell className="text-zinc-500">
                                                            {new Date(ref.createdAt).toLocaleDateString()}
                                                        </TableCell>
                                                    </TableRow>
                                                ))
                                            )}
                                        </TableBody>
                                    </Table>
                                </CardContent>
                            </Card>
                        </div>
                    )}

                    {
                        activeTab === "system" && (
                            <div
                                className="grid grid-cols-1 md:grid-cols-2 gap-6"
                            >
                                <Card className="bg-zinc-900/50 border-zinc-800">
                                    <CardHeader>
                                        <CardTitle>Global Broadcast</CardTitle>
                                        <CardDescription>Send resources to all users</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <div className="flex gap-4">
                                            <Button
                                                onClick={async () => {
                                                    await apiRequest("POST", "/api/admin/broadcast/coins", { amount: 100 }, getAdminHeaders());
                                                    showNotification("success", "Sent 100 coins to all users");
                                                    queryClient.invalidateQueries({ queryKey: ["/api/admin/users"] });
                                                }}
                                                className="bg-yellow-600 hover:bg-yellow-700"
                                            >
                                                <Award className="w-4 h-4 mr-2" /> Give 100 Coins to All
                                            </Button>
                                        </div>
                                    </CardContent>
                                </Card>

                                <Card className="bg-zinc-900/50 border-zinc-800">
                                    <CardHeader>
                                        <CardTitle>Maintenance</CardTitle>
                                        <CardDescription>System controls</CardDescription>
                                    </CardHeader>
                                    <CardContent className="space-y-4">
                                        <Button variant="destructive" disabled className="w-full opacity-50 cursor-not-allowed">
                                            Reset All Data (Disabled)
                                        </Button>
                                    </CardContent>
                                </Card>
                            </div>
                        )
                    }
                    {
                        activeTab === "notifications" && (
                            <NotificationsTab users={users} getAdminHeaders={getAdminHeaders} showNotification={showNotification} />
                        )
                    }
                    {
                        activeTab === "app-pulse" && <AppPulseUsersHub />
                    }
                    {
                        activeTab === "app-health" && <AppHealthIssuesHub />
                    }
                    {
                        activeTab === "app-retention" && <AppRetentionFunnelsHub />
                    }
                    {
                        activeTab === "app-monetization" && <AppAiMonetizationHub />
                    }
                    {
                        activeTab === "app-controls" && <AppControlsOtaHub />
                    }
                    {
                        activeTab === "master-pulse" && <MasterPulseView />
                    }
                    {
                        activeTab === "master-matrix" && <MasterProgressMatrixView />
                    }
                    {
                        activeTab === "master-ai" && <MasterAiLimitsView />
                    }
                    {
                        activeTab === "master-friction" && <MasterFrictionView />
                    }
                    {
                        activeTab === "master-features" && <MasterFeaturesView />
                    }
                    {
                        activeTab === "master-streaks" && <MasterStreaksView />
                    }
                    {
                        activeTab === "master-churn" && <MasterChurnView />
                    }
                    {
                        activeTab === "master-usage" && <MasterUsageDeepView />
                    }
                    {
                        activeTab === "master-economy" && <MasterEconomyView />
                    }
                    {
                        activeTab === "master-combat" && <MasterCombatView />
                    }
                    {
                        activeTab === "master-controls" && <MasterControlsExportView />
                    }
                    {
                        activeTab === "master-feedback" && <MasterFeedbackTriageView />
                    }
                    {
                        activeTab === "master-push" && <MasterPushAuditView />
                    }
                    {
                        activeTab === "master-anomalies" && <MasterAnomaliesView />
                    }
                    {
                        activeTab === "bridge" && (
                            <BridgePage />
                        )
                    }
                </div >
            </div >
        </div >
    );
}
