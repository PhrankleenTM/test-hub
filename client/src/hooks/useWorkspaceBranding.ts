// loads workspace branding and applies its colour
import { useEffect, useState } from 'react';
import { getWorkspace } from '../api/auth.api';
import type { WorkspaceLookup } from '../types';

export function useWorkspaceBranding(slug: string) {
  const [workspace, setWorkspace] = useState<WorkspaceLookup | null>(null);
  const [loading, setLoading] = useState(Boolean(slug));
  const [error, setError] = useState('');

  useEffect(() => {
    if (!slug) return;
    let cancelled = false;

    setLoading(true);
    getWorkspace(slug)
      .then((data) => {
        if (!cancelled) setWorkspace(data);
      })
      .catch((err) => {
        if (!cancelled) setError(err instanceof Error ? err.message : 'Workspace not found');
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [slug]);

  // apply and then reset the primary colour
  useEffect(() => {
    if (workspace?.primaryColor) {
      document.documentElement.style.setProperty('--color-primary', workspace.primaryColor);
    }
    return () => {
      document.documentElement.style.removeProperty('--color-primary');
    };
  }, [workspace]);

  return { workspace, loading, error };
}
