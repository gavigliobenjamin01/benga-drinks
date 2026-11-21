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
  onSalaryPercentageChange
}) {
  const [showRestockDetail, setShowRestockDetail] = useState(false);
  const [filterMode, setFilterMode] = useState('pending'); // 'pending' | 'all' | 'low'

  const restockList = metrics?.restockBreakdown || [];

  const displayedList = useMemo(() => {
    if (filterMode === 'pending') return restockList.filter((r) => r.pendingQty > 0);
    if (filterMode === 'low') return restockList.filter((r) => r.currentStock <= r.minStock);
    return restockList;
  }, [restockList, filterMode]);

  if (!isOpen) return null;

  const handleClose = () => {
    setShowRestockDetail(false);
    setFilterMode('pending');
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-lg rounded-3xl p-6 space-y-5 shadow-2xl max-h-[90vh] flex flex-col">
        {!showRestockDetail ? (
          <>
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
              {/* CAJA 1: REPOSICIÓN PENDIENTE */}
              <div
                onClick={() => setShowRestockDetail(true)}
                className="bg-slate-950 hover:bg-slate-950/70 p-4 rounded-2xl border border-blue-500/30 hover:border-blue-400 cursor-pointer transition space-y-2 group"
              >
                <div className="flex justify-between items-center gap-2">
                  <span className="text-xs font-bold text-blue-400 flex items-center gap-1.5 uppercase tracking-wider">
                    <ShieldCheck className="w-4 h-4 shrink-0" /> Caja 1: Costo de Reposición Pendiente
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
                  Faltan reponer <strong className="text-slate-200">{metrics.pendingUnitsTotal || 0} u.</strong> (se descuenta solo al cargar en Ingreso Mercadería).
                </p>
                <div className="text-[10px] font-mono text-slate-500 pt-1 border-t border-slate-800/80 flex justify-between">
                  <span>Vendido histórico: {formatCurrency(metrics.historicalSalesCost)}</span>
                  <span>Invertido: {formatCurrency(metrics.totalInvestedInEntries)}</span>
                </div>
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
                  Ganancia real acumulada desde el día 1 (ventas cobradas menos costo de lo vendido y gastos).
                </p>
              </div>

              {/* CAJA 3: SUELDO VS CRECIMIENTO */}
              <div className="bg-slate-950 p-4 rounded-2xl border border-fuchsia-500/30 space-y-3">
                <div className="flex justify-between items-center">
                  <span className="text-xs font-bold text-fuchsia-400 flex items-center gap-1.5 uppercase tracking-wider">
                    <PieChart className="w-4 h-4" /> Caja 3: Tu Sueldo vs. Crecimiento
                  </span>
                  <span className="text-[10px] bg-fuchsia-500/20 text-fuchsia-300 font-bold px-2 py-0.5 rounded-full border border-fuchsia-500/30">
                    Distribución
                  </span>
                </div>

                <div className="space-y-1.5 pt-1">
                  <div className="flex justify-between text-xs text-slate-300 font-medium">
                    <span>Tu Sueldo: <strong className="text-fuchsia-400 font-mono">{salaryPercentage}%</strong></span>
                    <span>Crecimiento: <strong className="text-purple-400 font-mono">{100 - salaryPercentage}%</strong></span>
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
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Tu Sueldo / Retiro</span>
                    <span className="font-mono font-bold text-lg text-fuchsia-400 block mt-0.5">
                      {formatCurrency(metrics.totalSalaryProfit)}
                    </span>
                  </div>
                  <div className="bg-slate-900 p-3 rounded-xl border border-purple-500/20 text-center">
                    <span className="text-[10px] text-slate-400 uppercase font-semibold block">Reinversión</span>
                    <span className="font-mono font-bold text-lg text-purple-400 block mt-0.5">
                      {formatCurrency(Math.max(0, metrics.netProfit) * ((100 - salaryPercentage) / 100))}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            <button onClick={handleClose} className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-3 rounded-2xl text-xs transition flex-shrink-0">
              Cerrar
            </button>
          </>
        ) : (
          <>
            {/* DETALLE HISTÓRICO DE REPOSICIÓN */}
            <div className="flex justify-between items-center border-b border-slate-800 pb-3 flex-shrink-0">
              <div className="flex items-center gap-2.5">
                <button
                  onClick={() => setShowRestockDetail(false)}
                  className="p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-200 transition"
                >
                  <ArrowLeft className="w-4 h-4" />
                </button>
                <div>
                  <h3 className="font-bold text-base text-white flex items-center gap-1.5">
                    <Package className="w-4 h-4 text-blue-400" /> Control de Reposición
                  </h3>
                  <p className="text-[11px] text-slate-400">Historial completo desde el día 1</p>
                </div>
              </div>
              <button onClick={handleClose} className="text-slate-400 hover:text-white">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="bg-slate-950 p-3 rounded-2xl border border-blue-500/20 space-y-2.5 text-xs flex-shrink-0">
              <div className="flex items-center justify-between">
                <span className="text-[10px] text-slate-400 uppercase font-bold">Total a Reponer:</span>
                <span className="font-mono font-bold text-blue-400 text-sm">
                  {metrics.pendingUnitsTotal || 0} u. ({formatCurrency(metrics.totalCost)})
                </span>
              </div>

              <div className="flex gap-1.5">
                {[
                  { id: 'pending', label: 'Faltan Reponer' },
                  { id: 'all', label: `Todos (${restockList.length})` },
                  { id: 'low', label: 'Stock Bajo' }
                ].map((btn) => (
                  <button
                    key={btn.id}
                    type="button"
                    onClick={() => setFilterMode(btn.id)}
                    className={`flex-1 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                      filterMode === btn.id
                        ? 'bg-blue-500/20 text-blue-300 border-blue-500/50'
                        : 'bg-slate-900 text-slate-400 border-slate-800 hover:text-slate-200'
                    }`}
                  >
                    {btn.label}
                  </button>
                ))}
              </div>
            </div>

            <div className="space-y-2 overflow-y-auto pr-1 flex-1 text-xs">
              {displayedList.length === 0 ? (
                <div className="text-center text-slate-500 py-10 bg-slate-950/50 rounded-2xl border border-slate-800">
                  {filterMode === 'pending'
                    ? '🎉 ¡Todo al día! Ya repusiste todo lo vendido.'
                    : 'No hay productos en este filtro.'}
                </div>
              ) : (
                displayedList.map((row) => {
                  const isUpToDate = row.pendingQty === 0;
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
                              <CheckCircle2 className="w-3 h-3" /> Al día
                            </span>
                          ) : (
                            <span className="text-[10px] px-2 py-0.5 rounded-lg bg-blue-500/20 text-blue-300 border border-blue-500/40 font-mono font-bold">
                              Faltan: {row.pendingQty} u.
                            </span>
                          )}
                        </div>

                        <div className="flex items-center gap-2 flex-wrap text-[10px] font-mono text-slate-400">
                          <span>Inicio: <strong className="text-slate-300">{row.initialStock}</strong></span>
                          <span>•</span>
                          <span>Vend: <strong className="text-slate-200">{row.soldQty}</strong></span>
                          <span>•</span>
                          <span>Ingr: <strong className="text-emerald-400">{row.restockedQty}</strong></span>
                          <span>•</span>
                          <span className={row.currentStock <= 0 ? 'text-red-400 font-bold' : row.currentStock <= row.minStock ? 'text-amber-400 font-bold' : 'text-slate-300'}>
                            Hoy: {row.currentStock}
                          </span>
                        </div>
                      </div>

                      <div className="text-right font-mono shrink-0">
                        <span className="text-[10px] text-slate-500 block">A reponer</span>
                        <span className={`text-xs font-bold ${isUpToDate ? 'text-emerald-400' : 'text-slate-200'}`}>
                          {formatCurrency(row.pendingCost)}
                        </span>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <button
              onClick={() => setShowRestockDetail(false)}
              className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-3 rounded-2xl text-xs transition flex-shrink-0"
            >
              ← Volver a las 3 Cajas
            </button>
          </>
        )}
      </div>
    </div>
  );
}