import { useState } from "react";
import { useTranslation } from "react-i18next";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { 
  Plus, 
  Trash2, 
  Copy, 
  Check, 
  RefreshCw, 
  Download,
  ExternalLink,
  Key,
  Server,
  Activity,
  AlertTriangle,
  Info
} from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface NinjaTraderBroker {
  id: number;
  brokerName: string;
  accountName: string;
  apiKey: string;
  environment: "demo" | "live";
  pollingIntervalMs: number;
  maxSignalAgeSeconds: number;
  isActive: boolean;
  lastPolledAt: string | null;
  connectionStatus: "connected" | "disconnected" | "error";
  totalSignalsReceived: number;
  totalSignalsExecuted: number;
  totalSignalsFailed: number;
  createdAt: string;
}

export default function NinjaTraderAccounts() {
  const { t } = useTranslation();
  const { toast } = useToast();
  const queryClient = useQueryClient();
  
  const [isAddDialogOpen, setIsAddDialogOpen] = useState(false);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [newBroker, setNewBroker] = useState({
    brokerName: "",
    accountName: "",
    environment: "demo" as "demo" | "live",
    pollingIntervalMs: 500,
    maxSignalAgeSeconds: 30,
  });

  // Fetch NinjaTrader brokers
  const { data: brokers, isLoading } = useQuery<NinjaTraderBroker[]>({
    queryKey: ["ninjatrader-brokers"],
    queryFn: async () => {
      const response = await fetch("/api/trpc/ninjatraderBroker.list");
      if (!response.ok) throw new Error("Failed to fetch brokers");
      const data = await response.json();
      return data.result?.data || [];
    },
  });

  // Add broker mutation
  const addBrokerMutation = useMutation({
    mutationFn: async (data: typeof newBroker) => {
      const response = await fetch("/api/trpc/ninjatraderBroker.create", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!response.ok) throw new Error("Failed to create broker");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ninjatrader-brokers"] });
      setIsAddDialogOpen(false);
      setNewBroker({
        brokerName: "",
        accountName: "",
        environment: "demo",
        pollingIntervalMs: 500,
        maxSignalAgeSeconds: 30,
      });
      toast({
        title: "Success",
        description: "NinjaTrader broker added successfully",
      });
    },
    onError: (error: Error) => {
      toast({
        title: "Error",
        description: error.message,
        variant: "destructive",
      });
    },
  });

  // Delete broker mutation
  const deleteBrokerMutation = useMutation({
    mutationFn: async (id: number) => {
      const response = await fetch("/api/trpc/ninjatraderBroker.delete", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id }),
      });
      if (!response.ok) throw new Error("Failed to delete broker");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ninjatrader-brokers"] });
      toast({
        title: "Success",
        description: "NinjaTrader broker deleted",
      });
    },
  });

  // Toggle broker active status
  const toggleBrokerMutation = useMutation({
    mutationFn: async ({ id, isActive }: { id: number; isActive: boolean }) => {
      const response = await fetch("/api/trpc/ninjatraderBroker.update", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, isActive }),
      });
      if (!response.ok) throw new Error("Failed to update broker");
      return response.json();
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["ninjatrader-brokers"] });
    },
  });

  const copyToClipboard = async (text: string, keyId: string) => {
    await navigator.clipboard.writeText(text);
    setCopiedKey(keyId);
    setTimeout(() => setCopiedKey(null), 2000);
    toast({
      title: "Copied",
      description: "API key copied to clipboard",
    });
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case "connected":
        return "bg-green-500";
      case "disconnected":
        return "bg-gray-500";
      case "error":
        return "bg-red-500";
      default:
        return "bg-gray-500";
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "connected":
        return <Badge className="bg-green-100 text-green-800">Connected</Badge>;
      case "disconnected":
        return <Badge variant="secondary">Disconnected</Badge>;
      case "error":
        return <Badge variant="destructive">Error</Badge>;
      default:
        return <Badge variant="secondary">Unknown</Badge>;
    }
  };

  return (
    <div className="container mx-auto py-8 px-4 max-w-6xl">
      {/* Header */}
      <div className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-3xl font-bold">NinjaTrader Connections</h1>
          <p className="text-muted-foreground mt-1">
            Manage your NinjaTrader broker connections for signal execution
          </p>
        </div>
        <Dialog open={isAddDialogOpen} onOpenChange={setIsAddDialogOpen}>
          <DialogTrigger asChild>
            <Button>
              <Plus className="w-4 h-4 mr-2" />
              Add Connection
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-[500px]">
            <DialogHeader>
              <DialogTitle>Add NinjaTrader Connection</DialogTitle>
              <DialogDescription>
                Create a new NinjaTrader broker connection. You'll receive an API key to use in your NinjaScript strategy.
              </DialogDescription>
            </DialogHeader>
            <div className="grid gap-4 py-4">
              <div className="grid gap-2">
                <Label htmlFor="brokerName">Broker Name</Label>
                <Input
                  id="brokerName"
                  placeholder="e.g., NinjaTrader - Interactive Brokers"
                  value={newBroker.brokerName}
                  onChange={(e) => setNewBroker({ ...newBroker, brokerName: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="accountName">Account Name (Optional)</Label>
                <Input
                  id="accountName"
                  placeholder="e.g., My Trading Account"
                  value={newBroker.accountName}
                  onChange={(e) => setNewBroker({ ...newBroker, accountName: e.target.value })}
                />
              </div>
              <div className="grid gap-2">
                <Label htmlFor="environment">Environment</Label>
                <Select
                  value={newBroker.environment}
                  onValueChange={(value: "demo" | "live") => setNewBroker({ ...newBroker, environment: value })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="demo">Demo / Simulation</SelectItem>
                    <SelectItem value="live">Live Trading</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="grid gap-2">
                  <Label htmlFor="pollingInterval">Polling Interval (ms)</Label>
                  <Input
                    id="pollingInterval"
                    type="number"
                    min={100}
                    max={5000}
                    value={newBroker.pollingIntervalMs}
                    onChange={(e) => setNewBroker({ ...newBroker, pollingIntervalMs: parseInt(e.target.value) })}
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="maxSignalAge">Signal Expiry (sec)</Label>
                  <Input
                    id="maxSignalAge"
                    type="number"
                    min={5}
                    max={120}
                    value={newBroker.maxSignalAgeSeconds}
                    onChange={(e) => setNewBroker({ ...newBroker, maxSignalAgeSeconds: parseInt(e.target.value) })}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" onClick={() => setIsAddDialogOpen(false)}>
                Cancel
              </Button>
              <Button 
                onClick={() => addBrokerMutation.mutate(newBroker)}
                disabled={!newBroker.brokerName || addBrokerMutation.isPending}
              >
                {addBrokerMutation.isPending ? "Creating..." : "Create Connection"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>

      {/* Setup Instructions */}
      <Alert className="mb-6">
        <Info className="h-4 w-4" />
        <AlertDescription>
          <strong>Setup Instructions:</strong> After creating a connection, download the NinjaScript strategy file and import it into NinjaTrader 8. 
          Configure the strategy with your API key and add it to a chart with your desired instrument.
          <a href="/downloads/TradeHookSignalReceiver.cs" download className="ml-2 text-primary hover:underline inline-flex items-center">
            <Download className="w-3 h-3 mr-1" />
            Download NinjaScript
          </a>
        </AlertDescription>
      </Alert>

      {/* Tabs */}
      <Tabs defaultValue="connections" className="space-y-4">
        <TabsList>
          <TabsTrigger value="connections">Connections</TabsTrigger>
          <TabsTrigger value="setup">Setup Guide</TabsTrigger>
        </TabsList>

        <TabsContent value="connections" className="space-y-4">
          {isLoading ? (
            <div className="flex items-center justify-center py-12">
              <RefreshCw className="w-6 h-6 animate-spin text-muted-foreground" />
            </div>
          ) : brokers && brokers.length > 0 ? (
            <div className="grid gap-4">
              {brokers.map((broker) => (
                <Card key={broker.id}>
                  <CardHeader className="pb-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${getStatusColor(broker.connectionStatus)}`} />
                        <div>
                          <CardTitle className="text-lg">{broker.brokerName}</CardTitle>
                          {broker.accountName && (
                            <CardDescription>{broker.accountName}</CardDescription>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        {getStatusBadge(broker.connectionStatus)}
                        <Badge variant={broker.environment === "live" ? "default" : "secondary"}>
                          {broker.environment === "live" ? "Live" : "Demo"}
                        </Badge>
                        <Switch
                          checked={broker.isActive}
                          onCheckedChange={(checked) => 
                            toggleBrokerMutation.mutate({ id: broker.id, isActive: checked })
                          }
                        />
                      </div>
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="grid gap-4">
                      {/* API Key */}
                      <div className="flex items-center gap-2 p-3 bg-muted rounded-lg">
                        <Key className="w-4 h-4 text-muted-foreground" />
                        <code className="flex-1 text-sm font-mono">
                          {broker.apiKey.substring(0, 8)}...{broker.apiKey.substring(broker.apiKey.length - 8)}
                        </code>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => copyToClipboard(broker.apiKey, broker.id.toString())}
                        >
                          {copiedKey === broker.id.toString() ? (
                            <Check className="w-4 h-4 text-green-500" />
                          ) : (
                            <Copy className="w-4 h-4" />
                          )}
                        </Button>
                      </div>

                      {/* Stats */}
                      <div className="grid grid-cols-4 gap-4 text-center">
                        <div className="p-3 bg-muted/50 rounded-lg">
                          <div className="text-2xl font-bold">{broker.totalSignalsReceived}</div>
                          <div className="text-xs text-muted-foreground">Signals Received</div>
                        </div>
                        <div className="p-3 bg-muted/50 rounded-lg">
                          <div className="text-2xl font-bold text-green-600">{broker.totalSignalsExecuted}</div>
                          <div className="text-xs text-muted-foreground">Executed</div>
                        </div>
                        <div className="p-3 bg-muted/50 rounded-lg">
                          <div className="text-2xl font-bold text-red-600">{broker.totalSignalsFailed}</div>
                          <div className="text-xs text-muted-foreground">Failed</div>
                        </div>
                        <div className="p-3 bg-muted/50 rounded-lg">
                          <div className="text-2xl font-bold">
                            {broker.totalSignalsReceived > 0 
                              ? Math.round((broker.totalSignalsExecuted / broker.totalSignalsReceived) * 100)
                              : 0}%
                          </div>
                          <div className="text-xs text-muted-foreground">Success Rate</div>
                        </div>
                      </div>

                      {/* Settings & Actions */}
                      <div className="flex items-center justify-between pt-2 border-t">
                        <div className="text-sm text-muted-foreground">
                          <span>Polling: {broker.pollingIntervalMs}ms</span>
                          <span className="mx-2">•</span>
                          <span>Signal Expiry: {broker.maxSignalAgeSeconds}s</span>
                          {broker.lastPolledAt && (
                            <>
                              <span className="mx-2">•</span>
                              <span>Last Poll: {new Date(broker.lastPolledAt).toLocaleTimeString()}</span>
                            </>
                          )}
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          className="text-destructive hover:text-destructive"
                          onClick={() => {
                            if (confirm("Are you sure you want to delete this connection?")) {
                              deleteBrokerMutation.mutate(broker.id);
                            }
                          }}
                        >
                          <Trash2 className="w-4 h-4" />
                        </Button>
                      </div>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card>
              <CardContent className="flex flex-col items-center justify-center py-12">
                <Server className="w-12 h-12 text-muted-foreground mb-4" />
                <h3 className="text-lg font-semibold mb-2">No NinjaTrader Connections</h3>
                <p className="text-muted-foreground text-center mb-4">
                  Add a NinjaTrader connection to start receiving trading signals
                </p>
                <Button onClick={() => setIsAddDialogOpen(true)}>
                  <Plus className="w-4 h-4 mr-2" />
                  Add Connection
                </Button>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        <TabsContent value="setup" className="space-y-4">
          <Card>
            <CardHeader>
              <CardTitle>NinjaTrader 8 Setup Guide</CardTitle>
              <CardDescription>
                Follow these steps to connect NinjaTrader 8 to TradeHook
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              {/* Step 1 */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                  1
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Download the NinjaScript Strategy</h4>
                  <p className="text-muted-foreground text-sm mb-2">
                    Download the TradeHookSignalReceiver.cs file and save it to your computer.
                  </p>
                  <Button variant="outline" size="sm" asChild>
                    <a href="/downloads/TradeHookSignalReceiver.cs" download>
                      <Download className="w-4 h-4 mr-2" />
                      Download TradeHookSignalReceiver.cs
                    </a>
                  </Button>
                </div>
              </div>

              {/* Step 2 */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                  2
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Import into NinjaTrader 8</h4>
                  <p className="text-muted-foreground text-sm">
                    In NinjaTrader 8, go to <strong>Tools → Import → NinjaScript Add-On</strong> and select the downloaded file.
                    Alternatively, copy the file to your NinjaTrader strategies folder:
                  </p>
                  <code className="block mt-2 p-2 bg-muted rounded text-sm">
                    Documents\NinjaTrader 8\bin\Custom\Strategies\
                  </code>
                </div>
              </div>

              {/* Step 3 */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                  3
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Create a Connection in TradeHook</h4>
                  <p className="text-muted-foreground text-sm">
                    Click "Add Connection" above to create a new NinjaTrader connection. You'll receive an API key.
                  </p>
                </div>
              </div>

              {/* Step 4 */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                  4
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Configure the Strategy</h4>
                  <p className="text-muted-foreground text-sm mb-2">
                    Open a chart in NinjaTrader with your desired instrument (e.g., ES, NQ). 
                    Right-click → Strategies → Add Strategy → TradeHookSignalReceiver.
                    Configure the following settings:
                  </p>
                  <ul className="list-disc list-inside text-sm text-muted-foreground space-y-1">
                    <li><strong>API Key:</strong> Paste your API key from TradeHook</li>
                    <li><strong>API URL:</strong> https://tradehook.org/api/ninjatrader</li>
                    <li><strong>Poll Interval:</strong> 500ms (recommended)</li>
                    <li><strong>Default Quantity:</strong> Your default order size</li>
                  </ul>
                </div>
              </div>

              {/* Step 5 */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                  5
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Enable the Strategy</h4>
                  <p className="text-muted-foreground text-sm">
                    Click "Enable" to start the strategy. It will begin polling TradeHook for signals.
                    You should see the connection status change to "Connected" in TradeHook.
                  </p>
                </div>
              </div>

              {/* Step 6 */}
              <div className="flex gap-4">
                <div className="flex-shrink-0 w-8 h-8 rounded-full bg-primary text-primary-foreground flex items-center justify-center font-bold">
                  6
                </div>
                <div>
                  <h4 className="font-semibold mb-1">Create a Webhook</h4>
                  <p className="text-muted-foreground text-sm">
                    Go to the Webhooks page and create a new webhook. Select your NinjaTrader connection as the target.
                    Use the webhook URL in your TradingView alerts.
                  </p>
                  <Button variant="outline" size="sm" className="mt-2" asChild>
                    <a href="/webhooks">
                      Go to Webhooks
                      <ExternalLink className="w-3 h-3 ml-2" />
                    </a>
                  </Button>
                </div>
              </div>

              {/* Warning */}
              <Alert variant="destructive" className="mt-4">
                <AlertTriangle className="h-4 w-4" />
                <AlertDescription>
                  <strong>Important:</strong> NinjaTrader 8 must be running with the strategy enabled for signals to execute.
                  Signals will expire after {30} seconds if not polled.
                </AlertDescription>
              </Alert>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </div>
  );
}
