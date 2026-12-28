import { useState, useMemo } from 'react'
import {
  BarChart3,
  Download,
  RefreshCw,
  FileSpreadsheet,
  FileText,
  Receipt,
  Layers,
  Eye,
  Pencil,
  Trash2,
  Plus,
  Search,
  ChevronLeft,
  ChevronRight,
  AlertCircle,
  Coins,
  ShieldAlert,
  CalendarRange,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { Alert, AlertTitle, AlertDescription } from '@/components/ui/alert'
import { Input } from '@/components/ui/input'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import { useReports } from '@/hooks/reports/useReports'
import { ExportModal } from '@/components/reports/ExportModal'
import { InvoiceDetailModal } from '@/components/reports/InvoiceDetailModal'
import { InvoiceFormDialog } from '@/components/invoices/InvoiceFormDialog'
import { DeleteInvoiceDialog } from '@/components/invoices/DeleteInvoiceDialog'
import type { InvoiceReportItem } from '@/types'

const MONTHS = [
  { value: '01', label: 'Enero' },
  { value: '02', label: 'Febrero' },
  { value: '03', label: 'Marzo' },
  { value: '04', label: 'Abril' },
  { value: '05', label: 'Mayo' },
  { value: '06', label: 'Junio' },
  { value: '07', label: 'Julio' },
  { value: '08', label: 'Agosto' },
  { value: '09', label: 'Septiembre' },
  { value: '10', label: 'Octubre' },
  { value: '11', label: 'Noviembre' },
  { value: '12', label: 'Diciembre' },
]

function getMonthName(monthStr: string): string {
  const [year, monthPart] = monthStr.split('-')
  const monthIndex = Number(monthPart) - 1
  const monthLabel = MONTHS[monthIndex]?.label || monthPart
  return `${monthLabel} ${year}`
}

function formatAmount(amount?: number): string {
  if (amount === undefined || amount === null) return '0'
  return Math.round(Number(amount)).toLocaleString('es-PY', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  })
}

