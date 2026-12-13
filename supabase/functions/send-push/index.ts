import "@supabase/functions-js/edge-runtime.d.ts";
import { withSupabase } from "@supabase/server";
import type { SupabaseClient } from "@supabase/supabase-js";

type PushMessage = {
  to: string;
  title: string;
  body: string;
  channelId: PushKind;
  data?: Record<string, unknown>;
};

type WebhookPayload = {
  table: string;
  type: "INSERT" | "UPDATE";
  record: Record<string, unknown>;
  old_record?: Record<string, unknown> | null;
};

type PushTicket = { status: "ok" | "error"; details?: { error?: string } };

async function sendExpoPush(messages: PushMessage[]): Promise<string[]> {
  if (messages.length === 0) return [];
  const response = await fetch("https://exp.host/--/api/v2/push/send", {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(messages),
  });
  if (!response.ok) return [];
  const { data } = (await response.json().catch(() => ({}))) as { data?: PushTicket[] };
  return (data ?? [])
    .map((ticket, index) =>
      ticket.status === "error" && ticket.details?.error === "DeviceNotRegistered"
        ? messages[index].to
        : null,
    )
    .filter((token): token is string => !!token);
}

async function blockedWith(supabase: SupabaseClient, userId: string): Promise<Set<string>> {
  const { data } = await supabase
    .from("friendships")
    .select("requester_id, addressee_id")
    .eq("status", "blocked")
    .or(`requester_id.eq.${userId},addressee_id.eq.${userId}`);
  return new Set(
    (data ?? []).map((row) => (row.requester_id === userId ? row.addressee_id : row.requester_id)),
  );
}

type PushKind = "messages" | "friend_requests" | "meets" | "comments";

async function withPushOn(
  supabase: SupabaseClient,
  userIds: string[],
  kind: PushKind,
): Promise<string[]> {
  if (userIds.length === 0) return userIds;
  const { data } = await supabase
    .from("notification_settings")
    .select("user_id")
    .in("user_id", userIds)
    .eq(kind, false);
  const off = new Set((data ?? []).map((row) => row.user_id));
  return userIds.filter((id) => !off.has(id));
}

