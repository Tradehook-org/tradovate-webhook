import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Textarea } from "@/components/ui/textarea";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useState } from "react";
import { 
  Plus, 
  Link2, 
  Trash2, 
  Loader2,
  Copy,
  RefreshCw,
  Activity,
  CheckCircle2,
  XCircle,
  Settings2
} from "lucide-react";
import { useSEO } from "@/hooks/useSEO";

export default function Webhooks() {
  // SEO meta tags
  useSEO({
    title: "Webhooks | TradeHook - Manage Trading Automation Endpoints",
    description: "Create and manage webhook endpoints for automated trading. Connect TradingView alerts or NinjaTrader signals to execute trades on your Tradovate account.",
    keywords: "trading webhooks, webhook automation, TradingView webhooks, trading endpoints, automated trade execution, webhook management",
    canonicalPath: "/webhooks",
    ogType: "website"
  });
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false);
  const [selectedWebhook, setSelectedWebhook] = useState<number | null>(null);
  const [formData, setFormData] = useState({
    tradovateAccountId: 0,
    strategyName: '',
    strategyDescription: '',
    symbolOverride: '',
    defaultQuantity: 1,
    useAlertQuantity: true,
    maxQuantity: 0,
    orderType: 'market' as 'market' | 'limit' | 'stop' | 'stop_limit',
    requireIpWhitelist: false,
  });

  const utils = trpc.useUtils();
  const { data: webhooks, isLoading } = trpc.webhook.list.useQuery();
  const { data: accounts } = trpc.tradovate.list.useQuery();

  const createMutation = trpc.webhook.create.useMutation({
    onSuccess: (data) => {
      toast.success("Webhook Created", {
        description: "Your webhook URL has been generated."
      });
      setIsCreateDialogOpen(false);
      resetForm();
      utils.webhook.list.invalidate();
    },
    onError: (error) => {
      toast.error("Failed to create webhook", {
        description: error.message
      });
    }
  });

  const deleteMutation = trpc.webhook.delete.useMutation({
    onSuccess: () => {
      toast.success("Webhook Deleted");
      utils.webhook.list.invalidate();
    },
    onError: (error) => {
      toast.error("Failed to delete webhook", {
        description: error.message
      });
    }
  });

  const regenerateMutation = trpc.webhook.regenerateToken.useMutation({
    onSuccess: () => {
      toast.success("Token Regenerated", {
        description: "Your webhook URL has been updated."
      });
      utils.webhook.list.invalidate();
    },
    onError: (error) => {
      toast.error("Failed to regenerate token", {
        description: error.message
      });
    }
  });

  const toggleMutation = trpc.webhook.update.useMutation({
    onSuccess: () => {
      utils.webhook.list.invalidate();
    }
  });

  const resetForm = () => {
    setFormData({
      tradovateAccountId: 0,
      strategyName: '',
      strategyDescription: '',
      symbolOverride: '',
      defaultQuantity: 1,
      useAlertQuantity: true,
      maxQuantity: 0,
      orderType: 'market',
      requireIpWhitelist: false,
    });
  };

  const handleCreate = () => {
    if (!formData.tradovateAccountId || !formData.strategyName) {
      toast.error("Please fill in required fields");
      return;
    }
    createMutation.mutate({
      ...formData,
      maxQuantity: formData.maxQuantity || undefined,
    });
  };

  const copyWebhookUrl = (token: string) => {
    const url = `${window.location.origin}/api/webhook/${token}`;
    navigator.clipboard.writeText(url);
    toast.success("Copied to clipboard");
  };

  const getWebhookUrl = (token: string) => {
    return `${window.location.origin}/api/webhook/${token}`;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Webhooks</h1>
            <p className="text-muted-foreground">
              Manage your TradingView webhook URLs
            </p>
          </div>
          <Dialog open={isCreateDialogOpen} onOpenChange={setIsCreateDialogOpen}>
            <DialogTrigger asChild>
              <Button disabled={!accounts || accounts.length === 0}>
                <Plus className="mr-2 h-4 w-4" />
                Create Webhook
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Create New Webhook</DialogTitle>
                <DialogDescription>
                  Generate a unique webhook URL for your TradingView strategy.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-4 py-4 max-h-[60vh] overflow-y-auto">
                <div className="space-y-2">
                  <Label>Tradovate Account *</Label>
                  <Select 
                    value={formData.tradovateAccountId.toString()} 
                    onValueChange={(value) => setFormData(prev => ({ ...prev, tradovateAccountId: parseInt(value) }))}
                  >
                    <SelectTrigger>
                      <SelectValue placeholder="Select account" />
                    </SelectTrigger>
                    <SelectContent>
                      {accounts?.map((account) => (
                        <SelectItem key={account.id} value={account.id.toString()}>
                          {account.accountName} ({account.environment})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-2">
                  <Label>Strategy Name *</Label>
                  <Input
                    value={formData.strategyName}
                    onChange={(e) => setFormData(prev => ({ ...prev, strategyName: e.target.value }))}
                    placeholder="e.g., ES Breakout Strategy"
                  />
                </div>
                <div className="space-y-2">
                  <Label>Description</Label>
                  <Textarea
                    value={formData.strategyDescription}
                    onChange={(e) => setFormData(prev => ({ ...prev, strategyDescription: e.target.value }))}
                    placeholder="Optional description of your strategy"
                    rows={2}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Symbol Override</Label>
                  <Input
                    value={formData.symbolOverride}
                    onChange={(e) => setFormData(prev => ({ ...prev, symbolOverride: e.target.value }))}
                    placeholder="e.g., ESH5 (leave empty to use alert ticker)"
                  />
                  <p className="text-xs text-muted-foreground">
                    Override the ticker from the alert with a specific Tradovate symbol
                  </p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label>Default Quantity</Label>
                    <Input
                      type="number"
                      min={1}
                      value={formData.defaultQuantity}
                      onChange={(e) => setFormData(prev => ({ ...prev, defaultQuantity: parseInt(e.target.value) || 1 }))}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>Max Quantity</Label>
                    <Input
                      type="number"
                      min={0}
                      value={formData.maxQuantity}
                      onChange={(e) => setFormData(prev => ({ ...prev, maxQuantity: parseInt(e.target.value) || 0 }))}
                      placeholder="0 = no limit"
                    />
                  </div>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Use Alert Quantity</Label>
                    <p className="text-xs text-muted-foreground">Use quantity from TradingView alert</p>
                  </div>
                  <Switch
                    checked={formData.useAlertQuantity}
                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, useAlertQuantity: checked }))}
                  />
                </div>
                <div className="space-y-2">
                  <Label>Order Type</Label>
                  <Select 
                    value={formData.orderType} 
                    onValueChange={(value: 'market' | 'limit' | 'stop' | 'stop_limit') => setFormData(prev => ({ ...prev, orderType: value }))}
                  >
                    <SelectTrigger>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="market">Market</SelectItem>
                      <SelectItem value="limit">Limit</SelectItem>
                      <SelectItem value="stop">Stop</SelectItem>
                      <SelectItem value="stop_limit">Stop Limit</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Require IP Whitelist</Label>
                    <p className="text-xs text-muted-foreground">Only accept requests from whitelisted IPs</p>
                  </div>
                  <Switch
                    checked={formData.requireIpWhitelist}
                    onCheckedChange={(checked) => setFormData(prev => ({ ...prev, requireIpWhitelist: checked }))}
                  />
                </div>
              </div>
              <DialogFooter>
                <Button variant="outline" onClick={() => setIsCreateDialogOpen(false)}>
                  Cancel
                </Button>
                <Button onClick={handleCreate} disabled={createMutation.isPending}>
                  {createMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                  Create Webhook
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        </div>

        {/* Webhooks List */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : webhooks && webhooks.length > 0 ? (
          <div className="space-y-4">
            {webhooks.map((webhook) => (
              <Card key={webhook.id}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
                      <Link2 className="h-5 w-5 text-muted-foreground" />
                      <div>
                        <CardTitle className="text-lg">{webhook.strategyName}</CardTitle>
                        <CardDescription>{webhook.strategyDescription || 'No description'}</CardDescription>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <Badge variant={webhook.isActive ? "default" : "secondary"}>
                        {webhook.isActive ? "Active" : "Inactive"}
                      </Badge>
                      <Switch
                        checked={webhook.isActive}
                        onCheckedChange={(checked) => toggleMutation.mutate({ id: webhook.id, isActive: checked })}
                      />
                    </div>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Webhook URL */}
                  <div className="space-y-2">
                    <Label className="text-xs text-muted-foreground">Webhook URL</Label>
                    <div className="flex gap-2">
                      <Input
                        readOnly
                        value={getWebhookUrl(webhook.webhookToken)}
                        className="font-mono text-sm"
                      />
                      <Button 
                        variant="outline" 
                        size="icon"
                        onClick={() => copyWebhookUrl(webhook.webhookToken)}
                      >
                        <Copy className="h-4 w-4" />
                      </Button>
                      <Button 
                        variant="outline" 
                        size="icon"
                        onClick={() => regenerateMutation.mutate({ id: webhook.id })}
                        disabled={regenerateMutation.isPending}
                      >
                        <RefreshCw className={`h-4 w-4 ${regenerateMutation.isPending ? 'animate-spin' : ''}`} />
                      </Button>
                    </div>
                  </div>

                  {/* Stats */}
                  <div className="grid grid-cols-4 gap-4 rounded-lg bg-muted/50 p-4">
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Activity className="h-4 w-4 text-muted-foreground" />
                        <span className="text-lg font-semibold">{webhook.totalExecutions}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">Total</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <CheckCircle2 className="h-4 w-4 text-green-500" />
                        <span className="text-lg font-semibold text-green-500">{webhook.successfulExecutions}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">Success</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <XCircle className="h-4 w-4 text-red-500" />
                        <span className="text-lg font-semibold text-red-500">{webhook.failedExecutions}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">Failed</p>
                    </div>
                    <div className="text-center">
                      <div className="flex items-center justify-center gap-1">
                        <Settings2 className="h-4 w-4 text-muted-foreground" />
                        <span className="text-lg font-semibold">{webhook.orderType}</span>
                      </div>
                      <p className="text-xs text-muted-foreground">Order Type</p>
                    </div>
                  </div>

                  {/* Settings Summary */}
                  <div className="flex flex-wrap gap-2 text-sm">
                    {webhook.symbolOverride && (
                      <Badge variant="outline">Symbol: {webhook.symbolOverride}</Badge>
                    )}
                    <Badge variant="outline">Qty: {webhook.defaultQuantity}</Badge>
                    {webhook.maxQuantity && (
                      <Badge variant="outline">Max: {webhook.maxQuantity}</Badge>
                    )}
                    {webhook.requireIpWhitelist && (
                      <Badge variant="outline" className="border-yellow-500 text-yellow-500">IP Whitelist Required</Badge>
                    )}
                  </div>

                  {/* Actions */}
                  <div className="flex justify-end gap-2">
                    <Button 
                      variant="destructive" 
                      size="sm"
                      onClick={() => deleteMutation.mutate({ id: webhook.id })}
                      disabled={deleteMutation.isPending}
                    >
                      {deleteMutation.isPending ? (
                        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                      ) : (
                        <Trash2 className="mr-2 h-4 w-4" />
                      )}
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Link2 className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Webhooks Created</h3>
              <p className="text-muted-foreground text-center mb-4">
                {accounts && accounts.length > 0 
                  ? "Create a webhook to start receiving TradingView alerts."
                  : "Connect a Tradovate account first to create webhooks."}
              </p>
              {accounts && accounts.length > 0 && (
                <Button onClick={() => setIsCreateDialogOpen(true)}>
                  <Plus className="mr-2 h-4 w-4" />
                  Create Your First Webhook
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* TradingView Setup Guide */}
        <Card>
          <CardHeader>
            <CardTitle>TradingView Alert Setup</CardTitle>
            <CardDescription>
              Copy this JSON template into your TradingView alert message
            </CardDescription>
          </CardHeader>
          <CardContent>
            <pre className="overflow-x-auto rounded-lg bg-muted p-4 text-sm">
{`{
  "ticker": "{{ticker}}",
  "action": "{{strategy.order.action}}",
  "sentiment": "{{strategy.market_position}}",
  "quantity": "{{strategy.order.contracts}}",
  "price": "{{close}}",
  "time": "{{timenow}}"
}`}
            </pre>
            <Button 
              variant="outline" 
              size="sm" 
              className="mt-4"
              onClick={() => {
                navigator.clipboard.writeText(`{
  "ticker": "{{ticker}}",
  "action": "{{strategy.order.action}}",
  "sentiment": "{{strategy.market_position}}",
  "quantity": "{{strategy.order.contracts}}",
  "price": "{{close}}",
  "time": "{{timenow}}"
}`);
                toast.success("JSON template copied to clipboard");
              }}
            >
              <Copy className="mr-2 h-4 w-4" />
              Copy Template
            </Button>
          </CardContent>
        </Card>
      </div>
    </DashboardLayout>
  );
}
