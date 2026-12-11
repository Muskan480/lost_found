import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from '../lib/api'
import type {
  CreateItemInput,
  ItemFilters,
  SubmitClaimInput,
  UpdateItemInput,
} from '../types'

export const queryKeys = {
  items: (filters?: ItemFilters) => ['items', filters ?? {}] as const,
  item: (id: string) => ['item', id] as const,
  itemClaims: (itemId: string, userId: string | null) =>
    ['itemClaims', itemId, userId] as const,
  myClaims: (userId: string | null) => ['myClaims', userId] as const,
  claimsToReview: (userId: string | null) =>
    ['claimsToReview', userId] as const,
  notifications: (userId: string | null) => ['notifications', userId] as const,
  matches: (itemId: string) => ['matches', itemId] as const,
  deskItems: (userId: string | null) => ['deskItems', userId] as const,
  stats: () => ['campusStats'] as const,
}

export function useItems(filters?: ItemFilters) {
  return useQuery({
    queryKey: queryKeys.items(filters),
    queryFn: () => api.listItems(filters),
  })
}

export function useItem(id: string | undefined) {
  return useQuery({
    queryKey: queryKeys.item(id ?? ''),
    queryFn: () => {
      if (!id) return Promise.resolve(null)
      return api.getItem(id)
    },
    enabled: Boolean(id),
  })
}

export function useItemClaims(itemId: string | undefined, userId: string | null) {
  return useQuery({
    queryKey: queryKeys.itemClaims(itemId ?? '', userId),
    queryFn: () => {
      if (!itemId) return Promise.resolve([])
      return api.listClaimsForItem(itemId)
    },
    enabled: Boolean(itemId && userId),
  })
}

export function useMyClaims(userId: string | null) {
  return useQuery({
    queryKey: queryKeys.myClaims(userId),
    queryFn: () => api.listMyClaims(),
    enabled: Boolean(userId),
  })
}

export function useClaimsToReview(userId: string | null) {
  return useQuery({
    queryKey: queryKeys.claimsToReview(userId),
    queryFn: () => api.listClaimsToReview(),
    enabled: Boolean(userId),
  })
}

export function useCreateItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: CreateItemInput) => api.createItem(input),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['items'] })
    },
  })
}

export function useUpdateItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, input }: { id: string; input: UpdateItemInput }) =>
      api.updateItem(id, input),
    onSuccess: (_, { id }) => {
      void queryClient.invalidateQueries({ queryKey: ['items'] })
      void queryClient.invalidateQueries({ queryKey: queryKeys.item(id) })
    },
  })
}

export function useDeleteItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.deleteItem(id),
    onSuccess: () => {
      void queryClient.invalidateQueries()
    },
  })
}

export function useReopenItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.reopenItem(id),
    onSuccess: () => {
      void queryClient.invalidateQueries()
    },
  })
}

export function useCloseItem() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => api.closeItem(id),
    onSuccess: () => {
      void queryClient.invalidateQueries()
    },
  })
}

export function useSubmitClaim() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (input: SubmitClaimInput) => api.submitClaim(input),
    onSuccess: () => {
      void queryClient.invalidateQueries()
    },
  })
}

export function useDecideClaim() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      claimId,
      decision,
      rejectReason,
    }: {
      claimId: string
      decision: 'approved' | 'rejected'
      rejectReason?: string
    }) => api.decideClaim(claimId, decision, rejectReason),
    onSuccess: () => {
      void queryClient.invalidateQueries()
    },
  })
}

export function useWithdrawClaim() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (claimId: string) => api.withdrawClaim(claimId),
    onSuccess: () => {
      void queryClient.invalidateQueries()
    },
  })
}

export function useConfirmHandover() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({
      itemId,
      handoverCode,
    }: {
      itemId: string
      handoverCode: string
    }) => api.confirmHandover(itemId, handoverCode),
    onSuccess: () => {
      void queryClient.invalidateQueries()
    },
  })
}

export function useNotifications(userId: string | null) {
  return useQuery({
    queryKey: queryKeys.notifications(userId),
    queryFn: () => api.listNotifications(),
    enabled: Boolean(userId),
  })
}

export function useItemMatches(itemId: string | undefined) {
  return useQuery({
    queryKey: queryKeys.matches(itemId ?? ''),
    queryFn: () => {
      if (!itemId) return Promise.resolve([])
      return api.listMatchesForItem(itemId)
    },
    enabled: Boolean(itemId),
  })
}

export function useDeskItems(enabled: boolean, userId: string | null) {
  return useQuery({
    queryKey: queryKeys.deskItems(userId),
    queryFn: () => api.listDeskItems(),
    enabled: Boolean(enabled && userId),
  })
}

export function useMarkReceivedAtDesk() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (itemId: string) => api.markReceivedAtDesk(itemId),
    onSuccess: () => {
      void queryClient.invalidateQueries()
    },
  })
}

export function useCampusStats() {
  return useQuery({
    queryKey: queryKeys.stats(),
    queryFn: () => api.getStats(),
  })
}
