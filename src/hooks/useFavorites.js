import { useCallback, useEffect, useState } from "react";
import api, { errMsg } from "../api/client";
import { useAuth } from "../context/AuthContext";
import { toast } from "../lib/notify";

const EMPTY = new Set();

export default function useFavorites() {
  const { user } = useAuth();
  const [owned, setIds] = useState(new Set());
  const ids = user ? owned : EMPTY; // logged-out users never have favourites

  useEffect(() => {
    if (!user) return;
    api.get("/favorites/ids").then((r) => setIds(new Set(r.data))).catch(() => {});
  }, [user]);

  const toggle = useCallback(async (id) => {
    if (!user) { toast.info("Log in to save favourites"); return; }
    const has = ids.has(id);
    setIds((s) => { const n = new Set(s); has ? n.delete(id) : n.add(id); return n; }); // optimistic
    try {
      has ? await api.delete(`/favorites/${id}`) : await api.post("/favorites", { parkingId: id });
    } catch (e) {
      setIds((s) => { const n = new Set(s); has ? n.add(id) : n.delete(id); return n; }); // roll back
      toast.error(errMsg(e));
    }
  }, [ids, user]);

  return { ids, toggle };
}
