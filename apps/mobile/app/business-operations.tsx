import { useCallback, useEffect, useState } from "react";
import { Pressable, Text, TextInput, View, StyleSheet } from "react-native";
import { businessApiRequest } from "../lib/business-api";

type Vehicle = { id: string; registration_number: string; make: string; model: string; manufacture_year: number; status: string; daily_rate: number; color?: string | null; transmission?: string | null; fuel_type?: string | null; seats?: number | null; notes?: string | null };
type Reservation = { id: string; vehicle_id: string; customer_id: string | null; start_at: string; end_at: string; status: string; total_amount: number | null; currency_code: string; vehicles?: { registration_number: string; make: string; model: string } | null; customers?: { full_name: string } | null };
type ReservationExtension = { id: string; reservation_id: string; requested_end_at: string; reason: string | null; status: "pending" | "approved" | "rejected"; decision_note: string | null; additional_days: number | null; additional_amount: number | null; created_at: string };
type ExtensionState = { items: ReservationExtension[]; can_request: boolean; can_decide: boolean };
type ContractTemplate = { id: string; name: string; status: string; current_version: number; rental_contract_template_versions?: { id: string; version_number: number; title: string; published_at: string | null }[] };
type Incident = { id: string; contract_id: string; inspection_id: string | null; category: string; severity: string; title: string; description: string; status: string; resolution: string | null; occurred_at: string };
type BusinessContract = { id: string; contract_number: string; status: string };
type Customer = { id: string; full_name: string; phone: string | null; email: string | null; document_type: string | null; document_number: string | null; notes: string | null };

