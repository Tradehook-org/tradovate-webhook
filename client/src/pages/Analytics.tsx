import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trpc } from "@/lib/trpc";
import { useState, useEffect } from "react";
import { 
  TrendingUp, 
  TrendingDown,
  DollarSign,
  Target,
  Calendar,
  Trophy,
  AlertTriangle,
  BarChart3,
  Loader2,
  Activity
} from "lucide-react";

export default function Analytics() {
  const [selectedAccountId, setSelectedAccountId] = useState<number | undefined>(undefined);

  // Get accounts
  const { data: accounts, isLoading: accountsLoading } = trpc.tradovate.list.useQuery();
  
  // Get performance stats
  const { data: stats, isLoading: statsLoading } = trpc.analytics.getStats.useQuery(
    { tradovateAccountId: selectedAccountId },
    { enabled: true }
  );

  // Get daily history
  const { data: dailyHistory, isLoading: historyLoading } = trpc.analytics.getDailyHistory.useQuery(
    { tradovateAccountId: selectedAccountId, limit: 30 }
  );

  // Auto-select first account or "all"
  useEffect(() => {
    if (accounts && accounts.length > 0 && selectedAccountId === undefined) {
      // Start with "all accounts" view
    }
  }, [accounts, selectedAccountId]);

  const formatCurrency = (value: number) => {
    const formatted = Math.abs(value).toLocaleString('en-US', { 
      style: 'currency', 
      currency: 'USD',
      minimumFractionDigits: 2 
    });
    return value < 0 ? `-${formatted}` : formatted;
  };

  const formatPercent = (value: number) => {
    return `${value.toFixed(1)}%`;
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight">Performance Analytics</h1>
            <p className="text-muted-foreground">
              Track your trading performance and consistency metrics
            </p>
          </div>
        </div>

        {/* Account Filter */}
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center gap-4">
              <span className="text-sm font-medium">Filter by Account:</span>
              {accountsLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Select 
                  value={selectedAccountId?.toString() || "all"} 
                  onValueChange={(val) => setSelectedAccountId(val === "all" ? undefined : parseInt(val))}
                >
                  <SelectTrigger className="w-64">
                    <SelectValue placeholder="All Accounts" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All Accounts</SelectItem>
                    {accounts?.map((account) => (
                      <SelectItem key={account.id} value={account.id.toString()}>
                        {account.accountName} ({account.environment})
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
            </div>
          </CardContent>
        </Card>

        {statsLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : stats ? (
          <>
            {/* Key Metrics */}
            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
              {/* Total P/L */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Total P/L</CardTitle>
                  <DollarSign className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className={`text-2xl font-bold ${stats.totalPnl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {formatCurrency(stats.totalPnl)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Across {stats.totalDays} trading days
                  </p>
                </CardContent>
              </Card>

              {/* Win Rate */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Win Rate</CardTitle>
                  <Target className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {formatPercent(stats.winRate)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {stats.winningTrades}W / {stats.losingTrades}L of {stats.totalTrades} trades
                  </p>
                </CardContent>
              </Card>

              {/* Avg Daily P/L */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Avg Daily P/L</CardTitle>
                  <BarChart3 className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className={`text-2xl font-bold ${stats.avgDailyPnl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                    {formatCurrency(stats.avgDailyPnl)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    {stats.profitableDays} profitable days
                  </p>
                </CardContent>
              </Card>

              {/* Consistency Score */}
              <Card>
                <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                  <CardTitle className="text-sm font-medium">Consistency Score</CardTitle>
                  <Activity className="h-4 w-4 text-muted-foreground" />
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold">
                    {formatPercent(stats.consistencyScore)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Based on return variance
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Best/Worst Days & Drawdown */}
            <div className="grid gap-4 md:grid-cols-3">
              {/* Best Day */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Trophy className="h-4 w-4 text-yellow-500" />
                    Best Trading Day
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {stats.bestDay ? (
                    <>
                      <div className="text-2xl font-bold text-green-500">
                        {formatCurrency(stats.bestDay.pnl)}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {new Date(stats.bestDay.date).toLocaleDateString()}
                      </p>
                    </>
                  ) : (
                    <p className="text-muted-foreground">No trading data available</p>
                  )}
                </CardContent>
              </Card>

              {/* Worst Day */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4 text-red-500" />
                    Worst Trading Day
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  {stats.worstDay ? (
                    <>
                      <div className="text-2xl font-bold text-red-500">
                        {formatCurrency(stats.worstDay.pnl)}
                      </div>
                      <p className="text-xs text-muted-foreground">
                        {new Date(stats.worstDay.date).toLocaleDateString()}
                      </p>
                    </>
                  ) : (
                    <p className="text-muted-foreground">No trading data available</p>
                  )}
                </CardContent>
              </Card>

              {/* Max Drawdown */}
              <Card>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <TrendingDown className="h-4 w-4 text-orange-500" />
                    Max Drawdown
                  </CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="text-2xl font-bold text-orange-500">
                    {formatCurrency(stats.maxDrawdown)}
                  </div>
                  <p className="text-xs text-muted-foreground">
                    Peak to trough decline
                  </p>
                </CardContent>
              </Card>
            </div>

            {/* Daily Performance History */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Calendar className="h-5 w-5" />
                  Daily Performance History
                </CardTitle>
                <CardDescription>
                  Your trading results for the past 30 days
                </CardDescription>
              </CardHeader>
              <CardContent>
                {historyLoading ? (
                  <div className="flex items-center justify-center py-8">
                    <Loader2 className="h-6 w-6 animate-spin" />
                  </div>
                ) : dailyHistory && dailyHistory.length > 0 ? (
                  <div className="space-y-2">
                    <div className="grid grid-cols-5 gap-4 text-sm font-medium text-muted-foreground border-b pb-2">
                      <div>Date</div>
                      <div className="text-right">P/L</div>
                      <div className="text-right">Trades</div>
                      <div className="text-right">Win Rate</div>
                      <div className="text-right">Status</div>
                    </div>
                    {dailyHistory.map((day) => {
                      const pnl = parseFloat(day.totalPnl) || 0;
                      const trades = day.tradesExecuted || 0;
                      const wins = day.winningTrades || 0;
                      const winRate = trades > 0 ? (wins / trades) * 100 : 0;
                      
                      return (
                        <div key={day.id} className="grid grid-cols-5 gap-4 text-sm py-2 border-b border-muted">
                          <div>{new Date(day.tradeDate).toLocaleDateString()}</div>
                          <div className={`text-right font-medium ${pnl >= 0 ? 'text-green-500' : 'text-red-500'}`}>
                            {formatCurrency(pnl)}
                          </div>
                          <div className="text-right">{trades}</div>
                          <div className="text-right">{formatPercent(winRate)}</div>
                          <div className="text-right">
                            {pnl > 0 ? (
                              <Badge variant="outline" className="text-green-500 border-green-500">
                                <TrendingUp className="h-3 w-3 mr-1" />
                                Profit
                              </Badge>
                            ) : pnl < 0 ? (
                              <Badge variant="outline" className="text-red-500 border-red-500">
                                <TrendingDown className="h-3 w-3 mr-1" />
                                Loss
                              </Badge>
                            ) : (
                              <Badge variant="outline">Flat</Badge>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-12">
                    <BarChart3 className="h-12 w-12 text-muted-foreground mb-4" />
                    <h3 className="text-lg font-semibold mb-2">No Performance Data</h3>
                    <p className="text-muted-foreground text-center">
                      Start trading to see your daily performance metrics here.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          </>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <BarChart3 className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Analytics Data</h3>
              <p className="text-muted-foreground text-center">
                Performance data will appear here once you start trading.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
