import { expect, test } from "@playwright/test";

// Google ranks on field Core Web Vitals, and lab scores are not what it ranks on.
// These budgets are not a substitute for field data: they stop a regression that
// would make LCP or CLS bad before it ships.
const PAGES = ["/", "/pricing", "/outils", "/apps", "/tva"];

const BUDGET = {
  // "good" thresholds from web.dev: LCP <= 2500 ms, CLS <= 0.1, TTFB <= 800 ms.
  lcp: 2500,
  cls: 0.1,
  ttfb: 800,
};

async function collectVitals(page) {
  return page.evaluate(async () => {
    const lcp = await new Promise((resolve) => {
      const entries = [];
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) entries.push(entry);
      });
      try {
        observer.observe({ type: "largest-contentful-paint", buffered: true });
      } catch {
        resolve(0);
        return;
      }
      setTimeout(() => {
        observer.disconnect();
        const last = entries[entries.length - 1];
        resolve(last ? last.startTime : 0);
      }, 600);
    });

    const shifts = await new Promise((resolve) => {
      let total = 0;
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!entry.hadRecentInput) total += entry.value;
        }
      });
      try {
        observer.observe({ type: "layout-shift", buffered: true });
      } catch {
        resolve(0);
        return;
      }
      setTimeout(() => {
        observer.disconnect();
        resolve(total);
      }, 600);
    });

    const navigation = performance.getEntriesByType("navigation")[0];
    return {
      lcp: Math.round(lcp),
      cls: Number(shifts.toFixed(4)),
      ttfb: Math.round(navigation ? navigation.responseStart : 0),
    };
  });
}

for (const path of PAGES) {
  test(`Core Web Vitals restent bons sur ${path}`, async ({ page }) => {
    await page.goto(path, { waitUntil: "load" });
    const vitals = await collectVitals(page);

    expect(vitals.ttfb, `TTFB ${vitals.ttfb} ms sur ${path}`).toBeLessThan(BUDGET.ttfb);
    expect(vitals.lcp, `LCP ${vitals.lcp} ms sur ${path}`).toBeLessThan(BUDGET.lcp);
    expect(vitals.cls, `CLS ${vitals.cls} sur ${path}`).toBeLessThan(BUDGET.cls);
  });
}
