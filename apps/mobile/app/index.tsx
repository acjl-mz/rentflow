import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Linking, Pressable, SafeAreaView, Share, ScrollView, StyleSheet, Text, TextInput, View } from "react-native";
import { supabase } from "../lib/supabase";
import { businessApiRequest } from "../lib/business-api";
import { BusinessOperations } from "./business-operations";
import { BusinessFinance } from "./business-finance";
import { CustomerPayments } from "./customer-payments";
import { buildCustomerEvidenceEndpoint, buildCustomerEvidenceUploadEndpoint, buildCustomerPortalEndpoint, extractRentalAccessToken, getRentFlowWebOrigin } from "../lib/customer-portal";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";

type Business = { business_id: string; role: string; businesses: { name: string } | { name: string }[] | null };
type Counts = { vehicles: number; reservations: number; contracts: number };
type BusinessContract = { id: string; contract_number: string; status: string; snapshot: Record<string, unknown>; issued_at: string | null };
type BusinessInspection = {
  id: string; inspection_type: "handover" | "return"; status: string; odometer_km: number; fuel_percent: number;
  checklist: Record<string, unknown>; notes: string | null; recorded_at: string; review_deadline: string | null; review_reason: string | null;
  rental_inspection_evidence: { id: string; storage_path: string; media_type: string; caption: string | null; uploaded_at: string }[];
  rental_inspection_reviews: { id: string; reason: string; status: string; requested_at: string; deadline_at: string; resolution: string | null; resolved_at: string | null }[];
  rental_inspection_revisions: { id: string; revision_number: number; odometer_km: number; fuel_percent: number; revision_reason: string; notes: string | null; created_at: string }[];
};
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
  const [businessEvidenceCaption, setBusinessEvidenceCaption] = useState("Evidência registada pelo locador na aplicação móvel.");
  const [customerAccessLink, setCustomerAccessLink] = useState<{url:string;expires_at:string}|null>(null);
  const [customerAccessBusy, setCustomerAccessBusy] = useState(false);
  const [customerAccessMessage, setCustomerAccessMessage] = useState("");
  const [inspectionChecklist, setInspectionChecklist] = useState<Record<string, boolean>>({ exterior: false, interior: false, tires: false, lights: false, documents: false });
  const [customerToken, setCustomerToken] = useState(""); const [customerPortal, setCustomerPortal] = useState<CustomerPortal | null>(null); const [customerError, setCustomerError] = useState(""); const [reviewReason, setReviewReason] = useState<Record<string, string>>({}); const [customerBusy, setCustomerBusy] = useState(false);
  const [customerEvidenceCaption, setCustomerEvidenceCaption] = useState("Evidência adicional submetida pelo locatário.");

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

  const loadBusinessContracts = useCallback(async (businessId: string, token = accessToken) => {
    if (!token) throw new Error("Sessão expirada. Entre novamente.");
    const payload = await businessApiRequest<{ contracts: BusinessContract[] }>("/api/core/contracts", { accessToken: token, businessId });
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
    else if (data.session) {
      setAccessToken(data.session.access_token);
      setSession({ user: { id: data.user.id, email: data.user.email } });
      if (variant === "business") {
        try { await loadMemberships(data.user.id, data.session.access_token); }
        catch { setError("Sessão iniciada, mas não foi possível carregar os negócios."); }
      }
    }
    setBusy(false);
  }

  async function selectBusiness(item: Business) {
    if (!accessToken) { setError("Sessão expirada. Entre novamente."); return; }
    setSelected(item); setCounts(null); setBusy(true); setError("");
    try {
      const dashboard = await businessApiRequest<{ metrics: { vehicles: number; pending_reservations: number; confirmed_reservations: number } }>("/api/core/dashboard", { accessToken, businessId: item.business_id });
      const contracts = await businessApiRequest<{ contracts: BusinessContract[] }>("/api/core/contracts", { accessToken, businessId: item.business_id });
      setCounts({ vehicles: dashboard.metrics.vehicles, reservations: dashboard.metrics.pending_reservations + dashboard.metrics.confirmed_reservations, contracts: contracts.contracts?.length ?? 0 });
      setBusinessContracts(contracts.contracts ?? []); setSelectedContract(null); setBusinessInspections([]);
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível carregar o resumo operacional."); }
    finally { setBusy(false); }
  }

  async function createCustomerAccessLink() {
    if (!selected || !selectedContract || !accessToken) return;
    setCustomerAccessBusy(true); setCustomerAccessMessage(""); setError("");
    try {
      const result = await businessApiRequest<{url:string;expires_at:string}>(`/api/core/contracts/${selectedContract.id}/access-link`, {
        accessToken, businessId: selected.business_id, method: "POST",
      });
      setCustomerAccessLink(result);
      setCustomerAccessMessage("Ligação criada. Escolha como pretende partilhá-la.");
      const share = await Share.share({ title: "Acesso ao aluguer RentFlow", message: `Consulte o contrato, as inspecções e as evidências do aluguer através desta ligação segura: ${result.url}\nVálida até: ${new Date(result.expires_at).toLocaleString("pt-MZ")}` });
      if (share.action === Share.dismissedAction) setCustomerAccessMessage("A ligação continua activa. Pode partilhá-la novamente ou copiar o endereço.");
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível criar a ligação segura."); }
    finally { setCustomerAccessBusy(false); }
  }

  async function revokeCustomerAccessLinks() {
    if (!selected || !selectedContract || !accessToken) return;
    setCustomerAccessBusy(true); setCustomerAccessMessage(""); setError("");
    try {
      const result = await businessApiRequest<{revoked:number}>(`/api/core/contracts/${selectedContract.id}/access-link`, {
        accessToken, businessId: selected.business_id, method: "DELETE",
      });
      setCustomerAccessLink(null);
      setCustomerAccessMessage(`${result.revoked} ligação(ões) revogada(s).`);
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível revogar as ligações."); }
    finally { setCustomerAccessBusy(false); }
  }

  async function selectContract(contract: BusinessContract) {
    if (!selected || !accessToken) return;
    setSelectedContract(contract); setBusinessInspections([]); setError(""); setBusy(true);
    try {
      const payload = await businessApiRequest<{ inspections: BusinessInspection[] }>(`/api/core/contracts/${contract.id}/inspections`, { accessToken, businessId: selected.business_id });
      setBusinessInspections(payload.inspections ?? []);
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível carregar as inspecções."); }
    finally { setBusy(false); }
  }

  async function recordBusinessInspection(kind: "handover" | "return") {
    if (!selectedContract || !selected || !accessToken || !inspectionOdometer.trim() || !/^[0-9]+$/.test(inspectionOdometer) || !/^[0-9]+$/.test(inspectionFuel) || Number(inspectionFuel) > 100) { setError("Indique quilometragem e combustível válidos."); return; }
    setBusy(true); setError("");
    try {
      await businessApiRequest(`/api/core/contracts/${selectedContract.id}/inspections`, { accessToken, businessId: selected.business_id, method: "POST", body: { type: kind, odometer_km: Number(inspectionOdometer), fuel_percent: Number(inspectionFuel), checklist: inspectionChecklist, notes: inspectionNotes.trim() || null } });
      setInspectionOdometer(""); setInspectionNotes(""); await selectContract(selectedContract);
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível registar a inspecção."); }
    finally { setBusy(false); }
  }

  async function finalizeBusinessReview(inspectionId: string) {
    if (!selectedContract || !selected || !accessToken || !inspectionOdometer.trim() || !/^[0-9]+$/.test(inspectionOdometer) || !/^[0-9]+$/.test(inspectionFuel) || Number(inspectionFuel) > 100 || inspectionResolution.trim().length < 5) { setError("Indique quilometragem, combustível e resolução válida."); return; }
    setBusy(true); setError("");
    try {
      await businessApiRequest(`/api/core/inspections/${inspectionId}/finalize`, { accessToken, businessId: selected.business_id, method: "POST", body: { odometer_km: Number(inspectionOdometer), fuel_percent: Number(inspectionFuel), checklist: inspectionChecklist, notes: inspectionNotes.trim() || null, resolution: inspectionResolution.trim() } });
      setInspectionResolution(""); setInspectionNotes(""); await selectContract(selectedContract);
    } catch (e) { setError(e instanceof Error ? e.message : "Não foi possível concluir a revisão."); }
    finally { setBusy(false); }
  }

  async function uploadBusinessEvidence(inspectionId: string, source: "camera" | "library") {
    if (!selected || !accessToken || uploadingInspection) return;
    setUploadingInspection(inspectionId); setError("");
    try {
      const permission = source === "camera" ? await ImagePicker.requestCameraPermissionsAsync() : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) throw new Error("É necessária autorização para aceder às fotografias.");
      const picked = source === "camera" ? await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.85, exif: false }) : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.85, allowsMultipleSelection: false, exif: false });
      if (picked.canceled || !picked.assets?.[0]) return;
      const optimized = await ImageManipulator.manipulateAsync(picked.assets[0].uri, [{ resize: { width: 2000 } }], { compress: 0.78, format: ImageManipulator.SaveFormat.JPEG });
      const blob = await (await fetch(optimized.uri)).blob();
      if (blob.size < 1 || blob.size > 10 * 1024 * 1024) throw new Error("A fotografia deve ter até 10 MB.");
      const form = new FormData();
      form.append("file", { uri: optimized.uri, name: "inspection.jpg", type: "image/jpeg" } as unknown as Blob);
      form.append("caption", businessEvidenceCaption.trim() || "Evidência registada pelo locador na aplicação móvel.");
      await businessApiRequest(`/api/core/inspections/${inspectionId}/evidence`, { accessToken, businessId: selected.business_id, method: "POST", formData: form });
      if (selectedContract) await selectContract(selectedContract);
    } catch (e) { setError(e instanceof Error ? e.message : "Falha ao carregar evidência."); }
    finally { setUploadingInspection(null); }
  }

  async function openBusinessEvidence(inspectionId: string, evidenceId: string) {
    if (!selected || !accessToken) return;
    try {
      const result = await businessApiRequest<{ url: string }>(`/api/core/inspections/${inspectionId}/evidence/${evidenceId}`, { accessToken, businessId: selected.business_id });
      await Linking.openURL(result.url);
    } catch { setError("Não foi possível abrir a evidência."); }
  }

  async function signOut() { setBusy(true); await supabase.auth.signOut(); setBusy(false); }

  if (loading) return <SafeAreaView style={styles.center}><ActivityIndicator color="#C5A46D" size="large" /></SafeAreaView>;

  async function submitCustomerEvidence(inspectionId: string, source: "camera" | "library") {
    if (!webUrl || !customerToken || uploadingInspection) return;
    setUploadingInspection(inspectionId); setCustomerError("");
    try {
      const permission = source === "camera"
        ? await ImagePicker.requestCameraPermissionsAsync()
        : await ImagePicker.requestMediaLibraryPermissionsAsync();
      if (!permission.granted) throw new Error(source === "camera" ? "Permita o acesso à câmara para fotografar a viatura." : "Permita o acesso às fotografias para seleccionar uma imagem.");
      const picked = source === "camera"
        ? await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.85, exif: false })
        : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.85, allowsMultipleSelection: false, exif: false });
      if (picked.canceled || !picked.assets?.[0]) return;
      const asset = picked.assets[0];
      if (asset.type && asset.type !== "image") throw new Error("Seleccione uma fotografia.");
      const optimized = await ImageManipulator.manipulateAsync(
        asset.uri,
        [{ resize: { width: 1600 } }],
        { compress: 0.72, format: ImageManipulator.SaveFormat.JPEG },
      );
      const form = new FormData();
      form.append("inspection_id", inspectionId);
      form.append("caption", customerEvidenceCaption.trim() || "Evidência adicional submetida pelo locatário.");
      form.append("file", {
        uri: optimized.uri,
        name: `rentflow-inspection-${inspectionId}.jpg`,
        type: "image/jpeg",
      } as unknown as Blob);
      const response = await fetch(buildCustomerEvidenceUploadEndpoint(webUrl, customerToken), { method: "POST", body: form });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload && typeof payload.error === "string" ? payload.error : "Não foi possível enviar a fotografia.");
      await loadCustomerPortal(customerToken);
    } catch (e) {
      setCustomerError(e instanceof Error ? e.message : "Falha ao enviar a fotografia.");
    } finally {
      setUploadingInspection(null);
    }
  }

  async function requestCustomerReview(inspectionId: string) {
    if (!webUrl || !customerToken) return;
    setCustomerBusy(true); setCustomerError("");
    try {
      const response = await fetch(buildCustomerPortalEndpoint(webUrl, customerToken), {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ inspection_id: inspectionId, reason: reviewReason[inspectionId] ?? "" }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload && typeof payload.error === "string" ? payload.error : "Não foi possível pedir revisão.");
      await loadCustomerPortal(customerToken);
      setReviewReason(v => ({ ...v, [inspectionId]: "" }));
    } catch (e) { setCustomerError(e instanceof Error ? e.message : "Falha no pedido de revisão."); }
    finally { setCustomerBusy(false); }
  }

  if (variant === "customer") return (
    <SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content}>
      <View style={styles.header}><Text style={styles.brand}>RentFlow</Text><Text style={styles.kicker}>CUSTOMER APP</Text></View>
      {!customerPortal ? <View style={styles.card}>
        <Text style={styles.heading}>Acompanhe o seu aluguer</Text>
        <Text style={styles.body}>Introduza o código de acesso recebido do locador. A ligação é privada e temporária; não partilhe o código com terceiros.</Text>
        <TextInput autoCapitalize="none" autoCorrect={false} placeholder="Cole aqui a ligação ou o código de acesso" placeholderTextColor="#8290A0" style={styles.input} value={customerToken} onChangeText={setCustomerToken} />
        {customerError ? <Text style={styles.error}>{customerError}</Text> : null}
        <Pressable accessibilityRole="button" disabled={customerBusy || !normalizeCustomerToken(customerToken)} onPress={() => void loadCustomerPortal(customerToken)} style={[styles.button, (customerBusy || customerToken.trim().length < 40) && styles.disabled]}>
          <Text style={styles.buttonText}>{customerBusy ? "A consultar…" : "Consultar aluguer"}</Text>
        </Pressable>
        <Text style={styles.note}>O portal utiliza o mesmo acesso seguro do RentFlow Web. Não é necessária uma conta permanente.</Text>
        {!webUrl ? <Text style={styles.error}>O endereço oficial do portal ainda não foi configurado nesta build.</Text> : null}
      </View> : <>
        <View style={styles.card}>
          <Text style={styles.heading}>{customerPortal.contract.document_title ?? "Contrato de aluguer"}</Text>
          <Text style={styles.body}>Referência {customerPortal.contract.contract_number} · Versão {customerPortal.contract.current_version ?? "—"}</Text>
          {customerPortal.contract.issued_at ? <Text style={styles.small}>Emitido: {new Date(customerPortal.contract.issued_at).toLocaleString("pt-MZ")}</Text> : null}
          {customerPortal.contract.document_body ? <Text style={styles.body}>{customerPortal.contract.document_body}</Text> : null}
          <Text style={styles.note}>A consulta não equivale a assinatura ou aceitação jurídica.</Text>
          <Pressable onPress={() => { setCustomerPortal(null); setCustomerToken(""); setCustomerError(""); }}><Text style={styles.link}>Fechar consulta</Text></Pressable>
        </View>
        {customerPortal.inspections.map(item => <View key={item.id} style={styles.card}>
          <Text style={styles.heading}>{item.inspection_type === "handover" ? "Registo de entrega" : "Registo de devolução"}</Text>
          <Text style={styles.body}>{item.odometer_km.toLocaleString("pt-MZ")} km · {item.fuel_percent}% combustível</Text>
          <Text style={styles.small}>{new Date(item.recorded_at).toLocaleString("pt-MZ")}</Text>
          {item.notes ? <Text style={styles.body}>{item.notes}</Text> : null}
          <View style={styles.business}>
            <Text style={styles.businessName}>Checklist da inspecção</Text>
            {Object.entries(item.checklist ?? {}).length ? Object.entries(item.checklist).map(([key,value]) => <Text key={key} style={styles.note}>{({exterior:"Exterior e carroçaria",interior:"Interior",tires:"Pneus",lights:"Luzes",documents:"Documentos"} as Record<string,string>)[key] ?? key}: {value ? "Conforme" : "A verificar"}</Text>) : <Text style={styles.note}>Não foram registados itens de checklist.</Text>}
          </View>
          {item.review_history?.map((review, index) => <View key={review.requested_at + index} style={styles.business}>
            <Text style={styles.businessName}>Histórico de revisão · {review.status}</Text>
            <Text style={styles.note}>{review.reason}</Text>
            <Text style={styles.small}>Pedido: {new Date(review.requested_at).toLocaleString("pt-MZ")} · Prazo: {new Date(review.deadline_at).toLocaleString("pt-MZ")}</Text>
            {review.resolution ? <Text style={styles.body}>Resposta do locador: {review.resolution}</Text> : null}
          </View>)}
          {item.revisions?.map(rev => <Text key={rev.revision_number} style={styles.note}>Actualização final #{rev.revision_number}: {rev.odometer_km} km · {rev.fuel_percent}% · {rev.revision_reason}</Text>)}
          <Text style={styles.businessName}>Evidências</Text>
          {item.evidence.map(ev => <Pressable key={ev.id} style={styles.business} onPress={() => { if (webUrl) void Linking.openURL(buildCustomerEvidenceEndpoint(webUrl, customerToken, ev.id)); }}>
            <Text style={styles.link}>{ev.caption ?? (ev.media_type === "application/pdf" ? "Abrir PDF" : "Abrir fotografia")}</Text>
            <Text style={styles.small}>{ev.media_type} · {new Date(ev.uploaded_at).toLocaleString("pt-MZ")}</Text>
          </Pressable>)}
          <Text style={styles.note}>Pode acrescentar fotografias para documentar o estado da viatura. Os registos originais não são substituídos.</Text>
          <TextInput placeholder="Legenda da fotografia" placeholderTextColor="#8290A0" style={styles.input} value={customerEvidenceCaption} onChangeText={setCustomerEvidenceCaption} />
          <View style={styles.uploadActions}>
            <Pressable accessibilityRole="button" disabled={uploadingInspection !== null} onPress={() => void submitCustomerEvidence(item.id, "camera")} style={[styles.uploadButton, uploadingInspection !== null && styles.disabled]}>
              <Text style={styles.uploadButtonText}>{uploadingInspection === item.id ? "A enviar…" : "Fotografar"}</Text>
            </Pressable>
            <Pressable accessibilityRole="button" disabled={uploadingInspection !== null} onPress={() => void submitCustomerEvidence(item.id, "library")} style={[styles.uploadButton, uploadingInspection !== null && styles.disabled]}>
              <Text style={styles.uploadButtonText}>Escolher fotografia</Text>
            </Pressable>
          </View>
          {item.status === "review_requested" ? <Text style={styles.note}>Pedido em curso. Prazo do locador: {item.review_deadline ? new Date(item.review_deadline).toLocaleString("pt-MZ") : "—"}</Text> : item.status === "review_expired" ? <Text style={styles.note}>O prazo de 48 horas terminou sem actualização final. O registo original foi preservado.</Text> : <>
            <TextInput multiline placeholder="Indique os pontos que pretende rever" placeholderTextColor="#8290A0" style={[styles.input, { minHeight: 90, textAlignVertical: "top" }]} value={reviewReason[item.id] ?? ""} onChangeText={value => setReviewReason(v => ({ ...v, [item.id]: value }))} />
            <Pressable disabled={customerBusy || (reviewReason[item.id] ?? "").trim().length < 5} onPress={() => void requestCustomerReview(item.id)} style={[styles.button, (customerBusy || (reviewReason[item.id] ?? "").trim().length < 5) && styles.disabled]}><Text style={styles.buttonText}>Pedir revisão</Text></Pressable>
          </>}
        </View>)}
        {customerError ? <Text style={styles.error}>{customerError}</Text> : null}
        {webUrl ? <CustomerPayments origin={webUrl} token={customerToken} /> : null}
      </>}
    </ScrollView></SafeAreaView>
  );

  if (!session) return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.header}><Text style={styles.brand}>RentFlow</Text><Text style={styles.kicker}>BUSINESS APP</Text></View>
      <View style={styles.card}>
        <Text style={styles.heading}>Entrar na sua operação</Text><Text style={styles.body}>Aceda com a conta RentFlow já registada.</Text>
        <TextInput autoCapitalize="none" autoComplete="email" keyboardType="email-address" placeholder="Email" placeholderTextColor="#8290A0" style={styles.input} value={email} onChangeText={setEmail} />
        <TextInput secureTextEntry autoComplete="password" placeholder="Palavra-passe" placeholderTextColor="#8290A0" style={styles.input} value={password} onChangeText={setPassword} />
        {error ? <Text style={styles.error}>{error}</Text> : null}
        <Pressable accessibilityRole="button" disabled={busy || !email.trim() || !password} onPress={signIn} style={({ pressed }) => [styles.button, pressed && styles.pressed, (busy || !email.trim() || !password) && styles.disabled]}>
          <Text style={styles.buttonText}>{busy ? "A autenticar…" : "Iniciar sessão"}</Text>
        </Pressable>
        <Text style={styles.note}>A autenticação usa Supabase Auth. A aplicação não contém chaves de serviço.</Text>
      </View>
    </SafeAreaView>
  );

  return (
    <SafeAreaView style={styles.safe}><ScrollView contentContainerStyle={styles.content}>
      <View style={styles.headerRow}><View><Text style={styles.brand}>RentFlow</Text><Text style={styles.kicker}>BUSINESS APP</Text></View><Pressable onPress={signOut} disabled={busy}><Text style={styles.link}>Terminar sessão</Text></Pressable></View>
      <View style={styles.card}><Text style={styles.heading}>Os seus negócios</Text><Text style={styles.body}>{session.user.email ?? "Conta autenticada"}</Text>
        {businesses.length === 0 ? <Text style={styles.note}>Não existem memberships activos associados a esta conta.</Text> : businesses.map(item => {
          const business = Array.isArray(item.businesses) ? item.businesses[0] : item.businesses;
          return <Pressable key={item.business_id} onPress={() => void selectBusiness(item)} style={[styles.business, selected?.business_id === item.business_id && styles.businessSelected]}>
            <Text style={styles.businessName}>{business?.name ?? "Negócio RentFlow"}</Text><Text style={styles.small}>Função: {item.role}</Text>
          </Pressable>;
        })}
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View>
      {selected ? <View style={styles.card}><Text style={styles.heading}>Resumo operacional</Text>
        {busy && !counts ? <ActivityIndicator color="#C5A46D" /> : counts ? <View style={styles.stats}>
          <View style={styles.stat}><Text style={styles.statValue}>{counts.vehicles}</Text><Text style={styles.statLabel}>Viaturas</Text></View>
          <View style={styles.stat}><Text style={styles.statValue}>{counts.reservations}</Text><Text style={styles.statLabel}>Reservas</Text></View>
          <View style={styles.stat}><Text style={styles.statValue}>{counts.contracts}</Text><Text style={styles.statLabel}>Contratos</Text></View>
        </View> : null}
        <Text style={styles.note}>Os dados são consultados com a sessão do utilizador e sujeitos às políticas RLS do negócio.</Text>
      </View> : null}
      {selected ? <BusinessOperations businessId={selected.business_id} accessToken={accessToken ?? ""} onError={setError} onContractCreated={() => loadBusinessContracts(selected.business_id)} /> : null}\n      {selected && accessToken && ["owner","admin","manager","finance"].includes(selected.role) ? <BusinessFinance businessId={selected.business_id} accessToken={accessToken} /> : null}
      {selected ? <View style={styles.card}>
        <Text style={styles.heading}>Contratos e inspecções</Text>
        <Text style={styles.note}>Seleccione um contrato emitido para registar entrega, devolução e evidências. O sistema preserva cada registo original.</Text>
        {businessContracts.filter(item => item.status === "issued").length === 0
          ? <Text style={styles.note}>Ainda não existem contratos emitidos neste negócio.</Text>
          : businessContracts.filter(item => item.status === "issued").map(item => <Pressable key={item.id} onPress={() => void selectContract(item)} style={[styles.business, selectedContract?.id === item.id && styles.businessSelected]}>
            <Text style={styles.businessName}>{item.contract_number}</Text>
            <Text style={styles.small}>Emitido: {item.issued_at ? new Date(item.issued_at).toLocaleDateString("pt-MZ") : "—"}</Text>
          </Pressable>)}
      </View> : null}
      {selectedContract ? <View style={styles.card}>
        <Text style={styles.heading}>Inspecção — {selectedContract.contract_number}</Text>
        <View style={styles.business}>
          <Text style={styles.businessName}>Acesso do locatário</Text>
          <Text style={styles.note}>Crie uma ligação segura para o cliente consultar o contrato, as inspecções, as revisões e as evidências. A ligação expira automaticamente após sete dias.</Text>
          <Pressable disabled={customerAccessBusy} onPress={()=>void createCustomerAccessLink()} style={styles.button}><Text style={styles.buttonText}>{customerAccessBusy ? "A criar ligação…" : "Criar e partilhar acesso"}</Text></Pressable>
          {customerAccessLink ? <>
            <Text style={styles.small}>Ligação activa · expira em {new Date(customerAccessLink.expires_at).toLocaleString("pt-MZ")}</Text>
            <Pressable onPress={()=>void Share.share({title:"Acesso ao aluguer RentFlow",message:customerAccessLink.url})} style={styles.action}><Text style={styles.actionText}>Partilhar novamente</Text></Pressable>
            <Pressable onPress={()=>void Linking.openURL(customerAccessLink.url)} style={styles.action}><Text style={styles.actionText}>Abrir ligação</Text></Pressable>
          </> : null}
          {customerAccessMessage ? <Text style={styles.note}>{customerAccessMessage}</Text> : null}
          <Pressable disabled={customerAccessBusy} onPress={()=>void revokeCustomerAccessLinks()} style={styles.action}><Text style={styles.actionText}>Revogar ligações deste contrato</Text></Pressable>
        </View>
        {businessInspections.map(item => <View key={item.id} style={styles.business}>
          <Text style={styles.businessName}>{item.inspection_type === "handover" ? "Entrega" : "Devolução"} · {item.status}</Text>
          <Text style={styles.body}>{item.odometer_km.toLocaleString("pt-MZ")} km · {item.fuel_percent}% combustível</Text>
          <Text style={styles.small}>{new Date(item.recorded_at).toLocaleString("pt-MZ")}</Text>
          {item.notes ? <Text style={styles.note}>{item.notes}</Text> : null}
          <Text style={styles.note}>Checklist: {Object.entries(item.checklist ?? {}).map(([key,value]) => key + ": " + (value ? "Conforme" : "A verificar")).join(" · ") || "Sem itens registados"}</Text>
          {item.review_reason ? <View style={styles.business}>
            <Text style={styles.businessName}>Pedido de revisão do locatário</Text>
            <Text style={styles.note}>{item.review_reason}</Text>
            {item.review_deadline ? <Text style={styles.note}>Prazo: {new Date(item.review_deadline).toLocaleString("pt-MZ")}</Text> : null}
          </View> : null}
          {item.rental_inspection_reviews?.map(review => <View key={review.id} style={styles.business}>
            <Text style={styles.businessName}>Histórico de revisão · {review.status}</Text>
            <Text style={styles.note}>{review.reason}</Text>
            <Text style={styles.small}>Pedido: {new Date(review.requested_at).toLocaleString("pt-MZ")} · Limite: {new Date(review.deadline_at).toLocaleString("pt-MZ")}</Text>
            {review.resolution ? <Text style={styles.body}>Resolução: {review.resolution}</Text> : null}
          </View>)}
          {item.rental_inspection_revisions?.map(revision => <View key={revision.id} style={styles.business}>
            <Text style={styles.businessName}>Revisão final # {revision.revision_number}</Text>
            <Text style={styles.note}>{revision.odometer_km.toLocaleString("pt-MZ")} km · {revision.fuel_percent}% combustível</Text>
            <Text style={styles.note}>{revision.revision_reason}</Text>
            {revision.notes ? <Text style={styles.note}>{revision.notes}</Text> : null}
          </View>)}
          {item.status === "review_requested" ? <View style={styles.business}>
            <Text style={styles.businessName}>Revisão solicitada pelo locatário</Text>
            <Text style={styles.note}>Prazo de resposta: 48 horas a partir do pedido. A resolução será guardada como revisão separada.</Text>
            <TextInput keyboardType="number-pad" placeholder="Quilometragem final (km)" placeholderTextColor="#8290A0" style={styles.input} value={inspectionOdometer} onChangeText={setInspectionOdometer} />
            <TextInput keyboardType="number-pad" placeholder="Combustível final (%)" placeholderTextColor="#8290A0" style={styles.input} value={inspectionFuel} onChangeText={setInspectionFuel} />
            <TextInput multiline placeholder="Resolução e justificação (mínimo 5 caracteres)" placeholderTextColor="#8290A0" style={[styles.input, { minHeight: 76, textAlignVertical: "top" }]} value={inspectionResolution} onChangeText={setInspectionResolution} />
            <Pressable disabled={busy || inspectionResolution.trim().length < 5} onPress={() => void finalizeBusinessReview(item.id)} style={[styles.button, (busy || inspectionResolution.trim().length < 5) && styles.disabled]}><Text style={styles.buttonText}>Concluir revisão</Text></Pressable>
          </View> : item.status === "review_expired" ? <Text style={styles.note}>Prazo de revisão expirado. O registo original mantém-se preservado.</Text> : null}
          <Text style={styles.note}>Evidências anexadas</Text>
          {item.rental_inspection_evidence?.map(ev => <Pressable key={ev.id} onPress={() => void openBusinessEvidence(item.id, ev.id)} style={styles.business}>
            <Text style={styles.link}>{ev.caption ?? (ev.media_type === "application/pdf" ? "Abrir documento PDF" : "Abrir fotografia")}</Text>
            <Text style={styles.small}>{ev.media_type} · {new Date(ev.uploaded_at).toLocaleString("pt-MZ")}</Text>
          </Pressable>)}
          <TextInput placeholder="Legenda da próxima fotografia" placeholderTextColor="#8290A0" style={styles.input} value={businessEvidenceCaption} onChangeText={setBusinessEvidenceCaption} />
          <View style={styles.uploadActions}>
            <Pressable disabled={uploadingInspection !== null} onPress={() => void uploadBusinessEvidence(item.id, "camera")} style={styles.uploadButton}><Text style={styles.uploadButtonText}>{uploadingInspection === item.id ? "A enviar…" : "Fotografar"}</Text></Pressable>
            <Pressable disabled={uploadingInspection !== null} onPress={() => void uploadBusinessEvidence(item.id, "library")} style={styles.uploadButton}><Text style={styles.uploadButtonText}>Galeria</Text></Pressable>
          </View>
        </View>)}
        <View style={styles.business}>
          <Text style={styles.businessName}>Novo registo de condição</Text>
          <View style={styles.uploadActions}>
            {(["handover", "return"] as const).filter(kind => !businessInspections.some(item => item.inspection_type === kind)).map(kind =>
              <Pressable key={kind} onPress={() => setInspectionType(kind)} style={[styles.uploadButton, inspectionType === kind && styles.businessSelected]}>
                <Text style={styles.uploadButtonText}>{kind === "handover" ? "Entrega" : "Devolução"}</Text>
              </Pressable>)}
          </View>
          <TextInput keyboardType="number-pad" placeholder="Quilometragem (km)" placeholderTextColor="#8290A0" style={styles.input} value={inspectionOdometer} onChangeText={setInspectionOdometer} />
          <TextInput keyboardType="number-pad" placeholder="Combustível (%)" placeholderTextColor="#8290A0" style={styles.input} value={inspectionFuel} onChangeText={setInspectionFuel} />
          <Text style={styles.note}>Checklist de condição da viatura</Text>
          {Object.entries({ exterior: "Exterior e carroçaria", interior: "Interior", tires: "Pneus", lights: "Luzes", documents: "Documentos" }).map(([key, label]) => <Pressable key={key} onPress={() => setInspectionChecklist(v => ({ ...v, [key]: !v[key] }))} style={styles.checkRow}><Text style={styles.body}>{inspectionChecklist[key] ? "☑" : "☐"} {label}</Text></Pressable>)}
          <TextInput multiline placeholder="Observações (opcional)" placeholderTextColor="#8290A0" style={[styles.input, { minHeight: 76, textAlignVertical: "top" }]} value={inspectionNotes} onChangeText={setInspectionNotes} />
          <Pressable disabled={busy || !inspectionOdometer.trim() || !(["handover", "return"] as const).some(kind => kind === inspectionType && !businessInspections.some(item => item.inspection_type === kind))} onPress={() => void recordBusinessInspection(inspectionType)} style={[styles.button, (busy || !inspectionOdometer.trim()) && styles.disabled]}><Text style={styles.buttonText}>Guardar {inspectionType === "handover" ? "entrega" : "devolução"}</Text></Pressable>
        </View>
        {error ? <Text style={styles.error}>{error}</Text> : null}
      </View> : null}
    </ScrollView></SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: "#F5F7FA" }, center: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: "#F5F7FA" },
  content: { padding: 22, gap: 18 }, header: { paddingHorizontal: 24, paddingTop: 42, paddingBottom: 20 },
  headerRow: { flexDirection: "row", justifyContent: "space-between", alignItems: "center", paddingTop: 24 },
  brand: { color: "#142B45", fontSize: 29, fontWeight: "800", letterSpacing: -0.8 }, kicker: { color: "#A17E49", fontSize: 10, fontWeight: "800", letterSpacing: 2, marginTop: 3 },
  card: { marginHorizontal: 20, padding: 22, borderRadius: 18, backgroundColor: "#FFFFFF", gap: 14, borderWidth: 1, borderColor: "#E4E9EF" },
  heading: { color: "#142B45", fontSize: 23, fontWeight: "700" }, body: { color: "#5C6876", fontSize: 14, lineHeight: 21 },
  input: { borderWidth: 1, borderColor: "#DCE3EA", borderRadius: 10, paddingHorizontal: 14, paddingVertical: 13, color: "#142B45", backgroundColor: "#FFFFFF" },
  button: { backgroundColor: "#142B45", padding: 15, borderRadius: 10, alignItems: "center" }, buttonText: { color: "#FFFFFF", fontWeight: "700" },
  action: { borderWidth: 1, borderColor: "#C5A46D", borderRadius: 9, paddingHorizontal: 13, paddingVertical: 11, alignItems: "center" }, actionText: { color: "#142B45", fontSize: 12, fontWeight: "700" },
  pressed: { opacity: 0.85 }, disabled: { opacity: 0.45 }, note: { color: "#788594", fontSize: 12, lineHeight: 18 }, small: { color: "#718093", fontSize: 12 },
  error: { color: "#B42318", fontSize: 13 }, link: { color: "#8B6A3E", fontWeight: "700", fontSize: 12 },
  checkRow: { paddingVertical: 4 },
  uploadActions: { flexDirection: "row", flexWrap: "wrap", gap: 10 }, uploadButton: { borderWidth: 1, borderColor: "#C5A46D", borderRadius: 9, paddingHorizontal: 13, paddingVertical: 11 }, uploadButtonText: { color: "#142B45", fontSize: 12, fontWeight: "700" },
  business: { borderWidth: 1, borderColor: "#E2E8EF", borderRadius: 12, padding: 14, gap: 5 },
  businessSelected: { borderColor: "#C5A46D", backgroundColor: "#FCFAF6" }, businessName: { color: "#142B45", fontWeight: "700", fontSize: 15 },
  stats: { flexDirection: "row", gap: 10 }, stat: { flex: 1, backgroundColor: "#F5F7FA", borderRadius: 12, padding: 12, alignItems: "center" },
  statValue: { color: "#142B45", fontSize: 24, fontWeight: "800" }, statLabel: { color: "#718093", fontSize: 11, marginTop: 4 },
});
