"use client";
// Shared: load data from the API, and reload it after an action
import { useCallback, useEffect, useState } from "react";
import { useToast } from "@/components/Toast";
import { api } from "./client";

export function useLoad<T>(path: string | null) {
  const [data, setData] = useState<T | null>(null);
  const toast = useToast();

  const load = useCallback(() => {
    if (path) api<T>(path).then(setData).catch((e) => toast(e.message, "error"));
  }, [path, toast]);
  useEffect(load, [load]);

  /** Runs a change, shows the result, then loads fresh data. Returns true if it worked. */
  const run = useCallback(async (action: () => Promise<unknown>, message: string) => {
    let ok = true;
    try {
      await action();
      toast(message);
    } catch (e) {
      ok = false;
      toast((e as Error).message, "error");
    }
    load();
    return ok;
  }, [load, toast]);

  return { data, load, run };
}
