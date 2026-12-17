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
export const syncDetailDescriptionPrices = (
  detailDescription = '',
  promoItems = [],
  products = [],
  promoPrice = 0
) => {
  if (!detailDescription || !detailDescription.trim()) return detailDescription || '';

  const breakdown = calculatePromoItemPrices(promoItems, products, promoPrice);
  const numericPromoPrice = parseFloat(promoPrice) || 0;
  if (breakdown.length === 0 || (numericPromoPrice <= 0 && !breakdown.some((it) => it.isManual))) {
    return detailDescription;
  }

  const generatedLines = breakdown.map((item) => {
    const unitVal = item.qty > 1 ? Math.round(item.unitPrice) : Math.round(item.allocatedTotal);
    const suffix = item.qty > 1 ? ' c/u' : '';
    return `• ${item.qty}x ${item.name} x $ ${unitVal.toLocaleString('es-AR')}${suffix}`;
  });

  const lines = detailDescription.split('\n');
  const headerIdx = lines.findIndex((line) => /incluye/i.test(line));

  if (headerIdx !== -1) {
    let endIdx = headerIdx + 1;
    while (
      endIdx < lines.length &&
      lines[endIdx].trim() !== '' &&
      /^\s*([•\-*]|\d+\s*x\b)/i.test(lines[endIdx])
    ) {
      endIdx++;
    }

    const blockLines = lines.slice(headerIdx + 1, endIdx);
    // Conserva líneas sin precio como "• 1x Jarra 1L + Hielo"
    const extraNonPricedLines = blockLines.filter((line) => !/\$/.test(line));

    return [
      ...lines.slice(0, headerIdx + 1),
      ...generatedLines,
      ...extraNonPricedLines,
      ...lines.slice(endIdx)
    ].join('\n');
  }

  // Respaldo si alguna ficha no tiene el título "¿Qué incluye..."
  const firstPricedIdx = lines.findIndex((line) => /^\s*[•\-*]\s*\d+\s*x\b.*\$/i.test(line));
  if (firstPricedIdx !== -1) {
    let lastPricedIdx = firstPricedIdx;
    while (
      lastPricedIdx + 1 < lines.length &&
      /^\s*[•\-*]\s*\d+\s*x\b.*\$/i.test(lines[lastPricedIdx + 1])
    ) {
      lastPricedIdx++;
    }

    return [
      ...lines.slice(0, firstPricedIdx),
      ...generatedLines,
      ...lines.slice(lastPricedIdx + 1)
    ].join('\n');
  }

  return detailDescription;
};
export const getPromoNumber = (name = '') => {
  const match = String(name || '').trim().match(/^(?:promo|combo)\s*#?\s*(\d+)$/i);
  return match ? parseInt(match[1], 10) : null;
};

export const getNextPromoName = (promos = []) => {
  const nums = (promos || [])
    .map((p) => getPromoNumber(p.name))
    .filter((n) => n !== null);
  const nextNum = nums.length > 0 ? Math.max(...nums) + 1 : 1;
  return `PROMO ${nextNum}`;
};

export const getPromoFirstWord = (promo, products = []) => {
  let rawName = '';

  const firstItem = (promo?.items || [])[0];
  if (firstItem) {
    const targetId = firstItem.productId || firstItem.id;
    const prod = (products || []).find(
      (p) =>
        p.id === targetId ||
        (p.name && firstItem.name && p.name.toLowerCase() === firstItem.name.toLowerCase())
    );
    rawName = prod?.name || firstItem.name || '';
  }

  if (!rawName && promo?.description) {
    rawName = promo.description.split('+')[0] || '';
  }

  // Quitamos cantidades iniciales como "1x " o "2x " y tomamos solo la primera palabra
  const cleaned = rawName
    .replace(/^\s*\d+\s*x\s*/i, '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toUpperCase();

  const firstWord = cleaned.split(/[\s/\-+().,]+/).filter(Boolean)[0];
  return firstWord || 'OTROS';
};

export const buildOrganizedPromosPlan = (promos = [], products = []) => {
  const getFirstProductName = (promo) => {
    const firstItem = (promo?.items || [])[0];
    if (firstItem) {
      const targetId = firstItem.productId || firstItem.id;
      const prod = (products || []).find((p) => p.id === targetId);
      if (prod?.name) return prod.name;
      if (firstItem.name) return firstItem.name;
    }
    return (promo?.description || promo?.name || '').replace(/^\s*\d+\s*x\s*/i, '').trim();
  };

  const groupsMap = new Map();

  (promos || []).forEach((promo) => {
    const word = getPromoFirstWord(promo, products);
    const currentNum = getPromoNumber(promo.name);
    const sortNum = currentNum !== null ? currentNum : 999999;

    if (!groupsMap.has(word)) {
      groupsMap.set(word, { word, minNum: sortNum, items: [] });
    }
    const group = groupsMap.get(word);
    if (sortNum < group.minNum) group.minNum = sortNum;
    group.items.push({
      promo,
      sortNum,
      firstProdName: getFirstProductName(promo)
    });
  });

  // Ordenamos los grupos según el primer número en que aparece cada bebida
  const sortedGroups = Array.from(groupsMap.values()).sort(
    (a, b) => a.minNum - b.minNum || a.word.localeCompare(b.word, 'es')
  );

  const orderedPromos = [];
  const groupsSummary = [];
  const changes = [];
  let counter = 1;

  sortedGroups.forEach((group) => {
    // Dentro de cada grupo, juntamos primero sabores iguales y luego por número actual
    group.items.sort(
      (a, b) =>
        a.firstProdName.localeCompare(b.firstProdName, 'es', { sensitivity: 'base' }) ||
        a.sortNum - b.sortNum
    );

    const fromNum = counter;
    group.items.forEach(({ promo }) => {
      const newName = `PROMO ${counter}`;
      orderedPromos.push({ ...promo, suggestedName: newName, groupWord: group.word });
      if (promo.name !== newName) {
        changes.push({ id: promo.id, oldName: promo.name, newName });
      }
      counter++;
    });
    const toNum = counter - 1;

    groupsSummary.push({
      word: group.word,
      count: group.items.length,
      fromNum,
      toNum
    });
  });

  return { orderedPromos, groupsSummary, changes };
};