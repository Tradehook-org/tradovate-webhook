import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { trpc } from "@/lib/trpc";
import { 
  Activity, 
  CheckCircle2, 
  Link2, 
  Server, 
  TrendingUp, 
  XCircle,
  Loader2,
  AlertTriangle
} from "lucide-react";
import { useSEO } from "@/hooks/useSEO";

export default function Dashboard() {
  // SEO meta tags
  useSEO({
    title: "Dashboard | TradeHook - Trading Automation Overview",
    description: "Monitor your TradeHook trading automation dashboard. View connected accounts, active webhooks, trade executions, and performance metrics.",
    keywords: "trading dashboard, TradeHook dashboard, webhook monitoring, trade execution, futures trading analytics",
    canonicalPath: "/dashboard",
    ogType: "website"
  });
  const { data: stats, isLoading } = trpc.trade.getStats.useQuery();

  const statCards = [
    {
      title: "Connected Accounts",
      value: stats?.connectedAccounts ?? 0,
      total: stats?.totalAccounts ?? 0,
      icon: Server,
      color: "text-blue-500",
      bgColor: "bg-blue-500/10",
    },
    {
      title: "Active Webhooks",
      value: stats?.activeWebhooks ?? 0,
      total: stats?.totalWebhooks ?? 0,
      icon: Link2,
      color: "text-purple-500",
      bgColor: "bg-purple-500/10",
    },
    {
      title: "Total Executions",
      value: stats?.totalExecutions ?? 0,
      icon: Activity,
      color: "text-orange-500",
      bgColor: "bg-orange-500/10",
    },
    {
      title: "Success Rate",
      value: `${stats?.successRate ?? 0}%`,
      icon: TrendingUp,
      color: "text-green-500",
      bgColor: "bg-green-500/10",
    },
  ];

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-muted-foreground">
            Overview of your trading automation status
          </p>
        </div>

        {/* Stats Grid */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : (
          <>
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {statCards.map((stat, index) => (
                <Card key={index}>
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      {stat.title}
                    </CardTitle>
                    <div className={`rounded-lg p-2 ${stat.bgColor}`}>
                      <stat.icon className={`h-4 w-4 ${stat.color}`} />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className="text-2xl font-bold">{stat.value}</div>
                    {stat.total !== undefined && (
                      <p className="text-xs text-muted-foreground">
                        of {stat.total} total
                      </p>
                    )}
                  </CardContent>
                </Card>
              ))}
            </div>

            {/* Trade Summary */}
            <div className="grid gap-4 md:grid-cols-2">
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <CheckCircle2 className="h-5 w-5 text-green-500" />
                    Successful Trades
                  </CardTitle>
                  <CardDescription>
                    Orders that were filled successfully
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-green-500">
                    {stats?.successfulTrades ?? 0}
                  </div>
                </CardContent>
              </Card>

              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <XCircle className="h-5 w-5 text-red-500" />
                    Failed Trades
                  </CardTitle>
                  <CardDescription>
                    Orders that were rejected or errored
                  </CardDescription>
                </CardHeader>
                <CardContent>
                  <div className="text-3xl font-bold text-red-500">
                    {stats?.failedTrades ?? 0}
                  </div>
                </CardContent>
              </Card>
            </div>

            {/* Quick Actions */}
            <Card>
              <CardHeader>
                <CardTitle>Quick Start Guide</CardTitle>
                <CardDescription>
                  Follow these steps to set up your trading automation
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  <div className="flex items-start gap-4">
                    <div className={`rounded-full p-2 ${(stats?.connectedAccounts ?? 0) > 0 ? 'bg-green-500/10' : 'bg-muted'}`}>
                      <Server className={`h-4 w-4 ${(stats?.connectedAccounts ?? 0) > 0 ? 'text-green-500' : 'text-muted-foreground'}`} />
                    </div>
                    <div>
                      <h4 className="font-medium">1. Connect Tradovate Account</h4>
                      <p className="text-sm text-muted-foreground">
                        Link your Demo or Live Tradovate account to start receiving trades.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className={`rounded-full p-2 ${(stats?.activeWebhooks ?? 0) > 0 ? 'bg-green-500/10' : 'bg-muted'}`}>
                      <Link2 className={`h-4 w-4 ${(stats?.activeWebhooks ?? 0) > 0 ? 'text-green-500' : 'text-muted-foreground'}`} />
                    </div>
                    <div>
                      <h4 className="font-medium">2. Create Webhook</h4>
                      <p className="text-sm text-muted-foreground">
                        Generate a unique webhook URL for your TradingView strategy.
                      </p>
                    </div>
                  </div>
                  <div className="flex items-start gap-4">
                    <div className="rounded-full p-2 bg-muted">
                      <AlertTriangle className="h-4 w-4 text-muted-foreground" />
                    </div>
                    <div>
                      <h4 className="font-medium">3. Configure TradingView Alert</h4>
                      <p className="text-sm text-muted-foreground">
                        Set up your TradingView alert to send the JSON payload to your webhook URL.
                      </p>
                    </div>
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
