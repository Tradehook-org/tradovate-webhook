import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Label } from "@/components/ui/label";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useState } from "react";
import { 
  Plus, 
  Server, 
  Trash2, 
  Loader2,
  CheckCircle2,
  XCircle,
  AlertCircle,
  Shield,
  Info,
  ExternalLink,
  LogIn
} from "lucide-react";

export default function Accounts() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [environment, setEnvironment] = useState<'demo' | 'live'>('demo');

  const utils = trpc.useUtils();
  const { data: accounts, isLoading } = trpc.tradovate.list.useQuery();

  const disconnectMutation = trpc.tradovate.disconnect.useMutation({
    onSuccess: () => {
      toast.success("Account Disconnected");
      utils.tradovate.list.invalidate();
    },
    onError: (error) => {
      toast.error("Failed to disconnect", {
        description: error.message
      });
    }
  });

  const handleConnectWithOAuth = () => {
    // Redirect to Tradovate OAuth
    const baseUrl = environment === 'demo' 
      ? 'https://demo.tradovateapi.com/v1/auth/oauthtoken'
      : 'https://live.tradovateapi.com/v1/auth/oauthtoken';
    
    const clientId = '9176'; // OAuth CID
    const redirectUri = encodeURIComponent(`${window.location.origin}/api/auth/tradovate/callback`);
    const state = crypto.randomUUID();
    
    // Store state and environment for callback verification
    sessionStorage.setItem('tradovate_oauth_state', state);
    sessionStorage.setItem('tradovate_oauth_env', environment);
    
    // Redirect to Tradovate OAuth
    const oauthUrl = environment === 'demo'
      ? `https://demo.tradovateapi.com/v1/auth/authorize?response_type=code&client_id=${clientId}&redirect_uri=${redirectUri}&state=${state}`
      : `https://live.tradovateapi.com/v1/auth/authorize?response_type=code&client_id=${clientId}&redirect_uri=${redirectUri}&state=${state}`;
    
    window.location.href = oauthUrl;
  };

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case 'connected':
        return <Badge variant="default" className="bg-green-500"><CheckCircle2 className="mr-1 h-3 w-3" /> Connected</Badge>;
      case 'disconnected':
        return <Badge variant="secondary"><XCircle className="mr-1 h-3 w-3" /> Disconnected</Badge>;
      case 'error':
        return <Badge variant="destructive"><AlertCircle className="mr-1 h-3 w-3" /> Error</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Tradovate Accounts</h1>
            <p className="text-muted-foreground">
              Manage your connected Tradovate trading accounts
            </p>
          </div>
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button>
                <Plus className="mr-2 h-4 w-4" />
                Connect Account
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Connect Tradovate Account</DialogTitle>
                <DialogDescription>
                  Sign in securely with your Tradovate account. You'll be redirected to Tradovate's official login page.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                {/* Environment Selection */}
                <div className="space-y-2">
                  <Label htmlFor="environment">Select Environment</Label>
                  <Select 
                    value={environment} 
                    onValueChange={(value: 'demo' | 'live') => setEnvironment(value)}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select environment" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="demo">Demo (Simulation)</SelectItem>
                      <SelectItem value="live">Live (Real Money)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    {environment === 'demo' 
                      ? 'Practice trading with simulated funds - includes prop firm evaluation accounts'
                      : 'Trade with real money - use for funded prop firm accounts or personal live accounts'
                    }
                  </p>
                </div>

                {/* OAuth Info */}
                <div className="rounded-lg border border-green-500/50 bg-green-500/10 p-4">
                  <div className="flex items-start gap-3">
                    <Shield className="h-5 w-5 text-green-500 mt-0.5 shrink-0" />
                    <div className="text-sm">
                      <p className="font-medium text-green-500">Secure OAuth Login</p>
                      <p className="text-xs text-green-500/80 mt-1">
                        You'll be redirected to Tradovate's official login page. Your password is never shared with us - you log in directly with Tradovate.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Supported Accounts */}
                <div className="rounded-lg bg-muted/50 p-4">
                  <p className="text-sm font-medium mb-2">Supported Accounts</p>
                  <ul className="text-xs text-muted-foreground space-y-1">
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3 w-3 text-green-500" />
                      Personal Tradovate accounts
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3 w-3 text-green-500" />
                      NinjaTrader accounts (via Tradovate login)
                    </li>
                    <li className="flex items-center gap-2">
                      <CheckCircle2 className="h-3 w-3 text-green-500" />
                      Prop firm accounts (Apex, TopStep, My Funded Futures, etc.)
                    </li>
                  </ul>
                </div>

                {/* Help Link */}
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <Info className="h-4 w-4" />
                  <span>Don't have a Tradovate account?</span>
                  <a 
                    href="https://www.tradovate.com/signup" 
                    target="_blank" 
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-primary hover:underline"
                  >
                    Sign up free <ExternalLink className="h-3 w-3" />
                  </a>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleConnectWithOAuth} className="bg-[#00D4AA] hover:bg-[#00B894] text-black">
                  <LogIn className="mr-2 h-4 w-4" />
                  Connect with Tradovate
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Accounts List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : accounts && accounts.length > 0 ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {accounts.map((account) => (
              <Card key={account.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Server className="h-5 w-5 text-muted-foreground" />
                      <CardTitle className="text-lg">{account.accountName}</CardTitle>
                    </div>
                    {getStatusBadge(account.connectionStatus)}
                  </div>
                  <CardDescription>
                    {account.environment === 'demo' ? 'Demo Environment' : 'Live Environment'}
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="space-y-2 text-sm">
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Account ID</span>
                      <span className="font-mono">{account.tradovateAccountId}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Username</span>
                      <span>{account.tradovateUsername}</span>
                    </div>
                    {account.lastConnected && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Last Connected</span>
                        <span>{new Date(account.lastConnected).toLocaleDateString()}</span>
                      </div>
                    )}
                  </div>
                  <div className="mt-4 pt-4 border-t">
                    <Button 
                      variant="destructive" 
                      size="sm" 
                      className="w-full"
                      onClick={() => disconnectMutation.mutate({ accountId: account.id })}
                      disabled={disconnectMutation.isPending}
                    >
                      {disconnectMutation.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="mr-2 h-4 w-4" />
                      )}
                      Disconnect
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Server className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-medium mb-2">No Accounts Connected</h3>
              <p className="text-muted-foreground text-center mb-4">
                Connect your Tradovate account to start automating trades from TradingView.
              </p>
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Connect Your First Account
              </Button>
            </CardContent>
          </Card>
        )}

        {/* Info Card */}
        <Card>
          <CardHeader>
            <CardTitle className="text-lg flex items-center gap-2">
              <Info className="h-5 w-5" />
              About Account Connections
            </CardTitle>
          </CardHeader>
          <CardContent className="text-sm text-muted-foreground space-y-2">
            <p>
              <strong>Secure OAuth:</strong> We use Tradovate's official OAuth system. Your password is entered directly on Tradovate's site, never on ours.
            </p>
            <p>
              <strong>Token Refresh:</strong> Access tokens are automatically refreshed to maintain your connection.
            </p>
            <p>
              <strong>Multiple Accounts:</strong> You can connect multiple Tradovate accounts (demo and live) to manage different strategies.
            </p>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
