import { useMutation, useQueryClient } from '@tanstack/react-query'
import {
  createManualInvoiceApi,
  updateInvoiceApi,
  deleteInvoiceApi,
} from '@/api/invoices/invoices.api'
import type { InvoiceMutationPayload, InvoiceReportItem } from '@/types'

export const INVOICES_QUERY_KEY = ['invoices'] as const

export interface UpdateInvoiceVariables {
  id: string
  payload: InvoiceMutationPayload
}

/**
 * Hook TanStack Query para alta manual de factura.
 * Reinicia/invalida automáticamente las queries del listado de facturas al completar.
 */
export function useCreateInvoiceMutation() {
  const queryClient = useQueryClient()

  return useMutation<InvoiceReportItem, Error, InvoiceMutationPayload>({
    mutationFn: (payload) => createManualInvoiceApi(payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: INVOICES_QUERY_KEY })
    },
  })
}

/**
 * Hook TanStack Query para edición de factura existente.
 * Reinicia/invalida automáticamente las queries del listado de facturas al completar.
 */
export function useUpdateInvoiceMutation() {
  const queryClient = useQueryClient()

  return useMutation<InvoiceReportItem, Error, UpdateInvoiceVariables>({
    mutationFn: ({ id, payload }) => updateInvoiceApi(id, payload),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: INVOICES_QUERY_KEY })
    },
  })
}

/**
 * Hook TanStack Query para eliminación de factura existente.
 * Reinicia/invalida automáticamente las queries del listado de facturas al completar.
 */
export function useDeleteInvoiceMutation() {
  const queryClient = useQueryClient()

  return useMutation<void, Error, string>({
    mutationFn: (id) => deleteInvoiceApi(id),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: INVOICES_QUERY_KEY })
    },
  })
}
