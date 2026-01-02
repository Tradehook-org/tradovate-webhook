import DashboardLayout from "@/components/DashboardLayout";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useState, useMemo } from "react";
import { 
  Calculator, 
  DollarSign, 
  Target, 
  AlertTriangle,
  TrendingUp,
  TrendingDown,
  Info,
  Copy,
  CheckCircle2
} from "lucide-react";
import { toast } from "sonner";
import { useSEO } from "@/hooks/useSEO";

// Futures contract specifications
const FUTURES_CONTRACTS = {
  ES: { name: "E-mini S&P 500", tickSize: 0.25, tickValue: 12.50, margin: 15180, exchange: "CME" },
  NQ: { name: "E-mini NASDAQ 100", tickSize: 0.25, tickValue: 5.00, margin: 21120, exchange: "CME" },
  MES: { name: "Micro E-mini S&P 500", tickSize: 0.25, tickValue: 1.25, margin: 1518, exchange: "CME" },
  MNQ: { name: "Micro E-mini NASDAQ 100", tickSize: 0.25, tickValue: 0.50, margin: 2112, exchange: "CME" },
  CL: { name: "Crude Oil", tickSize: 0.01, tickValue: 10.00, margin: 6600, exchange: "NYMEX" },
  MCL: { name: "Micro Crude Oil", tickSize: 0.01, tickValue: 1.00, margin: 660, exchange: "NYMEX" },
  GC: { name: "Gold", tickSize: 0.10, tickValue: 10.00, margin: 11000, exchange: "COMEX" },
  MGC: { name: "Micro Gold", tickSize: 0.10, tickValue: 1.00, margin: 1100, exchange: "COMEX" },
  SI: { name: "Silver", tickSize: 0.005, tickValue: 25.00, margin: 16500, exchange: "COMEX" },
  RTY: { name: "E-mini Russell 2000", tickSize: 0.10, tickValue: 5.00, margin: 7260, exchange: "CME" },
  YM: { name: "E-mini Dow Jones", tickSize: 1.00, tickValue: 5.00, margin: 9900, exchange: "CBOT" },
  ZB: { name: "30-Year T-Bond", tickSize: 0.03125, tickValue: 31.25, margin: 4400, exchange: "CBOT" },
  ZN: { name: "10-Year T-Note", tickSize: 0.015625, tickValue: 15.625, margin: 2200, exchange: "CBOT" },
  "6E": { name: "Euro FX", tickSize: 0.00005, tickValue: 6.25, margin: 2640, exchange: "CME" },
};

type ContractSymbol = keyof typeof FUTURES_CONTRACTS;

