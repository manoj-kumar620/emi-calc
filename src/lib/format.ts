// Active formatting locale + currency. Mutated at runtime from the user's
// settings (see `setMoneyFormat`) so every `money()` call across the app
// reflects the chosen currency without threading it through every component.
let activeCurrency = "INR";
let activeLocale = "en-IN";

export interface CurrencyOption {
  code: string;
  locale: string;
  label: string;
}

// Currencies offered in Settings. Locale drives digit grouping (e.g. the
// Indian lakh/crore system for en-IN) and the symbol shown.
export const CURRENCIES: CurrencyOption[] = [
  { code: "INR", locale: "en-IN", label: "Indian Rupee (₹)" },
  { code: "USD", locale: "en-US", label: "US Dollar ($)" },
  { code: "EUR", locale: "de-DE", label: "Euro (€)" },
  { code: "GBP", locale: "en-GB", label: "British Pound (£)" },
  { code: "AED", locale: "en-AE", label: "UAE Dirham (د.إ)" },
  { code: "AUD", locale: "en-AU", label: "Australian Dollar (A$)" },
  { code: "CAD", locale: "en-CA", label: "Canadian Dollar (C$)" },
  { code: "SGD", locale: "en-SG", label: "Singapore Dollar (S$)" },
  { code: "JPY", locale: "ja-JP", label: "Japanese Yen (¥)" },
];

export const setMoneyFormat = (currency: string, locale: string) => {
  activeCurrency = currency;
  activeLocale = locale;
};

export const money = (value: number, currency = activeCurrency, locale = activeLocale) =>
  new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    maximumFractionDigits: 0,
  }).format(Number.isFinite(value) ? value : 0);

export const pct = (value: number) => `${value.toFixed(2)}%`;

export const round2 = (value: number) => Math.round(value * 100) / 100;
