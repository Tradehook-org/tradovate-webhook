import { describe, expect, it } from "vitest";
import { 
  parseTradingViewAlert, 
  mapTickerToTradovateSymbol, 
  validateIpAddress,
  generateClientOrderId 
} from "./parser";

describe("parseTradingViewAlert", () => {
  it("parses valid TradingView alert JSON", () => {
    const payload = {
      ticker: "ES1!",
      action: "buy",
      sentiment: "long",
      quantity: "2",
      price: "4500.25",
      time: "2024-01-15T10:30:00Z"
    };

    const result = parseTradingViewAlert(payload);

    expect(result.ticker).toBe("ES1!");
    expect(result.action).toBe("buy");
    expect(result.sentiment).toBe("long");
    expect(result.quantity).toBe(2);
    expect(result.price).toBe(4500.25);
    expect(result.time).toBe("2024-01-15T10:30:00Z");
  });

  it("parses JSON string payload", () => {
    const payload = JSON.stringify({
      ticker: "NQ1!",
      action: "sell",
      sentiment: "short",
      quantity: 1,
      price: 15000.50,
      time: "2024-01-15T10:30:00Z"
    });

    const result = parseTradingViewAlert(payload);

    expect(result.ticker).toBe("NQ1!");
    expect(result.action).toBe("sell");
    expect(result.sentiment).toBe("short");
    expect(result.quantity).toBe(1);
  });

  it("normalizes action to lowercase", () => {
    const payload = {
      ticker: "ES1!",
      action: "BUY",
      sentiment: "LONG",
      quantity: "1",
      price: "4500",
      time: "2024-01-15T10:30:00Z"
    };

    const result = parseTradingViewAlert(payload);

    expect(result.action).toBe("buy");
    expect(result.sentiment).toBe("long");
  });

  it("throws error for missing required fields", () => {
    const payload = {
      ticker: "ES1!",
      action: "buy"
      // missing sentiment, quantity, price, time
    };

    expect(() => parseTradingViewAlert(payload)).toThrow("Missing required fields");
  });

  it("throws error for invalid action", () => {
    const payload = {
      ticker: "ES1!",
      action: "hold",
      sentiment: "long",
      quantity: "1",
      price: "4500",
      time: "2024-01-15T10:30:00Z"
    };

    expect(() => parseTradingViewAlert(payload)).toThrow("Invalid action");
  });

  it("throws error for invalid sentiment", () => {
    const payload = {
      ticker: "ES1!",
      action: "buy",
      sentiment: "neutral",
      quantity: "1",
      price: "4500",
      time: "2024-01-15T10:30:00Z"
    };

    expect(() => parseTradingViewAlert(payload)).toThrow("Invalid sentiment");
  });

  it("throws error for invalid quantity", () => {
    const payload = {
      ticker: "ES1!",
      action: "buy",
      sentiment: "long",
      quantity: "0",
      price: "4500",
      time: "2024-01-15T10:30:00Z"
    };

    expect(() => parseTradingViewAlert(payload)).toThrow("Invalid quantity");
  });

  it("throws error for invalid JSON string", () => {
    expect(() => parseTradingViewAlert("not valid json")).toThrow("Invalid JSON payload");
  });
});

describe("mapTickerToTradovateSymbol", () => {
  it("maps ES1! to ESH5", () => {
    expect(mapTickerToTradovateSymbol("ES1!")).toBe("ESH5");
  });

  it("maps NQ1! to NQH5", () => {
    expect(mapTickerToTradovateSymbol("NQ1!")).toBe("NQH5");
  });

  it("maps MES1! to MESH5", () => {
    expect(mapTickerToTradovateSymbol("MES1!")).toBe("MESH5");
  });

  it("uses symbol override when provided", () => {
    expect(mapTickerToTradovateSymbol("ES1!", "ESZ5")).toBe("ESZ5");
  });

  it("returns uppercase ticker for unknown symbols", () => {
    expect(mapTickerToTradovateSymbol("unknown")).toBe("UNKNOWN");
  });

  it("handles lowercase input", () => {
    expect(mapTickerToTradovateSymbol("es1!")).toBe("ESH5");
  });
});

describe("validateIpAddress", () => {
  it("allows TradingView IPs", () => {
    const whitelist: Array<{ ipAddress: string; cidrRange?: string; isActive: boolean }> = [];
    
    expect(validateIpAddress("52.89.214.238", whitelist)).toBe(true);
    expect(validateIpAddress("34.212.75.30", whitelist)).toBe(true);
    expect(validateIpAddress("54.218.53.128", whitelist)).toBe(true);
    expect(validateIpAddress("52.32.178.7", whitelist)).toBe(true);
  });

  it("allows whitelisted IPs", () => {
    const whitelist = [
      { ipAddress: "192.168.1.100", isActive: true }
    ];

    expect(validateIpAddress("192.168.1.100", whitelist)).toBe(true);
  });

  it("rejects non-whitelisted IPs", () => {
    const whitelist = [
      { ipAddress: "192.168.1.100", isActive: true }
    ];

    expect(validateIpAddress("10.0.0.1", whitelist)).toBe(false);
  });

  it("ignores inactive whitelist entries", () => {
    const whitelist = [
      { ipAddress: "192.168.1.100", isActive: false }
    ];

    expect(validateIpAddress("192.168.1.100", whitelist)).toBe(false);
  });

  it("validates CIDR ranges", () => {
    const whitelist = [
      { ipAddress: "192.168.1.0", cidrRange: "192.168.1.0/24", isActive: true }
    ];

    expect(validateIpAddress("192.168.1.50", whitelist)).toBe(true);
    expect(validateIpAddress("192.168.2.50", whitelist)).toBe(false);
  });
});

describe("generateClientOrderId", () => {
  it("generates unique IDs", () => {
    const id1 = generateClientOrderId();
    const id2 = generateClientOrderId();

    expect(id1).not.toBe(id2);
  });

  it("generates IDs with TV- prefix", () => {
    const id = generateClientOrderId();

    expect(id.startsWith("TV-")).toBe(true);
  });

  it("generates uppercase IDs", () => {
    const id = generateClientOrderId();

    expect(id).toBe(id.toUpperCase());
  });
});
