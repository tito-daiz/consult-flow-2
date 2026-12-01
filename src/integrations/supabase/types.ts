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
    PostgrestVersion: "14.18"
  }
  public: {
    Tables: {
      announcements: {
        Row: {
          active_until: string
          created_at: string
          created_by: string | null
          id: string
          text: string
        }
        ComputedFields: never
        Insert: {
          active_until: string
          created_at?: string
          created_by?: string | null
          id?: string
          text: string
        }
        Update: {
          active_until?: string
          created_at?: string
          created_by?: string | null
          id?: string
          text?: string
        }
        Relationships: []
      }
      evaluations: {
        Row: {
          comment: string | null
          created_at: string
          id: string
          rating: number
          referral: string | null
          student_email: string
          student_id: string | null
          student_name: string
          submitted_at: string
          target: string
          target_staff_id: string | null
        }
        ComputedFields: never
        Insert: {
          comment?: string | null
          created_at?: string
          id?: string
          rating: number
          referral?: string | null
          student_email: string
          student_id?: string | null
          student_name?: string
          submitted_at?: string
          target: string
          target_staff_id?: string | null
        }
        Update: {
          comment?: string | null
          created_at?: string
          id?: string
          rating?: number
          referral?: string | null
          student_email?: string
          student_id?: string | null
          student_name?: string
          submitted_at?: string
          target?: string
          target_staff_id?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "evaluations_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "evaluations_target_staff_id_fkey"
            columns: ["target_staff_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      feedback_ratings: {
        Row: {
          at: string
          id: string
          metric1: number | null
          metric2: number | null
          rating: number
          source: string
          student_id: string
          week: number | null
        }
        ComputedFields: never
        Insert: {
          at?: string
          id?: string
          metric1?: number | null
          metric2?: number | null
          rating: number
          source?: string
          student_id: string
          week?: number | null
        }
        Update: {
          at?: string
          id?: string
          metric1?: number | null
          metric2?: number | null
          rating?: number
          source?: string
          student_id?: string
          week?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "feedback_ratings_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      homework: {
        Row: {
          coach_feedback: string | null
          feedback_at: string | null
          feedback_edited_at: string | null
          feedback_edited_by: string | null
          feedback_edited_by_name: string | null
          feedback_focus_point: string | null
          feedback_video_url: string | null
          feedback_viewed_at: string | null
          file_name: string | null
          file_url: string | null
          id: string
          link: string | null
          review_status: string | null
          stuck_on: string | null
          student_id: string
          submitted_at: string
          week: number
          written: string | null
        }
        ComputedFields: never
        Insert: {
          coach_feedback?: string | null
          feedback_at?: string | null
          feedback_edited_at?: string | null
          feedback_edited_by?: string | null
          feedback_edited_by_name?: string | null
          feedback_focus_point?: string | null
          feedback_video_url?: string | null
          feedback_viewed_at?: string | null
          file_name?: string | null
          file_url?: string | null
          id?: string
          link?: string | null
          review_status?: string | null
          stuck_on?: string | null
          student_id: string
          submitted_at?: string
          week: number
          written?: string | null
        }
        Update: {
          coach_feedback?: string | null
          feedback_at?: string | null
          feedback_edited_at?: string | null
          feedback_edited_by?: string | null
          feedback_edited_by_name?: string | null
          feedback_focus_point?: string | null
          feedback_video_url?: string | null
          feedback_viewed_at?: string | null
          file_name?: string | null
          file_url?: string | null
          id?: string
          link?: string | null
          review_status?: string | null
          stuck_on?: string | null
          student_id?: string
          submitted_at?: string
          week?: number
          written?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "homework_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      interventions: {
        Row: {
          action: string | null
          at: string
          csm_id: string | null
          follow_up_date: string | null
          id: string
          outcome: string | null
          reason: string
          share_with_coach: boolean | null
          student_id: string
        }
        ComputedFields: never
        Insert: {
          action?: string | null
          at?: string
          csm_id?: string | null
          follow_up_date?: string | null
          id?: string
          outcome?: string | null
          reason: string
          share_with_coach?: boolean | null
          student_id: string
        }
        Update: {
          action?: string | null
          at?: string
          csm_id?: string | null
          follow_up_date?: string | null
          id?: string
          outcome?: string | null
          reason?: string
          share_with_coach?: boolean | null
          student_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "interventions_csm_id_fkey"
            columns: ["csm_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "interventions_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      session_notes: {
        Row: {
          action_items: string[] | null
          at: string
          coach_id: string | null
          id: string
          notes: string | null
          outcome: string
          progress: string
          recording_url: string | null
          shared_summary: string | null
          student_id: string
          week: number
        }
        ComputedFields: never
        Insert: {
          action_items?: string[] | null
          at?: string
          coach_id?: string | null
          id?: string
          notes?: string | null
          outcome: string
          progress: string
          recording_url?: string | null
          shared_summary?: string | null
          student_id: string
          week: number
        }
        Update: {
          action_items?: string[] | null
          at?: string
          coach_id?: string | null
          id?: string
          notes?: string | null
          outcome?: string
          progress?: string
          recording_url?: string | null
          shared_summary?: string | null
          student_id?: string
          week?: number
        }
        Relationships: [
          {
            foreignKeyName: "session_notes_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "session_notes_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      staff: {
        Row: {
          app_id: string | null
          color: string | null
          created_at: string | null
          email: string
          id: string
          is_test: boolean | null
          max_students: number | null
          name: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          app_id?: string | null
          color?: string | null
          created_at?: string | null
          email: string
          id?: string
          is_test?: boolean | null
          max_students?: number | null
          name: string
          role: Database["public"]["Enums"]["app_role"]
          user_id?: string | null
        }
        Update: {
          app_id?: string | null
          color?: string | null
          created_at?: string | null
          email?: string
          id?: string
          is_test?: boolean | null
          max_students?: number | null
          name?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string | null
        }
        Relationships: []
      }
      student_messages: {
        Row: {
          at: string
          id: string
          sender_id: string
          sender_name: string
          sender_role: string
          student_id: string
          text: string
        }
        ComputedFields: never
        Insert: {
          at?: string
          id?: string
          sender_id: string
          sender_name: string
          sender_role: string
          student_id: string
          text: string
        }
        Update: {
          at?: string
          id?: string
          sender_id?: string
          sender_name?: string
          sender_role?: string
          student_id?: string
          text?: string
        }
        Relationships: [
          {
            foreignKeyName: "student_messages_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      students: {
        Row: {
          additional_support: Json | null
          approvals: Json | null
          at_risk_since: string | null
          avg_session_rating: number | null
          booked_call: Json | null
          closer_notes: string | null
          coach_flag: Json | null
          coach_id: string | null
          comments: Json | null
          consent_growth: Json | null
          created_at: string | null
          csm_calls: Json | null
          csm_id: string | null
          current_week: number
          email: string
          followups: Json | null
          ghl_contact_id: string | null
          goal: string | null
          graduation_report: Json | null
          group_sessions: Json | null
          head_flags: Json | null
          health_reason: string | null
          health_signals: Json | null
          health_status: string
          id: string
          instalments: Json | null
          is_test: boolean | null
          last_activity_date: string | null
          last_login_date: string | null
          last_session_rating: number | null
          late_homework_count: number | null
          manual_unlock: Json | null
          messages: Json | null
          milestones: Json | null
          name: string
          no_show_count: number | null
          offboarding_checklist: Json | null
          onboarded: boolean | null
          onboarding_form_answers: Json | null
          onboarding_status: string | null
          onboarding_steps: Json | null
          outcomes: Json | null
          pause_request: Json | null
          paused_at: string | null
          paused_until: string | null
          payment_escalation: Json | null
          phone: string | null
          pipeline_stage: string | null
          program: string
          program_key: string | null
          program_status: string
          recovered_count: number | null
          refund_cases: Json | null
          start_date: string
          timezone: string | null
          updated_at: string | null
          user_id: string | null
          va_tasks: Json | null
          week_started_date: string
          week_status: string
          weeks_completed: number | null
          whatsapp_link: string | null
        }
        ComputedFields: never
        Insert: {
          additional_support?: Json | null
          approvals?: Json | null
          at_risk_since?: string | null
          avg_session_rating?: number | null
          booked_call?: Json | null
          closer_notes?: string | null
          coach_flag?: Json | null
          coach_id?: string | null
          comments?: Json | null
          consent_growth?: Json | null
          created_at?: string | null
          csm_calls?: Json | null
          csm_id?: string | null
          current_week?: number
          email: string
          followups?: Json | null
          ghl_contact_id?: string | null
          goal?: string | null
          graduation_report?: Json | null
          group_sessions?: Json | null
          head_flags?: Json | null
          health_reason?: string | null
          health_signals?: Json | null
          health_status?: string
          id?: string
          instalments?: Json | null
          is_test?: boolean | null
          last_activity_date?: string | null
          last_login_date?: string | null
          last_session_rating?: number | null
          late_homework_count?: number | null
          manual_unlock?: Json | null
          messages?: Json | null
          milestones?: Json | null
          name: string
          no_show_count?: number | null
          offboarding_checklist?: Json | null
          onboarded?: boolean | null
          onboarding_form_answers?: Json | null
          onboarding_status?: string | null
          onboarding_steps?: Json | null
          outcomes?: Json | null
          pause_request?: Json | null
          paused_at?: string | null
          paused_until?: string | null
          payment_escalation?: Json | null
          phone?: string | null
          pipeline_stage?: string | null
          program?: string
          program_key?: string | null
          program_status?: string
          recovered_count?: number | null
          refund_cases?: Json | null
          start_date: string
          timezone?: string | null
          updated_at?: string | null
          user_id?: string | null
          va_tasks?: Json | null
          week_started_date?: string
          week_status?: string
          weeks_completed?: number | null
          whatsapp_link?: string | null
        }
        Update: {
          additional_support?: Json | null
          approvals?: Json | null
          at_risk_since?: string | null
          avg_session_rating?: number | null
          booked_call?: Json | null
          closer_notes?: string | null
          coach_flag?: Json | null
          coach_id?: string | null
          comments?: Json | null
          consent_growth?: Json | null
          created_at?: string | null
          csm_calls?: Json | null
          csm_id?: string | null
          current_week?: number
          email?: string
          followups?: Json | null
          ghl_contact_id?: string | null
          goal?: string | null
          graduation_report?: Json | null
          group_sessions?: Json | null
          head_flags?: Json | null
          health_reason?: string | null
          health_signals?: Json | null
          health_status?: string
          id?: string
          instalments?: Json | null
          is_test?: boolean | null
          last_activity_date?: string | null
          last_login_date?: string | null
          last_session_rating?: number | null
          late_homework_count?: number | null
          manual_unlock?: Json | null
          messages?: Json | null
          milestones?: Json | null
          name?: string
          no_show_count?: number | null
          offboarding_checklist?: Json | null
          onboarded?: boolean | null
          onboarding_form_answers?: Json | null
          onboarding_status?: string | null
          onboarding_steps?: Json | null
          outcomes?: Json | null
          pause_request?: Json | null
          paused_at?: string | null
          paused_until?: string | null
          payment_escalation?: Json | null
          phone?: string | null
          pipeline_stage?: string | null
          program?: string
          program_key?: string | null
          program_status?: string
          recovered_count?: number | null
          refund_cases?: Json | null
          start_date?: string
          timezone?: string | null
          updated_at?: string | null
          user_id?: string | null
          va_tasks?: Json | null
          week_started_date?: string
          week_status?: string
          weeks_completed?: number | null
          whatsapp_link?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "students_coach_id_fkey"
            columns: ["coach_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "students_csm_id_fkey"
            columns: ["csm_id"]
            isOneToOne: false
            referencedRelation: "staff"
            referencedColumns: ["id"]
          },
        ]
      }
      time_requests: {
        Row: {
          id: string
          note: string | null
          preferred_times: string | null
          requested_at: string
          resolved_at: string | null
          status: string
          student_id: string
          week: number
        }
        ComputedFields: never
        Insert: {
          id?: string
          note?: string | null
          preferred_times?: string | null
          requested_at?: string
          resolved_at?: string | null
          status?: string
          student_id: string
          week: number
        }
        Update: {
          id?: string
          note?: string | null
          preferred_times?: string | null
          requested_at?: string
          resolved_at?: string | null
          status?: string
          student_id?: string
          week?: number
        }
        Relationships: [
          {
            foreignKeyName: "time_requests_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
      user_roles: {
        Row: {
          id: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          role: Database["public"]["Enums"]["app_role"]
          user_id: string
        }
        Update: {
          id?: string
          role?: Database["public"]["Enums"]["app_role"]
          user_id?: string
        }
        Relationships: []
      }
      wins: {
        Row: {
          at: string
          id: string
          student_id: string
          text: string
          week: number
        }
        ComputedFields: never
        Insert: {
          at?: string
          id?: string
          student_id: string
          text: string
          week: number
        }
        Update: {
          at?: string
          id?: string
          student_id?: string
          text?: string
          week?: number
        }
        Relationships: [
          {
            foreignKeyName: "wins_student_id_fkey"
            columns: ["student_id"]
            isOneToOne: false
            referencedRelation: "students"
            referencedColumns: ["id"]
          },
        ]
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      has_role: {
        Args: {
          _role: Database["public"]["Enums"]["app_role"]
          _user_id: string
        }
        Returns: boolean
      }
    }
    Enums: {
      app_role:
        | "admin"
        | "coach"
        | "csm"
        | "student"
        | "head_csm"
        | "va"
        | "head_coach"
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
      app_role: [
        "admin",
        "coach",
        "csm",
        "student",
        "head_csm",
        "va",
        "head_coach",
      ],
    },
  },
} as const
