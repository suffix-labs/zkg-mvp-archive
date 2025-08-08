# React Query Architecture

This directory contains all React Query related code for the ZKGenomics web application. We follow a structured, scalable approach to organizing queries, mutations, and cache management.

## 📁 Directory Structure

```
queries/
├── index.ts                    # Main barrel export
├── keys.ts                     # Centralized query keys factory
└── admin/                      # Admin-related queries
    ├── index.ts                # Admin barrel export
    ├── betaSignups.queries.ts  # Query options
    ├── betaSignups.hooks.ts    # Custom hooks
    ├── betaSignups.mutations.ts # Mutations
    ├── betaSignups.optimistic.ts # Optimistic updates
    └── betaSignups.prefetch.ts # Prefetching utilities
```

## 🔑 Query Keys Management

We use a centralized query keys factory pattern to ensure type safety and prevent key collisions:

```typescript
import { queryKeys } from '@/queries';

// Examples of generated keys:
queryKeys.admin.betaSignups.list({ limit: 10 })
// => ['queries', 'admin', 'beta-signups', 'list', { limit: 10 }]

queryKeys.admin.betaSignups.stats()
// => ['queries', 'admin', 'beta-signups', 'stats']
```

### Key Hierarchy

- All keys start with `['queries']`
- Each domain has its own namespace (e.g., `admin`, `auth`, `genomic`)
- Keys are hierarchical and composable
- Filters and parameters are included in keys for proper caching

## 🎣 Using Query Hooks

### Basic Query Usage

```typescript
import { useBetaSignups, useBetaSignupStats } from '@/queries';

function MyComponent() {
  // Fetch beta signups with filters
  const { data, isLoading, error } = useBetaSignups({ 
    limit: 20, 
    offset: 0 
  });
  
  // Fetch stats
  const { data: stats } = useBetaSignupStats();
  
  if (isLoading) return <div>Loading...</div>;
  if (error) return <div>Error: {error.message}</div>;
  
  return <div>{/* Render data */}</div>;
}
```

### Infinite Queries

```typescript
import { useBetaSignupsInfinite } from '@/queries';

function InfiniteList() {
  const {
    data,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useBetaSignupsInfinite({ interest: 'research' }, 20);
  
  return (
    <>
      {data?.pages.map((page) => (
        page.data.map(item => <div key={item.id}>{item.name}</div>)
      ))}
      {hasNextPage && (
        <button onClick={() => fetchNextPage()}>
          {isFetchingNextPage ? 'Loading...' : 'Load More'}
        </button>
      )}
    </>
  );
}
```

## 🚀 Using Mutations

### Basic Mutation

```typescript
import { useDeleteBetaSignupMutation } from '@/queries';

function DeleteButton({ signupId }: { signupId: string }) {
  const mutation = useDeleteBetaSignupMutation();
  
  return (
    <button 
      onClick={() => mutation.mutate(signupId)}
      disabled={mutation.isPending}
    >
      {mutation.isPending ? 'Deleting...' : 'Delete'}
    </button>
  );
}
```

### Mutation with Callbacks

```typescript
import { useSendEmailMutation } from '@/queries';

function EmailForm() {
  const sendEmail = useSendEmailMutation();
  
  const handleSubmit = async (data) => {
    try {
      await sendEmail.mutateAsync({
        userIds: ['user1', 'user2'],
        subject: 'Hello',
        body: 'Email content',
      });
      // Success! Email sent
      toast.success('Email sent successfully');
    } catch (error) {
      // Handle error
      toast.error('Failed to send email');
    }
  };
  
  return (
    <form onSubmit={handleSubmit}>
      {/* Form fields */}
    </form>
  );
}
```

## ⚡ Optimistic Updates

For better UX, we provide optimistic update hooks that immediately update the UI while the server request is in progress:

```typescript
import { useOptimisticDeleteBetaSignup } from '@/queries';

function OptimisticDelete({ signupId }: { signupId: string }) {
  const mutation = useOptimisticDeleteBetaSignup();
  
  return (
    <button onClick={() => mutation.mutate(signupId)}>
      Delete (Optimistic)
    </button>
  );
}
```

The optimistic mutation will:
1. Immediately remove the item from the UI
2. Send the delete request to the server
3. Roll back if the request fails
4. Refetch to ensure consistency

## 🔄 Prefetching

Prefetch data before navigation for instant page loads:

```typescript
import { prefetchAdminDashboard, useQueryClient } from '@/queries';
import { useNavigate } from 'react-router-dom';

function NavigationMenu() {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  
  const handleAdminClick = async () => {
    // Prefetch data before navigation
    await prefetchAdminDashboard(queryClient);
    navigate('/admin');
  };
  
  return (
    <button onClick={handleAdminClick}>
      Go to Admin Dashboard
    </button>
  );
}
```

## 📝 Creating New Queries

To add a new query domain (e.g., `users`):

### 1. Add Query Keys

In `keys.ts`:
```typescript
export const queryKeys = {
  // ... existing keys
  users: {
    all: () => [...queryKeys.all, 'users'] as const,
    list: (filters?: UserFilters) => 
      [...queryKeys.users.all(), 'list', filters] as const,
    detail: (id: string) => 
      [...queryKeys.users.all(), 'detail', id] as const,
  },
};
```

