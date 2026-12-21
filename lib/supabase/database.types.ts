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
        Row: { id: string; business_id: string; reservation_id: string; status: string; contract_number: string; snapshot: Json; issued_at: string | null; current_version: number | null; created_by: string; created_at: string; updated_at: string }
        Insert: { id?: string; business_id: string; reservation_id: string; status?: string; contract_number: string; snapshot: Json; issued_at?: string | null; current_version?: number | null; created_by: string; created_at?: string; updated_at?: string }
        Update: { status?: string; issued_at?: string | null; current_version?: number | null; updated_at?: string }
        Relationships: [
          { foreignKeyName: "rental_contracts_reservation_business_fkey"; columns: ["reservation_id","business_id"]; isOneToOne: false; referencedRelation: "reservations"; referencedColumns: ["id","business_id"] }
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
      create_rental_contract_template: { Args: { p_business_id: string; p_name: string; p_description?: string | null }; Returns: string }
      publish_rental_contract_template: { Args: { p_template_id: string; p_title: string; p_body: string }; Returns: string }
      create_rental_contract: { Args: { p_business_id: string; p_reservation_id: string }; Returns: string }
      issue_rental_contract: { Args: { p_contract_id: string }; Returns: string }
      decide_reservation_extension: { Args: { p_extension_id: string; p_decision: string; p_decision_note?: string | null }; Returns: string }
      update_pending_reservation: { Args: { p_business_id: string; p_reservation_id: string; p_vehicle_id: string; p_customer_id: string | null; p_start_at: string; p_end_at: string }; Returns: string }
      is_global_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      create_reservation: { Args: { p_business_id: string; p_vehicle_id: string; p_customer_id: string | null; p_start_at: string; p_end_at: string; p_notes?: string | null }; Returns: string }
      create_business: {
        Args: {
          p_business_type?: string
          p_legal_name?: string
          p_name: string
        }
        Returns: string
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
