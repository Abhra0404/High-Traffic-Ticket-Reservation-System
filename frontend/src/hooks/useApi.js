import { useCallback, useEffect, useState } from "react";

export function useApi(request, dependencies = []) {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tick, setTick] = useState(0);

  const execute = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const result = await request();
      setData(result);
      return result;
    } catch (err) {
      setError(err?.userMessage || err?.response?.data?.error || "Unable to load data");
      throw err;
    } finally {
      setLoading(false);
    }
  }, [request, tick]);

  useEffect(() => {
    execute().catch(() => {});
  }, [tick, ...dependencies]);

  return {
    data,
    loading,
    error,
    refresh: () => setTick((value) => value + 1),
  };
}