export function BusinessOperations({ businessId, accessToken, onError, onContractCreated }: { businessId: string; accessToken: string; onError: (message: string) => void; onContractCreated: () => Promise<void> }) {
  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [reservations, setReservations] = useState<Reservation[]>([]);
  const [templates, setTemplates] = useState<ContractTemplate[]>([]);
  const [contracts, setContracts] = useState<BusinessContract[]>([]);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [customerForm, setCustomerForm] = useState({ full_name: "", phone: "", email: "", document_type: "", document_number: "", notes: "" });
  const [editingCustomerId, setEditingCustomerId] = useState<string | null>(null);
  const [extensions, setExtensions] = useState<Record<string, ExtensionState>>({});
  const [extensionEnd, setExtensionEnd] = useState<Record<string, string>>({});
  const [extensionReason, setExtensionReason] = useState<Record<string, string>>({});
  const [reservationForm, setReservationForm] = useState({ vehicle_id: "", customer_id: "", start_at: "", end_at: "", notes: "" });
  const [templateByReservation, setTemplateByReservation] = useState<Record<string,string>>({});
  const [incidents, setIncidents] = useState<Incident[]>([]);
  const [incidentForm, setIncidentForm] = useState({ contract_id: "", inspection_id: "", category: "damage", severity: "medium", title: "", description: "" });
  const [form, setForm] = useState({ registration_number: "", make: "", model: "", manufacture_year: String(new Date().getFullYear()), daily_rate: "", status: "available", color: "", transmission: "unknown", fuel_type: "unknown", seats: "", notes: "" });
  const [editingVehicleId, setEditingVehicleId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const load = useCallback(async () => {
    try {
      const [fleet, bookings, templatePayload, incidentPayload, contractPayload, customerPayload] = await Promise.all([
        businessApiRequest<{ vehicles: Vehicle[] }>("/api/core/vehicles", { accessToken, businessId }),
        businessApiRequest<{ reservations: Reservation[] }>("/api/core/reservations", { accessToken, businessId }),
        businessApiRequest<{ templates: ContractTemplate[] }>("/api/core/contract-templates", { accessToken, businessId }),
        businessApiRequest<{ incidents: Incident[] }>("/api/core/incidents", { accessToken, businessId }),
        businessApiRequest<{ contracts: BusinessContract[] }>("/api/core/contracts", { accessToken, businessId }),
        businessApiRequest<{ customers: Customer[] }>("/api/core/customers", { accessToken, businessId }),
      ]);
      setVehicles(fleet.vehicles ?? []);
      setReservations(bookings.reservations ?? []);
      const extensionEntries = await Promise.all((bookings.reservations ?? []).map(async reservation => {
        const result = await businessApiRequest<{ extensions: ReservationExtension[]; can_request: boolean; can_decide: boolean }>(
          `/api/core/reservation-extensions?reservation_id=${encodeURIComponent(reservation.id)}`, { accessToken, businessId }
        );
        return [reservation.id, { items: result.extensions ?? [], can_request: result.can_request, can_decide: result.can_decide }] as const;
      }));
      setExtensions(Object.fromEntries(extensionEntries));
      setTemplates(templatePayload.templates ?? []);
      setIncidents(incidentPayload.incidents ?? []);
      setContracts(contractPayload.contracts ?? []);
      setCustomers(customerPayload.customers ?? []);
    } catch (error) { onError(error instanceof Error ? error.message : "Não foi possível carregar frota e reservas."); }
  }, [accessToken, businessId, onError]);
  useEffect(() => { void load(); }, [load]);

  function resetCustomerForm() {
    setCustomerForm({ full_name: "", phone: "", email: "", document_type: "", document_number: "", notes: "" });
    setEditingCustomerId(null);
  }

  async function saveCustomer() {
    if (customerForm.full_name.trim().length < 2) {
      onError("Indique o nome completo do cliente.");
      return;
    }
    setBusy(true);
    try {
      const body = Object.fromEntries(Object.entries(customerForm).map(([key, value]) => [key, value.trim() || null]));
      if (editingCustomerId) {
        await businessApiRequest("/api/core/customers", { accessToken, businessId, method: "PATCH", body: { id: editingCustomerId, ...body } });
      } else {
        await businessApiRequest("/api/core/customers", { accessToken, businessId, method: "POST", body });
      }
      resetCustomerForm();
      await load();
    } catch (error) {
      onError(error instanceof Error ? error.message : "Não foi possível guardar o cliente.");
    } finally {
      setBusy(false);
    }
  }

  function editCustomer(customer: Customer) {
    setEditingCustomerId(customer.id);
    setCustomerForm({
      full_name: customer.full_name ?? "", phone: customer.phone ?? "", email: customer.email ?? "",
      document_type: customer.document_type ?? "", document_number: customer.document_number ?? "", notes: customer.notes ?? "",
    });
  }

  function editVehicle(vehicle: Vehicle) {
    setEditingVehicleId(vehicle.id);
    setForm({ registration_number: vehicle.registration_number, make: vehicle.make, model: vehicle.model, manufacture_year: String(vehicle.manufacture_year ?? ""), daily_rate: String(vehicle.daily_rate ?? ""), status: vehicle.status, color: vehicle.color ?? "", transmission: vehicle.transmission ?? "unknown", fuel_type: vehicle.fuel_type ?? "unknown", seats: vehicle.seats == null ? "" : String(vehicle.seats), notes: vehicle.notes ?? "" });
  }

  function resetVehicleForm() {
    setEditingVehicleId(null);
    setForm({ registration_number: "", make: "", model: "", manufacture_year: String(new Date().getFullYear()), daily_rate: "", status: "available", color: "", transmission: "unknown", fuel_type: "unknown", seats: "", notes: "" });
  }

  async function saveVehicle() {
    const year = Number(form.manufacture_year), rate = Number(form.daily_rate);
    if (!form.registration_number.trim() || !form.make.trim() || !form.model.trim() || !Number.isInteger(year) || year < 1950 || year > new Date().getFullYear() + 1 || !Number.isFinite(rate) || rate <= 0) {
      onError("Preencha matrícula, marca, modelo, ano e tarifa diária válidos."); return;
    }
    setBusy(true);
    try {
      const seats = form.seats.trim() ? Number(form.seats) : null;
      if (form.seats.trim() && (!Number.isInteger(seats) || (seats ?? 0) < 1 || (seats ?? 0) > 100)) { onError("Indique um número de lugares entre 1 e 100."); return; }
      const body = { registration_number: form.registration_number.trim().toUpperCase(), make: form.make.trim(), model: form.model.trim(), manufacture_year: year, daily_rate: rate, status: form.status, color: form.color.trim() || null, transmission: form.transmission, fuel_type: form.fuel_type, seats, notes: form.notes.trim() || null };
      if (editingVehicleId) await businessApiRequest("/api/core/vehicles", { accessToken, businessId, method: "PATCH", body: { id: editingVehicleId, ...body } });
      else await businessApiRequest("/api/core/vehicles", { accessToken, businessId, method: "POST", body });
      resetVehicleForm();
      await load();
    } catch (error) { onError(error instanceof Error ? error.message : "Não foi possível registar a viatura."); }
    finally { setBusy(false); }
  }

  async function createReservation() {
    const { vehicle_id, customer_id, start_at, end_at, notes } = reservationForm;
    const validDate = (value: string) => /(Z|[+-][0-9]{2}:[0-9]{2})$/.test(value) && Number.isFinite(Date.parse(value));
    if (!vehicle_id || !validDate(start_at) || !validDate(end_at) || Date.parse(end_at) <= Date.parse(start_at)) {
      onError("Seleccione uma viatura e indique datas válidas com fuso horário, garantindo que a devolução é posterior à recolha.");
      return;
    }
    setBusy(true);
    try {
      await businessApiRequest("/api/core/reservations", {
        accessToken, businessId, method: "POST",
        body: { vehicle_id, customer_id: customer_id || null, start_at, end_at, notes: notes.trim() || undefined },
      });
      setReservationForm({ vehicle_id: "", customer_id: "", start_at: "", end_at: "", notes: "" });
      await load();
    } catch (error) {
      onError(error instanceof Error ? error.message : "Não foi possível criar a reserva.");
    } finally { setBusy(false); }
  }

  async function transition(id: string, status: "confirmed" | "cancelled" | "completed") {
    setBusy(true);
    try {
      await businessApiRequest("/api/core/reservations/" + id, { accessToken, businessId, method: "PATCH", body: { status } });
      await load();
    } catch (error) { onError(error instanceof Error ? error.message : "Não foi possível actualizar a reserva."); }
    finally { setBusy(false); }
  }

  async function requestReservationExtension(reservationId: string) {
    const requestedEnd = (extensionEnd[reservationId] ?? "").trim();
    if (!requestedEnd || !/(Z|[+-][0-9]{2}:[0-9]{2})$/.test(requestedEnd) || !Number.isFinite(Date.parse(requestedEnd))) {
      onError("Indique a nova data/hora com fuso horário, por exemplo 2027-01-15T18:00:00+02:00.");
      return;
    }
    setBusy(true);
    try {
      await businessApiRequest("/api/core/reservation-extensions", {
        accessToken, businessId, method: "POST",
        body: { reservation_id: reservationId, requested_end_at: requestedEnd, reason: (extensionReason[reservationId] ?? "").trim() || undefined },
      });
      setExtensionEnd(current => ({ ...current, [reservationId]: "" }));
      setExtensionReason(current => ({ ...current, [reservationId]: "" }));
      await load();
    } catch (error) {
      onError(error instanceof Error ? error.message : "Não foi possível registar o pedido de extensão.");
    } finally { setBusy(false); }
  }

  async function decideReservationExtension(extensionId: string, decision: "approve" | "reject") {
    setBusy(true);
    try {
      await businessApiRequest("/api/core/reservation-extensions/" + extensionId, {
        accessToken, businessId, method: "PATCH", body: { decision },
      });
      await load();
    } catch (error) {
      onError(error instanceof Error ? error.message : "Não foi possível decidir o pedido de extensão.");
    } finally { setBusy(false); }
  }

  async function createIncident() {
    if (!incidentForm.contract_id || incidentForm.title.trim().length < 3 || incidentForm.description.trim().length < 5) {
      onError("Seleccione o contrato e indique título e descrição da ocorrência."); return;
    }
    setBusy(true);
    try {
      await businessApiRequest("/api/core/incidents", { accessToken, businessId, method: "POST", body: {
        contract_id: incidentForm.contract_id, inspection_id: incidentForm.inspection_id || null,
        category: incidentForm.category, severity: incidentForm.severity,
        title: incidentForm.title.trim(), description: incidentForm.description.trim(), occurred_at: new Date().toISOString(),
      }});
      setIncidentForm(s=>({...s,title:"",description:"",inspection_id:""}));
      await load();
    } catch (error) { onError(error instanceof Error ? error.message : "Não foi possível registar a ocorrência."); }
    finally { setBusy(false); }
  }

  async function updateIncident(id: string, status: "under_review" | "open" | "resolved" | "closed", resolution?: string) {
    if ((status === "resolved" || status === "closed") && (!resolution || resolution.trim().length < 5)) {
      onError("A resolução deve conter pelo menos cinco caracteres."); return;
    }
    setBusy(true);
    try {
      await businessApiRequest("/api/core/incidents/" + id, { accessToken, businessId, method: "PATCH", body: { status, ...(resolution ? { resolution: resolution.trim() } : {}) } });
      await load();
    } catch (error) { onError(error instanceof Error ? error.message : "Não foi possível actualizar a ocorrência."); }
    finally { setBusy(false); }
  }

  async function createAndIssueContract(reservationId: string) {
    setBusy(true);
    try {
      const created = await businessApiRequest<{ contract: { id: string } }>("/api/core/contracts", {
        accessToken, businessId, method: "POST", body: { reservation_id: reservationId },
      });
      const templateVersionId = templateByReservation[reservationId];
      await businessApiRequest("/api/core/contracts/" + created.contract.id + "/issue", {
        accessToken, businessId, method: "POST", body: templateVersionId ? { template_version_id: templateVersionId } : {},
      });
      await Promise.all([load(), onContractCreated()]);
    } catch (error) {
      onError(error instanceof Error ? error.message : "Não foi possível criar e emitir o contrato.");
    } finally { setBusy(false); }
  }

  return <View style={styles.card}>
    <Text style={styles.heading}>Frota e reservas</Text>
    <Text style={styles.section}>Frota registada ({vehicles.length})</Text>
    {vehicles.map(v => <Pressable key={v.id} onPress={() => editVehicle(v)} style={styles.item}>
      <Text style={styles.name}>{v.registration_number} · {v.make} {v.model}</Text>
      <Text style={styles.muted}>{v.manufacture_year} · {({available:"Disponível",rented:"Alugada",maintenance:"Em manutenção",inactive:"Inactiva"} as Record<string,string>)[v.status] ?? v.status} · {v.daily_rate?.toLocaleString("pt-MZ") ?? "—"} MZN/dia</Text>
      <Text style={styles.actionText}>Editar viatura</Text>
    </Pressable>)}
    <Text style={styles.section}>Clientes ({customers.length})</Text>
    <Text style={styles.muted}>Registe e mantenha os dados dos clientes associados ao negócio.</Text>
    <TextInput placeholder="Nome completo *" style={styles.input} value={customerForm.full_name} onChangeText={v=>setCustomerForm(s=>({...s,full_name:v}))}/>
    <View style={styles.row}>
      <TextInput placeholder="Telefone" keyboardType="phone-pad" style={[styles.input,{flex:1}]} value={customerForm.phone} onChangeText={v=>setCustomerForm(s=>({...s,phone:v}))}/>
      <TextInput placeholder="E-mail" keyboardType="email-address" autoCapitalize="none" style={[styles.input,{flex:1}]} value={customerForm.email} onChangeText={v=>setCustomerForm(s=>({...s,email:v}))}/>
    </View>
    <View style={styles.row}>
      <TextInput placeholder="Tipo de documento" style={[styles.input,{flex:1}]} value={customerForm.document_type} onChangeText={v=>setCustomerForm(s=>({...s,document_type:v}))}/>
      <TextInput placeholder="N.º do documento" style={[styles.input,{flex:1}]} value={customerForm.document_number} onChangeText={v=>setCustomerForm(s=>({...s,document_number:v}))}/>
    </View>
    <TextInput placeholder="Notas (opcional)" multiline style={[styles.input,{minHeight:65,textAlignVertical:"top"}]} value={customerForm.notes} onChangeText={v=>setCustomerForm(s=>({...s,notes:v}))}/>
    <View style={styles.row}>
      <Pressable disabled={busy} onPress={()=>void saveCustomer()} style={[styles.button,{flex:1}]}><Text style={styles.buttonText}>{busy ? "A guardar…" : editingCustomerId ? "Actualizar cliente" : "Registar cliente"}</Text></Pressable>
      {editingCustomerId ? <Pressable onPress={resetCustomerForm} style={styles.action}><Text style={styles.actionText}>Cancelar</Text></Pressable> : null}
    </View>
    {customers.map(customer=><Pressable key={customer.id} onPress={()=>editCustomer(customer)} style={styles.item}>
      <Text style={styles.name}>{customer.full_name}</Text>
      <Text style={styles.muted}>{customer.phone || "Sem telefone"} · {customer.email || "Sem e-mail"}</Text>
      {customer.document_number ? <Text style={styles.muted}>{customer.document_type || "Documento"}: {customer.document_number}</Text> : null}
      <Text style={styles.actionText}>Editar dados</Text>
    </Pressable>)}
    <Text style={styles.section}>{editingVehicleId ? "Editar viatura" : "Adicionar viatura"}</Text>
    <TextInput placeholder="Matrícula" style={styles.input} value={form.registration_number} onChangeText={v=>setForm(s=>({...s,registration_number:v}))}/>
    <View style={styles.row}>
      <TextInput placeholder="Marca" style={[styles.input,{flex:1}]} value={form.make} onChangeText={v=>setForm(s=>({...s,make:v}))}/>
      <TextInput placeholder="Modelo" style={[styles.input,{flex:1}]} value={form.model} onChangeText={v=>setForm(s=>({...s,model:v}))}/>
    </View>
    <View style={styles.row}>
      <TextInput keyboardType="number-pad" placeholder="Ano" style={[styles.input,{flex:1}]} value={form.manufacture_year} onChangeText={v=>setForm(s=>({...s,manufacture_year:v}))}/>
      <TextInput keyboardType="decimal-pad" placeholder="Tarifa diária MZN" style={[styles.input,{flex:1}]} value={form.daily_rate} onChangeText={v=>setForm(s=>({...s,daily_rate:v.replace(",","." )}))}/>
    </View>
    <View style={styles.row}><TextInput placeholder="Cor" style={[styles.input,{flex:1}]} value={form.color} onChangeText={v=>setForm(s=>({...s,color:v}))}/><TextInput placeholder="Lugares" keyboardType="number-pad" style={[styles.input,{flex:1}]} value={form.seats} onChangeText={v=>setForm(s=>({...s,seats:v}))}/></View>
    <Text style={styles.muted}>Transmissão</Text><View style={styles.row}>{[["manual","Manual"],["automatic","Automática"],["unknown","Não indicada"]].map(([value,label])=><Pressable key={value} onPress={()=>setForm(s=>({...s,transmission:value}))} style={[styles.action,form.transmission===value&&styles.selectedAction]}><Text style={styles.actionText}>{label}</Text></Pressable>)}</View>
    <Text style={styles.muted}>Combustível</Text><View style={styles.row}>{[["petrol","Gasolina"],["diesel","Diesel"],["hybrid","Híbrido"],["electric","Eléctrico"],["unknown","Não indicado"]].map(([value,label])=><Pressable key={value} onPress={()=>setForm(s=>({...s,fuel_type:value}))} style={[styles.action,form.fuel_type===value&&styles.selectedAction]}><Text style={styles.actionText}>{label}</Text></Pressable>)}</View>
    <TextInput placeholder="Notas da viatura" multiline style={[styles.input,{minHeight:65,textAlignVertical:"top"}]} value={form.notes} onChangeText={v=>setForm(s=>({...s,notes:v}))}/>
    <Text style={styles.muted}>Estado operacional</Text>
    <View style={styles.row}>{[["available","Disponível"],["maintenance","Manutenção"],["inactive","Inactiva"]].map(([value,label])=><Pressable key={value} onPress={()=>setForm(s=>({...s,status:value}))} style={[styles.action,form.status===value&&styles.selectedAction]}><Text style={styles.actionText}>{label}</Text></Pressable>)}</View>
    <View style={styles.row}><Pressable disabled={busy} onPress={()=>void saveVehicle()} style={[styles.button,{flex:1}]}><Text style={styles.buttonText}>{busy ? "A guardar…" : editingVehicleId ? "Actualizar viatura" : "Registar viatura"}</Text></Pressable>{editingVehicleId ? <Pressable onPress={resetVehicleForm} style={styles.action}><Text style={styles.actionText}>Cancelar</Text></Pressable> : null}</View>
    <Text style={styles.section}>Ocorrências ({incidents.length})</Text>
    <Text style={styles.muted}>Registe danos, acidentes, atrasos, avarias e outras situações associadas ao contrato.</Text>
    <Text style={styles.muted}>Contrato associado</Text>
    {contracts.filter(c => c.status === "issued").length === 0 ? <Text style={styles.muted}>Não existem contratos emitidos para associar.</Text> : contracts.filter(c => c.status === "issued").map(c => <Pressable key={c.id} onPress={()=>setIncidentForm(s=>({...s,contract_id:c.id,inspection_id:""}))} style={[styles.action,incidentForm.contract_id===c.id&&styles.selectedAction]}><Text style={styles.actionText}>{incidentForm.contract_id===c.id ? "✓ " : ""}{c.contract_number}</Text></Pressable>)}
    <Text style={styles.muted}>A ocorrência ficará associada ao contrato seleccionado. A associação a uma inspecção específica poderá ser feita no detalhe do registo.</Text>
    <View style={styles.row}>{[["damage","Dano"],["accident","Acidente"],["theft","Furto"],["late_return","Atraso"],["mechanical","Avaria"],["other","Outro"]].map(([value,label])=><Pressable key={value} onPress={()=>setIncidentForm(s=>({...s,category:value}))} style={[styles.action,incidentForm.category===value&&styles.selectedAction]}><Text style={styles.actionText}>{label}</Text></Pressable>)}</View>
    <View style={styles.row}>{[["low","Baixa"],["medium","Média"],["high","Alta"],["critical","Crítica"]].map(([value,label])=><Pressable key={value} onPress={()=>setIncidentForm(s=>({...s,severity:value}))} style={[styles.action,incidentForm.severity===value&&styles.selectedAction]}><Text style={styles.actionText}>{label}</Text></Pressable>)}</View>
    <TextInput placeholder="Título da ocorrência" style={styles.input} value={incidentForm.title} onChangeText={v=>setIncidentForm(s=>({...s,title:v}))}/>
    <TextInput placeholder="Descrição detalhada" multiline style={[styles.input,{minHeight:90,textAlignVertical:"top"}]} value={incidentForm.description} onChangeText={v=>setIncidentForm(s=>({...s,description:v}))}/>
    <Pressable disabled={busy} onPress={()=>void createIncident()} style={styles.button}><Text style={styles.buttonText}>Registar ocorrência</Text></Pressable>
    {incidents.map(i=><View key={i.id} style={styles.item}>
      <Text style={styles.name}>{i.title}</Text>
      <Text style={styles.muted}>{i.category} · {i.severity} · {({open:"Aberta",under_review:"Em análise",resolved:"Resolvida",closed:"Encerrada"} as Record<string,string>)[i.status]??i.status}</Text>
      <Text style={styles.muted}>{i.description}</Text>
      <View style={styles.row}>
        {i.status==="open" ? <Pressable disabled={busy} onPress={()=>void updateIncident(i.id,"under_review")} style={styles.action}><Text style={styles.actionText}>Analisar</Text></Pressable> : null}
        {i.status==="under_review" ? <Pressable disabled={busy} onPress={()=>void updateIncident(i.id,"open")} style={styles.action}><Text style={styles.actionText}>Reabrir análise</Text></Pressable> : null}
        {i.status==="under_review" ? <Pressable disabled={busy} onPress={()=>void updateIncident(i.id,"resolved","Resolução registada pelo responsável do negócio.")} style={styles.action}><Text style={styles.actionText}>Resolver</Text></Pressable> : null}
        {i.status==="resolved" ? <Pressable disabled={busy} onPress={()=>void updateIncident(i.id,"closed","Ocorrência encerrada pelo responsável do negócio.")} style={styles.action}><Text style={styles.actionText}>Encerrar</Text></Pressable> : null}
      </View>
    </View>)}
    <Text style={styles.section}>Nova reserva</Text>
    <Text style={styles.muted}>Escolha uma viatura e o período. O servidor calcula a tarifa e verifica conflitos de disponibilidade.</Text>
    <Text style={styles.muted}>Viatura *</Text>
    {vehicles.filter(vehicle => vehicle.status === "available").map(vehicle => <Pressable key={vehicle.id} onPress={() => setReservationForm(state => ({ ...state, vehicle_id: vehicle.id }))} style={[styles.action, reservationForm.vehicle_id === vehicle.id && styles.selectedAction]}>
      <Text style={styles.actionText}>{reservationForm.vehicle_id === vehicle.id ? "✓ " : ""}{vehicle.registration_number} · {vehicle.make} {vehicle.model} · {vehicle.daily_rate.toLocaleString("pt-MZ")}/dia</Text>
    </Pressable>)}
    <Text style={styles.muted}>Cliente (opcional)</Text>
    <Pressable onPress={() => setReservationForm(state => ({ ...state, customer_id: "" }))} style={[styles.action, !reservationForm.customer_id && styles.selectedAction]}><Text style={styles.actionText}>Sem cliente associado</Text></Pressable>
    {customers.map(customer => <Pressable key={customer.id} onPress={() => setReservationForm(state => ({ ...state, customer_id: customer.id }))} style={[styles.action, reservationForm.customer_id === customer.id && styles.selectedAction]}>
      <Text style={styles.actionText}>{reservationForm.customer_id === customer.id ? "✓ " : ""}{customer.full_name}</Text>
    </Pressable>)}
    <TextInput placeholder="Recolha (ISO 8601 com fuso, ex. 2027-01-10T09:00:00+02:00)" autoCapitalize="none" style={styles.input} value={reservationForm.start_at} onChangeText={value => setReservationForm(state => ({ ...state, start_at: value }))}/>
    <TextInput placeholder="Devolução (ISO 8601 com fuso)" autoCapitalize="none" style={styles.input} value={reservationForm.end_at} onChangeText={value => setReservationForm(state => ({ ...state, end_at: value }))}/>
    <TextInput placeholder="Notas da reserva (opcional)" style={styles.input} value={reservationForm.notes} onChangeText={value => setReservationForm(state => ({ ...state, notes: value }))}/>
    <Pressable disabled={busy} onPress={() => void createReservation()} style={styles.button}><Text style={styles.buttonText}>{busy ? "A registar…" : "Criar reserva"}</Text></Pressable>
    <Text style={styles.section}>Reservas ({reservations.length})</Text>
    <Text style={styles.muted}>Nas reservas confirmadas pode criar e emitir o contrato. A emissão gera o documento, mas não representa assinatura nem aceitação jurídica do cliente.</Text>
    {reservations.map(r=><View key={r.id} style={styles.item}>
      <Text style={styles.name}>{r.vehicles?.registration_number ?? "Viatura"} · {r.customers?.full_name ?? "Cliente"}</Text>
      <Text style={styles.muted}>{new Date(r.start_at).toLocaleDateString("pt-MZ")} — {new Date(r.end_at).toLocaleDateString("pt-MZ")}</Text>
      <Text style={styles.muted}>Estado: {({pending:"Pendente",confirmed:"Confirmada",cancelled:"Cancelada",completed:"Concluída"} as Record<string,string>)[r.status] ?? r.status} · {r.total_amount?.toLocaleString("pt-MZ") ?? "—"} {r.currency_code}</Text>
      <View style={styles.row}>
        {r.status === "pending" ? <>
          <Pressable disabled={busy} onPress={()=>void transition(r.id,"confirmed")} style={styles.action}><Text style={styles.actionText}>Confirmar</Text></Pressable>
          <Pressable disabled={busy} onPress={()=>void transition(r.id,"cancelled")} style={styles.action}><Text style={styles.actionText}>Cancelar</Text></Pressable>
        </> : null}
        {r.status === "confirmed" ? <Pressable disabled={busy} onPress={()=>void transition(r.id,"completed")} style={styles.action}><Text style={styles.actionText}>Concluir</Text></Pressable> : null}
      </View>
      <Text style={styles.muted}>Extensões de reserva ({extensions[r.id]?.items.length ?? 0})</Text>
      {(extensions[r.id]?.items ?? []).map(extension => <View key={extension.id} style={styles.item}>
        <Text style={styles.name}>Nova data de devolução: {new Date(extension.requested_end_at).toLocaleString("pt-MZ")}</Text>
        <Text style={styles.muted}>Estado: {({ pending: "Pendente", approved: "Aprovado", rejected: "Rejeitado" } as Record<string,string>)[extension.status] ?? extension.status}</Text>
        {extension.reason ? <Text style={styles.muted}>Motivo: {extension.reason}</Text> : null}
        {extension.decision_note ? <Text style={styles.muted}>Decisão: {extension.decision_note}</Text> : null}
        {extension.additional_amount !== null && extension.additional_amount !== undefined ? <Text style={styles.muted}>Valor adicional: {extension.additional_amount.toLocaleString("pt-MZ")}</Text> : null}
        {extension.status === "pending" && extensions[r.id]?.can_decide ? <View style={styles.row}>
          <Pressable disabled={busy} onPress={() => void decideReservationExtension(extension.id, "approve")} style={styles.action}><Text style={styles.actionText}>Aprovar</Text></Pressable>
          <Pressable disabled={busy} onPress={() => void decideReservationExtension(extension.id, "reject")} style={styles.action}><Text style={styles.actionText}>Rejeitar</Text></Pressable>
        </View> : null}
      </View>)}
      {r.status === "confirmed" && extensions[r.id]?.can_request ? <>
        <TextInput placeholder="Nova data/hora ISO com fuso (+02:00)" autoCapitalize="none" style={styles.input} value={extensionEnd[r.id] ?? ""} onChangeText={value => setExtensionEnd(current => ({ ...current, [r.id]: value }))}/>
        <TextInput placeholder="Motivo do pedido (opcional)" style={styles.input} value={extensionReason[r.id] ?? ""} onChangeText={value => setExtensionReason(current => ({ ...current, [r.id]: value }))}/>
        <Pressable disabled={busy || (extensions[r.id]?.items.some(item => item.status === "pending") ?? false)} onPress={() => void requestReservationExtension(r.id)} style={styles.action}>
          <Text style={styles.actionText}>{extensions[r.id]?.items.some(item => item.status === "pending") ? "Já existe um pedido pendente" : "Pedir extensão de reserva"}</Text>
        </Pressable>
      </> : null}
      {r.status === "confirmed" ? <>
        {templates.some(t => (t.rental_contract_template_versions ?? []).some(v => Boolean(v.published_at))) ? <>
          <Text style={styles.muted}>Modelo de contrato (opcional)</Text>
          {templates.flatMap(t => (t.rental_contract_template_versions ?? []).filter(v => Boolean(v.published_at)).map(v => ({...v, templateName:t.name}))).map(v => <Pressable key={v.id} onPress={()=>setTemplateByReservation(s=>({...s,[r.id]:v.id}))} style={[styles.action,templateByReservation[r.id]===v.id&&styles.selectedAction]}>
            <Text style={styles.actionText}>{templateByReservation[r.id]===v.id ? "✓ " : ""}{v.templateName} · v{v.version_number}{v.title ? " — "+v.title : ""}</Text>
          </Pressable>)}
          <Pressable onPress={()=>setTemplateByReservation(s=>{const next={...s};delete next[r.id];return next;})} style={styles.action}><Text style={styles.actionText}>Usar modelo padrão</Text></Pressable>
        </> : <Text style={styles.muted}>Sem modelos publicados. Será utilizado o documento padrão.</Text>}
        <Pressable disabled={busy} onPress={()=>void createAndIssueContract(r.id)} style={styles.button}>
          <Text style={styles.buttonText}>{busy ? "A preparar contrato…" : "Criar e emitir contrato"}</Text>
        </Pressable>
      </> : null}
    </View>)}
  </View>;
}

const styles = StyleSheet.create({
  card:{marginHorizontal:20,padding:22,borderRadius:18,backgroundColor:"#FFFFFF",gap:12,borderWidth:1,borderColor:"#E4E9EF"},
  heading:{color:"#142B45",fontSize:21,fontWeight:"700"},section:{color:"#142B45",fontWeight:"700",marginTop:8},
  item:{borderWidth:1,borderColor:"#E2E8EF",borderRadius:11,padding:12,gap:5},name:{color:"#142B45",fontWeight:"700"},muted:{color:"#718093",fontSize:12},
  input:{borderWidth:1,borderColor:"#DCE3EA",borderRadius:9,padding:12,color:"#142B45",backgroundColor:"#FFFFFF"},
  row:{flexDirection:"row",gap:8},button:{backgroundColor:"#142B45",padding:14,borderRadius:9,alignItems:"center"},buttonText:{color:"#FFFFFF",fontWeight:"700"},
  action:{borderWidth:1,borderColor:"#C5A46D",borderRadius:8,padding:10},selectedAction:{backgroundColor:"#F5EFE4",borderColor:"#142B45"},actionText:{color:"#142B45",fontWeight:"700",fontSize:12},
});
