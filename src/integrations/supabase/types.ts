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
    PostgrestVersion: "14.5"
  }
  public: {
    Tables: {
      accounts_receivable: {
        Row: {
          apr: number
          ar_number: string
          buyer_name: string
          buyer_wallet: string | null
          created_at: string
          current_stage: Database["public"]["Enums"]["ar_stage"]
          due_date: string
          financing_amount: number
          id: string
          invoice_amount: number
          merchant_id: string
          risk_score: number
          updated_at: string
        }
        Insert: {
          apr?: number
          ar_number: string
          buyer_name: string
          buyer_wallet?: string | null
          created_at?: string
          current_stage?: Database["public"]["Enums"]["ar_stage"]
          due_date: string
          financing_amount: number
          id?: string
          invoice_amount: number
          merchant_id: string
          risk_score?: number
          updated_at?: string
        }
        Update: {
          apr?: number
          ar_number?: string
          buyer_name?: string
          buyer_wallet?: string | null
          created_at?: string
          current_stage?: Database["public"]["Enums"]["ar_stage"]
          due_date?: string
          financing_amount?: number
          id?: string
          invoice_amount?: number
          merchant_id?: string
          risk_score?: number
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "accounts_receivable_merchant_id_fkey"
            columns: ["merchant_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      app_users: {
        Row: {
          company_name: string
          created_at: string
          email: string
          id: string
          role: string
          wallet_address: string | null
        }
        Insert: {
          company_name: string
          created_at?: string
          email: string
          id?: string
          role: string
          wallet_address?: string | null
        }
        Update: {
          company_name?: string
          created_at?: string
          email?: string
          id?: string
          role?: string
          wallet_address?: string | null
        }
        Relationships: []
      }
      buyer_confirmations: {
        Row: {
          ar_id: string
          buyer_name: string
          confirmation_status: string
          confirmed_amount: number | null
          confirmed_at: string | null
          confirmed_due_date: string | null
          created_at: string
          dispute_status: string
          id: string
          repayment_acknowledged: boolean
        }
        Insert: {
          ar_id: string
          buyer_name: string
          confirmation_status?: string
          confirmed_amount?: number | null
          confirmed_at?: string | null
          confirmed_due_date?: string | null
          created_at?: string
          dispute_status?: string
          id?: string
          repayment_acknowledged?: boolean
        }
        Update: {
          ar_id?: string
          buyer_name?: string
          confirmation_status?: string
          confirmed_amount?: number | null
          confirmed_at?: string | null
          confirmed_due_date?: string | null
          created_at?: string
          dispute_status?: string
          id?: string
          repayment_acknowledged?: boolean
        }
        Relationships: []
      }
      escrows: {
        Row: {
          ar_id: string
          buyer_funded_amount: number
          buyer_funded_at: string | null
          created_at: string
          escrow_number: string
          escrow_status: string
          financed_amount: number
          id: string
          maturity_date: string | null
          network: string
          released_at: string | null
          shared_with_buyer_at: string | null
          stablecoin: string
          wallet_address: string
        }
        Insert: {
          ar_id: string
          buyer_funded_amount?: number
          buyer_funded_at?: string | null
          created_at?: string
          escrow_number: string
          escrow_status?: string
          financed_amount?: number
          id?: string
          maturity_date?: string | null
          network?: string
          released_at?: string | null
          shared_with_buyer_at?: string | null
          stablecoin?: string
          wallet_address: string
        }
        Update: {
          ar_id?: string
          buyer_funded_amount?: number
          buyer_funded_at?: string | null
          created_at?: string
          escrow_number?: string
          escrow_status?: string
          financed_amount?: number
          id?: string
          maturity_date?: string | null
          network?: string
          released_at?: string | null
          shared_with_buyer_at?: string | null
          stablecoin?: string
          wallet_address?: string
        }
        Relationships: [
          {
            foreignKeyName: "escrows_ar_id_fkey"
            columns: ["ar_id"]
            isOneToOne: false
            referencedRelation: "accounts_receivable"
            referencedColumns: ["id"]
          },
        ]
      }
      financing_positions: {
        Row: {
          apr: number
          ar_id: string
          closed_at: string | null
          financier_id: string
          financing_status: string
          id: string
          position_number: string
          principal_amount: number
          sent_at: string
        }
        Insert: {
          apr: number
          ar_id: string
          closed_at?: string | null
          financier_id: string
          financing_status?: string
          id?: string
          position_number: string
          principal_amount: number
          sent_at?: string
        }
        Update: {
          apr?: number
          ar_id?: string
          closed_at?: string | null
          financier_id?: string
          financing_status?: string
          id?: string
          position_number?: string
          principal_amount?: number
          sent_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "financing_positions_ar_id_fkey"
            columns: ["ar_id"]
            isOneToOne: false
            referencedRelation: "accounts_receivable"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "financing_positions_financier_id_fkey"
            columns: ["financier_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
      receivable_assignments: {
        Row: {
          ar_id: string
          assigned_at: string | null
          assignment_status: string
          assignment_type: string
          buyer_acknowledged: boolean
          created_at: string
          id: string
          notice_sent: boolean
          repayment_rights_status: string
        }
        Insert: {
          ar_id: string
          assigned_at?: string | null
          assignment_status?: string
          assignment_type?: string
          buyer_acknowledged?: boolean
          created_at?: string
          id?: string
          notice_sent?: boolean
          repayment_rights_status?: string
        }
        Update: {
          ar_id?: string
          assigned_at?: string | null
          assignment_status?: string
          assignment_type?: string
          buyer_acknowledged?: boolean
          created_at?: string
          id?: string
          notice_sent?: boolean
          repayment_rights_status?: string
        }
        Relationships: []
      }
      settlement_config: {
        Row: {
          ar_id: string
          assignment_status: string
          buyer_acknowledged_at: string | null
          buyer_dispute_reason: string | null
          buyer_email: string | null
          buyer_payment_instruction: string | null
          created_at: string
          due_date: string | null
          id: string
          notice_of_assignment: string | null
          notice_sent_at: string | null
          repayment_account: string | null
          repayment_status: string
          routing_rules: string | null
          settlement_method: Database["public"]["Enums"]["settlement_method"]
          settlement_status: string
          settlement_wallet: string | null
          updated_at: string
        }
        Insert: {
          ar_id: string
          assignment_status?: string
          buyer_acknowledged_at?: string | null
          buyer_dispute_reason?: string | null
          buyer_email?: string | null
          buyer_payment_instruction?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          notice_of_assignment?: string | null
          notice_sent_at?: string | null
          repayment_account?: string | null
          repayment_status?: string
          routing_rules?: string | null
          settlement_method: Database["public"]["Enums"]["settlement_method"]
          settlement_status?: string
          settlement_wallet?: string | null
          updated_at?: string
        }
        Update: {
          ar_id?: string
          assignment_status?: string
          buyer_acknowledged_at?: string | null
          buyer_dispute_reason?: string | null
          buyer_email?: string | null
          buyer_payment_instruction?: string | null
          created_at?: string
          due_date?: string | null
          id?: string
          notice_of_assignment?: string | null
          notice_sent_at?: string | null
          repayment_account?: string | null
          repayment_status?: string
          routing_rules?: string | null
          settlement_method?: Database["public"]["Enums"]["settlement_method"]
          settlement_status?: string
          settlement_wallet?: string | null
          updated_at?: string
        }
        Relationships: []
      }
      stage_events: {
        Row: {
          actor_role: string | null
          ar_id: string
          created_at: string
          from_stage: Database["public"]["Enums"]["ar_stage"] | null
          id: string
          note: string | null
          to_stage: Database["public"]["Enums"]["ar_stage"]
        }
        Insert: {
          actor_role?: string | null
          ar_id: string
          created_at?: string
          from_stage?: Database["public"]["Enums"]["ar_stage"] | null
          id?: string
          note?: string | null
          to_stage: Database["public"]["Enums"]["ar_stage"]
        }
        Update: {
          actor_role?: string | null
          ar_id?: string
          created_at?: string
          from_stage?: Database["public"]["Enums"]["ar_stage"] | null
          id?: string
          note?: string | null
          to_stage?: Database["public"]["Enums"]["ar_stage"]
        }
        Relationships: [
          {
            foreignKeyName: "stage_events_ar_id_fkey"
            columns: ["ar_id"]
            isOneToOne: false
            referencedRelation: "accounts_receivable"
            referencedColumns: ["id"]
          },
        ]
      }
      transactions: {
        Row: {
          amount: number
          ar_id: string | null
          block_number: string | null
          created_at: string
          escrow_id: string | null
          from_address: string | null
          id: string
          network: string | null
          status: string
          to_address: string | null
          tx_hash: string
          tx_number: string
          tx_type: string
        }
        Insert: {
          amount: number
          ar_id?: string | null
          block_number?: string | null
          created_at?: string
          escrow_id?: string | null
          from_address?: string | null
          id?: string
          network?: string | null
          status?: string
          to_address?: string | null
          tx_hash: string
          tx_number: string
          tx_type: string
        }
        Update: {
          amount?: number
          ar_id?: string | null
          block_number?: string | null
          created_at?: string
          escrow_id?: string | null
          from_address?: string | null
          id?: string
          network?: string | null
          status?: string
          to_address?: string | null
          tx_hash?: string
          tx_number?: string
          tx_type?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_ar_id_fkey"
            columns: ["ar_id"]
            isOneToOne: false
            referencedRelation: "accounts_receivable"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "transactions_escrow_id_fkey"
            columns: ["escrow_id"]
            isOneToOne: false
            referencedRelation: "escrows"
            referencedColumns: ["id"]
          },
        ]
      }
      wallets: {
        Row: {
          balance: number
          created_at: string
          id: string
          network: string
          stablecoin: string
          user_id: string
          wallet_address: string
        }
        Insert: {
          balance?: number
          created_at?: string
          id?: string
          network?: string
          stablecoin?: string
          user_id: string
          wallet_address: string
        }
        Update: {
          balance?: number
          created_at?: string
          id?: string
          network?: string
          stablecoin?: string
          user_id?: string
          wallet_address?: string
        }
        Relationships: [
          {
            foreignKeyName: "wallets_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "app_users"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      [_ in never]: never
    }
    Enums: {
      ar_stage:
        | "Submitted"
        | "Under Review"
        | "Approved"
        | "Escrow Created"
        | "Escrow Shared With Buyer"
        | "Buyer Funded Escrow"
        | "Financing Sent To Merchant"
        | "Awaiting Shipment Completion"
        | "Escrow Released"
        | "Closed"
        | "Verified"
        | "Buyer Confirmed"
        | "Receivable Assigned"
        | "Settlement Setup"
        | "Financing Sent"
        | "Awaiting Repayment"
        | "Settlement Completed"
        | "Details Requested"
        | "Rejected"
        | "Payment Route Ready"
        | "Notice Sent"
        | "Buyer Acknowledged"
        | "Buyer Dispute"
        | "Payment Overdue"
        | "Settlement Failed"
        | "Buyer Not Verified"
        | "Review Pending"
      settlement_method: "payment_routing" | "escrow"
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  TableName extends DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never = never,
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
  EnumName extends DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never = never,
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
  CompositeTypeName extends PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never

export const Constants = {
  public: {
    Enums: {
      ar_stage: [
        "Submitted",
        "Under Review",
        "Approved",
        "Escrow Created",
        "Escrow Shared With Buyer",
        "Buyer Funded Escrow",
        "Financing Sent To Merchant",
        "Awaiting Shipment Completion",
        "Escrow Released",
        "Closed",
        "Verified",
        "Buyer Confirmed",
        "Receivable Assigned",
        "Settlement Setup",
        "Financing Sent",
        "Awaiting Repayment",
        "Settlement Completed",
        "Details Requested",
        "Rejected",
        "Payment Route Ready",
        "Notice Sent",
        "Buyer Acknowledged",
        "Buyer Dispute",
        "Payment Overdue",
        "Settlement Failed",
        "Buyer Not Verified",
        "Review Pending",
      ],
      settlement_method: ["payment_routing", "escrow"],
    },
  },
} as const
