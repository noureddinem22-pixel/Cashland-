export function proPriceView({
  manualOnly = false,
  monthlyFormatted = "",
  yearlyFormatted = "",
  showYearlySecondary = false,
  messages,
} = {}) {
  const monthly = typeof monthlyFormatted === "string" ? monthlyFormatted : "";
  const yearly = typeof yearlyFormatted === "string" ? yearlyFormatted : "";
  const perMonth = messages?.perMonth || "/ mois";
  const perYear = messages?.perYear || "par an";

  if (manualOnly && yearly) {
    return {
      amount: yearly,
      period: perYear,
      secondaryAmount: monthly,
      secondaryPeriod: monthly ? perMonth : "",
    };
  }
  if (monthly) {
    return {
      amount: monthly,
      period: perMonth,
      secondaryAmount: showYearlySecondary ? yearly : "",
      secondaryPeriod: showYearlySecondary && yearly ? perYear : "",
    };
  }
  if (yearly) {
    return {
      amount: yearly,
      period: perYear,
      secondaryAmount: "",
      secondaryPeriod: "",
    };
  }
  return {
    amount: "",
    period: perMonth,
    secondaryAmount: "",
    secondaryPeriod: "",
  };
}
