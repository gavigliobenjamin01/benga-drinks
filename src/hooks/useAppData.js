import { useState, useEffect, useMemo } from 'react';
import { collection, onSnapshot, doc } from 'firebase/firestore';
import { db } from '../firebase';
import { getPromoNumber } from '../utils';

export function useAppData() {
  const [products, setProducts] = useState([]);
  const [promos, setPromos] = useState([]);
  const [sales, setSales] = useState([]);
  const [clients, setClients] = useState([]);
  const [stockEntries, setStockEntries] = useState([]);
  const [withdrawals, setWithdrawals] = useState([]);
  const [expenses, setExpenses] = useState([]);
  const [webOrders, setWebOrders] = useState([]);
  const [salaryPercentage, setSalaryPercentage] = useState(50);

  useEffect(() => {
    const unsubProducts = onSnapshot(collection(db, 'products'), (s) => setProducts(s.docs.map(d => ({ ...d.data(), id: d.id }))));
const unsubPromos = onSnapshot(collection(db, 'promos'), (s) => {
      const list = s.docs.map(d => ({ ...d.data(), id: d.id }));
      list.sort((a, b) => {
        const numA = getPromoNumber(a.name);
        const numB = getPromoNumber(b.name);
        if (numA !== null && numB !== null) return numA - numB;
        if (numA !== null) return -1;
        if (numB !== null) return 1;
        return (a.name || '').localeCompare(b.name || '', 'es', { sensitivity: 'base' });
      });
      setPromos(list);
    });
    const unsubClients = onSnapshot(collection(db, 'clients'), (s) => setClients(s.docs.map(d => ({ ...d.data(), id: d.id }))));
    const unsubSales = onSnapshot(collection(db, 'sales'), (s) => {
      const list = s.docs.map(d => ({ ...d.data(), id: d.id }));
      list.sort((a, b) => new Date(b.date) - new Date(a.date));
      setSales(list);
    });
    const unsubStockEntries = onSnapshot(collection(db, 'stock_entries'), (s) => {
      const list = s.docs.map(d => ({ ...d.data(), id: d.id }));
      list.sort((a, b) => new Date(b.date || 0) - new Date(a.date || 0));
      setStockEntries(list);
    });
    const unsubWithdrawals = onSnapshot(collection(db, 'withdrawals'), (s) => {
      const list = s.docs.map(d => ({ ...d.data(), id: d.id }));
      list.sort((a, b) => new Date(b.date) - new Date(a.date));
      setWithdrawals(list);
    });
    const unsubExpenses = onSnapshot(collection(db, 'expenses'), (s) => {
      const list = s.docs.map(d => ({ ...d.data(), id: d.id }));
      list.sort((a, b) => new Date(b.date) - new Date(a.date));
      setExpenses(list);
    });
    const unsubOrders = onSnapshot(collection(db, 'orders'), (s) => {
      const list = s.docs.map(d => ({ ...d.data(), id: d.id }));
      list.sort((a, b) => new Date(b.createdAt || 0) - new Date(a.createdAt || 0));
      setWebOrders(list);
    });
    const unsubSettings = onSnapshot(doc(db, 'settings', 'config'), (s) => {
      if (s.exists() && s.data().salaryPercentage !== undefined) {
        setSalaryPercentage(s.data().salaryPercentage);
      }
    });

    return () => {
      unsubProducts(); unsubPromos(); unsubClients(); unsubSales();
      unsubStockEntries(); unsubWithdrawals(); unsubExpenses(); unsubOrders(); unsubSettings();
    };
  }, []);

  const metrics = useMemo(() => {
    const findProd = (prodId, prodName) =>
      products.find(
        (p) =>
          p.id === prodId ||
          (prodName && p.name && p.name.toLowerCase().trim() === prodName.toLowerCase().trim())
      );

    // 1. ESCANEO HISTÓRICO DESDE EL DÍA 1 (Stock inicial, ventas con combos, ingresos y pendientes)
    const restockMap = {};

    const getOrCreateRow = (prodId, prodName) => {
      const prodObj = findProd(prodId, prodName);
      const key = prodObj ? prodObj.id : prodId || prodName;
      if (!key) return null;

      if (!restockMap[key]) {
        restockMap[key] = {
          id: key,
          name: prodObj?.name || prodName || 'Producto',
          category: prodObj?.category || 'General',
          initialStock: 0,
          soldQty: 0,
          restockedQty: 0,
          pendingQty: 0,
          currentStock: Number(prodObj?.stock ?? 0),
          minStock: Number(prodObj?.minStock ?? 5),
          costPrice: Number(prodObj?.costPrice ?? prodObj?.cost ?? 0),
          pendingCost: 0
        };
      }
      return restockMap[key];
    };

    // Cargamos todos los productos actuales para tener el mapa completo
    (products || []).forEach((p) => getOrCreateRow(p.id, p.name));

    // Sumamos todas las unidades vendidas desde el inicio (desarmando combos/promos)
    (sales || []).forEach((sale) => {
      (sale.items || []).forEach((item) => {
        const saleItemQty = Number(item.qty || item.quantity || 1);
        const promoDef = promos.find((pr) => pr.id === item.id || pr.name === item.name);
        const subItems = item.items || item.raw?.items || promoDef?.items || [];
        const isPromoItem = item.type === 'promo' || item.isPromo || subItems.length > 0;

        if (isPromoItem && subItems.length > 0) {
          subItems.forEach((sub) => {
            const subQty = Number(sub.quantity || sub.qty || 1) * saleItemQty;
            const row = getOrCreateRow(sub.productId || sub.id, sub.name || 'Componente');
            if (row) row.soldQty += subQty;
          });
        } else {
          const row = getOrCreateRow(item.id, item.name);
          if (row) row.soldQty += saleItemQty;
        }
      });
    });

    // Descontamos automáticamente todas las unidades ingresadas en "Ingreso Mercadería"
    (stockEntries || []).forEach((entry) => {
      (entry.items || []).forEach((entryItem) => {
        const qtyEntered = Number(entryItem.qty || entryItem.quantity || 0);
        if (qtyEntered <= 0) return;
        const row = getOrCreateRow(entryItem.id, entryItem.name);
        if (row) row.restockedQty += qtyEntered;
      });
    });

    // Reconstruimos el stock con el que empezaste y lo que falta reponer hoy
    const restockBreakdown = Object.values(restockMap)
      .map((row) => {
        const pendingQty = Math.max(0, row.soldQty - row.restockedQty);
        const initialStock = Math.max(0, row.currentStock + row.soldQty - row.restockedQty);
        return {
          ...row,
          initialStock,
          pendingQty,
          pendingCost: pendingQty * row.costPrice
        };
      })
      .filter((row) => row.soldQty > 0 || row.restockedQty > 0)
      .sort((a, b) => b.pendingQty - a.pendingQty || b.soldQty - a.soldQty);

    const pendingRestockCost = restockBreakdown.reduce((acc, r) => acc + r.pendingCost, 0);
    const pendingUnitsTotal = restockBreakdown.reduce((acc, r) => acc + r.pendingQty, 0);

    // 2. CÁLCULO FINANCIERO REAL DE VENTAS COBRADAS, COSTOS Y GANANCIA LIMPIA
    const paidSales = sales.filter((s) => s.paymentMethod !== 'Fiado');

    const getSaleCost = (s) => {
      if (s.cost !== undefined && s.cost !== null && !isNaN(Number(s.cost)) && Number(s.cost) > 0) {
        return Number(s.cost);
      }
      if (s.items && s.items.length > 0) {
        const itemsCostSum = s.items.reduce((itemAcc, item) => {
          const qty = Number(item.qty || item.quantity || 1);
          const promoDef = promos.find((pr) => pr.id === item.id || pr.name === item.name);
          const subItems = item.items || item.raw?.items || promoDef?.items || [];
          const isPromoItem = item.type === 'promo' || item.isPromo || subItems.length > 0;

          if (isPromoItem && subItems.length > 0) {
            const promoUnitCost = subItems.reduce((subAcc, sub) => {
              const subProd = findProd(sub.productId || sub.id, sub.name);
              const subCost = Number(subProd?.costPrice ?? subProd?.cost ?? 0);
              return subAcc + subCost * Number(sub.quantity || sub.qty || 1);
            }, 0);
            return itemAcc + promoUnitCost * qty;
          }

          const foundProd = findProd(item.id, item.name);
          const unitCost =
            Number(item.cost) ||
            Number(foundProd?.costPrice) ||
            Number(foundProd?.cost) ||
            Number(item.raw?.costPrice) ||
            0;
          return itemAcc + unitCost * qty;
        }, 0);
        if (itemsCostSum > 0) return itemsCostSum;
      }
      return (Number(s.total) || 0) * 0.6;
    };

    const historicalSalesCost = paidSales.reduce((acc, s) => acc + getSaleCost(s), 0);
    const grossSalesRevenue = paidSales.reduce((acc, s) => acc + (Number(s.total) || 0), 0);
    const totalShippingFees = paidSales.reduce((acc, s) => acc + (Number(s.shippingFee) || 0), 0);
    const totalDriverExtras = paidSales.reduce((acc, s) => acc + (Number(s.driverExtra) || 0), 0);

    const totalEfectivoExpenses = (expenses || []).reduce(
      (acc, ex) => (ex.paymentMethod === 'Efectivo' ? acc + (Number(ex.amount) || 0) : acc),
      0
    );
    const totalTransferenciaExpenses = (expenses || []).reduce(
      (acc, ex) => (ex.paymentMethod === 'Transferencia' ? acc + (Number(ex.amount) || 0) : acc),
      0
    );
    const totalExpenses = totalEfectivoExpenses + totalTransferenciaExpenses;

    // Solo restamos de la caja física las compras pagadas con plata del negocio (no personal ni ingresos en $0)
    const entriesCash = (stockEntries || []).reduce(
      (acc, e) => {
        const ef = Number(e.paidEfectivo) || 0;
        const tr = Number(e.paidTransferencia) || 0;
        const total = Number(e.totalCost) || ef + tr;
        acc.totalInvested += total;

        if (
          e.paymentSource === 'personal' ||
          e.paymentSource === 'bolsillo' ||
          e.paymentSource === 'sin_costo' ||
          total <= 0
        ) {
          return acc;
        }
        if (e.paymentSource === 'mixto' && e.montoCajaDescontado !== undefined && total > 0) {
          const ratio = Math.min(1, Math.max(0, Number(e.montoCajaDescontado) / total));
          acc.ef += ef * ratio;
          acc.tr += tr * ratio;
          return acc;
        }
        acc.ef += ef;
        acc.tr += tr;
        return acc;
      },
      { ef: 0, tr: 0, totalInvested: 0 }
    );

    const efectivoRevenue =
      paidSales.reduce((acc, s) => {
        if (s.paymentMethod === 'Efectivo') return acc + (Number(s.total) || 0);
        if (s.paymentMethod === 'Mixto') return acc + (Number(s.paidEfectivo) || 0);
        return acc;
      }, 0) -
      entriesCash.ef -
      totalEfectivoExpenses;

    const transferenciaRevenue =
      paidSales.reduce((acc, s) => {
        if (s.paymentMethod === 'Transferencia') return acc + (Number(s.total) || 0);
        if (s.paymentMethod === 'Mixto') return acc + (Number(s.paidTransferencia) || 0);
        return acc;
      }, 0) -
      entriesCash.tr -
      totalTransferenciaExpenses;

    const totalRevenue = efectivoRevenue + transferenciaRevenue;
    const fiadoRevenue = sales
      .filter((s) => s.paymentMethod === 'Fiado')
      .reduce((acc, s) => acc + (Number(s.total) || 0), 0);

    // Ganancia Neta Limpia real (sin descontar la mercadería dos veces)
    const netProfit =
      grossSalesRevenue - totalShippingFees - historicalSalesCost - totalDriverExtras - totalExpenses;

    const totalPendingDebt = clients.reduce((acc, c) => acc + (Number(c.debt) || 0), 0);
    const lowStockCount = products.filter((p) => p.stock <= p.minStock).length;
    const stockValuation = products.reduce(
      (acc, p) => acc + Number(p.costPrice || p.cost || 0) * Number(p.stock || 0),
      0
    );
    const totalSalaryProfit = Math.max(0, netProfit * (salaryPercentage / 100));
    const totalWithdrawn = withdrawals.reduce((acc, w) => acc + (Number(w.amount) || 0), 0);
    const availableToWithdraw = Math.max(0, totalSalaryProfit - totalWithdrawn);

    return {
      totalRevenue,
      totalCost: pendingRestockCost, // Caja 1: baja automático al ingresar mercadería
      historicalSalesCost,
      totalInvestedInEntries: entriesCash.totalInvested,
      restockBreakdown,
      pendingUnitsTotal,
      netProfit,
      totalPendingDebt,
      lowStockCount,
      stockValuation,
      merchandiseExpenses: entriesCash.totalInvested,
      rawRevenue: grossSalesRevenue,
      efectivoRevenue,
      transferenciaRevenue,
      fiadoRevenue,
      totalSalaryProfit,
      totalWithdrawn,
      availableToWithdraw
    };
  }, [sales, clients, products, promos, withdrawals, salaryPercentage, stockEntries, expenses]);

  const inventoryCategories = useMemo(
    () => ['Todas', ...Array.from(new Set(products.map((p) => p.category))).filter(Boolean)],
    [products]
  );

  return {
    products, setProducts, promos, setPromos, sales, setSales, clients, setClients,
    stockEntries, setStockEntries, withdrawals, setWithdrawals, expenses, setExpenses,
    webOrders, setWebOrders, salaryPercentage, setSalaryPercentage, metrics, inventoryCategories
  };
}