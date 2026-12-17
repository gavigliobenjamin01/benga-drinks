import React, { useState, useMemo, useRef, useEffect } from 'react';
import { X, Image as ImageIcon, Plus, Trash2, TrendingUp, Pencil, RotateCcw, Search } from 'lucide-react';
import { formatCurrency, formatPromoDescription, calculatePromoItemPrices } from '../../utils';

const normalizeText = (str = '') =>
  str
    .toString()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '');

export default function PromoModal({
  isOpen,
  editingPromo,
  suggestedPromoName = '',
  onClose,
  onSubmit,
  products = [],
  promoItems = [],
  promoPriceInput,
  setPromoPriceInput,
  promoDescription,
  setPromoDescription,
  selectedProdForPromo,
  setSelectedProdForPromo,
  onAddProductToPromo,
  onUpdatePromoItemQty,
  onRemoveProductFromPromo,
  onUpdatePromoItemPrice,
  onResetPromoItemPrices
}) {
  const [editingPriceId, setEditingPriceId] = useState(null);
  const [editingPriceVal, setEditingPriceVal] = useState('');

  // Estados del buscador rápido de productos
  const [productSearch, setProductSearch] = useState('');
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const filteredProducts = useMemo(() => {
    const term = normalizeText(productSearch.trim());
    const sorted = [...products].sort((a, b) =>
      (a.name || '').localeCompare(b.name || '', 'es', { sensitivity: 'base' })
    );
    if (!term) return sorted;

    return sorted.filter((p) => {
      const searchable = normalizeText(`${p.name || ''} ${p.brand || ''} ${p.category || ''}`);
      return searchable.includes(term);
    });
  }, [products, productSearch]);

  if (!isOpen) return null;
  const isEditing = Boolean(editingPromo);

  const handleSelectProduct = (prodId) => {
    if (!prodId) return;
    onAddProductToPromo(prodId);
    setProductSearch('');
    if (setSelectedProdForPromo) setSelectedProdForPromo('');
    setIsDropdownOpen(false);
  };

  const currentPromoCost = promoItems.reduce((acc, item) => {
    const p = products.find((prod) => prod.id === item.productId);
    const cost = p ? (p.costPrice ?? p.cost ?? 0) : 0;
    return acc + cost * item.quantity;
  }, 0);

  const currentPromoPrice = parseFloat(promoPriceInput) || 0;
  const currentPromoProfit = currentPromoPrice - currentPromoCost;
  const currentPromoMarginPct =
    currentPromoCost > 0 ? Math.round((currentPromoProfit / currentPromoCost) * 100) : 0;

  const itemPriceBreakdown = calculatePromoItemPrices(promoItems, products, currentPromoPrice);
  const hasManualPrices = promoItems.some(
    (it) => it.customUnitPrice !== undefined && it.customUnitPrice !== null
  );
  const manualTotalSum = itemPriceBreakdown.reduce(
    (acc, it) => (it.isManual ? acc + it.allocatedTotal : acc),
    0
  );
  const manualExceedsTotal = currentPromoPrice > 0 && manualTotalSum > currentPromoPrice;

  return (
    <div className="fixed inset-0 bg-slate-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-3xl p-6 space-y-4 shadow-2xl max-h-[90vh] overflow-y-auto">
        <div className="flex justify-between items-center border-b border-slate-800 pb-3">
          <h3 className="font-bold text-base text-white flex items-center gap-2">
            {isEditing ? (
              <>
                <Pencil className="w-4 h-4 text-fuchsia-400" /> Modificar Promoción
              </>
            ) : (
              'Nueva Promoción'
            )}
          </h3>
          <button onClick={onClose} className="text-slate-400 hover:text-white">
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={onSubmit} className="space-y-3 text-xs">
          <div>
            <label className="text-slate-400 block mb-1">Nombre de Promo:</label>
            <input
              required
              name="name"
              defaultValue={editingPromo?.name || suggestedPromoName || ''}
              placeholder="Ej: PROMO 32"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
            />
          </div>

          <div>
            <label className="text-slate-400 block mb-1">Tipo de Promo:</label>
            <select
              name="type"
              defaultValue={editingPromo?.type || 'pack'}
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
            >
              <option value="pack">Pack / Combo de varios productos</option>
              <option value="discount">Descuento especial (%)</option>
              <option value="custom">2x1 / Regalo / Especial</option>
            </select>
          </div>

          <div className="bg-slate-950/70 p-3 rounded-2xl border border-fuchsia-500/30 space-y-1">
            <label className="text-fuchsia-400 font-bold block mb-1 flex items-center gap-1.5">
              <ImageIcon className="w-4 h-4" /> Link de Imagen / Foto (URL Opcional):
            </label>
            <input
              name="imageUrl"
              defaultValue={editingPromo?.imageUrl || ''}
              placeholder="https://ejemplo.com/foto-promo.jpg"
              className="w-full bg-slate-900 border border-slate-800 rounded-xl p-2.5 text-white text-xs focus:outline-none focus:border-fuchsia-500"
            />
          </div>

          <div className="bg-slate-950/70 p-3 rounded-2xl border border-slate-800 space-y-2">
            <label className="text-fuchsia-400 font-bold block">Agregar productos del Inventario:</label>

            {/* BUSCADOR RÁPIDO CON LISTA DESPLEGABLE */}
            <div ref={dropdownRef} className="relative">
              <div className="relative flex items-center">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 pointer-events-none" />
                <input
                  type="text"
                  value={productSearch}
                  onFocus={() => setIsDropdownOpen(true)}
                  onChange={(e) => {
                    setProductSearch(e.target.value);
                    setIsDropdownOpen(true);
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      if (filteredProducts.length > 0) {
                        handleSelectProduct(filteredProducts[0].id);
                      }
                    } else if (e.key === 'Escape') {
                      setIsDropdownOpen(false);
                    }
                  }}
                  placeholder="Escribí para buscar (ej: Fernet, Coca, Speed)..."
                  className="w-full bg-slate-900 border border-slate-800 focus:border-fuchsia-500 rounded-xl pl-8 pr-8 py-2 text-white text-xs placeholder-slate-500 focus:outline-none transition"
                />
                {productSearch && (
                  <button
                    type="button"
                    onClick={() => {
                      setProductSearch('');
                      setIsDropdownOpen(true);
                    }}
                    className="absolute right-2.5 text-slate-400 hover:text-white"
                    title="Limpiar búsqueda"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {isDropdownOpen && (
                <div className="absolute left-0 right-0 mt-1.5 bg-slate-950 border border-fuchsia-500/40 rounded-xl shadow-2xl max-h-48 overflow-y-auto z-30 divide-y divide-slate-800/60">
                  {filteredProducts.length === 0 ? (
                    <div className="p-3 text-center text-slate-500 text-[11px]">
                      No se encontró ningún producto con "{productSearch}".
                    </div>
                  ) : (
                    filteredProducts.map((p) => {
                      const existingInPromo = promoItems.find((it) => it.productId === p.id);
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => handleSelectProduct(p.id)}
                          className="w-full px-3 py-2 text-left hover:bg-fuchsia-500/15 transition flex items-center justify-between gap-2 group"
                        >
                          <div className="min-w-0 flex-1">
                            <span className="text-slate-100 font-semibold group-hover:text-fuchsia-300 block truncate">
                              {p.name}
                            </span>
                            <span className="text-[10px] text-slate-500 block truncate">
                              {p.brand || p.category || 'Sin marca'} • Stock: {p.stock ?? 0}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            {existingInPromo && (
                              <span className="text-[10px] font-mono font-bold px-1.5 py-0.5 rounded bg-fuchsia-500/20 text-fuchsia-300 border border-fuchsia-500/30">
                                x{existingInPromo.quantity}
                              </span>
                            )}
                            <span className="w-5 h-5 rounded-lg bg-slate-800 group-hover:bg-fuchsia-500 group-hover:text-slate-950 text-slate-300 flex items-center justify-center transition">
                              <Plus className="w-3.5 h-3.5 stroke-[3]" />
                            </span>
                          </div>
                        </button>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            {promoItems.length > 0 && (
              <div className="space-y-1.5 pt-2 border-t border-slate-800/80">
                <div className="flex items-center justify-between">
                  <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold">
                    Productos incluidos (precio unitario):
                  </span>
                  {hasManualPrices && onResetPromoItemPrices && (
                    <button
                      type="button"
                      onClick={onResetPromoItemPrices}
                      className="text-[10px] text-fuchsia-400 hover:text-fuchsia-300 font-bold flex items-center gap-1"
                      title="Volver al reparto automático proporcional"
                    >
                      <RotateCcw className="w-3 h-3" /> Auto
                    </button>
                  )}
                </div>

                {promoItems.map((item) => {
                  const prod = products.find((p) => p.id === item.productId);
                  const priceInfo = itemPriceBreakdown.find((p) => p.productId === item.productId);
                  const isManual =
                    item.customUnitPrice !== undefined && item.customUnitPrice !== null;
                  const isEditingThis = editingPriceId === item.productId;
                  const displayPrice = isEditingThis
                    ? editingPriceVal
                    : priceInfo
                    ? String(Math.round(priceInfo.unitPrice))
                    : '';

                  return (
                    <div
                      key={item.productId}
                      className="flex items-center justify-between gap-2 bg-slate-900 px-2.5 py-1.5 rounded-xl text-slate-200"
                    >
                      <span className="font-medium truncate flex-1 min-w-0">
                        {prod ? prod.name : 'Producto'}
                      </span>

                      <div className="flex items-center gap-1.5 shrink-0">
                        {/* PRECIO UNITARIO EDITABLE CON AJUSTE AUTOMÁTICO */}
                        <div
                          className={`flex items-center bg-slate-950 rounded-lg border px-1.5 py-0.5 ${
                            isManual
                              ? 'border-fuchsia-500/70'
                              : 'border-slate-800 focus-within:border-fuchsia-500/70'
                          }`}
                          title={
                            isManual
                              ? 'Precio fijado manualmente'
                              : 'Se ajusta automáticamente al resto del combo'
                          }
                        >
                          <span className="text-[10px] text-slate-500 mr-0.5">$</span>
                          <input
                            type="number"
                            min="0"
                            step="any"
                            value={displayPrice}
                            onFocus={() => {
                              setEditingPriceId(item.productId);
                              setEditingPriceVal(
                                priceInfo ? String(Math.round(priceInfo.unitPrice)) : ''
                              );
                            }}
                            onChange={(e) => {
                              const val = e.target.value;
                              setEditingPriceVal(val);
                              if (onUpdatePromoItemPrice) {
                                onUpdatePromoItemPrice(item.productId, val);
                              }
                            }}
                            onBlur={() => {
                              setEditingPriceId(null);
                              setEditingPriceVal('');
                            }}
                            className={`w-16 bg-transparent font-mono text-[11px] font-bold text-right focus:outline-none ${
                              isManual ? 'text-fuchsia-300' : 'text-emerald-300'
                            }`}
                          />
                        </div>

                        <div className="flex items-center gap-1 bg-slate-950 px-2 py-0.5 rounded-lg border border-slate-800">
                          <button
                            type="button"
                            onClick={() => onUpdatePromoItemQty(item.productId, -1)}
                            className="text-slate-400 hover:text-white font-bold"
                          >
                            -
                          </button>
                          <span className="font-mono text-white px-1">{item.quantity}</span>
                          <button
                            type="button"
                            onClick={() => onUpdatePromoItemQty(item.productId, 1)}
                            className="text-slate-400 hover:text-white font-bold"
                          >
                            +
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onRemoveProductFromPromo(item.productId)}
                          className="text-red-400 hover:text-red-300"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  );
                })}

                {manualExceedsTotal && (
                  <p className="text-[10px] text-amber-400 pt-0.5">
                    ⚠️ El precio fijado ({formatCurrency(manualTotalSum)}) supera el precio final del combo ({formatCurrency(currentPromoPrice)}).
                  </p>
                )}
              </div>
            )}
          </div>

          <div>
            <label className="text-slate-400 block mb-1 font-medium">Precio Final de Venta ($):</label>
            <input
              required
              type="number"
              step="any"
              placeholder="Ej: 24000"
              value={promoPriceInput}
              onChange={(e) => {
                const newPrice = e.target.value;
                setPromoPriceInput(newPrice);
                setPromoDescription(formatPromoDescription(promoItems, products, newPrice));
              }}
              className="w-full bg-slate-950 border border-fuchsia-500/50 rounded-xl p-2.5 text-white font-mono text-sm focus:outline-none focus:border-fuchsia-400"
            />
          </div>

          {promoItems.length > 0 && (
            <div className="bg-slate-950 p-3.5 rounded-2xl border border-emerald-500/40 space-y-2">
              <div className="flex justify-between items-center text-xs text-slate-400">
                <span>Costo total productos del combo:</span>
                <span className="font-mono text-white font-bold">
                  {formatCurrency(currentPromoCost)}
                </span>
              </div>
              <div className="flex justify-between items-center text-xs pt-2 border-t border-slate-800">
                <span className="text-emerald-400 font-bold uppercase tracking-wider flex items-center gap-1">
                  <TrendingUp className="w-4 h-4" /> Ganancia Limpia:
                </span>
                <div className="text-right">
                  <span className="font-mono font-bold text-emerald-400 text-base block">
                    {formatCurrency(currentPromoProfit)}
                  </span>
                  {currentPromoCost > 0 && currentPromoPrice > 0 && (
                    <span className="text-[10px] text-emerald-300/80 font-mono">
                      ({currentPromoMarginPct}% de margen)
                    </span>
                  )}
                </div>
              </div>
            </div>
          )}

          <div>
            <label className="text-slate-400 block mb-1">Descripción:</label>
            <input
              required
              name="description"
              value={promoDescription}
              onChange={(e) => setPromoDescription(e.target.value)}
              placeholder="Ej: Fernet, Coca, Hielo"
              className="w-full bg-slate-950 border border-slate-800 rounded-xl p-2.5 text-white"
            />
          </div>

          <div className="flex gap-2 pt-2">
            {isEditing && (
              <button
                type="button"
                onClick={onClose}
                className="flex-1 bg-slate-800 text-slate-300 font-bold py-3 rounded-xl"
              >
                Cancelar
              </button>
            )}
            <button
              type="submit"
              className="flex-1 bg-fuchsia-500 hover:bg-fuchsia-400 text-slate-950 font-bold py-3 rounded-xl transition shadow-lg shadow-fuchsia-500/20"
            >
              {isEditing ? 'Guardar Cambios' : 'Guardar Promoción'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}