export default function PositionCalculator() {
  // SEO meta tags
  useSEO({
    title: "Futures Position Calculator | TradeHook - Risk Management Tool",
    description: "Calculate optimal futures position sizes based on account balance and risk tolerance. Supports ES, NQ, CL, GC, and more with real-time margin requirements.",
    keywords: "futures position calculator, position sizing, risk management, futures trading, ES calculator, NQ calculator, margin calculator, stop loss calculator",
    canonicalPath: "/calculator",
    ogType: "website"
  });

  const [accountBalance, setAccountBalance] = useState("50000");
  const [riskPercent, setRiskPercent] = useState("1");
  const [riskDollars, setRiskDollars] = useState("");
  const [selectedContract, setSelectedContract] = useState<ContractSymbol>("ES");
  const [entryPrice, setEntryPrice] = useState("");
  const [stopLoss, setStopLoss] = useState("");
  const [takeProfit, setTakeProfit] = useState("");
  const [riskMode, setRiskMode] = useState<"percent" | "dollars">("percent");
  const [copied, setCopied] = useState(false);

  const contract = FUTURES_CONTRACTS[selectedContract];

  // Calculate position size and risk metrics
  const calculations = useMemo(() => {
    const balance = parseFloat(accountBalance) || 0;
    const entry = parseFloat(entryPrice) || 0;
    const stop = parseFloat(stopLoss) || 0;
    const target = parseFloat(takeProfit) || 0;
    
    // Determine risk amount
    let riskAmount = 0;
    if (riskMode === "percent") {
      const percent = parseFloat(riskPercent) || 0;
      riskAmount = balance * (percent / 100);
    } else {
      riskAmount = parseFloat(riskDollars) || 0;
    }

    if (!entry || !stop || !contract) {
      return null;
    }

    // Calculate stop distance in ticks
    const stopDistance = Math.abs(entry - stop);
    const stopTicks = stopDistance / contract.tickSize;
    const riskPerContract = stopTicks * contract.tickValue;

    // Calculate position size
    const positionSize = riskPerContract > 0 ? Math.floor(riskAmount / riskPerContract) : 0;
    const actualRisk = positionSize * riskPerContract;
    const actualRiskPercent = balance > 0 ? (actualRisk / balance) * 100 : 0;

    // Calculate margin required
    const marginRequired = positionSize * contract.margin;
    const marginPercent = balance > 0 ? (marginRequired / balance) * 100 : 0;

    // Calculate reward if take profit is set
    let rewardPerContract = 0;
    let totalReward = 0;
    let riskRewardRatio = 0;
    if (target) {
      const targetDistance = Math.abs(target - entry);
      const targetTicks = targetDistance / contract.tickSize;
      rewardPerContract = targetTicks * contract.tickValue;
      totalReward = positionSize * rewardPerContract;
      riskRewardRatio = riskPerContract > 0 ? rewardPerContract / riskPerContract : 0;
    }

    // Determine trade direction
    const isLong = stop < entry;

    return {
      positionSize,
      riskPerContract,
      actualRisk,
      actualRiskPercent,
      marginRequired,
      marginPercent,
      stopTicks,
      rewardPerContract,
      totalReward,
      riskRewardRatio,
      isLong,
      stopDistance,
      targetDistance: target ? Math.abs(target - entry) : 0
    };
  }, [accountBalance, riskPercent, riskDollars, riskMode, selectedContract, entryPrice, stopLoss, takeProfit, contract]);

  const formatCurrency = (value: number) => {
    return value.toLocaleString('en-US', { style: 'currency', currency: 'USD', minimumFractionDigits: 2 });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    toast.success("Copied to clipboard");
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div>
          <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
            <Calculator className="h-6 w-6 text-purple-500" />
            Futures Position Calculator
          </h1>
          <p className="text-muted-foreground">
            Calculate optimal position sizes based on your risk tolerance and stop loss distance
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-6">
          {/* Input Section */}
          <div className="lg:col-span-2 space-y-6">
            {/* Account & Risk Settings */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <DollarSign className="h-5 w-5" />
                  Account & Risk Settings
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="balance">Account Balance ($)</Label>
                    <Input
                      id="balance"
                      type="number"
                      placeholder="50000"
                      value={accountBalance}
                      onChange={(e) => setAccountBalance(e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label>Risk Mode</Label>
                    <Tabs value={riskMode} onValueChange={(v) => setRiskMode(v as "percent" | "dollars")}>
                      <TabsList className="grid w-full grid-cols-2">
                        <TabsTrigger value="percent">% of Account</TabsTrigger>
                        <TabsTrigger value="dollars">Fixed $</TabsTrigger>
                      </TabsList>
                    </Tabs>
                  </div>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  {riskMode === "percent" ? (
                    <div className="space-y-2">
                      <Label htmlFor="riskPercent">Risk Per Trade (%)</Label>
                      <Input
                        id="riskPercent"
                        type="number"
                        step="0.1"
                        placeholder="1"
                        value={riskPercent}
                        onChange={(e) => setRiskPercent(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">
                        Risk Amount: {formatCurrency((parseFloat(accountBalance) || 0) * (parseFloat(riskPercent) || 0) / 100)}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Label htmlFor="riskDollars">Risk Per Trade ($)</Label>
                      <Input
                        id="riskDollars"
                        type="number"
                        placeholder="500"
                        value={riskDollars}
                        onChange={(e) => setRiskDollars(e.target.value)}
                      />
                      <p className="text-xs text-muted-foreground">
                        Risk %: {((parseFloat(riskDollars) || 0) / (parseFloat(accountBalance) || 1) * 100).toFixed(2)}%
                      </p>
                    </div>
                  )}

                  <div className="space-y-2">
                    <Label htmlFor="contract">Futures Contract</Label>
                    <Select value={selectedContract} onValueChange={(v) => setSelectedContract(v as ContractSymbol)}>
                      <SelectTrigger>
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {Object.entries(FUTURES_CONTRACTS).map(([symbol, info]) => (
                          <SelectItem key={symbol} value={symbol}>
                            {symbol} - {info.name}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
              </CardContent>
            </Card>

            {/* Trade Setup */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Target className="h-5 w-5" />
                  Trade Setup
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="grid sm:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label htmlFor="entry">Entry Price</Label>
                    <Input
                      id="entry"
                      type="number"
                      step={contract.tickSize}
                      placeholder={selectedContract === "ES" ? "5000.00" : "0.00"}
                      value={entryPrice}
                      onChange={(e) => setEntryPrice(e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="stop" className="flex items-center gap-1">
                      Stop Loss
                      <Badge variant="destructive" className="text-xs">Required</Badge>
                    </Label>
                    <Input
                      id="stop"
                      type="number"
                      step={contract.tickSize}
                      placeholder={selectedContract === "ES" ? "4990.00" : "0.00"}
                      value={stopLoss}
                      onChange={(e) => setStopLoss(e.target.value)}
                    />
                  </div>
                  
                  <div className="space-y-2">
                    <Label htmlFor="target" className="flex items-center gap-1">
                      Take Profit
                      <Badge variant="outline" className="text-xs">Optional</Badge>
                    </Label>
                    <Input
                      id="target"
                      type="number"
                      step={contract.tickSize}
                      placeholder={selectedContract === "ES" ? "5020.00" : "0.00"}
                      value={takeProfit}
                      onChange={(e) => setTakeProfit(e.target.value)}
                    />
                  </div>
                </div>

                {calculations && (
                  <div className="flex items-center gap-2 pt-2">
                    <Badge variant={calculations.isLong ? "default" : "destructive"} className="text-sm">
                      {calculations.isLong ? (
                        <><TrendingUp className="h-3 w-3 mr-1" /> LONG</>
                      ) : (
                        <><TrendingDown className="h-3 w-3 mr-1" /> SHORT</>
                      )}
                    </Badge>
                    <span className="text-sm text-muted-foreground">
                      Stop: {calculations.stopTicks.toFixed(0)} ticks ({calculations.stopDistance.toFixed(2)} points)
                    </span>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Contract Specifications */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg flex items-center gap-2">
                  <Info className="h-5 w-5" />
                  Contract Specifications: {selectedContract}
                </CardTitle>
              </CardHeader>
              <CardContent>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
                  <div>
                    <p className="text-muted-foreground">Full Name</p>
                    <p className="font-medium">{contract.name}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Tick Size</p>
                    <p className="font-medium">{contract.tickSize}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Tick Value</p>
                    <p className="font-medium">{formatCurrency(contract.tickValue)}</p>
                  </div>
                  <div>
                    <p className="text-muted-foreground">Day Margin</p>
                    <p className="font-medium">{formatCurrency(contract.margin)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </div>

          {/* Results Section */}
          <div className="space-y-6">
            {/* Position Size Result */}
            <Card className={calculations && calculations.positionSize > 0 ? "border-green-500/50" : ""}>
              <CardHeader>
                <CardTitle className="text-lg">Position Size</CardTitle>
                <CardDescription>Recommended contracts to trade</CardDescription>
              </CardHeader>
              <CardContent>
                {calculations ? (
                  <div className="space-y-4">
                    <div className="text-center py-4">
                      <p className="text-5xl font-bold text-green-500">
                        {calculations.positionSize}
                      </p>
                      <p className="text-muted-foreground">contracts</p>
                    </div>
                    
                    <div className="space-y-2 text-sm">
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Risk per Contract</span>
                        <span className="font-medium">{formatCurrency(calculations.riskPerContract)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Total Risk</span>
                        <span className="font-medium text-red-500">{formatCurrency(calculations.actualRisk)}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-muted-foreground">Risk % of Account</span>
                        <span className="font-medium">{calculations.actualRiskPercent.toFixed(2)}%</span>
                      </div>
                    </div>

                    {calculations.positionSize > 0 && (
                      <Button 
                        variant="outline" 
                        className="w-full"
                        onClick={() => copyToClipboard(calculations.positionSize.toString())}
                      >
                        {copied ? <CheckCircle2 className="h-4 w-4 mr-2" /> : <Copy className="h-4 w-4 mr-2" />}
                        Copy Size
                      </Button>
                    )}
                  </div>
                ) : (
                  <div className="text-center py-8 text-muted-foreground">
                    <Calculator className="h-12 w-12 mx-auto mb-2 opacity-50" />
                    <p>Enter entry price and stop loss to calculate</p>
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Margin Requirements */}
            {calculations && calculations.positionSize > 0 && (
              <Card>
                <CardHeader>
                  <CardTitle className="text-lg">Margin Required</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Day Trading Margin</span>
                    <span className="font-medium">{formatCurrency(calculations.marginRequired)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">% of Account</span>
                    <span className={`font-medium ${calculations.marginPercent > 50 ? "text-amber-500" : ""}`}>
                      {calculations.marginPercent.toFixed(1)}%
                    </span>
                  </div>
                  {calculations.marginPercent > 50 && (
                    <div className="flex items-start gap-2 mt-2 p-2 bg-amber-500/10 rounded text-amber-500 text-xs">
                      <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                      <span>High margin usage. Consider reducing position size.</span>
                    </div>
                  )}
                </CardContent>
              </Card>
            )}

            {/* Risk/Reward */}
            {calculations && calculations.positionSize > 0 && calculations.riskRewardRatio > 0 && (
              <Card className={calculations.riskRewardRatio >= 2 ? "border-green-500/50" : calculations.riskRewardRatio >= 1 ? "border-amber-500/50" : "border-red-500/50"}>
                <CardHeader>
                  <CardTitle className="text-lg">Risk/Reward</CardTitle>
                </CardHeader>
                <CardContent className="space-y-2 text-sm">
                  <div className="text-center py-2">
                    <p className={`text-3xl font-bold ${calculations.riskRewardRatio >= 2 ? "text-green-500" : calculations.riskRewardRatio >= 1 ? "text-amber-500" : "text-red-500"}`}>
                      1:{calculations.riskRewardRatio.toFixed(2)}
                    </p>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Potential Reward</span>
                    <span className="font-medium text-green-500">{formatCurrency(calculations.totalReward)}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Potential Loss</span>
                    <span className="font-medium text-red-500">{formatCurrency(calculations.actualRisk)}</span>
                  </div>
                </CardContent>
              </Card>
            )}

            {/* Quick Reference */}
            <Card>
              <CardHeader>
                <CardTitle className="text-lg">Quick Reference</CardTitle>
              </CardHeader>
              <CardContent className="text-xs text-muted-foreground space-y-1">
                <p>• 1% risk is considered conservative</p>
                <p>• 2% risk is moderate for prop firms</p>
                <p>• Never risk more than 5% per trade</p>
                <p>• Aim for 1:2+ risk/reward ratio</p>
                <p>• Margin values are approximate</p>
              </CardContent>
            </Card>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
}
