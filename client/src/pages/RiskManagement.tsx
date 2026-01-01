import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useState, useEffect } from "react";
import { 
  Shield, 
  AlertTriangle,
  DollarSign,
  TrendingDown,
  Power,
  Loader2,
  Settings,
  AlertOctagon,
  CheckCircle2
} from "lucide-react";

export default function RiskManagement() {
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [dailyLossLimit, setDailyLossLimit] = useState("");
  const [maxDrawdown, setMaxDrawdown] = useState("");
  const [maxPositionSize, setMaxPositionSize] = useState("");
  const [killSwitchReason, setKillSwitchReason] = useState("");
  const [isKillSwitchDialogOpen, setIsKillSwitchDialogOpen] = useState(false);

  const utils = trpc.useUtils();
  
  // Get accounts
  const { data: accounts, isLoading: accountsLoading } = trpc.tradovate.list.useQuery();
  
  // Get risk settings for selected account
  const { data: riskSettings, isLoading: settingsLoading } = trpc.risk.getSettings.useQuery(
    { tradovateAccountId: selectedAccountId! },
    { enabled: !!selectedAccountId }
  );

  // Mutations
  const updateSettingsMutation = trpc.risk.updateSettings.useMutation({
    onSuccess: () => {
      toast.success("Risk settings updated");
      utils.risk.getSettings.invalidate();
    },
    onError: (error) => {
      toast.error("Failed to update settings", { description: error.message });
    }
  });

  const activateKillSwitchMutation = trpc.risk.activateKillSwitch.useMutation({
    onSuccess: () => {
      toast.success("Kill switch activated", { description: "All trading has been halted for this account." });
      utils.risk.getSettings.invalidate();
      setIsKillSwitchDialogOpen(false);
      setKillSwitchReason("");
    },
    onError: (error) => {
      toast.error("Failed to activate kill switch", { description: error.message });
    }
  });

  const deactivateKillSwitchMutation = trpc.risk.deactivateKillSwitch.useMutation({
    onSuccess: () => {
      toast.success("Kill switch deactivated", { description: "Trading has been resumed for this account." });
      utils.risk.getSettings.invalidate();
    },
    onError: (error) => {
      toast.error("Failed to deactivate kill switch", { description: error.message });
    }
  });

  // Update form when settings load
  useEffect(() => {
    if (riskSettings) {
      setDailyLossLimit(riskSettings.dailyLossLimit || "");
      setMaxDrawdown(riskSettings.maxDrawdown || "");
      setMaxPositionSize(riskSettings.maxPositionSize?.toString() || "");
    }
  }, [riskSettings]);

  // Auto-select first account
  useEffect(() => {
    if (accounts && accounts.length > 0 && !selectedAccountId) {
      setSelectedAccountId(accounts[0].id);
    }
  }, [accounts, selectedAccountId]);

  const handleSaveSettings = () => {
    if (!selectedAccountId) return;
    
    updateSettingsMutation.mutate({
      tradovateAccountId: selectedAccountId,
      dailyLossLimit: dailyLossLimit || null,
      maxDrawdown: maxDrawdown || null,
      maxPositionSize: maxPositionSize ? parseInt(maxPositionSize) : null,
    });
  };

  const handleActivateKillSwitch = () => {
    if (!selectedAccountId) return;
    activateKillSwitchMutation.mutate({
      tradovateAccountId: selectedAccountId,
      reason: killSwitchReason || "Manual activation"
    });
  };

  const handleDeactivateKillSwitch = () => {
    if (!selectedAccountId) return;
    deactivateKillSwitchMutation.mutate({ tradovateAccountId: selectedAccountId });
  };

  const selectedAccount = accounts?.find(a => a.id === selectedAccountId);

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Risk Management</h1>
            <p className="text-muted-foreground">
              Configure trading limits and safety controls for your accounts
            </p>
          </div>
        </div>

        {/* Account Selector */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Settings className="h-5 w-5" />
              Select Account
            </CardTitle>
          </CardHeader>
          <CardContent>
            {accountsLoading ? (
              <div className="flex items-center gap-2">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading accounts...
              </div>
            ) : accounts && accounts.length > 0 ? (
              <Select 
                value={selectedAccountId?.toString()} 
                onValueChange={(val) => setSelectedAccountId(parseInt(val))}
              >
                <SelectTrigger className="w-full max-w-md">
                  <SelectValue placeholder="Select an account" />
                </SelectTrigger>
                <SelectContent>
                  {accounts.map((account) => (
                    <SelectItem key={account.id} value={account.id.toString()}>
                      {account.accountName} ({account.environment})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            ) : (
              <p className="text-muted-foreground">No accounts connected. Please connect a Tradovate account first.</p>
            )}
          </CardContent>
        </Card>

        {selectedAccountId && (
          <>
            {/* Kill Switch Status */}
            <Card className={riskSettings?.killSwitchActive ? "border-red-500 bg-red-500/5" : ""}>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className={`rounded-lg p-2 ${riskSettings?.killSwitchActive ? "bg-red-500/20" : "bg-primary/10"}`}>
                      <Power className={`h-5 w-5 ${riskSettings?.killSwitchActive ? "text-red-500" : "text-primary"}`} />
                    </div>
                    <div>
                      <CardTitle>Kill Switch</CardTitle>
                      <CardDescription>
                        Emergency stop for all automated trading
                      </CardDescription>
                    </div>
                  </div>
                  <Badge variant={riskSettings?.killSwitchActive ? "destructive" : "secondary"}>
                    {riskSettings?.killSwitchActive ? "ACTIVE" : "Inactive"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                {riskSettings?.killSwitchActive ? (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2 text-red-500">
                      <AlertOctagon className="h-5 w-5" />
                      <span className="font-medium">Trading is currently halted</span>
                    </div>
                    {riskSettings.killSwitchReason && (
                      <p className="text-sm text-muted-foreground">
                        Reason: {riskSettings.killSwitchReason}
                      </p>
                    )}
                    <Button 
                      variant="outline" 
                      onClick={handleDeactivateKillSwitch}
                      disabled={deactivateKillSwitchMutation.isPending}
                    >
                      {deactivateKillSwitchMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                      Resume Trading
                    </Button>
                  </div>
                ) : (
                  <Dialog open={isKillSwitchDialogOpen} onOpenChange={setIsKillSwitchDialogOpen}>
                    <DialogTrigger asChild>
                      <Button variant="destructive">
                        <AlertTriangle className="mr-2 h-4 w-4" />
                        Activate Kill Switch
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Activate Kill Switch</DialogTitle>
                        <DialogDescription>
                          This will immediately stop all automated trading for this account. 
                          All incoming webhook signals will be rejected until the kill switch is deactivated.
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label>Reason (optional)</Label>
                          <Input
                            value={killSwitchReason}
                            onChange={(e) => setKillSwitchReason(e.target.value)}
                            placeholder="e.g., Market volatility, taking a break"
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setIsKillSwitchDialogOpen(false)}>
                          Cancel
                        </Button>
                        <Button 
                          variant="destructive" 
                          onClick={handleActivateKillSwitch}
                          disabled={activateKillSwitchMutation.isPending}
                        >
                          {activateKillSwitchMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Confirm Activation
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                )}
              </CardContent>
            </Card>

            {/* Risk Limits */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Risk Limits
                </CardTitle>
                <CardDescription>
                  Set automatic trading limits to protect your account
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-6">
                {/* Daily Loss Limit */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <DollarSign className="h-4 w-4 text-muted-foreground" />
                    <Label>Daily Loss Limit</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">$</span>
                    <Input
                      type="number"
                      value={dailyLossLimit}
                      onChange={(e) => setDailyLossLimit(e.target.value)}
                      placeholder="e.g., 500"
                      className="max-w-xs"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Trading will be automatically halted if daily losses exceed this amount.
                  </p>
                </div>

                {/* Max Drawdown */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <TrendingDown className="h-4 w-4 text-muted-foreground" />
                    <Label>Maximum Drawdown</Label>
                  </div>
                  <div className="flex items-center gap-2">
                    <span className="text-muted-foreground">$</span>
                    <Input
                      type="number"
                      value={maxDrawdown}
                      onChange={(e) => setMaxDrawdown(e.target.value)}
                      placeholder="e.g., 2000"
                      className="max-w-xs"
                    />
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Trading will be permanently halted if account drops this amount from peak balance.
                  </p>
                </div>

                {/* Max Position Size */}
                <div className="space-y-2">
                  <div className="flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                    <Label>Maximum Position Size</Label>
                  </div>
                  <Input
                    type="number"
                    value={maxPositionSize}
                    onChange={(e) => setMaxPositionSize(e.target.value)}
                    placeholder="e.g., 10"
                    className="max-w-xs"
                  />
                  <p className="text-xs text-muted-foreground">
                    Maximum number of contracts per trade. Overrides webhook quantity if exceeded.
                  </p>
                </div>

                <Button 
                  onClick={handleSaveSettings}
                  disabled={updateSettingsMutation.isPending}
                >
                  {updateSettingsMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Save Risk Settings
                </Button>
              </CardContent>
            </Card>

            {/* Current Status */}
            <Card>
              <CardHeader>
                <CardTitle>Current Status</CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Daily Loss Limit</p>
                    <p className="text-lg font-semibold">
                      {riskSettings?.dailyLossLimit ? `$${riskSettings.dailyLossLimit}` : "Not set"}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Max Drawdown</p>
                    <p className="text-lg font-semibold">
                      {riskSettings?.maxDrawdown ? `$${riskSettings.maxDrawdown}` : "Not set"}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Max Position Size</p>
                    <p className="text-lg font-semibold">
                      {riskSettings?.maxPositionSize ? `${riskSettings.maxPositionSize} contracts` : "Not set"}
                    </p>
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm text-muted-foreground">Peak Balance</p>
                    <p className="text-lg font-semibold">
                      {riskSettings?.peakBalance ? `$${riskSettings.peakBalance}` : "Tracking..."}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </>
        )}
      </div>
    </DashboardLayout>
  );
}
