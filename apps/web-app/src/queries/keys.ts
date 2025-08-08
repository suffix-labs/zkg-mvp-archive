/**
 * Centralized query keys factory for type-safe query key management
 * This pattern ensures consistency and prevents key collisions
 */

export const queryKeys = {
  all: ['queries'] as const,

  // Admin queries
  admin: {
    all: () => [...queryKeys.all, 'admin'] as const,
    betaSignups: {
      all: () => [...queryKeys.admin.all(), 'beta-signups'] as const,
      list: (filters?: Record<string, unknown>) =>
        [...queryKeys.admin.betaSignups.all(), 'list', filters] as const,
      detail: (id: string) =>
        [...queryKeys.admin.betaSignups.all(), 'detail', id] as const,
      stats: () =>
        [...queryKeys.admin.betaSignups.all(), 'stats'] as const,
    },
  },

  // Auth queries
  auth: {
    all: () => [...queryKeys.all, 'auth'] as const,
    user: () => [...queryKeys.auth.all(), 'user'] as const,
    apiKey: () => [...queryKeys.auth.all(), 'api-key'] as const,
  },

  // Genomic queries
  genomic: {
    all: () => [...queryKeys.all, 'genomic'] as const,
    queries: () => [...queryKeys.genomic.all(), 'queries'] as const,
    query: (id: string) => [...queryKeys.genomic.all(), 'query', id] as const,
  },

  // Proof queries
  proof: {
    all: () => [...queryKeys.all, 'proof'] as const,
    list: () => [...queryKeys.proof.all(), 'list'] as const,
    detail: (id: string) => [...queryKeys.proof.all(), 'detail', id] as const,
    status: (id: string) => [...queryKeys.proof.all(), 'status', id] as const,
  },
} as const;
