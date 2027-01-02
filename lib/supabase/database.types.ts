export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[]

export type Database = {
  // Allows to automatically instantiate createClient with right options
  // instead of createClient<Database, { PostgrestVersion: 'XX' }>(URL, KEY)
  __InternalSupabase: {
    PostgrestVersion: "17.2"
  }
  public: {
    Tables: {
      business_expenses: {
        Row: { id:string; business_id:string; vehicle_id:string|null; category:string; description:string; amount:number; currency_code:string; expense_date:string; reference:string|null; created_by:string; created_at:string }
        Insert: { id?:string; business_id:string; vehicle_id?:string|null; category:string; description:string; amount:number; currency_code:string; expense_date:string; reference?:string|null; created_by:string; created_at?:string }
        Update: never
        Relationships: [{ foreignKeyName:"business_expenses_vehicle_business_fkey"; columns:["vehicle_id","business_id"]; isOneToOne:false; referencedRelation:"vehicles"; referencedColumns:["id","business_id"] }]
      }

      rental_platform_documents: {
        Row: { id:string; title:string; category:string; description:string; source_type:string; storage_path:string|null; media_type:string|null; file_size:number|null; content_text:string|null; status:string; created_by:string; created_at:string; updated_at:string }
        Insert: { id?:string; title:string; category:string; description?:string; source_type:string; storage_path?:string|null; media_type?:string|null; file_size?:number|null; content_text?:string|null; status?:string; created_by:string; created_at?:string; updated_at?:string }
        Update: { title?:string; category?:string; description?:string; source_type?:string; storage_path?:string|null; media_type?:string|null; file_size?:number|null; content_text?:string|null; status?:string; updated_at?:string }
        Relationships: []
      }

      rental_charges: {
        Row: {
          id: string
          business_id: string
          contract_id: string
          charge_type: string
          description: string
          amount: number
          currency_code: string
          due_at: string | null
          status: string
          created_by: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          business_id: string
          contract_id: string
          charge_type: string
          description: string
          amount: number
          currency_code: string
          due_at: string | null
          status: string
          created_by: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          business_id?: string
          contract_id?: string
          charge_type?: string
          description?: string
          amount?: number
          currency_code?: string
          due_at?: string | null
          status?: string
          created_by?: string
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      rental_business_payment_settings: {
        Row: { business_id:string; collection_mode:string; api_fee_payer:string; updated_by:string|null; created_at:string; updated_at:string }
        Insert: { business_id:string; collection_mode?:string; api_fee_payer?:string; updated_by?:string|null; created_at?:string; updated_at?:string }
        Update: { collection_mode?:string; api_fee_payer?:string; updated_by?:string|null; updated_at?:string }
        Relationships: []
      }
      rental_business_payment_channels: {
        Row: { id:string; business_id:string; channel_type:string; label:string; account_name:string; account_number:string; bank_name:string|null; branch_name:string|null; instructions:string; is_active:boolean; display_order:number; created_by:string; created_at:string; updated_at:string }
        Insert: { id?:string; business_id:string; channel_type:string; label:string; account_name:string; account_number:string; bank_name?:string|null; branch_name?:string|null; instructions?:string; is_active?:boolean; display_order?:number; created_by:string; created_at?:string; updated_at?:string }
        Update: { channel_type?:string; label?:string; account_name?:string; account_number?:string; bank_name?:string|null; branch_name?:string|null; instructions?:string; is_active?:boolean; display_order?:number; updated_at?:string }
        Relationships: []
      }
      rental_platform_payment_channels: {
        Row: { id:string; channel_type:string; label:string; account_name:string; account_number:string; bank_name:string|null; branch_name:string|null; instructions:string; is_active:boolean; display_order:number; created_by:string; created_at:string; updated_at:string }
        Insert: { id?:string; channel_type:string; label:string; account_name:string; account_number:string; bank_name?:string|null; branch_name?:string|null; instructions?:string; is_active?:boolean; display_order?:number; created_by:string; created_at?:string; updated_at?:string }
        Update: { channel_type?:string; label?:string; account_name?:string; account_number?:string; bank_name?:string|null; branch_name?:string|null; instructions?:string; is_active?:boolean; display_order?:number; updated_at?:string }
        Relationships: []
      }
      rental_payment_fee_policy_audit: {
        Row: { id:number; business_id:string; actor_user_id:string; old_collection_mode:string|null; new_collection_mode:string; old_api_fee_payer:string|null; new_api_fee_payer:string; changed_at:string }
        Insert: { id?:never; business_id:string; actor_user_id:string; old_collection_mode?:string|null; new_collection_mode:string; old_api_fee_payer?:string|null; new_api_fee_payer:string; changed_at?:string }
        Update: never
        Relationships: []
      }
      rental_financial_beneficiaries: {
        Row: { id:string; business_id:string; beneficiary_type:string; verification_status:string; verification_note:string|null; verified_by:string|null; verified_at:string|null; created_at:string; updated_at:string }
        Insert: { id?:string; business_id:string; beneficiary_type:string; verification_status?:string; verification_note?:string|null; verified_by?:string|null; verified_at?:string|null; created_at?:string; updated_at?:string }
        Update: { verification_status?:string; verification_note?:string|null; verified_by?:string|null; verified_at?:string|null; updated_at?:string }
        Relationships: []
      }
      rental_settlements: {
        Row: { id:string; business_id:string; beneficiary_id:string; distribution_id:string; amount:number; currency_code:string; status:string; execution_mode:string; idempotency_key:string; attempt_count:number; settled_at:string|null; last_failure_code:string|null; created_at:string; updated_at:string }
        Insert: { id?:string; business_id:string; beneficiary_id:string; distribution_id:string; amount:number; currency_code:string; status?:string; execution_mode?:string; idempotency_key:string; attempt_count?:number; settled_at?:string|null; last_failure_code?:string|null; created_at?:string; updated_at?:string }
        Update: { status?:string; attempt_count?:number; settled_at?:string|null; last_failure_code?:string|null; updated_at?:string }
        Relationships: [{ foreignKeyName:"rental_settlements_beneficiary_business_fkey"; columns:["beneficiary_id","business_id"]; isOneToOne:false; referencedRelation:"rental_financial_beneficiaries"; referencedColumns:["id","business_id"] }]
      }
      rental_payment_transactions: {
        Row: {
          id: string
          business_id: string
          charge_id: string
          method: string
          status: string
          amount: number
          currency_code: string
          provider_reference: string | null
          idempotency_key: string
          customer_access_link_id: string | null
          created_by: string | null
          confirmed_by: string | null
          confirmed_at: string | null
          rejection_reason: string | null
          provider_payload: Json
          payment_route:string
          api_fee_rate_bps:number
          api_fee_amount:number
          api_fee_payer:string|null
          tenant_total_amount:number|null
          lessor_net_amount:number|null
          payment_channel_id:string|null
          fee_policy_snapshot:Json
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          business_id: string
          charge_id: string
          method: string
          status: string
          amount: number
          currency_code: string
          provider_reference: string | null
          idempotency_key: string
          customer_access_link_id: string | null
          created_by: string | null
          confirmed_by: string | null
          confirmed_at: string | null
          rejection_reason: string | null
          provider_payload: Json
          payment_route?:string
          api_fee_rate_bps?:number
          api_fee_amount?:number
          api_fee_payer?:string|null
          tenant_total_amount?:number|null
          lessor_net_amount?:number|null
          payment_channel_id?:string|null
          fee_policy_snapshot?:Json
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          business_id?: string
          charge_id?: string
          method?: string
          status?: string
          amount?: number
          currency_code?: string
          provider_reference?: string | null
          idempotency_key?: string
          customer_access_link_id?: string | null
          created_by?: string | null
          confirmed_by?: string | null
          confirmed_at?: string | null
          rejection_reason?: string | null
          provider_payload?: Json
          payment_route?:string
          api_fee_rate_bps?:number
          api_fee_amount?:number
          api_fee_payer?:string|null
          tenant_total_amount?:number|null
          lessor_net_amount?:number|null
          payment_channel_id?:string|null
          fee_policy_snapshot?:Json
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      rental_payment_proofs: {
        Row: {
          id: string
          business_id: string
          payment_transaction_id: string
          storage_bucket: string
          storage_path: string
          media_type: string
          file_size_bytes: number
          sha256: string
          uploaded_by_access_link_id: string
          uploaded_at: string
        }
        Insert: {
          id?: string
          business_id: string
          payment_transaction_id: string
          storage_bucket?: string
          storage_path: string
          media_type: string
          file_size_bytes: number
          sha256: string
          uploaded_by_access_link_id: string
          uploaded_at?: string
        }
        Update: {
          id?: string
          business_id?: string
          payment_transaction_id?: string
          storage_bucket?: string
          storage_path?: string
          media_type?: string
          file_size_bytes?: number
          sha256?: string
          uploaded_by_access_link_id?: string
          uploaded_at?: string
        }
        Relationships: []
      }
      rental_platform_distribution_rules: {
        Row: { id:string; currency_code:string; lessor_share_bps:number; platform_share_bps:number; valid_from:string; valid_until:string|null; created_by:string; created_at:string }
        Insert: { id?:string; currency_code:string; lessor_share_bps:number; platform_share_bps:number; valid_from:string; valid_until?:string|null; created_by:string; created_at?:string }
        Update: never
        Relationships: []
      }
      rental_distribution_rules: {
        Row: { id:string; business_id:string; currency_code:string; lessor_share_bps:number; platform_share_bps:number; valid_from:string; valid_until:string|null; created_by:string; created_at:string }
        Insert: { id?:string; business_id:string; currency_code:string; lessor_share_bps:number; platform_share_bps:number; valid_from:string; valid_until:string|null; created_by:string; created_at?:string }
        Update: { id?:string; business_id?:string; currency_code?:string; lessor_share_bps?:number; platform_share_bps?:number; valid_from?:string; valid_until?:string|null; created_by?:string; created_at?:string }
        Relationships: []
      }
      rental_payment_distributions: {
        Row: {
          id: string
          business_id: string
          charge_id: string
          payment_transaction_id: string
          rule_id: string | null
          platform_rule_id: string | null
          beneficiary_type: "lessor" | "platform" | "platform_api_fee"
          amount: number
          currency_code: string
          calculated_at: string
        }
        Insert: {
          id?: string
          business_id: string
          charge_id: string
          payment_transaction_id: string
          rule_id: string | null
          platform_rule_id: string | null
          beneficiary_type: string
          amount: number
          currency_code: string
          calculated_at?: string
        }
        Update: {
          id?: string
          business_id?: string
          charge_id?: string
          payment_transaction_id?: string
          rule_id?: string | null
          platform_rule_id?: string | null
          beneficiary_type?: string
          amount?: number
          currency_code?: string
          calculated_at?: string
        }
        Relationships: []
      }
      audit_events: {
        Row: {
          action: string
          actor_user_id: string | null
          after_data: Json | null
          before_data: Json | null
          business_id: string
          entity_id: string | null
          entity_type: string
          id: number
          metadata: NonNullable<Json>
          occurred_at: string
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_user_id?: string | null
          after_data?: Json | null
          before_data?: Json | null
          business_id: string
          entity_id?: string | null
          entity_type: string
          id?: never
          metadata?: NonNullable<Json>
          occurred_at?: string
        }
        Update: {
          action?: string
          actor_user_id?: string | null
          after_data?: Json | null
          before_data?: Json | null
          business_id?: string
          entity_id?: string | null
          entity_type?: string
          id?: never
          metadata?: NonNullable<Json>
          occurred_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "audit_events_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_memberships: {
        Row: {
          business_id: string
          created_at: string
          id: string
          invited_by: string | null
          joined_at: string | null
          role: string
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          id?: string
          invited_by?: string | null
          joined_at?: string | null
          role: string
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          business_id?: string
          created_at?: string
          id?: string
          invited_by?: string | null
          joined_at?: string | null
          role?: string
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_memberships_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      business_settings: {
        Row: {
          business_id: string
          created_at: string
          currency_code: string
          locale: string
          settings: NonNullable<Json>
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          business_id: string
          created_at?: string
          currency_code?: string
          locale?: string
          settings?: NonNullable<Json>
          timezone?: string
          updated_at?: string
        }
        Update: {
          business_id?: string
          created_at?: string
          currency_code?: string
          locale?: string
          settings?: NonNullable<Json>
          timezone?: string
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "business_settings_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: true
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          },
        ]
      }
      businesses: {
        Row: {
          archived_at: string | null
          business_type: string
          country_code: string
          created_at: string
          created_by: string
          currency_code: string
          id: string
          legal_name: string | null
          name: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          archived_at?: string | null
          business_type?: string
          country_code?: string
          created_at?: string
          created_by: string
          currency_code?: string
          id?: string
          legal_name?: string | null
          name: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          archived_at?: string | null
          business_type?: string
          country_code?: string
          created_at?: string
          created_by?: string
          currency_code?: string
          id?: string
          legal_name?: string | null
          name?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      customers: {
        Row: { id: string; business_id: string; full_name: string; phone: string | null; email: string | null; document_type: string | null; document_number: string | null; notes: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; business_id: string; full_name: string; phone?: string | null; email?: string | null; document_type?: string | null; document_number?: string | null; notes?: string | null; created_at?: string; updated_at?: string }
        Update: { id?: string; business_id?: string; full_name?: string; phone?: string | null; email?: string | null; document_type?: string | null; document_number?: string | null; notes?: string | null; updated_at?: string }
        Relationships: [
          { foreignKeyName: "customers_business_id_fkey"; columns: ["business_id"]; isOneToOne: false; referencedRelation: "businesses"; referencedColumns: ["id"] }
        ]
      }
      vehicles: {
        Row: { id: string; business_id: string; registration_number: string; make: string; model: string; manufacture_year: number | null; color: string | null; transmission: string; fuel_type: string; seats: number | null; daily_rate: number | null; status: string; notes: string | null; created_at: string; updated_at: string }
        Insert: { id?: string; business_id: string; registration_number: string; make: string; model: string; manufacture_year?: number | null; color?: string | null; transmission?: string; fuel_type?: string; seats?: number | null; daily_rate?: number | null; status?: string; notes?: string | null; created_at?: string; updated_at?: string }
        Update: { id?: string; business_id?: string; registration_number?: string; make?: string; model?: string; manufacture_year?: number | null; color?: string | null; transmission?: string; fuel_type?: string; seats?: number | null; daily_rate?: number | null; status?: string; notes?: string | null; updated_at?: string }
        Relationships: [
          { foreignKeyName: "vehicles_business_id_fkey"; columns: ["business_id"]; isOneToOne: false; referencedRelation: "businesses"; referencedColumns: ["id"] }
        ]
      }
      reservations: {
        Row: { id: string; business_id: string; vehicle_id: string; customer_id: string | null; start_at: string; end_at: string; status: string; daily_rate_snapshot: number; billable_days: number; total_amount: number; currency_code: string; notes: string | null; created_by: string; created_at: string; updated_at: string }
        Insert: { id?: string; business_id: string; vehicle_id: string; customer_id?: string | null; start_at: string; end_at: string; status?: string; daily_rate_snapshot: number; billable_days: number; total_amount: number; currency_code?: string; notes?: string | null; created_by: string; created_at?: string; updated_at?: string }
        Update: { status?: string; updated_at?: string }
        Relationships: [
          { foreignKeyName: "reservations_vehicle_business_fkey"; columns: ["vehicle_id", "business_id"]; isOneToOne: false; referencedRelation: "vehicles"; referencedColumns: ["id", "business_id"] },
          { foreignKeyName: "reservations_customer_business_fkey"; columns: ["customer_id", "business_id"]; isOneToOne: false; referencedRelation: "customers"; referencedColumns: ["id", "business_id"] },
          { foreignKeyName: "reservations_business_id_fkey"; columns: ["business_id"]; isOneToOne: false; referencedRelation: "businesses"; referencedColumns: ["id"] }
        ]
      }
      vehicle_documents: {
        Row: { id: string; business_id: string; vehicle_id: string; document_type: string; original_filename: string; object_path: string; mime_type: string; size_bytes: number; expires_at: string | null; uploaded_by: string; created_at: string; updated_at: string }
        Insert: { id?: string; business_id: string; vehicle_id: string; document_type: string; original_filename: string; object_path: string; mime_type: string; size_bytes: number; expires_at?: string | null; uploaded_by: string; created_at?: string; updated_at?: string }
        Update: { document_type?: string; original_filename?: string; object_path?: string; mime_type?: string; size_bytes?: number; expires_at?: string | null; updated_at?: string }
        Relationships: [
          { foreignKeyName: "vehicle_documents_vehicle_business_fkey"; columns: ["vehicle_id", "business_id"]; isOneToOne: false; referencedRelation: "vehicles"; referencedColumns: ["id", "business_id"] }
        ]
      }
      reservation_extensions: {
        Row: { id: string; business_id: string; reservation_id: string; requested_end_at: string; reason: string | null; status: string; requested_by: string; decided_by: string | null; decision_note: string | null; decided_at: string | null; additional_days: number | null; additional_amount: number | null; created_at: string; updated_at: string }
        Insert: { id?: string; business_id: string; reservation_id: string; requested_end_at: string; reason?: string | null; status?: string; requested_by: string; decided_by?: string | null; decision_note?: string | null; decided_at?: string | null; additional_days?: number | null; additional_amount?: number | null; created_at?: string; updated_at?: string }
        Update: { status?: string; decided_by?: string | null; decision_note?: string | null; decided_at?: string | null; additional_days?: number | null; additional_amount?: number | null; updated_at?: string }
        Relationships: [
          { foreignKeyName: "reservation_extensions_reservation_business_fkey"; columns: ["reservation_id", "business_id"]; isOneToOne: false; referencedRelation: "reservations"; referencedColumns: ["id", "business_id"] }
        ]
      }
      rental_contracts: {
        Row: { id: string; business_id: string; reservation_id: string; status: string; contract_number: string; snapshot: Json; issued_at: string | null; current_version: number | null; template_version_id: string | null; document_title: string | null; document_body: string | null; document_hash: string | null; created_by: string; created_at: string; updated_at: string }
        Insert: { id?: string; business_id: string; reservation_id: string; status?: string; contract_number: string; snapshot: Json; issued_at?: string | null; current_version?: number | null; template_version_id?: string | null; document_title?: string | null; document_body?: string | null; document_hash?: string | null; created_by: string; created_at?: string; updated_at?: string }
        Update: { status?: string; issued_at?: string | null; current_version?: number | null; template_version_id?: string | null; document_title?: string | null; document_body?: string | null; document_hash?: string | null; updated_at?: string }
        Relationships: [
          { foreignKeyName: "rental_contracts_reservation_business_fkey"; columns: ["reservation_id","business_id"]; isOneToOne: false; referencedRelation: "reservations"; referencedColumns: ["id","business_id"] },
          { foreignKeyName: "rental_contracts_template_version_id_fkey"; columns: ["template_version_id"]; isOneToOne: false; referencedRelation: "rental_contract_template_versions"; referencedColumns: ["id"] }
        ]
      }
      rental_contract_versions: {
        Row: { id: string; business_id: string; contract_id: string; version_number: number; content: Json; content_hash: string; issued_by: string; issued_at: string }
        Insert: { id?: string; business_id: string; contract_id: string; version_number: number; content: Json; content_hash: string; issued_by: string; issued_at?: string }
        Update: never
        Relationships: [
          { foreignKeyName: "rental_contract_versions_contract_business_fkey"; columns: ["contract_id","business_id"]; isOneToOne: false; referencedRelation: "rental_contracts"; referencedColumns: ["id","business_id"] }
        ]
      }
      rental_contract_templates: {
        Row: {
          id: string
          business_id: string
          name: string
          description: string | null
          status: string
          current_version: number | null
          created_by: string
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          business_id: string
          name: string
          description?: string | null
          status?: string
          current_version?: number | null
          created_by: string
          created_at?: string
          updated_at?: string
        }
        Update: {
          name?: string
          description?: string | null
          status?: string
          current_version?: number | null
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "rental_contract_templates_business_id_fkey"
            columns: ["business_id"]
            isOneToOne: false
            referencedRelation: "businesses"
            referencedColumns: ["id"]
          }
        ]
      }
      rental_contract_template_versions: {
        Row: {
          id: string
          business_id: string
          template_id: string
          version_number: number
          title: string
          body: string
          content_hash: string
          published_by: string
          published_at: string
        }
        Insert: {
          id?: string
          business_id: string
          template_id: string
          version_number: number
          title: string
          body: string
          content_hash: string
          published_by: string
          published_at?: string
        }
        Update: never
        Relationships: [
          {
            foreignKeyName: "rental_contract_template_versions_template_business_fkey"
            columns: ["template_id", "business_id"]
            isOneToOne: false
            referencedRelation: "rental_contract_templates"
            referencedColumns: ["id", "business_id"]
          }
        ]
      }

      rental_vehicle_inspections: { Row: { id:string; business_id:string; contract_id:string; inspection_type:string; status:string; odometer_km:number; fuel_percent:number; checklist:Json; notes:string|null; recorded_by:string; recorded_at:string; review_requested_at:string|null; review_deadline:string|null; review_reason:string|null; finalized_at:string|null; finalized_by:string|null; created_at:string }; Insert: { id?:string; business_id:string; contract_id:string; inspection_type:string; status?:string; odometer_km:number; fuel_percent:number; checklist:Json; notes?:string|null; recorded_by:string; recorded_at?:string; review_requested_at?:string|null; review_deadline?:string|null; review_reason?:string|null; finalized_at?:string|null; finalized_by?:string|null; created_at?:string }; Update: { status?:string; review_requested_at?:string|null; review_deadline?:string|null; review_reason?:string|null; finalized_at?:string|null; finalized_by?:string|null }; Relationships: [{ foreignKeyName:"rental_vehicle_inspections_contract_business_fkey"; columns:["contract_id","business_id"]; isOneToOne:false; referencedRelation:"rental_contracts"; referencedColumns:["id","business_id"] }] }
      rental_inspection_revisions: { Row: { id:string; business_id:string; inspection_id:string; revision_number:number; odometer_km:number; fuel_percent:number; checklist:Json; notes:string|null; revision_reason:string; changed_by:string; changed_at:string }; Insert: { id?:string; business_id:string; inspection_id:string; revision_number:number; odometer_km:number; fuel_percent:number; checklist:Json; notes?:string|null; revision_reason:string; changed_by:string; changed_at?:string }; Update: never; Relationships: [{ foreignKeyName:"rental_inspection_revisions_inspection_business_fkey"; columns:["inspection_id","business_id"]; isOneToOne:false; referencedRelation:"rental_vehicle_inspections"; referencedColumns:["id","business_id"] }] }
      rental_inspection_reviews: { Row: { id:string; business_id:string; inspection_id:string; requested_by_customer_id:string; reason:string; requested_at:string; deadline_at:string; resolution:string|null; resolved_at:string|null; resolved_by:string|null; status:string }; Insert: { id?:string; business_id:string; inspection_id:string; requested_by_customer_id:string; reason:string; requested_at?:string; deadline_at:string; resolution?:string|null; resolved_at?:string|null; resolved_by?:string|null; status?:string }; Update: { resolution?:string|null; resolved_at?:string|null; resolved_by?:string|null; status?:string }; Relationships: [{ foreignKeyName:"rental_inspection_reviews_inspection_business_fkey"; columns:["inspection_id","business_id"]; isOneToOne:false; referencedRelation:"rental_vehicle_inspections"; referencedColumns:["id","business_id"] }] }
      rental_inspection_evidence: { Row: { id:string; business_id:string; inspection_id:string; storage_bucket:string; storage_path:string; media_type:string; file_size_bytes:number; sha256:string|null; caption:string|null; uploaded_by:string; uploaded_at:string }; Insert: { id?:string; business_id:string; inspection_id:string; storage_bucket?:string; storage_path:string; media_type:string; file_size_bytes:number; sha256?:string|null; caption?:string|null; uploaded_by:string; uploaded_at?:string }; Update: never; Relationships: [{ foreignKeyName:"rental_inspection_evidence_inspection_business_fkey"; columns:["inspection_id","business_id"]; isOneToOne:false; referencedRelation:"rental_vehicle_inspections"; referencedColumns:["id","business_id"] }] }
      rental_customer_access_links: { Row: { id:string; business_id:string; contract_id:string; customer_id:string; token_hash:string; expires_at:string; revoked_at:string|null; last_used_at:string|null; created_by:string; created_at:string }; Insert: { id?:string; business_id:string; contract_id:string; customer_id:string; token_hash:string; expires_at:string; revoked_at?:string|null; last_used_at?:string|null; created_by:string; created_at?:string }; Update: { revoked_at?:string|null; last_used_at?:string|null }; Relationships: [{ foreignKeyName:"rental_customer_access_contract_business_fkey"; columns:["contract_id","business_id"]; isOneToOne:false; referencedRelation:"rental_contracts"; referencedColumns:["id","business_id"] }] }
      rental_contract_protection: { Row: { id:string; business_id:string; contract_id:string; required:boolean; amount:number|null; currency_code:string; terms:string|null; customer_acknowledged_at:string|null; disposition:string; disposition_amount:number|null; disposition_note:string|null; created_by:string; updated_at:string }; Insert: { id?:string; business_id:string; contract_id:string; required?:boolean; amount?:number|null; currency_code?:string; terms?:string|null; customer_acknowledged_at?:string|null; disposition?:string; disposition_amount?:number|null; disposition_note?:string|null; created_by:string; updated_at?:string }; Update: { required?:boolean; amount?:number|null; terms?:string|null; disposition?:string; disposition_amount?:number|null; disposition_note?:string; updated_at?:string }; Relationships: [{ foreignKeyName:"rental_contract_protection_contract_business_fkey"; columns:["contract_id","business_id"]; isOneToOne:true; referencedRelation:"rental_contracts"; referencedColumns:["id","business_id"] }] }
      rental_incidents: { Row: { id:string; business_id:string; contract_id:string; inspection_id:string|null; category:string; severity:string; status:string; title:string; description:string; occurred_at:string; reported_by:string; resolution:string|null; resolved_at:string|null; resolved_by:string|null; created_at:string; updated_at:string }; Insert: { id?:string; business_id:string; contract_id:string; inspection_id?:string|null; category:string; severity?:string; status?:string; title:string; description:string; occurred_at:string; reported_by:string; resolution?:string|null; resolved_at?:string|null; resolved_by?:string|null; created_at?:string; updated_at?:string }; Update: { status?:string; resolution?:string|null; resolved_at?:string|null; resolved_by?:string|null; updated_at?:string }; Relationships: [{ foreignKeyName:"rental_incidents_contract_business_fkey"; columns:["contract_id","business_id"]; isOneToOne:false; referencedRelation:"rental_contracts"; referencedColumns:["id","business_id"] }] }
      profiles: {
        Row: {
          avatar_path: string | null
          created_at: string
          full_name: string | null
          id: string
          phone: string | null
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          created_at?: string
          full_name?: string | null
          id: string
          phone?: string | null
          updated_at?: string
        }
        Update: {
          avatar_path?: string | null
          created_at?: string
          full_name?: string | null
          id?: string
          phone?: string | null
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      post_rental_payment_to_ledger: { Args: { p_payment_id: string }; Returns: Json }
      simulate_rental_settlement_attempt: { Args: { p_settlement_id: string; p_outcome: string; p_failure_code?: string | null }; Returns: Json }
      reconcile_rental_settlement: { Args: { p_settlement_id: string; p_observed_amount: number; p_external_reference?: string | null; p_notes?: string | null; p_idempotency_key: string }; Returns: Json }
      record_rental_settlement_reversal: { Args: { p_settlement_id: string; p_amount: number; p_reason: string; p_idempotency_key: string }; Returns: Json }
      verify_rental_financial_beneficiary: { Args: { p_beneficiary_id: string; p_status: string; p_note?: string | null }; Returns: string }
      get_rental_accounting_workspace: { Args: { p_business_id: string }; Returns: Json }
      create_business_expense: { Args: { p_business_id:string; p_vehicle_id:string|null; p_category:string; p_description:string; p_amount:number; p_expense_date:string; p_reference?:string|null }; Returns:string }
      create_rental_charge: { Args: { p_business_id: string; p_contract_id: string; p_charge_type: string; p_description: string; p_amount: number; p_due_at?: string | null }; Returns: string }
      review_rental_payment: { Args: { p_payment_id: string; p_status: string; p_rejection_reason?: string | null }; Returns: string }
      create_rental_distribution_rule: { Args: { p_business_id: string; p_currency_code: string; p_lessor_share_bps: number; p_platform_share_bps: number; p_valid_from: string; p_valid_until?: string | null }; Returns: string }
      create_platform_distribution_rule: { Args: { p_currency_code: string; p_lessor_share_bps: number; p_platform_share_bps: number; p_valid_from: string; p_valid_until?: string | null }; Returns: string }
      calculate_rental_payment_distribution: { Args: { p_payment_id: string }; Returns: Json }
      get_rental_customer_payments: { Args: { p_token: string }; Returns: Json }
      register_rental_customer_payment_proof: { Args: { p_token: string; p_charge_id: string; p_payment_id: string; p_amount: number; p_reference: string; p_storage_path: string; p_media_type: string; p_size: number; p_sha256: string }; Returns: string }
      register_rental_customer_payment_proof_with_channel: { Args: { p_token:string; p_charge_id:string; p_payment_id:string; p_amount:number; p_reference:string; p_storage_path:string; p_media_type:string; p_size:number; p_sha256:string; p_payment_channel_id:string }; Returns:string }

      record_rental_vehicle_inspection: { Args: { p_contract_id:string; p_type:string; p_odometer:number; p_fuel:number; p_checklist:Json; p_notes?:string|null }; Returns:string }
      create_rental_customer_access_link: { Args: { p_contract_id:string; p_token_hash:string; p_expires_at:string }; Returns:string }
      revoke_rental_customer_access_links: { Args: { p_contract_id:string }; Returns:number }
      get_rental_customer_portal: { Args: { p_token:string }; Returns:Json }
      get_rental_customer_evidence_path: { Args: { p_token:string; p_evidence_id:string }; Returns:Json }
      get_rental_customer_evidence_upload_context: { Args: { p_token:string; p_inspection_id:string }; Returns:Json }
      register_rental_customer_inspection_evidence: { Args: { p_token:string; p_inspection_id:string; p_storage_path:string; p_media_type:string; p_size:number; p_sha256:string; p_caption?:string|null }; Returns:string }
      request_rental_inspection_review: { Args: { p_inspection_id:string; p_token:string; p_reason:string }; Returns:string }
      finalize_rental_inspection_review: { Args: { p_inspection_id:string; p_odometer:number; p_fuel:number; p_checklist:Json; p_notes?:string|null; p_resolution:string }; Returns:string|null }
      create_rental_incident: { Args: { p_contract_id:string; p_inspection_id:string|null; p_category:string; p_severity:string; p_title:string; p_description:string; p_occurred_at:string }; Returns:string }
      update_rental_incident_status: { Args: { p_incident_id:string; p_status:string; p_resolution?:string|null }; Returns:string }
      save_rental_contract_protection: { Args: { p_contract_id:string; p_required:boolean; p_amount:number|null; p_terms:string|null }; Returns:string }
      register_rental_inspection_evidence: { Args: { p_inspection_id:string; p_storage_path:string; p_media_type:string; p_size:number; p_sha256:string|null; p_caption:string|null }; Returns:string }
      issue_rental_contract_from_template: { Args: { p_contract_id:string; p_template_version_id:string }; Returns:string }
      issue_rental_contract_certificate: { Args: { p_contract_id:string }; Returns:string }
      revoke_rental_contract_certificate: { Args: { p_contract_id:string }; Returns:boolean }
      verify_rental_contract_certificate: { Args: { p_token:string }; Returns:Json }
      verify_rental_contract_certificate_rate_limited: { Args: { p_token:string; p_ip_hash:string }; Returns:Json }

      create_rental_contract_template: { Args: { p_business_id: string | null; p_name: string; p_description?: string | null }; Returns: string }
      publish_rental_contract_template: { Args: { p_template_id: string; p_title: string; p_body: string }; Returns: string }
      create_rental_contract: { Args: { p_business_id: string; p_reservation_id: string }; Returns: string }
      issue_rental_contract: { Args: { p_contract_id: string }; Returns: string }
      decide_reservation_extension: { Args: { p_extension_id: string; p_decision: string; p_decision_note?: string | null }; Returns: string }
      update_pending_reservation: { Args: { p_business_id: string; p_reservation_id: string; p_vehicle_id: string; p_customer_id: string | null; p_start_at: string; p_end_at: string }; Returns: string }
      is_global_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      list_business_licenses: { Args: Record<PropertyKey, never>; Returns: Array<{ id:string; business_id:string; business_name:string; business_type:string; plan_code:string; status:string; valid_from:string; valid_until:string|null; internal_notes:string|null; assigned_by:string; created_at:string; updated_at:string }> }
      assign_business_license: { Args: { p_business_id:string; p_plan_code:string; p_status:string; p_valid_from:string; p_valid_until:string|null; p_internal_notes:string|null }; Returns: string }
      list_platform_configuration_audit: { Args: { p_limit?: number }; Returns: Array<{ id: number; actor_user_id: string; action: string; entity_type: string; entity_id: string; before_data: Json | null; after_data: Json | null; occurred_at: string }> }
      create_reservation: { Args: { p_business_id: string; p_vehicle_id: string; p_customer_id: string | null; p_start_at: string; p_end_at: string; p_notes?: string | null }; Returns: string }
      create_business: {
        Args: {
          p_business_type?: string
          p_legal_name?: string
          p_name: string
        }
        Returns: string
      }
      manage_business_member: {
        Args: {
          p_business_id: string
          p_user_id: string
          p_role?: string | null
          p_status?: string | null
        }
        Returns: undefined
      }
      update_business_settings: {
        Args: {
          p_business_id: string
          p_name: string
          p_legal_name: string | null
          p_business_type: string
          p_country_code: string
          p_currency_code: string
          p_timezone: string
        }
        Returns: Database["public"]["Tables"]["businesses"]["Row"]
      }
    }
    Enums: {
      [_ in never]: never
    }
    CompositeTypes: {
      [_ in never]: never
    }
  }
}

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">]

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] &
        DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] &
        DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R
      }
      ? R
      : never
    : never

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I
      }
      ? I
      : never
    : never

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U
      }
      ? U
      : never
    : never

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {},
  },
} as const
