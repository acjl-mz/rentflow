import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import {
  buildCustomerEvidenceEndpoint,
  buildCustomerPortalEndpoint,
  extractRentalAccessToken,
  getRentFlowWebOrigin,
} from "../apps/mobile/lib/customer-portal.ts";

const token = "a".repeat(64);
const origin = "https://rentflow.example";

test("accepts an opaque token and secure link from the configured RentFlow origin", () => {
  assert.equal(extractRentalAccessToken(token, origin), token);
  assert.equal(extractRentalAccessToken(`${origin}/rental/${token}`, origin), token);
  assert.equal(extractRentalAccessToken(`${origin}/rental/${token}/`, origin), token);
});

test("accepts the Customer App custom-scheme deep link forms", () => {
  assert.equal(extractRentalAccessToken(`rentflow-customer://rental/${token}`, origin), token);
  assert.equal(extractRentalAccessToken(`rentflow-customer:///rental/${token}`, origin), token);
});

test("rejects foreign, insecure, malformed and decorated URLs", () => {
  assert.equal(extractRentalAccessToken(`https://attacker.example/rental/${token}`, origin), null);
  assert.equal(extractRentalAccessToken(`http://rentflow.example/rental/${token}`, origin), null);
  assert.equal(extractRentalAccessToken(`${origin}/rental/${token}?next=https://attacker.example`, origin), null);
  assert.equal(extractRentalAccessToken("short-token", origin), null);
  assert.equal(extractRentalAccessToken(`rentflow-customer://other/${token}`, origin), null);
});

test("accepts only a clean HTTPS origin for API requests", () => {
  assert.equal(getRentFlowWebOrigin(origin + "/"), origin);
  assert.equal(getRentFlowWebOrigin("http://rentflow.example"), null);
  assert.equal(getRentFlowWebOrigin("https://user:pass@rentflow.example"), null);
  assert.equal(getRentFlowWebOrigin("https://rentflow.example/path"), null);
  assert.equal(getRentFlowWebOrigin("https://rentflow.example?token=x"), null);
});

test("builds API and evidence endpoints without exposing arbitrary hosts", () => {
  assert.equal(buildCustomerPortalEndpoint(origin, token), `${origin}/api/rental/${token}`);
  const evidenceId = "123e4567-e89b-42d3-a456-426614174000";
  assert.equal(buildCustomerEvidenceEndpoint(origin, token, evidenceId), `${origin}/api/rental/${token}/evidence/${evidenceId}`);
  assert.throws(() => buildCustomerEvidenceEndpoint(origin, token, "not-a-uuid"));
  assert.throws(() => buildCustomerPortalEndpoint("http://rentflow.example", token));
});

test("Customer App exposes native camera and gallery upload for each inspection",()=>{
 const app=readFileSync(new URL("../apps/mobile/app/index.tsx",import.meta.url),"utf8");
 const config=readFileSync(new URL("../apps/mobile/app.config.ts",import.meta.url),"utf8");
 assert.match(app,/launchCameraAsync/);
 assert.match(app,/launchImageLibraryAsync/);
 assert.match(app,/ImageManipulator\.manipulate/);
 assert.match(app,/buildCustomerEvidenceUploadEndpoint/);
 assert.match(app,/Escolher fotografia/);
 assert.match(config,/expo-image-picker/);
});

test("Business App exposes issued-contract inspection, checklist and evidence workflows",()=>{
 const app=readFileSync(new URL("../apps/mobile/app/index.tsx",import.meta.url),"utf8");
 assert.match(app,/loadBusinessContracts/);
 assert.match(app,/selectContract/);
 assert.match(app,/businessApiRequest/);
 assert.match(app,/\/api\/core\/businesses/);
 assert.match(app,/\/api\/core\/dashboard/);
 assert.match(app,/\/api\/core\/contracts/);
 assert.match(app,/\/api\/core\/inspections/);
 assert.match(app,/inspectionChecklist/);
 assert.match(app,/uploadBusinessEvidence/);
 assert.match(app,/openBusinessEvidence\(inspectionId: string, evidenceId: string\)/);
 assert.match(app,/finalizeBusinessReview/);
 assert.match(app,/Authorization: `Bearer \\${options.accessToken}`/);
 assert.match(app,/Concluir revisão/);
 assert.match(app,/Prazo de resposta: 48 horas/);
 assert.match(app,/form.append\("file"/);
 assert.match(app,/\/api\/core\/inspections\/\$\{inspectionId\}\/evidence/);
 assert.match(app,/Registar entrega|Entrega/);
 assert.match(app,/Registar devolução|Devolução/);
});
