import PrivacyPolicy from "@/pages/PrivacyPolicy";
import TermsOfService from "@/pages/TermsOfService";
import { Toaster } from "@/components/ui/sonner";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/NotFound";
import { Route, Switch } from "wouter";
import ErrorBoundary from "./components/ErrorBoundary";
import { ThemeProvider } from "./contexts/ThemeContext";
import Home from "./pages/Home";
import Dashboard from "./pages/Dashboard";
import Accounts from "./pages/Accounts";
import Webhooks from "./pages/Webhooks";
import Security from "./pages/Security";
import TradeHistory from "./pages/TradeHistory";
import Login from "./pages/Login";
import PineMart from "./pages/PineMart";
import RiskManagement from "./pages/RiskManagement";
import Analytics from "./pages/Analytics";
import NinjaTraderPartner from "./pages/NinjaTraderPartner";
import NinjaTraderGuide from "./pages/NinjaTraderGuide";
import PositionCalculator from "./pages/PositionCalculator";
import EconomicCalendar from "./pages/EconomicCalendar";
import Subscription from "./pages/Subscription";
import NinjaTraderAccounts from "./pages/NinjaTraderAccounts";
import TradingViewPartner from "./pages/TradingViewPartner";
import PineTestPartner from "./pages/PineTestPartner";
import KinetickPartner from "./pages/KinetickPartner";
import Blog from "./pages/Blog";
import BlogArticle from "./pages/BlogArticle";
import AdminHub from "./pages/AdminHub";
import Profile from "./pages/Profile";
import Documentation from "./pages/Documentation";
// Register page removed - users login directly with Tradovate credentials

function Router() {
  return (
    <Switch>
      <Route path="/" component={Home} />
      <Route path="/login" component={Login} />
      <Route path="/terms-of-service" component={TermsOfService} />
      <Route path="/privacy" component={PrivacyPolicy} />
      <Route path="/terms" component={TermsOfService} />
      <Route path="/pinemart" component={PineMart} />
      <Route path="/strategies" component={PineMart} />
      <Route path="/ninjatrader" component={NinjaTraderPartner} />
      <Route path="/ninjatraderpartner" component={NinjaTraderPartner} />
      <Route path="/ninjatrader-guide" component={NinjaTraderGuide} />
      <Route path="/guide" component={NinjaTraderGuide} />
      <Route path="/docs" component={Documentation} />
      <Route path="/documentation" component={Documentation} />
      {/* Register removed - users login directly with Tradovate */}
      <Route path="/dashboard" component={Dashboard} />
      <Route path="/accounts" component={Accounts} />
      <Route path="/webhooks" component={Webhooks} />
      <Route path="/security" component={Security} />
      <Route path="/history" component={TradeHistory} />
      <Route path="/risk" component={RiskManagement} />
      <Route path="/analytics" component={Analytics} />
      <Route path="/calculator" component={PositionCalculator} />
      <Route path="/position-calculator" component={PositionCalculator} />
      <Route path="/calendar" component={EconomicCalendar} />
      <Route path="/economic-calendar" component={EconomicCalendar} />
      <Route path="/subscription" component={Subscription} />
      <Route path="/billing" component={Subscription} />
      <Route path="/profile" component={Profile} />
      <Route path="/settings" component={Profile} />
      <Route path="/ninjatrader-accounts" component={NinjaTraderAccounts} />
      <Route path="/nt-accounts" component={NinjaTraderAccounts} />
      <Route path="/tradingview" component={TradingViewPartner} />
      <Route path="/tv" component={TradingViewPartner} />
      <Route path="/pinetest" component={PineTestPartner} />
      <Route path="/backtester" component={PineTestPartner} />
      <Route path="/kinetick" component={KinetickPartner} />
      <Route path="/market-data" component={KinetickPartner} />
      <Route path="/blog" component={Blog} />
      <Route path="/blog/:slug" component={BlogArticle} />
      <Route path="/resources" component={Blog} />
      <Route path="/admin" component={AdminHub} />
      <Route path="/admin-hub" component={AdminHub} />
      <Route path="/404" component={NotFound} />
      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <ErrorBoundary>
      <ThemeProvider defaultTheme="dark">
        <TooltipProvider>
          <Toaster />
          <Router />
        </TooltipProvider>
      </ThemeProvider>
    </ErrorBoundary>
  );
}

export default App;
