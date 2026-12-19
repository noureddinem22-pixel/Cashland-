"use client";

export default function CurrencySelector({ currency, currencies, label }) {
  const value = currencies.includes(currency) ? currency : currencies[0];

  function change(event) {
    const next = event.target.value;
    document.cookie = `dahka_currency=${encodeURIComponent(next)}; Path=/; Max-Age=31536000; SameSite=Lax`;
    const url = new URL(window.location.href);
    url.searchParams.set("currency", next);
    window.location.assign(url.toString());
  }

  return (
    <select
      className="currency-select"
      value={value}
      onChange={change}
      aria-label={label}
    >
      {currencies.map((code) => (
        <option key={code} value={code}>
          {code.toUpperCase()}
        </option>
      ))}
    </select>
  );
}