export function ReportsPage() {
  const {
    currentMonth,
    selectedMonth,
    setSelectedMonth,
    canGoNext,
    handlePrevMonth,
    handleNextMonth,
    invoices,
    isLoading,
    isRefetching,
    error,
    searchQuery,
    setSearchQuery,
    summary,
    refresh,
    // Modal de exportación
    isExportModalOpen,
    setIsExportModalOpen,
    exportScope,
    setExportScope,
    exportMonth,
    setExportMonth,
    exportYear,
    setExportYear,
    exportFormat,
    setExportFormat,
    isExporting,
    exportError,
    exportSuccess,
    openExportModal,
    handleExport,
  } = useReports()

  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceReportItem | null>(null)
  const [isFormOpen, setIsFormOpen] = useState(false)
  const [editingInvoice, setEditingInvoice] = useState<InvoiceReportItem | null>(null)
  const [deletingInvoice, setDeletingInvoice] = useState<InvoiceReportItem | null>(null)

  // Separar año y mes seleccionado
  const [selectedYear, selectedMonthPart] = selectedMonth.split('-')
  const [maxYear, maxMonth] = currentMonth.split('-')
  const isCurrentYear = selectedYear === maxYear
  const maxMonthNum = Number(maxMonth)

  // Lista de años disponibles para el selector (desde el actual hacia atrás)
  const availableYears = useMemo(() => {
    const currentY = Number(maxYear)
    const minYear = Math.min(2020, Number(selectedYear) - 1)
    const list: string[] = []
    for (let y = currentY; y >= minYear; y--) {
      list.push(String(y))
    }
    return list
  }, [maxYear, selectedYear])

  const handleMonthSelect = (newMonthValue: string) => {
    setSelectedMonth(`${selectedYear}-${newMonthValue}`)
  }

  const handleYearSelect = (newYearValue: string) => {
    let targetMonth = selectedMonthPart
    if (newYearValue === maxYear && Number(selectedMonthPart) > maxMonthNum) {
      targetMonth = maxMonth
    }
    setSelectedMonth(`${newYearValue}-${targetMonth}`)
  }

  const openCreateModal = () => {
    setEditingInvoice(null)
    setIsFormOpen(true)
  }

  const openEditModal = (invoice: InvoiceReportItem) => {
    setEditingInvoice(invoice)
    setIsFormOpen(true)
  }

  const handleInvoiceSaved = (saved: InvoiceReportItem) => {
    if (saved.fecha && /^\d{4}-\d{2}/.test(saved.fecha)) {
      const savedMonth = saved.fecha.slice(0, 7)
      if (savedMonth !== selectedMonth && savedMonth <= currentMonth) {
        setSelectedMonth(savedMonth)
      }
    }
  }

  return (
    <div className="space-y-5">
      {/* Barra superior de Título y Botones de Acción */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <Badge variant="outline" className="gap-1 border-primary/20 bg-primary/5 text-primary text-xs">
              <BarChart3 className="size-3" />
              Gestión Fiscal
            </Badge>
          </div>
          <h1 className="font-heading text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
            Mis Facturas y Reportes
          </h1>
          <p className="text-sm text-muted-foreground mt-0.5">
            Administra tus comprobantes por período, carga facturas o exporta a Excel/CSV.
          </p>
        </div>

        {/* Botones de acción principales */}
        <div className="flex flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="default"
            size="sm"
            onClick={openCreateModal}
            className="gap-1.5 font-medium shadow-xs"
          >
            <Plus className="size-4" />
            <span>Nueva Factura</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => openExportModal(selectedMonth)}
            className="gap-2 font-medium"
          >
            <Download className="size-4" />
            <span>Exportar</span>
          </Button>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={refresh}
            disabled={isLoading || isRefetching}
            className="gap-1.5"
            aria-label="Refrescar facturas"
          >
            <RefreshCw className={`size-3.5 ${isLoading || isRefetching ? 'animate-spin' : ''}`} />
            <span className="hidden sm:inline">Actualizar</span>
          </Button>
        </div>
      </div>

      {/* Selector de Mes, Año y Buscador rápido */}
      <Card className="bg-card">
        <CardContent className="p-3.5">
          <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={handlePrevMonth}
                title="Mes anterior"
                aria-label="Mes anterior"
              >
                <ChevronLeft className="size-4" />
              </Button>

              <Select value={selectedMonthPart} onValueChange={handleMonthSelect}>
                <SelectTrigger className="w-40 text-sm font-medium">
                  <SelectValue placeholder="Seleccionar mes" />
                </SelectTrigger>
                <SelectContent>
                  {MONTHS.map((m) => {
                    const isFuture = isCurrentYear && Number(m.value) > maxMonthNum
                    return (
                      <SelectItem key={m.value} value={m.value} disabled={isFuture}>
                        {m.label}
                      </SelectItem>
                    )
                  })}
                </SelectContent>
              </Select>

              <Select value={selectedYear} onValueChange={handleYearSelect}>
                <SelectTrigger className="w-24 text-sm font-medium">
                  <SelectValue placeholder="Año" />
                </SelectTrigger>
                <SelectContent>
                  {availableYears.map((yr) => (
                    <SelectItem key={yr} value={yr}>
                      {yr}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                onClick={handleNextMonth}
                disabled={!canGoNext}
                title={canGoNext ? 'Mes siguiente' : 'Límite alcanzado: mes actual'}
                aria-label="Mes siguiente"
                className={!canGoNext ? 'opacity-40 cursor-not-allowed' : ''}
              >
                <ChevronRight className="size-4" />
              </Button>

              {!canGoNext ? (
                <Badge variant="secondary" className="text-[10px] hidden sm:inline-flex text-muted-foreground">
                  Mes actual
                </Badge>
              ) : (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setSelectedMonth(currentMonth)}
                  className="text-xs text-muted-foreground hover:text-foreground h-8 px-2.5"
                  title="Volver al mes actual"
                >
                  Volver a mes actual
                </Button>
              )}
            </div>

            <div className="relative w-full lg:w-72">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 size-3.5 -translate-y-1/2 text-muted-foreground" />
              <Input
                type="search"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Buscar emisor, RUC, N° o timbrado…"
                className="pl-8 h-8 text-xs"
                aria-label="Buscar comprobantes"
              />
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Métricas Resumen del Mes */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total Factura ({getMonthName(selectedMonth)})
            </CardTitle>
            <div className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
              <Coins className="size-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-mono">
              ₲ {formatAmount(summary.totalImporte)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Importe bruto total del período
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Total IVA Liquidado
            </CardTitle>
            <div className="flex size-7 items-center justify-center rounded-lg bg-emerald-500/10 text-emerald-600 dark:text-emerald-400">
              <Receipt className="size-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold tracking-tight text-emerald-600 dark:text-emerald-400 font-mono">
              ₲ {formatAmount(summary.totalIva)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              {summary.totalIva10 > 0 ? `IVA 10%: ₲${formatAmount(summary.totalIva10)}` : 'Crédito fiscal detectado'}
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Operaciones Exentas
            </CardTitle>
            <div className="flex size-7 items-center justify-center rounded-lg bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <ShieldAlert className="size-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-mono">
              ₲ {formatAmount(summary.totalExentas)}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Subtotal libre de IVA del período
            </p>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between pb-2 space-y-0">
            <CardTitle className="text-xs font-medium text-muted-foreground">
              Comprobantes
            </CardTitle>
            <div className="flex size-7 items-center justify-center rounded-lg bg-teal-500/10 text-teal-600 dark:text-teal-400">
              <Layers className="size-4" />
            </div>
          </CardHeader>
          <CardContent>
            <div className="text-xl sm:text-2xl font-bold tracking-tight text-foreground font-mono">
              {summary.cantidadFacturas}
            </div>
            <p className="text-[11px] text-muted-foreground mt-1">
              Facturas registradas en {getMonthName(selectedMonth)}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Alerta de Error de carga */}
      {error && (
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>No se pudieron obtener las facturas del mes</AlertTitle>
          <AlertDescription className="mt-1 space-y-2">
            <p>{error}</p>
            <Button type="button" variant="outline" size="xs" onClick={refresh}>
              Reintentar
            </Button>
          </AlertDescription>
        </Alert>
      )}

      {/* Listado de Facturas */}
      <Card>
        <CardHeader className="flex flex-row items-center justify-between border-b pb-3.5">
          <div>
            <CardTitle className="text-base">Comprobantes Registrados</CardTitle>
            <CardDescription className="text-xs">
              Listado de {getMonthName(selectedMonth)}
            </CardDescription>
          </div>
          <div className="flex items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                openExportModal({
                  scope: 'month',
                  month: selectedMonth,
                  format: 'xlsx',
                })
              }
              className="gap-1 text-xs hidden sm:inline-flex"
            >
              <FileSpreadsheet className="size-3 text-emerald-600" /> Excel
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                openExportModal({
                  scope: 'month',
                  month: selectedMonth,
                  format: 'csv',
                })
              }
              className="gap-1 text-xs hidden sm:inline-flex"
            >
              <FileText className="size-3 text-teal-600 dark:text-teal-400" /> CSV
            </Button>
            <Button
              type="button"
              variant="outline"
              size="xs"
              onClick={() =>
                openExportModal({
                  scope: 'year',
                  year: selectedYear,
                  format: 'xlsx',
                })
              }
              className="gap-1 text-xs hidden sm:inline-flex"
              title={`Exportar reporte anual completo de ${selectedYear}`}
            >
              <CalendarRange className="size-3 text-primary" /> Anual {selectedYear}
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-0">
          {isLoading ? (
            <div className="flex flex-col items-center justify-center py-10 text-muted-foreground space-y-2">
              <RefreshCw className="size-6 animate-spin text-primary" />
              <p className="text-xs">Cargando facturas de {getMonthName(selectedMonth)}…</p>
            </div>
          ) : invoices.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 text-center text-muted-foreground px-4 space-y-3">
              <Receipt className="size-9 text-muted-foreground/50" />
              <div className="space-y-1">
                <p className="font-medium text-foreground text-sm">
                  {searchQuery.trim()
                    ? 'No hay coincidencias con tu búsqueda'
                    : 'No se encontraron facturas para este mes'}
                </p>
                <p className="text-xs max-w-sm">
                  {searchQuery.trim()
                    ? 'Intenta limpiar el filtro o buscar por otro RUC, número o emisor.'
                    : `Aún no tienes facturas registradas en ${getMonthName(selectedMonth)}. Puedes subir una foto o agregar una factura.`}
                </p>
              </div>
              {searchQuery.trim() ? (
                <Button type="button" variant="outline" size="sm" onClick={() => setSearchQuery('')}>
                  Limpiar búsqueda
                </Button>
              ) : (
                <Button
                  type="button"
                  variant="default"
                  size="sm"
                  onClick={openCreateModal}
                  className="gap-1.5 font-medium shadow-xs"
                >
                  <Plus className="size-4" />
                  <span>Nueva Factura</span>
                </Button>
              )}
            </div>
          ) : (
            <>
              {/* Tabla para Escritorio / Tablets */}
              <div className="hidden md:block">
                <Table>
                  <TableHeader>
                    <TableRow>
                      <TableHead className="w-28">Fecha</TableHead>
                      <TableHead>Nombre Emisor</TableHead>
                      <TableHead className="w-32">RUC</TableHead>
                      <TableHead className="w-36">N° Factura</TableHead>
                      <TableHead className="w-24">Origen</TableHead>
                      <TableHead className="text-right w-32">Totales IVA</TableHead>
                      <TableHead className="text-right w-28">Exentas</TableHead>
                      <TableHead className="text-right w-36">Total Factura</TableHead>
                      <TableHead className="w-28 text-center">Acciones</TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {invoices.map((inv) => {
                      const fecha = inv.fecha || '-'
                      const nombreEmisor = inv.nombre_emisor || inv.emisor || inv.proveedor || 'Sin nombre'
                      const ruc = inv.ruc_emisor || inv.ruc || inv.cuit || '-'
                      const numero = inv.numero_factura || inv.numero || '-'
                      const totalIva = inv.total_iva ?? inv.iva ?? 0
                      const exentas = inv.exentas ?? 0
                      const totalFactura = inv.total_factura ?? inv.total ?? 0
                      const isManual = inv.origen_carga === 'MANUAL'

                      return (
                        <TableRow
                          key={inv.id}
                          className="cursor-pointer hover:bg-muted/40 transition-colors"
                          onClick={() => setSelectedInvoice(inv)}
                        >
                          <TableCell className="font-mono text-xs text-foreground font-medium whitespace-nowrap">
                            {fecha}
                          </TableCell>

                          <TableCell className="font-medium text-foreground max-w-xs truncate" title={nombreEmisor}>
                            {nombreEmisor}
                          </TableCell>

                          <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                            {ruc}
                          </TableCell>

                          <TableCell className="font-mono text-xs text-muted-foreground whitespace-nowrap">
                            {numero}
                          </TableCell>

                          <TableCell>
                            <Badge
                              variant="outline"
                              className={
                                isManual
                                  ? 'border-border bg-muted text-foreground text-[10px]'
                                  : 'border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-300 text-[10px]'
                              }
                            >
                              {isManual ? 'Manual' : 'OCR'}
                            </Badge>
                          </TableCell>

                          <TableCell className="text-right font-mono text-xs">
                            <span className="font-semibold text-emerald-600 dark:text-emerald-400">
                              ₲ {formatAmount(totalIva)}
                            </span>
                            {inv.iva_10 !== undefined && inv.iva_10 > 0 && (
                              <span className="block text-[10px] text-muted-foreground">
                                10%: ₲{formatAmount(inv.iva_10)}
                              </span>
                            )}
                          </TableCell>

                          <TableCell className="text-right font-mono text-xs text-muted-foreground">
                            ₲ {formatAmount(exentas)}
                          </TableCell>

                          <TableCell className="text-right font-bold font-mono text-sm text-foreground whitespace-nowrap">
                            ₲ {formatAmount(totalFactura)}
                          </TableCell>

                          <TableCell className="text-center">
                            <div
                              className="inline-flex items-center justify-center gap-1"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                onClick={() => setSelectedInvoice(inv)}
                                title="Ver detalle"
                                aria-label="Ver detalle"
                              >
                                <Eye className="size-3.5 text-muted-foreground hover:text-foreground" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                onClick={() => openEditModal(inv)}
                                title="Editar factura"
                                aria-label="Editar factura"
                              >
                                <Pencil className="size-3.5 text-muted-foreground hover:text-foreground" />
                              </Button>
                              <Button
                                type="button"
                                variant="ghost"
                                size="icon-xs"
                                onClick={() => setDeletingInvoice(inv)}
                                title="Eliminar factura"
                                aria-label="Eliminar factura"
                              >
                                <Trash2 className="size-3.5 text-destructive" />
                              </Button>
                            </div>
                          </TableCell>
                        </TableRow>
                      )
                    })}
                  </TableBody>
                </Table>
              </div>

              {/* Cards optimizadas para Smartphones / PWA Móvil */}
              <div className="divide-y md:hidden">
                {invoices.map((inv) => {
                  const fecha = inv.fecha || 'Sin fecha'
                  const nombreEmisor = inv.nombre_emisor || inv.emisor || inv.proveedor || 'Sin nombre'
                  const ruc = inv.ruc_emisor || inv.ruc || inv.cuit || '-'
                  const numero = inv.numero_factura || inv.numero || '-'
                  const totalIva = inv.total_iva ?? inv.iva ?? 0
                  const exentas = inv.exentas ?? 0
                  const totalFactura = inv.total_factura ?? inv.total ?? 0
                  const isManual = inv.origen_carga === 'MANUAL'

                  return (
                    <div
                      key={inv.id}
                      onClick={() => setSelectedInvoice(inv)}
                      className="p-3.5 space-y-2 cursor-pointer active:bg-muted/40 transition-colors"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            <p className="font-semibold text-sm text-foreground truncate">{nombreEmisor}</p>
                            <Badge
                              variant="outline"
                              className={
                                isManual
                                  ? 'border-border bg-muted text-foreground text-[10px] shrink-0'
                                  : 'border-teal-500/30 bg-teal-500/10 text-teal-700 dark:text-teal-300 text-[10px] shrink-0'
                              }
                            >
                              {isManual ? 'Manual' : 'OCR'}
                            </Badge>
                          </div>
                          <p className="font-mono text-xs text-muted-foreground">RUC: {ruc}</p>
                        </div>
                        <span className="font-mono font-bold text-base text-primary shrink-0">
                          ₲ {formatAmount(totalFactura)}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-xs text-muted-foreground font-mono">
                        <span>N° {numero}</span>
                        <span>{fecha}</span>
                      </div>

                      <div className="flex items-center justify-between text-[11px] pt-1.5 border-t border-border/50">
                        <div className="flex items-center gap-3">
                          <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                            IVA: ₲{formatAmount(totalIva)}
                          </span>
                          {exentas > 0 && (
                            <span className="text-muted-foreground">
                              Exentas: ₲{formatAmount(exentas)}
                            </span>
                          )}
                        </div>
                        <div
                          className="flex items-center gap-1"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => openEditModal(inv)}
                            aria-label="Editar factura"
                          >
                            <Pencil className="size-3.5 text-muted-foreground hover:text-foreground" />
                          </Button>
                          <Button
                            type="button"
                            variant="ghost"
                            size="icon-xs"
                            onClick={() => setDeletingInvoice(inv)}
                            aria-label="Eliminar factura"
                          >
                            <Trash2 className="size-3.5 text-destructive" />
                          </Button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Modal de Exportación (mensual o anual en Excel/CSV) */}
      <ExportModal
        isOpen={isExportModalOpen}
        onClose={() => setIsExportModalOpen(false)}
        scope={exportScope}
        onScopeChange={setExportScope}
        month={exportMonth}
        maxMonth={currentMonth}
        onMonthChange={setExportMonth}
        year={exportYear}
        availableYears={availableYears}
        onYearChange={setExportYear}
        format={exportFormat}
        onFormatChange={setExportFormat}
        onExport={handleExport}
        isExporting={isExporting}
        error={exportError}
        success={exportSuccess}
      />

      {/* Modal de Detalle individual con accesos a Editar / Eliminar */}
      <InvoiceDetailModal
        invoice={selectedInvoice}
        onClose={() => setSelectedInvoice(null)}
        onEdit={openEditModal}
        onDelete={setDeletingInvoice}
      />

      {/* Modal de Alta / Edición */}
      <InvoiceFormDialog
        open={isFormOpen}
        invoice={editingInvoice}
        defaultMonth={selectedMonth}
        onOpenChange={setIsFormOpen}
        onSaved={handleInvoiceSaved}
      />

      {/* Modal de Confirmación de Eliminación */}
      <DeleteInvoiceDialog
        invoice={deletingInvoice}
        onClose={() => setDeletingInvoice(null)}
      />
    </div>
  )
}
