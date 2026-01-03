import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { toast } from "sonner";
import {
  User,
  Mail,
  CheckCircle2,
  AlertCircle,
  Loader2,
  ArrowLeft,
  Shield,
  Building2,
  Save,
} from "lucide-react";

export default function Profile() {
  const [, navigate] = useLocation();
  const [personalEmail, setPersonalEmail] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Get current user data
  const { data: user, isLoading, refetch } = trpc.user.me.useQuery();
  
  // Mutation to update personal email
  const updateEmail = trpc.user.updatePersonalEmail.useMutation({
    onSuccess: () => {
      toast.success("Email Updated", {
        description: "Your personal email has been saved successfully.",
      });
      refetch();
      setPersonalEmail("");
    },
    onError: (error) => {
      toast.error("Error", {
        description: error.message || "Failed to update email",
      });
    },
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!personalEmail.trim()) {
      toast.error("Error", { description: "Please enter a valid email address" });
      return;
    }
    
    // Basic email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(personalEmail)) {
      toast.error("Error", { description: "Please enter a valid email address" });
      return;
    }

    // Check if it's a Tradovate email
    if (personalEmail.toLowerCase().includes("@tradovate")) {
      toast.error("Invalid Email", { 
        description: "Please use a personal email address, not your Tradovate account email." 
      });
      return;
    }

    setIsSubmitting(true);
    try {
      await updateEmail.mutateAsync({ email: personalEmail });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-[400px]">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
      </div>
    );
  }

  const hasPersonalEmail = user?.personalEmail && user.personalEmail.length > 0;
  const isTradovateEmail = user?.email?.toLowerCase().includes("@tradovate");

  return (
    <div className="container max-w-4xl mx-auto py-8 px-4">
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
        <h1 className="text-3xl font-bold text-white mb-2">Profile Settings</h1>
        <p className="text-gray-400">Manage your account information and communication preferences</p>
      </div>

      <div className="grid gap-6">
        {/* Personal Email Card - Most Important */}
        <Card className="bg-gray-900/50 border-gray-800">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-emerald-500/20 rounded-lg">
                <Mail className="h-6 w-6 text-emerald-500" />
              </div>
              <div>
                <CardTitle className="text-xl text-white">Personal Email</CardTitle>
                <CardDescription>
                  Used for billing, receipts, and important notifications
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-6">
            {/* Warning if no personal email */}
            {!hasPersonalEmail && (
              <div className="bg-amber-500/10 border border-amber-500/30 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="h-5 w-5 text-amber-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-amber-400 font-medium">Personal email required</p>
                    <p className="text-gray-400 text-sm mt-1">
                      You must add a personal email address before you can subscribe. 
                      Tradovate account emails cannot receive communications.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* Current Personal Email */}
            {hasPersonalEmail && (
              <div className="bg-gray-800/50 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="text-gray-400 text-sm mb-1">Current Personal Email</p>
                    <p className="text-white font-medium">{user?.personalEmail}</p>
                  </div>
                  <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                    <CheckCircle2 className="h-3 w-3 mr-1" />
                    Active
                  </Badge>
                </div>
              </div>
            )}

            {/* Update Email Form */}
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="personalEmail" className="text-gray-300">
                  {hasPersonalEmail ? "Update Email Address" : "Add Personal Email"}
                </Label>
                <Input
                  id="personalEmail"
                  type="email"
                  placeholder="your.email@example.com"
                  value={personalEmail}
                  onChange={(e) => setPersonalEmail(e.target.value)}
                  className="bg-gray-800 border-gray-700 text-white placeholder:text-gray-500"
                />
                <p className="text-gray-500 text-sm">
                  This email will be used for Stripe billing, subscription receipts, and service notifications.
                </p>
              </div>
              <Button
                type="submit"
                disabled={isSubmitting || !personalEmail.trim()}
                className="bg-emerald-600 hover:bg-emerald-700"
              >
                {isSubmitting ? (
                  <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                ) : (
                  <Save className="h-4 w-4 mr-2" />
                )}
                {hasPersonalEmail ? "Update Email" : "Save Email"}
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Broker Account Info Card */}
        <Card className="bg-gray-900/50 border-gray-800">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-blue-500/20 rounded-lg">
                <Building2 className="h-6 w-6 text-blue-500" />
              </div>
              <div>
                <CardTitle className="text-xl text-white">Broker Connection</CardTitle>
                <CardDescription>
                  Your connected Tradovate account information
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="bg-gray-800/50 rounded-lg p-4">
                <p className="text-gray-400 text-sm mb-1">Account Name</p>
                <p className="text-white font-medium">{user?.name || "N/A"}</p>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <p className="text-gray-400 text-sm mb-1">Tradovate ID</p>
                <p className="text-white font-medium">{user?.tradovateUserId || "N/A"}</p>
              </div>
            </div>
            
            {isTradovateEmail && (
              <div className="bg-gray-800/50 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <Shield className="h-5 w-5 text-gray-500 flex-shrink-0 mt-0.5" />
                  <div>
                    <p className="text-gray-400 text-sm">Tradovate Account Email</p>
                    <p className="text-gray-500 text-sm mt-1">
                      {user?.email}
                    </p>
                    <p className="text-gray-600 text-xs mt-2">
                      This auto-generated email is only used for broker authentication and cannot receive communications.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Account Security Card */}
        <Card className="bg-gray-900/50 border-gray-800">
          <CardHeader>
            <div className="flex items-center gap-3">
              <div className="p-2 bg-purple-500/20 rounded-lg">
                <User className="h-6 w-6 text-purple-500" />
              </div>
              <div>
                <CardTitle className="text-xl text-white">Account Details</CardTitle>
                <CardDescription>
                  Your TradeHook account information
                </CardDescription>
              </div>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="bg-gray-800/50 rounded-lg p-4">
                <p className="text-gray-400 text-sm mb-1">User ID</p>
                <p className="text-white font-medium">#{user?.id}</p>
              </div>
              <div className="bg-gray-800/50 rounded-lg p-4">
                <p className="text-gray-400 text-sm mb-1">Account Status</p>
                <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">
                  Active
                </Badge>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
