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
      classes: {
        Row: {
          active: boolean | null
          color: string | null
          description: string | null
          display_name: string | null
          duration: number | null
          id: string
          name: string
        }
        Insert: {
          active?: boolean | null
          color?: string | null
          description?: string | null
          display_name?: string | null
          duration?: number | null
          id?: string
          name: string
        }
        Update: {
          active?: boolean | null
          color?: string | null
          description?: string | null
          display_name?: string | null
          duration?: number | null
          id?: string
          name?: string
        }
        Relationships: []
      }
      coaches: {
        Row: {
          active: boolean | null
          color: string | null
          created_at: string | null
          id: string
          name: string
          photo_url: string | null
        }
        Insert: {
          active?: boolean | null
          color?: string | null
          created_at?: string | null
          id?: string
          name: string
          photo_url?: string | null
        }
        Update: {
          active?: boolean | null
          color?: string | null
          created_at?: string | null
          id?: string
          name?: string
          photo_url?: string | null
        }
        Relationships: []
      }
      media: {
        Row: {
          active: boolean | null
          created_at: string | null
          ends_on: string | null
          seconds: number | null
          starts_on: string | null
          id: string
          name: string
          type: string | null
          url: string | null
        }
        Insert: {
          active?: boolean | null
          created_at?: string | null
          ends_on?: string | null
          seconds?: number | null
          starts_on?: string | null
          id?: string
          name: string
          type?: string | null
          url?: string | null
        }
        Update: {
          active?: boolean | null
          created_at?: string | null
          ends_on?: string | null
          seconds?: number | null
          starts_on?: string | null
          id?: string
          name?: string
          type?: string | null
          url?: string | null
        }
        Relationships: []
      }
      memories: {
        Row: {
          approved: boolean | null
          created_at: string
          event: string | null
          id: string
          image_url: string | null
          name: string | null
        }
        Insert: {
          approved?: boolean | null
          created_at?: string
          event?: string | null
          id?: string
          image_url?: string | null
          name?: string | null
        }
        Update: {
          approved?: boolean | null
          created_at?: string
          event?: string | null
          id?: string
          image_url?: string | null
          name?: string | null
        }
        Relationships: []
      }
      online_classes: {
        Row: {
          id: string
          video_id: string
          title: string
          coach: string
          focus: string
          minutes: number
          gear: string
          cover: string | null
          published: boolean
          position: number
          created_at: string
        }
        Insert: {
          id?: string
          video_id: string
          title: string
          coach?: string
          focus?: string
          minutes?: number
          gear?: string
          cover?: string | null
          published?: boolean
          position?: number
          created_at?: string
        }
        Update: {
          id?: string
          video_id?: string
          title?: string
          coach?: string
          focus?: string
          minutes?: number
          gear?: string
          cover?: string | null
          published?: boolean
          position?: number
          created_at?: string
        }
        Relationships: []
      }
      online_members: {
        Row: {
          user_id: string
          email: string
          stripe_customer: string | null
          live: boolean
          created_at: string
        }
        Insert: {
          user_id: string
          email: string
          stripe_customer?: string | null
          live?: boolean
          created_at?: string
        }
        Update: {
          user_id?: string
          email?: string
          stripe_customer?: string | null
          live?: boolean
          created_at?: string
        }
        Relationships: []
      }
      online_subscriptions: {
        Row: {
          id: string
          user_id: string
          status: string
          period_end: string | null
          ends_on_period: boolean
          live: boolean
          updated_at: string
        }
        Insert: {
          id: string
          user_id: string
          status: string
          period_end?: string | null
          ends_on_period?: boolean
          live?: boolean
          updated_at?: string
        }
        Update: {
          id?: string
          user_id?: string
          status?: string
          period_end?: string | null
          ends_on_period?: boolean
          live?: boolean
          updated_at?: string
        }
        Relationships: [
          {
            foreignKeyName: "online_subscriptions_user_id_fkey"
            columns: ["user_id"]
            isOneToOne: false
            referencedRelation: "online_members"
            referencedColumns: ["user_id"]
          },
        ]
      }
      schedule_items: {
        Row: {
          capacity: number | null
          class_id: string | null
          coach_id: string | null
          coach2_id: string | null
          day: string
          duration: number | null
          id: string
          notes: string | null
          schedule_id: string | null
          start_time: string
        }
        Insert: {
          capacity?: number | null
          class_id?: string | null
          coach_id?: string | null
          coach2_id?: string | null
          day: string
          duration?: number | null
          id?: string
          notes?: string | null
          schedule_id?: string | null
          start_time: string
        }
        Update: {
          capacity?: number | null
          class_id?: string | null
          coach_id?: string | null
          coach2_id?: string | null
          day?: string
          duration?: number | null
          id?: string
          notes?: string | null
          schedule_id?: string | null
          start_time?: string
        }
        Relationships: [
          {
            foreignKeyName: "schedule_items_class_id_fkey"
            columns: ["class_id"]
            isOneToOne: false
            referencedRelation: "classes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_items_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "coaches"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "schedule_items_schedule_id_fkey"
            columns: ["schedule_id"]
            isOneToOne: false
            referencedRelation: "weekly_schedules"
            referencedColumns: ["id"]
          },
        ]
      }
      staff: {
        Row: {
          email: string
          is_admin: boolean
          name: string | null
        }
        Insert: {
          email: string
          is_admin?: boolean
          name?: string | null
        }
        Update: {
          email?: string
          is_admin?: boolean
          name?: string | null
        }
        Relationships: []
      }
      thanks_messages: {
        Row: {
          id: string
          name: string
          message: string
          status: "pending" | "approved" | "hidden"
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          name: string
          message: string
          status?: "pending" | "approved" | "hidden"
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          name?: string
          message?: string
          status?: "pending" | "approved" | "hidden"
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      thanks_settings: {
        Row: {
          id: number
          is_open: boolean
          on_tv: boolean
          video_url: string | null
        }
        Insert: {
          id?: number
          is_open?: boolean
          on_tv?: boolean
          video_url?: string | null
        }
        Update: {
          id?: number
          is_open?: boolean
          on_tv?: boolean
          video_url?: string | null
        }
        Relationships: []
      }
      tv_control: {
        Row: {
          hold: boolean
          id: number
          media_id: string | null
          sent_at: string
          view: string
        }
        Insert: {
          hold?: boolean
          id?: number
          media_id?: string | null
          sent_at?: string
          view?: string
        }
        Update: {
          hold?: boolean
          id?: number
          media_id?: string | null
          sent_at?: string
          view?: string
        }
        Relationships: []
      }
      weekly_schedules: {
        Row: {
          id: string
          published: boolean | null
          week_start: string
        }
        Insert: {
          id?: string
          published?: boolean | null
          week_start: string
        }
        Update: {
          id?: string
          published?: boolean | null
          week_start?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      is_admin: { Args: never; Returns: boolean }
      is_staff: { Args: never; Returns: boolean }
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
    Enums: {},
  },
} as const
