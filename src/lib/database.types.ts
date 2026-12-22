export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      app_settings: {
        Row: {
          default_area_id: string | null;
          expiring_soon_days: number;
          id: boolean;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          default_area_id?: string | null;
          expiring_soon_days?: number;
          id?: boolean;
          updated_at?: string;
        };
        Update: {
          default_area_id?: string | null;
          expiring_soon_days?: number;
          id?: boolean;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "app_settings_default_area_id_fkey";
            columns: ["default_area_id"];
            isOneToOne: false;
            referencedRelation: "areas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "app_settings_default_area_id_fkey";
            columns: ["default_area_id"];
            isOneToOne: false;
            referencedRelation: "public_offers";
            referencedColumns: ["area_id"];
          },
          {
            foreignKeyName: "app_settings_default_area_id_fkey";
            columns: ["default_area_id"];
            isOneToOne: false;
            referencedRelation: "public_stores";
            referencedColumns: ["area_id"];
          },
        ];
      };
      areas: {
        Row: {
          created_at: string;
          id: string;
          latitude: number;
          longitude: number;
          name: string;
          region_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          latitude: number;
          longitude: number;
          name: string;
          region_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          latitude?: number;
          longitude?: number;
          name?: string;
          region_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "areas_region_id_fkey";
            columns: ["region_id"];
            isOneToOne: false;
            referencedRelation: "public_offers";
            referencedColumns: ["region_id"];
          },
          {
            foreignKeyName: "areas_region_id_fkey";
            columns: ["region_id"];
            isOneToOne: false;
            referencedRelation: "public_stores";
            referencedColumns: ["region_id"];
          },
          {
            foreignKeyName: "areas_region_id_fkey";
            columns: ["region_id"];
            isOneToOne: false;
            referencedRelation: "regions";
            referencedColumns: ["id"];
          },
        ];
      };
      districts: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          state_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          state_id: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          state_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "districts_state_id_fkey";
            columns: ["state_id"];
            isOneToOne: false;
            referencedRelation: "public_offers";
            referencedColumns: ["state_id"];
          },
          {
            foreignKeyName: "districts_state_id_fkey";
            columns: ["state_id"];
            isOneToOne: false;
            referencedRelation: "public_stores";
            referencedColumns: ["state_id"];
          },
          {
            foreignKeyName: "districts_state_id_fkey";
            columns: ["state_id"];
            isOneToOne: false;
            referencedRelation: "states";
            referencedColumns: ["id"];
          },
        ];
      };
      offers: {
        Row: {
          badge: string | null;
          created_at: string;
          description: string | null;
          discount_percent: number;
          expires_at: string;
          id: string;
          image_path: string | null;
          offer_price: number;
          offer_type: Database["public"]["Enums"]["offer_type"];
          original_price: number;
          product_category: string;
          product_name: string;
          publication_status: Database["public"]["Enums"]["publication_status"];
          starts_at: string;
          store_id: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          badge?: string | null;
          created_at?: string;
          description?: string | null;
          discount_percent?: never;
          expires_at: string;
          id?: string;
          image_path?: string | null;
          offer_price: number;
          offer_type: Database["public"]["Enums"]["offer_type"];
          original_price: number;
          product_category?: string;
          product_name: string;
          publication_status?: Database["public"]["Enums"]["publication_status"];
          starts_at: string;
          store_id?: string;
          updated_at?: string;
        };
        Update: {
          badge?: string | null;
          created_at?: string;
          description?: string | null;
          discount_percent?: never;
          expires_at?: string;
          id?: string;
          image_path?: string | null;
          offer_price?: number;
          offer_type?: Database["public"]["Enums"]["offer_type"];
          original_price?: number;
          product_category?: string;
          product_name?: string;
          publication_status?: Database["public"]["Enums"]["publication_status"];
          starts_at?: string;
          store_id?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "offers_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "public_offers";
            referencedColumns: ["store_id"];
          },
          {
            foreignKeyName: "offers_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "public_stores";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "offers_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      poster_offers: {
        Row: {
          offer_id: string;
          poster_id: string;
          store_id: string;
        };
        ComputedFields: never;
        Insert: {
          offer_id: string;
          poster_id: string;
          store_id: string;
        };
        Update: {
          offer_id?: string;
          poster_id?: string;
          store_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: "poster_offers_offer_id_store_id_fkey";
            columns: ["offer_id", "store_id"];
            isOneToOne: false;
            referencedRelation: "offers";
            referencedColumns: ["id", "store_id"];
          },
          {
            foreignKeyName: "poster_offers_poster_id_store_id_fkey";
            columns: ["poster_id", "store_id"];
            isOneToOne: false;
            referencedRelation: "posters";
            referencedColumns: ["id", "store_id"];
          },
        ];
      };
      posters: {
        Row: {
          created_at: string;
          created_by: string | null;
          file_path: string;
          format: Database["public"]["Enums"]["poster_format"];
          headline: string;
          id: string;
          message: string | null;
          offer_type: Database["public"]["Enums"]["offer_type"];
          store_id: string;
          template: Database["public"]["Enums"]["poster_template"];
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          created_by?: string | null;
          file_path: string;
          format: Database["public"]["Enums"]["poster_format"];
          headline: string;
          id?: string;
          message?: string | null;
          offer_type: Database["public"]["Enums"]["offer_type"];
          store_id: string;
          template: Database["public"]["Enums"]["poster_template"];
        };
        Update: {
          created_at?: string;
          created_by?: string | null;
          file_path?: string;
          format?: Database["public"]["Enums"]["poster_format"];
          headline?: string;
          id?: string;
          message?: string | null;
          offer_type?: Database["public"]["Enums"]["offer_type"];
          store_id?: string;
          template?: Database["public"]["Enums"]["poster_template"];
        };
        Relationships: [
          {
            foreignKeyName: "posters_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "public_offers";
            referencedColumns: ["store_id"];
          },
          {
            foreignKeyName: "posters_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "public_stores";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "posters_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      profiles: {
        Row: {
          created_at: string;
          full_name: string | null;
          id: string;
          role: Database["public"]["Enums"]["user_role"];
          store_id: string | null;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          full_name?: string | null;
          id: string;
          role?: Database["public"]["Enums"]["user_role"];
          store_id?: string | null;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          full_name?: string | null;
          id?: string;
          role?: Database["public"]["Enums"]["user_role"];
          store_id?: string | null;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "profiles_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "public_offers";
            referencedColumns: ["store_id"];
          },
          {
            foreignKeyName: "profiles_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "public_stores";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "profiles_store_id_fkey";
            columns: ["store_id"];
            isOneToOne: false;
            referencedRelation: "stores";
            referencedColumns: ["id"];
          },
        ];
      };
      regions: {
        Row: {
          created_at: string;
          district_id: string;
          id: string;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          district_id: string;
          id?: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          district_id?: string;
          id?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "regions_district_id_fkey";
            columns: ["district_id"];
            isOneToOne: false;
            referencedRelation: "districts";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "regions_district_id_fkey";
            columns: ["district_id"];
            isOneToOne: false;
            referencedRelation: "public_offers";
            referencedColumns: ["district_id"];
          },
          {
            foreignKeyName: "regions_district_id_fkey";
            columns: ["district_id"];
            isOneToOne: false;
            referencedRelation: "public_stores";
            referencedColumns: ["district_id"];
          },
        ];
      };
      states: {
        Row: {
          created_at: string;
          id: string;
          name: string;
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          created_at?: string;
          id?: string;
          name: string;
          updated_at?: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          name?: string;
          updated_at?: string;
        };
        Relationships: [];
      };
      stores: {
        Row: {
          address: string | null;
          area_id: string;
          contact_email: string | null;
          contact_phone: string | null;
          created_at: string;
          description: string | null;
          id: string;
          logo_path: string | null;
          name: string;
          slug: string;
          status: Database["public"]["Enums"]["store_status"];
          store_type: Database["public"]["Enums"]["store_type"];
          subscription_status: Database["public"]["Enums"]["subscription_status"];
          updated_at: string;
        };
        ComputedFields: never;
        Insert: {
          address?: string | null;
          area_id: string;
          contact_email?: string | null;
          contact_phone?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          logo_path?: string | null;
          name: string;
          slug: string;
          status?: Database["public"]["Enums"]["store_status"];
          store_type?: Database["public"]["Enums"]["store_type"];
          subscription_status?: Database["public"]["Enums"]["subscription_status"];
          updated_at?: string;
        };
        Update: {
          address?: string | null;
          area_id?: string;
          contact_email?: string | null;
          contact_phone?: string | null;
          created_at?: string;
          description?: string | null;
          id?: string;
          logo_path?: string | null;
          name?: string;
          slug?: string;
          status?: Database["public"]["Enums"]["store_status"];
          store_type?: Database["public"]["Enums"]["store_type"];
          subscription_status?: Database["public"]["Enums"]["subscription_status"];
          updated_at?: string;
        };
        Relationships: [
          {
            foreignKeyName: "stores_area_id_fkey";
            columns: ["area_id"];
            isOneToOne: false;
            referencedRelation: "areas";
            referencedColumns: ["id"];
          },
          {
            foreignKeyName: "stores_area_id_fkey";
            columns: ["area_id"];
            isOneToOne: false;
            referencedRelation: "public_offers";
            referencedColumns: ["area_id"];
          },
          {
            foreignKeyName: "stores_area_id_fkey";
            columns: ["area_id"];
            isOneToOne: false;
            referencedRelation: "public_stores";
            referencedColumns: ["area_id"];
          },
        ];
      };
    };
    Views: {
      public_offers: {
        Row: {
          area: string;
          area_id: string;
          badge: string | null;
          created_at: string;
          description: string | null;
          discount_percent: number;
          district: string;
          district_id: string;
          expires_at: string;
          id: string;
          image_path: string | null;
          offer_price: number;
          offer_type: Database["public"]["Enums"]["offer_type"];
          original_price: number;
          product_category: string;
          product_name: string;
          region_id: string;
          starts_at: string;
          state_id: string;
          store_id: string;
          store_logo_path: string | null;
          store_name: string;
          store_slug: string;
          store_type: Database["public"]["Enums"]["store_type"];
        };
        ComputedFields: never;
        Relationships: [];
      };
      public_stores: {
        Row: {
          address: string | null;
          area: string;
          area_id: string;
          contact_email: string | null;
          contact_phone: string | null;
          description: string | null;
          district: string;
          district_id: string;
          id: string;
          live_offers: number | null;
          logo_path: string | null;
          name: string;
          region: string;
          region_id: string;
          slug: string;
          state: string;
          state_id: string;
          store_type: Database["public"]["Enums"]["store_type"];
        };
        ComputedFields: never;
        Relationships: [];
      };
    };
    Functions: {
      assign_store_user: { Args: { p_store_id: string; p_user_id: string }; Returns: undefined };
      create_poster: {
        Args: {
          p_file_path: string;
          p_format: Database["public"]["Enums"]["poster_format"];
          p_headline: string;
          p_message: string;
          p_offer_ids: string[];
          p_offer_type: Database["public"]["Enums"]["offer_type"];
          p_template: Database["public"]["Enums"]["poster_template"];
        };
        Returns: string;
      };
      nearest_area: {
        Args: { p_lat: number; p_lng: number; p_max_km?: number };
        Returns: {
          distance_km: number;
          id: string;
          name: string;
        }[];
      };
      offer_stats: {
        Args: Record<PropertyKey, never>;
        Returns: {
          active: number;
          expired: number;
          expiring: number;
          total: number;
          upcoming: number;
        }[];
      };
      store_stats: {
        Args: Record<PropertyKey, never>;
        Returns: {
          active: number;
          suspended: number;
          total: number;
        }[];
      };
    };
    Enums: {
      offer_type: "DAILY" | "WEEKLY" | "SPECIAL_DAY";
      poster_format: "png" | "jpeg" | "pdf";
      poster_template: "DAILY_FRESH" | "WEEKLY_BLAST" | "FESTIVAL_SPECIAL";
      publication_status: "draft" | "published";
      store_status: "active" | "suspended";
      store_type: "supermarket" | "hypermarket";
      subscription_status: "trial" | "active" | "past_due" | "cancelled";
      user_role: "admin" | "tenant";
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, "__InternalSupabase">;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, "public">];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Views"])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema["Tables"] & DefaultSchema["Views"])
    ? (DefaultSchema["Tables"] & DefaultSchema["Views"])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    | keyof DefaultSchema["Tables"]
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"]
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions["schema"]]["Tables"][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema["Tables"]
    ? DefaultSchema["Tables"][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    | keyof DefaultSchema["Enums"]
    | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"]
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions["schema"]]["Enums"][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema["Enums"]
    ? DefaultSchema["Enums"][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    | keyof DefaultSchema["CompositeTypes"]
    | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"]
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends { schema: keyof DatabaseWithoutInternals }
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions["schema"]]["CompositeTypes"][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema["CompositeTypes"]
    ? DefaultSchema["CompositeTypes"][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {
      offer_type: ["DAILY", "WEEKLY", "SPECIAL_DAY"],
      poster_format: ["png", "jpeg", "pdf"],
      poster_template: ["DAILY_FRESH", "WEEKLY_BLAST", "FESTIVAL_SPECIAL"],
      publication_status: ["draft", "published"],
      store_status: ["active", "suspended"],
      store_type: ["supermarket", "hypermarket"],
      subscription_status: ["trial", "active", "past_due", "cancelled"],
      user_role: ["admin", "tenant"],
    },
  },
} as const;
