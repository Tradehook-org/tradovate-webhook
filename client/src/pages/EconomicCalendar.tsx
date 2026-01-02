import DashboardLayout from "@/components/DashboardLayout";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useEffect, useRef, useState } from "react";
import { 
  Calendar, 
  AlertTriangle,
  Clock,
  Globe,
  TrendingUp,
  ExternalLink,
  RefreshCw,
  Filter
} from "lucide-react";

// High-impact events that futures traders should watch
const KEY_EVENTS = [
  { name: "Non-Farm Payrolls (NFP)", impact: "high", description: "Monthly employment report - major market mover" },
  { name: "FOMC Interest Rate Decision", impact: "high", description: "Federal Reserve rate decisions and statements" },
  { name: "CPI (Consumer Price Index)", impact: "high", description: "Key inflation indicator" },
  { name: "PPI (Producer Price Index)", impact: "medium", description: "Wholesale inflation measure" },
  { name: "GDP (Gross Domestic Product)", impact: "high", description: "Overall economic growth indicator" },
  { name: "Retail Sales", impact: "medium", description: "Consumer spending indicator" },
  { name: "ISM Manufacturing PMI", impact: "medium", description: "Manufacturing sector health" },
  { name: "ISM Services PMI", impact: "medium", description: "Services sector health" },
  { name: "Jobless Claims", impact: "medium", description: "Weekly unemployment claims" },
  { name: "Durable Goods Orders", impact: "medium", description: "Manufacturing orders indicator" },
];

