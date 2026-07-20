'use client';

import React, { useState, useEffect } from 'react';
import { 
  DollarSign, 
  Package, 
  ShoppingCart, 
  Coffee, 
  FileText, 
  BarChart2, 
  Plus, 
  Minus, 
  Check, 
  AlertCircle, 
  ArrowRight, 
  RotateCcw,
  User,
  Clock,
  Trash2,
  Calendar,
  Lock,
  Unlock,
  TrendingUp
} from 'lucide-react';

interface Product {
  id: string;
  name: string;
  category: string;
  priceGros: number;
  priceDetail: number;
  bottlesPerCrate: number;
  stockGros: number;
  stockDetail: number;
}

interface DailySession {
  id: string;
  date: string;
  cashStart: number;
  cashEnd: number | null;
  status: string;
  createdAt: string;
  closedAt: string | null;
  invoices: Invoice[];
  barTabs: BarTab[];
  transfers: any[];
  payments: Payment[];
}

interface InvoiceItem {
  id: string;
  productId: string;
  product: Product;
  quantity: number;
  unitPrice: number;
}

interface Payment {
  id: string;
  amount: number;
  date: string;
}

interface Invoice {
  id: string;
  customerName: string;
  date: string;
  totalAmount: number;
  paymentStatus: 'PAID' | 'UNPAID' | 'PARTIAL';
  amountPaid: number;
  remainingBalance: number;
  items: InvoiceItem[];
  payments: Payment[];
}

interface BarTabItem {
  id: string;
  productId: string;
  product: Product;
  quantity: number;
  unitPrice: number;
}

interface BarTab {
  id: string;
  tableName: string;
  status: 'OPEN' | 'PAID';
  totalAmount: number;
  createdAt: string;
  closedAt: string | null;
  items: BarTabItem[];
}

