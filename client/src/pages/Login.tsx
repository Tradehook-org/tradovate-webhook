import { useState } from "react";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle, CardFooter } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Shield, Loader2, ArrowLeft, Eye, EyeOff, AlertCircle, Info, Clock } from "lucide-react";
import { Link } from "wouter";
import { useAuth } from "@/_core/hooks/useAuth";

export default function Login() {
  const [, setLocation] = useLocation();
  const { refetch } = useAuth();
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);
  const [environment, setEnvironment] = useState<"demo" | "live">("demo");
  
  // Device verification state
  const [needsVerification, setNeedsVerification] = useState(false);
  const [verificationCode, setVerificationCode] = useState("");
  const [pTicket, setPTicket] = useState("");
  const [deviceId, setDeviceId] = useState("");
  const [waitTime, setWaitTime] = useState(0);
  
  const [formData, setFormData] = useState({
    username: "",
    password: "",
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/login", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          username: formData.username,
          password: formData.password,
          environment,
          pTicket: pTicket || undefined,
          deviceId: deviceId || undefined,
        }),
      });

      // Handle non-JSON responses
      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        const text = await response.text();
        console.error("Non-JSON response:", text.substring(0, 200));
        setError("Server error: received non-JSON response. Please try again later.");
        return;
      }

      const data = await response.json();

      if (data.success) {
        // Store tokens for Tradovate API calls
        if (data.accessToken) {
          sessionStorage.setItem("tradovate_access_token", data.accessToken);
          sessionStorage.setItem("tradovate_environment", environment);
        }
        await refetch();
        setLocation("/dashboard");
      } else if (data.needsVerification) {
        setNeedsVerification(true);
        setPTicket(data.pTicket);
        setDeviceId(data.deviceId);
        setWaitTime(data.pTime || 0);
        setError("Device verification required. Please check your email for a verification code from Tradovate.");
      } else {
        setError(data.error || "Login failed. Please check your credentials.");
      }
    } catch (err) {
      console.error("Login error:", err);
      setError(err instanceof Error ? err.message : "Login failed. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerification = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/auth/verify-device", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        credentials: "include",
        body: JSON.stringify({
          username: formData.username,
          password: formData.password,
          verificationCode,
          pTicket,
          deviceId,
          environment,
        }),
      });

      const contentType = response.headers.get("content-type");
      if (!contentType || !contentType.includes("application/json")) {
        setError("Server error: received non-JSON response. Please try again later.");
        return;
      }

      const data = await response.json();

      if (data.success) {
        if (data.accessToken) {
          sessionStorage.setItem("tradovate_access_token", data.accessToken);
          sessionStorage.setItem("tradovate_environment", environment);
        }
        await refetch();
        setLocation("/dashboard");
      } else {
        setError(data.error || "Verification failed");
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : "Verification failed");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-background p-4">
      <div className="w-full max-w-md">
        <div className="flex justify-center mb-8">
          <Link href="/">
            <div className="flex items-center gap-2 cursor-pointer">
              <Shield className="h-10 w-10 text-primary" />
              <span className="text-2xl font-bold">Tradovate Webhook</span>
            </div>
          </Link>
        </div>

        <Card>
          <CardHeader className="space-y-1">
            <CardTitle className="text-2xl text-center">
              {needsVerification ? "Device Verification" : "Sign In"}
            </CardTitle>
            <CardDescription className="text-center">
              {needsVerification 
                ? "Enter the verification code sent to your email"
                : "Sign in with your Tradovate account"
              }
            </CardDescription>
          </CardHeader>
          <CardContent>
            {error && (
              <div className={`p-3 text-sm rounded-md mb-4 flex items-start gap-2 ${
                needsVerification && error.includes("verification") 
                  ? "text-blue-500 bg-blue-50 dark:bg-blue-950/50" 
                  : "text-red-500 bg-red-50 dark:bg-red-950/50"
              }`}>
                <AlertCircle className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}

            {waitTime > 0 && needsVerification && (
              <div className="p-3 text-sm rounded-md mb-4 flex items-start gap-2 text-amber-500 bg-amber-50 dark:bg-amber-950/50">
                <Clock className="h-4 w-4 mt-0.5 flex-shrink-0" />
                <span>Please wait {waitTime} seconds before retrying.</span>
              </div>
            )}

            {!needsVerification ? (
              <form onSubmit={handleSubmit} className="space-y-4">
                {/* Environment Toggle */}
                <div className="space-y-2">
                  <Label>Environment</Label>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant={environment === "demo" ? "default" : "outline"}
                      className={`flex-1 ${environment === "demo" ? "bg-primary" : ""}`}
                      onClick={() => setEnvironment("demo")}
                    >
                      Demo (Simulation)
                    </Button>
                    <Button
                      type="button"
                      variant={environment === "live" ? "default" : "outline"}
                      className={`flex-1 ${environment === "live" ? "bg-orange-500 hover:bg-orange-600" : ""}`}
                      onClick={() => setEnvironment("live")}
                    >
                      Live (Real Money)
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {environment === "demo" 
                      ? "Practice trading with simulated funds"
                      : "⚠️ Real money trading - use with caution"
                    }
                  </p>
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="username">Tradovate Username</Label>
                  <Input
                    id="username"
                    type="text"
                    placeholder="Enter your Tradovate username"
                    value={formData.username}
                    onChange={(e) => setFormData({ ...formData, username: e.target.value })}
                    required
                    disabled={isLoading}
                  />
                </div>
                
                <div className="space-y-2">
                  <Label htmlFor="password">Password</Label>
                  <div className="relative">
                    <Input
                      id="password"
                      type={showPassword ? "text" : "password"}
                      placeholder="Enter your Tradovate password"
                      value={formData.password}
                      onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                      required
                      disabled={isLoading}
                    />
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      className="absolute right-0 top-0 h-full px-3 py-2 hover:bg-transparent"
                      onClick={() => setShowPassword(!showPassword)}
                    >
                      {showPassword ? (
                        <EyeOff className="h-4 w-4 text-muted-foreground" />
                      ) : (
                        <Eye className="h-4 w-4 text-muted-foreground" />
                      )}
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Use the same password you use to log into Tradovate Trader
                  </p>
                </div>

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Signing in...
                    </>
                  ) : (
                    "Sign In"
                  )}
                </Button>
              </form>
            ) : (
              <form onSubmit={handleVerification} className="space-y-4">
                <div className="p-3 bg-muted/50 rounded-lg text-sm">
                  <p className="text-muted-foreground">
                    Tradovate has sent a verification code to your registered email address. 
                    This is a security measure to verify your device.
                  </p>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="verificationCode">Verification Code</Label>
                  <Input
                    id="verificationCode"
                    type="text"
                    placeholder="Enter code from email"
                    value={verificationCode}
                    onChange={(e) => setVerificationCode(e.target.value)}
                    required
                    disabled={isLoading}
                  />
                </div>

                <Button type="submit" className="w-full" disabled={isLoading}>
                  {isLoading ? (
                    <>
                      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      Verifying...
                    </>
                  ) : (
                    "Verify & Sign In"
                  )}
                </Button>

                <Button
                  type="button"
                  variant="ghost"
                  className="w-full"
                  onClick={() => {
                    setNeedsVerification(false);
                    setVerificationCode("");
                    setPTicket("");
                    setDeviceId("");
                    setWaitTime(0);
                    setError(null);
                  }}
                >
                  ← Back to login
                </Button>
              </form>
            )}

            {/* Help Section */}
            {!needsVerification && (
              <div className="mt-6 p-4 bg-muted/50 rounded-lg border">
                <div className="flex items-start gap-2">
                  <Info className="h-4 w-4 text-primary mt-0.5" />
                  <div>
                    <h3 className="text-sm font-medium text-primary mb-2">Don't have a Tradovate account?</h3>
                    <p className="text-xs text-muted-foreground mb-2">
                      Sign up for a free demo account to practice trading with simulated funds.
                    </p>
                    <a 
                      href="https://trader.tradovate.com" 
                      target="_blank" 
                      rel="noopener noreferrer"
                      className="text-xs text-primary hover:underline inline-block"
                    >
                      Create Tradovate Account →
                    </a>
                  </div>
                </div>
              </div>
            )}
          </CardContent>
          <CardFooter className="flex flex-col space-y-4">
            <Link href="/">
              <Button variant="ghost" size="sm" className="w-full">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Home
              </Button>
            </Link>
          </CardFooter>
        </Card>
      </div>
    </div>
  );
}
