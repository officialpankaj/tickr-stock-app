export const STOCKS = [
  { symbol: "RELIANCE", name: "Reliance Industries", prevClose: 145230 },
  { symbol: "TCS", name: "Tata Consultancy Services", prevClose: 321055 },
  { symbol: "INFY", name: "Infosys", prevClose: 158840 },
  { symbol: "HDFCBANK", name: "HDFC Bank", prevClose: 98615 },
  { symbol: "ICICIBANK", name: "ICICI Bank", prevClose: 138470 },
  { symbol: "SBIN", name: "State Bank of India", prevClose: 84225 },
  { symbol: "ITC", name: "ITC", prevClose: 41260 },
  { symbol: "LT", name: "Larsen & Toubro", prevClose: 365580 },
  { symbol: "BHARTIARTL", name: "Bharti Airtel", prevClose: 204890 },
  { symbol: "AXISBANK", name: "Axis Bank", prevClose: 117235 },
] as const;

export type Stock = (typeof STOCKS)[number];
export type StockSymbol = Stock["symbol"];

export const STOCK_BY_SYMBOL = Object.fromEntries(STOCKS.map((s) => [s.symbol, s])) as Record<StockSymbol, Stock>;
