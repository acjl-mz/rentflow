import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Linking, Pressable, SafeAreaView, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { supabase } from "../lib/supabase";
import { businessApiRequest } from "../lib/business-api";
import { buildCustomerEvidenceEndpoint, buildCustomerEvidenceUploadEndpoint, buildCustomerPortalEndpoint, extractRentalAccessToken, getRentFlowWebOrigin } from "../lib/customer-portal";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";

type Business = { business_id: string; role: string; businesses: { name: string } | { name: string }[] | null };
type Counts = { vehicles: number; reservations: number; contracts: number };
type BusinessContract = { id: string; contract_number: string; status: string; snapshot: Record<string, unknown>; issued_at: string | null };
type BusinessInspection = { id: string; inspection_type: "handover" | "return"; status: string; odometer_km: number; fuel_percent: number; notes: string | null; recorded_at: string; rental_inspection_evidence: { id: string; storage_path: string; media_type: string; caption: string | null }[] };
type CustomerPortal = {
  contract: { contract_number: string; status: string; document_title: string | null; document_body: string | null; issued_at: string | null; current_version: number | null };
  inspections: { id: string; inspection_type: string; status: string; odometer_km: number; fuel_percent: number; checklist: Record<string, unknown>; notes: string | null; recorded_at: string; review_deadline: string | null; review_reason: string | null; review_history: { reason: string; status: string; requested_at: string; deadline_at: string; resolution: string | null }[]; revisions: { revision_number: number; odometer_km: number; fuel_percent: number; revision_reason: string; notes: string | null }[]; evidence: { id: string; caption: string | null; media_type: string; uploaded_at: string }[] }[];
};
const variant = process.env.EXPO_PUBLIC_APP_VARIANT === "customer" ? "customer" : "business";
const webUrl = getRentFlowWebOrigin(process.env.EXPO_PUBLIC_RENTFLOW_WEB_URL);

