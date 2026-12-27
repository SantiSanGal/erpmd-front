import { useState } from 'react'
import {
  FilePlus2,
  Pencil,
  Loader2,
  ChevronDown,
  ChevronUp,
} from 'lucide-react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { Badge } from '@/components/ui/badge'
import {
  useCreateInvoiceMutation,
  useUpdateInvoiceMutation,
} from '@/hooks/invoices/useInvoiceMutations'
import { notifyApiError, notifySuccess, notifyUserError } from '@/lib/notifications'
import type { InvoiceMutationPayload, InvoiceReportItem } from '@/types'

interface InvoiceFormDialogProps {
  open: boolean
  invoice: InvoiceReportItem | null
  defaultMonth?: string
  onOpenChange: (open: boolean) => void
  onSaved?: (saved: InvoiceReportItem, mode: 'create' | 'edit') => void
}

interface FormState {
  fecha: string
  numero_factura: string
  ruc_emisor: string
  nombre_emisor: string
  timbrado: string
  fecha_vencimiento_timbrado: string
  total_factura: string
  iva_10: string
  iva_5: string
  exentas: string
  ruc_receptor: string
  nombre_receptor: string
}

function formatIntegerWithDots(value: number): string {
  const safeInt = Number.isFinite(value) && value > 0 ? Math.round(value) : 0
  return safeInt.toString().replace(/\B(?=(\d{3})+(?!\d))/g, '.')
}

function formatAmountInput(raw: string, allowEmpty = false): string {
  const digits = raw.replace(/\D/g, '')
  if (!digits) {
    return allowEmpty ? '' : '0'
  }
  const intVal = Number.parseInt(digits, 10)
  return formatIntegerWithDots(intVal)
}

function parseFormattedInteger(raw: string): number {
  const digits = raw.replace(/\D/g, '')
  if (!digits) return 0
  const parsed = Number.parseInt(digits, 10)
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : 0
}

function getDefaultDate(defaultMonth?: string): string {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  const today = `${y}-${m}-${d}`

  if (!defaultMonth || defaultMonth === `${y}-${m}`) {
    return today
  }
  return `${defaultMonth}-01`
}

function buildInitialState(invoice: InvoiceReportItem | null, defaultMonth?: string): FormState {
  if (!invoice) {
    return {
      fecha: getDefaultDate(defaultMonth),
      numero_factura: '',
      ruc_emisor: '',
      nombre_emisor: '',
      timbrado: '',
      fecha_vencimiento_timbrado: '',
      total_factura: '',
      iva_10: '0',
      iva_5: '0',
      exentas: '0',
      ruc_receptor: '',
      nombre_receptor: '',
    }
  }

  return {
    fecha: invoice.fecha || getDefaultDate(defaultMonth),
    numero_factura: invoice.numero_factura || invoice.numero || '',
    ruc_emisor: invoice.ruc_emisor || invoice.ruc || invoice.cuit || '',
    nombre_emisor: invoice.nombre_emisor || invoice.emisor || invoice.proveedor || '',
    timbrado: invoice.timbrado || '',
    fecha_vencimiento_timbrado: invoice.fecha_vencimiento_timbrado || '',
    total_factura: formatIntegerWithDots(Number(invoice.total_factura ?? invoice.total ?? 0)),
    iva_10: formatIntegerWithDots(Number(invoice.iva_10 ?? 0)),
    iva_5: formatIntegerWithDots(Number(invoice.iva_5 ?? 0)),
    exentas: formatIntegerWithDots(Number(invoice.exentas ?? 0)),
    ruc_receptor: invoice.ruc_receptor || '',
    nombre_receptor: invoice.nombre_receptor || '',
  }
}

interface InvoiceFormBodyProps {
  invoice: InvoiceReportItem | null
  defaultMonth?: string
  onClose: () => void
  onSaved?: (saved: InvoiceReportItem, mode: 'create' | 'edit') => void
}

