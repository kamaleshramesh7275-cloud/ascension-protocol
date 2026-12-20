import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription, CardFooter } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { ShopItem, UserItem, User } from "@shared/schema";
import { useLocation } from "wouter";
import { Loader2, Coins, Check, Shield, Award, Palette, Crown, Timer, ArrowLeft } from "lucide-react";
import { audioEngine } from "@/lib/audio-engine";
import { useToast } from "@/hooks/use-toast";
import { motion } from "framer-motion";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { apiRequest } from "@/lib/queryClient";
import { startRazorpayCheckout } from "@/lib/razorpay";
import { useState, useEffect } from "react";

export default function StorePage() {
    const [, setLocation] = useLocation();
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const [activeTab, setActiveTab] = useState("themes");
    const [isPaying, setIsPaying] = useState(false);

    useEffect(() => {
        // If user is redirected from lock screen, default to premium tab
        const params = new URLSearchParams(window.location.search);
        if (params.get("tab") === "premium") {
            setActiveTab("premium");
        }
    }, []);

    // Always fetch the freshest user data directly — don't rely on useAuth() which can be stale
    const { data: user, isLoading: userLoading } = useQuery<User>({
        queryKey: ["/api/user"],
    });

    const { data: items, isLoading: itemsLoading } = useQuery<ShopItem[]>({
        queryKey: ["/api/shop"],
    });

    const { data: inventory, isLoading: inventoryLoading } = useQuery<UserItem[]>({
        queryKey: ["/api/shop/inventory"],
    });

    const purchaseMutation = useMutation({
        mutationFn: async (itemId: string) => {
            const res = await apiRequest("POST", "/api/shop/buy", { itemId });
            if (!res.ok) {
                const text = await res.text();
                throw new Error(text || `Error ${res.status}`);
            }
            return res.json();
        },
        onSuccess: (data) => {
            // Optimistically update inventory with the new item
            queryClient.setQueryData<UserItem[]>(["/api/shop/inventory"], (old) => {
                if (!old) return [data.item];
                return [...old, data.item];
            });

            // Optimistically update user's coin balance
            queryClient.setQueryData<any>(["/api/user"], (old: any) => {
                if (!old) return old;
                return { ...old, coins: data.newBalance };
            });

            toast({
                title: "Purchase Successful!",
                description: "Item added to your inventory.",
            });
        },
        onError: (error: Error) => {
            toast({
                title: "Purchase Failed",
                description: error.message,
                variant: "destructive",
            });
        },
    });

    const equipMutation = useMutation({
        mutationFn: async ({ itemId, type }: { itemId: string; type: 'title' | 'badge' | 'theme' | 'avatar' }) => {
            const res = await apiRequest("POST", "/api/shop/equip", { itemId, type });
            if (!res.ok) {
                const text = await res.text();
                throw new Error(text || `Error ${res.status}`);
            }
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ["/api/user"] });
            queryClient.invalidateQueries({ queryKey: ["/api/shop/inventory"] });
            toast({
                title: "Equipped!",
                description: "Your profile has been updated.",
            });
        },
        onError: (error: Error) => {
            toast({
                title: "Equip Failed",
                description: error.message,
                variant: "destructive",
            });
        },
    });

    const handleRazorpayPay = async () => {
        if (isPaying || !user) return;
        setIsPaying(true);
        await startRazorpayCheckout({
            planId: "lifetime_premium",
            amountPaise: 10000,
            prefill: {
                name: user.name,
                email: user.email,
            },
            onSuccess: ({ paymentId }) => {
                setIsPaying(false);
                queryClient.setQueryData<any>(["/api/user"], (old: any) =>
                    old ? { ...old, isPremium: true } : old
                );
                queryClient.invalidateQueries({ queryKey: ["/api/user"] });
                toast({
                    title: "Monarch Access Activated!",
                    description: `Payment verified (${paymentId}). Welcome to Lifetime Premium.`,
                });
            },
            onError: (message) => {
                setIsPaying(false);
                toast({
                    title: "Payment Failed",
                    description: message,
                    variant: "destructive",
                });
            },
            onDismiss: () => {
                setIsPaying(false);
                toast({
                    title: "Checkout Cancelled",
                    description: "You closed the payment window before completing checkout.",
                });
            },
        });
    };

    if (itemsLoading || inventoryLoading || userLoading || !user) {
        return (
            <div className="flex items-center justify-center min-h-screen">
                <Loader2 className="h-8 w-8 animate-spin text-primary" />
            </div>
        );
    }

    // Build a set of owned item IDs from the freshly fetched inventory
    const ownedItemIds = new Set(inventory?.map((i) => i.itemId) ?? []);

    const titles = items?.filter((i) => i.type === "title") || [];
    const badges = items?.filter((i) => i.type === "badge") || [];
    const themes = items?.filter((i) => i.type === "theme") || [];
    const avatars = items?.filter((i) => i.type === "avatar") || [];
    const consumables = items?.filter((i) => i.type === "consumable") || [];

    const ItemCard = ({ item }: { item: ShopItem }) => {
        const isOwned = ownedItemIds.has(item.id);

        // Fix: activeBadgeId stores the item's DB ID, not item.value
        let isEquipped = false;
        if (item.type === 'title') isEquipped = user.activeTitle === item.value;
        else if (item.type === 'badge') isEquipped = user.activeBadgeId === item.id;
        else if (item.type === 'theme') isEquipped = user.theme === item.value;
        else if (item.type === 'avatar') isEquipped = user.avatarUrl === item.value;

        const canAfford = (user.coins || 0) >= item.cost;

        return (
            <motion.div
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                whileHover={{ scale: 1.02 }}
                transition={{ duration: 0.2 }}
            >
                <Card className={`h-full flex flex-col ${isEquipped ? 'border-primary shadow-lg shadow-primary/20' : ''}`}>
                    <CardHeader>
                        <div className="flex justify-between items-start">
                            <div>
                                <CardTitle className="text-lg">{item.name}</CardTitle>
                                <CardDescription className="mt-1">{item.description}</CardDescription>
                            </div>
                            {item.type === 'avatar' && (
                                <img src={item.value} alt={item.name} className="h-12 w-12 rounded-full border" />
                            )}
                            {item.type === 'badge' && (
                                <Award className={`h-8 w-8 ${item.rarity === 'common' ? 'text-orange-400' :
                                    item.rarity === 'rare' ? 'text-slate-400' :
                                        item.rarity === 'epic' ? 'text-yellow-400' : 'text-purple-400'
                                    }`} />
                            )}
                            {item.type === 'title' && (
                                <Shield className="h-8 w-8 text-blue-400" />
                            )}
                            {item.type === 'theme' && (
                                <Palette className="h-8 w-8 text-pink-400" />
                            )}
                        </div>
                    </CardHeader>
                    <CardContent className="flex-1">
                        <div className="flex items-center gap-2 mt-2">
                            <span className={`px-2 py-1 rounded text-xs font-medium uppercase ${item.rarity === 'common' ? 'bg-slate-500/10 text-slate-500' :
                                item.rarity === 'rare' ? 'bg-blue-500/10 text-blue-500' :
                                    item.rarity === 'epic' ? 'bg-purple-500/10 text-purple-500' :
                                        'bg-orange-500/10 text-orange-500'
                                }`}>
                                {item.rarity}
                            </span>
                            {isOwned && !isEquipped && (
                                <span className="px-2 py-1 rounded text-xs font-medium bg-green-500/10 text-green-500">
                                    Owned
                                </span>
                            )}
                        </div>
                    </CardContent>
                    <CardFooter>
                        {item.type === "consumable" ? (
                            <div className="w-full flex flex-col gap-2">
                                <div className="flex justify-between items-center w-full text-xs font-mono text-zinc-400">
                                    <span>INVENTORY CAPACITY:</span>
                                    <span className="text-white font-bold">{inventory?.filter((i) => i.itemId === item.id).length || 0} / 2 ACTIVE</span>
                                </div>
                                <Button
                                    className="w-full font-mono text-xs uppercase"
                                    variant={(inventory?.filter((i) => i.itemId === item.id).length || 0) >= 2 ? "outline" : canAfford ? "default" : "secondary"}
                                    disabled={(inventory?.filter((i) => i.itemId === item.id).length || 0) >= 2 || !canAfford || purchaseMutation.isPending}
                                    onClick={() => purchaseMutation.mutate(item.id)}
                                >
                                    {(inventory?.filter((i) => i.itemId === item.id).length || 0) >= 2 ? (
                                        "MAX CAPACITY (2/2)"
                                    ) : (
                                        <>
                                            <Coins className="mr-2 h-4 w-4 text-yellow-500" />
                                            {item.cost} COINS // ACQUIRE
                                        </>
                                    )}
                                </Button>
                            </div>
                        ) : isOwned ? (
                            <Button
                                className="w-full"
                                variant={isEquipped ? "outline" : "default"}
                                disabled={isEquipped || equipMutation.isPending}
                                onClick={() => equipMutation.mutate({ itemId: item.id, type: item.type as 'title' | 'badge' | 'theme' | 'avatar' })}
                            >
                                {isEquipped ? (
                                    <>
                                        <Check className="mr-2 h-4 w-4" /> Equipped
                                    </>
                                ) : (
                                    "Equip"
                                )}
                            </Button>
                        ) : (
                            <Button
                                className="w-full"
                                variant={canAfford ? "default" : "secondary"}
                                disabled={!canAfford || purchaseMutation.isPending}
                                onClick={() => purchaseMutation.mutate(item.id)}
                            >
                                <Coins className="mr-2 h-4 w-4 text-yellow-500" />
                                {item.cost} Coins
                            </Button>
                        )}
                    </CardFooter>
                </Card>
            </motion.div>
        );
    };

    return (
        <div className="space-y-8 p-4 sm:p-8 max-w-7xl mx-auto pb-24 md:pb-8">
            {/* Top Navigation */}
            <div className="flex items-center justify-between">
                <Button
                    variant="outline"
                    size="sm"
                    onClick={() => {
                        audioEngine.playTactileClick();
                        setLocation("/mission-command");
                    }}
                    className="border-white/10 bg-[#0E1218] text-zinc-300 hover:text-white hover:border-white/20 h-8 font-mono text-xs flex items-center gap-1.5"
                >
                    <ArrowLeft className="w-3.5 h-3.5 text-cyan-400" />
                    <span>MISSION COMMAND</span>
                </Button>
                <span className="font-mono text-[10px] text-zinc-500 uppercase tracking-widest">SUPPLY DEPOT</span>
            </div>

            <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight">Ascensions Store</h1>
                    <p className="text-muted-foreground mt-1">
                        Spend your hard-earned coins on exclusive titles, badges, and themes.
                    </p>
                </div>
                <Card className="bg-gradient-to-r from-yellow-500/10 to-orange-500/10 border-yellow-500/20" data-tour="store-balance">
                    <CardContent className="p-4 flex items-center gap-4">
                        <div className="p-3 bg-yellow-500/20 rounded-full">
                            <Coins className="h-6 w-6 text-yellow-500" />
                        </div>
                        <div>
                            <p className="text-sm text-muted-foreground font-medium">Your Balance</p>
                            <p className="text-2xl font-bold text-yellow-500">{user.coins ?? 0} Coins</p>
                        </div>
                    </CardContent>
                </Card>
            </div>

            {/* Direct Link to Notion Templates & Pro Kits Storefront */}
            <Card className="border-cyan-500/30 bg-gradient-to-r from-cyan-500/10 via-slate-900 to-purple-500/10">
                <CardContent className="p-4 sm:p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                    <div>
                        <p className="text-xs font-mono uppercase tracking-widest text-cyan-400 font-bold">Digital Vault</p>
                        <h2 className="text-lg font-bold text-white mt-0.5">Notion Templates &amp; Pro Kits</h2>
                        <p className="text-sm text-slate-300">Explore our NEET, DSA, Focus Reset, Creator Kits &amp; Solo Leveling Notion OS.</p>
                    </div>
                    <Button
                        onClick={() => {
                            audioEngine.playTactileClick();
                            window.location.assign("/templates");
                        }}
                        className="bg-cyan-500 hover:bg-cyan-400 text-slate-950 font-bold shrink-0"
                    >
                        Browse Templates &amp; Kits →
                    </Button>
                </CardContent>
            </Card>

            <Tabs value={activeTab} onValueChange={setActiveTab} className="w-full" data-tour="store-tabs">
                <TabsList className="grid w-full grid-cols-6 max-w-[950px]">
                    <TabsTrigger value="equipment">Equipment</TabsTrigger>
                    <TabsTrigger value="themes">Themes</TabsTrigger>
                    <TabsTrigger value="titles">Titles</TabsTrigger>
                    <TabsTrigger value="badges">Badges</TabsTrigger>
                    <TabsTrigger value="avatars">Avatars</TabsTrigger>
                    <TabsTrigger value="premium" className="text-yellow-500 font-bold data-[state=active]:bg-yellow-500/10">Premium</TabsTrigger>
                </TabsList>

                <TabsContent value="premium" className="mt-6">
                    <motion.div
                        initial={{ opacity: 0, scale: 0.95 }}
                        animate={{ opacity: 1, scale: 1 }}
                        className="max-w-2xl mx-auto"
                    >
                        <Card className="border-yellow-500/30 bg-gradient-to-br from-yellow-900/10 to-black overflow-hidden relative">
                            <div className="absolute top-0 right-0 p-8 opacity-10">
                                <Crown className="w-64 h-64 text-yellow-500" />
                            </div>

                            <CardHeader className="text-center relative z-10">
                                <div className="w-16 h-16 bg-yellow-500/20 rounded-2xl flex items-center justify-center mx-auto mb-4 border border-yellow-500/30 shadow-[0_0_15px_rgba(234,179,8,0.3)]">
                                    <Crown className="w-8 h-8 text-yellow-500" />
                                </div>
                                <CardTitle className="text-3xl font-bold bg-gradient-to-r from-yellow-400 to-amber-600 bg-clip-text text-transparent">
                                    Ascensions Protocol Premium
                                </CardTitle>
                                <CardDescription className="text-lg mt-2">
                                    Unlock the full potential of your evolution.
                                </CardDescription>
                            </CardHeader>

                            <CardContent className="space-y-6 relative z-10">
                                <div className="grid gap-4 md:grid-cols-2">
                                    <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-2">
                                        <div className="flex items-center gap-2 mb-2">
                                            <Shield className="w-5 h-5 text-blue-400" />
                                            <h3 className="font-bold text-white">Full Protocol Access</h3>
                                        </div>
                                        <p className="text-sm text-muted-foreground">Unlock detailed stats, roadmap phases, and quest packs.</p>
                                    </div>
                                    <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-2">
                                        <div className="flex items-center gap-2 mb-2">
                                            <Timer className="w-5 h-5 text-green-400" />
                                            <h3 className="font-bold text-white">Unlimited Focus</h3>
                                        </div>
                                        <p className="text-sm text-muted-foreground">Remove daily limits on Focus Sanctum sessions.</p>
                                    </div>
                                    <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-2">
                                        <div className="flex items-center gap-2 mb-2">
                                            <Palette className="w-5 h-5 text-pink-400" />
                                            <h3 className="font-bold text-white">Exclusive Themes</h3>
                                        </div>
                                        <p className="text-sm text-muted-foreground">Access premium themes like Cyberpunk & Forest.</p>
                                    </div>
                                    <div className="p-4 rounded-xl bg-white/5 border border-white/5 space-y-2">
                                        <div className="flex items-center gap-2 mb-2">
                                            <Award className="w-5 h-5 text-purple-400" />
                                            <h3 className="font-bold text-white">Priority Support</h3>
                                        </div>
                                        <p className="text-sm text-muted-foreground">Get your partnership requests processed faster.</p>
                                    </div>
                                </div>

                                <div className="p-6 rounded-xl bg-yellow-500/5 border border-yellow-500/20 text-center space-y-4">
                                    {user.isPremium ? (
                                        <div className="space-y-3 py-4">
                                            <div className="flex items-center justify-center gap-2 text-yellow-500">
                                                <Check className="w-8 h-8 font-bold" />
                                                <span className="text-2xl font-bold uppercase tracking-tight">Premium Active</span>
                                            </div>
                                            <p className="text-muted-foreground">
                                                You have full access to all Ascensions Protocol features.
                                                Enjoy your journey, Ascended.
                                            </p>
                                        </div>
                                    ) : (
                                        <div className="space-y-4">
                                            <div className="space-y-1">
                                                <p className="text-sm text-yellow-500/80 uppercase tracking-widest font-bold">Lifetime Access</p>
                                                <div className="flex items-center justify-center gap-2">
                                                    <span className="text-4xl font-bold text-white">₹100</span>
                                                    <span className="text-muted-foreground line-through">₹499</span>
                                                </div>
                                                {String(import.meta.env.VITE_RAZORPAY_KEY_ID || "").startsWith("rzp_test_") && (
                                                    <p className="text-xs text-amber-400/90 font-mono">
                                                        Razorpay Test Mode Active
                                                    </p>
                                                )}
                                            </div>
                                            <Button
                                                size="lg"
                                                onClick={handleRazorpayPay}
                                                disabled={isPaying}
                                                className="w-full bg-yellow-500 hover:bg-yellow-400 text-black font-bold text-lg h-14"
                                            >
                                                {isPaying ? (
                                                    <>
                                                        <Loader2 className="w-5 h-5 animate-spin mr-2" />
                                                        Opening Razorpay...
                                                    </>
                                                ) : (
                                                    "Pay ₹100 via Razorpay"
                                                )}
                                            </Button>
                                        </div>
                                    )}
                                </div>
                            </CardContent>
                        </Card>
                    </motion.div>
                </TabsContent>

                <TabsContent value="equipment" className="mt-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {consumables.map((item) => (
                            <ItemCard key={item.id} item={item} />
                        ))}
                    </div>
                </TabsContent>

                <TabsContent value="titles" className="mt-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {titles.map((item) => (
                            <ItemCard key={item.id} item={item} />
                        ))}
                    </div>
                </TabsContent>

                <TabsContent value="badges" className="mt-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {badges.map((item) => (
                            <ItemCard key={item.id} item={item} />
                        ))}
                    </div>
                </TabsContent>

                <TabsContent value="themes" className="mt-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {themes.map((item) => (
                            <ItemCard key={item.id} item={item} />
                        ))}
                    </div>
                </TabsContent>

                <TabsContent value="avatars" className="mt-6">
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        {avatars.map((item) => (
                            <ItemCard key={item.id} item={item} />
                        ))}
                    </div>
                </TabsContent>
            </Tabs>
        </div>
    );
}
