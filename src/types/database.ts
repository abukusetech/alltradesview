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
    PostgrestVersion: "17.1"
  }
  public: {
    Tables: {
      account_snapshots: {
        Row: {
          balance: number
          equity: number
          id: string
          notes: string | null
          recorded_at: string
          snapshot_date: string
          trading_account_id: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          balance: number
          equity: number
          id?: string
          notes?: string | null
          recorded_at?: string
          snapshot_date: string
          trading_account_id: string
          user_id: string
        }
        Update: {
          balance?: number
          equity?: number
          id?: string
          notes?: string | null
          recorded_at?: string
          snapshot_date?: string
          trading_account_id?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "account_snapshots_owned_account_fk"
            columns: ["trading_account_id", "user_id"]
            isOneToOne: false
            referencedRelation: "trading_accounts"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "account_snapshots_trading_account_id_fkey"
            columns: ["trading_account_id"]
            isOneToOne: false
            referencedRelation: "trading_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      activity_events: {
        Row: {
          created_at: string
          entity_id: string | null
          entity_type: string | null
          event_type: string
          id: string
          metadata: NonNullable<Json>
          summary: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          event_type: string
          id?: string
          metadata?: NonNullable<Json>
          summary: string
          user_id: string
        }
        Update: {
          created_at?: string
          entity_id?: string | null
          entity_type?: string | null
          event_type?: string
          id?: string
          metadata?: NonNullable<Json>
          summary?: string
          user_id?: string
        }
        Relationships: []
      }
      activity_logs: {
        Row: {
          action: string
          actor_id: string | null
          created_at: string
          details: NonNullable<Json>
          id: string
          resource_id: string | null
          resource_type: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          resource_id?: string | null
          resource_type?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          actor_id?: string | null
          created_at?: string
          details?: NonNullable<Json>
          id?: string
          resource_id?: string | null
          resource_type?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      certificates: {
        Row: {
          created_at: string
          id: string
          issued_at: string | null
          issuer: string | null
          notes: string | null
          prop_firm_account_id: string | null
          storage_path: string | null
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          issued_at?: string | null
          issuer?: string | null
          notes?: string | null
          prop_firm_account_id?: string | null
          storage_path?: string | null
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          issued_at?: string | null
          issuer?: string | null
          notes?: string | null
          prop_firm_account_id?: string | null
          storage_path?: string | null
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "certificates_owned_prop_account_fk"
            columns: ["prop_firm_account_id", "user_id"]
            isOneToOne: false
            referencedRelation: "prop_firm_accounts"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      daily_reviews: {
        Row: {
          created_at: string
          id: string
          mistakes: string | null
          notes: string | null
          plan_for_tomorrow: string | null
          psychology_state: string | null
          review_date: string
          trading_account_id: string
          updated_at: string
          user_id: string
          what_went_well: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          mistakes?: string | null
          notes?: string | null
          plan_for_tomorrow?: string | null
          psychology_state?: string | null
          review_date: string
          trading_account_id: string
          updated_at?: string
          user_id: string
          what_went_well?: string | null
        }
        Update: {
          created_at?: string
          id?: string
          mistakes?: string | null
          notes?: string | null
          plan_for_tomorrow?: string | null
          psychology_state?: string | null
          review_date?: string
          trading_account_id?: string
          updated_at?: string
          user_id?: string
          what_went_well?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "daily_reviews_owned_account_fk"
            columns: ["trading_account_id", "user_id"]
            isOneToOne: false
            referencedRelation: "trading_accounts"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "daily_reviews_trading_account_id_fkey"
            columns: ["trading_account_id"]
            isOneToOne: false
            referencedRelation: "trading_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      financial_transactions: {
        Row: {
          amount: number
          created_at: string
          currency: string
          description: string | null
          id: string
          occurred_at: string
          trading_account_id: string | null
          transaction_type: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          occurred_at: string
          trading_account_id?: string | null
          transaction_type: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          description?: string | null
          id?: string
          occurred_at?: string
          trading_account_id?: string | null
          transaction_type?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "transactions_owned_account_fk"
            columns: ["trading_account_id", "user_id"]
            isOneToOne: false
            referencedRelation: "trading_accounts"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      journals: {
        Row: {
          confidence_score: number | null
          content: string
          created_at: string
          discipline_score: number | null
          environment: Database["public"]["Enums"]["trading_environment"]
          id: string
          mood: string | null
          title: string
          trade_id: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          confidence_score?: number | null
          content?: string
          created_at?: string
          discipline_score?: number | null
          environment: Database["public"]["Enums"]["trading_environment"]
          id?: string
          mood?: string | null
          title: string
          trade_id?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          confidence_score?: number | null
          content?: string
          created_at?: string
          discipline_score?: number | null
          environment?: Database["public"]["Enums"]["trading_environment"]
          id?: string
          mood?: string | null
          title?: string
          trade_id?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "journals_owned_environment_trade_fk"
            columns: ["trade_id", "user_id", "environment"]
            isOneToOne: false
            referencedRelation: "trades"
            referencedColumns: ["id", "user_id", "environment"]
          },
        ]
      }
      payouts: {
        Row: {
          amount: number
          created_at: string
          currency: string
          id: string
          notes: string | null
          paid_at: string | null
          prop_firm_account_id: string | null
          reference: string | null
          requested_at: string
          status: Database["public"]["Enums"]["payout_status"]
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          amount: number
          created_at?: string
          currency?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          prop_firm_account_id?: string | null
          reference?: string | null
          requested_at?: string
          status?: Database["public"]["Enums"]["payout_status"]
          updated_at?: string
          user_id: string
        }
        Update: {
          amount?: number
          created_at?: string
          currency?: string
          id?: string
          notes?: string | null
          paid_at?: string | null
          prop_firm_account_id?: string | null
          reference?: string | null
          requested_at?: string
          status?: Database["public"]["Enums"]["payout_status"]
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "payouts_owned_prop_account_fk"
            columns: ["prop_firm_account_id", "user_id"]
            isOneToOne: false
            referencedRelation: "prop_firm_accounts"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      profiles: {
        Row: {
          avatar_path: string | null
          base_currency: string
          created_at: string
          display_name: string | null
          id: string
          timezone: string
          updated_at: string
        }
        ComputedFields: never
        Insert: {
          avatar_path?: string | null
          base_currency?: string
          created_at?: string
          display_name?: string | null
          id: string
          timezone?: string
          updated_at?: string
        }
        Update: {
          avatar_path?: string | null
          base_currency?: string
          created_at?: string
          display_name?: string | null
          id?: string
          timezone?: string
          updated_at?: string
        }
        Relationships: []
      }
      prop_firm_accounts: {
        Row: {
          account_size: number
          consistency_basis: string
          consistency_rule_percent: number | null
          created_at: string
          currency: string
          daily_loss_limit: number | null
          daily_loss_limit_type: string
          drawdown_basis: string
          drawdown_type: string
          end_date: string | null
          firm_name: string
          id: string
          max_daily_profit_percent: number | null
          max_loss_limit: number | null
          max_loss_limit_type: string
          max_trading_days: number | null
          min_trading_days: number | null
          notes: string | null
          phase: string | null
          profit_target: number | null
          program_name: string | null
          start_date: string | null
          trading_account_environment: Database["public"]["Enums"]["trading_environment"]
          trading_account_id: string | null
          trailing_drawdown_amount: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_size: number
          consistency_basis?: string
          consistency_rule_percent?: number | null
          created_at?: string
          currency?: string
          daily_loss_limit?: number | null
          daily_loss_limit_type?: string
          drawdown_basis?: string
          drawdown_type?: string
          end_date?: string | null
          firm_name: string
          id?: string
          max_daily_profit_percent?: number | null
          max_loss_limit?: number | null
          max_loss_limit_type?: string
          max_trading_days?: number | null
          min_trading_days?: number | null
          notes?: string | null
          phase?: string | null
          profit_target?: number | null
          program_name?: string | null
          start_date?: string | null
          trading_account_environment?: Database["public"]["Enums"]["trading_environment"]
          trading_account_id?: string | null
          trailing_drawdown_amount?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          account_size?: number
          consistency_basis?: string
          consistency_rule_percent?: number | null
          created_at?: string
          currency?: string
          daily_loss_limit?: number | null
          daily_loss_limit_type?: string
          drawdown_basis?: string
          drawdown_type?: string
          end_date?: string | null
          firm_name?: string
          id?: string
          max_daily_profit_percent?: number | null
          max_loss_limit?: number | null
          max_loss_limit_type?: string
          max_trading_days?: number | null
          min_trading_days?: number | null
          notes?: string | null
          phase?: string | null
          profit_target?: number | null
          program_name?: string | null
          start_date?: string | null
          trading_account_environment?: Database["public"]["Enums"]["trading_environment"]
          trading_account_id?: string | null
          trailing_drawdown_amount?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prop_firm_account_owned_prop_account_fk"
            columns: [
              "trading_account_id",
              "user_id",
              "trading_account_environment",
            ]
            isOneToOne: false
            referencedRelation: "trading_accounts"
            referencedColumns: ["id", "user_id", "environment"]
          },
        ]
      }
      prop_firm_challenges: {
        Row: {
          completed_at: string | null
          created_at: string
          current_balance: number | null
          daily_drawdown_limit: number | null
          id: string
          notes: string | null
          overall_drawdown_limit: number | null
          phase_name: string
          profit_target: number | null
          prop_firm_account_id: string
          started_at: string | null
          starting_balance: number
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          completed_at?: string | null
          created_at?: string
          current_balance?: number | null
          daily_drawdown_limit?: number | null
          id?: string
          notes?: string | null
          overall_drawdown_limit?: number | null
          phase_name: string
          profit_target?: number | null
          prop_firm_account_id: string
          started_at?: string | null
          starting_balance: number
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          completed_at?: string | null
          created_at?: string
          current_balance?: number | null
          daily_drawdown_limit?: number | null
          id?: string
          notes?: string | null
          overall_drawdown_limit?: number | null
          phase_name?: string
          profit_target?: number | null
          prop_firm_account_id?: string
          started_at?: string | null
          starting_balance?: number
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prop_firm_challenges_prop_firm_account_id_user_id_fkey"
            columns: ["prop_firm_account_id", "user_id"]
            isOneToOne: false
            referencedRelation: "prop_firm_accounts"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      prop_firm_rules: {
        Row: {
          created_at: string
          description: string | null
          id: string
          is_active: boolean
          prop_firm_account_id: string
          rule_name: string
          rule_type: string
          threshold_unit: string | null
          threshold_value: number | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          prop_firm_account_id: string
          rule_name: string
          rule_type: string
          threshold_unit?: string | null
          threshold_value?: number | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          id?: string
          is_active?: boolean
          prop_firm_account_id?: string
          rule_name?: string
          rule_type?: string
          threshold_unit?: string | null
          threshold_value?: number | null
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "prop_firm_rules_prop_firm_account_id_user_id_fkey"
            columns: ["prop_firm_account_id", "user_id"]
            isOneToOne: false
            referencedRelation: "prop_firm_accounts"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      psychology_logs: {
        Row: {
          confidence_score: number | null
          created_at: string
          discipline_score: number | null
          emotion: string
          environment: Database["public"]["Enums"]["trading_environment"]
          id: string
          log_date: string
          notes: string | null
          trading_account_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          confidence_score?: number | null
          created_at?: string
          discipline_score?: number | null
          emotion: string
          environment: Database["public"]["Enums"]["trading_environment"]
          id?: string
          log_date?: string
          notes?: string | null
          trading_account_id?: string | null
          user_id: string
        }
        Update: {
          confidence_score?: number | null
          created_at?: string
          discipline_score?: number | null
          emotion?: string
          environment?: Database["public"]["Enums"]["trading_environment"]
          id?: string
          log_date?: string
          notes?: string | null
          trading_account_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "psychology_logs_owned_account_fk"
            columns: ["trading_account_id", "user_id"]
            isOneToOne: false
            referencedRelation: "trading_accounts"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "psychology_logs_trading_account_id_fkey"
            columns: ["trading_account_id"]
            isOneToOne: false
            referencedRelation: "trading_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      subscriptions: {
        Row: {
          billing_provider: string | null
          created_at: string
          current_period_end: string | null
          current_period_start: string | null
          id: string
          plan_key: string
          provider_customer_id: string | null
          provider_subscription_id: string | null
          status: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          billing_provider?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan_key?: string
          provider_customer_id?: string | null
          provider_subscription_id?: string | null
          status?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          billing_provider?: string | null
          created_at?: string
          current_period_end?: string | null
          current_period_start?: string | null
          id?: string
          plan_key?: string
          provider_customer_id?: string | null
          provider_subscription_id?: string | null
          status?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      support_requests: {
        Row: {
          admin_notes: string | null
          created_at: string
          id: string
          message: string
          priority: string
          status: string
          subject: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          admin_notes?: string | null
          created_at?: string
          id?: string
          message: string
          priority?: string
          status?: string
          subject: string
          updated_at?: string
          user_id: string
        }
        Update: {
          admin_notes?: string | null
          created_at?: string
          id?: string
          message?: string
          priority?: string
          status?: string
          subject?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      system_settings: {
        Row: {
          id: string
          setting_key: string
          setting_value: NonNullable<Json>
          updated_at: string
          updated_by: string | null
        }
        ComputedFields: never
        Insert: {
          id?: string
          setting_key: string
          setting_value?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Update: {
          id?: string
          setting_key?: string
          setting_value?: NonNullable<Json>
          updated_at?: string
          updated_by?: string | null
        }
        Relationships: []
      }
      testing_workspaces: {
        Row: {
          created_at: string
          currency: string
          end_date: string | null
          environment: Database["public"]["Enums"]["trading_environment"]
          id: string
          instrument: string | null
          name: string
          notes: string | null
          start_date: string | null
          starting_balance: number
          strategy_name: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          currency?: string
          end_date?: string | null
          environment: Database["public"]["Enums"]["trading_environment"]
          id?: string
          instrument?: string | null
          name: string
          notes?: string | null
          start_date?: string | null
          starting_balance?: number
          strategy_name?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          currency?: string
          end_date?: string | null
          environment?: Database["public"]["Enums"]["trading_environment"]
          id?: string
          instrument?: string | null
          name?: string
          notes?: string | null
          start_date?: string | null
          starting_balance?: number
          strategy_name?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      trade_attachments: {
        Row: {
          caption: string | null
          content_type: string | null
          created_at: string
          file_name: string
          file_size_bytes: number | null
          id: string
          journal_id: string | null
          role: string | null
          sort_order: number | null
          storage_path: string
          trade_id: string | null
          user_id: string
        }
        ComputedFields: never
        Insert: {
          caption?: string | null
          content_type?: string | null
          created_at?: string
          file_name: string
          file_size_bytes?: number | null
          id?: string
          journal_id?: string | null
          role?: string | null
          sort_order?: number | null
          storage_path: string
          trade_id?: string | null
          user_id: string
        }
        Update: {
          caption?: string | null
          content_type?: string | null
          created_at?: string
          file_name?: string
          file_size_bytes?: number | null
          id?: string
          journal_id?: string | null
          role?: string | null
          sort_order?: number | null
          storage_path?: string
          trade_id?: string | null
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "attachments_owned_journal_fk"
            columns: ["journal_id", "user_id"]
            isOneToOne: false
            referencedRelation: "journals"
            referencedColumns: ["id", "user_id"]
          },
          {
            foreignKeyName: "attachments_owned_trade_fk"
            columns: ["trade_id", "user_id"]
            isOneToOne: false
            referencedRelation: "trades"
            referencedColumns: ["id", "user_id"]
          },
        ]
      }
      trades: {
        Row: {
          account_balance_after: number | null
          trade_context: Json
          after_chart_url: string | null
          before_chart_url: string | null
          closed_at: string | null
          commission: number
          created_at: string
          direction: Database["public"]["Enums"]["trade_direction"]
          duration_hours: number | null
          emotion_tag: string | null
          entry_price: number
          environment: Database["public"]["Enums"]["trading_environment"]
          exit_price: number | null
          gross_pnl: number | null
          id: string
          lessons_learned: string | null
          mistakes: string[]
          net_pips: number | null
          net_pnl: number | null
          notes: string | null
          opened_at: string
          outcome: string | null
          plan_followed: boolean | null
          planned_rr: number | null
          r_multiple: number | null
          realized_r: number | null
          review_notes: string | null
          risk_amount: number | null
          risk_percent: number | null
          risk_pips: number | null
          session_name: string | null
          setup_name: string | null
          status: Database["public"]["Enums"]["trade_status"]
          stop_loss: number | null
          strategy_id: string | null
          swap: number
          symbol: string
          take_profit: number | null
          testing_workspace_id: string | null
          trading_account_id: string | null
          updated_at: string
          user_id: string
          volume_lots: number
        }
        ComputedFields: never
        Insert: {
          account_balance_after?: number | null
          trade_context?: Json
          after_chart_url?: string | null
          before_chart_url?: string | null
          closed_at?: string | null
          commission?: number
          created_at?: string
          direction: Database["public"]["Enums"]["trade_direction"]
          duration_hours?: number | null
          emotion_tag?: string | null
          entry_price: number
          environment: Database["public"]["Enums"]["trading_environment"]
          exit_price?: number | null
          gross_pnl?: number | null
          id?: string
          lessons_learned?: string | null
          mistakes?: string[]
          net_pips?: number | null
          net_pnl?: number | null
          notes?: string | null
          opened_at: string
          outcome?: string | null
          plan_followed?: boolean | null
          planned_rr?: number | null
          r_multiple?: number | null
          realized_r?: number | null
          review_notes?: string | null
          risk_amount?: number | null
          risk_percent?: number | null
          risk_pips?: number | null
          session_name?: string | null
          setup_name?: string | null
          status?: Database["public"]["Enums"]["trade_status"]
          stop_loss?: number | null
          strategy_id?: string | null
          swap?: number
          symbol: string
          take_profit?: number | null
          testing_workspace_id?: string | null
          trading_account_id?: string | null
          updated_at?: string
          user_id: string
          volume_lots: number
        }
        Update: {
          account_balance_after?: number | null
          trade_context?: Json
          after_chart_url?: string | null
          before_chart_url?: string | null
          closed_at?: string | null
          commission?: number
          created_at?: string
          direction?: Database["public"]["Enums"]["trade_direction"]
          duration_hours?: number | null
          emotion_tag?: string | null
          entry_price?: number
          environment?: Database["public"]["Enums"]["trading_environment"]
          exit_price?: number | null
          gross_pnl?: number | null
          id?: string
          lessons_learned?: string | null
          mistakes?: string[]
          net_pips?: number | null
          net_pnl?: number | null
          notes?: string | null
          opened_at?: string
          outcome?: string | null
          plan_followed?: boolean | null
          planned_rr?: number | null
          r_multiple?: number | null
          realized_r?: number | null
          review_notes?: string | null
          risk_amount?: number | null
          risk_percent?: number | null
          risk_pips?: number | null
          session_name?: string | null
          setup_name?: string | null
          status?: Database["public"]["Enums"]["trade_status"]
          stop_loss?: number | null
          strategy_id?: string | null
          swap?: number
          symbol?: string
          take_profit?: number | null
          testing_workspace_id?: string | null
          trading_account_id?: string | null
          updated_at?: string
          user_id?: string
          volume_lots?: number
        }
        Relationships: [
          {
            foreignKeyName: "trades_owned_environment_account_fk"
            columns: ["trading_account_id", "user_id", "environment"]
            isOneToOne: false
            referencedRelation: "trading_accounts"
            referencedColumns: ["id", "user_id", "environment"]
          },
          {
            foreignKeyName: "trades_owned_environment_workspace_fk"
            columns: ["testing_workspace_id", "user_id", "environment"]
            isOneToOne: false
            referencedRelation: "testing_workspaces"
            referencedColumns: ["id", "user_id", "environment"]
          },
          {
            foreignKeyName: "trades_owned_strategy_fk"
            columns: ["strategy_id", "user_id", "environment"]
            isOneToOne: false
            referencedRelation: "trading_strategies"
            referencedColumns: ["id", "user_id", "environment"]
          },
        ]
      }
      trading_accounts: {
        Row: {
          account_number_masked: string | null
          broker: string | null
          created_at: string
          currency: string
          environment: Database["public"]["Enums"]["trading_environment"]
          id: string
          initial_balance: number
          is_archived: boolean
          is_default: boolean
          name: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          account_number_masked?: string | null
          broker?: string | null
          created_at?: string
          currency?: string
          environment: Database["public"]["Enums"]["trading_environment"]
          id?: string
          initial_balance?: number
          is_archived?: boolean
          is_default?: boolean
          name: string
          updated_at?: string
          user_id: string
        }
        Update: {
          account_number_masked?: string | null
          broker?: string | null
          created_at?: string
          currency?: string
          environment?: Database["public"]["Enums"]["trading_environment"]
          id?: string
          initial_balance?: number
          is_archived?: boolean
          is_default?: boolean
          name?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      trading_goals: {
        Row: {
          created_at: string
          ends_on: string | null
          environment: Database["public"]["Enums"]["trading_environment"] | null
          id: string
          is_completed: boolean
          metric: string
          starts_on: string | null
          target_value: number
          title: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          ends_on?: string | null
          environment?:
            | Database["public"]["Enums"]["trading_environment"]
            | null
          id?: string
          is_completed?: boolean
          metric: string
          starts_on?: string | null
          target_value: number
          title: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          ends_on?: string | null
          environment?:
            | Database["public"]["Enums"]["trading_environment"]
            | null
          id?: string
          is_completed?: boolean
          metric?: string
          starts_on?: string | null
          target_value?: number
          title?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      trading_journal_psychology: {
        Row: {
          created_at: string
          id: string
          journal_date: string
          notes: string | null
          psychology_state: string | null
          trading_account_id: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          id?: string
          journal_date: string
          notes?: string | null
          psychology_state?: string | null
          trading_account_id: string
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          id?: string
          journal_date?: string
          notes?: string | null
          psychology_state?: string | null
          trading_account_id?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "trading_journal_psychology_trading_account_id_fkey"
            columns: ["trading_account_id"]
            isOneToOne: false
            referencedRelation: "trading_accounts"
            referencedColumns: ["id"]
          },
        ]
      }
      trading_strategies: {
        Row: {
          created_at: string
          description: string | null
          entry_rules: string | null
          environment: Database["public"]["Enums"]["trading_environment"]
          exit_rules: string | null
          id: string
          is_archived: boolean
          name: string
          risk_rules: string | null
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          description?: string | null
          entry_rules?: string | null
          environment: Database["public"]["Enums"]["trading_environment"]
          exit_rules?: string | null
          id?: string
          is_archived?: boolean
          name: string
          risk_rules?: string | null
          updated_at?: string
          user_id: string
        }
        Update: {
          created_at?: string
          description?: string | null
          entry_rules?: string | null
          environment?: Database["public"]["Enums"]["trading_environment"]
          exit_rules?: string | null
          id?: string
          is_archived?: boolean
          name?: string
          risk_rules?: string | null
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_preferences: {
        Row: {
          default_lot_size: number | null
          default_risk_percent: number | null
          notifications_enabled: boolean
          preferred_session: string | null
          theme: string
          updated_at: string
          user_id: string
        }
        ComputedFields: never
        Insert: {
          default_lot_size?: number | null
          default_risk_percent?: number | null
          notifications_enabled?: boolean
          preferred_session?: string | null
          theme?: string
          updated_at?: string
          user_id: string
        }
        Update: {
          default_lot_size?: number | null
          default_risk_percent?: number | null
          notifications_enabled?: boolean
          preferred_session?: string | null
          theme?: string
          updated_at?: string
          user_id?: string
        }
        Relationships: []
      }
      user_roles: {
        Row: {
          assigned_at: string
          assigned_by: string | null
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          assigned_at?: string
          assigned_by?: string | null
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      delete_trading_account_records: {
        Args: { p_account_id: string; p_user_id: string }
        Returns: Json
      }
    }
    Enums: {
      app_role: "admin" | "member"
      payout_status: "pending" | "approved" | "rejected" | "paid"
      trade_direction: "long" | "short"
      trade_status: "open" | "closed" | "cancelled"
      trading_environment:
        | "personal"
        | "prop_firm"
        | "backtesting"
        | "forward_testing"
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
    Enums: {
      app_role: ["admin", "member"],
      payout_status: ["pending", "approved", "rejected", "paid"],
      trade_direction: ["long", "short"],
      trade_status: ["open", "closed", "cancelled"],
      trading_environment: [
        "personal",
        "prop_firm",
        "backtesting",
        "forward_testing",
      ],
    },
  },
} as const
