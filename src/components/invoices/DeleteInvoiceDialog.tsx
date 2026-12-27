import { Trash2, Loader2 } from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { useDeleteInvoiceMutation } from '@/hooks/invoices/useInvoiceMutations'
import { notifyApiError, notifySuccess } from '@/lib/notifications'
import type { InvoiceReportItem } from '@/types'

interface DeleteInvoiceDialogProps {
  invoice: InvoiceReportItem | null
  onClose: () => void
  onDeleted?: (deletedId: string) => void
}

function formatGuarani(amount?: number): string {
  if (amount === undefined || amount === null) return '₲ 0'
  return `₲ ${Math.round(Number(amount)).toLocaleString('es-PY', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })}`
}

export function DeleteInvoiceDialog({
  invoice,
  onClose,
  onDeleted,
}: DeleteInvoiceDialogProps) {
  const deleteMutation = useDeleteInvoiceMutation()

  const handleConfirm = async () => {
    if (!invoice) return
    try {
      await deleteMutation.mutateAsync(invoice.id)
      notifySuccess('Factura eliminada correctamente.')
      onDeleted?.(invoice.id)
      onClose()
    } catch (err) {
      notifyApiError(err, 'No se pudo eliminar la factura.')
    }
  }

  const handleOpenChange = (open: boolean) => {
    if (!open && !deleteMutation.isPending) {
      deleteMutation.reset()
      onClose()
    }
  }

  const emisor = invoice?.nombre_emisor || invoice?.emisor || invoice?.proveedor || 'Sin nombre'
  const numero = invoice?.numero_factura || invoice?.numero || '-'
  const total = invoice?.total_factura ?? invoice?.total ?? 0

  return (
    <Dialog open={Boolean(invoice)} onOpenChange={handleOpenChange}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <div className="flex items-center gap-2.5 pr-6">
            <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-destructive/10 text-destructive">
              <Trash2 className="size-4" />
            </div>
            <div>
              <DialogTitle className="text-base font-semibold">Eliminar Factura</DialogTitle>
              <DialogDescription className="text-xs">
                Esta acción eliminará el comprobante de forma permanente.
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>

        {invoice && (
          <div className="rounded-xl border bg-muted/30 p-3.5 space-y-1.5 text-xs">
            <div className="flex items-center justify-between gap-2">
              <span className="font-semibold text-foreground truncate">{emisor}</span>
              <span className="font-mono font-bold text-foreground shrink-0">
                {formatGuarani(total)}
              </span>
            </div>
            <div className="flex items-center justify-between text-muted-foreground font-mono">
              <span>N° {numero}</span>
              <span>{invoice.fecha || 'Sin fecha'}</span>
            </div>
          </div>
        )}

        <DialogFooter className="pt-1">
          <Button
            type="button"
            variant="outline"
            onClick={() => handleOpenChange(false)}
            disabled={deleteMutation.isPending}
          >
            Cancelar
          </Button>
          <Button
            type="button"
            variant="destructive"
            onClick={handleConfirm}
            disabled={deleteMutation.isPending}
            className="gap-2"
          >
            {deleteMutation.isPending ? (
              <>
                <Loader2 className="size-4 animate-spin" />
                Eliminando…
              </>
            ) : (
              <>
                <Trash2 className="size-4" />
                Eliminar
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
