"use client";

import { PaymentManager } from "@/components/workspace/payment-manager";
import { CustomerPaymentsPortal } from "@/components/rental/customer-payments";

export function M4PaymentsE2EHarness() {
  return <main className="workspace-home" data-testid="m4-payments-e2e">
    <header className="workspace-intro">
      <span className="auth-eyebrow">RENTFLOW · M4 · TESTE ISOLADO</span>
      <h1>Jornada financeira E2E</h1>
      <p>Ambiente de teste local com APIs simuladas. Não utiliza sessões, dados ou serviços financeiros reais.</p>
    </header>
    <section aria-label="Business finance">
      <h2>Área do locador</h2>
      <PaymentManager currency="MZN" />
    </section>
    <section aria-label="Customer payments">
      <h2>Área do locatário</h2>
      <CustomerPaymentsPortal token="rentflow-m4-e2e-token-00000000000000000000000000000000000000000000" />
    </section>
  </main>;
}
