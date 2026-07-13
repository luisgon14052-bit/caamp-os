export type WeekStatus = "draft" | "published"

export type Database = {
  public: {
    Tables: {
      coaches: {
        Row: {
          id: string
          name: string
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          is_active?: boolean
          created_at?: string
        }
        Relationships: []
      }
      workouts: {
        Row: {
          id: string
          name: string
          is_active: boolean
          created_at: string
        }
        Insert: {
          id?: string
          name: string
          is_active?: boolean
          created_at?: string
        }
        Update: {
          id?: string
          name?: string
          is_active?: boolean
          created_at?: string
        }
        Relationships: []
      }
      schedule_weeks: {
        Row: {
          id: string
          week_start: string
          status: WeekStatus
          published_at: string | null
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          week_start: string
          status?: WeekStatus
          published_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          week_start?: string
          status?: WeekStatus
          published_at?: string | null
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
      schedule_slots: {
        Row: {
          id: string
          week_id: string
          day_of_week: number
          start_time: string
          coach_id: string | null
          workout_id: string | null
          capacity: number
          sort_order: number
          created_at: string
          updated_at: string
        }
        Insert: {
          id?: string
          week_id: string
          day_of_week: number
          start_time: string
          coach_id?: string | null
          workout_id?: string | null
          capacity?: number
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Update: {
          id?: string
          week_id?: string
          day_of_week?: number
          start_time?: string
          coach_id?: string | null
          workout_id?: string | null
          capacity?: number
          sort_order?: number
          created_at?: string
          updated_at?: string
        }
        Relationships: []
      }
    }
    Views: Record<string, never>
    Functions: Record<string, never>
    Enums: Record<string, never>
    CompositeTypes: Record<string, never>
  }
}
