import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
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
  Key
} from "lucide-react";

export default function Accounts() {
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [formData, setFormData] = useState({
    environment: 'demo' as 'demo' | 'live',
    username: '',
    password: '',
    cid: '',
    sec: '',
  });

  const utils = trpc.useUtils();
  const { data: accounts, isLoading } = trpc.tradovate.list.useQuery();
  
  const connectMutation = trpc.tradovate.connect.useMutation({
    onSuccess: (data) => {
      if (data.requires2FA) {
        toast.info("2FA Required", {
          description: data.message || "Please complete 2FA verification or check your credentials."
        });
      } else {
        toast.success("Account Connected", {
          description: `Successfully connected ${data.accounts?.length ?? 0} account(s).`
        });
        setIsDialogOpen(false);
        setFormData({ environment: 'demo', username: '', password: '', cid: '', sec: '' });
        utils.tradovate.list.invalidate();
      }
    },
    onError: (error) => {
      toast.error("Connection Failed", {
        description: error.message
      });
    }
  });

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

  const handleConnect = () => {
    if (!formData.username || !formData.password || !formData.cid || !formData.sec) {
      toast.error("Please fill in all fields");
      return;
    }
    const cidNumber = parseInt(formData.cid, 10);
    if (isNaN(cidNumber) || cidNumber <= 0) {
      toast.error("CID must be a valid positive number");
      return;
    }
    connectMutation.mutate({
      environment: formData.environment,
      username: formData.username,
      password: formData.password,
      cid: cidNumber,
      sec: formData.sec,
    });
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
                  Enter your Tradovate API credentials. You'll need to generate an API key from Tradovate Trader settings.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4">
                {/* API Key Instructions */}
                <div className="rounded-lg border border-amber-500/50 bg-amber-500/10 p-3">
                  <div className="flex items-start gap-2">
                    <Key className="h-4 w-4 text-amber-500 mt-0.5 shrink-0" />
                    <div className="text-sm">
                      <p className="font-medium text-amber-500">API Credentials Required</p>
                      <p className="text-xs text-amber-500/80 mt-1">
                        To connect, you need to generate API credentials in Tradovate Trader:
                      </p>
                      <ol className="text-xs text-amber-500/80 mt-2 list-decimal list-inside space-y-1">
                        <li>Open Tradovate Trader application</li>
                        <li>Go to Settings → API Access</li>
                        <li>Click "Generate API Key"</li>
                        <li>Copy the CID and Secret values</li>
                        <li>Set a dedicated API password</li>
                      </ol>
                      <a 
                        href="https://trader.tradovate.com" 
                        target="_blank" 
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs text-amber-500 hover:underline mt-2"
                      >
                        Open Tradovate Trader <ExternalLink className="h-3 w-3" />
                      </a>
                    </div>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="environment">Environment</Label>
                  <Select 
                    value={formData.environment} 
                    onValueChange={(value: 'demo' | 'live') => setFormData(prev => ({ ...prev, environment: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select environment" />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="demo">Demo (Simulation)</SelectItem>
                      <SelectItem value="live">Live (Real Trading)</SelectItem>
                    </SelectContent>
                  </Select>
                  <p className="text-xs text-muted-foreground">
                    Start with Demo to test your strategies risk-free
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="cid">Client ID (CID)</Label>
                    <Input
                      id="cid"
                      value={formData.cid}
                      onChange={(e) => setFormData(prev => ({ ...prev, cid: e.target.value }))}
                      placeholder="e.g., 8"
                      type="number"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="sec">API Secret</Label>
                    <Input
                      id="sec"
                      type="password"
                      value={formData.sec}
                      onChange={(e) => setFormData(prev => ({ ...prev, sec: e.target.value }))}
                      placeholder="Your API secret"
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="username">Tradovate Username</Label>
                  <Input
                    id="username"
                    value={formData.username}
                    onChange={(e) => setFormData(prev => ({ ...prev, username: e.target.value }))}
                    placeholder="Enter your Tradovate username"
                    autoComplete="username"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="password">API Password</Label>
                  <Input
                    id="password"
                    type="password"
                    value={formData.password}
                    onChange={(e) => setFormData(prev => ({ ...prev, password: e.target.value }))}
                    placeholder="Enter your dedicated API password"
                    autoComplete="current-password"
                  />
                  <p className="text-xs text-muted-foreground">
                    Use the dedicated API password you set in Tradovate, NOT your regular login password
                  </p>
                </div>

                <div className="flex items-start gap-2 rounded-lg bg-blue-500/10 p-3 text-sm">
                  <Info className="h-4 w-4 text-blue-500 mt-0.5 shrink-0" />
                  <div className="text-blue-500">
                    <p className="font-medium">Works with Prop Accounts</p>
                    <p className="text-xs opacity-80">
                      This works with both regular Tradovate accounts and prop firm accounts (Apex, TopStep, etc.) that use Tradovate as their platform.
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 rounded-lg bg-primary/10 p-3 text-sm">
                  <Shield className="h-4 w-4 text-primary shrink-0" />
                  <span className="text-primary">Your credentials are encrypted with quantum-resistant algorithms</span>
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleConnect} disabled={connectMutation.isPending}>
                  {connectMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Connect Account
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
                      <span className="text-muted-foreground">Account Spec:</span>
                      <span className="font-mono">{account.accountSpec}</span>
                    </div>
                    {account.lastConnected && (
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Last Connected:</span>
                        <span>{new Date(account.lastConnected).toLocaleDateString()}</span>
                      </div>
                    )}
                  </div>
                  <div className="mt-4 flex gap-2">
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
              <h3 className="text-lg font-semibold mb-2">No Accounts Connected</h3>
              <p className="text-muted-foreground text-center mb-4 max-w-md">
                Connect your Tradovate account to start routing TradingView alerts. You'll need your API credentials from Tradovate Trader settings.
              </p>
              <Button onClick={() => setIsDialogOpen(true)}>
                <Plus className="mr-2 h-4 w-4" />
                Connect Your First Account
              </Button>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
