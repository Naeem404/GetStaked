"use client";

import { useState, useEffect, useCallback } from "react";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth-context";

export interface FriendProfile {
  id: string;
  display_name: string | null;
  username: string | null;
  avatar_url: string | null;
  wallet_address: string | null;
  current_streak: number | null;
}

export interface Friendship {
  id: string;
  requester_id: string;
  addressee_id: string;
  status: "pending" | "accepted" | "blocked";
  created_at: string | null;
  friend: FriendProfile;
}

const FRIEND_FIELDS =
  "id, display_name, username, avatar_url, wallet_address, current_streak";

export function useFriends() {
  const { user } = useAuth();
  const [friends, setFriends] = useState<Friendship[]>([]);
  const [pendingRequests, setPendingRequests] = useState<Friendship[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchFriends = useCallback(async () => {
    if (!user) return;
    try {
      setLoading(true);

      const { data: sent } = await supabase
        .from("friendships")
        .select(
          `id, requester_id, addressee_id, status, created_at,
          addressee:profiles!friendships_addressee_id_fkey (${FRIEND_FIELDS})`
        )
        .eq("requester_id", user.id)
        .eq("status", "accepted");

      const { data: received } = await supabase
        .from("friendships")
        .select(
          `id, requester_id, addressee_id, status, created_at,
          requester:profiles!friendships_requester_id_fkey (${FRIEND_FIELDS})`
        )
        .eq("addressee_id", user.id)
        .eq("status", "accepted");

      setFriends([
        ...(sent || []).map(
          (f) =>
            ({
              ...f,
              friend: f.addressee,
            } as unknown as Friendship)
        ),
        ...(received || []).map(
          (f) =>
            ({
              ...f,
              friend: f.requester,
            } as unknown as Friendship)
        ),
      ]);

      const { data: pending } = await supabase
        .from("friendships")
        .select(
          `id, requester_id, addressee_id, status, created_at,
          requester:profiles!friendships_requester_id_fkey (${FRIEND_FIELDS})`
        )
        .eq("addressee_id", user.id)
        .eq("status", "pending");

      setPendingRequests(
        (pending || []).map(
          (f) => ({ ...f, friend: f.requester } as unknown as Friendship)
        )
      );
    } catch (err) {
      console.error("Error fetching friends:", err);
    } finally {
      setLoading(false);
    }
  }, [user]);

  useEffect(() => {
    fetchFriends();
  }, [fetchFriends]);

  return { friends, pendingRequests, loading, refetch: fetchFriends };
}

export function useSearchProfiles() {
  const [results, setResults] = useState<FriendProfile[]>([]);
  const [searching, setSearching] = useState(false);
  const { user } = useAuth();

  const search = useCallback(
    async (query: string) => {
      if (!query || query.length < 2 || !user) {
        setResults([]);
        return;
      }

      try {
        setSearching(true);
        const { data, error } = await supabase
          .from("profiles")
          .select(FRIEND_FIELDS)
          .or(
            `display_name.ilike.%${query}%,username.ilike.%${query}%`
          )
          .neq("id", user.id)
          .limit(20);

        if (error) throw error;
        setResults(data || []);
      } catch (err) {
        console.error("Search error:", err);
      } finally {
        setSearching(false);
      }
    },
    [user]
  );

  return { results, searching, search };
}

export async function sendFriendRequest(
  requesterId: string,
  addresseeId: string
) {
  const { data: existingList, error: checkErr } = await supabase
    .from("friendships")
    .select("id, status")
    .or(
      `and(requester_id.eq.${requesterId},addressee_id.eq.${addresseeId}),and(requester_id.eq.${addresseeId},addressee_id.eq.${requesterId})`
    )
    .limit(1);

  if (checkErr) {
    return { error: { message: `Database error: ${checkErr.message}` } };
  }

  const existing = existingList?.[0];
  if (existing) {
    if (existing.status === "accepted")
      return { error: { message: "Already friends" } };
    if (existing.status === "pending")
      return { error: { message: "Request already pending" } };
    if (existing.status === "blocked")
      return { error: { message: "Cannot send request" } };
  }

  const { data, error } = await supabase
    .from("friendships")
    .insert({
      requester_id: requesterId,
      addressee_id: addresseeId,
      status: "pending",
    })
    .select()
    .single();

  if (error) {
    return {
      data: null,
      error: { message: `Failed to send request: ${error.message}` },
    };
  }

  return { data, error: null };
}

export async function acceptFriendRequest(friendshipId: string) {
  const { data, error } = await supabase
    .from("friendships")
    .update({ status: "accepted" })
    .eq("id", friendshipId)
    .select()
    .single();

  return { data, error };
}

export async function removeFriend(friendshipId: string) {
  const { error } = await supabase
    .from("friendships")
    .delete()
    .eq("id", friendshipId);

  return { error };
}

export function useSentRequests() {
  const { user } = useAuth();
  const [sentIds, setSentIds] = useState<Set<string>>(new Set());

  const fetchSent = useCallback(async () => {
    if (!user) return;

    const { data } = await supabase
      .from("friendships")
      .select("addressee_id")
      .eq("requester_id", user.id)
      .eq("status", "pending");

    setSentIds(new Set((data || []).map((f) => f.addressee_id)));
  }, [user]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- data fetch on mount
    fetchSent();
  }, [fetchSent]);

  return { sentIds, refetch: fetchSent };
}
