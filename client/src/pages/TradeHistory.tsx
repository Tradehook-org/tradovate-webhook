import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { trpc } from "@/lib/trpc";
import { 
  Activity, 
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  ArrowUpRight,
  ArrowDownRight
} from "lucide-react";

export default function TradeHistory() {
  const { data: trades, isLoading } = trpc.trade.getHistory.useQuery({ limit: 100 });

  const getStatusBadge = (status: string | null) => {
    switch (status) {
      case 'filled':
        return <Badge className="bg-green-500"><CheckCircle2 className="mr-1 h-3 w-3" /> Filled</Badge>;
      case 'sent':
        return <Badge className="bg-blue-500"><Clock className="mr-1 h-3 w-3" /> Sent</Badge>;
      case 'pending':
        return <Badge variant="secondary"><Clock className="mr-1 h-3 w-3" /> Pending</Badge>;
      case 'rejected':
        return <Badge variant="destructive"><XCircle className="mr-1 h-3 w-3" /> Rejected</Badge>;
      case 'error':
        return <Badge variant="destructive"><XCircle className="mr-1 h-3 w-3" /> Error</Badge>;
      default:
        return <Badge variant="outline">Unknown</Badge>;
    }
  };

  const getActionIcon = (action: string | null) => {
    if (action === 'buy') {
      return <ArrowUpRight className="h-4 w-4 text-green-500" />;
    } else if (action === 'sell') {
      return <ArrowDownRight className="h-4 w-4 text-red-500" />;
    }
    return null;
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
          <h1 className="text-2xl font-bold tracking-tight">Trade History</h1>
          <p className="text-muted-foreground">
            View all executed trades and their status
          </p>
        </div>

        {/* Trade History */}
        {isLoading ? (
          <div className="flex items-center justify-center py-12">
            <Loader2 className="h-8 w-8 animate-spin text-muted-foreground" />
          </div>
        ) : trades && trades.length > 0 ? (
          <div className="space-y-4">
            {trades.map((trade) => (
              <Card key={trade.id}>
                <CardContent className="p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-4">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-muted">
                        {getActionIcon(trade.action)}
                      </div>
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="font-semibold">{trade.ticker || 'Unknown'}</span>
                          <Badge variant="outline" className="text-xs">
                            {trade.action?.toUpperCase() || 'N/A'}
                          </Badge>
                        </div>
                        <p className="text-sm text-muted-foreground">
                          {trade.quantity} contracts @ {trade.alertPrice || 'Market'}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      {getStatusBadge(trade.executionStatus)}
                      <p className="text-xs text-muted-foreground mt-1">
                        {formatDate(trade.createdAt)}
                      </p>
                    </div>
                  </div>
                  {trade.errorMessage && (
                    <div className="mt-3 rounded-lg bg-destructive/10 p-2 text-sm text-destructive">
                      {trade.errorMessage}
                    </div>
                  )}
                  <div className="mt-3 grid grid-cols-4 gap-4 text-sm">
                    <div>
                      <p className="text-muted-foreground">Sentiment</p>
                      <p className="font-medium">{trade.sentiment || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Order ID</p>
                      <p className="font-mono">{trade.tradovateOrderId || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Source IP</p>
                      <p className="font-mono text-xs">{trade.sourceIp || 'N/A'}</p>
                    </div>
                    <div>
                      <p className="text-muted-foreground">Alert Time</p>
                      <p className="text-xs">{trade.alertTime || 'N/A'}</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        ) : (
          <Card>
            <CardContent className="flex flex-col items-center justify-center py-12">
              <Activity className="h-12 w-12 text-muted-foreground mb-4" />
              <h3 className="text-lg font-semibold mb-2">No Trade History</h3>
              <p className="text-muted-foreground text-center">
                Trades will appear here once you start receiving TradingView alerts.
              </p>
            </CardContent>
          </Card>
        )}
      </div>
    </DashboardLayout>
  );
}
