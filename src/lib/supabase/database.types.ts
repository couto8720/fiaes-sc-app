// Gerado por `npm run db:tipos` (scripts/gerar-tipos.mjs). Não editar à mão.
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
      adeptos: {
        Row: {
          criado_em: string
          escaloes: string[]
          id: string
          nome: string
          numero_socio: string | null
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          escaloes?: string[]
          id: string
          nome: string
          numero_socio?: string | null
        }
        Update: {
          criado_em?: string
          escaloes?: string[]
          id?: string
          nome?: string
          numero_socio?: string | null
        }
        Relationships: []
      }
      apuramentos_torneio: {
        Row: {
          created_at: string | null
          equipa_id: string
          id: string
          regra_id: string | null
          torneio_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          equipa_id: string
          id?: string
          regra_id?: string | null
          torneio_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          equipa_id?: string
          id?: string
          regra_id?: string | null
          torneio_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "apuramentos_torneio_equipa_id_fkey"
            columns: ["equipa_id"]
            isOneToOne: false
            referencedRelation: "equipas_torneio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apuramentos_torneio_regra_id_fkey"
            columns: ["regra_id"]
            isOneToOne: false
            referencedRelation: "regras_qualificacao_torneio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "apuramentos_torneio_torneio_id_fkey"
            columns: ["torneio_id"]
            isOneToOne: false
            referencedRelation: "torneios"
            referencedColumns: ["id"]
          },
        ]
      }
      audit_logs: {
        Row: {
          action: string
          created_at: string | null
          details: Json | null
          error_message: string | null
          id: number
          ip_address: string | null
          resource_id: string | null
          resource_type: string | null
          status: string
          user_agent: string | null
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          action: string
          created_at?: string | null
          details?: Json | null
          error_message?: string | null
          id?: number
          ip_address?: string | null
          resource_id?: string | null
          resource_type?: string | null
          status: string
          user_agent?: string | null
          user_id?: string | null
        }
        Update: {
          action?: string
          created_at?: string | null
          details?: Json | null
          error_message?: string | null
          id?: number
          ip_address?: string | null
          resource_id?: string | null
          resource_type?: string | null
          status?: string
          user_agent?: string | null
          user_id?: string | null
        }
        Relationships: []
      }
      classificacoes: {
        Row: {
          atualizado_em: string
          derrotas: number
          e_o_clube: boolean
          empates: number
          equipa: string
          escalao_id: string
          golos_marcados: number
          golos_sofridos: number
          id: string
          jogos: number
          pontos: number
          posicao: number
          vitorias: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          derrotas?: number
          e_o_clube?: boolean
          empates?: number
          equipa: string
          escalao_id: string
          golos_marcados?: number
          golos_sofridos?: number
          id?: string
          jogos?: number
          pontos?: number
          posicao: number
          vitorias?: number
        }
        Update: {
          atualizado_em?: string
          derrotas?: number
          e_o_clube?: boolean
          empates?: number
          equipa?: string
          escalao_id?: string
          golos_marcados?: number
          golos_sofridos?: number
          id?: string
          jogos?: number
          pontos?: number
          posicao?: number
          vitorias?: number
        }
        Relationships: [
          {
            foreignKeyName: "classificacoes_escalao_id_fkey"
            columns: ["escalao_id"]
            isOneToOne: false
            referencedRelation: "escaloes"
            referencedColumns: ["id"]
          },
        ]
      }
      clube_config: {
        Row: {
          cor_destaque: string
          cor_primaria: string
          cor_secundaria: string
          hashtag: string | null
          id: boolean
          logo_url: string | null
          nome: string
          nome_curto: string
        }
        ComputedFields: never
        Insert: {
          cor_destaque?: string
          cor_primaria?: string
          cor_secundaria?: string
          hashtag?: string | null
          id?: boolean
          logo_url?: string | null
          nome: string
          nome_curto: string
        }
        Update: {
          cor_destaque?: string
          cor_primaria?: string
          cor_secundaria?: string
          hashtag?: string | null
          id?: boolean
          logo_url?: string | null
          nome?: string
          nome_curto?: string
        }
        Relationships: []
      }
      confrontos_diretos: {
        Row: {
          criado_em: string
          equipa_1_id: string
          equipa_2_id: string
          fase_id: string
          id: string
          resultado: string | null
          torneio_id: string
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          equipa_1_id: string
          equipa_2_id: string
          fase_id: string
          id?: string
          resultado?: string | null
          torneio_id: string
        }
        Update: {
          criado_em?: string
          equipa_1_id?: string
          equipa_2_id?: string
          fase_id?: string
          id?: string
          resultado?: string | null
          torneio_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "confrontos_diretos_equipa_1_id_fkey"
            columns: ["equipa_1_id"]
            isOneToOne: false
            referencedRelation: "equipas_torneio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "confrontos_diretos_equipa_2_id_fkey"
            columns: ["equipa_2_id"]
            isOneToOne: false
            referencedRelation: "equipas_torneio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "confrontos_diretos_fase_id_fkey"
            columns: ["fase_id"]
            isOneToOne: false
            referencedRelation: "fases_torneio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "confrontos_diretos_torneio_id_fkey"
            columns: ["torneio_id"]
            isOneToOne: false
            referencedRelation: "torneios"
            referencedColumns: ["id"]
          },
        ]
      }
      criterios_torneio: {
        Row: {
          criterio: Database["public"]["Enums"]["criterio_classificacao"]
          direcao: string
          id: string
          ordem: number
          torneio_id: string
        }
        ComputedFields: never
        Insert: {
          criterio: Database["public"]["Enums"]["criterio_classificacao"]
          direcao?: string
          id?: string
          ordem: number
          torneio_id: string
        }
        Update: {
          criterio?: Database["public"]["Enums"]["criterio_classificacao"]
          direcao?: string
          id?: string
          ordem?: number
          torneio_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "criterios_torneio_torneio_id_fkey"
            columns: ["torneio_id"]
            isOneToOne: false
            referencedRelation: "torneios"
            referencedColumns: ["id"]
          },
        ]
      }
      equipas_torneio: {
        Row: {
          criado_em: string
          derrotas: number
          empates: number
          escalao_id: string | null
          fase_torneio_id: string
          golos_marcados: number
          golos_sofridos: number
          id: string
          jogos: number
          nome: string
          pontos: number
          posicao_grupo: number | null
          torneio_id: string
          vitorias: number
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          derrotas?: number
          empates?: number
          escalao_id?: string | null
          fase_torneio_id: string
          golos_marcados?: number
          golos_sofridos?: number
          id?: string
          jogos?: number
          nome: string
          pontos?: number
          posicao_grupo?: number | null
          torneio_id: string
          vitorias?: number
        }
        Update: {
          criado_em?: string
          derrotas?: number
          empates?: number
          escalao_id?: string | null
          fase_torneio_id?: string
          golos_marcados?: number
          golos_sofridos?: number
          id?: string
          jogos?: number
          nome?: string
          pontos?: number
          posicao_grupo?: number | null
          torneio_id?: string
          vitorias?: number
        }
        Relationships: [
          {
            foreignKeyName: "equipas_torneio_escalao_id_fkey"
            columns: ["escalao_id"]
            isOneToOne: false
            referencedRelation: "escaloes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipas_torneio_fase_torneio_id_fkey"
            columns: ["fase_torneio_id"]
            isOneToOne: false
            referencedRelation: "fases_torneio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "equipas_torneio_torneio_id_fkey"
            columns: ["torneio_id"]
            isOneToOne: false
            referencedRelation: "torneios"
            referencedColumns: ["id"]
          },
        ]
      }
      escaloes: {
        Row: {
          ativo: boolean
          competicao: string | null
          epoca: string
          id: string
          nome: string
          ordem: number
          slug: string
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          competicao?: string | null
          epoca: string
          id?: string
          nome: string
          ordem?: number
          slug: string
        }
        Update: {
          ativo?: boolean
          competicao?: string | null
          epoca?: string
          id?: string
          nome?: string
          ordem?: number
          slug?: string
        }
        Relationships: []
      }
      expulsoes: {
        Row: {
          atleta: string | null
          criado_em: string
          id: string
          jogo_id: string
          lado: string
          minuto: number | null
        }
        ComputedFields: never
        Insert: {
          atleta?: string | null
          criado_em?: string
          id?: string
          jogo_id: string
          lado: string
          minuto?: number | null
        }
        Update: {
          atleta?: string | null
          criado_em?: string
          id?: string
          jogo_id?: string
          lado?: string
          minuto?: number | null
        }
        Relationships: [
          {
            foreignKeyName: "expulsoes_jogo_id_fkey"
            columns: ["jogo_id"]
            isOneToOne: false
            referencedRelation: "jogos"
            referencedColumns: ["id"]
          },
        ]
      }
      fases_torneio: {
        Row: {
          bloqueada: boolean
          criado_em: string
          estado: Database["public"]["Enums"]["estado_torneio"]
          id: string
          nome: string
          numero_grupo: number | null
          tipo: Database["public"]["Enums"]["tipo_fase"]
          tipo_jogo: string | null
          torneio_id: string
        }
        ComputedFields: never
        Insert: {
          bloqueada?: boolean
          criado_em?: string
          estado?: Database["public"]["Enums"]["estado_torneio"]
          id?: string
          nome: string
          numero_grupo?: number | null
          tipo: Database["public"]["Enums"]["tipo_fase"]
          tipo_jogo?: string | null
          torneio_id: string
        }
        Update: {
          bloqueada?: boolean
          criado_em?: string
          estado?: Database["public"]["Enums"]["estado_torneio"]
          id?: string
          nome?: string
          numero_grupo?: number | null
          tipo?: Database["public"]["Enums"]["tipo_fase"]
          tipo_jogo?: string | null
          torneio_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "fases_torneio_torneio_id_fkey"
            columns: ["torneio_id"]
            isOneToOne: false
            referencedRelation: "torneios"
            referencedColumns: ["id"]
          },
        ]
      }
      golos: {
        Row: {
          criado_em: string
          id: string
          jogo_id: string
          marcador: string
          minuto: number | null
          penalti: boolean
        }
        ComputedFields: never
        Insert: {
          criado_em?: string
          id?: string
          jogo_id: string
          marcador: string
          minuto?: number | null
          penalti?: boolean
        }
        Update: {
          criado_em?: string
          id?: string
          jogo_id?: string
          marcador?: string
          minuto?: number | null
          penalti?: boolean
        }
        Relationships: [
          {
            foreignKeyName: "golos_jogo_id_fkey"
            columns: ["jogo_id"]
            isOneToOne: false
            referencedRelation: "jogos"
            referencedColumns: ["id"]
          },
        ]
      }
      jogos: {
        Row: {
          adversario: string
          adversario_logo_url: string | null
          atualizado_em: string
          atualizado_por: string | null
          competicao: string | null
          data_hora: string
          em_casa: boolean
          escalao_id: string
          estado: Database["public"]["Enums"]["estado_jogo"]
          estado_desde: string
          golos_adversario: number | null
          golos_clube: number | null
          id: string
          jornada: number | null
          local_id: string | null
          notas: string | null
        }
        ComputedFields: never
        Insert: {
          adversario: string
          adversario_logo_url?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          competicao?: string | null
          data_hora: string
          em_casa: boolean
          escalao_id: string
          estado?: Database["public"]["Enums"]["estado_jogo"]
          estado_desde?: string
          golos_adversario?: number | null
          golos_clube?: number | null
          id?: string
          jornada?: number | null
          local_id?: string | null
          notas?: string | null
        }
        Update: {
          adversario?: string
          adversario_logo_url?: string | null
          atualizado_em?: string
          atualizado_por?: string | null
          competicao?: string | null
          data_hora?: string
          em_casa?: boolean
          escalao_id?: string
          estado?: Database["public"]["Enums"]["estado_jogo"]
          estado_desde?: string
          golos_adversario?: number | null
          golos_clube?: number | null
          id?: string
          jornada?: number | null
          local_id?: string | null
          notas?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "jogos_escalao_id_fkey"
            columns: ["escalao_id"]
            isOneToOne: false
            referencedRelation: "escaloes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jogos_local_id_fkey"
            columns: ["local_id"]
            isOneToOne: false
            referencedRelation: "locais"
            referencedColumns: ["id"]
          },
        ]
      }
      jogos_torneio: {
        Row: {
          atualizado_em: string
          criado_em: string
          data_hora: string | null
          disputa: string | null
          equipa_1_id: string
          equipa_2_id: string
          estado: Database["public"]["Enums"]["estado_jogo"]
          fase_torneio_id: string | null
          golos_equipa_1: number | null
          golos_equipa_2: number | null
          id: string
          jogo_id: string | null
          local_id: string | null
          penaltis_equipa_1: number | null
          penaltis_equipa_2: number | null
          rodada: number | null
          torneio_id: string
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          criado_em?: string
          data_hora?: string | null
          disputa?: string | null
          equipa_1_id: string
          equipa_2_id: string
          estado?: Database["public"]["Enums"]["estado_jogo"]
          fase_torneio_id?: string | null
          golos_equipa_1?: number | null
          golos_equipa_2?: number | null
          id?: string
          jogo_id?: string | null
          local_id?: string | null
          penaltis_equipa_1?: number | null
          penaltis_equipa_2?: number | null
          rodada?: number | null
          torneio_id: string
        }
        Update: {
          atualizado_em?: string
          criado_em?: string
          data_hora?: string | null
          disputa?: string | null
          equipa_1_id?: string
          equipa_2_id?: string
          estado?: Database["public"]["Enums"]["estado_jogo"]
          fase_torneio_id?: string | null
          golos_equipa_1?: number | null
          golos_equipa_2?: number | null
          id?: string
          jogo_id?: string | null
          local_id?: string | null
          penaltis_equipa_1?: number | null
          penaltis_equipa_2?: number | null
          rodada?: number | null
          torneio_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "jogos_torneio_equipa_1_id_fkey"
            columns: ["equipa_1_id"]
            isOneToOne: false
            referencedRelation: "equipas_torneio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jogos_torneio_equipa_2_id_fkey"
            columns: ["equipa_2_id"]
            isOneToOne: false
            referencedRelation: "equipas_torneio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jogos_torneio_fase_torneio_id_fkey"
            columns: ["fase_torneio_id"]
            isOneToOne: false
            referencedRelation: "fases_torneio"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jogos_torneio_jogo_id_fkey"
            columns: ["jogo_id"]
            isOneToOne: false
            referencedRelation: "jogos"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jogos_torneio_local_id_fkey"
            columns: ["local_id"]
            isOneToOne: false
            referencedRelation: "locais"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "jogos_torneio_torneio_id_fkey"
            columns: ["torneio_id"]
            isOneToOne: false
            referencedRelation: "torneios"
            referencedColumns: ["id"]
          },
        ]
      }
      locais: {
        Row: {
          id: string
          maps_url: string | null
          morada: string | null
          nome: string
        }
        ComputedFields: never
        Insert: {
          id?: string
          maps_url?: string | null
          morada?: string | null
          nome: string
        }
        Update: {
          id?: string
          maps_url?: string | null
          morada?: string | null
          nome?: string
        }
        Relationships: []
      }
      mensagens_suporte: {
        Row: {
          criada_em: string
          email: string | null
          id: string
          mensagem: string
          resolvida: boolean
          tipo: string
          user_id: string | null
        }
        ComputedFields: never
        Insert: {
          criada_em?: string
          email?: string | null
          id?: string
          mensagem: string
          resolvida?: boolean
          tipo: string
          user_id?: string | null
        }
        Update: {
          criada_em?: string
          email?: string | null
          id?: string
          mensagem?: string
          resolvida?: boolean
          tipo?: string
          user_id?: string | null
        }
        Relationships: []
      }
      perfis: {
        Row: {
          ativo: boolean
          email: string | null
          id: string
          nome: string
          papel: Database["public"]["Enums"]["papel_admin"]
        }
        ComputedFields: never
        Insert: {
          ativo?: boolean
          email?: string | null
          id: string
          nome: string
          papel?: Database["public"]["Enums"]["papel_admin"]
        }
        Update: {
          ativo?: boolean
          email?: string | null
          id?: string
          nome?: string
          papel?: Database["public"]["Enums"]["papel_admin"]
        }
        Relationships: []
      }
      perfis_escaloes: {
        Row: {
          escalao_id: string
          perfil_id: string
        }
        ComputedFields: never
        Insert: {
          escalao_id: string
          perfil_id: string
        }
        Update: {
          escalao_id?: string
          perfil_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "perfis_escaloes_escalao_id_fkey"
            columns: ["escalao_id"]
            isOneToOne: false
            referencedRelation: "escaloes"
            referencedColumns: ["id"]
          },
          {
            foreignKeyName: "perfis_escaloes_perfil_id_fkey"
            columns: ["perfil_id"]
            isOneToOne: false
            referencedRelation: "perfis"
            referencedColumns: ["id"]
          },
        ]
      }
      rate_limits: {
        Row: {
          attempts: number
          created_at: string | null
          key: string
          reset_at: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          attempts?: number
          created_at?: string | null
          key: string
          reset_at: string
          updated_at?: string | null
        }
        Update: {
          attempts?: number
          created_at?: string | null
          key?: string
          reset_at?: string
          updated_at?: string | null
        }
        Relationships: []
      }
      regras_qualificacao_torneio: {
        Row: {
          created_at: string | null
          criterio: string
          descricao: string | null
          id: string
          nome: string
          num_equipas: number
          ordem: number
          posicoes: Json | null
          tipo: string
          torneio_id: string
          updated_at: string | null
        }
        ComputedFields: never
        Insert: {
          created_at?: string | null
          criterio: string
          descricao?: string | null
          id?: string
          nome: string
          num_equipas: number
          ordem: number
          posicoes?: Json | null
          tipo: string
          torneio_id: string
          updated_at?: string | null
        }
        Update: {
          created_at?: string | null
          criterio?: string
          descricao?: string | null
          id?: string
          nome?: string
          num_equipas?: number
          ordem?: number
          posicoes?: Json | null
          tipo?: string
          torneio_id?: string
          updated_at?: string | null
        }
        Relationships: [
          {
            foreignKeyName: "regras_qualificacao_torneio_torneio_id_fkey"
            columns: ["torneio_id"]
            isOneToOne: false
            referencedRelation: "torneios"
            referencedColumns: ["id"]
          },
        ]
      }
      torneios: {
        Row: {
          atualizado_em: string
          avancar_por_grupo: number | null
          classificacao_direta: boolean
          criado_em: string
          criado_por: string
          data_fim: string | null
          data_inicio: string | null
          descricao: string | null
          empate_pontos: number
          equipas_por_grupo: number | null
          escalao_id: string | null
          estado: Database["public"]["Enums"]["estado_torneio"]
          formato: Database["public"]["Enums"]["formato_torneio"]
          id: string
          nome: string
          num_grupos: number | null
          tem_quinto_lugar: boolean
          tem_setimo_lugar: boolean
          tem_terceiro_lugar: boolean | null
          vitoria_pontos: number
        }
        ComputedFields: never
        Insert: {
          atualizado_em?: string
          avancar_por_grupo?: number | null
          classificacao_direta?: boolean
          criado_em?: string
          criado_por: string
          data_fim?: string | null
          data_inicio?: string | null
          descricao?: string | null
          empate_pontos?: number
          equipas_por_grupo?: number | null
          escalao_id?: string | null
          estado?: Database["public"]["Enums"]["estado_torneio"]
          formato: Database["public"]["Enums"]["formato_torneio"]
          id?: string
          nome: string
          num_grupos?: number | null
          tem_quinto_lugar?: boolean
          tem_setimo_lugar?: boolean
          tem_terceiro_lugar?: boolean | null
          vitoria_pontos?: number
        }
        Update: {
          atualizado_em?: string
          avancar_por_grupo?: number | null
          classificacao_direta?: boolean
          criado_em?: string
          criado_por?: string
          data_fim?: string | null
          data_inicio?: string | null
          descricao?: string | null
          empate_pontos?: number
          equipas_por_grupo?: number | null
          escalao_id?: string | null
          estado?: Database["public"]["Enums"]["estado_torneio"]
          formato?: Database["public"]["Enums"]["formato_torneio"]
          id?: string
          nome?: string
          num_grupos?: number | null
          tem_quinto_lugar?: boolean
          tem_setimo_lugar?: boolean
          tem_terceiro_lugar?: boolean | null
          vitoria_pontos?: number
        }
        Relationships: [
          {
            foreignKeyName: "torneios_escalao_id_fkey"
            columns: ["escalao_id"]
            isOneToOne: false
            referencedRelation: "escaloes"
            referencedColumns: ["id"]
          },
        ]
      }
      webhook_logs: {
        Row: {
          created_at: string
          error_message: string | null
          event_data: NonNullable<Json>
          event_type: string
          id: string
          response_body: string | null
          response_status: number | null
          success: boolean | null
          webhook_id: string
        }
        ComputedFields: never
        Insert: {
          created_at?: string
          error_message?: string | null
          event_data: NonNullable<Json>
          event_type: string
          id?: string
          response_body?: string | null
          response_status?: number | null
          success?: boolean | null
          webhook_id: string
        }
        Update: {
          created_at?: string
          error_message?: string | null
          event_data?: NonNullable<Json>
          event_type?: string
          id?: string
          response_body?: string | null
          response_status?: number | null
          success?: boolean | null
          webhook_id?: string
        }
        Relationships: [
          {
            foreignKeyName: "webhook_logs_webhook_id_fkey"
            columns: ["webhook_id"]
            isOneToOne: false
            referencedRelation: "webhooks"
            referencedColumns: ["id"]
          },
        ]
      }
      webhooks: {
        Row: {
          active: boolean | null
          created_at: string
          created_by: string
          event_type: string
          id: string
          secret: string | null
          updated_at: string
          url: string
        }
        ComputedFields: never
        Insert: {
          active?: boolean | null
          created_at?: string
          created_by: string
          event_type: string
          id?: string
          secret?: string | null
          updated_at?: string
          url: string
        }
        Update: {
          active?: boolean | null
          created_at?: string
          created_by?: string
          event_type?: string
          id?: string
          secret?: string | null
          updated_at?: string
          url?: string
        }
        Relationships: []
      }
    }
    Views: {
      [_ in never]: never
    }
    Functions: {
      abreviar_nome: { Args: { nome: string }; Returns: string }
      apagar_minha_conta: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      cleanup_expired_rate_limits: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      cleanup_old_audit_logs: {
        Args: Record<PropertyKey, never>
        Returns: undefined
      }
      is_admin_ativo: { Args: Record<PropertyKey, never>; Returns: boolean }
      is_super_admin: { Args: Record<PropertyKey, never>; Returns: boolean }
      pode_editar_escalao: { Args: { e: string }; Returns: boolean }
      pode_editar_jogo: { Args: { j: string }; Returns: boolean }
      substituir_classificacao: {
        Args: { p_escalao: string; p_linhas: Json }
        Returns: undefined
      }
    }
    Enums: {
      criterio_classificacao:
        | "pontos"
        | "diferenca_golo"
        | "golo_marcado"
        | "confronto_direto"
        | "sorteio"
      estado_jogo:
        | "agendado"
        | "primeira_parte"
        | "intervalo"
        | "segunda_parte"
        | "final"
        | "adiado"
        | "cancelado"
      estado_torneio:
        | "planejamento"
        | "em_curso"
        | "fase_grupos"
        | "fase_eliminatoria"
        | "terminado"
      formato_torneio:
        | "grupos"
        | "eliminatoria"
        | "grupos_eliminatoria"
        | "suico"
      papel_admin: "super_admin" | "treinador"
      tipo_fase: "grupo" | "eliminatoria"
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
      criterio_classificacao: [
        "pontos",
        "diferenca_golo",
        "golo_marcado",
        "confronto_direto",
        "sorteio",
      ],
      estado_jogo: [
        "agendado",
        "primeira_parte",
        "intervalo",
        "segunda_parte",
        "final",
        "adiado",
        "cancelado",
      ],
      estado_torneio: [
        "planejamento",
        "em_curso",
        "fase_grupos",
        "fase_eliminatoria",
        "terminado",
      ],
      formato_torneio: [
        "grupos",
        "eliminatoria",
        "grupos_eliminatoria",
        "suico",
      ],
      papel_admin: ["super_admin", "treinador"],
      tipo_fase: ["grupo", "eliminatoria"],
    },
  },
} as const

// ----- Nomes curtos usados na app -----
type Linha<T extends keyof Database["public"]["Tables"]> = Database["public"]["Tables"][T]["Row"];

export type EstadoJogo = Database["public"]["Enums"]["estado_jogo"];
export type PapelAdmin = Database["public"]["Enums"]["papel_admin"];

export type Jogo = Linha<"jogos">;
export type Escalao = Linha<"escaloes">;
export type Local = Linha<"locais">;
export type Classificacao = Linha<"classificacoes">;
export type ClubeConfig = Linha<"clube_config">;
export type Perfil = Linha<"perfis">;
export type GoloLinha = Linha<"golos">;
export type ExpulsaoLinha = Linha<"expulsoes">;
export type Adepto = Linha<"adeptos">;
export type Torneio = Linha<"torneios">;
export type EquipaTorneio = Linha<"equipas_torneio">;
export type JogoTorneio = Linha<"jogos_torneio">;
export type FaseTorneio = Linha<"fases_torneio">;
export type RegraQualificacao = Linha<"regras_qualificacao_torneio">;
export type ApuramentoTorneio = Linha<"apuramentos_torneio">;
