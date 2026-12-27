import { apiClient, getApiErrorMessage } from '../client'
import type { InvoiceMutationPayload, InvoiceReportItem } from '@/types'

const INVOICES_BASE_PATH = '/api/v1/invoicing/facturas'

/**
 * Alta manual de factura asociada al usuario autenticado.
 * Endpoint: POST /api/v1/invoicing/facturas
 */
export async function createManualInvoiceApi(
  payload: InvoiceMutationPayload
): Promise<InvoiceReportItem> {
  try {
    const response = await apiClient.post<InvoiceReportItem>(INVOICES_BASE_PATH, payload, {
      headers: {
        'Content-Type': 'application/json',
      },
    })
    return response.data
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'No se pudo registrar la factura manual.'), {
      cause: error,
    })
  }
}

/**
 * Consulta una factura individual por ID perteneciente al usuario autenticado.
 * Endpoint: GET /api/v1/invoicing/facturas/:id
 */
export async function getInvoiceByIdApi(id: string): Promise<InvoiceReportItem> {
  try {
    const response = await apiClient.get<InvoiceReportItem>(
      `${INVOICES_BASE_PATH}/${encodeURIComponent(id)}`
    )
    return response.data
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'No se pudo obtener la factura solicitada.'), {
      cause: error,
    })
  }
}

/**
 * Edita los datos de una factura existente del usuario autenticado.
 * Endpoint: PUT /api/v1/invoicing/facturas/:id
 */
export async function updateInvoiceApi(
  id: string,
  payload: InvoiceMutationPayload
): Promise<InvoiceReportItem> {
  try {
    const response = await apiClient.put<InvoiceReportItem>(
      `${INVOICES_BASE_PATH}/${encodeURIComponent(id)}`,
      payload,
      {
        headers: {
          'Content-Type': 'application/json',
        },
      }
    )
    return response.data
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'No se pudo actualizar la factura.'), {
      cause: error,
    })
  }
}

/**
 * Elimina definitivamente una factura del usuario autenticado.
 * Endpoint: DELETE /api/v1/invoicing/facturas/:id
 */
export async function deleteInvoiceApi(id: string): Promise<void> {
  try {
    await apiClient.delete(`${INVOICES_BASE_PATH}/${encodeURIComponent(id)}`)
  } catch (error) {
    throw new Error(getApiErrorMessage(error, 'No se pudo eliminar la factura.'), {
      cause: error,
    })
  }
}
