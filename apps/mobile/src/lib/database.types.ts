export type Json = string | number | boolean | null | { [key: string]: Json | undefined } | Json[];

export type Database = {
  public: {
    Tables: {
      admins: {
        Row: {
          created_at: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'admins_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      age_refusals: {
        Row: {
          created_at: string;
          email_hash: string;
        };
        Insert: {
          created_at?: string;
          email_hash: string;
        };
        Update: {
          created_at?: string;
          email_hash?: string;
        };
        Relationships: [];
      };
      analytics_events: {
        Row: {
          created_at: string;
          event_name: string;
          id: string;
          props: Json;
          user_id: string | null;
        };
        Insert: {
          created_at?: string;
          event_name: string;
          id?: string;
          props?: Json;
          user_id?: string | null;
        };
        Update: {
          created_at?: string;
          event_name?: string;
          id?: string;
          props?: Json;
          user_id?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'analytics_events_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      cars: {
        Row: {
          created_at: string;
          id: string;
          make: string | null;
          model: string | null;
          nickname: string | null;
          owner_id: string;
          photo_url: string | null;
          year: number | null;
        };
        Insert: {
          created_at?: string;
          id?: string;
          make?: string | null;
          model?: string | null;
          nickname?: string | null;
          owner_id: string;
          photo_url?: string | null;
          year?: number | null;
        };
        Update: {
          created_at?: string;
          id?: string;
          make?: string | null;
          model?: string | null;
          nickname?: string | null;
          owner_id?: string;
          photo_url?: string | null;
          year?: number | null;
        };
        Relationships: [
          {
            foreignKeyName: 'cars_owner_id_fkey';
            columns: ['owner_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      conversation_clears: {
        Row: {
          cleared_at: string;
          conversation_id: string;
          user_id: string;
        };
        Insert: {
          cleared_at?: string;
          conversation_id: string;
          user_id: string;
        };
        Update: {
          cleared_at?: string;
          conversation_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'conversation_clears_conversation_id_user_id_fkey';
            columns: ['conversation_id', 'user_id'];
            isOneToOne: true;
            referencedRelation: 'conversation_members';
            referencedColumns: ['conversation_id', 'user_id'];
          },
        ];
      };
      conversation_members: {
        Row: {
          added_at: string | null;
          conversation_id: string;
          joined_at: string;
          last_read_at: string | null;
          role: string;
          user_id: string;
        };
        Insert: {
          added_at?: string | null;
          conversation_id: string;
          joined_at?: string;
          last_read_at?: string | null;
          role?: string;
          user_id: string;
        };
        Update: {
          added_at?: string | null;
          conversation_id?: string;
          joined_at?: string;
          last_read_at?: string | null;
          role?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'conversation_members_conversation_id_fkey';
            columns: ['conversation_id'];
            isOneToOne: false;
            referencedRelation: 'conversations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'conversation_members_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      conversation_mutes: {
        Row: {
          conversation_id: string;
          created_at: string;
          muted_until: string;
          user_id: string;
        };
        Insert: {
          conversation_id: string;
          created_at?: string;
          muted_until: string;
          user_id: string;
        };
        Update: {
          conversation_id?: string;
          created_at?: string;
          muted_until?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'conversation_mutes_conversation_id_user_id_fkey';
            columns: ['conversation_id', 'user_id'];
            isOneToOne: true;
            referencedRelation: 'conversation_members';
            referencedColumns: ['conversation_id', 'user_id'];
          },
        ];
      };
      conversations: {
        Row: {
          avatar_path: string | null;
          created_at: string;
          id: string;
          is_group: boolean;
          name: string | null;
        };
        Insert: {
          avatar_path?: string | null;
          created_at?: string;
          id?: string;
          is_group?: boolean;
          name?: string | null;
        };
        Update: {
          avatar_path?: string | null;
          created_at?: string;
          id?: string;
          is_group?: boolean;
          name?: string | null;
        };
        Relationships: [];
      };
      delete_account_attempts: {
        Row: {
          attempted_at: string;
          id: number;
          user_id: string;
        };
        Insert: {
          attempted_at?: string;
          id?: never;
          user_id: string;
        };
        Update: {
          attempted_at?: string;
          id?: never;
          user_id?: string;
        };
        Relationships: [];
      };
      friendships: {
        Row: {
          addressee_id: string;
          blocked_by: string | null;
          created_at: string;
          id: string;
          requester_id: string;
          responded_at: string | null;
          status: string;
          user_a: string | null;
          user_b: string | null;
        };
        Insert: {
          addressee_id: string;
          blocked_by?: string | null;
          created_at?: string;
          id?: string;
          requester_id: string;
          responded_at?: string | null;
          status?: string;
          user_a?: string | null;
          user_b?: string | null;
        };
        Update: {
          addressee_id?: string;
          blocked_by?: string | null;
          created_at?: string;
          id?: string;
          requester_id?: string;
          responded_at?: string | null;
          status?: string;
          user_a?: string | null;
          user_b?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'friendships_addressee_id_fkey';
            columns: ['addressee_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'friendships_blocked_by_fkey';
            columns: ['blocked_by'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'friendships_requester_id_fkey';
            columns: ['requester_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      heat_points: {
        Row: {
          cell_lat: number;
          cell_lng: number;
          seen_at: string;
          user_id: string;
        };
        Insert: {
          cell_lat: number;
          cell_lng: number;
          seen_at?: string;
          user_id: string;
        };
        Update: {
          cell_lat?: number;
          cell_lng?: number;
          seen_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'heat_points_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      hidden_suggestions: {
        Row: {
          created_at: string;
          hidden_id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          hidden_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          hidden_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'hidden_suggestions_hidden_id_fkey';
            columns: ['hidden_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'hidden_suggestions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      locations: {
        Row: {
          approximate_enabled: boolean;
          heading: number | null;
          hidden_until: string | null;
          lat: number | null;
          lng: number | null;
          moving: boolean;
          sharing_enabled: boolean;
          sharing_until: string | null;
          status_expires_at: string | null;
          status_set_at: string | null;
          status_text: string | null;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          approximate_enabled?: boolean;
          heading?: number | null;
          hidden_until?: string | null;
          lat?: number | null;
          lng?: number | null;
          moving?: boolean;
          sharing_enabled?: boolean;
          sharing_until?: string | null;
          status_expires_at?: string | null;
          status_set_at?: string | null;
          status_text?: string | null;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          approximate_enabled?: boolean;
          heading?: number | null;
          hidden_until?: string | null;
          lat?: number | null;
          lng?: number | null;
          moving?: boolean;
          sharing_enabled?: boolean;
          sharing_until?: string | null;
          status_expires_at?: string | null;
          status_set_at?: string | null;
          status_text?: string | null;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'locations_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      meetup_checkins: {
        Row: {
          checked_in_at: string;
          meetup_id: string;
          user_id: string;
        };
        Insert: {
          checked_in_at?: string;
          meetup_id: string;
          user_id: string;
        };
        Update: {
          checked_in_at?: string;
          meetup_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'meetup_checkins_meetup_id_fkey';
            columns: ['meetup_id'];
            isOneToOne: false;
            referencedRelation: 'meetups';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'meetup_checkins_meetup_id_fkey';
            columns: ['meetup_id'];
            isOneToOne: false;
            referencedRelation: 'meetups_with_stats';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'meetup_checkins_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      meetup_interests: {
        Row: {
          created_at: string;
          meetup_id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          meetup_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          meetup_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'meetup_interests_meetup_id_fkey';
            columns: ['meetup_id'];
            isOneToOne: false;
            referencedRelation: 'meetups';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'meetup_interests_meetup_id_fkey';
            columns: ['meetup_id'];
            isOneToOne: false;
            referencedRelation: 'meetups_with_stats';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'meetup_interests_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      meetup_invites: {
        Row: {
          created_at: string;
          invitee_id: string;
          inviter_id: string;
          meetup_id: string;
          status: string;
        };
        Insert: {
          created_at?: string;
          invitee_id: string;
          inviter_id: string;
          meetup_id: string;
          status?: string;
        };
        Update: {
          created_at?: string;
          invitee_id?: string;
          inviter_id?: string;
          meetup_id?: string;
          status?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'meetup_invites_invitee_id_fkey';
            columns: ['invitee_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'meetup_invites_inviter_id_fkey';
            columns: ['inviter_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'meetup_invites_meetup_id_fkey';
            columns: ['meetup_id'];
            isOneToOne: false;
            referencedRelation: 'meetups';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'meetup_invites_meetup_id_fkey';
            columns: ['meetup_id'];
            isOneToOne: false;
            referencedRelation: 'meetups_with_stats';
            referencedColumns: ['id'];
          },
        ];
      };
      meetups: {
        Row: {
          created_at: string;
          creator_id: string;
          description: string | null;
          id: string;
          lat: number;
          lng: number;
          starts_at: string;
          title: string;
          vibe: string;
        };
        Insert: {
          created_at?: string;
          creator_id: string;
          description?: string | null;
          id?: string;
          lat: number;
          lng: number;
          starts_at: string;
          title: string;
          vibe?: string;
        };
        Update: {
          created_at?: string;
          creator_id?: string;
          description?: string | null;
          id?: string;
          lat?: number;
          lng?: number;
          starts_at?: string;
          title?: string;
          vibe?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'meetups_creator_id_fkey';
            columns: ['creator_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      message_reactions: {
        Row: {
          created_at: string;
          emoji: string;
          message_id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          emoji: string;
          message_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          emoji?: string;
          message_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'message_reactions_message_id_fkey';
            columns: ['message_id'];
            isOneToOne: false;
            referencedRelation: 'messages';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'message_reactions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      messages: {
        Row: {
          body: string;
          conversation_id: string;
          created_at: string;
          id: string;
          image_path: string | null;
          meetup_id: string | null;
          post_id: string | null;
          reply_to_id: string | null;
          sender_id: string;
        };
        Insert: {
          body: string;
          conversation_id: string;
          created_at?: string;
          id?: string;
          image_path?: string | null;
          meetup_id?: string | null;
          post_id?: string | null;
          reply_to_id?: string | null;
          sender_id: string;
        };
        Update: {
          body?: string;
          conversation_id?: string;
          created_at?: string;
          id?: string;
          image_path?: string | null;
          meetup_id?: string | null;
          post_id?: string | null;
          reply_to_id?: string | null;
          sender_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'messages_conversation_id_fkey';
            columns: ['conversation_id'];
            isOneToOne: false;
            referencedRelation: 'conversations';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'messages_meetup_id_fkey';
            columns: ['meetup_id'];
            isOneToOne: false;
            referencedRelation: 'meetups';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'messages_meetup_id_fkey';
            columns: ['meetup_id'];
            isOneToOne: false;
            referencedRelation: 'meetups_with_stats';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'messages_post_id_fkey';
            columns: ['post_id'];
            isOneToOne: false;
            referencedRelation: 'posts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'messages_reply_to_fkey';
            columns: ['conversation_id', 'reply_to_id'];
            isOneToOne: false;
            referencedRelation: 'messages';
            referencedColumns: ['conversation_id', 'id'];
          },
          {
            foreignKeyName: 'messages_sender_id_fkey';
            columns: ['sender_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      notification_seen: {
        Row: {
          seen_until: string;
          user_id: string;
        };
        Insert: {
          seen_until: string;
          user_id: string;
        };
        Update: {
          seen_until?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notification_seen_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      notification_settings: {
        Row: {
          comments: boolean;
          friend_requests: boolean;
          meets: boolean;
          messages: boolean;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          comments?: boolean;
          friend_requests?: boolean;
          meets?: boolean;
          messages?: boolean;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          comments?: boolean;
          friend_requests?: boolean;
          meets?: boolean;
          messages?: boolean;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notification_settings_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      notifications: {
        Row: {
          actor_id: string;
          comment_id: string | null;
          created_at: string;
          expires_at: string;
          friendship_id: string | null;
          id: string;
          kind: string;
          meetup_id: string | null;
          post_id: string | null;
          recipient_id: string;
        };
        Insert: {
          actor_id: string;
          comment_id?: string | null;
          created_at?: string;
          expires_at?: string;
          friendship_id?: string | null;
          id?: string;
          kind: string;
          meetup_id?: string | null;
          post_id?: string | null;
          recipient_id: string;
        };
        Update: {
          actor_id?: string;
          comment_id?: string | null;
          created_at?: string;
          expires_at?: string;
          friendship_id?: string | null;
          id?: string;
          kind?: string;
          meetup_id?: string | null;
          post_id?: string | null;
          recipient_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'notifications_actor_id_fkey';
            columns: ['actor_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notifications_comment_id_fkey';
            columns: ['comment_id'];
            isOneToOne: false;
            referencedRelation: 'post_comments';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notifications_friendship_id_fkey';
            columns: ['friendship_id'];
            isOneToOne: false;
            referencedRelation: 'friendships';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notifications_meetup_id_fkey';
            columns: ['meetup_id'];
            isOneToOne: false;
            referencedRelation: 'meetups';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notifications_post_id_fkey';
            columns: ['post_id'];
            isOneToOne: false;
            referencedRelation: 'posts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'notifications_recipient_id_fkey';
            columns: ['recipient_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      polare_lookups: {
        Row: {
          expires_at: string;
          finder_id: string;
          found_id: string;
        };
        Insert: {
          expires_at?: string;
          finder_id: string;
          found_id: string;
        };
        Update: {
          expires_at?: string;
          finder_id?: string;
          found_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'polare_lookups_finder_id_fkey';
            columns: ['finder_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'polare_lookups_found_id_fkey';
            columns: ['found_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      post_comments: {
        Row: {
          author_id: string;
          body: string;
          created_at: string;
          id: string;
          post_id: string;
        };
        Insert: {
          author_id: string;
          body: string;
          created_at?: string;
          id?: string;
          post_id: string;
        };
        Update: {
          author_id?: string;
          body?: string;
          created_at?: string;
          id?: string;
          post_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'post_comments_author_id_fkey';
            columns: ['author_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'post_comments_post_id_fkey';
            columns: ['post_id'];
            isOneToOne: false;
            referencedRelation: 'posts';
            referencedColumns: ['id'];
          },
        ];
      };
      post_places: {
        Row: {
          author_id: string;
          created_at: string;
          expires_at: string;
          lat: number;
          lng: number;
          post_id: string;
        };
        Insert: {
          author_id: string;
          created_at?: string;
          expires_at?: string;
          lat: number;
          lng: number;
          post_id: string;
        };
        Update: {
          author_id?: string;
          created_at?: string;
          expires_at?: string;
          lat?: number;
          lng?: number;
          post_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'post_places_author_id_fkey';
            columns: ['author_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'post_places_post_id_fkey';
            columns: ['post_id'];
            isOneToOne: true;
            referencedRelation: 'posts';
            referencedColumns: ['id'];
          },
        ];
      };
      post_reactions: {
        Row: {
          created_at: string;
          emoji: string;
          post_id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          emoji: string;
          post_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          emoji?: string;
          post_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'post_reactions_post_id_fkey';
            columns: ['post_id'];
            isOneToOne: false;
            referencedRelation: 'posts';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'post_reactions_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      posts: {
        Row: {
          author_id: string;
          body: string | null;
          car_id: string | null;
          created_at: string;
          edited_at: string | null;
          id: string;
          image_url: string | null;
        };
        Insert: {
          author_id: string;
          body?: string | null;
          car_id?: string | null;
          created_at?: string;
          edited_at?: string | null;
          id?: string;
          image_url?: string | null;
        };
        Update: {
          author_id?: string;
          body?: string | null;
          car_id?: string | null;
          created_at?: string;
          edited_at?: string | null;
          id?: string;
          image_url?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'posts_author_id_fkey';
            columns: ['author_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'posts_car_id_fkey';
            columns: ['car_id'];
            isOneToOne: false;
            referencedRelation: 'cars';
            referencedColumns: ['id'];
          },
        ];
      };
      privacy_settings: {
        Row: {
          suggest_me: boolean;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          suggest_me?: boolean;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          suggest_me?: boolean;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'privacy_settings_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      problem_reports: {
        Row: {
          app_version: string | null;
          created_at: string;
          device: string | null;
          expires_at: string;
          id: string;
          mailed_at: string | null;
          message: string;
          reporter_id: string;
          screen: string | null;
          screenshot_path: string | null;
        };
        Insert: {
          app_version?: string | null;
          created_at?: string;
          device?: string | null;
          expires_at?: string;
          id?: string;
          mailed_at?: string | null;
          message: string;
          reporter_id: string;
          screen?: string | null;
          screenshot_path?: string | null;
        };
        Update: {
          app_version?: string | null;
          created_at?: string;
          device?: string | null;
          expires_at?: string;
          id?: string;
          mailed_at?: string | null;
          message?: string;
          reporter_id?: string;
          screen?: string | null;
          screenshot_path?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'problem_reports_reporter_id_fkey';
            columns: ['reporter_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      profile_bios: {
        Row: {
          bio: string;
          updated_at: string;
          user_id: string;
        };
        Insert: {
          bio: string;
          updated_at?: string;
          user_id: string;
        };
        Update: {
          bio?: string;
          updated_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'profile_bios_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      profiles: {
        Row: {
          avatar_url: string | null;
          created_at: string;
          display_name: string;
          id: string;
          onboarded_at: string | null;
          username: string;
        };
        Insert: {
          avatar_url?: string | null;
          created_at?: string;
          display_name: string;
          id: string;
          onboarded_at?: string | null;
          username: string;
        };
        Update: {
          avatar_url?: string | null;
          created_at?: string;
          display_name?: string;
          id?: string;
          onboarded_at?: string | null;
          username?: string;
        };
        Relationships: [];
      };
      push_tokens: {
        Row: {
          created_at: string;
          id: string;
          platform: string;
          token: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          id?: string;
          platform: string;
          token: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          id?: string;
          platform?: string;
          token?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'push_tokens_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      rate_limit_attempts: {
        Row: {
          attempted_at: string;
          id: number;
          ip_hash: string;
          scope: string;
        };
        Insert: {
          attempted_at?: string;
          id?: never;
          ip_hash: string;
          scope: string;
        };
        Update: {
          attempted_at?: string;
          id?: never;
          ip_hash?: string;
          scope?: string;
        };
        Relationships: [];
      };
      report_mails: {
        Row: {
          id: number;
          report_id: string;
          reporter_id: string;
          sent_at: string;
        };
        Insert: {
          id?: never;
          report_id: string;
          reporter_id: string;
          sent_at?: string;
        };
        Update: {
          id?: never;
          report_id?: string;
          reporter_id?: string;
          sent_at?: string;
        };
        Relationships: [];
      };
      reports: {
        Row: {
          created_at: string;
          details: string | null;
          id: string;
          mailed_at: string | null;
          reason: string;
          reported_user_id: string | null;
          reporter_id: string;
          snapshot: string | null;
          status: string;
          target_id: string;
          target_type: string;
        };
        Insert: {
          created_at?: string;
          details?: string | null;
          id?: string;
          mailed_at?: string | null;
          reason: string;
          reported_user_id?: string | null;
          reporter_id?: string;
          snapshot?: string | null;
          status?: string;
          target_id: string;
          target_type: string;
        };
        Update: {
          created_at?: string;
          details?: string | null;
          id?: string;
          mailed_at?: string | null;
          reason?: string;
          reported_user_id?: string | null;
          reporter_id?: string;
          snapshot?: string | null;
          status?: string;
          target_id?: string;
          target_type?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'reports_reported_user_id_fkey';
            columns: ['reported_user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'reports_reporter_id_fkey';
            columns: ['reporter_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      spot_photos: {
        Row: {
          author_id: string;
          created_at: string;
          expires_at: string;
          id: string;
          path: string;
          spot_id: string;
        };
        Insert: {
          author_id: string;
          created_at?: string;
          expires_at?: string;
          id?: string;
          path: string;
          spot_id: string;
        };
        Update: {
          author_id?: string;
          created_at?: string;
          expires_at?: string;
          id?: string;
          path?: string;
          spot_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'spot_photos_author_id_fkey';
            columns: ['author_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'spot_photos_spot_id_fkey';
            columns: ['spot_id'];
            isOneToOne: false;
            referencedRelation: 'spots';
            referencedColumns: ['id'];
          },
        ];
      };
      spot_votes: {
        Row: {
          created_at: string;
          gone: boolean;
          spot_id: string;
          user_id: string;
        };
        Insert: {
          created_at?: string;
          gone: boolean;
          spot_id: string;
          user_id: string;
        };
        Update: {
          created_at?: string;
          gone?: boolean;
          spot_id?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'spot_votes_spot_id_fkey';
            columns: ['spot_id'];
            isOneToOne: false;
            referencedRelation: 'spots';
            referencedColumns: ['id'];
          },
          {
            foreignKeyName: 'spot_votes_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      spots: {
        Row: {
          created_at: string;
          creator_id: string;
          expires_at: string;
          id: string;
          kind: string;
          lat: number;
          lng: number;
          name: string | null;
          visibility: string;
          warning_type: string | null;
        };
        Insert: {
          created_at?: string;
          creator_id: string;
          expires_at?: string;
          id?: string;
          kind: string;
          lat: number;
          lng: number;
          name?: string | null;
          visibility?: string;
          warning_type?: string | null;
        };
        Update: {
          created_at?: string;
          creator_id?: string;
          expires_at?: string;
          id?: string;
          kind?: string;
          lat?: number;
          lng?: number;
          name?: string | null;
          visibility?: string;
          warning_type?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'spots_creator_id_fkey';
            columns: ['creator_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
      storage_cleanup: {
        Row: {
          bucket: string;
          path: string;
          queued_at: string;
        };
        Insert: {
          bucket: string;
          path: string;
          queued_at?: string;
        };
        Update: {
          bucket?: string;
          path?: string;
          queued_at?: string;
        };
        Relationships: [];
      };
      user_ages: {
        Row: {
          birth_year: number;
          created_at: string;
          user_id: string;
        };
        Insert: {
          birth_year: number;
          created_at?: string;
          user_id: string;
        };
        Update: {
          birth_year?: number;
          created_at?: string;
          user_id?: string;
        };
        Relationships: [
          {
            foreignKeyName: 'user_ages_user_id_fkey';
            columns: ['user_id'];
            isOneToOne: true;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Views: {
      meetups_with_stats: {
        Row: {
          created_at: string | null;
          creator_id: string | null;
          description: string | null;
          here_now_count: number | null;
          id: string | null;
          interest_count: number | null;
          lat: number | null;
          lng: number | null;
          starts_at: string | null;
          title: string | null;
          vibe: string | null;
        };
        Insert: {
          created_at?: string | null;
          creator_id?: string | null;
          description?: string | null;
          here_now_count?: never;
          id?: string | null;
          interest_count?: never;
          lat?: number | null;
          lng?: number | null;
          starts_at?: string | null;
          title?: string | null;
          vibe?: string | null;
        };
        Update: {
          created_at?: string | null;
          creator_id?: string | null;
          description?: string | null;
          here_now_count?: never;
          id?: string | null;
          interest_count?: never;
          lat?: number | null;
          lng?: number | null;
          starts_at?: string | null;
          title?: string | null;
          vibe?: string | null;
        };
        Relationships: [
          {
            foreignKeyName: 'meetups_creator_id_fkey';
            columns: ['creator_id'];
            isOneToOne: false;
            referencedRelation: 'profiles';
            referencedColumns: ['id'];
          },
        ];
      };
    };
    Functions: {
      add_conversation_members: {
        Args: { p_conversation_id: string; p_user_ids: string[] };
        Returns: number;
      };
      admin_mark_report_handled: {
        Args: { p_report_id: string };
        Returns: undefined;
      };
      admin_open_reports: {
        Args: never;
        Returns: {
          created_at: string;
          details: string;
          id: string;
          reason: string;
          reported_display_name: string;
          reported_user_id: string;
          reported_username: string;
          snapshot: string;
          target_id: string;
          target_type: string;
        }[];
      };
      admin_remove_reported_content: {
        Args: { p_report_id: string };
        Returns: boolean;
      };
      answer_meetup_invite: {
        Args: { p_going: boolean; p_meetup_id: string };
        Returns: undefined;
      };
      block_user: {
        Args: { target_user_id: string };
        Returns: {
          addressee_id: string;
          blocked_by: string | null;
          created_at: string;
          id: string;
          requester_id: string;
          responded_at: string | null;
          status: string;
          user_a: string | null;
          user_b: string | null;
        };
        SetofOptions: {
          from: '*';
          to: 'friendships';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      can_see_owner: { Args: { owner: string }; Returns: boolean };
      check_in_at_meetup: {
        Args: { p_lat: number; p_lng: number; p_meetup_id: string };
        Returns: boolean;
      };
      check_minimum_age: { Args: { p_birth_date: string }; Returns: boolean };
      check_sign_up_age: {
        Args: { p_birth_date: string; p_email: string };
        Returns: boolean;
      };
      claim_existing_account_mail: {
        Args: { p_email: string };
        Returns: boolean;
      };
      clear_conversation: {
        Args: { p_conversation_id: string };
        Returns: undefined;
      };
      clear_delete_account_attempts: {
        Args: { p_user_id: string };
        Returns: undefined;
      };
      clear_expired_status: { Args: never; Returns: undefined };
      create_conversation: {
        Args: { group_name?: string; other_user_ids: string[] };
        Returns: string;
      };
      delete_account_attempt: { Args: { p_user_id: string }; Returns: boolean };
      evening_heat: {
        Args: never;
        Returns: {
          lat: number;
          lng: number;
          people: number;
        }[];
      };
      export_my_data: { Args: never; Returns: Json };
      fade_at: { Args: { t: string }; Returns: string };
      find_polare: {
        Args: { p_username: string };
        Returns: {
          avatar_url: string;
          display_name: string;
          id: string;
          username: string;
        }[];
      };
      flush_problem_mails: { Args: never; Returns: number };
      flush_report_mails: { Args: never; Returns: undefined };
      has_new_notifications: { Args: never; Returns: boolean };
      hash_email: { Args: { p_email: string }; Returns: string };
      hit_rate_limit: {
        Args: { p_ip: string; p_max: number; p_scope: string };
        Returns: boolean;
      };
      invite_to_meetup: {
        Args: { p_invitee_ids: string[]; p_meetup_id: string };
        Returns: number;
      };
      is_admin: { Args: never; Returns: boolean };
      leave_conversation: {
        Args: { p_conversation_id: string };
        Returns: undefined;
      };
      mark_conversation_read: {
        Args: { p_conversation_id: string };
        Returns: string;
      };
      mark_notifications_seen: { Args: never; Returns: undefined };
      mutual_friends: {
        Args: { p_user_id: string };
        Returns: {
          avatar_url: string;
          display_name: string;
          id: string;
          username: string;
        }[];
      };
      owns_storage_folder: { Args: { object_name: string }; Returns: boolean };
      prepare_account_deletion: {
        Args: { p_user_id: string };
        Returns: {
          bucket: string;
          path: string;
        }[];
      };
      purge_delete_account_attempts: { Args: never; Returns: undefined };
      purge_expired_map_data: { Args: never; Returns: undefined };
      purge_expired_mutes: { Args: never; Returns: undefined };
      purge_expired_post_places: { Args: never; Returns: undefined };
      purge_expired_problem_reports: { Args: never; Returns: number };
      purge_polare_lookups: { Args: never; Returns: undefined };
      purge_rate_limit_attempts: { Args: never; Returns: undefined };
      purge_unconfirmed_signups: { Args: never; Returns: undefined };
      queue_orphan_storage_files: { Args: never; Returns: number };
      release_problem_mail: {
        Args: { p_problem_id: string };
        Returns: undefined;
      };
      release_report_mail: {
        Args: { p_report_ids: string[] };
        Returns: undefined;
      };
      remove_member: {
        Args: { p_conversation_id: string; p_user_id: string };
        Returns: undefined;
      };
      rename_conversation: {
        Args: { p_conversation_id: string; p_name: string };
        Returns: undefined;
      };
      report_content: {
        Args: {
          p_details?: string;
          p_reason: string;
          p_target_id: string;
          p_target_type: string;
        };
        Returns: undefined;
      };
      report_problem: {
        Args: {
          p_app_version?: string;
          p_device?: string;
          p_message: string;
          p_screen?: string;
          p_screenshot_path?: string;
        };
        Returns: undefined;
      };
      request_storage_cleanup: { Args: never; Returns: undefined };
      respond_to_friend_request: {
        Args: { accept: boolean; request_id: string };
        Returns: undefined;
      };
      same_age_group_pair: {
        Args: { p_a: string; p_b: string };
        Returns: boolean;
      };
      send_friend_request: {
        Args: { target_user_id: string };
        Returns: {
          addressee_id: string;
          blocked_by: string | null;
          created_at: string;
          id: string;
          requester_id: string;
          responded_at: string | null;
          status: string;
          user_a: string | null;
          user_b: string | null;
        };
        SetofOptions: {
          from: '*';
          to: 'friendships';
          isOneToOne: true;
          isSetofReturn: false;
        };
      };
      send_problem_mail: { Args: { p_problem_id: string }; Returns: boolean };
      send_report_mail: {
        Args: { p_report_id: string; p_reporter_id: string };
        Returns: boolean;
      };
      set_conversation_mute: {
        Args: { p_conversation_id: string; p_until: string };
        Returns: string;
      };
      set_group_avatar: {
        Args: { p_conversation_id: string; p_path: string };
        Returns: string;
      };
      set_my_birth_date: { Args: { p_birth_date: string }; Returns: boolean };
      suggested_polare: {
        Args: never;
        Returns: {
          avatar_url: string;
          display_name: string;
          id: string;
          mutual_count: number;
          username: string;
        }[];
      };
      take_storage_cleanup: {
        Args: never;
        Returns: {
          bucket: string;
          path: string;
        }[];
      };
      toggle_reaction: {
        Args: { p_emoji: string; p_message_id: string };
        Returns: string;
      };
      unblock_user: { Args: { target_user_id: string }; Returns: undefined };
      unsend_message: { Args: { p_message_id: string }; Returns: undefined };
      update_my_profile: {
        Args: { p_avatar_url?: string; p_bio: string; p_display_name: string };
        Returns: undefined;
      };
      username_available: { Args: { p_username: string }; Returns: boolean };
      vote_on_warning: {
        Args: { p_gone: boolean; p_spot_id: string };
        Returns: {
          cleared: boolean;
          gone: number;
          still_there: number;
        }[];
      };
      warning_votes: {
        Args: { p_spot_id: string };
        Returns: {
          gone: number;
          my_vote: boolean;
          still_there: number;
        }[];
      };
    };
    Enums: {
      [_ in never]: never;
    };
    CompositeTypes: {
      [_ in never]: never;
    };
  };
};

type DatabaseWithoutInternals = Omit<Database, '__InternalSupabase'>;

type DefaultSchema = DatabaseWithoutInternals[Extract<keyof Database, 'public'>];

export type Tables<
  DefaultSchemaTableNameOrOptions extends
    | keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
        DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? (DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'] &
      DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Views'])[TableName] extends {
      Row: infer R;
    }
    ? R
    : never
  : DefaultSchemaTableNameOrOptions extends keyof (DefaultSchema['Tables'] & DefaultSchema['Views'])
    ? (DefaultSchema['Tables'] & DefaultSchema['Views'])[DefaultSchemaTableNameOrOptions] extends {
        Row: infer R;
      }
      ? R
      : never
    : never;

export type TablesInsert<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Insert: infer I;
    }
    ? I
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Insert: infer I;
      }
      ? I
      : never
    : never;

export type TablesUpdate<
  DefaultSchemaTableNameOrOptions extends
    keyof DefaultSchema['Tables'] | { schema: keyof DatabaseWithoutInternals },
  TableName extends (DefaultSchemaTableNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables']
    : never) = never,
> = DefaultSchemaTableNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaTableNameOrOptions['schema']]['Tables'][TableName] extends {
      Update: infer U;
    }
    ? U
    : never
  : DefaultSchemaTableNameOrOptions extends keyof DefaultSchema['Tables']
    ? DefaultSchema['Tables'][DefaultSchemaTableNameOrOptions] extends {
        Update: infer U;
      }
      ? U
      : never
    : never;

export type Enums<
  DefaultSchemaEnumNameOrOptions extends
    keyof DefaultSchema['Enums'] | { schema: keyof DatabaseWithoutInternals },
  EnumName extends (DefaultSchemaEnumNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums']
    : never) = never,
> = DefaultSchemaEnumNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[DefaultSchemaEnumNameOrOptions['schema']]['Enums'][EnumName]
  : DefaultSchemaEnumNameOrOptions extends keyof DefaultSchema['Enums']
    ? DefaultSchema['Enums'][DefaultSchemaEnumNameOrOptions]
    : never;

export type CompositeTypes<
  PublicCompositeTypeNameOrOptions extends
    keyof DefaultSchema['CompositeTypes'] | { schema: keyof DatabaseWithoutInternals },
  CompositeTypeName extends (PublicCompositeTypeNameOrOptions extends {
    schema: keyof DatabaseWithoutInternals;
  }
    ? keyof DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes']
    : never) = never,
> = PublicCompositeTypeNameOrOptions extends {
  schema: keyof DatabaseWithoutInternals;
}
  ? DatabaseWithoutInternals[PublicCompositeTypeNameOrOptions['schema']]['CompositeTypes'][CompositeTypeName]
  : PublicCompositeTypeNameOrOptions extends keyof DefaultSchema['CompositeTypes']
    ? DefaultSchema['CompositeTypes'][PublicCompositeTypeNameOrOptions]
    : never;

export const Constants = {
  public: {
    Enums: {},
  },
} as const;
