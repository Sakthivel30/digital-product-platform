import { useEffect, useState } from 'react';
import { api, resolveApiUrl } from '../services/api';

interface AssetUrlResult {
  url: string | null;
  loading: boolean;
}

export function useAssetUrl(
  path: string | null | undefined,
  authenticated: boolean,
): AssetUrlResult {
  const [url, setUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!path) {
      setUrl(null);
      setLoading(false);
      return;
    }

    if (!authenticated) {
      setUrl(resolveApiUrl(path) ?? null);
      setLoading(false);
      return;
    }

    let active = true;
    let objectUrl: string | null = null;
    setLoading(true);

    api
      .get<Blob>(path, { responseType: 'blob' })
      .then((response) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(response.data);
        setUrl(objectUrl);
      })
      .catch(() => {
        if (active) setUrl(null);
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [path, authenticated]);

  return { url, loading };
}
