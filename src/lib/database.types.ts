// ============================================
// GENESIS BIOMECHANICS - DATABASE TYPES
// Auto-generated types for Supabase tables
// ============================================

export type Json =
  | string
  | number
  | boolean
  | null
  | { [key: string]: Json | undefined }
  | Json[];

export interface Database {
  public: {
    Tables: {
      users: {
        Row: {
          id: string;
          email: string;
          name: string | null;
          avatar_url: string | null;
          genesis_user_id: string | null;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          email: string;
          name?: string | null;
          avatar_url?: string | null;
          genesis_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          email?: string;
          name?: string | null;
          avatar_url?: string | null;
          genesis_user_id?: string | null;
          created_at?: string;
          updated_at?: string;
        };
      };
      quotas: {
        Row: {
          id: string;
          user_id: string;
          plan: 'free' | 'genesis_basic' | 'genesis_pro';
          analyses_remaining: number;
          analyses_limit: number;
          chat_messages_remaining: number;
          chat_messages_limit: number;
          reset_at: string | null;
          features: Json;
          created_at: string;
          updated_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          plan?: 'free' | 'genesis_basic' | 'genesis_pro';
          analyses_remaining?: number;
          analyses_limit?: number;
          chat_messages_remaining?: number;
          chat_messages_limit?: number;
          reset_at?: string | null;
          features?: Json;
          created_at?: string;
          updated_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          plan?: 'free' | 'genesis_basic' | 'genesis_pro';
          analyses_remaining?: number;
          analyses_limit?: number;
          chat_messages_remaining?: number;
          chat_messages_limit?: number;
          reset_at?: string | null;
          features?: Json;
          created_at?: string;
          updated_at?: string;
        };
      };
      usage_logs: {
        Row: {
          id: string;
          user_id: string;
          action: 'analysis' | 'chat' | 'export';
          metadata: Json | null;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          action: 'analysis' | 'chat' | 'export';
          metadata?: Json | null;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          action?: 'analysis' | 'chat' | 'export';
          metadata?: Json | null;
          created_at?: string;
        };
      };
      analysis_history: {
        Row: {
          id: string;
          user_id: string;
          result: Json;
          input_mode: 'video' | 'photo' | 'text';
          exercise: string | null;
          score: number;
          created_at: string;
        };
        Insert: {
          id?: string;
          user_id: string;
          result: Json;
          input_mode: 'video' | 'photo' | 'text';
          exercise?: string | null;
          score: number;
          created_at?: string;
        };
        Update: {
          id?: string;
          user_id?: string;
          result?: Json;
          input_mode?: 'video' | 'photo' | 'text';
          exercise?: string | null;
          score?: number;
          created_at?: string;
        };
      };
    };
    Views: {
      [_ in never]: never;
    };
    Functions: {
      decrement_analysis: {
        Args: { p_user_id: string };
        Returns: boolean;
      };
      reset_monthly_quotas: {
        Args: Record<string, never>;
        Returns: void;
      };
    };
    Enums: {
      plan_tier: 'free' | 'genesis_basic' | 'genesis_pro';
      action_type: 'analysis' | 'chat' | 'export';
      input_mode: 'video' | 'photo' | 'text';
    };
  };
}

// Helper types
export type Tables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Row'];

export type InsertTables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Insert'];

export type UpdateTables<T extends keyof Database['public']['Tables']> =
  Database['public']['Tables'][T]['Update'];

// Specific table types
export type DbUser = Tables<'users'>;
export type DbQuota = Tables<'quotas'>;
export type DbUsageLog = Tables<'usage_logs'>;
export type DbAnalysisHistory = Tables<'analysis_history'>;
