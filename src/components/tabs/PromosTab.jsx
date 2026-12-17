import React, { useState, useMemo } from 'react';
import {
  Plus,
  Pencil,
  Trash2,
  Power,
  Sparkles,
  TrendingUp,
  Layers,
  ArrowDownUp,
  CheckCircle2
} from 'lucide-react';
import {
  formatCurrency,
  formatPromoDescription,
  buildOrganizedPromosPlan,
  getPromoFirstWord
} from "../../utils";

// Genera el desglose proporcional exacto en base al precio total del combo
const getComboItemsText = (promo, productsList = []) => {
  if (!promo) return '';
  const rawItems = promo.items || promo.raw?.items || [];
  const promoPrice = promo.price || promo.comboPrice || 0;

  const formatted = formatPromoDescription(rawItems, productsList, promoPrice);
  return formatted || promo.description || 'Combo de bebidas';
};

export default function PromosTab({
  promos = [],
  products = [],
  openCreatePromoModal,
  openEditPromoModal,
  handleDeletePromo,
  togglePromoActive,
  onOrganizePromos
}) {
  const [selectedGroup, setSelectedGroup] = useState('TODAS');
  const [isOrganizing, setIsOrganizing] = useState(false);

  // Recuento automático por primera palabra del primer producto y plan de renumeración
  const { groupsSummary, changes } = useMemo(
    () => buildOrganizedPromosPlan(promos, products),
    [promos, products]
  );

  const activeGroup =
    selectedGroup === 'TODAS' || groupsSummary.some((g) => g.word === selectedGroup)
      ? selectedGroup
      : 'TODAS';

  const displayedPromos = useMemo(() => {
    if (activeGroup === 'TODAS') return promos;
    return promos.filter((promo) => getPromoFirstWord(promo, products) === activeGroup);
  }, [promos, products, activeGroup]);

  const handleOrganizeClick = async () => {
    if (!onOrganizePromos || isOrganizing) return;
    setIsOrganizing(true);
    try {
      await onOrganizePromos();
    } finally {
      setIsOrganizing(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* ENCABEZADO */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 bg-slate-900/90 border border-slate-800 p-5 rounded-3xl shadow-xl">
        <div>
          <h2 className="font-bold text-lg text-white flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-fuchsia-400" /> Promociones & Combos
          </h2>
          <p className="text-xs text-slate-400">
            Creá combos especiales, agrupalos por bebida principal y mantené la numeración siempre seguida.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
          {promos.length > 0 && onOrganizePromos && (
            <button
              type="button"
              onClick={handleOrganizeClick}
              disabled={isOrganizing || changes.length === 0}
              className={`px-4 py-2.5 rounded-2xl text-xs font-bold transition flex items-center gap-2 border ${
                changes.length === 0
                  ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/30 cursor-default'
                  : 'bg-slate-800 hover:bg-slate-700 text-fuchsia-300 border-fuchsia-500/40'
              }`}
              title="Agrupa las promos por la primera palabra del producto principal y les asigna números seguidos"
            >
              {changes.length === 0 ? (
                <>
                  <CheckCircle2 className="w-4 h-4" /> Ya ordenadas
                </>
              ) : (
                <>
                  <ArrowDownUp className="w-4 h-4" />
                  {isOrganizing ? 'Ordenando...' : `Agrupar y Renumerar (${changes.length})`}
                </>
              )}
            </button>
          )}

          <button
            onClick={openCreatePromoModal}
            className="bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 font-bold px-4 py-2.5 rounded-2xl text-xs transition shadow-lg shadow-fuchsia-500/20 flex items-center gap-2"
          >
            <Plus className="w-4 h-4 stroke-[3]" /> Nueva Promo
          </button>
        </div>
      </div>

      {/* PANEL DE RECUENTO POR PRIMERA PALABRA */}
      {promos.length > 0 && (
        <div className="bg-slate-900/90 border border-slate-800 p-4 rounded-3xl space-y-3 shadow-xl">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-bold text-slate-200 flex items-center gap-1.5">
              <Layers className="w-4 h-4 text-fuchsia-400" /> Recuento por bebida principal ({promos.length} promos)
            </span>
            <span className="text-[11px] text-slate-400">
              {changes.length > 0
                ? 'Tocá "Agrupar y Renumerar" para juntar los números seguidos'
                : 'Todas las familias están agrupadas con números corridos'}
            </span>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setSelectedGroup('TODAS')}
              className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition ${
                activeGroup === 'TODAS'
                  ? 'bg-fuchsia-500 text-slate-950 border-fuchsia-400'
                  : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-slate-700'
              }`}
            >
              Todas ({promos.length})
            </button>

            {groupsSummary.map((group) => {
              const rangeLabel =
                group.fromNum === group.toNum
                  ? `#${group.fromNum}`
                  : `#${group.fromNum}-#${group.toNum}`;
              const isSelected = activeGroup === group.word;

              return (
                <button
                  key={group.word}
                  type="button"
                  onClick={() => setSelectedGroup(isSelected ? 'TODAS' : group.word)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold border transition flex items-center gap-1.5 ${
                    isSelected
                      ? 'bg-fuchsia-500/20 text-fuchsia-300 border-fuchsia-500/60'
                      : 'bg-slate-950 text-slate-300 border-slate-800 hover:border-fuchsia-500/40'
                  }`}
                >
                  <span>{group.word}</span>
                  <span className="font-mono text-[10px] px-1.5 py-0.5 rounded-md bg-slate-900 text-fuchsia-300 border border-slate-800">
                    {group.count}
                  </span>
                  <span className="font-mono text-[10px] text-slate-500">
                    {rangeLabel}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* GRILLA DE PROMOS */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {displayedPromos.length === 0 ? (
          <div className="col-span-full bg-slate-900/50 border border-slate-800 rounded-3xl p-8 text-center text-slate-500 text-xs">
            No tenés promociones creadas. ¡Tocá en "Nueva Promo" para empezar!
          </div>
        ) : (
          displayedPromos.map((promo) => {
            const promoCost = (promo.items || []).reduce((acc, item) => {
              const p = products.find((prod) => prod.id === item.productId);
              const cost = p ? (p.costPrice ?? p.cost ?? 0) : 0;
              return acc + cost * item.quantity;
            }, 0);
            const promoProfit = (promo.price || 0) - promoCost;
            const groupWord = getPromoFirstWord(promo, products);

            return (
              <div
                key={promo.id}
                className={`bg-slate-900/90 border rounded-3xl p-5 space-y-4 shadow-xl relative overflow-hidden transition ${
                  promo.active ? 'border-fuchsia-500/40' : 'border-slate-800 opacity-60'
                }`}
              >
                <div className="flex justify-between items-start gap-2">
                  <div>
                    <div className="flex items-center gap-1.5 flex-wrap">
                      <span className="text-[10px] uppercase font-bold text-fuchsia-400 tracking-wider">
                        {promo.type === 'pack' ? '🔥 Combo / Pack' : '✨ Descuento Especial'}
                      </span>
                      <span className="text-[9px] font-mono font-bold px-1.5 py-0.5 rounded-md bg-slate-950 text-slate-400 border border-slate-800">
                        {groupWord}
                      </span>
                    </div>
                    <h3 className="font-bold text-base text-white mt-0.5">{promo.name}</h3>
                  </div>
                  <button
                    onClick={() => togglePromoActive(promo.id)}
                    className={`p-2 rounded-xl transition ${
                      promo.active
                        ? 'bg-emerald-500/20 text-emerald-400 hover:bg-emerald-500/30'
                        : 'bg-slate-800 text-slate-500 hover:text-slate-300'
                    }`}
                    title={promo.active ? 'Desactivar Promo' : 'Activar Promo'}
                  >
                    <Power className="w-4 h-4" />
                  </button>
                </div>

                {/* DESGLOSE PROPORCIONAL DE BOTELLAS */}
                <div className="bg-slate-950 p-3 rounded-2xl border border-slate-800/80">
                  <p className="text-xs text-slate-200 font-medium">
                    {getComboItemsText(promo, products)}
                  </p>
                </div>

                {/* DESGLOSE DE PRECIO Y GANANCIA DE LA PROMO */}
                <div className="pt-2 border-t border-slate-800 space-y-2">
                  <div className="flex justify-between items-center text-xs">
                    <span className="text-slate-400 font-medium">Precio de Venta:</span>
                    <span className="font-mono text-base font-bold text-fuchsia-400">
                      {formatCurrency(promo.price)}
                    </span>
                  </div>

                  <div className="bg-slate-950 p-2.5 rounded-xl border border-emerald-500/20 flex justify-between items-center text-xs">
                    <span className="text-emerald-400 font-bold flex items-center gap-1">
                      <TrendingUp className="w-3.5 h-3.5" /> Ganancia Limpia:
                    </span>
                    <span className="font-mono font-bold text-emerald-400 text-sm">
                      {formatCurrency(promoProfit)}
                    </span>
                  </div>
                </div>

                {/* ACCIONES */}
                <div className="flex gap-2 pt-1">
                  <button
                    onClick={() => openEditPromoModal(promo)}
                    className="flex-1 bg-slate-800 hover:bg-slate-700 text-slate-200 font-bold py-2 rounded-xl text-xs transition flex items-center justify-center gap-1.5"
                  >
                    <Pencil className="w-3.5 h-3.5" /> Editar
                  </button>
                  <button
                    onClick={() => handleDeletePromo(promo.id)}
                    className="p-2 bg-red-500/10 hover:bg-red-500/20 text-red-400 rounded-xl transition"
                    title="Eliminar Promo"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}