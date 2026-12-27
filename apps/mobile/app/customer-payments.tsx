import { useCallback, useEffect, useMemo, useState } from "react";
import { ActivityIndicator, Pressable, StyleSheet, Text, TextInput, View } from "react-native";
import * as ImagePicker from "expo-image-picker";
import * as ImageManipulator from "expo-image-manipulator";

type Payment = {
  id: string; method: string; status: string; amount: number; currency_code: string;
  created_at: string; provider_reference: string | null; rejection_reason: string | null;
};
type Charge = {
  id: string; charge_type: string; description: string; amount: number; currency_code: string;
  due_at: string | null; status: string; paid_amount: number; pending_amount: number;
  outstanding_amount: number; payments: Payment[];
};
type CustomerPaymentsPayload = { contract_number: string; charges: Charge[] };
type SelectedProof = { uri: string; name: string; type: string; size?: number };

const statusLabels: Record<string, string> = {
  proof_submitted: "Comprovativo submetido", under_review: "Em verificação",
  confirmed: "Confirmado pelo locador", rejected: "Rejeitado — corrija e volte a submeter",
};
const chargeLabels: Record<string, string> = {
  unpaid: "Por pagar", partially_paid: "Parcialmente paga", paid: "Paga",
  cancelled: "Cancelada", expired: "Expirada",
};
const money = (value: number, currency: string) => new Intl.NumberFormat("pt-MZ", {
  style: "currency", currency: currency || "MZN", minimumFractionDigits: 2, maximumFractionDigits: 2,
}).format(value);
const date = (value: string | null) => value
  ? new Intl.DateTimeFormat("pt-MZ", { dateStyle: "medium" }).format(new Date(value))
  : "Sem prazo indicado";

