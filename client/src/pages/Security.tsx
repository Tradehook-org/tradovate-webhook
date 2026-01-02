import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Switch } from "@/components/ui/switch";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { trpc } from "@/lib/trpc";
import { toast } from "sonner";
import { useState } from "react";
import { 
  Shield, 
  Key, 
  Globe, 
  Smartphone,
  Plus,
  Trash2,
  Loader2,
  QrCode,
  Lock,
  History,
  AlertTriangle
} from "lucide-react";
import { useSEO } from "@/hooks/useSEO";

export default function Security() {
  // SEO meta tags
  useSEO({
    title: "Security Settings | TradeHook - Protect Your Trading Account",
    description: "Configure TradeHook security settings. Enable 2FA, manage IP whitelist, review trusted devices, and monitor audit logs for your trading automation.",
    keywords: "trading security, 2FA authentication, IP whitelist, account security, TradeHook security, trading account protection, audit logs",
    canonicalPath: "/security",
    ogType: "website"
  });
  const [is2FADialogOpen, setIs2FADialogOpen] = useState(false);
  const [isIpDialogOpen, setIsIpDialogOpen] = useState(false);
  const [verificationCode, setVerificationCode] = useState('');
  const [tempSecret, setTempSecret] = useState('');
  const [qrCode, setQrCode] = useState('');
  const [newIp, setNewIp] = useState({ ipAddress: '', description: '' });

  const utils = trpc.useUtils();
  const { data: settings, isLoading: settingsLoading } = trpc.security.getSettings.useQuery();
  const { data: ipWhitelist, isLoading: ipLoading } = trpc.security.getIpWhitelist.useQuery();
  const { data: trustedDevices, isLoading: devicesLoading } = trpc.security.getTrustedDevices.useQuery();
  const { data: auditLogs, isLoading: logsLoading } = trpc.security.getAuditLogs.useQuery({ limit: 50 });

  const setup2FAMutation = trpc.security.setup2FA.useMutation({
    onSuccess: (data) => {
      setTempSecret(data.tempSecret);
      setQrCode(data.qrCode);
    },
    onError: (error) => {
      toast.error("Failed to setup 2FA", { description: error.message });
    }
  });

  const verify2FAMutation = trpc.security.verify2FA.useMutation({
    onSuccess: () => {
      toast.success("2FA Enabled", { description: "Two-factor authentication is now active." });
      setIs2FADialogOpen(false);
      setVerificationCode('');
      setTempSecret('');
      setQrCode('');
    },
    onError: (error) => {
      toast.error("Verification Failed", { description: error.message });
    }
  });

  const disable2FAMutation = trpc.security.disable2FA.useMutation({
    onSuccess: () => {
      toast.success("2FA Disabled");
      setVerificationCode('');
    },
    onError: (error) => {
      toast.error("Failed to disable 2FA", { description: error.message });
    }
  });

  const updateSettingsMutation = trpc.security.updateSettings.useMutation({
    onSuccess: () => {
      toast.success("Settings Updated");
      utils.security.getSettings.invalidate();
    },
    onError: (error) => {
      toast.error("Failed to update settings", { description: error.message });
    }
  });

  const addIpMutation = trpc.security.addIpWhitelist.useMutation({
    onSuccess: () => {
      toast.success("IP Added to Whitelist");
      setIsIpDialogOpen(false);
      setNewIp({ ipAddress: '', description: '' });
      utils.security.getIpWhitelist.invalidate();
    },
    onError: (error) => {
      toast.error("Failed to add IP", { description: error.message });
    }
  });

  const removeIpMutation = trpc.security.removeIpWhitelist.useMutation({
    onSuccess: () => {
      toast.success("IP Removed from Whitelist");
      utils.security.getIpWhitelist.invalidate();
    },
    onError: (error) => {
      toast.error("Failed to remove IP", { description: error.message });
    }
  });

  const removeDeviceMutation = trpc.security.removeTrustedDevice.useMutation({
    onSuccess: () => {
      toast.success("Device Removed");
      utils.security.getTrustedDevices.invalidate();
    },
    onError: (error) => {
      toast.error("Failed to remove device", { description: error.message });
    }
  });

  const handleSetup2FA = () => {
    setup2FAMutation.mutate();
  };

  const handleVerify2FA = () => {
    if (!verificationCode || verificationCode.length !== 6) {
      toast.error("Please enter a 6-digit code");
      return;
    }
    verify2FAMutation.mutate({ tempSecret, code: verificationCode });
  };

  const formatDate = (date: Date | string | null) => {
    if (!date) return 'N/A';
    return new Date(date).toLocaleString();
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Security Settings</h1>
          <p className="text-muted-foreground">
            Manage your account security and access controls
          </p>
        </div>

        <Tabs defaultValue="settings" className="space-y-6">
          <TabsList>
            <TabsTrigger value="settings">Settings</TabsTrigger>
            <TabsTrigger value="ip-whitelist">IP Whitelist</TabsTrigger>
            <TabsTrigger value="devices">Trusted Devices</TabsTrigger>
            <TabsTrigger value="audit">Audit Log</TabsTrigger>
          </TabsList>

          {/* Settings Tab */}
          <TabsContent value="settings" className="space-y-6">
            {/* 2FA Card */}
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="rounded-lg bg-primary/10 p-2">
                      <Key className="h-5 w-5 text-primary" />
                    </div>
                    <div>
                      <CardTitle>Two-Factor Authentication</CardTitle>
                      <CardDescription>
                        Add an extra layer of security with TOTP verification
                      </CardDescription>
                    </div>
                  </div>
                  <Badge variant={settings?.require2faForTrades ? "default" : "secondary"}>
                    {settings?.require2faForTrades ? "Enabled" : "Disabled"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <Dialog open={is2FADialogOpen} onOpenChange={setIs2FADialogOpen}>
                  <DialogTrigger asChild>
                    <Button onClick={handleSetup2FA}>
                      <QrCode className="mr-2 h-4 w-4" />
                      {settings?.require2faForTrades ? "Reconfigure 2FA" : "Enable 2FA"}
                    </Button>
                  </DialogTrigger>
                  <DialogContent className="sm:max-w-md">
                    <DialogHeader>
                      <DialogTitle>Setup Two-Factor Authentication</DialogTitle>
                      <DialogDescription>
                        Scan the QR code with your authenticator app
                      </DialogDescription>
                    </DialogHeader>
                    <div className="space-y-4 py-4">
                      {setup2FAMutation.isPending ? (
                        <div className="flex justify-center py-8">
                          <Loader2 className="h-8 w-8 animate-spin" />
                        </div>
                      ) : qrCode ? (
                        <>
                          <div className="flex justify-center">
                            <img src={qrCode} alt="2FA QR Code" className="rounded-lg" />
                          </div>
                          <div className="space-y-2">
                            <Label>Verification Code</Label>
                            <Input
                              value={verificationCode}
                              onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                              placeholder="Enter 6-digit code"
                              maxLength={6}
                              className="text-center text-2xl tracking-widest"
                            />
                          </div>
                        </>
                      ) : (
                        <p className="text-center text-muted-foreground">
                          Click "Enable 2FA" to generate a QR code
                        </p>
                      )}
                    </div>
                    <DialogFooter>
                      <Button variant="outline" onClick={() => setIs2FADialogOpen(false)}>
                        Cancel
                      </Button>
                      <Button 
                        onClick={handleVerify2FA} 
                        disabled={verify2FAMutation.isPending || !qrCode}
                      >
                        {verify2FAMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                        Verify & Enable
                      </Button>
                    </DialogFooter>
                  </DialogContent>
                </Dialog>
              </CardContent>
            </Card>

            {/* Security Options */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Shield className="h-5 w-5" />
                  Security Options
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Require 2FA for Trades</Label>
                    <p className="text-sm text-muted-foreground">
                      Require verification code before executing trades
                    </p>
                  </div>
                  <Switch
                    checked={settings?.require2faForTrades ?? false}
                    onCheckedChange={(checked) => 
                      updateSettingsMutation.mutate({ require2faForTrades: checked })
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Require 2FA for Settings</Label>
                    <p className="text-sm text-muted-foreground">
                      Require verification code to change security settings
                    </p>
                  </div>
                  <Switch
                    checked={settings?.require2faForSettings ?? true}
                    onCheckedChange={(checked) => 
                      updateSettingsMutation.mutate({ require2faForSettings: checked })
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Allow TradingView IPs</Label>
                    <p className="text-sm text-muted-foreground">
                      Automatically whitelist known TradingView server IPs
                    </p>
                  </div>
                  <Switch
                    checked={settings?.allowTradingViewIps ?? true}
                    onCheckedChange={(checked) => 
                      updateSettingsMutation.mutate({ allowTradingViewIps: checked })
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Enforce IP Whitelist</Label>
                    <p className="text-sm text-muted-foreground">
                      Only accept webhook requests from whitelisted IPs
                    </p>
                  </div>
                  <Switch
                    checked={settings?.enforceIpWhitelist ?? false}
                    onCheckedChange={(checked) => 
                      updateSettingsMutation.mutate({ enforceIpWhitelist: checked })
                    }
                  />
                </div>
              </CardContent>
            </Card>

            {/* Notification Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5" />
                  Notifications
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Notify on Trade Execution</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive notifications when trades are executed
                    </p>
                  </div>
                  <Switch
                    checked={settings?.notifyOnTrade ?? true}
                    onCheckedChange={(checked) => 
                      updateSettingsMutation.mutate({ notifyOnTrade: checked })
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Notify on Login</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive notifications when your account is accessed
                    </p>
                  </div>
                  <Switch
                    checked={settings?.notifyOnLogin ?? true}
                    onCheckedChange={(checked) => 
                      updateSettingsMutation.mutate({ notifyOnLogin: checked })
                    }
                  />
                </div>
                <div className="flex items-center justify-between">
                  <div>
                    <Label>Notify on Errors</Label>
                    <p className="text-sm text-muted-foreground">
                      Receive notifications when trade execution fails
                    </p>
                  </div>
                  <Switch
                    checked={settings?.notifyOnError ?? true}
                    onCheckedChange={(checked) => 
                      updateSettingsMutation.mutate({ notifyOnError: checked })
                    }
                  />
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* IP Whitelist Tab */}
          <TabsContent value="ip-whitelist" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <Globe className="h-5 w-5 text-muted-foreground" />
                    <div>
                      <CardTitle>IP Whitelist</CardTitle>
                      <CardDescription>
                        Restrict webhook access to specific IP addresses
                      </CardDescription>
                    </div>
                  </div>
                  <Dialog open={isIpDialogOpen} onOpenChange={setIsIpDialogOpen}>
                    <DialogTrigger asChild>
                      <Button size="sm">
                        <Plus className="mr-2 h-4 w-4" />
                        Add IP
                      </Button>
                    </DialogTrigger>
                    <DialogContent>
                      <DialogHeader>
                        <DialogTitle>Add IP to Whitelist</DialogTitle>
                        <DialogDescription>
                          Enter an IP address to allow webhook access
                        </DialogDescription>
                      </DialogHeader>
                      <div className="space-y-4 py-4">
                        <div className="space-y-2">
                          <Label>IP Address</Label>
                          <Input
                            value={newIp.ipAddress}
                            onChange={(e) => setNewIp(prev => ({ ...prev, ipAddress: e.target.value }))}
                            placeholder="e.g., 192.168.1.1"
                          />
                        </div>
                        <div className="space-y-2">
                          <Label>Description (optional)</Label>
                          <Input
                            value={newIp.description}
                            onChange={(e) => setNewIp(prev => ({ ...prev, description: e.target.value }))}
                            placeholder="e.g., Home office"
                          />
                        </div>
                      </div>
                      <DialogFooter>
                        <Button variant="outline" onClick={() => setIsIpDialogOpen(false)}>
                          Cancel
                        </Button>
                        <Button 
                          onClick={() => addIpMutation.mutate(newIp)}
                          disabled={addIpMutation.isPending || !newIp.ipAddress}
                        >
                          {addIpMutation.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
                          Add IP
                        </Button>
                      </DialogFooter>
                    </DialogContent>
                  </Dialog>
                </div>
              </CardHeader>
              <CardContent>
                {ipLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                ) : ipWhitelist && ipWhitelist.length > 0 ? (
                  <div className="space-y-2">
                    {ipWhitelist.map((ip) => (
                      <div key={ip.id} className="flex items-center justify-between rounded-lg border p-3">
                        <div>
                          <p className="font-mono">{ip.ipAddress}</p>
                          {ip.description && (
                            <p className="text-sm text-muted-foreground">{ip.description}</p>
                          )}
                        </div>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={() => removeIpMutation.mutate({ id: ip.id })}
                          disabled={removeIpMutation.isPending}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-8">
                    No IP addresses whitelisted. TradingView IPs are automatically allowed if enabled.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Trusted Devices Tab */}
          <TabsContent value="devices" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <Smartphone className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <CardTitle>Trusted Devices</CardTitle>
                    <CardDescription>
                      Devices that have been verified for your account
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {devicesLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                ) : trustedDevices && trustedDevices.length > 0 ? (
                  <div className="space-y-2">
                    {trustedDevices.map((device) => (
                      <div key={device.id} className="flex items-center justify-between rounded-lg border p-3">
                        <div>
                          <p className="font-medium">{device.deviceName || 'Unknown Device'}</p>
                          <p className="text-sm text-muted-foreground">
                            Last used: {formatDate(device.lastUsed)}
                          </p>
                        </div>
                        <Button 
                          variant="ghost" 
                          size="icon"
                          onClick={() => removeDeviceMutation.mutate({ id: device.id })}
                          disabled={removeDeviceMutation.isPending}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-8">
                    No trusted devices registered.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>

          {/* Audit Log Tab */}
          <TabsContent value="audit" className="space-y-6">
            <Card>
              <CardHeader>
                <div className="flex items-center gap-3">
                  <History className="h-5 w-5 text-muted-foreground" />
                  <div>
                    <CardTitle>Audit Log</CardTitle>
                    <CardDescription>
                      Recent security events and activities
                    </CardDescription>
                  </div>
                </div>
              </CardHeader>
              <CardContent>
                {logsLoading ? (
                  <div className="flex justify-center py-8">
                    <Loader2 className="h-8 w-8 animate-spin" />
                  </div>
                ) : auditLogs && auditLogs.length > 0 ? (
                  <div className="space-y-2 max-h-96 overflow-y-auto">
                    {auditLogs.map((log) => (
                      <div key={log.id} className="flex items-start gap-3 rounded-lg border p-3">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <Badge variant="outline" className="text-xs">
                              {log.eventType}
                            </Badge>
                            <span className="text-xs text-muted-foreground">
                              {formatDate(log.createdAt)}
                            </span>
                          </div>
                          <p className="text-sm mt-1">{log.description}</p>
                          {log.ipAddress && (
                            <p className="text-xs text-muted-foreground mt-1">
                              IP: {log.ipAddress}
                            </p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-center text-muted-foreground py-8">
                    No audit logs available.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