### 2. Create Query Options

Create `users/users.queries.ts`:
```typescript
import { queryOptions } from '@tanstack/react-query';
import { userService } from '@/services/users';
import { queryKeys } from '../keys';

export const usersQueryOptions = (filters?: UserFilters) =>
  queryOptions({
    queryKey: queryKeys.users.list(filters),
    queryFn: () => userService.getUsers(filters),
    staleTime: 5 * 60 * 1000, // 5 minutes
  });
```

### 3. Create Hooks

Create `users/users.hooks.ts`:
```typescript
import { useQuery } from '@tanstack/react-query';
import { usersQueryOptions } from './users.queries';

export const useUsers = (filters?: UserFilters) => {
  return useQuery(usersQueryOptions(filters));
};
```

### 4. Create Mutations

Create `users/users.mutations.ts`:
```typescript
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { userService } from '@/services/users';
import { queryKeys } from '../keys';

export const useCreateUserMutation = () => {
  const queryClient = useQueryClient();
  
  return useMutation({
    mutationFn: (userData: CreateUserDTO) => 
      userService.createUser(userData),
    onSuccess: () => {
      // Invalidate and refetch users list
      queryClient.invalidateQueries({
        queryKey: queryKeys.users.all()
      });
    },
  });
};
```

### 5. Export Everything

In `users/index.ts`:
```typescript
export * from './users.queries';
export * from './users.hooks';
export * from './users.mutations';
```

Update main `index.ts`:
```typescript
export * from './users';
```

## 🎯 Best Practices

### 1. **Always Use Query Keys Factory**
Never hardcode query keys. Always use the centralized factory:
```typescript
// ❌ Bad
useQuery({ queryKey: ['admin', 'beta-signups'] });

// ✅ Good
useQuery({ queryKey: queryKeys.admin.betaSignups.all() });
```

### 2. **Include Filters in Query Keys**
Always include filter parameters in query keys for proper caching:
```typescript
// ✅ Filters are part of the key
queryKeys.admin.betaSignups.list({ limit: 20, offset: 0 })
```

### 3. **Use Mutation Callbacks Appropriately**
- `onSuccess`: For side effects after successful mutation
- `onError`: For error handling
- `onSettled`: For cleanup (runs after success or error)
- `onMutate`: For optimistic updates

### 4. **Invalidate Related Queries**
After mutations, invalidate all related queries:
```typescript
onSuccess: () => {
  // Invalidate all admin beta signup queries
  queryClient.invalidateQueries({
    queryKey: queryKeys.admin.betaSignups.all()
  });
}
```

### 5. **Configure Stale Time Appropriately**
Set stale time based on data freshness requirements:
```typescript
staleTime: 5 * 60 * 1000,  // Data considered fresh for 5 minutes
gcTime: 10 * 60 * 1000,     // Keep in cache for 10 minutes
```

### 6. **Use Suspense Where Appropriate**
For better loading states with React Suspense:
```typescript
import { useBetaSignupsSuspense } from '@/queries';

function SuspenseComponent() {
  // This will suspend until data is available
  const { data } = useBetaSignupsSuspense();
  return <div>{/* data is guaranteed to be available */}</div>;
}
```

## 🧪 Testing

### Testing Queries

```typescript
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { renderHook, waitFor } from '@testing-library/react';
import { useBetaSignups } from '@/queries';

const createWrapper = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } }
  });
  
  return ({ children }) => (
    <QueryClientProvider client={queryClient}>
      {children}
    </QueryClientProvider>
  );
};

test('fetches beta signups', async () => {
  const { result } = renderHook(
    () => useBetaSignups({ limit: 10 }),
    { wrapper: createWrapper() }
  );
  
  await waitFor(() => {
    expect(result.current.isSuccess).toBe(true);
  });
  
  expect(result.current.data).toBeDefined();
});
```

### Testing Mutations

```typescript
import { renderHook, act } from '@testing-library/react';
import { useDeleteBetaSignupMutation } from '@/queries';

test('deletes beta signup', async () => {
  const { result } = renderHook(
    () => useDeleteBetaSignupMutation(),
    { wrapper: createWrapper() }
  );
  
  act(() => {
    result.current.mutate('signup-id');
  });
  
  await waitFor(() => {
    expect(result.current.isSuccess).toBe(true);
  });
});
```

## 🔍 Debugging

### React Query DevTools

The React Query DevTools are included in development mode. Press the floating button to open the devtools and inspect:
- Active queries and their state
- Cache data
- Query timings
- Mutation history

### Logging Query Keys

To debug query keys:
```typescript
import { queryKeys } from '@/queries';

console.log(queryKeys.admin.betaSignups.list({ limit: 10 }));
// Output: ['queries', 'admin', 'beta-signups', 'list', { limit: 10 }]
```

## 📚 Resources

- [TanStack Query Documentation](https://tanstack.com/query/latest)
- [Query Keys Best Practices](https://tkdodo.eu/blog/effective-react-query-keys)
- [React Query Patterns](https://tkdodo.eu/blog/practical-react-query)