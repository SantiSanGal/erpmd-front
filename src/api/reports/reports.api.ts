import { reportsClient, getApiErrorMessage } from '../client'
import type { InvoiceReportItem, ExportFormat, ExportScope } from '@/types'

/**
 * Obtiene el listado de facturas del usuario autenticado para un mes específico (YYYY-MM).
 * Endpoint: GET /api/v1/invoicing/facturas?mes=YYYY-MM
 */
export async function getInvoicesByMonthApi(mes: string): Promise<InvoiceReportItem[]> {
  try {
    const response = await reportsClient.get<
      InvoiceReportItem[] | { facturas?: InvoiceReportItem[]; data?: InvoiceReportItem[] }
    >('/api/v1/invoicing/facturas', {
      params: { mes },
    })

    if (Array.isArray(response.data)) {
      return response.data
    }

    if (response.data && Array.isArray(response.data.facturas)) {
      return response.data.facturas
    }

    if (response.data && Array.isArray(response.data.data)) {
      return response.data.data
    }

    return []
  } catch (error) {
    throw new Error(getApiErrorMessage(error, `Error al cargar las facturas del mes ${mes}.`), {
      cause: error,
    })
  }
}

export interface ExportInvoicesParams {
  periodo: string
  scope: ExportScope
  formato: ExportFormat
}

function extractFilenameFromHeader(contentDisposition: string | undefined, fallback: string): string {
  if (!contentDisposition) return fallback
  const match = contentDisposition.match(/filename\*?=(?:UTF-8''|")?([^";\n]+)"?/i)
  if (!match?.[1]) return fallback
  try {
    return decodeURIComponent(match[1].trim())
  } catch {
    return match[1].trim()
  }
}

/**
 * Exporta las facturas de un mes (YYYY-MM) o año completo (YYYY) en formato Excel (.xlsx) o CSV (.csv).
 * Endpoint backend:
 *  - Mensual: GET /api/v1/invoicing/facturas/exportar?mes=YYYY-MM&formato=xlsx|csv
 *  - Anual:   GET /api/v1/invoicing/facturas/exportar?anio=YYYY&formato=xlsx|csv
 */
export async function exportInvoicesApi({
  periodo,
  scope,
  formato,
}: ExportInvoicesParams): Promise<void> {
  const isCsv = formato === 'csv'
  const isYear = scope === 'year'
  const params = isYear
    ? { anio: periodo, formato }
    : { mes: periodo, formato }

  try {
    const response = await reportsClient.get('/api/v1/invoicing/facturas/exportar', {
      params,
      responseType: 'blob',
    })

    const mimeType = isCsv
      ? 'text/csv;charset=utf-8;'
      : 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    const extension = isCsv ? 'csv' : 'xlsx'
    const fallbackName = `facturas-${periodo}.${extension}`
    const contentDisposition = response.headers?.['content-disposition'] as string | undefined
    const filename = extractFilenameFromHeader(contentDisposition, fallbackName)

    const blob = new Blob([response.data], { type: mimeType })
    const downloadUrl = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = filename
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(downloadUrl)
  } catch (error) {
    const scopeLabel = isYear ? `el año ${periodo}` : `el mes ${periodo}`
    throw new Error(
      getApiErrorMessage(
        error,
        `No se pudo exportar el archivo ${formato.toUpperCase()} para ${scopeLabel}.`
      ),
      { cause: error }
    )
  }
}
