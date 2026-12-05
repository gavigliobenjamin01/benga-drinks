import React, { useState } from 'react';
import { Search, Plus, Trash2, PackageCheck, History, Receipt } from 'lucide-react';
import { formatCurrency, formatDate } from "../../utils";

export default function StockEntryTab({
  products,
  stockEntries = [],
  entrySearchTerm,
  setEntrySearchTerm,
  entryCart,
  addToEntryCart,
  updateEntryQty,
  setEntryCart,
  entryEfectivoInput,
  setEntryEfectivoInput,
  entryTransferenciaInput,
  setEntryTransferenciaInput,
  handleRegisterStockEntry,
  handleDeleteStockEntry,
  expenses = [],
  onAddExpense,
  onDeleteExpense
}) {
  // ESTADOS PARA ORIGEN DE PAGO DEL INGRESO DE STOCK
  const [entryPaymentSource, setEntryPaymentSource] = useState('caja'); // 'caja' | 'mixto' | 'personal'
  const [entryMontoCajaInput, setEntryMontoCajaInput] = useState('');

  // ESTADOS PARA EL FORMULARIO DE GASTOS VARIOS
  const [expenseDesc, setExpenseDesc] = useState('');
  const [expenseAmount, setExpenseAmount] = useState('');
  const [expenseMethod, setExpenseMethod] = useState('Efectivo');

  const handleExpenseSubmit = (e) => {
    e.preventDefault();
    if (!expenseDesc.trim() || !expenseAmount || Number(expenseAmount) <= 0) return;

    if (onAddExpense) {
      onAddExpense({
        description: expenseDesc.trim(),
        amount: Number(expenseAmount),
        paymentMethod: expenseMethod,
        date: new Date().toISOString()
      });
    }

    setExpenseDesc('');
    setExpenseAmount('');
  };

  const filteredProducts = products.filter(
    (p) =>
      p.name?.toLowerCase().includes(entrySearchTerm.toLowerCase()) ||
      p.brand?.toLowerCase().includes(entrySearchTerm.toLowerCase())
  );

  const handleDirectQtyChange = (id, value) => {
    const parsed = parseInt(value, 10);
    const newQty = isNaN(parsed) || parsed < 1 ? 1 : parsed;
    setEntryCart((prev) =>
      prev.map((item) => (item.id === id ? { ...item, qty: newQty } : item))
    );
  };

  const efctVal = parseFloat(entryEfectivoInput) || 0;
  const transfVal = parseFloat(entryTransferenciaInput) || 0;
  const calculatedTotal = efctVal + transfVal;

  // Cálculo de cuánto sale realmente de la caja del negocio
  const montoDescuentoCajaReal =
    calculatedTotal <= 0
      ? 0
      : entryPaymentSource === 'caja'
      ? calculatedTotal
      : entryPaymentSource === 'mixto'
      ? parseFloat(entryMontoCajaInput) || 0
      : 0;

  const handleConfirmEntry = async (e) => {
    if (e && e.preventDefault) e.preventDefault();
    if (typeof handleRegisterStockEntry === 'function') {
      await handleRegisterStockEntry({
        paymentSource: calculatedTotal === 0 ? 'sin_costo' : entryPaymentSource,
        montoCaja: montoDescuentoCajaReal
      });
      setEntryPaymentSource('caja');
      setEntryMontoCajaInput('');
    }
  };

  return (
    <div className="space-y-8">
      {/* SECCIÓN REGISTRO DE INGRESO */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* LADO IZQUIERDO: BUSCADOR Y PRODUCTOS */}
        <div className="lg:col-span-7 space-y-4">
          <div className="relative">
            <Search className="absolute left-3.5 top-3 w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Buscar producto para sumar stock..."
              value={entrySearchTerm}
              onChange={(e) => setEntrySearchTerm(e.target.value)}
              className="w-full bg-slate-900/90 border border-slate-800 rounded-2xl pl-10 pr-4 py-2.5 text-sm text-slate-100 placeholder-slate-500 focus:outline-none focus:border-fuchsia-500 transition"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 max-h-[450px] overflow-y-auto pr-1">
            {filteredProducts.map((prod) => (
              <div
                key={prod.id}
                onClick={() => addToEntryCart(prod)}
                className="bg-slate-900/80 border border-slate-800 hover:border-fuchsia-500/50 p-3.5 rounded-2xl cursor-pointer transition flex items-center justify-between group hover:scale-[1.01]"
              >
                <div>
                  <span className="text-[10px] uppercase font-bold text-slate-500">{prod.brand}</span>
                  <h3 className="font-semibold text-xs text-slate-100 group-hover:text-fuchsia-400 line-clamp-1">{prod.name}</h3>
                  <span className="text-[11px] font-mono text-slate-400">Stock actual: <strong className="text-white">{prod.stock}</strong></span>
                </div>
                <div className="w-7 h-7 rounded-xl bg-slate-800 group-hover:bg-fuchsia-500 group-hover:text-slate-950 text-slate-300 flex items-center justify-center transition shadow">
                  <Plus className="w-4 h-4 stroke-[3]" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* LADO DERECHO: DETALLE DEL INGRESO */}
        <div className="lg:col-span-5 bg-slate-900/90 border border-slate-800 rounded-3xl p-5 space-y-4 shadow-xl">
          <div className="flex justify-between items-center pb-3 border-b border-slate-800">
            <h2 className="font-bold text-base text-white flex items-center gap-2">
              <PackageCheck className="w-5 h-5 text-fuchsia-400" /> Ingreso de Mercadería
            </h2>
            {entryCart.length > 0 && (
              <button onClick={() => setEntryCart([])} className="text-xs text-red-400 hover:underline">
                Vaciar
              </button>
            )}
          </div>

          {/* LISTA DE ÍTEMS A INGRESAR */}
          <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
            {entryCart.length === 0 ? (
              <p className="text-xs text-slate-500 text-center py-8">
                Seleccioná productos de la lista para sumar stock.
              </p>
            ) : (
              entryCart.map((item) => (
                <div key={item.id} className="bg-slate-950 p-3 rounded-2xl border border-slate-800/80 flex items-center justify-between text-xs">
                  <span className="font-medium text-slate-200 truncate flex-1 pr-2">{item.name}</span>

                  <div className="flex items-center gap-1.5 bg-slate-900 px-2 py-1 rounded-xl border border-slate-800">
                    <button
                      onClick={() => updateEntryQty(item.id, -1)}
                      className="text-slate-400 hover:text-white px-1.5 font-bold text-sm"
                    >
                      -
                    </button>
                    <input
                      type="number"
                      min="1"
                      value={item.qty}
                      onChange={(e) => handleDirectQtyChange(item.id, e.target.value)}
                      className="w-14 text-center bg-slate-950 text-white font-mono font-bold rounded-lg border border-slate-800 py-1 text-xs focus:outline-none focus:border-fuchsia-500"
                    />
                    <button
                      onClick={() => updateEntryQty(item.id, 1)}
                      className="text-slate-400 hover:text-white px-1.5 font-bold text-sm"
                    >
                      +
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* CASILLEROS DE PAGO Y SELECCIÓN DE ORIGEN DE FONDOS */}
          <div className="pt-3 border-t border-slate-800 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              <div>
                <label className="text-xs text-emerald-400 block mb-1 font-bold">💵 Pago Efectivo ($):</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="0"
                  value={entryEfectivoInput}
                  onChange={(e) => setEntryEfectivoInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono focus:outline-none focus:border-emerald-500"
                />
              </div>

              <div>
                <label className="text-xs text-fuchsia-400 block mb-1 font-bold">💳 Pago MP / Transf ($):</label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="0"
                  value={entryTransferenciaInput}
                  onChange={(e) => setEntryTransferenciaInput(e.target.value)}
                  className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono focus:outline-none focus:border-fuchsia-500"
                />
              </div>
            </div>

            {/* SELECTOR DE ORIGEN DE FONDOS (O AVISO SIN COSTO EN $0) */}
            {calculatedTotal === 0 ? (
              <div className="bg-sky-500/10 border border-sky-500/30 rounded-xl p-2.5 text-[11px] text-sky-300">
                🧊 <strong>Ingreso sin costo ($ 0):</strong> suma stock y descuenta de reposición sin restar plata de tu caja.
              </div>
            ) : (
              <div className="space-y-2 pt-1 border-t border-slate-800/60">
                <label className="text-[11px] font-bold text-slate-400 block">
                  ¿De dónde salió la plata de esta compra?
                </label>

                <div className="grid grid-cols-3 gap-1.5">
                  <button
                    type="button"
                    onClick={() => setEntryPaymentSource('caja')}
                    className={`p-2 rounded-xl border text-[11px] font-bold transition ${
                      entryPaymentSource === 'caja'
                        ? 'bg-fuchsia-500 text-slate-950 border-fuchsia-400'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    🏢 100% Negocio
                  </button>

                  <button
                    type="button"
                    onClick={() => setEntryPaymentSource('mixto')}
                    className={`p-2 rounded-xl border text-[11px] font-bold transition ${
                      entryPaymentSource === 'mixto'
                        ? 'bg-amber-500 text-slate-950 border-amber-400'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    🔀 Pago Mixto
                  </button>

                  <button
                    type="button"
                    onClick={() => setEntryPaymentSource('personal')}
                    className={`p-2 rounded-xl border text-[11px] font-bold transition ${
                      entryPaymentSource === 'personal'
                        ? 'bg-emerald-500 text-slate-950 border-emerald-400'
                        : 'bg-slate-950 text-slate-400 border-slate-800 hover:border-slate-700'
                    }`}
                  >
                    👤 100% Mi Plata
                  </button>
                </div>

                {/* CAMPO SI SE SELECCIONA PAGO MIXTO */}
                {entryPaymentSource === 'mixto' && (
                  <div className="bg-slate-950 p-2.5 rounded-xl border border-amber-500/40 space-y-1">
                    <label className="text-[10px] font-bold text-amber-400 block">
                      Monto descontado de la CAJA DEL NEGOCIO ($):
                    </label>
                    <input
                      type="number"
                      step="any"
                      placeholder="Ej: 50000"
                      value={entryMontoCajaInput}
                      onChange={(e) => setEntryMontoCajaInput(e.target.value)}
                      className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2 text-white font-mono text-xs focus:outline-none focus:border-amber-500"
                    />
                    {calculatedTotal > 0 && (
                      <p className="text-[9px] text-slate-400">
                        Tu aporte personal:{' '}
                        <span className="text-emerald-400 font-bold font-mono">
                          {formatCurrency(Math.max(0, calculatedTotal - (parseFloat(entryMontoCajaInput) || 0)))}
                        </span>
                      </p>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* TOTAL SUMADO EN TIEMPO REAL Y DESCUENTO REAL */}
            <div className="bg-slate-950 p-2.5 rounded-xl border border-slate-800/80 flex justify-between items-center text-xs">
              <div>
                <span className="text-slate-400 font-bold uppercase block text-[10px]">Costo Total Compra:</span>
                <span className="font-mono text-base font-bold text-white">{formatCurrency(calculatedTotal)}</span>
              </div>
              <div className="text-right">
                <span className="text-slate-400 font-bold uppercase block text-[10px]">Se descuenta de Caja:</span>
                <span className="font-mono text-xs font-bold text-amber-400">
                  {formatCurrency(montoDescuentoCajaReal)}
                </span>
              </div>
            </div>

            <button
              disabled={entryCart.length === 0 || calculatedTotal < 0}
              onClick={handleConfirmEntry}
              className="w-full bg-fuchsia-500 hover:bg-fuchsia-400 disabled:bg-slate-800 disabled:text-slate-600 text-slate-950 font-bold py-3.5 rounded-2xl transition shadow-lg shadow-fuchsia-500/20 flex items-center justify-center gap-2"
            >
              <PackageCheck className="w-5 h-5" />{' '}
              {calculatedTotal === 0 ? 'Confirmar Ingreso sin Costo ($ 0)' : 'Confirmar Ingreso de Stock'}
            </button>
          </div>
        </div>
      </div>

      {/* SECCIÓN HISTORIAL DE INGRESOS DE MERCADERÍA */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
        <h3 className="font-bold text-base text-white flex items-center gap-2 border-b border-slate-800 pb-3">
          <History className="w-5 h-5 text-fuchsia-400" /> Historial de Ingresos de Mercadería
        </h3>

        {stockEntries.length === 0 ? (
          <p className="text-xs text-slate-500 text-center py-6">No hay registros de ingresos de mercadería.</p>
        ) : (
          <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
            {stockEntries.map((entry) => {
              const efct = entry.paidEfectivo ?? (entry.paymentMethod === 'Efectivo' ? entry.totalCost : 0);
              const transf = entry.paidTransferencia ?? (entry.paymentMethod === 'Transferencia' ? entry.totalCost : 0);
              const isFreeEntry = (entry.totalCost || 0) === 0 || entry.paymentSource === 'sin_costo';

              return (
                <div key={entry.id} className="bg-slate-950 p-3.5 rounded-2xl border border-slate-800 flex items-center justify-between gap-3 text-xs">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="font-mono font-bold text-fuchsia-400">{entry.entryId || entry.id}</span>
                      <span className="text-slate-500 text-[11px] font-mono">{formatDate(entry.date)}</span>

                      {isFreeEntry && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-500/20 text-sky-300 border border-sky-500/30">
                          🧊 Sin costo
                        </span>
                      )}
                      {efct > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/20 text-emerald-300 border border-emerald-500/30">
                          💵 Efct: {formatCurrency(efct)}
                        </span>
                      )}
                      {transf > 0 && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/30">
                          💳 MP: {formatCurrency(transf)}
                        </span>
                      )}
                    </div>
                    <p className="text-slate-300 text-[11px]">
                      {entry.items?.map((i) => `${i.qty}x ${i.name}`).join(', ')}
                    </p>
                  </div>

                  <div className="flex items-center gap-3">
                    <span className="font-mono font-bold text-white text-sm">
                      {formatCurrency(entry.totalCost || 0)}
                    </span>
                    <button
                      onClick={() => handleDeleteStockEntry(entry.id)}
                      className="p-2 text-red-400 hover:text-red-300 hover:bg-red-500/10 rounded-xl transition"
                      title="Eliminar este ingreso y descontar el stock sumado"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* 💸 SECCIÓN DE GASTOS VARIOS / INSUMOS DEL NEGOCIO */}
      <div className="bg-slate-900/90 border border-slate-800 rounded-3xl p-6 space-y-4 shadow-xl">
        <div className="flex justify-between items-center pb-3 border-b border-slate-800">
          <h3 className="font-bold text-base text-white flex items-center gap-2">
            <Receipt className="w-5 h-5 text-rose-400" /> Gastos Varios / Insumos del Negocio
          </h3>
          <span className="text-xs text-slate-400">Bolsas, artículos de limpieza, fletes, etc.</span>
        </div>

        {/* FORMULARIO DE REGISTRO RÁPIDO */}
        <form onSubmit={handleExpenseSubmit} className="grid grid-cols-1 sm:grid-cols-4 gap-3 bg-slate-950 p-4 rounded-2xl border border-slate-800">
          <div className="sm:col-span-2">
            <label className="text-[11px] text-slate-400 block mb-1">Concepto / Detalle del Gasto:</label>
            <input
              type="text"
              placeholder="Ej: Compras de bolsas de hielo / Cinta / Flete"
              value={expenseDesc}
              onChange={(e) => setExpenseDesc(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-rose-500"
            />
          </div>

          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Monto ($):</label>
            <input
              type="number"
              step="any"
              placeholder="0"
              value={expenseAmount}
              onChange={(e) => setExpenseAmount(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white font-mono focus:outline-none focus:border-rose-500"
            />
          </div>

          <div>
            <label className="text-[11px] text-slate-400 block mb-1">Pagado con:</label>
            <select
              value={expenseMethod}
              onChange={(e) => setExpenseMethod(e.target.value)}
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-xs text-white focus:outline-none focus:border-rose-500"
            >
              <option value="Efectivo">💵 Caja Efectivo</option>
              <option value="Transferencia">💳 Mercado Pago / Transf.</option>
            </select>
          </div>

          <div className="sm:col-span-4 flex justify-end pt-1">
            <button
              type="submit"
              className="bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/40 font-bold text-xs px-4 py-2.5 rounded-xl transition flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4" /> Registrar Gasto
            </button>
          </div>
        </form>

        {/* HISTORIAL / TABLA DE GASTOS */}
        <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
          {expenses.length === 0 ? (
            <p className="text-xs text-slate-500 text-center py-4">No hay gastos varios registrados.</p>
          ) : (
            expenses.map((ex) => (
              <div
                key={ex.id || ex.date}
                className="bg-slate-950 p-3 rounded-xl border border-slate-800/80 flex items-center justify-between text-xs"
              >
                <div className="space-y-0.5">
                  <span className="font-bold text-slate-200 block">{ex.description}</span>
                  <div className="flex items-center gap-2 text-[10px] text-slate-500">
                    <span>{formatDate(ex.date)}</span>
                    <span>•</span>
                    <span className={ex.paymentMethod === 'Efectivo' ? 'text-emerald-400' : 'text-fuchsia-400'}>
                      {ex.paymentMethod === 'Efectivo' ? '💵 Efectivo' : '💳 Transferencia / MP'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-3">
                  <span className="font-mono text-rose-400 font-bold text-sm">
                    -{formatCurrency(ex.amount)}
                  </span>
                  {onDeleteExpense && (
                    <button
                      onClick={() => onDeleteExpense(ex.id)}
                      className="text-slate-500 hover:text-red-400 transition p-1"
                      title="Eliminar gasto"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}