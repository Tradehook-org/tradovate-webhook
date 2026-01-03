import { useState } from "react";
import { useLocation } from "wouter";
import { trpc } from "@/lib/trpc";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { Separator } from "@/components/ui/separator";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import {
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
} from "@/components/ui/tabs";
import {
  Users,
  Shield,
  Mail,
  Search,
  ArrowLeft,
  Loader2,
  Crown,
  UserPlus,
  Ban,
  Gift,
  Send,
  BarChart3,
  Clock,
  CheckCircle,
  XCircle,
  RefreshCw,
} from "lucide-react";

export default function AdminHub() {
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [whitelistEmail, setWhitelistEmail] = useState("");
  const [whitelistReason, setWhitelistReason] = useState("");
  const [broadcastSubject, setBroadcastSubject] = useState("");
  const [broadcastContent, setBroadcastContent] = useState("");
  const [isWhitelistDialogOpen, setIsWhitelistDialogOpen] = useState(false);
  const [isBroadcastDialogOpen, setIsBroadcastDialogOpen] = useState(false);

  // tRPC queries
  const { data: stats, isLoading: statsLoading } = trpc.admin.getStats.useQuery();
  const { data: usersData, isLoading: usersLoading, refetch: refetchUsers } = 
    trpc.admin.listUsers.useQuery({
      page: currentPage,
      limit: 20,
      search: searchQuery || undefined,
    });

  // tRPC mutations
  const whitelistUser = trpc.admin.whitelistUser.useMutation({
    onSuccess: () => {
      toast.success("User whitelisted successfully");
      setIsWhitelistDialogOpen(false);
      setWhitelistEmail("");
      setWhitelistReason("");
      refetchUsers();
    },
    onError: (error) => {
      toast.error("Failed to whitelist user", { description: error.message });
    },
  });

  const removeWhitelist = trpc.admin.removeWhitelist.useMutation({
    onSuccess: () => {
      toast.success("Whitelist removed");
      refetchUsers();
    },
    onError: (error) => {
      toast.error("Failed to remove whitelist", { description: error.message });
    },
  });

  const grantSubscription = trpc.admin.grantSubscription.useMutation({
    onSuccess: (data) => {
      toast.success("Subscription granted", {
        description: `Access until ${new Date(data.endDate).toLocaleDateString()}`,
      });
      refetchUsers();
    },
    onError: (error) => {
      toast.error("Failed to grant subscription", { description: error.message });
    },
  });

  const cancelSubscription = trpc.admin.cancelSubscription.useMutation({
    onSuccess: () => {
      toast.success("Subscription canceled");
      refetchUsers();
    },
    onError: (error) => {
      toast.error("Failed to cancel subscription", { description: error.message });
    },
  });

  const sendBroadcast = trpc.admin.sendBroadcast.useMutation({
    onSuccess: (data) => {
      toast.success("Broadcast sent", {
        description: `Sent to ${data.sent} users, ${data.failed} failed`,
      });
      setIsBroadcastDialogOpen(false);
      setBroadcastSubject("");
      setBroadcastContent("");
    },
    onError: (error) => {
      toast.error("Failed to send broadcast", { description: error.message });
    },
  });

  const handleWhitelist = () => {
    if (!whitelistEmail || !whitelistReason) {
      toast.error("Please fill in all fields");
      return;
    }
    whitelistUser.mutate({
      email: whitelistEmail,
      reason: whitelistReason,
    });
  };

  const handleBroadcast = () => {
    if (!broadcastSubject || !broadcastContent) {
      toast.error("Please fill in subject and content");
      return;
    }
    sendBroadcast.mutate({
      subject: broadcastSubject,
      htmlContent: `<div style="font-family: Arial, sans-serif;">${broadcastContent.replace(/\n/g, '<br>')}</div>`,
      textContent: broadcastContent,
    });
  };

  const formatDate = (date: Date | string | null) => {
    if (!date) return "N/A";
    return new Date(date).toLocaleDateString("en-US", {
      year: "numeric",
      month: "short",
      day: "numeric",
    });
  };

  const getStatusBadge = (user: any) => {
    if (user.isLifetimeWhitelisted) {
      return <Badge className="bg-purple-500/20 text-purple-400 border-purple-500/30">Whitelisted</Badge>;
    }
    if (user.subscriptionStatus === "active") {
      return <Badge className="bg-emerald-500/20 text-emerald-400 border-emerald-500/30">Active</Badge>;
    }
    if (user.subscriptionStatus === "trialing") {
      return <Badge className="bg-blue-500/20 text-blue-400 border-blue-500/30">Trial</Badge>;
    }
    return <Badge className="bg-gray-500/20 text-gray-400 border-gray-500/30">Inactive</Badge>;
  };

  return (
    <div className="container max-w-7xl mx-auto py-8 px-4">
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
        <div className="flex items-center gap-3 mb-2">
          <Shield className="h-8 w-8 text-emerald-500" />
          <h1 className="text-3xl font-bold text-white">Admin Hub</h1>
        </div>
        <p className="text-gray-400">Manage subscriptions, users, and communications</p>
      </div>

      {/* Stats Cards */}
      <div className="grid gap-4 md:grid-cols-4 mb-8">
        <Card className="bg-gray-900/50 border-gray-800">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-blue-500/20 rounded-lg">
                <Users className="h-6 w-6 text-blue-500" />
              </div>
              <div>
                <p className="text-sm text-gray-400">Total Users</p>
                <p className="text-2xl font-bold text-white">
                  {statsLoading ? "..." : stats?.totalUsers || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-900/50 border-gray-800">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-emerald-500/20 rounded-lg">
                <Crown className="h-6 w-6 text-emerald-500" />
              </div>
              <div>
                <p className="text-sm text-gray-400">Active Subscriptions</p>
                <p className="text-2xl font-bold text-white">
                  {statsLoading ? "..." : stats?.activeSubscriptions || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-900/50 border-gray-800">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-purple-500/20 rounded-lg">
                <Gift className="h-6 w-6 text-purple-500" />
              </div>
              <div>
                <p className="text-sm text-gray-400">Whitelisted Users</p>
                <p className="text-2xl font-bold text-white">
                  {statsLoading ? "..." : stats?.whitelistedUsers || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card className="bg-gray-900/50 border-gray-800">
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <div className="p-3 bg-amber-500/20 rounded-lg">
                <Clock className="h-6 w-6 text-amber-500" />
              </div>
              <div>
                <p className="text-sm text-gray-400">Recent Signups (7d)</p>
                <p className="text-2xl font-bold text-white">
                  {statsLoading ? "..." : stats?.recentSignups || 0}
                </p>
              </div>
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Main Content Tabs */}
      <Tabs defaultValue="users" className="space-y-6">
        <TabsList className="bg-gray-900/50 border border-gray-800">
          <TabsTrigger value="users" className="data-[state=active]:bg-gray-800">
            <Users className="h-4 w-4 mr-2" />
            Users
          </TabsTrigger>
          <TabsTrigger value="whitelist" className="data-[state=active]:bg-gray-800">
            <Gift className="h-4 w-4 mr-2" />
            Whitelist
          </TabsTrigger>
          <TabsTrigger value="broadcast" className="data-[state=active]:bg-gray-800">
            <Mail className="h-4 w-4 mr-2" />
            Broadcast
          </TabsTrigger>
        </TabsList>

        {/* Users Tab */}
        <TabsContent value="users">
          <Card className="bg-gray-900/50 border-gray-800">
            <CardHeader>
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-white">User Management</CardTitle>
                  <CardDescription>View and manage all users</CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <div className="relative">
                    <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-500" />
                    <Input
                      placeholder="Search users..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 w-64 bg-gray-800 border-gray-700"
                    />
                  </div>
                  <Button
                    variant="outline"
                    size="icon"
                    onClick={() => refetchUsers()}
                    className="border-gray-700"
                  >
                    <RefreshCw className="h-4 w-4" />
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent>
              {usersLoading ? (
                <div className="flex items-center justify-center py-8">
                  <Loader2 className="h-8 w-8 animate-spin text-emerald-500" />
                </div>
              ) : (
                <>
                  <Table>
                    <TableHeader>
                      <TableRow className="border-gray-800">
                        <TableHead className="text-gray-400">User</TableHead>
                        <TableHead className="text-gray-400">Email</TableHead>
                        <TableHead className="text-gray-400">Status</TableHead>
                        <TableHead className="text-gray-400">Subscription End</TableHead>
                        <TableHead className="text-gray-400">Joined</TableHead>
                        <TableHead className="text-gray-400 text-right">Actions</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {usersData?.users.map((user) => (
                        <TableRow key={user.id} className="border-gray-800">
                          <TableCell className="text-white font-medium">
                            {user.name || `User #${user.id}`}
                          </TableCell>
                          <TableCell className="text-gray-400">
                            <div className="flex flex-col">
                              <span>{user.email || "N/A"}</span>
                              {user.personalEmail && (
                                <span className="text-xs text-gray-500">
                                  Personal: {user.personalEmail}
                                </span>
                              )}
                            </div>
                          </TableCell>
                          <TableCell>{getStatusBadge(user)}</TableCell>
                          <TableCell className="text-gray-400">
                            {user.isLifetimeWhitelisted ? "Lifetime" : formatDate(user.subscriptionEnd)}
                          </TableCell>
                          <TableCell className="text-gray-400">
                            {formatDate(user.createdAt)}
                          </TableCell>
                          <TableCell className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              {!user.isLifetimeWhitelisted && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => {
                                    setWhitelistEmail(user.email || "");
                                    setIsWhitelistDialogOpen(true);
                                  }}
                                  className="text-purple-400 hover:text-purple-300"
                                >
                                  <Gift className="h-4 w-4" />
                                </Button>
                              )}
                              {user.isLifetimeWhitelisted && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => removeWhitelist.mutate({ userId: user.id })}
                                  className="text-red-400 hover:text-red-300"
                                >
                                  <Ban className="h-4 w-4" />
                                </Button>
                              )}
                              {!user.isLifetimeWhitelisted && user.subscriptionStatus !== "active" && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => grantSubscription.mutate({ userId: user.id, months: 1 })}
                                  className="text-emerald-400 hover:text-emerald-300"
                                >
                                  <Crown className="h-4 w-4" />
                                </Button>
                              )}
                              {user.subscriptionStatus === "active" && !user.isLifetimeWhitelisted && (
                                <Button
                                  variant="ghost"
                                  size="sm"
                                  onClick={() => cancelSubscription.mutate({ userId: user.id, immediate: false })}
                                  className="text-amber-400 hover:text-amber-300"
                                >
                                  <XCircle className="h-4 w-4" />
                                </Button>
                              )}
                            </div>
                          </TableCell>
                        </TableRow>
                      ))}
                    </TableBody>
                  </Table>

                  {/* Pagination */}
                  {usersData && usersData.totalPages > 1 && (
                    <div className="flex items-center justify-between mt-4">
                      <p className="text-sm text-gray-400">
                        Page {usersData.page} of {usersData.totalPages} ({usersData.total} total users)
                      </p>
                      <div className="flex gap-2">
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          disabled={currentPage === 1}
                          className="border-gray-700"
                        >
                          Previous
                        </Button>
                        <Button
                          variant="outline"
                          size="sm"
                          onClick={() => setCurrentPage((p) => Math.min(usersData.totalPages, p + 1))}
                          disabled={currentPage === usersData.totalPages}
                          className="border-gray-700"
                        >
                          Next
                        </Button>
                      </div>
                    </div>
                  )}
                </>
              )}
            </CardContent>
          </Card>
        </TabsContent>

        {/* Whitelist Tab */}
        <TabsContent value="whitelist">
          <Card className="bg-gray-900/50 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white">Whitelist Management</CardTitle>
              <CardDescription>
                Grant lifetime free access to specific users
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="bg-gray-800/50 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-white mb-4">Add to Whitelist</h3>
                <div className="grid gap-4 md:grid-cols-2">
                  <div className="space-y-2">
                    <Label htmlFor="whitelist-email" className="text-gray-300">
                      Email Address
                    </Label>
                    <Input
                      id="whitelist-email"
                      type="email"
                      placeholder="user@example.com"
                      value={whitelistEmail}
                      onChange={(e) => setWhitelistEmail(e.target.value)}
                      className="bg-gray-900 border-gray-700"
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="whitelist-reason" className="text-gray-300">
                      Reason
                    </Label>
                    <Input
                      id="whitelist-reason"
                      placeholder="e.g., Founding partner"
                      value={whitelistReason}
                      onChange={(e) => setWhitelistReason(e.target.value)}
                      className="bg-gray-900 border-gray-700"
                    />
                  </div>
                </div>
                <Button
                  onClick={handleWhitelist}
                  disabled={whitelistUser.isPending}
                  className="mt-4 bg-purple-600 hover:bg-purple-700"
                >
                  {whitelistUser.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <UserPlus className="h-4 w-4 mr-2" />
                  )}
                  Add to Whitelist
                </Button>
              </div>

              <Separator className="bg-gray-800" />

              <div>
                <h3 className="text-lg font-semibold text-white mb-4">Currently Whitelisted</h3>
                <div className="space-y-2">
                  {usersData?.users
                    .filter((u) => u.isLifetimeWhitelisted)
                    .map((user) => (
                      <div
                        key={user.id}
                        className="flex items-center justify-between p-4 bg-gray-800/50 rounded-lg"
                      >
                        <div>
                          <p className="text-white font-medium">{user.email}</p>
                          <p className="text-sm text-gray-400">{user.whitelistedReason || "No reason specified"}</p>
                        </div>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => removeWhitelist.mutate({ userId: user.id })}
                          className="text-red-400 hover:text-red-300 hover:bg-red-900/20"
                        >
                          <Ban className="h-4 w-4 mr-2" />
                          Remove
                        </Button>
                      </div>
                    ))}
                  {!usersData?.users.some((u) => u.isLifetimeWhitelisted) && (
                    <p className="text-gray-400 text-center py-4">No whitelisted users found</p>
                  )}
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Broadcast Tab */}
        <TabsContent value="broadcast">
          <Card className="bg-gray-900/50 border-gray-800">
            <CardHeader>
              <CardTitle className="text-white">Email Broadcast</CardTitle>
              <CardDescription>
                Send announcements to all active subscribers
              </CardDescription>
            </CardHeader>
            <CardContent className="space-y-6">
              <div className="space-y-4">
                <div className="space-y-2">
                  <Label htmlFor="broadcast-subject" className="text-gray-300">
                    Subject
                  </Label>
                  <Input
                    id="broadcast-subject"
                    placeholder="Important announcement..."
                    value={broadcastSubject}
                    onChange={(e) => setBroadcastSubject(e.target.value)}
                    className="bg-gray-800 border-gray-700"
                  />
                </div>
                <div className="space-y-2">
                  <Label htmlFor="broadcast-content" className="text-gray-300">
                    Message Content
                  </Label>
                  <Textarea
                    id="broadcast-content"
                    placeholder="Write your message here..."
                    value={broadcastContent}
                    onChange={(e) => setBroadcastContent(e.target.value)}
                    className="bg-gray-800 border-gray-700 min-h-[200px]"
                  />
                </div>
                <Button
                  onClick={handleBroadcast}
                  disabled={sendBroadcast.isPending}
                  className="bg-emerald-600 hover:bg-emerald-700"
                >
                  {sendBroadcast.isPending ? (
                    <Loader2 className="h-4 w-4 mr-2 animate-spin" />
                  ) : (
                    <Send className="h-4 w-4 mr-2" />
                  )}
                  Send Broadcast
                </Button>
              </div>

              <Separator className="bg-gray-800" />

              <div className="bg-amber-900/20 border border-amber-800/50 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <Mail className="h-5 w-5 text-amber-500 mt-0.5" />
                  <div>
                    <p className="text-amber-400 font-medium">Broadcast Guidelines</p>
                    <ul className="text-sm text-gray-400 mt-2 space-y-1">
                      <li>• Broadcasts are sent to all users with active subscriptions</li>
                      <li>• Whitelisted users will also receive broadcasts</li>
                      <li>• Users can unsubscribe from marketing emails in their settings</li>
                      <li>• System alerts and subscription notices cannot be disabled</li>
                    </ul>
                  </div>
                </div>
              </div>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Whitelist Dialog */}
      <Dialog open={isWhitelistDialogOpen} onOpenChange={setIsWhitelistDialogOpen}>
        <DialogContent className="bg-gray-900 border-gray-800">
          <DialogHeader>
            <DialogTitle className="text-white">Whitelist User</DialogTitle>
            <DialogDescription>
              Grant lifetime free access to this user
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label className="text-gray-300">Email</Label>
              <Input
                value={whitelistEmail}
                onChange={(e) => setWhitelistEmail(e.target.value)}
                className="bg-gray-800 border-gray-700"
              />
            </div>
            <div className="space-y-2">
              <Label className="text-gray-300">Reason</Label>
              <Input
                value={whitelistReason}
                onChange={(e) => setWhitelistReason(e.target.value)}
                placeholder="e.g., Beta tester, Partner, etc."
                className="bg-gray-800 border-gray-700"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setIsWhitelistDialogOpen(false)}
              className="border-gray-700"
            >
              Cancel
            </Button>
            <Button
              onClick={handleWhitelist}
              disabled={whitelistUser.isPending}
              className="bg-purple-600 hover:bg-purple-700"
            >
              {whitelistUser.isPending && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Whitelist
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