export default function Home() {
  const [activeTab, setActiveTab] = useState<'session' | 'gros' | 'detail' | 'stocks' | 'compta'>('session');
  
  // State from database
  const [session, setSession] = useState<DailySession | null>(null);
  const [products, setProducts] = useState<Product[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [barTabs, setBarTabs] = useState<BarTab[]>([]);
  const [transfers, setTransfers] = useState<any[]>([]);
  const [deliveries, setDeliveries] = useState<any[]>([]);
  const [pastAudits, setPastAudits] = useState<any[]>([]);

  // UI Loaders & Errors
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  // Form states
  const [cashStartInput, setCashStartInput] = useState<string>('');
  const [cashEndInput, setCashEndInput] = useState<string>('');
  
  // Wholesale Invoice cart
  const [grosCustomer, setGrosCustomer] = useState<string>('');
  const [grosCart, setGrosCart] = useState<{ [prodId: string]: number }>({}); // quantity in crates (can be decimal)
  const [grosPaymentType, setGrosPaymentType] = useState<'PAID' | 'UNPAID' | 'PARTIAL'>('PAID');
  const [grosAdvanceInput, setGrosAdvanceInput] = useState<string>('');
  const [selectedInvoiceForPayment, setSelectedInvoiceForPayment] = useState<Invoice | null>(null);
  const [paymentAmountInput, setPaymentAmountInput] = useState<string>('');

  // Retail/Bar state
  const [newTableNameInput, setNewTableNameInput] = useState<string>('');
  const [selectedTable, setSelectedTable] = useState<BarTab | null>(null);
  const [retailCart, setRetailCart] = useState<{ [prodId: string]: number }>({}); // quantity in bottles

  // Stock delivery form
  const [deliveryInvoiceNum, setDeliveryInvoiceNum] = useState<string>('');
  const [deliveryCart, setDeliveryCart] = useState<{ [prodId: string]: { quantity: number; price: number } }>({});

  // Audit state
  const [auditStartDate, setAuditStartDate] = useState<string>('');
  const [auditEndDate, setAuditEndDate] = useState<string>('');
  const [auditInitialStocks, setAuditInitialStocks] = useState<{ [prodId: string]: number }>({});
  const [auditPhysicalStocks, setAuditPhysicalStocks] = useState<{ [prodId: string]: number }>({});
  const [generatedAudit, setGeneratedAudit] = useState<any | null>(null);

  useEffect(() => {
    fetchInitialData();
  }, []);

  const fetchInitialData = async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      // 1. Fetch current daily session
      const resSession = await fetch('/api/sessions');
      const dataSession = await resSession.json();
      if (dataSession.error) throw new Error(dataSession.error);
      
      const currentSession = dataSession.activeSession || null;
      setSession(currentSession);

      // 2. Fetch products
      const resProd = await fetch('/api/products');
      const dataProd = await resProd.json();
      if (dataProd.error) throw new Error(dataProd.error);
      setProducts(dataProd.products || []);

      if (currentSession) {
        // Fetch session specific invoices, bar tabs, transfers, deliveries
        fetchSessionDetails(currentSession.id);
      }
      
      // Fetch past audits
      const resAudits = await fetch('/api/audits');
      const dataAudits = await resAudits.json();
      setPastAudits(dataAudits.audits || []);
    } catch (err: any) {
      console.error(err);
      setErrorMsg(err.message);
    } finally {
      setLoading(false);
    }
  };

  const fetchSessionDetails = async (sessionId: string) => {
    try {
      const resInvs = await fetch(`/api/invoices?sessionId=${sessionId}`);
      const dataInvs = await resInvs.json();
      setInvoices(dataInvs.invoices || []);

      const resTabs = await fetch(`/api/bar-tabs?sessionId=${sessionId}`);
      const dataTabs = await resTabs.json();
      setBarTabs(dataTabs.barTabs || []);

      const resTrans = await fetch(`/api/transfers?sessionId=${sessionId}`);
      const dataTrans = await resTrans.json();
      setTransfers(dataTrans.transfers || []);

      const resDeliv = await fetch(`/api/deliveries?sessionId=${sessionId}`);
      const dataDeliv = await resDeliv.json();
      setDeliveries(dataDeliv.deliveries || []);
    } catch (err) {
      console.error("Error fetching session details", err);
    }
  };

  const showSuccess = (msg: string) => {
    setSuccessMsg(msg);
    setTimeout(() => setSuccessMsg(null), 4000);
  };

  // --- Session Handlers ---
  const handleOpenSession = async () => {
    setErrorMsg(null);
    if (!cashStartInput || isNaN(Number(cashStartInput))) {
      setErrorMsg("Veuillez entrer un montant de départ valide");
      return;
    }
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cashStart: Number(cashStartInput) }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);
      
      setSession(data.session);
      setCashStartInput('');
      showSuccess("Session de caisse ouverte avec succès !");
      fetchInitialData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleCloseSession = async () => {
    setErrorMsg(null);
    if (!cashEndInput || isNaN(Number(cashEndInput))) {
      setErrorMsg("Veuillez entrer le montant de caisse final");
      return;
    }
    try {
      const res = await fetch('/api/sessions', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ cashEnd: Number(cashEndInput) }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      setSession(null);
      setCashEndInput('');
      showSuccess("Session de caisse fermée avec succès !");
      fetchInitialData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  // --- Wholesale Invoice Handlers ---
  const updateGrosCart = (productId: string, quantity: number) => {
    setGrosCart(prev => {
      const copy = { ...prev };
      const current = copy[productId] || 0;
      const next = Number((current + quantity).toFixed(2));
      if (next <= 0) {
        delete copy[productId];
      } else {
        copy[productId] = next;
      }
      return copy;
    });
  };

  const getGrosCartTotal = () => {
    let total = 0;
    Object.keys(grosCart).forEach(id => {
      const prod = products.find(p => p.id === id);
      if (prod) {
        total += grosCart[id] * prod.priceGros;
      }
    });
    return total;
  };

  const handleCreateInvoice = async () => {
    setErrorMsg(null);
    if (!session) {
      setErrorMsg("Aucune session ouverte. Veuillez ouvrir la caisse d'abord.");
      return;
    }
    if (Object.keys(grosCart).length === 0) {
      setErrorMsg("Le panier de gros est vide");
      return;
    }

    const totalAmount = getGrosCartTotal();
    let amountPaid = totalAmount;
    let remainingBalance = 0;

    if (grosPaymentType === 'UNPAID') {
      amountPaid = 0;
      remainingBalance = totalAmount;
    } else if (grosPaymentType === 'PARTIAL') {
      const adv = Number(grosAdvanceInput) || 0;
      if (adv <= 0 || adv >= totalAmount) {
        setErrorMsg("Le montant de l'avance est invalide");
        return;
      }
      amountPaid = adv;
      remainingBalance = totalAmount - adv;
    }

    const items = Object.keys(grosCart).map(id => {
      const prod = products.find(p => p.id === id)!;
      return {
        productId: id,
        quantity: grosCart[id],
        unitPrice: prod.priceGros,
      };
    });

    try {
      const res = await fetch('/api/invoices', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          customerName: grosCustomer,
          totalAmount,
          paymentStatus: grosPaymentType,
          amountPaid,
          remainingBalance,
          sessionId: session.id,
          items,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      setGrosCart({});
      setGrosCustomer('');
      setGrosAdvanceInput('');
      setGrosPaymentType('PAID');
      showSuccess("Facture de gros enregistrée avec succès !");
      fetchInitialData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleInvoicePayment = async () => {
    setErrorMsg(null);
    if (!selectedInvoiceForPayment || !session) return;
    const amount = Number(paymentAmountInput);
    if (isNaN(amount) || amount <= 0 || amount > selectedInvoiceForPayment.remainingBalance) {
      setErrorMsg("Veuillez entrer un montant de versement valide");
      return;
    }

    try {
      const res = await fetch(`/api/invoices/${selectedInvoiceForPayment.id}/payments`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount,
          sessionId: session.id,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      setSelectedInvoiceForPayment(null);
      setPaymentAmountInput('');
      showSuccess("Paiement de la dette enregistré !");
      fetchInitialData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  // --- Retail/Bar Handlers ---
  const handleOpenTable = async () => {
    setErrorMsg(null);
    if (!newTableNameInput || !session) {
      setErrorMsg("Veuillez entrer le nom de la table ou du client");
      return;
    }
    try {
      const res = await fetch('/api/bar-tabs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tableName: newTableNameInput,
          sessionId: session.id,
          items: [],
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      setNewTableNameInput('');
      showSuccess("Table ouverte !");
      fetchInitialData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleAddItemsToTable = async () => {
    setErrorMsg(null);
    if (!selectedTable || !session) return;
    if (Object.keys(retailCart).length === 0) {
      setErrorMsg("Le panier de consommations est vide");
      return;
    }

    const items = Object.keys(retailCart).map(id => {
      const prod = products.find(p => p.id === id)!;
      return {
        productId: id,
        quantity: retailCart[id],
        unitPrice: prod.priceDetail,
      };
    });

    try {
      const res = await fetch('/api/bar-tabs', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          id: selectedTable.id,
          sessionId: session.id,
          items,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      setRetailCart({});
      setSelectedTable(data.barTab);
      showSuccess("Consommations ajoutées à la table !");
      fetchInitialData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const handleCloseTable = async (tableId: string) => {
    setErrorMsg(null);
    try {
      const res = await fetch('/api/bar-tabs', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ id: tableId }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      setSelectedTable(null);
      showSuccess("Facture réglée et encaissée !");
      fetchInitialData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  // --- Stocks / Deliveries & Transfers ---
  const handleTransferGrosDetail = async (productId: string) => {
    setErrorMsg(null);
    if (!session) {
      setErrorMsg("Veuillez ouvrir la session de caisse");
      return;
    }
    try {
      const res = await fetch('/api/transfers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          productId,
          quantityCrates: 1, // Déclasser 1 casier à la fois
          sessionId: session.id,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      showSuccess("1 casier déclassé vers le stock de détail !");
      fetchInitialData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  const updateDeliveryCart = (productId: string, quantityStr: string, priceStr: string) => {
    const quantity = Number(quantityStr) || 0;
    const price = Number(priceStr) || 0;
    setDeliveryCart(prev => {
      const copy = { ...prev };
      if (quantity <= 0) {
        delete copy[productId];
      } else {
        copy[productId] = { quantity, price };
      }
      return copy;
    });
  };

  const getDeliveryTotal = () => {
    let total = 0;
    Object.keys(deliveryCart).forEach(id => {
      total += deliveryCart[id].quantity * deliveryCart[id].price;
    });
    return total;
  };

  const handleCreateDelivery = async () => {
    setErrorMsg(null);
    if (!session) {
      setErrorMsg("Veuillez ouvrir la caisse");
      return;
    }
    if (Object.keys(deliveryCart).length === 0) {
      setErrorMsg("La liste de livraison est vide");
      return;
    }

    const items = Object.keys(deliveryCart).map(id => ({
      productId: id,
      quantityCrates: deliveryCart[id].quantity,
      unitPriceCrate: deliveryCart[id].price,
    }));

    try {
      const res = await fetch('/api/deliveries', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          invoiceNumber: deliveryInvoiceNum,
          totalAmount: getDeliveryTotal(),
          sessionId: session.id,
          items,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      setDeliveryCart({});
      setDeliveryInvoiceNum('');
      showSuccess("Livraison fournisseur enregistrée !");
      fetchInitialData();
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  // --- Audit / Comptes Handlers ---
  const handleGenerateAudit = async () => {
    setErrorMsg(null);
    if (!auditStartDate || !auditEndDate) {
      setErrorMsg("Veuillez spécifier la date de début et la date de fin");
      return;
    }

    const items = products.map(prod => ({
      productId: prod.id,
      stockInitial: auditInitialStocks[prod.id] || 0,
      stockPhysique: auditPhysicalStocks[prod.id] || 0,
    }));

    try {
      const res = await fetch('/api/audits', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          startDate: auditStartDate,
          endDate: auditEndDate,
          items,
        }),
      });
      const data = await res.json();
      if (data.error) throw new Error(data.error);

      // Compute audit stats locally for presentation
      const enrichedItems = data.items.map((item: any) => {
        const prod = products.find(p => p.id === item.productId)!;
        return {
          ...item,
          product: prod,
          expectedGrosRevenue: item.venduTheorique * prod.priceGros,
          transfersValGros: item.transfersOut * prod.priceGros,
        };
      });

      // Aggregate overall metrics
      const totalExpectedGros = enrichedItems.reduce((sum: number, it: any) => sum + it.expectedGrosRevenue, 0);
      const totalTransfersVal = enrichedItems.reduce((sum: number, it: any) => sum + it.transfersValGros, 0);
      
      setGeneratedAudit({
        audit: data.audit,
        items: enrichedItems,
        totalExpectedGros,
        totalTransfersVal,
      });

      showSuccess("Rapport de comptabilité généré !");
      // Fetch audits list to update history
      const resAudits = await fetch('/api/audits');
      const dataAudits = await resAudits.json();
      setPastAudits(dataAudits.audits || []);
    } catch (err: any) {
      setErrorMsg(err.message);
    }
  };

  // --- Calculation Helpers for Dashboard UI ---
  const getSessionInvoicesTotal = () => {
    return invoices.reduce((sum, inv) => sum + inv.totalAmount, 0);
  };

  const getSessionInvoicesCollected = () => {
    // Paid upfront during invoice creation
    const upfront = invoices.reduce((sum, inv) => sum + inv.amountPaid, 0);
    return upfront;
  };

  const getSessionPaymentsReceived = () => {
    // Total cash received during this session (including debt payments)
    const activeSessionPayments = session?.payments.reduce((sum, p) => sum + p.amount, 0) || 0;
    return activeSessionPayments;
  };

  const getSessionBarRevenue = () => {
    // Sum of paid bar tabs in this session
    return barTabs
      .filter(tab => tab.status === 'PAID')
      .reduce((sum, tab) => sum + tab.totalAmount, 0);
  };

  const getSessionDeliveriesCost = () => {
    return deliveries.reduce((sum, d) => sum + d.totalAmount, 0);
  };

  const getExpectedCaisseFinal = () => {
    if (!session) return 0;
    // Expected = cashStart + Cash Received in Gros (Upfront + Debt payments) + Cash from Paid Bar Tabs
    const grosCash = getSessionPaymentsReceived();
    const detailCash = getSessionBarRevenue();
    return session.cashStart + grosCash + detailCash;
  };

  return (
    <div className="flex flex-col flex-1 min-h-screen">
      {/* 🚀 Header */}
      <header className="bg-slate-900 text-white shadow-md py-4 px-6 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-4">
          <div className="flex items-center gap-3">
            <div className="bg-amber-500 text-slate-950 p-2 rounded-lg font-bold text-xl tracking-tight shadow-md">
              GDB
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight">Gestion de Dépôt de Boissons</h1>
              <p className="text-xs text-slate-400">Next.js + SQLite Local Dashboard</p>
            </div>
          </div>

          {/* Session state badge */}
          <div className="flex items-center gap-3">
            {session ? (
              <div className="flex items-center gap-2 bg-emerald-950 border border-emerald-800 text-emerald-300 py-1.5 px-3 rounded-full text-xs font-semibold">
                <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse"></span>
                Session Active • Caisse Initiale : {session.cashStart.toLocaleString()} FCFA
              </div>
            ) : (
              <div className="flex items-center gap-2 bg-slate-800 border border-slate-700 text-slate-400 py-1.5 px-3 rounded-full text-xs font-semibold">
                <Lock size={12} />
                Caisse Fermée
              </div>
            )}
          </div>
        </div>
      </header>

      {/* 🔔 Notifications */}
      {errorMsg && (
        <div className="bg-rose-100 border-l-4 border-rose-500 text-rose-800 p-4 mx-6 mt-4 rounded shadow-sm max-w-7xl md:mx-auto md:w-full flex items-center gap-2">
          <AlertCircle size={18} className="shrink-0" />
          <p className="text-sm font-medium">{errorMsg}</p>
        </div>
      )}
      {successMsg && (
        <div className="bg-emerald-100 border-l-4 border-emerald-500 text-emerald-800 p-4 mx-6 mt-4 rounded shadow-sm max-w-7xl md:mx-auto md:w-full flex items-center gap-2">
          <Check size={18} className="shrink-0" />
          <p className="text-sm font-medium">{successMsg}</p>
        </div>
      )}

      {/* 🧭 Navigation tabs */}
      <nav className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 sticky top-16 z-30">
        <div className="max-w-7xl mx-auto flex overflow-x-auto">
          {[
            { id: 'session', label: 'Caisse & Session', icon: DollarSign },
            { id: 'gros', label: 'Vente Gros (Casiers)', icon: ShoppingCart },
            { id: 'detail', label: 'Bar & Détail', icon: Coffee },
            { id: 'stocks', label: 'Stocks & Déclassements', icon: Package },
            { id: 'compta', label: 'Faire les Comptes', icon: BarChart2 },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 py-4 px-6 text-sm font-medium border-b-2 whitespace-nowrap transition-colors min-h-[48px] ${
                activeTab === tab.id
                  ? 'border-amber-500 text-amber-600 dark:text-amber-400 bg-amber-50/50 dark:bg-amber-950/10'
                  : 'border-transparent text-slate-600 dark:text-slate-400 hover:text-slate-950 dark:hover:text-slate-200'
              }`}
            >
              <tab.icon size={16} />
              {tab.label}
            </button>
          ))}
        </div>
      </nav>

      {/* 📦 Main content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 md:p-6">
        
        {/* ================= TAB 1: SESSION & CAISSE ================= */}
        {activeTab === 'session' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Caisse Panel */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 flex flex-col justify-between">
              <div>
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-4 flex items-center gap-2">
                  <DollarSign className="text-amber-500" />
                  État de la Caisse Journalière
                </h2>
                
                {session ? (
                  <div className="space-y-4">
                    <div className="bg-emerald-50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/30 p-4 rounded-xl">
                      <p className="text-xs text-slate-500 dark:text-slate-400">Date d'ouverture</p>
                      <p className="text-base font-bold text-emerald-700 dark:text-emerald-400">
                        {new Date(session.date).toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
                      </p>
                      <p className="text-xs text-slate-400 mt-1">À {new Date(session.createdAt).toLocaleTimeString('fr-FR')}</p>
                    </div>

                    <div className="space-y-2">
                      <div className="flex justify-between text-sm py-1 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-slate-500">Caisse Initiale</span>
                        <span className="font-semibold text-slate-900 dark:text-slate-100">{session.cashStart.toLocaleString()} FCFA</span>
                      </div>
                      <div className="flex justify-between text-sm py-1 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-slate-500">Encaissements Gros</span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">+{getSessionPaymentsReceived().toLocaleString()} FCFA</span>
                      </div>
                      <div className="flex justify-between text-sm py-1 border-b border-slate-100 dark:border-slate-800">
                        <span className="text-slate-500">Recettes Détail (Bar)</span>
                        <span className="font-semibold text-emerald-600 dark:text-emerald-400">+{getSessionBarRevenue().toLocaleString()} FCFA</span>
                      </div>
                    </div>

                    <div className="bg-slate-50 dark:bg-slate-800/40 p-4 rounded-xl border border-slate-150 dark:border-slate-800 mt-4">
                      <p className="text-xs text-slate-500 dark:text-slate-400">Caisse Théorique Attendue</p>
                      <p className="text-2xl font-black text-slate-900 dark:text-slate-50 mt-1">
                        {getExpectedCaisseFinal().toLocaleString()} FCFA
                      </p>
                    </div>
                  </div>
                ) : (
                  <div className="space-y-4">
                    <p className="text-sm text-slate-500 dark:text-slate-400">
                      Aucune session de caisse n'est ouverte pour aujourd'hui. Veuillez enregistrer le fond de caisse de départ pour démarrer les ventes.
                    </p>
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-slate-500">Fond de caisse de départ (FCFA)</label>
                      <input 
                        type="number"
                        placeholder="Ex: 50000"
                        value={cashStartInput}
                        onChange={(e) => setCashStartInput(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                      />
                    </div>
                  </div>
                )}
              </div>

              <div className="mt-8">
                {session ? (
                  <div className="space-y-4 border-t border-slate-100 dark:border-slate-800 pt-4">
                    <div className="space-y-2">
                      <label className="text-xs font-semibold text-slate-500">Saisie de la Caisse Physique du Soir (FCFA)</label>
                      <input 
                        type="number"
                        placeholder="Ex: 125000"
                        value={cashEndInput}
                        onChange={(e) => setCashEndInput(e.target.value)}
                        className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-amber-500 focus:bg-white"
                      />
                    </div>
                    <button
                      onClick={handleCloseSession}
                      className="w-full flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-850 text-white py-3.5 px-4 rounded-xl font-bold transition-all shadow-md active:scale-98 min-h-[44px]"
                    >
                      <Lock size={16} />
                      Clôturer la journée
                    </button>
                  </div>
                ) : (
                  <button
                    onClick={handleOpenSession}
                    className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 py-3.5 px-4 rounded-xl font-bold transition-all shadow-md active:scale-98 min-h-[44px]"
                  >
                    <Unlock size={16} />
                    Ouvrir la caisse
                  </button>
                )}
              </div>
            </div>

            {/* Quick Metrics */}
            <div className="lg:col-span-2 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="text-xs text-slate-400 font-semibold mb-1">VENTES GROS (Total)</div>
                  <div className="text-xl font-black text-slate-900 dark:text-slate-50">{getSessionInvoicesTotal().toLocaleString()} FCFA</div>
                  <div className="text-xs text-slate-500 mt-2 font-medium">Factures : {invoices.length}</div>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="text-xs text-slate-400 font-semibold mb-1">LIQUIDE REÇU GROS</div>
                  <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">+{getSessionPaymentsReceived().toLocaleString()} FCFA</div>
                  <div className="text-xs text-slate-500 mt-2 font-medium">Incluant dettes recouvrées</div>
                </div>
                <div className="bg-white dark:bg-slate-900 rounded-2xl p-5 border border-slate-200 dark:border-slate-800 shadow-sm">
                  <div className="text-xs text-slate-400 font-semibold mb-1">LIQUIDE REÇU BAR</div>
                  <div className="text-xl font-black text-emerald-600 dark:text-emerald-400">+{getSessionBarRevenue().toLocaleString()} FCFA</div>
                  <div className="text-xs text-slate-500 mt-2 font-medium">Tables closes : {barTabs.filter(t => t.status === 'PAID').length}</div>
                </div>
              </div>

              {/* Session Logs / Activity */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-100 mb-4 flex items-center gap-2">
                  <Clock size={16} className="text-amber-500" />
                  Activités de la Session
                </h3>
                
                {invoices.length === 0 && barTabs.length === 0 && transfers.length === 0 && deliveries.length === 0 ? (
                  <div className="py-8 text-center text-sm text-slate-400">
                    Aucune transaction enregistrée pour le moment.
                  </div>
                ) : (
                  <div className="overflow-y-auto max-h-[300px] space-y-3 pr-2">
                    {/* Invoices */}
                    {invoices.map(inv => (
                      <div key={inv.id} className="flex justify-between items-center text-xs p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                        <div className="space-y-1">
                          <p className="font-semibold text-slate-900 dark:text-slate-100">
                            Vente Gros • {inv.customerName}
                          </p>
                          <p className="text-slate-400">À {new Date(inv.date).toLocaleTimeString('fr-FR')}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-slate-900 dark:text-slate-100">{inv.totalAmount.toLocaleString()} FCFA</p>
                          <p className={`font-semibold ${
                            inv.paymentStatus === 'PAID' ? 'text-emerald-500' : inv.paymentStatus === 'PARTIAL' ? 'text-amber-500' : 'text-rose-500'
                          }`}>
                            {inv.paymentStatus === 'PAID' ? 'PAYÉ' : inv.paymentStatus === 'PARTIAL' ? `AVANCE: ${inv.amountPaid}` : 'IMPAYÉ'}
                          </p>
                        </div>
                      </div>
                    ))}

                    {/* Bar tabs */}
                    {barTabs.map(tab => (
                      <div key={tab.id} className="flex justify-between items-center text-xs p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                        <div className="space-y-1">
                          <p className="font-semibold text-slate-900 dark:text-slate-100">
                            Bar • Note : {tab.tableName}
                          </p>
                          <p className="text-slate-400">Créé à {new Date(tab.createdAt).toLocaleTimeString('fr-FR')}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-slate-900 dark:text-slate-100">{tab.totalAmount.toLocaleString()} FCFA</p>
                          <p className={`font-semibold ${tab.status === 'PAID' ? 'text-emerald-500' : 'text-amber-500 animate-pulse'}`}>
                            {tab.status === 'PAID' ? 'RÉGLÉ' : 'EN COURS'}
                          </p>
                        </div>
                      </div>
                    ))}

                    {/* Transfers */}
                    {transfers.map(tr => (
                      <div key={tr.id} className="flex justify-between items-center text-xs p-3 rounded-lg bg-amber-500/5 border border-amber-500/20">
                        <div className="space-y-1">
                          <p className="font-semibold text-amber-700 dark:text-amber-400">
                            Déclassement stock
                          </p>
                          <p className="text-slate-400">À {new Date(tr.date).toLocaleTimeString('fr-FR')}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-slate-900 dark:text-slate-50">{tr.product?.name}</p>
                          <p className="text-slate-500">1 casier → {tr.quantityBottles} bouteilles</p>
                        </div>
                      </div>
                    ))}

                    {/* Deliveries */}
                    {deliveries.map(del => (
                      <div key={del.id} className="flex justify-between items-center text-xs p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800">
                        <div className="space-y-1">
                          <p className="font-semibold text-blue-600 dark:text-blue-400">
                            Livraison Fournisseur • Fac N° {del.invoiceNumber || 'N/A'}
                          </p>
                          <p className="text-slate-400">À {new Date(del.date).toLocaleTimeString('fr-FR')}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-rose-600 dark:text-rose-400">-{del.totalAmount.toLocaleString()} FCFA</p>
                          <p className="text-slate-400">{del.items?.length || 0} références</p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 2: VENTES DE GROS ================= */}
        {activeTab === 'gros' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Products grid */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 mb-4 flex items-center gap-2">
                <ShoppingCart className="text-amber-500" />
                Sélection des Casiers
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {products.map(prod => {
                  const inCart = grosCart[prod.id] || 0;
                  return (
                    <div 
                      key={prod.id} 
                      className={`p-4 rounded-xl border transition-all flex flex-col justify-between ${
                        inCart > 0 
                          ? 'border-amber-500 bg-amber-50/20 dark:bg-amber-950/10' 
                          : 'border-slate-150 dark:border-slate-850 hover:bg-slate-50 dark:hover:bg-slate-800/20'
                      }`}
                    >
                      <div className="flex justify-between items-start gap-2">
                        <div>
                          <h4 className="font-bold text-slate-950 dark:text-slate-50">{prod.name}</h4>
                          <p className="text-xs text-slate-500 dark:text-slate-400">Catégorie : {prod.category}</p>
                          <p className="text-xs font-semibold text-slate-600 dark:text-slate-400 mt-1">
                            Prix : <span className="text-sm font-bold text-slate-900 dark:text-slate-200">{prod.priceGros.toLocaleString()} FCFA</span>
                          </p>
                        </div>
                        <div className="text-right">
                          <span className="inline-block text-[10px] font-bold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 px-2 py-0.5 rounded">
                            Dispo : {prod.stockGros} cas.
                          </span>
                        </div>
                      </div>

                      {/* Decimals / Mixed quick composition */}
                      <div className="flex items-center gap-2 mt-4">
                        <button
                          onClick={() => updateGrosCart(prod.id, -1)}
                          className="h-10 w-10 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 font-bold text-slate-700 dark:text-slate-300 min-h-[44px] min-w-[44px]"
                        >
                          <Minus size={14} />
                        </button>
                        
                        {/* Decimal support (Quick half casier) */}
                        <button
                          onClick={() => updateGrosCart(prod.id, 0.5)}
                          className="h-10 px-2 flex-1 flex items-center justify-center rounded-lg border border-amber-300 hover:bg-amber-500 hover:text-slate-950 text-xs font-bold text-amber-600 min-h-[44px]"
                        >
                          +0.5 cas.
                        </button>

                        <button
                          onClick={() => updateGrosCart(prod.id, 1)}
                          className="h-10 w-10 flex items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-100 font-bold text-slate-700 dark:text-slate-300 min-h-[44px] min-w-[44px]"
                        >
                          <Plus size={14} />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Cart & Invoicing panel */}
            <div className="space-y-6">
              
              {/* Cart Summary */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 mb-4 pb-2 border-b border-slate-100 dark:border-slate-800">
                  Panier de Vente Gros
                </h3>

                {Object.keys(grosCart).length === 0 ? (
                  <div className="py-8 text-center text-sm text-slate-400">
                    Le panier est vide. Sélectionnez des casiers ou demi-casiers sur la gauche.
                  </div>
                ) : (
                  <div className="space-y-4">
                    <div className="space-y-2 max-h-[220px] overflow-y-auto pr-1">
                      {Object.keys(grosCart).map(id => {
                        const prod = products.find(p => p.id === id)!;
                        const qty = grosCart[id];
                        return (
                          <div key={id} className="flex justify-between items-center text-xs py-1.5">
                            <div className="flex-1">
                              <p className="font-semibold text-slate-900 dark:text-slate-100">{prod.name}</p>
                              <p className="text-slate-400">
                                {qty} cas. x {prod.priceGros.toLocaleString()} FCFA
                              </p>
                            </div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold text-slate-900 dark:text-slate-100">
                                {(qty * prod.priceGros).toLocaleString()} FCFA
                              </span>
                              <button
                                onClick={() => updateGrosCart(id, -qty)}
                                className="text-rose-500 hover:text-rose-600 p-1 min-h-[44px] min-w-[44px] flex items-center justify-center"
                              >
                                <Trash2 size={14} />
                              </button>
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                      {/* Customer Name */}
                      <div className="space-y-1">
                        <label className="text-[10px] font-bold text-slate-400">Nom du Client</label>
                        <input
                          type="text"
                          placeholder="Client anonyme / Standard"
                          value={grosCustomer}
                          onChange={(e) => setGrosCustomer(e.target.value)}
                          className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 focus:bg-white"
                        />
                      </div>

                      {/* Total */}
                      <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl">
                        <span className="text-xs font-bold text-slate-500">TOTAL FACTURE</span>
                        <span className="text-lg font-black text-slate-900 dark:text-slate-50">
                          {getGrosCartTotal().toLocaleString()} FCFA
                        </span>
                      </div>

                      {/* Payment Mode */}
                      <div className="space-y-2">
                        <label className="text-[10px] font-bold text-slate-400">Mode de Paiement</label>
                        <div className="grid grid-cols-3 gap-2">
                          {['PAID', 'UNPAID', 'PARTIAL'].map(mode => (
                            <button
                              key={mode}
                              onClick={() => setGrosPaymentType(mode as any)}
                              className={`py-2 px-1 rounded-lg text-[10px] font-bold border transition-all min-h-[44px] ${
                                grosPaymentType === mode
                                  ? 'border-amber-500 bg-amber-500/10 text-amber-600'
                                  : 'border-slate-200 dark:border-slate-700 text-slate-500 hover:bg-slate-50'
                              }`}
                            >
                              {mode === 'PAID' ? 'PAYÉ CASH' : mode === 'UNPAID' ? 'DETTE ENTIÈRE' : 'AVANCE PARTIELLE'}
                            </button>
                          ))}
                        </div>
                      </div>

                      {/* Advance Payment input */}
                      {grosPaymentType === 'PARTIAL' && (
                        <div className="space-y-1">
                          <label className="text-[10px] font-bold text-slate-400">Montant de l'avance (FCFA)</label>
                          <input
                            type="number"
                            placeholder="Ex: 5000"
                            value={grosAdvanceInput}
                            onChange={(e) => setGrosAdvanceInput(e.target.value)}
                            className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 focus:bg-white"
                          />
                        </div>
                      )}

                      {/* Submit */}
                      <button
                        onClick={handleCreateInvoice}
                        className="w-full flex items-center justify-center gap-2 bg-amber-500 hover:bg-amber-600 text-slate-950 py-3 px-4 rounded-xl font-bold transition-all shadow-md active:scale-98 min-h-[44px]"
                      >
                        Enregistrer la facture
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Debt Tracker (Dettes / Impayés) */}
              <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6">
                <h3 className="text-sm font-bold text-slate-900 dark:text-slate-50 mb-4 pb-2 border-b border-slate-100 dark:border-slate-800">
                  Suivi des Créances (Dettes)
                </h3>
                
                {invoices.filter(inv => inv.paymentStatus !== 'PAID').length === 0 ? (
                  <div className="py-4 text-center text-xs text-slate-400">
                    Aucune créance ou dette client en cours sur cette session.
                  </div>
                ) : (
                  <div className="space-y-3 max-h-[250px] overflow-y-auto pr-1">
                    {invoices
                      .filter(inv => inv.paymentStatus !== 'PAID')
                      .map(inv => (
                        <div 
                          key={inv.id} 
                          className="p-3 rounded-lg bg-slate-50 dark:bg-slate-800/40 border border-slate-100 dark:border-slate-800 space-y-2 text-xs"
                        >
                          <div className="flex justify-between items-start">
                            <div>
                              <p className="font-bold text-slate-900 dark:text-slate-100">{inv.customerName}</p>
                              <p className="text-[10px] text-slate-400">À {new Date(inv.date).toLocaleTimeString('fr-FR')}</p>
                            </div>
                            <span className="font-semibold text-rose-500 bg-rose-50 dark:bg-rose-950/20 px-2 py-0.5 rounded text-[10px]">
                              Reste : {inv.remainingBalance.toLocaleString()} FCFA
                            </span>
                          </div>

                          <div className="flex justify-between items-center text-[10px] text-slate-500">
                            <span>Total : {inv.totalAmount.toLocaleString()} FCFA</span>
                            <span>Déjà payé : {inv.amountPaid.toLocaleString()} FCFA</span>
                          </div>

                          {/* Repayment section */}
                          {selectedInvoiceForPayment?.id === inv.id ? (
                            <div className="pt-2 space-y-2 border-t border-slate-100 dark:border-slate-850">
                              <input
                                type="number"
                                placeholder="Montant versement"
                                value={paymentAmountInput}
                                onChange={(e) => setPaymentAmountInput(e.target.value)}
                                className="w-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg px-2 py-1 text-xs focus:outline-none"
                              />
                              <div className="flex gap-2">
                                <button
                                  onClick={handleInvoicePayment}
                                  className="flex-1 bg-emerald-500 text-white font-bold py-1 px-2 rounded hover:bg-emerald-600 min-h-[44px]"
                                >
                                  Valider
                                </button>
                                <button
                                  onClick={() => setSelectedInvoiceForPayment(null)}
                                  className="bg-slate-200 dark:bg-slate-700 text-slate-600 dark:text-slate-300 font-bold py-1 px-2 rounded hover:bg-slate-350 min-h-[44px]"
                                >
                                  Annuler
                                </button>
                              </div>
                            </div>
                          ) : (
                            <button
                              onClick={() => {
                                setSelectedInvoiceForPayment(inv);
                                setPaymentAmountInput('');
                              }}
                              className="w-full bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 py-1.5 px-3 rounded font-bold hover:bg-amber-500 hover:text-slate-950 transition-colors min-h-[44px]"
                            >
                              Saisir un remboursement
                            </button>
                          )}
                        </div>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 3: BAR / CONSUMPTION DETAIL ================= */}
        {activeTab === 'detail' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Open tables list */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 space-y-6">
              <div className="flex justify-between items-center gap-4">
                <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                  <Coffee className="text-amber-500" />
                  Notes de Table Actives
                </h2>
                
                {/* Open table form */}
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    placeholder="Nom/N° Table"
                    value={newTableNameInput}
                    onChange={(e) => setNewTableNameInput(e.target.value)}
                    className="bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none focus:ring-1 focus:ring-amber-500 focus:bg-white"
                  />
                  <button
                    onClick={handleOpenTable}
                    className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold p-2.5 rounded-xl shadow-md min-h-[44px] min-w-[44px] flex items-center justify-center"
                  >
                    <Plus size={16} />
                  </button>
                </div>
              </div>

              {barTabs.filter(tab => tab.status === 'OPEN').length === 0 ? (
                <div className="py-12 text-center text-sm text-slate-450 border border-dashed border-slate-200 dark:border-slate-800 rounded-xl">
                  Aucune note de table ouverte. Saisissez un numéro de table ci-dessus pour commencer.
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {barTabs
                    .filter(tab => tab.status === 'OPEN')
                    .map(tab => (
                      <div 
                        key={tab.id}
                        onClick={() => {
                          setSelectedTable(tab);
                          setRetailCart({});
                        }}
                        className={`p-4 rounded-xl border cursor-pointer transition-all flex flex-col justify-between min-h-[140px] ${
                          selectedTable?.id === tab.id
                            ? 'border-amber-500 bg-amber-50/20 dark:bg-amber-950/10'
                            : 'border-slate-150 dark:border-slate-850 hover:bg-slate-50 dark:hover:bg-slate-800/10'
                        }`}
                      >
                        <div className="flex justify-between items-start">
                          <div>
                            <span className="text-[10px] font-bold text-amber-500 tracking-wider uppercase">En cours</span>
                            <h4 className="font-extrabold text-base text-slate-900 dark:text-slate-50 mt-1">
                              {tab.tableName}
                            </h4>
                          </div>
                          <div className="text-right">
                            <p className="text-sm font-black text-slate-950 dark:text-slate-50">
                              {tab.totalAmount.toLocaleString()} FCFA
                            </p>
                            <p className="text-[10px] text-slate-400 mt-1">{tab.items.reduce((s, i) => s + i.quantity, 0)} blles</p>
                          </div>
                        </div>

                        <div className="flex items-center justify-between border-t border-slate-100 dark:border-slate-850 pt-3 mt-4">
                          <span className="text-[10px] text-slate-400 flex items-center gap-1">
                            <Clock size={10} />
                            Depuis {new Date(tab.createdAt).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' })}
                          </span>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleCloseTable(tab.id);
                            }}
                            className="bg-emerald-500 hover:bg-emerald-600 text-white font-bold py-1 px-3 rounded text-[10px] transition-colors min-h-[44px]"
                          >
                            Encaisser (Cash)
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              )}
            </div>

            {/* Table Details / Ordering Panel */}
            <div className="space-y-6">
              {selectedTable ? (
                <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 space-y-4">
                  <div className="flex justify-between items-start pb-2 border-b border-slate-100 dark:border-slate-800">
                    <div>
                      <h3 className="text-base font-extrabold text-slate-900 dark:text-slate-100">
                        Détail : {selectedTable.tableName}
                      </h3>
                      <p className="text-xs text-slate-400">Bar & Restauration</p>
                    </div>
                    <button
                      onClick={() => setSelectedTable(null)}
                      className="text-slate-400 hover:text-slate-600 text-xs font-bold p-1 min-h-[44px] min-w-[44px]"
                    >
                      Masquer
                    </button>
                  </div>

                  {/* Existing consumptions list */}
                  <div className="space-y-1.5 max-h-[180px] overflow-y-auto">
                    <p className="text-[10px] font-bold text-slate-400 uppercase">Consommations en cours</p>
                    {selectedTable.items.length === 0 ? (
                      <p className="text-xs text-slate-450 italic">Aucune consommation enregistrée</p>
                    ) : (
                      selectedTable.items.map(item => (
                        <div key={item.id} className="flex justify-between text-xs py-1 border-b border-slate-50 dark:border-slate-850">
                          <span className="text-slate-700 dark:text-slate-300">
                            {item.quantity}x {item.product.name}
                          </span>
                          <span className="font-semibold">
                            {(item.quantity * item.unitPrice).toLocaleString()} FCFA
                          </span>
                        </div>
                      ))
                    )}
                  </div>

                  {/* Cart for new ordering */}
                  <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <p className="text-[10px] font-bold text-amber-500 uppercase">Ajouter des boissons</p>
                    
                    {/* Compact list of products for quick click */}
                    <div className="grid grid-cols-2 gap-2 max-h-[220px] overflow-y-auto pr-1">
                      {products.map(prod => {
                        const inCart = retailCart[prod.id] || 0;
                        return (
                          <div 
                            key={prod.id}
                            onClick={() => {
                              setRetailCart(prev => {
                                const copy = { ...prev };
                                copy[prod.id] = (copy[prod.id] || 0) + 1;
                                return copy;
                              });
                            }}
                            className={`p-2 rounded-lg border text-left cursor-pointer transition-all flex flex-col justify-between ${
                              inCart > 0
                                ? 'border-amber-500 bg-amber-50/10'
                                : 'border-slate-150 dark:border-slate-800 hover:bg-slate-50'
                            }`}
                          >
                            <div className="flex justify-between items-start gap-1">
                              <span className="font-bold text-xs truncate max-w-[80px] text-slate-900 dark:text-slate-100">{prod.name}</span>
                              <span className="inline-block text-[8px] bg-slate-100 dark:bg-slate-800 px-1 rounded">
                                S:{prod.stockDetail}
                              </span>
                            </div>
                            <div className="flex justify-between items-center mt-2">
                              <span className="text-[10px] font-black text-slate-800 dark:text-slate-300">
                                {prod.priceDetail} FCFA
                              </span>
                              {inCart > 0 && (
                                <span className="text-[10px] font-bold bg-amber-500 text-slate-950 px-1.5 py-0.5 rounded-full">
                                  x{inCart}
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* New items cart clear / submit */}
                    {Object.keys(retailCart).length > 0 && (
                      <div className="space-y-2 pt-2 border-t border-slate-100 dark:border-slate-850">
                        <div className="flex justify-between items-center text-xs">
                          <span className="text-slate-500">Ajout théorique :</span>
                          <span className="font-bold text-slate-900 dark:text-slate-50">
                            {Object.keys(retailCart)
                              .reduce((sum, id) => sum + (retailCart[id] * products.find(p => p.id === id)!.priceDetail), 0)
                              .toLocaleString()}{' '}
                            FCFA
                          </span>
                        </div>
                        <div className="flex gap-2">
                          <button
                            onClick={handleAddItemsToTable}
                            className="flex-1 bg-amber-500 text-slate-950 font-bold py-2 rounded-xl text-xs hover:bg-amber-600 shadow transition-colors min-h-[44px]"
                          >
                            Confirmer la commande
                          </button>
                          <button
                            onClick={() => setRetailCart({})}
                            className="text-slate-450 hover:text-slate-600 text-xs px-2 min-h-[44px] min-w-[44px]"
                          >
                            Vider
                          </button>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Close Table Button */}
                  <div className="pt-4 border-t border-slate-100 dark:border-slate-800">
                    <button
                      onClick={() => handleCloseTable(selectedTable.id)}
                      className="w-full bg-emerald-500 hover:bg-emerald-600 text-white font-extrabold py-3 px-4 rounded-xl transition-all shadow-md active:scale-98 min-h-[44px]"
                    >
                      Encaisser & Clôturer la table ({selectedTable.totalAmount.toLocaleString()} FCFA)
                    </button>
                  </div>
                </div>
              ) : (
                <div className="bg-slate-100 dark:bg-slate-800/40 rounded-2xl p-6 text-center text-slate-450 border border-slate-200 dark:border-slate-800 text-sm">
                  Sélectionnez une table sur la gauche pour afficher son détail, commander ou encaisser.
                </div>
              )}
            </div>
          </div>
        )}

        {/* ================= TAB 4: STOCKS, TRANSFERS & DELIVERIES ================= */}
        {activeTab === 'stocks' && (
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            
            {/* Stocks Table */}
            <div className="lg:col-span-2 bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                <Package className="text-amber-500" />
                État Général des Stocks
              </h2>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                      <th className="py-3 px-2">Produit</th>
                      <th className="py-3 px-2">Format</th>
                      <th className="py-3 px-2">Stock Gros (Casiers)</th>
                      <th className="py-3 px-2">Stock Détail (Bte)</th>
                      <th className="py-3 px-2 text-center">Déclassement</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map(prod => (
                      <tr key={prod.id} className="border-b border-slate-50 dark:border-slate-850 hover:bg-slate-50/50">
                        <td className="py-3 px-2 font-bold text-slate-950 dark:text-slate-50">{prod.name}</td>
                        <td className="py-3 px-2 text-slate-500 font-medium">{prod.bottlesPerCrate} blles</td>
                        <td className="py-3 px-2 font-black text-slate-900 dark:text-slate-100">
                          {prod.stockGros} cas.
                        </td>
                        <td className="py-3 px-2 font-black text-slate-900 dark:text-slate-100">
                          {prod.stockDetail} blles
                        </td>
                        <td className="py-3 px-2 text-center">
                          <button
                            onClick={() => handleTransferGrosDetail(prod.id)}
                            disabled={prod.stockGros < 1}
                            className="bg-amber-500 text-slate-950 font-bold py-1 px-3 rounded-lg text-[10px] hover:bg-amber-600 disabled:bg-slate-100 disabled:text-slate-400 transition-colors inline-flex items-center gap-1 min-h-[44px]"
                          >
                            <RotateCcw size={10} />
                            Déclasser 1 casier
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Deliveries (Entrées Stock) */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 space-y-4">
              <h3 className="text-base font-bold text-slate-900 dark:text-slate-50 pb-2 border-b border-slate-100 dark:border-slate-800 flex items-center gap-2">
                <Plus size={16} className="text-amber-500" />
                Réception Livraison (Entrée)
              </h3>

              <div className="space-y-3">
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400">N° Facture Fournisseur</label>
                  <input
                    type="text"
                    placeholder="Ex: FAC-48392"
                    value={deliveryInvoiceNum}
                    onChange={(e) => setDeliveryInvoiceNum(e.target.value)}
                    className="w-full bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl px-3 py-2 text-xs focus:outline-none"
                  />
                </div>

                {/* Grid inputs for quantities */}
                <div className="space-y-2 max-h-[300px] overflow-y-auto pr-1">
                  <p className="text-[10px] font-bold text-slate-400 uppercase">Saisir les casiers reçus et leur prix</p>
                  
                  {products.map(prod => {
                    const item = deliveryCart[prod.id] || { quantity: '', price: prod.priceGros };
                    return (
                      <div key={prod.id} className="grid grid-cols-12 gap-2 items-center text-xs py-1.5 border-b border-slate-50 dark:border-slate-850">
                        <div className="col-span-5 font-bold truncate">{prod.name}</div>
                        <div className="col-span-3">
                          <input
                            type="number"
                            placeholder="Cas."
                            value={item.quantity || ''}
                            onChange={(e) => updateDeliveryCart(prod.id, e.target.value, String(item.price))}
                            className="w-full bg-slate-50 border border-slate-200 rounded px-1.5 py-1 text-center"
                          />
                        </div>
                        <div className="col-span-4">
                          <input
                            type="number"
                            placeholder="P. Achat"
                            value={item.price || ''}
                            onChange={(e) => updateDeliveryCart(prod.id, String(item.quantity), e.target.value)}
                            className="w-full bg-slate-50 border border-slate-200 rounded px-1.5 py-1 text-center"
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Total cost and submit */}
                {Object.keys(deliveryCart).length > 0 && (
                  <div className="space-y-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                    <div className="flex justify-between items-center bg-slate-50 dark:bg-slate-800/40 p-3 rounded-xl text-xs">
                      <span className="font-bold text-slate-500">VALEUR TOTAL LIVRAISON</span>
                      <span className="font-black text-rose-600 dark:text-rose-400">
                        {getDeliveryTotal().toLocaleString()} FCFA
                      </span>
                    </div>

                    <button
                      onClick={handleCreateDelivery}
                      className="w-full bg-slate-900 hover:bg-slate-850 text-white font-bold py-3 px-4 rounded-xl shadow-md transition-colors min-h-[44px]"
                    >
                      Enregistrer la livraison
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        )}

        {/* ================= TAB 5: COMPTABILITÉ & AUDITS ================= */}
        {activeTab === 'compta' && (
          <div className="space-y-6">
            
            {/* Audit Input Form */}
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-slate-200 dark:border-slate-800 p-6 space-y-6">
              <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                <div>
                  <h2 className="text-lg font-bold text-slate-900 dark:text-slate-50 flex items-center gap-2">
                    <BarChart2 className="text-amber-500" />
                    Faire les Comptes (Inventaire de Période)
                  </h2>
                  <p className="text-xs text-slate-400">Calculez le vendu théorique à partir de vos comptages physiques</p>
                </div>

                {/* Date Inputs */}
                <div className="flex items-center gap-2 text-xs">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400">Début</label>
                    <input
                      type="date"
                      value={auditStartDate}
                      onChange={(e) => setAuditStartDate(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 focus:outline-none"
                    />
                  </div>
                  <ArrowRight size={14} className="text-slate-400 mt-4" />
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-400">Fin</label>
                    <input
                      type="date"
                      value={auditEndDate}
                      onChange={(e) => setAuditEndDate(e.target.value)}
                      className="bg-slate-50 border border-slate-200 rounded-lg px-2 py-1 focus:outline-none"
                    />
                  </div>
                </div>
              </div>

              {/* Products inputs for initial and final count */}
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="border-b border-slate-100 dark:border-slate-850 text-slate-400 font-semibold uppercase tracking-wider">
                      <th className="py-3 px-2">Boisson</th>
                      <th className="py-3 px-2 text-center w-[180px]">Stock Initial (Casiers)</th>
                      <th className="py-3 px-2 text-center w-[180px]">Stock Physique Actuel (Casiers)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {products.map(prod => (
                      <tr key={prod.id} className="border-b border-slate-50 dark:border-slate-850">
                        <td className="py-3 px-2 font-bold">{prod.name}</td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            placeholder="Stock de départ"
                            value={auditInitialStocks[prod.id] || ''}
                            onChange={(e) => setAuditInitialStocks(prev => ({ ...prev, [prod.id]: Number(e.target.value) }))}
                            className="bg-slate-50 border border-slate-200 rounded px-3 py-1.5 text-center mx-auto block w-[140px]"
                          />
                        </td>
                        <td className="py-2 px-2">
                          <input
                            type="number"
                            placeholder="Comptage actuel"
                            value={auditPhysicalStocks[prod.id] || ''}
                            onChange={(e) => setAuditPhysicalStocks(prev => ({ ...prev, [prod.id]: Number(e.target.value) }))}
                            className="bg-slate-50 border border-slate-200 rounded px-3 py-1.5 text-center mx-auto block w-[140px]"
                          />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <div className="flex justify-end pt-4 border-t border-slate-100 dark:border-slate-850">
                <button
                  onClick={handleGenerateAudit}
                  className="bg-amber-500 hover:bg-amber-600 text-slate-950 font-bold py-3 px-6 rounded-xl shadow-md transition-colors min-h-[44px]"
                >
                  Générer le rapport de réconciliation
                </button>
              </div>
            </div>

            {/* Generated Audit Report Display */}
            {generatedAudit && (
              <div className="bg-slate-900 text-white rounded-2xl shadow-xl p-6 space-y-6">
                <div className="flex justify-between items-start pb-4 border-b border-slate-800">
                  <div>
                    <span className="text-[10px] font-bold text-amber-400 uppercase tracking-widest">Rapport de réconciliation</span>
                    <h3 className="text-xl font-extrabold mt-1">Bilan Général et Comptes</h3>
                    <p className="text-xs text-slate-400 mt-1">
                      Période du {new Date(auditStartDate).toLocaleDateString('fr-FR')} au {new Date(auditEndDate).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                  <div className="bg-slate-800 py-1.5 px-3 rounded-lg text-xs font-semibold text-slate-300 flex items-center gap-1.5">
                    <Calendar size={14} />
                    Généré le {new Date().toLocaleDateString('fr-FR')}
                  </div>
                </div>

                {/* Summary Metrics */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
                  <div className="bg-slate-850 p-4 rounded-xl border border-slate-800">
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Vente Gros Théorique Attendue</p>
                    <p className="text-2xl font-black text-white mt-1">
                      {generatedAudit.totalExpectedGros.toLocaleString()} FCFA
                    </p>
                  </div>
                  <div className="bg-slate-850 p-4 rounded-xl border border-slate-800">
                    <p className="text-[10px] text-slate-400 font-bold uppercase">Valeur Réapprovisionnement Bar (Gros → Détail)</p>
                    <p className="text-2xl font-black text-amber-400 mt-1">
                      -{generatedAudit.totalTransfersVal.toLocaleString()} FCFA
                    </p>
                  </div>
                  <div className="bg-slate-850 p-4 rounded-xl border border-slate-800 bg-amber-500/10 border-amber-500/20">
                    <p className="text-[10px] text-amber-400 font-bold uppercase">Total Gros Reconcilié (Attendu Caisse)</p>
                    <p className="text-2xl font-black text-emerald-400 mt-1">
                      {(generatedAudit.totalExpectedGros - generatedAudit.totalTransfersVal).toLocaleString()} FCFA
                    </p>
                  </div>
                </div>

                {/* Audit Items table */}
                <div className="space-y-3">
                  <p className="text-xs font-bold text-slate-400 uppercase tracking-wider">Détail par produit (Vendus théoriques & Valeurs)</p>
                  
                  <div className="overflow-x-auto">
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="border-b border-slate-800 text-slate-400 font-semibold uppercase tracking-wider">
                          <th className="py-2 px-1">Produit</th>
                          <th className="py-2 px-1 text-center">Initial</th>
                          <th className="py-2 px-1 text-center">Entrées (Liv.)</th>
                          <th className="py-2 px-1 text-center">Transfert Détail</th>
                          <th className="py-2 px-1 text-center">Physique Restant</th>
                          <th className="py-2 px-1 text-center">Vendu Théorique</th>
                          <th className="py-2 px-1 text-right">CA Attendu (Gros)</th>
                        </tr>
                      </thead>
                      <tbody>
                        {generatedAudit.items.map((item: any) => (
                          <tr key={item.id} className="border-b border-slate-800/50 hover:bg-slate-800/30">
                            <td className="py-3 px-1 font-bold text-white">{item.product.name}</td>
                            <td className="py-3 px-1 text-center text-slate-300">{item.stockInitial}</td>
                            <td className="py-3 px-1 text-center text-slate-300">+{item.entrees}</td>
                            <td className="py-3 px-1 text-center text-amber-400">-{item.transfersOut}</td>
                            <td className="py-3 px-1 text-center text-slate-300">{item.stockPhysique}</td>
                            <td className="py-3 px-1 text-center text-emerald-400 font-extrabold">{item.venduTheorique} cas.</td>
                            <td className="py-3 px-1 text-right text-white font-bold">{item.expectedGrosRevenue.toLocaleString()} FCFA</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
