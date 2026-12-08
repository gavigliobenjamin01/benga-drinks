export const formatCurrency = (amount) =>
  new Intl.NumberFormat('es-AR', {
    style: 'currency',
    currency: 'ARS',
    maximumFractionDigits: 0
  }).format(amount || 0);

export const formatDate = (isoString) => {
  if (!isoString) return '';
  const date = new Date(isoString);
  return date.toLocaleString('es-AR', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit'
  });
};

export const calculatePromoItemPrices = (promoItems = [], products = [], promoPrice = 0) => {
  if (!promoItems || !Array.isArray(promoItems) || promoItems.length === 0) return [];

  const numericPromoPrice = parseFloat(promoPrice) || 0;

  const itemsDetail = promoItems.map((item) => {
    const targetId = item.productId || item.id;
    const qty = Math.max(1, Number(item.quantity || item.qty || 1));

    const prod = products.find(
      (p) =>
        p.id === targetId ||
        (p.name && item.name && p.name.toLowerCase() === item.name.toLowerCase())
    );

    const unitCost = prod ? Number(prod.costPrice ?? prod.cost ?? 0) : 0;
    const unitSell = prod ? Number(prod.sellPrice ?? prod.price ?? 0) : 0;
    const weightFactor = unitCost > 0 ? unitCost : unitSell;

    const hasCustom =
      item.customUnitPrice !== undefined &&
      item.customUnitPrice !== null &&
      item.customUnitPrice !== '' &&
      !isNaN(Number(item.customUnitPrice));

    const customUnitPrice = hasCustom ? Number(item.customUnitPrice) : null;

    return {
      productId: targetId,
      name: prod?.name || item.name || 'Producto',
      qty,
      totalWeight: weightFactor * qty,
      isManual: hasCustom,
      unitPrice: hasCustom ? customUnitPrice : 0,
      allocatedTotal: hasCustom ? customUnitPrice * qty : 0
    };
  });

  if (numericPromoPrice <= 0) {
    return itemsDetail;
  }

  const manualTotal = itemsDetail.reduce(
    (acc, it) => (it.isManual ? acc + it.allocatedTotal : acc),
    0
  );
  const autoItems = itemsDetail.filter((it) => !it.isManual);

  if (autoItems.length === 1) {
    // Un solo producto libre: absorbe exacto lo que falta para completar el combo
    const remaining = Math.max(0, numericPromoPrice - manualTotal);
    autoItems[0].allocatedTotal = Math.round(remaining);
    autoItems[0].unitPrice = Math.round(remaining / autoItems[0].qty);
  } else if (autoItems.length > 1) {
    // Varios productos libres: reparten el resto proporcionalmente
    const remaining = Math.max(0, numericPromoPrice - manualTotal);
    const totalAutoWeight = autoItems.reduce((acc, it) => acc + it.totalWeight, 0);

    let allocatedSum = 0;
    autoItems.forEach((it) => {
      const share =
        totalAutoWeight > 0
          ? remaining * (it.totalWeight / totalAutoWeight)
          : remaining / autoItems.length;
      const roundedTotal = Math.round(share / 10) * 10;
      it.allocatedTotal = roundedTotal;
      allocatedSum += roundedTotal;
    });

    const diff = Math.round(remaining - allocatedSum);
    if (diff !== 0) {
      let maxItem = autoItems[0];
      autoItems.forEach((it) => {
        if (it.totalWeight > maxItem.totalWeight) maxItem = it;
      });
      maxItem.allocatedTotal = Math.max(0, maxItem.allocatedTotal + diff);
    }

    autoItems.forEach((it) => {
      it.unitPrice =
        it.qty > 1
          ? Math.round(it.allocatedTotal / it.qty / 10) * 10
          : it.allocatedTotal;
    });
  }

  return itemsDetail;
};

export const formatPromoDescription = (promoItems = [], products = [], promoPrice = 0) => {
  const breakdown = calculatePromoItemPrices(promoItems, products, promoPrice);
  if (breakdown.length === 0) return '';

  const numericPromoPrice = parseFloat(promoPrice) || 0;
  const hasAnyPrice = numericPromoPrice > 0 || breakdown.some((it) => it.isManual);

  if (!hasAnyPrice) {
    return breakdown.map((i) => `${i.qty}x ${i.name}`).join(' + ');
  }

  return breakdown
    .map((item) => {
      if (item.allocatedTotal <= 0 && !item.isManual && item.totalWeight <= 0) {
        return `${item.qty}x ${item.name}`;
      }

      const priceText =
        item.qty > 1
          ? `$${Math.round(item.unitPrice).toLocaleString('es-AR')} c/u`
          : `$${Math.round(item.allocatedTotal).toLocaleString('es-AR')}`;

      return `${item.qty}x ${item.name} (${priceText})`;
    })
    .join(' + ');
};