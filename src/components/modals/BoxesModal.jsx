import React, { useState, useMemo } from 'react';
import {
  X,
  Wallet,
  ShieldCheck,
  TrendingUp,
  PieChart,
  Package,
  ArrowLeft,
  ChevronRight,
  CheckCircle2
} from 'lucide-react';
import { formatCurrency } from '../../utils';

export default function BoxesModal({
  isOpen,
  onClose,
  metrics,
  salaryPercentage,
  onSalaryPercentageChange,
  sales = [],
  products = [],
  promos = [],
  stockEntries = []
}) {
  const [showRestockDetail, setShowRestockDetail] = useState(false);
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'pending' | 'low'

  // Calcula vendidos (desarmando combos) y descuenta lo que ya entró en Ingreso de Mercadería
  const restockBreakdown = useMemo(() => {
    const map = {};

    const getOrCreateRow = (prodId, prodName) => {
      const prodObj = products.find(
        (p) =>
          p.id === prodId ||
          (prodName && p.name && p.name.toLowerCase().trim() === prodName.toLowerCase().trim())
      );

      const key = prodObj ? prodObj.id : prodId || prodName;
      if (!key) return null;

      if (!map[key]) {
        map[key] = {
          id: key,
          name: prodObj?.name || prodName || 'Producto',
          category: prodObj?.category || 'General',
          soldQty: 0,
          restockedQty: 0,
          pendingQty: 0,
          currentStock: Number(prodObj?.stock ?? 0),
          minStock: Number(prodObj?.minStock ?? 5),
          costPrice: Number(prodObj?.costPrice ?? prodObj?.cost ?? 0),
          pendingCost: 0
        };
      }
      return map[key];
    };

    // 1. Sumamos todo lo vendido (desarmando combos)
    (sales || []).forEach((sale) => {
      (sale.items || []).forEach((item) => {
        const saleItemQty = Number(item.qty || item.quantity || 1);
        const promoDef = promos.find((pr) => pr.id === item.id || pr.name === item.name);
        const subItems = item.items || item.raw?.items || promoDef?.items || [];
        const isPromoItem = item.type === 'promo' || item.isPromo || subItems.length > 0;

        if (isPromoItem && subItems.length > 0) {
          subItems.forEach((sub) => {
            const subQty = Number(sub.quantity || sub.qty || 1) * saleItemQty;
            const subTargetId = sub.productId || sub.id;
            const row = getOrCreateRow(subTargetId, sub.name || 'Componente');
            if (row) row.soldQty += subQty;
          });
        } else {
          const row = getOrCreateRow(item.id, item.name);
          if (row) row.soldQty += saleItemQty;
        }
      });
    });

    // 2. Descontamos todo lo que ya ingresaste en "Ingreso Mercadería"
    (stockEntries || []).forEach((entry) => {
      (entry.items || []).forEach((entryItem) => {
        const qtyEntered = Number(entryItem.qty || entryItem.quantity || 0);
        if (qtyEntered <= 0) return;
        const row = getOrCreateRow(entryItem.id, entryItem.name);
        if (row) row.restockedQty += qtyEntered;
      });
    });

    // 3. Calculamos cuánto falta reponer realmente de cada bebida
    return Object.values(map)
      .map((row) => {
        const pendingQty = Math.max(0, row.soldQty - row.restockedQty);
        return {
          ...row,
          pendingQty,
          pendingCost: pendingQty * row.costPrice
        };
      })
      .filter((row) => row.soldQty > 0)
      .sort((a, b) => b.pendingQty - a.pendingQty || b.soldQty - a.soldQty);
  }, [sales, products, promos, stockEntries]);

  const displayedList = useMemo(() => {
    if (filterMode === 'pending') {
      return restockBreakdown.filter((r) => r.pendingQty > 0);
    }
    if (filterMode === 'low') {
      return restockBreakdown.filter((r) => r.currentStock <= r.minStock);
    }
    return restockBreakdown;
  }, [restockBreakdown, filterMode]);

  const totalsSummary = useMemo(() => {
    return restockBreakdown.reduce(
      (acc, r) => {
        acc.pendingUnits += r.pendingQty;
        acc.pendingCost += r.pendingCost;
        return acc;
      },
      { pendingUnits: 0, pendingCost: 0 }
    );
  }, [restockBreakdown]);

  if (!isOpen) return null;

  const handleClose = () => {
    setShowRestockDetail(false);
    setFilterMode('all');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-3xl p-6 space-y-5 shadow-2xl max-h-[90vh] flex flex-col">
        {!showRestockDetail ? (
          <>
            {/* ENCABEZADO PRINCIPAL: SISTEMA DE LAS 3 CAJAS */}
            <div className="flex justify-between items-center border-b border-slate-800 pb-3 flex-shrink-0">
              <div>
                <h3 className="font-bold text-base text-white flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-fuchsia-400" /> Sistema de las 3 Cajas
                </h3>
                <p className="text-[11px] text-slate-400">Control de fondos para no descapitalizar tu negocio</p>
              </div>
              <button onClick={handleClose} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 overflow-y-auto pr-1">
              {/* CAJA 1 CLICKEABLE */}
              <div
                onClick={() => setShowRestockDetail(true)}
                className="bg-slate-950 hover:bg-slate-950/70 p-4 rounded-2xl border border-blue-500/30 hover:border-blue-400 cursor-pointer transition space-y-2 group"
              >
                <div className="flex justify-between items-center gap-2">
                  <span className="text-xs font-bold text-blue-400 flex items-center gap-1.5 uppercase tracking-wider">
                    <ShieldCheck className="w-4 h-4 shrink-0" /> Caja 1: Costo de Reposición (Plata del Negocio)
                  </span>
                  <span className="text-[10px] bg-blue-500/20 text-blue-300 font-bold px-2 py-0.5 rounded-full border border-blue-500/30 whitespace-nowrap">
                    NO SE TOCA
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <div className="font-mono text-2xl font-bold text-white group-hover:text-blue-300 transition">
                    {formatCurrency(metrics.totalCost)}
                  </div>
                  <span className="text-[11px] font-bold text-blue-400 bg-blue-500/10 group-hover:bg-blue-500/20 border border-blue-500/30 px-2.5 py-1 rounded-xl flex items-center gap-1 transition whitespace-nowrap">
                    Ver qué reponer <ChevronRight className="w-3.5 h-3.5" />
                  </span>
                </div>

                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Tocá acá para ver qué se vendió, qué ya repusiste en Ingreso de Mercadería y cuánto falta comprar.
                </p>
              </div>

              {/* CAJA 2: GANANCIA NETA LIMPIA */}
              <div className="bg-slate-950 p-4 rounded-2xl border border-emerald-500/30 space-y-2">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-emerald-400 flex items-center gap-1.5 uppercase tracking-wider">
                    <TrendingUp className="w-4 h-4" /> Caja 2: Ganancia Neta Limpia
                  </span>
                  <span className="text-[10px] bg-emerald-500/20 text-emerald-300 font-bold px-2 py-0.5 rounded-full border border-emerald-500/30">
                    Rendimiento Real
                  </span>
                </div>
                <div className="font-mono text-2xl font-bold text-emerald-400">
                  {formatCurrency(metrics.netProfit)}
                </div>
                <p className="text-[11px] text-slate-400 leading-relaxed">
                  Es la diferencia directa entre lo cobrado y los costos de ventas.
                </p>
              </div>

              {/* CAJA 3: SUELDO VS FONDO DE CRECIMIENTO */}
              <div className="bg-slate-950 p-4 rounded-2xl border border-fuchsia-500/30 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-fuchsia-400 flex items-center gap-1.5 uppercase tracking-wider">
                    <PieChart className="w-4 h-4" /> Caja 3: Tu Sueldo vs. Fondo de Crecimiento
                  </span>
                  <span className="text-[10px] bg-fuchsia-500/20 text-fuchsia-300 font-bold px-2 py-0.5 rounded-full border border-fuchsia-500/30">
                    Distribución
                  </span>
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between text-xs text-slate-300 font-medium">
                    <span>
                      Tu Sueldo: <strong className="text-fuchsia-400 font-mono">{salaryPercentage}%</strong>
                    </span>
                    <span>
                      Fondo Crecimiento:{' '}
                      <strong className="text-purple-400 font-mono">{100 - salaryPercentage}%</strong>
                    </span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={salaryPercentage}
                    onChange={(e) => onSalaryPercentageChange(Number(e.target.value))}
                    className="w-full accent-fuchsia-500 bg-slate-800 rounded-lg cursor-pointer h-2"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-800">
                  <div className="bg-slate-900 p-3 rounded-xl border border-fuchsia-500/20 text-center">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                      Tu Sueldo / Retiro
                    </span>
                    <span className="font-mono font-bold text-lg text-fuchsia-400 block mt-0.5">
                      {formatCurrency(metrics.totalSalaryProfit)}
                    </span>
                  </div>
                  <div className="bg-slate-900 p-3 rounded-xl border border-purple-500/20 text-center">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">
                      Reinversión
                    </span>
                    <span className="font-mono font-bold text-lg text-purple-400 block mt-0.5">
                      {formatCurrency(metrics.netProfit * ((100 - salaryPercentage) / 100))}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <button
              onClick={handleClose}
              className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-3 rounded-2xl text-xs transition flex-shrink-0"
            >
              Cerrar
            </button>
          </>
        ) : (
          <>
            {/* SEGUNDA VISTA: DETALLE DE REPOSICIÓN AUTOMÁTICA */}
            <div className="flex justify-between items-center border-b border-slate-800 pb-3 flex-shrink-0">
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setShowRestockDetail(false)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
                  title="Volver a las 3 Cajas"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <h3 className="font-bold text-base text-white flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-blue-400" /> Control de Reposición
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Descuenta automático lo cargado en Ingreso Mercadería
                  </p>
                </div>
              </div>
              <button onClick={handleClose} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* RESUMEN PENDIENTE + BOTONES DE FILTRO */}
            <div className="bg-slate-950 p-3 rounded-2xl border border-blue-500/20 space-y-2.5 text-xs flex-shrink-0">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Falta Reponer (Neto):</span>
                <span className="font-mono font-bold text-blue-400 text-sm">
                  {totalsSummary.pendingUnits} u. ({formatCurrency(totalsSummary.pendingCost)})
                </span>
              </div>

              <div className="flex gap-1.5">
                <button
                  type="button"
                  onClick={() => setFilterMode('all')}
                  className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                    filterMode === 'all'
                      ? 'bg-blue-500/20 text-blue-300 border-blue-500/50'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  Todos ({restockBreakdown.length})
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('pending')}
                  className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                    filterMode === 'pending'
                      ? 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/50'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  Faltan Reponer
                </button>
                <button
                  type="button"
                  onClick={() => setFilterMode('low')}
                  className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                    filterMode === 'low'
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/50'
                      : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                  }`}
                >
                  Stock Bajo
                </button>
              </div>
            </div>

            {/* LISTADO POR PRODUCTO */}
            <div className="space-y-2 overflow-y-auto pr-1 flex-1 text-xs">
              {displayedList.length === 0 ? (
                <div className="text-center text-slate-500 py-10 bg-slate-950/50 rounded-2xl border border-slate-800">
                  {filterMode === 'pending'
                    ? '🎉 ¡Al día! Todo lo vendido ya fue ingresado en mercadería.'
                    : filterMode === 'low'
                    ? 'No hay productos vendidos con stock bajo.'
                    : 'Todavía no hay ventas registradas.'}
                </div>
              ) : (
                displayedList.map((row) => {
                  const isUpToDate = row.pendingQty === 0;
                  const isOut = row.currentStock <= 0;
                  const isLow = row.currentStock <= row.minStock;

                  return (
                    <div
                      key={row.id}
                      className={`bg-slate-950 border rounded-2xl p-3 flex items-center justify-between gap-3 ${
                        isUpToDate ? 'border-emerald-500/20 opacity-80' : 'border-slate-800/90'
                      }`}
                    >
                      <div className="min-w-0 flex-1 space-y-1.5">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-bold text-slate-100 truncate">{row.name}</span>
                          {isUpToDate ? (
                            <span className="text-[10px] px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-400 border border-emerald-500/30 font-bold flex items-center gap-1">
                              <CheckCircle2 className="w-3 h-3" /> Repuesto al día
                            </span>
                          ) : (
                            <span className="text-[10px] px-2 py-0.5 rounded-lg bg-blue-500/20 text-blue-300 border border-blue-500/40 font-mono font-bold">
                              Faltan: {row.pendingQty} u.
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2.5 flex-wrap text-[10px] font-mono text-slate-400">
                          <span>Vendidos: <strong className="text-slate-200">{row.soldQty}</strong></span>
                          <span>•</span>
                          <span>Ingresados: <strong className="text-emerald-400">{row.restockedQty}</strong></span>
                          <span>•</span>
                          <span
                            className={
                              isOut
                                ? 'text-red-400 font-bold'
                                : isLow
                                ? 'text-amber-400 font-bold'
                                : 'text-slate-300'
                            }
                          >
                            Stock hoy: {row.currentStock}
                          </span>
                        </div>
                      </div>

                      <div className="text-right font-mono shrink-0">
                        <span className="text-[10px] text-slate-500 block">A reponer</span>
                        <span
                          className={`text-xs font-bold ${
                            isUpToDate ? 'text-emerald-400' : 'text-slate-200'
                          }`}
                        >
                          {formatCurrency(row.pendingCost)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="flex gap-2 pt-1 flex-shrink-0">
              <button
                onClick={() => setShowRestockDetail(false)}
                className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-3 rounded-2xl text-xs transition"
              >
                ← Volver a las Cajas
              </button>
              <button
                onClick={handleClose}
                className="px-5 bg-slate-800/70 hover:bg-slate-700 text-slate-400 hover:text-white font-bold py-3 rounded-2xl text-xs transition"
              >
                Cerrar
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}