export function CustomerPayments({ origin, token }: { origin: string; token: string }) {
  const [data, setData] = useState<CustomerPaymentsPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [amounts, setAmounts] = useState<Record<string, string>>({});
  const [references, setReferences] = useState<Record<string, string>>({});
  const [proofs, setProofs] = useState<Record<string, SelectedProof>>({});
  const endpoint = useMemo(() => origin.replace(/\/$/, "") + "/api/rental/" + encodeURIComponent(token) + "/payments", [origin, token]);

  const load = useCallback(async () => {
    const response = await fetch(endpoint, { headers: { Accept: "application/json" }, cache: "no-store" });
    const payload = await response.json().catch(() => null);
    if (!response.ok) throw new Error(payload && typeof payload.error === "string" ? payload.error : "Não foi possível consultar os pagamentos.");
    if (!payload || !Array.isArray(payload.charges)) throw new Error("A resposta financeira não tem um formato reconhecido.");
    setData(payload as CustomerPaymentsPayload);
  }, [endpoint]);

  useEffect(() => {
    let active = true;
    setLoading(true); setError("");
    void load().catch(e => { if (active) setError(e instanceof Error ? e.message : "Falha ao consultar pagamentos."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [load]);

  async function chooseProof(chargeId: string, source: "camera" | "library") {
    setError(""); setNotice("");
    if (source === "camera") {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) { setError("Autorize o acesso à câmara para fotografar o comprovativo."); return; }
    }
    const result = source === "camera"
      ? await ImagePicker.launchCameraAsync({ mediaTypes: ["images"], quality: 0.8 })
      : await ImagePicker.launchImageLibraryAsync({ mediaTypes: ["images"], quality: 0.8 });
    if (result.canceled || !result.assets[0]) return;
    const asset = result.assets[0];
    try {
      const resized = await ImageManipulator.manipulateAsync(asset.uri, [{ resize: { width: 1800 } }], {
        compress: 0.78, format: ImageManipulator.SaveFormat.JPEG,
      });
      const info = await fetch(resized.uri);
      const blob = await info.blob();
      if (blob.size < 1 || blob.size > 8 * 1024 * 1024) { setError("A imagem deve ter até 8 MB."); return; }
      setProofs(v => ({ ...v, [chargeId]: { uri: resized.uri, name: "comprovativo.jpg", type: "image/jpeg", size: blob.size } }));
    } catch { setError("Não foi possível preparar a fotografia do comprovativo."); }
  }

  async function submit(charge: Charge) {
    const amount = Number((amounts[charge.id] ?? "").replace(",", "."));
    const reference = (references[charge.id] ?? "").trim();
    const proof = proofs[charge.id];
    if (!Number.isFinite(amount) || amount <= 0 || amount > charge.outstanding_amount || reference.length < 3 || !proof) {
      setError("Indique um valor dentro do saldo em aberto, a referência e a fotografia do comprovativo.");
      return;
    }
    setBusy(true); setError(""); setNotice("");
    try {
      const form = new FormData();
      form.append("charge_id", charge.id);
      form.append("amount", String(amount));
      form.append("reference", reference);
      form.append("file", { uri: proof.uri, name: proof.name, type: proof.type } as unknown as Blob);
      const response = await fetch(endpoint, { method: "POST", body: form });
      const payload = await response.json().catch(() => null);
      if (!response.ok) throw new Error(payload && typeof payload.error === "string" ? payload.error : "Não foi possível submeter o comprovativo.");
      await load();
      setAmounts(v => ({ ...v, [charge.id]: "" }));
      setReferences(v => ({ ...v, [charge.id]: "" }));
      setProofs(v => { const next = { ...v }; delete next[charge.id]; return next; });
      setNotice("Comprovativo submetido. O pagamento aguarda validação manual do locador.");
    } catch (e) { setError(e instanceof Error ? e.message : "Falha ao submeter o comprovativo."); }
    finally { setBusy(false); }
  }

  return <View style={styles.card}>
    <Text style={styles.heading}>Pagamentos do aluguer</Text>
    <Text style={styles.muted}>Pague directamente ao locador e submeta o comprovativo. O RentFlow regista o envio, mas não recebe nem transfere fundos.</Text>
    {error ? <Text accessibilityRole="alert" style={styles.error}>{error}</Text> : null}
    {notice ? <Text accessibilityRole="status" style={styles.notice}>{notice}</Text> : null}
    {loading ? <ActivityIndicator color="#C5A46D" /> : data?.charges.length ? data.charges.map(charge => <View key={charge.id} style={styles.charge}>
      <Text style={styles.title}>{charge.description}</Text>
      <Text style={styles.muted}>{chargeLabels[charge.status] ?? charge.status} · Vencimento: {date(charge.due_at)}</Text>
      <View style={styles.balanceRow}>
        <Balance label="Cobrado" value={money(charge.amount, charge.currency_code)} />
        <Balance label="Confirmado" value={money(charge.paid_amount, charge.currency_code)} />
        <Balance label="Em validação" value={money(charge.pending_amount, charge.currency_code)} />
      </View>
      <Text style={styles.outstanding}>Por pagar: {money(charge.outstanding_amount, charge.currency_code)}</Text>
      {charge.payments.map(payment => <View key={payment.id} style={styles.payment}>
        <Text style={styles.paymentTitle}>{statusLabels[payment.status] ?? payment.status} · {money(payment.amount, payment.currency_code)}</Text>
        <Text style={styles.muted}>{date(payment.created_at)}{payment.provider_reference ? " · Ref. " + payment.provider_reference : ""}</Text>
        {payment.status === "rejected" && payment.rejection_reason ? <Text style={styles.error}>Motivo indicado pelo locador: {payment.rejection_reason}. Pode corrigir e submeter um novo comprovativo.</Text> : null}
      </View>)}
      {charge.outstanding_amount > 0 && !["cancelled", "expired"].includes(charge.status) ? <View style={styles.form}>
        <Text style={styles.section}>Submeter comprovativo</Text>
        <TextInput value={amounts[charge.id] ?? ""} onChangeText={v => setAmounts(s => ({ ...s, [charge.id]: v }))} keyboardType="decimal-pad" placeholder="Valor pago" style={styles.input} />
        <TextInput value={references[charge.id] ?? ""} onChangeText={v => setReferences(s => ({ ...s, [charge.id]: v }))} placeholder="Referência da transferência" style={styles.input} autoCapitalize="characters" />
        <View style={styles.actions}>
          <Pressable disabled={busy} onPress={() => void chooseProof(charge.id, "camera")} style={styles.secondary}><Text style={styles.secondaryText}>Fotografar</Text></Pressable>
          <Pressable disabled={busy} onPress={() => void chooseProof(charge.id, "library")} style={styles.secondary}><Text style={styles.secondaryText}>Galeria</Text></Pressable>
        </View>
        {proofs[charge.id] ? <Text style={styles.muted}>Comprovativo seleccionado: {proofs[charge.id].name}</Text> : null}
        <Pressable disabled={busy || !proofs[charge.id]} onPress={() => void submit(charge)} style={[styles.button, (busy || !proofs[charge.id]) && styles.disabled]}>
          <Text style={styles.buttonText}>{busy ? "A submeter…" : "Enviar comprovativo"}</Text>
        </Pressable>
        <Text style={styles.muted}>Aceitamos fotografia JPEG/PNG nesta aplicação móvel. O limite do serviço é 8 MB; o envio não confirma o pagamento.</Text>
      </View> : null}
    </View>) : <Text style={styles.muted}>Ainda não existem cobranças associadas a este contrato.</Text>}
  </View>;
}

function Balance({ label, value }: { label: string; value: string }) {
  return <View style={styles.balance}><Text style={styles.muted}>{label}</Text><Text style={styles.balanceValue}>{value}</Text></View>;
}

const styles = StyleSheet.create({
  card: { marginHorizontal: 20, padding: 22, borderRadius: 18, backgroundColor: "#FFFFFF", gap: 14, borderWidth: 1, borderColor: "#E4E9EF" },
  heading: { color: "#142B45", fontSize: 22, fontWeight: "700" },
  title: { color: "#142B45", fontSize: 16, fontWeight: "700" },
  section: { color: "#142B45", fontWeight: "700", fontSize: 14 },
  muted: { color: "#718093", fontSize: 12, lineHeight: 18 },
  charge: { borderWidth: 1, borderColor: "#E2E8EF", borderRadius: 12, padding: 14, gap: 10 },
  balanceRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  balance: { flexGrow: 1, flexBasis: "28%", backgroundColor: "#F5F7FA", borderRadius: 9, padding: 9 },
  balanceValue: { color: "#142B45", fontSize: 12, fontWeight: "700", marginTop: 3 },
  outstanding: { color: "#142B45", fontWeight: "800", fontSize: 15 },
  payment: { borderTopWidth: 1, borderTopColor: "#E8EDF2", paddingTop: 9, gap: 4 },
  paymentTitle: { color: "#142B45", fontSize: 13, fontWeight: "700" },
  form: { backgroundColor: "#F8F9FB", borderRadius: 10, padding: 12, gap: 9 },
  input: { borderWidth: 1, borderColor: "#DCE3EA", borderRadius: 9, paddingHorizontal: 12, paddingVertical: 11, color: "#142B45", backgroundColor: "#FFFFFF" },
  actions: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
  secondary: { borderWidth: 1, borderColor: "#C5A46D", borderRadius: 9, paddingHorizontal: 12, paddingVertical: 10 },
  secondaryText: { color: "#142B45", fontWeight: "700", fontSize: 12 },
  button: { backgroundColor: "#142B45", padding: 13, borderRadius: 9, alignItems: "center" },
  buttonText: { color: "#FFFFFF", fontWeight: "700" },
  disabled: { opacity: 0.45 },
  error: { color: "#B42318", fontSize: 12, lineHeight: 18 },
  notice: { color: "#18794E", fontSize: 12, lineHeight: 18 },
});