export default {
  fetch: withSupabase({ auth: ["secret"] }, async (req, ctx) => {
    const payload = (await req.json().catch(() => null)) as WebhookPayload | null;
    if (!payload || typeof payload !== "object") {
      return Response.json({ error: "Invalid body" }, { status: 400 });
    }
    const supabase = ctx.supabaseAdmin;

    let recipientIds: string[] = [];
    let actorId: string | null = null;
    let kind: PushKind = "messages";
    let title = "";
    let body = "";
    let data: Record<string, unknown> = {};

    if (payload.table === "messages" && payload.type === "INSERT") {
      const message = payload.record as {
        id: string;
        conversation_id: string;
        sender_id: string;
        body: string;
        image_path: string | null;
        post_id: string | null;
      };
      const { data: members } = await supabase
        .from("conversation_members")
        .select("user_id")
        .eq("conversation_id", message.conversation_id)
        .neq("user_id", message.sender_id);
      const { data: sender } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", message.sender_id)
        .single();
      const { data: conversation } = await supabase
        .from("conversations")
        .select("is_group, name")
        .eq("id", message.conversation_id)
        .single();

      const senderName = sender?.display_name ?? "Någon";
      const what = message.post_id ? "en post" : message.image_path ? "en bild" : "ett meddelande";
      const { data: mutes } = await supabase
        .from("conversation_mutes")
        .select("user_id")
        .eq("conversation_id", message.conversation_id)
        .gt("muted_until", new Date().toISOString());
      const muted = new Set((mutes ?? []).map((m) => m.user_id));
      recipientIds = (members ?? []).map((m) => m.user_id).filter((id) => !muted.has(id));
      actorId = message.sender_id;
      if (conversation?.is_group) {
        title = conversation.name?.trim() || "Gruppchatt";
        body = `${senderName} skickade ${what}`;
      } else {
        title = senderName;
        body = `Skickade ${what}`;
      }
      data = { type: "message", conversationId: message.conversation_id };
    } else if (payload.table === "friendships" && payload.type === "INSERT") {
      const friendship = payload.record as { requester_id: string; addressee_id: string; status: string };
      if (friendship.status !== "pending") return Response.json({ skipped: true });
      const { data: requester } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", friendship.requester_id)
        .single();

      recipientIds = [friendship.addressee_id];
      actorId = friendship.requester_id;
      title = "Ny kompisförfrågan";
      body = `${requester?.display_name ?? "Någon"} vill bli kompis med dig`;
      kind = "friend_requests";
      data = { type: "friend_request" };
    } else if (payload.table === "friendships" && payload.type === "UPDATE") {
      const friendship = payload.record as { requester_id: string; addressee_id: string; status: string };
      const previous = payload.old_record as { status?: string } | null;
      if (friendship.status !== "accepted" || previous?.status === "accepted") {
        return Response.json({ skipped: true });
      }
      const { data: addressee } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", friendship.addressee_id)
        .single();

      recipientIds = [friendship.requester_id];
      title = "Ny kompis";
      body = `Du och ${addressee?.display_name ?? "någon"} är kompisar nu`;
      kind = "friend_requests";
      data = { type: "friend_accepted" };
    } else if (payload.table === "meetup_interests" && payload.type === "INSERT") {
      const interest = payload.record as { meetup_id: string; user_id: string };
      const { data: meetup } = await supabase
        .from("meetups")
        .select("title, creator_id")
        .eq("id", interest.meetup_id)
        .single();
      if (!meetup || meetup.creator_id === interest.user_id) {
        return Response.json({ skipped: true });
      }
      const { data: interested } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", interest.user_id)
        .single();

      recipientIds = [meetup.creator_id];
      actorId = interest.user_id;
      title = "Ditt häng";
      body = `${interested?.display_name ?? "Någon"} vill med på ${meetup.title}`;
      kind = "meets";
      data = { type: "meetup_interest", meetupId: interest.meetup_id };
    } else if (payload.table === "meetup_invites" && payload.type === "INSERT") {
      const invite = payload.record as { meetup_id: string; invitee_id: string; inviter_id: string };
      const { data: meetup } = await supabase
        .from("meetups")
        .select("title")
        .eq("id", invite.meetup_id)
        .single();
      if (!meetup) return Response.json({ skipped: true });
      const { data: inviter } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", invite.inviter_id)
        .single();

      recipientIds = [invite.invitee_id];
      actorId = invite.inviter_id;
      title = "Inbjudan till häng";
      body = `${inviter?.display_name ?? "Någon"} bjöd in dig till ${meetup.title}`;
      kind = "meets";
      data = { type: "meetup_invite", meetupId: invite.meetup_id };
    } else if (payload.table === "post_comments" && payload.type === "INSERT") {
      const comment = payload.record as { post_id: string; author_id: string; body: string };
      const { data: post } = await supabase
        .from("posts")
        .select("author_id")
        .eq("id", comment.post_id)
        .single();
      if (!post || post.author_id === comment.author_id) return Response.json({ skipped: true });
      const { data: commenter } = await supabase
        .from("profiles")
        .select("display_name")
        .eq("id", comment.author_id)
        .single();

      recipientIds = [post.author_id];
      actorId = comment.author_id;
      title = `${commenter?.display_name ?? "Någon"} kommenterade ditt inlägg`;
      body = comment.body.length > 100 ? `${comment.body.slice(0, 100)}…` : comment.body;
      kind = "comments";
      data = { type: "post_comment", postId: comment.post_id };
    } else {
      return Response.json({ skipped: true });
    }

    if (actorId) {
      const blocked = await blockedWith(supabase, actorId);
      recipientIds = recipientIds.filter((id) => !blocked.has(id));
    }
    recipientIds = await withPushOn(supabase, recipientIds, kind);
    if (recipientIds.length === 0) return Response.json({ skipped: true });

    const { data: tokens } = await supabase
      .from("push_tokens")
      .select("token")
      .in("user_id", recipientIds);

    const messages: PushMessage[] = (tokens ?? []).map((t) => ({
      to: t.token,
      title,
      body,
      channelId: kind,
      data,
    }));

    const deadTokens = await sendExpoPush(messages);
    if (deadTokens.length > 0) {
      await supabase.from("push_tokens").delete().in("token", deadTokens);
    }
    return Response.json({ sent: messages.length, removed: deadTokens.length });
  }),
};
