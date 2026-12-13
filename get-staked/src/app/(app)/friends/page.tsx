"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  Search,
  UserPlus,
  Check,
  X,
  Flame,
  Clock,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { toast } from "sonner";
import { useAuth } from "@/lib/auth-context";
import {
  useFriends,
  useSearchProfiles,
  useSentRequests,
  sendFriendRequest,
  acceptFriendRequest,
  removeFriend,
} from "@/hooks/use-friends";

export default function FriendsPage() {
  const { user } = useAuth();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const { friends, pendingRequests, loading, refetch } = useFriends();
  const { results, searching, search } = useSearchProfiles();
  const { sentIds, refetch: refetchSent } = useSentRequests();

  const friendIds = new Set(friends.map((f) => f.friend.id));
  const pendingFromIds = new Set(pendingRequests.map((p) => p.friend.id));

  function onSearch(q: string) {
    setQuery(q);
    search(q);
  }

  async function handleAdd(addresseeId: string) {
    if (!user) return;
    const { error } = await sendFriendRequest(user.id, addresseeId);
    if (error) {
      toast.error(error.message);
    } else {
      toast.success("Friend request sent");
      refetchSent();
    }
  }

  async function handleAccept(id: string) {
    const { error } = await acceptFriendRequest(id);
    if (error) toast.error("Failed to accept");
    else {
      toast.success("Friend added!");
      refetch();
    }
  }

  async function handleRemove(id: string) {
    const { error } = await removeFriend(id);
    if (error) toast.error("Failed to remove");
    else refetch();
  }

  return (
    <div className="min-h-screen bg-background">
      <div className="sticky top-0 z-10 bg-background/95 backdrop-blur-sm border-b border-white/6 px-4 py-3">
        <div className="flex items-center gap-3">
          <button
            onClick={() => router.back()}
            className="w-8 h-8 rounded-full bg-elevated flex items-center justify-center text-subtle hover:text-foreground"
          >
            <ArrowLeft size={16} />
          </button>
          <h1 className="text-lg font-600 text-foreground">Friends</h1>
        </div>
      </div>

      <div className="px-4 py-4 space-y-6">
        {/* Search */}
        <div className="relative">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-faint"
          />
          <input
            value={query}
            onChange={(e) => onSearch(e.target.value)}
            placeholder="Search by name or username..."
            className="w-full rounded-xl border border-white/8 bg-elevated pl-9 pr-3 py-2.5 text-sm text-foreground placeholder:text-faint focus:border-brand-fire focus:outline-none"
          />
        </div>

        {/* Search results */}
        {query.length >= 2 && (
          <div>
            <h2 className="text-sm font-600 text-subtle mb-2">
              {searching ? "Searching..." : "Results"}
            </h2>
            <div className="bg-surface rounded-2xl border border-white/6 divide-y divide-white/6">
              {results.length === 0 && !searching ? (
                <p className="text-sm text-faint text-center py-6">
                  No users found
                </p>
              ) : (
                results.map((p) => {
                  const isFriend = friendIds.has(p.id);
                  const sent = sentIds.has(p.id);
                  return (
                    <div
                      key={p.id}
                      className="flex items-center gap-3 px-4 py-3"
                    >
                      <Avatar className="w-9 h-9">
                        <AvatarImage src={p.avatar_url || undefined} />
                        <AvatarFallback className="bg-elevated text-xs text-subtle">
                          {(p.display_name || "P").charAt(0).toUpperCase()}
                        </AvatarFallback>
                      </Avatar>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-foreground truncate">
                          {p.display_name || "Player"}
                        </p>
                        {p.username && (
                          <p className="text-xs text-faint">
                            @{p.username}
                          </p>
                        )}
                      </div>
                      {isFriend ? (
                        <Badge className="bg-success/15 text-success border-0 text-xs">
                          Friends
                        </Badge>
                      ) : sent || pendingFromIds.has(p.id) ? (
                        <Badge className="bg-elevated text-subtle border-0 text-xs">
                          <Clock size={10} className="mr-1" /> Pending
                        </Badge>
                      ) : (
                        <Button
                          size="sm"
                          variant="outline"
                          className="border-brand-fire/40 text-brand-fire h-8"
                          onClick={() => handleAdd(p.id)}
                        >
                          <UserPlus size={14} className="mr-1" /> Add
                        </Button>
                      )}
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}

        {/* Pending requests */}
        {pendingRequests.length > 0 && (
          <div>
            <h2 className="text-sm font-600 text-subtle mb-2">
              Requests ({pendingRequests.length})
            </h2>
            <div className="bg-surface rounded-2xl border border-brand-amber/30 divide-y divide-white/6">
              {pendingRequests.map((f) => (
                <div key={f.id} className="flex items-center gap-3 px-4 py-3">
                  <Avatar className="w-9 h-9">
                    <AvatarImage src={f.friend.avatar_url || undefined} />
                    <AvatarFallback className="bg-elevated text-xs text-subtle">
                      {(f.friend.display_name || "P")
                        .charAt(0)
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <p className="flex-1 text-sm text-foreground truncate">
                    {f.friend.display_name || "Player"}
                  </p>
                  <Button
                    size="sm"
                    className="bg-success/20 text-success hover:bg-success/30 h-8 w-8 p-0"
                    onClick={() => handleAccept(f.id)}
                  >
                    <Check size={14} />
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="text-danger h-8 w-8 p-0"
                    onClick={() => handleRemove(f.id)}
                  >
                    <X size={14} />
                  </Button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* Friends list */}
        <div>
          <h2 className="text-sm font-600 text-subtle mb-2">
            Your Friends ({friends.length})
          </h2>
          {loading ? (
            <div className="space-y-2">
              {[1, 2].map((i) => (
                <div
                  key={i}
                  className="h-14 rounded-xl bg-surface animate-pulse"
                />
              ))}
            </div>
          ) : friends.length === 0 ? (
            <div className="bg-surface rounded-2xl border border-white/6 p-8 text-center">
              <p className="text-sm text-subtle">
                No friends yet — search above to find people to stake against
              </p>
            </div>
          ) : (
            <div className="bg-surface rounded-2xl border border-white/6 divide-y divide-white/6">
              {friends.map((f) => (
                <div key={f.id} className="flex items-center gap-3 px-4 py-3">
                  <Avatar className="w-9 h-9">
                    <AvatarImage src={f.friend.avatar_url || undefined} />
                    <AvatarFallback className="bg-elevated text-xs text-subtle">
                      {(f.friend.display_name || "P")
                        .charAt(0)
                        .toUpperCase()}
                    </AvatarFallback>
                  </Avatar>
                  <div className="flex-1 min-w-0">
                    <p className="text-sm text-foreground truncate">
                      {f.friend.display_name || "Player"}
                    </p>
                    {f.friend.username && (
                      <p className="text-xs text-faint">
                        @{f.friend.username}
                      </p>
                    )}
                  </div>
                  <div className="flex items-center gap-1 text-brand-fire">
                    <Flame size={13} />
                    <span className="text-xs font-mono">
                      {f.friend.current_streak ?? 0}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