export default function HomeScreen() {
  const [session, setSession] = useState<{ user: { id: string; email?: string } } | null>(null);
  const [accessToken, setAccessToken] = useState<string | null>(null);
  const [email, setEmail] = useState(""); const [password, setPassword] = useState("");
  const [businesses, setBusinesses] = useState<Business[]>([]); const [selected, setSelected] = useState<Business | null>(null);
  const [counts, setCounts] = useState<Counts | null>(null); const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const [uploadingInspection, setUploadingInspection] = useState<string | null>(null);
  const [businessContracts, setBusinessContracts] = useState<BusinessContract[]>([]);
  const [selectedContract, setSelectedContract] = useState<BusinessContract | null>(null);
  const [businessInspections, setBusinessInspections] = useState<BusinessInspection[]>([]);
  const [inspectionType, setInspectionType] = useState<"handover" | "return">("handover");
  const [inspectionOdometer, setInspectionOdometer] = useState("");
  const [inspectionFuel, setInspectionFuel] = useState("100");
  const [inspectionNotes, setInspectionNotes] = useState("");
  const [inspectionResolution, setInspectionResolution] = useState("");
  const [inspectionChecklist, setInspectionChecklist] = useState<Record<string, boolean>>({ exterior: false, interior: false, tires: false, lights: false, documents: false });
  const [customerToken, setCustomerToken] = useState(""); const [customerPortal, setCustomerPortal] = useState<CustomerPortal | null>(null); const [customerError, setCustomerError] = useState(""); const [reviewReason, setReviewReason] = useState<Record<string, string>>({}); const [customerBusy, setCustomerBusy] = useState(false);

  const normalizeCustomerToken = (value: string) => extractRentalAccessToken(value, webUrl ?? undefined);
  const loadCustomerPortal = useCallback(async (value: string) => {
    const token = normalizeCustomerToken(value);
    if (!token) { setCustomerError("Introduza um código válido ou a ligação segura recebida do locador."); return; }
    if (!webUrl) { setCustomerError("O endereço HTTPS do portal não está configurado nesta aplicação."); return; }
    setCustomerBusy(true); setCustomerError(""); setCustomerPortal(null);
    try {
      const response = await fetch(buildCustomerPortalEndpoint(webUrl, token), { headers: { Accept: "application/json" } });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload && typeof payload.error === "string" ? payload.error : "Ligação inválida ou expirada.");
      if (!payload || typeof payload !== "object" || !payload.contract || !Array.isArray(payload.inspections)) {
        throw new Error("A resposta do portal não tem um formato reconhecido.");
      }
      setCustomerPortal(payload as CustomerPortal); setCustomerToken(token);
    } catch (e) { setCustomerError(e instanceof Error ? e.message : "Não foi possível abrir o aluguer."); }
    finally { setCustomerBusy(false); }
  }, [webUrl]);

  const loadBusinessContracts = useCallback(async (businessId: string) => {
    if (!accessToken) throw new Error("Sessão expirada. Entre novamente.");
    const payload = await businessApiRequest<{ contracts: BusinessContract[] }>("/api/core/contracts", { accessToken, businessId });
    setBusinessContracts(payload.contracts ?? []);
    setSelectedContract(null);
    setBusinessInspections([]);
  }, [accessToken]);

  const loadMemberships = useCallback(async (_userId: string, token = accessToken) => {
    if (!token) return;
    const payload = await businessApiRequest<{ businesses: Business[] }>("/api/core/businesses", { accessToken: token });
    setBusinesses(payload.businesses ?? []);
  }, [accessToken]);

  useEffect(() => {
    let alive = true;
    supabase.auth.getSession().then(async ({ data, error: sessionError }) => {
      if (!alive) return;
      if (sessionError) setError("Não foi possível recuperar a sessão.");
      if (data.session) {
        setAccessToken(data.session.access_token);
        setSession({ user: { id: data.session.user.id, email: data.session.user.email } });
        if (variant === "business") {
          try { await loadMemberships(data.session.user.id, data.session.access_token); }
          catch { if (alive) setError("Não foi possível carregar os negócios associados à conta."); }
        }
      }
      if (alive) setLoading(false);
    });
    const { data: listener } = supabase.auth.onAuthStateChange((_event, next) => {
      if (!alive) return;
      setAccessToken(next?.access_token ?? null);
      setSession(next ? { user: { id: next.user.id, email: next.user.email } } : null);
      if (!next) { setBusinesses([]); setSelected(null); setCounts(null); setBusinessContracts([]); setSelectedContract(null); setBusinessInspections([]); }
    });
    return () => { alive = false; listener.subscription.unsubscribe(); };
  }, [loadMemberships]);

  useEffect(() => {
    if (variant !== "customer") return;
    let active = true;
    const openLinkedRental = (url: string) => {
      const token = normalizeCustomerToken(url);
      if (!token) return;
      setCustomerToken(token);
      void loadCustomerPortal(token);
    };
    void Linking.getInitialURL().then(url => { if (active && url) openLinkedRental(url); }).catch(() => undefined);
    const subscription = Linking.addEventListener("url", event => openLinkedRental(event.url));
    return () => { active = false; subscription.remove(); };
  }, [loadCustomerPortal]);

  async function signIn() {
    setBusy(true); setError("");
    const { data, error: authError } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    if (authError) setError("Credenciais inválidas ou acesso indisponível.");
    else if (data.session) { setAccessToken(data.session.access_token); setSession({ user: { id: data.user.id, email: data.user.email } }); }
    else if (data.user && variant === "business") {
      try { await loadMemberships(data.user.id, data.session?.access_token); }
      catch { setError("Sessão iniciada, mas não foi possível carregar os negócios."); }
    }
    setBusy(false);
  }

  async function selectBusiness(item: Business) {
    if (!accessToken) { setError("Sessão expirada. Entre novamente."); return; }
    setSelected(item); setCounts(null); setBusy(true); setError("");
    try {
      const payload = await businessApiRequest<{ metrics: { vehicles: number; pending_reservations: number; confirmed_reservations: number } }>("/api/core/dashboard", { accessToken, businessId: item.business_id });
      const contracts = await businessApiRequest<{ contracts: BusinessContract[] }>("/api/core/contracts", { accessToken, businessId: item.business_id });
      setCounts({ vehicles: payload.metrics.vehicles, reservations: payload.metrics.pending_reservations + payload.metrics.confirmed_reservations, contracts: contracts.contracts?.length ?? 0 });
      setBusinessContracts(contracts.contracts ?? []);
      setSelectedContract(null); setBusinessInspections([]);
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível carregar o resumo operacional."); }
    finally { setBusy(false); }
  }

