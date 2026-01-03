import { useEffect, useState } from "react";
import { useSearch, useLocation } from "wouter";
import { useTranslation } from "react-i18next";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  CreditCard,
  Check,
  X,
  Loader2,
  ExternalLink,
  AlertTriangle,
  Crown,
  Zap,
  Shield,
  BarChart3,
  Clock,
  Receipt,
  RefreshCw,
  ArrowLeft,
  Mail,
  User,
} from "lucide-react";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

export default function Subscription() {
  const { t } = useTranslation();
  const [, navigate] = useLocation();

  const searchString = useSearch();
  const searchParams = new URLSearchParams(searchString);
  const [isLoading, setIsLoading] = useState(false);

  // tRPC queries
  const { data: subscriptionStatus, refetch: refetchStatus, isLoading: statusLoading } = 
    trpc.subscription.status.useQuery();
  const { data: invoicesData, isLoading: invoicesLoading } = 
    trpc.subscription.invoices.useQuery();
  const { data: userProfile } = trpc.user.me.useQuery();

  // Check if user has a valid personal email (not Tradovate email)
  const hasValidPersonalEmail = userProfile?.personalEmail && 
    !userProfile.personalEmail.toLowerCase().includes('@tradovate');

  // tRPC mutations
  const createCheckout = trpc.subscription.createCheckout.useMutation();
  const createPortal = trpc.subscription.createPortal.useMutation();
  const cancelSubscription = trpc.subscription.cancel.useMutation();
  const reactivateSubscription = trpc.subscription.reactivate.useMutation();

  // Handle success/cancel from Stripe checkout
  useEffect(() => {
    const params = new URLSearchParams(searchString);
    if (params.get("success") === "true") {
      toast.success("Subscription Activated!", {
        description: "Welcome to TradeHook Pro. Your webhook access is now active.",
      });
      refetchStatus();
    } else if (params.get("canceled") === "true") {
      toast.error("Checkout Canceled", {
        description: "You can subscribe anytime to unlock webhook access.",
      });
    }
  }, [searchString, refetchStatus]);

  const handleSubscribe = async () => {
    // Check if user has personal email before allowing subscription
    if (!hasValidPersonalEmail) {
      toast.error("Personal Email Required", {
        description: "Please add a personal email in your Profile before subscribing. Tradovate emails cannot receive billing communications.",
      });
      navigate("/profile");
      return;
    }

    setIsLoading(true);
    try {
      const result = await createCheckout.mutateAsync();
      if (result.checkoutUrl) {
        window.location.href = result.checkoutUrl;
      }
    } catch (error: any) {
      toast.error("Error", {
        description: error.message || "Failed to create checkout session",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleManageSubscription = async () => {
    setIsLoading(true);
    try {
      const result = await createPortal.mutateAsync();
      if (result.portalUrl) {
        window.location.href = result.portalUrl;
      }
    } catch (error: any) {
      toast.error("Error", {
        description: error.message || "Failed to open billing portal",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleCancel = async () => {
    try {
      await cancelSubscription.mutateAsync();
      toast.success("Subscription Canceled", {
        description: "Your subscription will end at the current billing period.",
      });
      refetchStatus();
    } catch (error: any) {
      toast.error("Error", {
        description: error.message || "Failed to cancel subscription",
      });
    }
  };

  const handleReactivate = async () => {
    try {
      await reactivateSubscription.mutateAsync();
      toast.success("Subscription Reactivated", {
        description: "Your subscription has been reactivated.",
      });
      refetchStatus();
    } catch (error: any) {
      toast.error("Error", {
        description: error.message || "Failed to reactivate subscription",
      });
    }
  };

  const formatDate = (timestamp: number | Date | null | undefined) => {
    if (!timestamp) return "N/A";
    const date = typeof timestamp === "number" ? new Date(timestamp * 1000) : new Date(timestamp);
    return date.toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const formatCurrency = (amount: number, currency: string = "usd") => {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: currency.toUpperCase(),
    }).format(amount / 100);
  };

  const isActive = subscriptionStatus?.status === "active" || subscriptionStatus?.status === "trialing";
  const isCanceling = subscriptionStatus?.cancelAtPeriodEnd;

  if (statusLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  return (
    <div className="container max-w-6xl mx-auto py-8 px-4">
      {/* Back Button */}
      <Button
        variant="ghost"
        onClick={() => navigate("/")}
        className="mb-4 text-gray-400 hover:text-white hover:bg-gray-800"
      >
        <ArrowLeft className="h-4 w-4 mr-2" />
        Back to Dashboard
      </Button>

      <div className="mb-8">
        <h1 className="text-3xl font-bold text-white mb-2">Subscription</h1>
        <p className="text-gray-400">Manage your TradeHook Pro subscription</p>
      </div>

      {/* Personal Email Warning Banner */}
      {!hasValidPersonalEmail && !isActive && (
        <div className="mb-6 bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
          <div className="flex items-start gap-3">
            <Mail className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
            <div className="flex-1">
              <p className="text-amber-400 font-medium">Personal Email Required</p>
              <p className="text-gray-400 text-sm mt-1">
                Before subscribing, please add a personal email address in your Profile. 
                Tradovate account emails (like {userProfile?.email}) cannot receive billing communications or receipts.
              </p>
              <Button
                variant="outline"
                size="sm"
                onClick={() => navigate("/profile")}
                className="mt-3 border-amber-500/50 text-amber-400 hover:bg-amber-500/20"
              >
                <User className="h-4 w-4 mr-2" />
                Go to Profile
              </Button>
            </div>
          </div>
        </div>
      )}

      <div className="grid gap-8 lg:grid-cols-3">
        {/* Main Subscription Card */}
        <div className="lg:col-span-2">
          <Card className="bg-gray-900/50 border-gray-800">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 bg-emerald-500/20 rounded-lg">
                    <Crown className="h-6 w-6 text-emerald-500" />
                  </div>
                  <div>
                    <CardTitle className="text-xl text-white">TradeHook Pro</CardTitle>
                    <CardDescription>
                      {isActive ? "Your subscription is active" : "Subscribe to unlock webhook access"}
                    </CardDescription>
                  </div>
                </div>
                {isActive && (
                  <Badge 
                    variant={isCanceling ? "destructive" : "default"}
                    className={isCanceling ? "" : "bg-emerald-500/20 text-emerald-400 border-emerald-500/30"}
                  >
                    {isCanceling ? "Canceling" : "Active"}
                  </Badge>
                )}
              </div>
            </CardHeader>

            <CardContent className="space-y-6">
              {/* Pricing */}
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold text-white">$100</span>
                <span className="text-gray-400">/month</span>
              </div>

              {/* Features */}
              <div className="grid gap-3">
                {subscriptionStatus?.plan?.features?.map((feature, index) => (
                  <div key={index} className="flex items-center gap-3">
                    <Check className="h-5 w-5 text-emerald-500 flex-shrink-0" />
                    <span className="text-gray-300">{feature}</span>
                  </div>
                ))}
              </div>

              {/* Current Period Info */}
              {isActive && subscriptionStatus?.currentPeriodEnd && (
                <div className="bg-gray-800/50 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-gray-400 mb-2">
                    <Clock className="h-4 w-4" />
                    <span className="text-sm">Current Billing Period</span>
                  </div>
                  <p className="text-white">
                    {isCanceling ? "Access until: " : "Renews on: "}
                    <span className="font-semibold">
                      {formatDate(subscriptionStatus.currentPeriodEnd)}
                    </span>
                  </p>
                  {isCanceling && (
                    <p className="text-amber-400 text-sm mt-2 flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4" />
                      Your subscription will not renew after this date
                    </p>
                  )}
                </div>
              )}
            </CardContent>

            <CardFooter className="flex flex-col sm:flex-row gap-3">
              {!isActive ? (
                <Button
                  onClick={handleSubscribe}
                  disabled={isLoading}
                  className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700"
                  size="lg"
                >
                  {isLoading ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <CreditCard className="h-4 w-4 mr-2" />
                  )}
                  Subscribe Now
                </Button>
              ) : (
                <>
                  <Button
                    onClick={handleManageSubscription}
                    disabled={isLoading}
                    variant="outline"
                    className="w-full sm:w-auto border-gray-700 hover:bg-gray-800"
                  >
                    {isLoading ? (
                      <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                    ) : (
                      <ExternalLink className="h-4 w-4 mr-2" />
                    )}
                    Manage Billing
                  </Button>

                  {isCanceling ? (
                    <Button
                      onClick={handleReactivate}
                      disabled={reactivateSubscription.isPending}
                      className="w-full sm:w-auto bg-emerald-600 hover:bg-emerald-700"
                    >
                      {reactivateSubscription.isPending ? (
                        <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                      ) : (
                        <RefreshCw className="h-4 w-4 mr-2" />
                      )}
                      Reactivate
                    </Button>
                  ) : (
                    <AlertDialog>
                      <AlertDialogTrigger asChild>
                        <Button
                          variant="outline"
                          className="w-full sm:w-auto border-red-800 text-red-400 hover:bg-red-900/20"
                        >
                          <X className="h-4 w-4 mr-2" />
                          Cancel Subscription
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent className="bg-gray-900 border-gray-800">
                        <AlertDialogHeader>
                          <AlertDialogTitle className="text-white">Cancel Subscription?</AlertDialogTitle>
                          <AlertDialogDescription>
                            Your subscription will remain active until the end of the current billing period.
                            You can reactivate anytime before then.
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <AlertDialogFooter>
                          <AlertDialogCancel className="border-gray-700">Keep Subscription</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={handleCancel}
                            className="bg-red-600 hover:bg-red-700"
                          >
                            Yes, Cancel
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>
                  )}
                </>
              )}
            </CardFooter>
          </Card>

          {/* Invoices */}
          {isActive && (
            <Card className="bg-gray-900/50 border-gray-800 mt-6">
              <CardHeader>
                <CardTitle className="text-lg text-white flex items-center gap-2">
                  <Receipt className="h-5 w-5 text-gray-400" />
                  Payment History
                </CardTitle>
              </CardHeader>
              <CardContent>
                {invoicesLoading ? (
                  <div className="flex justify-center py-4">
                    <Loader2 className="h-6 w-6 animate-spin text-gray-400" />
                  </div>
                ) : invoicesData?.invoices && invoicesData.invoices.length > 0 ? (
                  <div className="space-y-3">
                    {invoicesData.invoices.map((invoice) => (
                      <div
                        key={invoice.id}
                        className="flex items-center justify-between p-3 bg-gray-800/50 rounded-lg"
                      >
                        <div>
                          <p className="text-white font-medium">
                            {formatCurrency(invoice.amount, invoice.currency)}
                          </p>
                          <p className="text-sm text-gray-400">
                            {formatDate(invoice.created)}
                          </p>
                        </div>
                        <div className="flex items-center gap-3">
                          <Badge
                            variant={invoice.status === "paid" ? "default" : "secondary"}
                            className={
                              invoice.status === "paid"
                                ? "bg-emerald-500/20 text-emerald-400"
                                : ""
                            }
                          >
                            {invoice.status}
                          </Badge>
                          {invoice.invoiceUrl && (
                            <a
                              href={invoice.invoiceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-gray-400 hover:text-white"
                            >
                              <ExternalLink className="h-4 w-4" />
                            </a>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-gray-400 text-center py-4">No invoices yet</p>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Side Panel */}
        <div className="space-y-6">
          {/* What's Included */}
          <Card className="bg-gray-900/50 border-gray-800">
            <CardHeader>
              <CardTitle className="text-lg text-white">What's Included</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div className="flex items-start gap-3">
                <div className="p-2 bg-blue-500/20 rounded-lg">
                  <Zap className="h-4 w-4 text-blue-400" />
                </div>
                <div>
                  <p className="text-white font-medium">Unlimited Webhooks</p>
                  <p className="text-sm text-gray-400">Execute as many trades as you need</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="p-2 bg-purple-500/20 rounded-lg">
                  <Shield className="h-4 w-4 text-purple-400" />
                </div>
                <div>
                  <p className="text-white font-medium">Post-Quantum Security</p>
                  <p className="text-sm text-gray-400">Military-grade encryption</p>
                </div>
              </div>
              <div className="flex items-start gap-3">
                <div className="p-2 bg-emerald-500/20 rounded-lg">
                  <BarChart3 className="h-4 w-4 text-emerald-400" />
                </div>
                <div>
                  <p className="text-white font-medium">Advanced Analytics</p>
                  <p className="text-sm text-gray-400">Track performance in real-time</p>
                </div>
              </div>
            </CardContent>
          </Card>

          {/* FAQ */}
          <Card className="bg-gray-900/50 border-gray-800">
            <CardHeader>
              <CardTitle className="text-lg text-white">FAQ</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <div>
                <p className="text-white font-medium mb-1">Can I cancel anytime?</p>
                <p className="text-sm text-gray-400">
                  Yes, you can cancel your subscription at any time. You'll retain access until the end of your billing period.
                </p>
              </div>
              <Separator className="bg-gray-800" />
              <div>
                <p className="text-white font-medium mb-1">What payment methods?</p>
                <p className="text-sm text-gray-400">
                  We accept all major credit cards through Stripe's secure payment system.
                </p>
              </div>
              <Separator className="bg-gray-800" />
              <div>
                <p className="text-white font-medium mb-1">Need help?</p>
                <p className="text-sm text-gray-400">
                  Contact us at support@tradehook.org for any billing questions.
                </p>
              </div>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