export default function EconomicCalendar() {
  const widgetContainerRef = useRef<HTMLDivElement>(null);
  const [widgetLoaded, setWidgetLoaded] = useState(false);
  const [activeTab, setActiveTab] = useState("calendar");

  // Load TradingView Economic Calendar Widget
  useEffect(() => {
    if (activeTab !== "calendar" || !widgetContainerRef.current) return;

    // Clear any existing widget
    widgetContainerRef.current.innerHTML = '';

    const script = document.createElement('script');
    script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-events.js';
    script.async = true;
    script.innerHTML = JSON.stringify({
      "colorTheme": "dark",
      "isTransparent": true,
      "width": "100%",
      "height": "600",
      "locale": "en",
      "importanceFilter": "-1,0,1",
      "countryFilter": "us,eu,gb,jp,cn,ca,au"
    });

    widgetContainerRef.current.appendChild(script);
    
    script.onload = () => setWidgetLoaded(true);

    return () => {
      if (widgetContainerRef.current) {
        widgetContainerRef.current.innerHTML = '';
      }
    };
  }, [activeTab]);

  const getImpactBadge = (impact: string) => {
    switch (impact) {
      case "high":
        return <Badge variant="destructive">High Impact</Badge>;
      case "medium":
        return <Badge variant="default" className="bg-amber-500">Medium</Badge>;
      default:
        return <Badge variant="secondary">Low</Badge>;
    }
  };

  return (
    <DashboardLayout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold tracking-tight flex items-center gap-2">
              <Calendar className="h-6 w-6 text-cyan-500" />
              Economic Calendar
            </h1>
            <p className="text-muted-foreground">
              Stay informed with high-impact economic events that move futures markets
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" asChild>
              <a href="https://www.forexfactory.com/calendar" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4 mr-2" />
                Forex Factory
              </a>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href="https://www.investing.com/economic-calendar/" target="_blank" rel="noopener noreferrer">
                <ExternalLink className="h-4 w-4 mr-2" />
                Investing.com
              </a>
            </Button>
          </div>
        </div>

        {/* Warning Banner */}
        <Card className="border-amber-500/50 bg-amber-500/10">
          <CardContent className="flex items-start gap-3 py-4">
            <AlertTriangle className="h-5 w-5 text-amber-500 shrink-0 mt-0.5" />
            <div className="text-sm">
              <p className="font-medium text-amber-500">Trading During News Events</p>
              <p className="text-amber-500/80 mt-1">
                High-impact news events can cause extreme volatility and slippage. Many prop firms prohibit trading 
                within 2-5 minutes of major news releases. Check your firm's rules before trading during these times.
              </p>
            </div>
          </CardContent>
        </Card>

        <Tabs value={activeTab} onValueChange={setActiveTab}>
          <TabsList>
            <TabsTrigger value="calendar">
              <Calendar className="h-4 w-4 mr-2" />
              Live Calendar
            </TabsTrigger>
            <TabsTrigger value="events">
              <TrendingUp className="h-4 w-4 mr-2" />
              Key Events Guide
            </TabsTrigger>
            <TabsTrigger value="times">
              <Clock className="h-4 w-4 mr-2" />
              Market Hours
            </TabsTrigger>
          </TabsList>

          {/* Live Calendar Tab */}
          <TabsContent value="calendar" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center justify-between">
                  <span className="flex items-center gap-2">
                    <Globe className="h-5 w-5" />
                    TradingView Economic Calendar
                  </span>
                  <Button 
                    variant="ghost" 
                    size="sm"
                    onClick={() => {
                      if (widgetContainerRef.current) {
                        widgetContainerRef.current.innerHTML = '';
                        setWidgetLoaded(false);
                        setTimeout(() => {
                          const script = document.createElement('script');
                          script.src = 'https://s3.tradingview.com/external-embedding/embed-widget-events.js';
                          script.async = true;
                          script.innerHTML = JSON.stringify({
                            "colorTheme": "dark",
                            "isTransparent": true,
                            "width": "100%",
                            "height": "600",
                            "locale": "en",
                            "importanceFilter": "-1,0,1",
                            "countryFilter": "us,eu,gb,jp,cn,ca,au"
                          });
                          widgetContainerRef.current?.appendChild(script);
                          script.onload = () => setWidgetLoaded(true);
                        }, 100);
                      }
                    }}
                  >
                    <RefreshCw className="h-4 w-4 mr-2" />
                    Refresh
                  </Button>
                </CardTitle>
                <CardDescription>
                  Real-time economic events from major economies. Filter by importance and country.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div 
                  ref={widgetContainerRef} 
                  className="tradingview-widget-container min-h-[600px]"
                >
                  {!widgetLoaded && (
                    <div className="flex items-center justify-center h-[600px] text-muted-foreground">
                      <RefreshCw className="h-6 w-6 animate-spin mr-2" />
                      Loading calendar...
                    </div>
                  )}
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Key Events Guide Tab */}
          <TabsContent value="events" className="mt-6">
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <TrendingUp className="h-5 w-5" />
                  Key Economic Events for Futures Traders
                </CardTitle>
                <CardDescription>
                  These events typically cause the most volatility in ES, NQ, and other index futures
                </CardDescription>
              </CardHeader>
              <CardContent>
                <div className="space-y-4">
                  {KEY_EVENTS.map((event, index) => (
                    <div 
                      key={index} 
                      className="flex items-start justify-between p-4 rounded-lg bg-muted/50 hover:bg-muted transition-colors"
                    >
                      <div className="space-y-1">
                        <div className="flex items-center gap-2">
                          <h3 className="font-medium">{event.name}</h3>
                          {getImpactBadge(event.impact)}
                        </div>
                        <p className="text-sm text-muted-foreground">{event.description}</p>
                      </div>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>

            {/* Trading Tips */}
            <Card className="mt-6">
              <CardHeader>
                <CardTitle>News Trading Tips</CardTitle>
              </CardHeader>
              <CardContent className="space-y-3 text-sm">
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="shrink-0">1</Badge>
                  <p><strong>Avoid trading 2-5 minutes before/after</strong> high-impact news releases unless you have a specific news trading strategy.</p>
                </div>
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="shrink-0">2</Badge>
                  <p><strong>Widen your stops</strong> if you must hold through news - normal stop distances may get blown through.</p>
                </div>
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="shrink-0">3</Badge>
                  <p><strong>Reduce position size</strong> during high-volatility periods to manage risk.</p>
                </div>
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="shrink-0">4</Badge>
                  <p><strong>Check your prop firm rules</strong> - many prohibit trading during major news events.</p>
                </div>
                <div className="flex items-start gap-3">
                  <Badge variant="outline" className="shrink-0">5</Badge>
                  <p><strong>Wait for the dust to settle</strong> - often the best trades come 15-30 minutes after the initial reaction.</p>
                </div>
              </CardContent>
            </Card>
          </TabsContent>

          {/* Market Hours Tab */}
          <TabsContent value="times" className="mt-6">
            <div className="grid md:grid-cols-2 gap-6">
              {/* Futures Market Hours */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Clock className="h-5 w-5" />
                    CME Futures Trading Hours (ET)
                  </CardTitle>
                  <CardDescription>
                    E-mini and Micro futures contracts
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-4">
                  <div className="space-y-2">
                    <div className="flex justify-between items-center p-3 bg-green-500/10 rounded-lg">
                      <span className="font-medium">Regular Trading Hours (RTH)</span>
                      <Badge variant="default" className="bg-green-500">9:30 AM - 4:00 PM</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground px-1">
                      Highest volume and liquidity. Best for day trading.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center p-3 bg-blue-500/10 rounded-lg">
                      <span className="font-medium">Globex Session</span>
                      <Badge variant="default" className="bg-blue-500">6:00 PM - 5:00 PM (next day)</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground px-1">
                      Nearly 24-hour trading. Lower volume outside RTH.
                    </p>
                  </div>

                  <div className="space-y-2">
                    <div className="flex justify-between items-center p-3 bg-amber-500/10 rounded-lg">
                      <span className="font-medium">Daily Maintenance</span>
                      <Badge variant="outline" className="border-amber-500 text-amber-500">5:00 PM - 6:00 PM</Badge>
                    </div>
                    <p className="text-xs text-muted-foreground px-1">
                      Markets closed for daily settlement and maintenance.
                    </p>
                  </div>
                </CardContent>
              </Card>

              {/* Key Trading Sessions */}
              <Card>
                <CardHeader>
                  <CardTitle className="flex items-center gap-2">
                    <Globe className="h-5 w-5" />
                    Global Trading Sessions (ET)
                  </CardTitle>
                  <CardDescription>
                    When major markets overlap
                  </CardDescription>
                </CardHeader>
                <CardContent className="space-y-3">
                  <div className="p-3 rounded-lg bg-muted/50">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-medium">🇦🇺 Sydney/Tokyo</span>
                      <span className="text-sm">7:00 PM - 4:00 AM</span>
                    </div>
                    <p className="text-xs text-muted-foreground">Lower volatility, range-bound trading</p>
                  </div>

                  <div className="p-3 rounded-lg bg-muted/50">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-medium">🇬🇧 London</span>
                      <span className="text-sm">3:00 AM - 12:00 PM</span>
                    </div>
                    <p className="text-xs text-muted-foreground">High volatility, trend development</p>
                  </div>

                  <div className="p-3 rounded-lg bg-green-500/10">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-medium">🇺🇸 New York</span>
                      <span className="text-sm text-green-500 font-medium">8:00 AM - 5:00 PM</span>
                    </div>
                    <p className="text-xs text-muted-foreground">Highest volume, best liquidity for futures</p>
                  </div>

                  <div className="p-3 rounded-lg bg-purple-500/10">
                    <div className="flex justify-between items-center mb-1">
                      <span className="font-medium">🔥 London/NY Overlap</span>
                      <span className="text-sm text-purple-500 font-medium">8:00 AM - 12:00 PM</span>
                    </div>
                    <p className="text-xs text-muted-foreground">Peak volatility and volume</p>
                  </div>
                </CardContent>
              </Card>

              {/* Important Times */}
              <Card className="md:col-span-2">
                <CardHeader>
                  <CardTitle>Key Daily Times for ES/NQ Traders (ET)</CardTitle>
                </CardHeader>
                <CardContent>
                  <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4">
                    <div className="p-3 rounded-lg bg-muted/50 text-center">
                      <p className="text-2xl font-bold text-amber-500">8:30 AM</p>
                      <p className="text-sm font-medium">Economic Data</p>
                      <p className="text-xs text-muted-foreground">Most reports released</p>
                    </div>
                    <div className="p-3 rounded-lg bg-muted/50 text-center">
                      <p className="text-2xl font-bold text-green-500">9:30 AM</p>
                      <p className="text-sm font-medium">Cash Open</p>
                      <p className="text-xs text-muted-foreground">NYSE/NASDAQ opens</p>
                    </div>
                    <div className="p-3 rounded-lg bg-muted/50 text-center">
                      <p className="text-2xl font-bold text-blue-500">2:00 PM</p>
                      <p className="text-sm font-medium">FOMC Days</p>
                      <p className="text-xs text-muted-foreground">Fed announcements</p>
                    </div>
                    <div className="p-3 rounded-lg bg-muted/50 text-center">
                      <p className="text-2xl font-bold text-purple-500">4:00 PM</p>
                      <p className="text-sm font-medium">Cash Close</p>
                      <p className="text-xs text-muted-foreground">RTH session ends</p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </div>
          </TabsContent>
        </Tabs>
      </div>
    </DashboardLayout>
  );
}
