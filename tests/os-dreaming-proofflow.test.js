import assert from "node:assert/strict";
import test from "node:test";

import { controlTower } from "../lib/apps/dahka-os.js";
import { search } from "../lib/apps/dreaming.js";
import { reviewProof } from "../lib/apps/proofflow.js";

test("DAHKA OS never reports operational with a degraded service or open incident", () => {
  const degraded = controlTower({
    apps: [{ name: "Paiement", status: "degraded", uptime: 100, incidents: 0 }],
  });
  assert.equal(degraded.score, 97);
  assert.equal(degraded.readiness, "watch");
  assert.match(degraded.nextAction, /Paiement/);

  const incident = controlTower({
    apps: [{ name: "Chatbot", status: "up", uptime: 100, incidents: 1 }],
  });
  assert.equal(incident.readiness, "watch");

  const healthy = controlTower({
    apps: [{ name: "Chatbot", status: "up", uptime: 100, incidents: 0 }],
  });
  assert.equal(healthy.readiness, "operational");
});

test("DAHKA OS rejects duplicate service names", () => {
  assert.throws(
    () =>
      controlTower({
        apps: [
          { name: "Paiement", status: "up" },
          { name: "paiement ", status: "down" },
        ],
      }),
    /en double/,
  );
});

test("DREAMING matches whole words, not substrings", () => {
  const documents = [
    { title: "Partenaire commercial", body: "département des ventes" },
    { title: "Art et design", body: "supports visuels" },
  ];
  const art = search({ query: "art", documents });
  assert.equal(art.total, 1);
  assert.equal(art.results[0].title, "Art et design");

  const support = search({ query: "support", documents });
  assert.equal(support.total, 1);
});

test("DREAMING deduplicates repeated query tokens", () => {
  const documents = [{ title: "Chat", body: "chat" }];
  const once = search({ query: "chat", documents });
  const thrice = search({ query: "chat chat chat", documents });
  assert.equal(thrice.results[0].score, once.results[0].score);
  assert.deepEqual(thrice.tokens, ["chat"]);
});

test("PROOFFLOW accepts French proof labels", () => {
  const result = reviewProof({
    deliverable: "service",
    proofs: ["devis", "contrat", "bon de livraison", "facture"],
  });
  assert.equal(result.complete, true);
  assert.equal(result.gate, "pass");
  assert.equal(result.completenessPercent, 100);
});

test("PROOFFLOW flags unknown proofs and reports completeness", () => {
  const result = reviewProof({
    deliverable: "invoice",
    proofs: ["facture", "n_importe_quoi"],
  });
  assert.equal(result.complete, false);
  assert.deepEqual(result.missing, ["payment_proof"]);
  assert.deepEqual(result.unknown, ["n_importe_quoi"]);
  assert.equal(result.completenessPercent, 50);
});
