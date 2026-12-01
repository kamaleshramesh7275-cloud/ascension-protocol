import { useState } from "react";
import { useLocation } from "wouter";
import { useQueryClient } from "@tanstack/react-query";
import { Loader2, ArrowRight, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useToast } from "@/hooks/use-toast";
import { startRazorpayCheckout } from "@/lib/razorpay";

export default function PaymentRedirect() {
    const [, setLocation] = useLocation();
    const { toast } = useToast();
    const queryClient = useQueryClient();
    const [isPaying, setIsPaying] = useState(false);
    const [isPaid, setIsPaid] = useState(false);

    const handlePay = async () => {
        if (isPaying) return;
        setIsPaying(true);
        await startRazorpayCheckout({
            planId: "lifetime_premium",
            amountPaise: 10000,
            onSuccess: ({ paymentId }) => {
                setIsPaying(false);
                setIsPaid(true);
                queryClient.invalidateQueries({ queryKey: ["/api/user"] });
                toast({
                    title: "Monarch Access Activated!",
                    description: `Payment verified (${paymentId}).`,
                });
            },
            onError: (msg) => {
                setIsPaying(false);
                toast({
                    title: "Payment Failed",
                    description: msg,
                    variant: "destructive",
                });
            },
            onDismiss: () => {
                setIsPaying(false);
            },
        });
    };

    return (
        <div className="min-h-screen bg-black flex flex-col items-center justify-center p-4 text-center">
            {isPaid ? (
                <>
                    <Check className="w-12 h-12 text-emerald-400 mb-4" />
                    <h1 className="text-2xl font-bold text-white mb-2">Monarch Access Activated</h1>
                    <p className="text-zinc-400 mb-6 max-w-md">
                        Your payment has been verified and Lifetime Premium is now active.
                    </p>
                    <Button
                        onClick={() => setLocation("/store?tab=premium")}
                        className="bg-yellow-500 hover:bg-yellow-400 text-black font-bold h-12 px-8"
                    >
                        Return to Store
                    </Button>
                </>
            ) : (
                <>
                    {isPaying ? (
                        <Loader2 className="w-12 h-12 text-yellow-500 animate-spin mb-6" />
                    ) : null}
                    <h1 className="text-2xl font-bold text-white mb-2">Ascension Protocol Checkout</h1>
                    <p className="text-zinc-400 mb-8 max-w-md">
                        Unlock Lifetime Monarch Access for ₹100 via Razorpay (UPI, Cards, Netbanking).
                    </p>

                    <Button
                        onClick={handlePay}
                        disabled={isPaying}
                        className="w-full max-w-sm bg-yellow-500 hover:bg-yellow-400 text-black font-bold h-12"
                    >
                        {isPaying ? "Opening Razorpay..." : "Pay ₹100 with Razorpay"}
                        <ArrowRight className="w-4 h-4 ml-2" />
                    </Button>
                </>
            )}
        </div>
    );
}