function InvoiceFormBody({ invoice, defaultMonth, onClose, onSaved }: InvoiceFormBodyProps) {
  const isEdit = Boolean(invoice)
  const [form, setForm] = useState<FormState>(() => buildInitialState(invoice, defaultMonth))
  const [showReceptor, setShowReceptor] = useState<boolean>(() =>
    Boolean(invoice?.ruc_receptor || invoice?.nombre_receptor)
  )

  const createMutation = useCreateInvoiceMutation()
  const updateMutation = useUpdateInvoiceMutation()

  const isPending = createMutation.isPending || updateMutation.isPending

  const totalFacturaInt = parseFormattedInteger(form.total_factura)
  const iva10Int = parseFormattedInteger(form.iva_10)
  const iva5Int = parseFormattedInteger(form.iva_5)
  const calculatedTotalIva = iva10Int + iva5Int

  const updateField = <K extends keyof FormState>(field: K, value: FormState[K]) => {
    setForm((prev) => ({ ...prev, [field]: value }))
  }

  // Atajos de 1 clic para calcular IVA en enteros (10%, 5% o Exenta)
  const applyTaxShortcut = (mode: 'iva10' | 'iva5' | 'exenta') => {
    if (totalFacturaInt <= 0) return

    if (mode === 'iva10') {
      setForm((prev) => ({
        ...prev,
        iva_10: formatIntegerWithDots(Math.round(totalFacturaInt / 11)),
        iva_5: '0',
        exentas: '0',
      }))
    } else if (mode === 'iva5') {
      setForm((prev) => ({
        ...prev,
        iva_10: '0',
        iva_5: formatIntegerWithDots(Math.round(totalFacturaInt / 21)),
        exentas: '0',
      }))
    } else {
      setForm((prev) => ({
        ...prev,
        iva_10: '0',
        iva_5: '0',
        exentas: formatIntegerWithDots(totalFacturaInt),
      }))
    }
  }

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault()

    if (!form.fecha.trim()) {
      notifyUserError('La fecha de emisión es obligatoria.')
      return
    }
    if (!form.numero_factura.trim()) {
      notifyUserError('El número de factura es obligatorio.')
      return
    }
    if (!form.ruc_emisor.trim()) {
      notifyUserError('El RUC del emisor es obligatorio.')
      return
    }
    if (!form.nombre_emisor.trim()) {
      notifyUserError('El nombre o razón social del emisor es obligatorio.')
      return
    }
    if (!form.total_factura.trim()) {
      notifyUserError('Ingresa un importe total válido.')
      return
    }

    const payload: InvoiceMutationPayload = {
      fecha: form.fecha.trim(),
      numero_factura: form.numero_factura.trim(),
      ruc_emisor: form.ruc_emisor.trim(),
      nombre_emisor: form.nombre_emisor.trim(),
      timbrado: form.timbrado.trim() || null,
      fecha_vencimiento_timbrado: form.fecha_vencimiento_timbrado.trim() || null,
      total_factura: totalFacturaInt,
      iva_10: iva10Int,
      iva_5: iva5Int,
      exentas: parseFormattedInteger(form.exentas),
      total_iva: calculatedTotalIva,
      ruc_receptor: form.ruc_receptor.trim() || null,
      nombre_receptor: form.nombre_receptor.trim() || null,
    }

    try {
      const saved =
        isEdit && invoice
          ? await updateMutation.mutateAsync({ id: invoice.id, payload })
          : await createMutation.mutateAsync(payload)

      notifySuccess(
        isEdit
          ? `Factura N° ${saved.numero_factura} actualizada correctamente.`
          : `Factura N° ${saved.numero_factura} guardada correctamente.`
      )
      onSaved?.(saved, isEdit ? 'edit' : 'create')
      onClose()
    } catch (err) {
      notifyApiError(err, isEdit ? 'No se pudo actualizar la factura.' : 'No se pudo guardar la factura.')
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <div className="flex items-center gap-2.5 pr-6">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-xs">
            {isEdit ? <Pencil className="size-4" /> : <FilePlus2 className="size-4" />}
          </div>
          <div className="min-w-0">
            <DialogTitle className="text-base font-semibold">
              {isEdit ? 'Editar Factura' : 'Nueva Factura'}
            </DialogTitle>
            <DialogDescription className="sr-only">
              {isEdit ? 'Formulario de edición de factura' : 'Formulario de carga de factura'}
            </DialogDescription>
          </div>
        </div>
      </DialogHeader>

      <div className="max-h-[65vh] overflow-y-auto space-y-4 pr-1">
        {/* Bloque 1: Datos esenciales del comprobante */}
        <div className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="inv-fecha" className="text-xs font-medium">
                Fecha de emisión *
              </Label>
              <Input
                id="inv-fecha"
                type="date"
                value={form.fecha}
                onChange={(e) => updateField('fecha', e.target.value)}
                disabled={isPending}
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inv-numero" className="text-xs font-medium">
                N° de Factura *
              </Label>
              <Input
                id="inv-numero"
                placeholder="001-001-0000123"
                value={form.numero_factura}
                onChange={(e) => updateField('numero_factura', e.target.value)}
                disabled={isPending}
                className="font-mono"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="inv-ruc-emisor" className="text-xs font-medium">
                RUC Emisor *
              </Label>
              <Input
                id="inv-ruc-emisor"
                placeholder="80012345-6"
                value={form.ruc_emisor}
                onChange={(e) => updateField('ruc_emisor', e.target.value)}
                disabled={isPending}
                className="font-mono"
                required
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="inv-nombre-emisor" className="text-xs font-medium">
                Razón Social / Emisor *
              </Label>
              <Input
                id="inv-nombre-emisor"
                placeholder="Nombre del comercio o proveedor"
                value={form.nombre_emisor}
                onChange={(e) => updateField('nombre_emisor', e.target.value)}
                disabled={isPending}
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <Label htmlFor="inv-timbrado" className="text-xs font-medium text-muted-foreground">
                Timbrado (opcional)
              </Label>
              <Input
                id="inv-timbrado"
                placeholder="12345678"
                value={form.timbrado}
                onChange={(e) => updateField('timbrado', e.target.value)}
                disabled={isPending}
                className="font-mono"
              />
            </div>

            <div className="space-y-1.5">
              <Label
                htmlFor="inv-venc-timbrado"
                className="text-xs font-medium text-muted-foreground"
              >
                Vencimiento Timbrado (opcional)
              </Label>
              <Input
                id="inv-venc-timbrado"
                type="date"
                value={form.fecha_vencimiento_timbrado}
                onChange={(e) => updateField('fecha_vencimiento_timbrado', e.target.value)}
                disabled={isPending}
              />
            </div>
          </div>
        </div>

        <Separator />

        {/* Bloque 2: Importes e Impuestos (enteros con separador de miles) */}
        <div className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Label htmlFor="inv-total" className="text-xs font-semibold text-foreground">
              Total Factura (₲) *
            </Label>
            <div className="flex items-center gap-1.5">
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={isPending || totalFacturaInt <= 0}
                onClick={() => applyTaxShortcut('iva10')}
              >
                10%
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={isPending || totalFacturaInt <= 0}
                onClick={() => applyTaxShortcut('iva5')}
              >
                5%
              </Button>
              <Button
                type="button"
                variant="outline"
                size="xs"
                disabled={isPending || totalFacturaInt <= 0}
                onClick={() => applyTaxShortcut('exenta')}
              >
                Exenta
              </Button>
            </div>
          </div>

          <Input
            id="inv-total"
            type="text"
            inputMode="numeric"
            placeholder="0"
            value={form.total_factura}
            onChange={(e) => updateField('total_factura', formatAmountInput(e.target.value, true))}
            disabled={isPending}
            className="font-mono text-base font-semibold"
            required
          />

          <div className="grid grid-cols-3 gap-2.5">
            <div className="space-y-1">
              <Label htmlFor="inv-iva10" className="text-[11px] text-muted-foreground">
                IVA 10%
              </Label>
              <Input
                id="inv-iva10"
                type="text"
                inputMode="numeric"
                value={form.iva_10}
                onChange={(e) => updateField('iva_10', formatAmountInput(e.target.value))}
                disabled={isPending}
                className="font-mono text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="inv-iva5" className="text-[11px] text-muted-foreground">
                IVA 5%
              </Label>
              <Input
                id="inv-iva5"
                type="text"
                inputMode="numeric"
                value={form.iva_5}
                onChange={(e) => updateField('iva_5', formatAmountInput(e.target.value))}
                disabled={isPending}
                className="font-mono text-xs"
              />
            </div>

            <div className="space-y-1">
              <Label htmlFor="inv-exentas" className="text-[11px] text-muted-foreground">
                Exentas
              </Label>
              <Input
                id="inv-exentas"
                type="text"
                inputMode="numeric"
                value={form.exentas}
                onChange={(e) => updateField('exentas', formatAmountInput(e.target.value))}
                disabled={isPending}
                className="font-mono text-xs"
              />
            </div>
          </div>

          <div className="flex items-center justify-between rounded-lg border bg-muted/30 px-3 py-2 text-xs">
            <span className="text-muted-foreground">Total IVA calculado</span>
            <Badge
              variant="outline"
              className="font-mono border-emerald-500/30 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
            >
              ₲ {formatIntegerWithDots(calculatedTotalIva)}
            </Badge>
          </div>
        </div>

        {/* Bloque 3: Receptor opcional colapsable */}
        <div className="space-y-2">
          <Button
            type="button"
            variant="ghost"
            size="xs"
            onClick={() => setShowReceptor((prev) => !prev)}
            className="gap-1 px-1 text-xs text-muted-foreground hover:text-foreground"
          >
            {showReceptor ? <ChevronUp className="size-3.5" /> : <ChevronDown className="size-3.5" />}
            Datos del Receptor / Cliente (opcional)
          </Button>

          {showReceptor && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 rounded-xl border bg-muted/20 p-3">
              <div className="space-y-1.5">
                <Label htmlFor="inv-ruc-receptor" className="text-xs text-muted-foreground">
                  RUC Receptor
                </Label>
                <Input
                  id="inv-ruc-receptor"
                  placeholder="4123456-1"
                  value={form.ruc_receptor}
                  onChange={(e) => updateField('ruc_receptor', e.target.value)}
                  disabled={isPending}
                  className="font-mono text-xs"
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="inv-nombre-receptor" className="text-xs text-muted-foreground">
                  Nombre Receptor
                </Label>
                <Input
                  id="inv-nombre-receptor"
                  placeholder="Nombre o razón social"
                  value={form.nombre_receptor}
                  onChange={(e) => updateField('nombre_receptor', e.target.value)}
                  disabled={isPending}
                  className="text-xs"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      <DialogFooter className="pt-2">
        <Button type="button" variant="outline" onClick={onClose} disabled={isPending}>
          Cancelar
        </Button>
        <Button type="submit" variant="default" disabled={isPending} className="gap-2 font-medium">
          {isPending ? (
            <>
              <Loader2 className="size-4 animate-spin" />
              Guardando…
            </>
          ) : (
            'Guardar'
          )}
        </Button>
      </DialogFooter>
    </form>
  )
}

export function InvoiceFormDialog({
  open,
  invoice,
  defaultMonth,
  onOpenChange,
  onSaved,
}: InvoiceFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-xl">
        {open && (
          <InvoiceFormBody
            key={invoice ? `edit-${invoice.id}` : `create-${defaultMonth ?? 'now'}`}
            invoice={invoice}
            defaultMonth={defaultMonth}
            onClose={() => onOpenChange(false)}
            onSaved={onSaved}
          />
        )}
      </DialogContent>
    </Dialog>
  )
}
