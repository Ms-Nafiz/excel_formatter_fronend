import React, { useState, useEffect, useMemo } from 'react';
import api from '../services/api';
import {
  Calendar,
  RefreshCw,
  Search,
  Download,
  Users,
  Wallet,
  Receipt,
  CreditCard,
  Check,
  X,
  ExternalLink,
  AlertTriangle,
  CheckCircle2,
  CloudDownload,
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  Edit3,
  MapPin,
  PieChart,
  List,
  HandCoins,
  Trash2,
  Calculator
} from 'lucide-react';

const METHOD_PRESETS = ['CASH', 'bKash', 'Cheque'];

const getLocalTodayYmd = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getYesterdayYmd = () => {
  const dt = new Date();
  dt.setDate(dt.getDate() - 1);
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, '0');
  const d = String(dt.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
};

const getMonthStartYmd = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}-01`;
};

const getMethodStyle = (method) => {
  const m = (method || 'CASH').toLowerCase();
  if (m === 'cash') {
    return 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35';
  }
  if (m.includes('bkash')) {
    return 'bg-pink-500/15 text-pink-300 border-pink-500/35';
  }
  if (m.includes('nagad')) {
    return 'bg-orange-500/15 text-orange-300 border-orange-500/35';
  }
  if (m.includes('rocket')) {
    return 'bg-purple-500/15 text-purple-300 border-purple-500/35';
  }
  if (m.includes('bank') || m.includes('cheque')) {
    return 'bg-blue-500/15 text-blue-300 border-blue-500/35';
  }
  return 'bg-amber-500/15 text-amber-300 border-amber-500/35';
};

export default function EasyEBillingCollectionReport() {
  const today = useMemo(() => getLocalTodayYmd(), []);
  const [activeView, setActiveView] = useState('summary');

  // Shared Date Range
  const [fromDate, setFromDate] = useState(today);
  const [toDate, setToDate] = useState(today);

  // Data State
  const [loading, setLoading] = useState(false);
  const [syncing, setSyncing] = useState(false);
  const [exporting, setExporting] = useState(false);
  const [records, setRecords] = useState([]);
  const [summaryByCollector, setSummaryByCollector] = useState([]);
  const [availableCollectors, setAvailableCollectors] = useState([]);
  const [availableMethods, setAvailableMethods] = useState([]);
  const [metrics, setMetrics] = useState({
    total_amount: 0,
    total_count: 0,
    filtered_amount: 0,
    filtered_count: 0,
    unique_collectors: 0,
    method_stats: [],
  });
  const [notice, setNotice] = useState(null);

  // Summary Filters
  const [summarySearch, setSummarySearch] = useState('');

  // Details Filters & Pagination
  const [selectedCollector, setSelectedCollector] = useState('ALL');
  const [selectedMethod, setSelectedMethod] = useState('ALL');
  const [detailSearch, setDetailSearch] = useState('');
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(50);

  // Inline Method Editing State
  const [savingRowId, setSavingRowId] = useState(null);
  const [customEditRowId, setCustomEditRowId] = useState(null);
  const [customMethodInput, setCustomMethodInput] = useState('');

  // Collector Cash Receive / Hisab Modal State
  const [receiveModalRow, setReceiveModalRow] = useState(null);
  const [receiveCashInput, setReceiveCashInput] = useState('');
  const [receiveOtherVerified, setReceiveOtherVerified] = useState(false);
  const [receiveNote, setReceiveNote] = useState('');
  const [savingReceive, setSavingReceive] = useState(false);

  const fmtNum = (val) => {
    const num = Number(val) || 0;
    return num.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const applyResponsePayload = (data) => {
    setRecords(data?.records || []);
    setSummaryByCollector(data?.summary_by_collector || []);
    setAvailableCollectors(data?.available_collectors || []);
    setAvailableMethods(data?.available_methods || []);
    if (data?.metrics) {
      setMetrics(data.metrics);
    }
  };

  const fetchLocalCollections = async (f = fromDate, t = toDate) => {
    setLoading(true);
    try {
      const res = await api.get('/collections/easyebilling', {
        params: { from: f, to: t },
      });
      applyResponsePayload(res.data);
    } catch (err) {
      console.error('Failed to load saved EasyEBilling collections:', err);
      setNotice({
        type: 'error',
        message: err.response?.data?.message || 'Failed to load collection data.',
      });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLocalCollections(fromDate, toDate);
  }, [fromDate, toDate]);

  const handleSyncFromEasyEBilling = async () => {
    setSyncing(true);
    setNotice(null);
    try {
      const res = await api.post('/collections/easyebilling/sync', {
        from: fromDate,
        to: toDate,
      });
      applyResponsePayload(res.data);
      setCurrentPage(1);
      setNotice({
        type: 'success',
        message: res.data?.message || 'Synced collections from EasyEBilling successfully.',
      });
    } catch (err) {
      const msg = err.response?.data?.message || err.message || 'Failed to sync from EasyEBilling.';
      setNotice({
        type: err.response?.status === 428 ? 'warning' : 'error',
        message: msg,
        verificationRequired: Boolean(err.response?.data?.verification_required),
      });
    } finally {
      setSyncing(false);
    }
  };

  const handleExportExcel = async () => {
    setExporting(true);
    try {
      const params = { from: fromDate, to: toDate };
      if (selectedCollector !== 'ALL') params.collected_by = selectedCollector;
      if (selectedMethod !== 'ALL') params.method = selectedMethod;
      if (detailSearch.trim()) params.search = detailSearch.trim();

      const response = await api.get('/collections/easyebilling/export', {
        params,
        responseType: 'blob',
      });

      const fileName = `EasyEBilling_Collection_Report_${fromDate}_to_${toDate}.xlsx`;
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (err) {
      setNotice({
        type: 'error',
        message: 'Failed to export EasyEBilling collection Excel file.',
      });
    } finally {
      setExporting(false);
    }
  };

  const handleMethodUpdate = async (row, nextMethod) => {
    const cleanMethod = (nextMethod || '').trim() || 'CASH';
    setSavingRowId(row.id);

    // Optimistic update
    const prevRecords = records;
    setRecords((curr) =>
      curr.map((item) => (item.id === row.id ? { ...item, method: cleanMethod } : item))
    );

    try {
      const res = await api.patch(`/collections/easyebilling/${row.id}/method`, {
        method: cleanMethod,
        from: fromDate,
        to: toDate,
      });
      if (res.data?.summary_by_collector) {
        applyResponsePayload(res.data);
      }
      setCustomEditRowId(null);
      setCustomMethodInput('');
    } catch (err) {
      setRecords(prevRecords);
      setNotice({
        type: 'error',
        message: err.response?.data?.message || 'Failed to update payment method.',
      });
    } finally {
      setSavingRowId(null);
    }
  };

  const handleViewCollectorDetails = (collectorName) => {
    setSelectedCollector(collectorName);
    setSelectedMethod('ALL');
    setDetailSearch('');
    setCurrentPage(1);
    setActiveView('details');
  };

  // Filtered Summary List
  const filteredSummary = useMemo(() => {
    const q = summarySearch.trim().toLowerCase();
    if (!q) return summaryByCollector;
    return summaryByCollector.filter(
      (item) =>
        (item.collected_by || '').toLowerCase().includes(q) ||
        (item.collector_name || '').toLowerCase().includes(q)
    );
  }, [summaryByCollector, summarySearch]);

  const summaryGrandCash = useMemo(
    () => filteredSummary.reduce((acc, s) => acc + (Number(s.cash_amount) || 0), 0),
    [filteredSummary]
  );
  const summaryGrandOther = useMemo(
    () => filteredSummary.reduce((acc, s) => acc + (Number(s.other_amount) || 0), 0),
    [filteredSummary]
  );
  const summaryGrandTotal = useMemo(
    () => filteredSummary.reduce((acc, s) => acc + (Number(s.total_amount) || 0), 0),
    [filteredSummary]
  );
  const summaryGrandCount = useMemo(
    () => filteredSummary.reduce((acc, s) => acc + (Number(s.receipts_count) || 0), 0),
    [filteredSummary]
  );
  const summaryGrandReceivedCash = useMemo(
    () => filteredSummary.reduce((acc, s) => acc + (Number(s.received_cash) || 0), 0),
    [filteredSummary]
  );

  const openReceiveModal = (row) => {
    setReceiveModalRow(row);
    const initialCash =
      row.receive_record && row.receive_record.received_cash !== undefined
        ? row.receive_record.received_cash
        : row.cash_amount;
    setReceiveCashInput(String(initialCash ?? 0));
    setReceiveOtherVerified(Boolean(row.receive_record?.other_verified));
    setReceiveNote(row.receive_record?.note || '');
  };

  const handleSaveReceive = async (e) => {
    e.preventDefault();
    if (!receiveModalRow) return;

    const numericCash = Number(receiveCashInput);
    if (Number.isNaN(numericCash) || numericCash < 0) {
      setNotice({ type: 'error', message: 'Please enter a valid received cash amount.' });
      return;
    }

    setSavingReceive(true);
    try {
      const res = await api.post('/collections/easyebilling/receive', {
        collected_by: receiveModalRow.collected_by,
        from: fromDate,
        to: toDate,
        received_cash: numericCash,
        other_verified: receiveOtherVerified,
        note: receiveNote.trim() || null,
      });
      applyResponsePayload(res.data);
      setNotice({
        type: 'success',
        message: res.data?.message || `Receive saved for ${receiveModalRow.collected_by}.`,
      });
      setReceiveModalRow(null);
    } catch (err) {
      setNotice({
        type: 'error',
        message: err.response?.data?.message || 'Failed to save receive calculation.',
      });
    } finally {
      setSavingReceive(false);
    }
  };

  const handleDeleteReceive = async (receiveId) => {
    if (!receiveId) return;
    setSavingReceive(true);
    try {
      const res = await api.delete(`/collections/easyebilling/receive/${receiveId}`, {
        params: { from: fromDate, to: toDate },
      });
      applyResponsePayload(res.data);
      setNotice({
        type: 'success',
        message: res.data?.message || 'Receive record removed.',
      });
      setReceiveModalRow(null);
    } catch (err) {
      setNotice({
        type: 'error',
        message: err.response?.data?.message || 'Failed to remove receive record.',
      });
    } finally {
      setSavingReceive(false);
    }
  };

  // Filtered Details List
  const filteredDetails = useMemo(() => {
    const q = detailSearch.trim().toLowerCase();
    return records.filter((rec) => {
      if (selectedCollector !== 'ALL' && (rec.collected_by || '') !== selectedCollector) {
        return false;
      }
      if (
        selectedMethod !== 'ALL' &&
        (rec.method || 'CASH').toLowerCase() !== selectedMethod.toLowerCase()
      ) {
        return false;
      }
      if (q) {
        const hay = `${rec.customer_id || ''} ${rec.customer_name || ''} ${rec.address || ''} ${
          rec.area_name || ''
        } ${rec.collected_by || ''} ${rec.collector_name || ''} ${rec.method || 'CASH'} ${
          rec.unique_code || ''
        }`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [records, selectedCollector, selectedMethod, detailSearch]);

  const filteredDetailsTotal = useMemo(
    () => filteredDetails.reduce((acc, r) => acc + (Number(r.amount) || 0), 0),
    [filteredDetails]
  );

  const totalPages = useMemo(() => {
    if (perPage === 'ALL') return 1;
    return Math.max(1, Math.ceil(filteredDetails.length / perPage));
  }, [filteredDetails.length, perPage]);

  const paginatedDetails = useMemo(() => {
    if (perPage === 'ALL') return filteredDetails;
    const safePage = Math.min(currentPage, totalPages);
    const start = (safePage - 1) * perPage;
    return filteredDetails.slice(start, start + perPage);
  }, [filteredDetails, currentPage, perPage, totalPages]);

  const detailMethodOptions = useMemo(() => {
    const set = new Set(METHOD_PRESETS);
    availableMethods.forEach((m) => {
      if (m) set.add(m);
    });
    return Array.from(set);
  }, [availableMethods]);

  return (
    <div className="space-y-6 animate-fade-in">
      {/* ========================================================= */}
      {/* 1. DATE FILTER & EASYEBILLING SYNC BAR */}
      {/* ========================================================= */}
      <div className="glass-card p-5 rounded-2xl border border-slate-800 shadow-xl space-y-4">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          {/* Date Inputs + Quick Presets */}
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center space-x-2 bg-slate-900/90 px-3 py-2 rounded-xl border border-slate-700">
              <Calendar className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-bold text-slate-400">From:</span>
              <input
                type="date"
                value={fromDate}
                onChange={(e) => {
                  setFromDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer"
              />
            </div>

            <div className="flex items-center space-x-2 bg-slate-900/90 px-3 py-2 rounded-xl border border-slate-700">
              <Calendar className="w-4 h-4 text-emerald-400" />
              <span className="text-xs font-bold text-slate-400">To:</span>
              <input
                type="date"
                value={toDate}
                onChange={(e) => {
                  setToDate(e.target.value);
                  setCurrentPage(1);
                }}
                className="bg-transparent text-xs font-bold text-white focus:outline-none cursor-pointer"
              />
            </div>

            {/* Quick Date Buttons */}
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={() => {
                  const t = getLocalTodayYmd();
                  setFromDate(t);
                  setToDate(t);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                  fromDate === today && toDate === today
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                }`}
              >
                Today
              </button>
              <button
                type="button"
                onClick={() => {
                  const y = getYesterdayYmd();
                  setFromDate(y);
                  setToDate(y);
                }}
                className={`px-2.5 py-1.5 rounded-lg text-[11px] font-bold border transition cursor-pointer ${
                  fromDate === getYesterdayYmd() && toDate === getYesterdayYmd()
                    ? 'bg-emerald-500/20 text-emerald-300 border-emerald-500/40'
                    : 'bg-slate-900 text-slate-400 border-slate-700 hover:text-white'
                }`}
              >
                Yesterday
              </button>
              <button
                type="button"
                onClick={() => {
                  setFromDate(getMonthStartYmd());
                  setToDate(getLocalTodayYmd());
                }}
                className="px-2.5 py-1.5 rounded-lg text-[11px] font-bold border bg-slate-900 text-slate-400 border-slate-700 hover:text-white transition cursor-pointer"
              >
                This Month
              </button>
            </div>
          </div>

          {/* Right Sync & Export Buttons */}
          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleSyncFromEasyEBilling}
              disabled={syncing}
              className="py-2.5 px-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 text-xs font-black rounded-xl shadow-lg shadow-emerald-500/20 transition-all flex items-center space-x-2 cursor-pointer disabled:opacity-50"
            >
              {syncing ? (
                <RefreshCw className="w-4 h-4 animate-spin" />
              ) : (
                <CloudDownload className="w-4 h-4" />
              )}
              <span>{syncing ? 'Fetching from EasyEBilling...' : 'Fetch Live from EasyEBilling'}</span>
            </button>

            <button
              type="button"
              onClick={() => fetchLocalCollections(fromDate, toDate)}
              disabled={loading}
              className="py-2.5 px-3.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
              title="Reload saved collections from local database"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin text-emerald-400' : ''}`} />
              <span>Refresh</span>
            </button>

            <button
              type="button"
              onClick={handleExportExcel}
              disabled={exporting || records.length === 0}
              className="py-2.5 px-3.5 bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 rounded-xl text-xs font-bold transition flex items-center space-x-1.5 disabled:opacity-40 cursor-pointer"
              title="Export Summary & Details Excel"
            >
              {exporting ? (
                <RefreshCw className="w-3.5 h-3.5 animate-spin text-emerald-400" />
              ) : (
                <Download className="w-3.5 h-3.5 text-emerald-400" />
              )}
              <span>Export Excel</span>
            </button>
          </div>
        </div>

        {/* Query Rule Info Badges */}
        <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-800/80 text-[11px]">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 font-semibold">
              <MapPin className="w-3.5 h-3.5 text-emerald-400" />
              <span>Address Default: <strong className="text-white">Bangladesh (All Areas)</strong></span>
            </span>
            <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 font-semibold">
              <Users className="w-3.5 h-3.5 text-indigo-400" />
              <span>Collected By: <strong className="text-white">All Collectors (Unselected)</strong></span>
            </span>
            <span className="inline-flex items-center space-x-1.5 px-2.5 py-1 rounded-lg bg-slate-900 border border-slate-700 text-slate-300 font-semibold">
              <CreditCard className="w-3.5 h-3.5 text-amber-400" />
              <span>Default Method: <strong className="text-emerald-300">CASH</strong> (Inline Editable)</span>
            </span>
          </div>
          <span className="text-slate-500 font-medium">
            Source: <code className="text-slate-400">catv.easyebilling.com/area_wise_collection_report</code>
          </span>
        </div>

        {/* Status / Sync Notice */}
        {notice && (
          <div
            className={`p-3 rounded-xl border text-xs font-semibold flex items-start justify-between gap-3 ${
              notice.type === 'success'
                ? 'bg-emerald-500/10 border-emerald-500/30 text-emerald-300'
                : notice.type === 'warning'
                ? 'bg-amber-500/10 border-amber-500/30 text-amber-300'
                : 'bg-rose-500/10 border-rose-500/30 text-rose-300'
            }`}
          >
            <div className="flex items-start space-x-2">
              {notice.type === 'success' ? (
                <CheckCircle2 className="w-4 h-4 flex-shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 flex-shrink-0 mt-0.5" />
              )}
              <div>
                <p>{notice.message}</p>
                {notice.verificationRequired && (
                  <p className="text-[11px] opacity-90 mt-1">
                    Go to <strong>User Profile → EasyEBilling Account Integration</strong> to complete OTP verification, then click Fetch Live again.
                  </p>
                )}
              </div>
            </div>
            <button
              type="button"
              onClick={() => setNotice(null)}
              className="opacity-70 hover:opacity-100 p-0.5 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>

      {/* ========================================================= */}
      {/* 2. KPI METRICS CARDS */}
      {/* ========================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="glass-card p-5 rounded-2xl border border-slate-800 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400">Total Collection</span>
            <div className="p-2 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Wallet className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-white">{fmtNum(metrics.total_amount)}</h3>
            <p className="text-[11px] text-slate-400 mt-1">
              {fromDate === toDate ? `Date: ${fromDate}` : `${fromDate} to ${toDate}`}
            </p>
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-800 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400">Total Receipts</span>
            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-400 border border-indigo-500/20">
              <Receipt className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-white">
              {(metrics.total_count || 0).toLocaleString()}
            </h3>
            <p className="text-[11px] text-slate-400 mt-1">EasyEBilling collection entries</p>
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-800 shadow-lg">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400">Collected By (Users)</span>
            <div className="p-2 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Users className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-3">
            <h3 className="text-2xl font-black text-white">{metrics.unique_collectors || 0}</h3>
            <p className="text-[11px] text-slate-400 mt-1">Active collectors in period</p>
          </div>
        </div>

        <div className="glass-card p-5 rounded-2xl border border-slate-800 shadow-lg flex flex-col justify-between">
          <div className="flex items-center justify-between">
            <span className="text-xs font-bold text-slate-400">Method Breakdown</span>
            <div className="p-2 rounded-xl bg-purple-500/10 text-purple-400 border border-purple-500/20">
              <CreditCard className="w-4 h-4" />
            </div>
          </div>
          <div className="mt-2 space-y-1 overflow-y-auto max-h-14 pr-1">
            {metrics.method_stats?.length > 0 ? (
              metrics.method_stats.map((m, idx) => (
                <div key={idx} className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-300 font-semibold">
                    {m.method} ({m.count}):
                  </span>
                  <span className="text-emerald-400 font-bold">{fmtNum(m.total_amount)}</span>
                </div>
              ))
            ) : (
              <span className="text-[11px] text-slate-500 italic">No synced collections yet</span>
            )}
          </div>
        </div>
      </div>

      {/* ========================================================= */}
      {/* 3. REPORT TABS (DIRECTLY ABOVE COLLECTION TABLE) */}
      {/* ========================================================= */}
      <div className="flex flex-wrap items-center gap-2 border-b border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setActiveView('summary')}
          className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center space-x-2 cursor-pointer border ${
            activeView === 'summary'
              ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 border-emerald-400 shadow-lg shadow-emerald-500/20'
              : 'bg-slate-900/90 text-slate-300 border-slate-700 hover:border-emerald-500/40 hover:text-white'
          }`}
        >
          <PieChart className="w-4 h-4" />
          <span>Collection Summary</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
              activeView === 'summary'
                ? 'bg-slate-950/20 text-slate-950'
                : 'bg-slate-800 text-slate-300'
            }`}
          >
            {summaryByCollector.length}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setActiveView('details')}
          className={`px-4 py-2.5 rounded-xl text-xs font-black transition-all flex items-center space-x-2 cursor-pointer border ${
            activeView === 'details'
              ? 'bg-gradient-to-r from-emerald-500 to-teal-500 text-slate-950 border-emerald-400 shadow-lg shadow-emerald-500/20'
              : 'bg-slate-900/90 text-slate-300 border-slate-700 hover:border-emerald-500/40 hover:text-white'
          }`}
        >
          <List className="w-4 h-4" />
          <span>Collection Details</span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-black ${
              activeView === 'details'
                ? 'bg-slate-950/20 text-slate-950'
                : 'bg-slate-800 text-slate-300'
            }`}
          >
            {records.length}
          </span>
        </button>
      </div>

      {/* ========================================================= */}
      {/* 4. TAB A: COLLECTION SUMMARY (COLLECTED BY WISE) */}
      {/* ========================================================= */}
      {activeView === 'summary' && (
        <div className="glass-card rounded-2xl border border-slate-800 shadow-2xl overflow-hidden">
          <div className="p-4 border-b border-slate-800 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-black text-white">
                Collected By Wise Summary ({filteredSummary.length})
              </h3>
              <p className="text-[11px] text-slate-400">
                Breakdown of CASH vs Other Methods per collector, with Cash Receive calculation (হিসাব).
              </p>
              {filteredSummary.length > 0 && (
                <div className="flex flex-wrap items-center gap-2 mt-2 text-[11px]">
                  <span className="px-2 py-0.5 rounded-lg bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 font-bold">
                    Cash: {fmtNum(summaryGrandCash)}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-amber-500/10 border border-amber-500/25 text-amber-300 font-bold">
                    Other: {fmtNum(summaryGrandOther)}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-teal-500/10 border border-teal-500/25 text-teal-300 font-bold">
                    Received Cash: {fmtNum(summaryGrandReceivedCash)}
                  </span>
                  <span className="px-2 py-0.5 rounded-lg bg-slate-800 border border-slate-700 text-slate-300 font-bold">
                    Pending Cash: {fmtNum(Math.max(0, summaryGrandCash - summaryGrandReceivedCash))}
                  </span>
                </div>
              )}
            </div>
            <div className="relative min-w-[220px]">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={summarySearch}
                onChange={(e) => setSummarySearch(e.target.value)}
                placeholder="Search collector..."
                className="w-full py-2 pl-9 pr-8 bg-slate-900 border border-slate-700 focus:border-emerald-500 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none"
              />
              {summarySearch && (
                <button
                  type="button"
                  onClick={() => setSummarySearch('')}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto custom-scroll">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-slate-900 border-b border-slate-800 text-[11px] font-black uppercase tracking-wider text-slate-300">
                  <th className="py-3 px-4 w-12 text-center border-r border-slate-800">#</th>
                  <th className="py-3 px-4 border-r border-slate-800">Collected By</th>
                  <th className="py-3 px-4 border-r border-slate-800 text-center">Receipts</th>
                  <th className="py-3 px-4 border-r border-slate-800 text-right">CASH</th>
                  <th className="py-3 px-4 border-r border-slate-800 text-right">Other Methods</th>
                  <th className="py-3 px-4 border-r border-slate-800 text-right">Total Collection</th>
                  <th className="py-3 px-4 border-r border-slate-800 w-36">Share (%)</th>
                  <th className="py-3 px-4 border-r border-slate-800 text-center w-44">Receive / Hisab</th>
                  <th className="py-3 px-4 text-center w-24">Details</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-800/60 text-xs text-slate-200">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400">
                      <RefreshCw className="w-6 h-6 animate-spin text-emerald-400 mx-auto mb-2" />
                      <span className="font-bold">Loading Collected By summary...</span>
                    </td>
                  </tr>
                ) : filteredSummary.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="py-12 text-center text-slate-400">
                      <CloudDownload className="w-10 h-10 text-slate-600 mx-auto mb-2" />
                      <p className="font-bold text-white text-sm">
                        No EasyEBilling collection data for {fromDate === toDate ? fromDate : `${fromDate} to ${toDate}`}
                      </p>
                      <p className="text-xs text-slate-500 mt-1 mb-4">
                        Click <strong>Fetch Live from EasyEBilling</strong> above to pull collection records by date.
                      </p>
                      <button
                        type="button"
                        onClick={handleSyncFromEasyEBilling}
                        disabled={syncing}
                        className="py-2 px-4 bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-black text-xs rounded-xl inline-flex items-center space-x-2 cursor-pointer"
                      >
                        <CloudDownload className="w-4 h-4" />
                        <span>Fetch Live from EasyEBilling</span>
                      </button>
                    </td>
                  </tr>
                ) : (
                  filteredSummary.map((row, idx) => {
                    const nonCashMethods = (row.methods || []).filter(
                      (m) => (m.method || '').toUpperCase() !== 'CASH'
                    );
                    const hasDiff = Math.abs(row.cash_difference || 0) >= 0.01;
                    const rowColorClass = row.is_received
                      ? hasDiff
                        ? 'bg-amber-500/12 hover:bg-amber-500/20 border-l-4 border-l-amber-400'
                        : 'bg-teal-500/15 hover:bg-teal-500/22 border-l-4 border-l-teal-400'
                      : 'hover:bg-slate-800/40';

                    return (
                      <tr key={row.collected_by} className={`${rowColorClass} transition-colors`}>
                        <td className="py-3 px-4 text-center border-r border-slate-800 text-slate-500 font-mono">
                          {idx + 1}
                        </td>
                        <td className="py-3 px-4 border-r border-slate-800 font-bold text-white">
                          <div className="flex items-center flex-wrap gap-2">
                            <div>
                              <span className={row.is_received ? (hasDiff ? 'text-amber-200' : 'text-teal-200') : 'text-white'}>
                                {row.collector_name || row.collected_by}
                              </span>
                              {row.collector_name && (
                                <span className="block text-[10px] font-medium text-slate-400">
                                  {row.collected_by}
                                </span>
                              )}
                            </div>
                            {row.is_received && (
                              <span
                                className={`px-1.5 py-0.5 rounded text-[10px] font-black uppercase tracking-wider border ${
                                  hasDiff
                                    ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                                    : 'bg-teal-500/20 text-teal-300 border-teal-500/40'
                                }`}
                              >
                                {hasDiff ? 'Partial / Diff' : 'Received'}
                              </span>
                            )}
                          </div>
                        </td>
                        <td className="py-3 px-4 border-r border-slate-800 text-center">
                          <span className="px-2.5 py-0.5 rounded-full bg-indigo-500/15 text-indigo-300 border border-indigo-500/30 font-bold">
                            {row.receipts_count}
                          </span>
                        </td>
                        <td className="py-3 px-4 border-r border-slate-800 text-right font-mono font-bold text-emerald-300">
                          {fmtNum(row.cash_amount)}
                          <span className="block text-[10px] text-slate-500 font-normal">
                            {row.cash_count} receipts
                          </span>
                        </td>
                        <td className="py-3 px-4 border-r border-slate-800 text-right font-mono">
                          <span className="font-bold text-amber-300">{fmtNum(row.other_amount)}</span>
                          {nonCashMethods.length > 0 && (
                            <div className="flex flex-wrap justify-end gap-1 mt-1">
                              {nonCashMethods.map((m) => (
                                <span
                                  key={m.method}
                                  className={`px-1.5 py-0.2 rounded text-[10px] font-bold border ${getMethodStyle(
                                    m.method
                                  )}`}
                                >
                                  {m.method}: {fmtNum(m.amount)}
                                </span>
                              ))}
                            </div>
                          )}
                        </td>
                        <td className="py-3 px-4 border-r border-slate-800 text-right font-black text-emerald-400 font-mono text-sm">
                          {fmtNum(row.total_amount)}
                        </td>
                        <td className="py-3 px-4 border-r border-slate-800">
                          <div className="flex items-center space-x-2">
                            <div className="flex-1 h-2 bg-slate-800 rounded-full overflow-hidden">
                              <div
                                className="h-full bg-gradient-to-r from-emerald-500 to-teal-400 rounded-full"
                                style={{ width: `${Math.min(100, row.share_percent || 0)}%` }}
                              />
                            </div>
                            <span className="text-[11px] font-bold text-slate-300 w-12 text-right">
                              {row.share_percent}%
                            </span>
                          </div>
                        </td>
                        <td className="py-2.5 px-3 border-r border-slate-800 text-center">
                          {row.is_received ? (
                            <div className="flex flex-col items-center gap-1">
                              <button
                                type="button"
                                onClick={() => openReceiveModal(row)}
                                className={`px-2.5 py-1 rounded-lg text-[11px] font-extrabold border inline-flex items-center space-x-1.5 cursor-pointer transition ${
                                  Math.abs(row.cash_difference || 0) < 0.01
                                    ? 'bg-emerald-500/15 text-emerald-300 border-emerald-500/35 hover:bg-emerald-500/25'
                                    : 'bg-amber-500/15 text-amber-300 border-amber-500/35 hover:bg-amber-500/25'
                                }`}
                                title="Click to view or edit receive calculation"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>{fmtNum(row.received_cash)}</span>
                                <Edit3 className="w-3 h-3 opacity-75" />
                              </button>
                              {Math.abs(row.cash_difference || 0) >= 0.01 && (
                                <span
                                  className={`text-[10px] font-bold ${
                                    row.cash_difference < 0 ? 'text-rose-400' : 'text-amber-300'
                                  }`}
                                >
                                  {row.cash_difference < 0
                                    ? `Short: ${fmtNum(Math.abs(row.cash_difference))}`
                                    : `Extra: +${fmtNum(row.cash_difference)}`}
                                </span>
                              )}
                            </div>
                          ) : (
                            <button
                              type="button"
                              onClick={() => openReceiveModal(row)}
                              className="py-1.5 px-3 bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-300 border border-emerald-500/35 rounded-lg text-[11px] font-extrabold inline-flex items-center space-x-1.5 transition cursor-pointer"
                            >
                              <HandCoins className="w-3.5 h-3.5" />
                              <span>Receive</span>
                            </button>
                          )}
                        </td>
                        <td className="py-3 px-4 text-center">
                          <button
                            type="button"
                            onClick={() => handleViewCollectorDetails(row.collected_by)}
                            className="py-1.5 px-2.5 bg-slate-800 hover:bg-emerald-500/20 text-emerald-300 border border-slate-700 hover:border-emerald-500/40 rounded-lg text-[11px] font-bold inline-flex items-center space-x-1 transition cursor-pointer"
                          >
                            <span>View</span>
                            <ArrowRight className="w-3 h-3" />
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
              {filteredSummary.length > 0 && (
                <tfoot>
                  <tr className="bg-slate-950 font-black border-t-2 border-slate-700 text-white text-xs">
                    <td colSpan={2} className="py-3 px-4 text-right border-r border-slate-800 uppercase tracking-wider text-slate-300">
                      Grand Total ({filteredSummary.length} Collectors):
                    </td>
                    <td className="py-3 px-4 text-center border-r border-slate-800 text-indigo-300">
                      {summaryGrandCount}
                    </td>
                    <td className="py-3 px-4 text-right border-r border-slate-800 text-emerald-300 font-mono">
                      {fmtNum(summaryGrandCash)}
                    </td>
                    <td className="py-3 px-4 text-right border-r border-slate-800 text-amber-300 font-mono">
                      {fmtNum(summaryGrandOther)}
                    </td>
                    <td className="py-3 px-4 text-right border-r border-slate-800 text-emerald-400 text-sm font-mono">
                      {fmtNum(summaryGrandTotal)}
                    </td>
                    <td className="py-3 px-4 border-r border-slate-800 text-slate-400 font-medium">
                      100.00%
                    </td>
                    <td className="py-3 px-3 border-r border-slate-800 text-center font-mono">
                      <span className="text-teal-300 font-black">{fmtNum(summaryGrandReceivedCash)}</span>
                      <span className="block text-[10px] text-slate-400 font-medium">
                        Pending: {fmtNum(Math.max(0, summaryGrandCash - summaryGrandReceivedCash))}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-slate-400 font-medium text-center">—</td>
                  </tr>
                </tfoot>
              )}
            </table>
          </div>
        </div>
      )}

      {/* ========================================================= */}
      {/* 4. TAB B: COLLECTION DETAILS (WITH EDITABLE METHOD) */}
      {/* ========================================================= */}
      {activeView === 'details' && (
        <div className="space-y-4">
          {/* Details Filter Toolbar */}
          <div className="glass-card p-4 rounded-2xl border border-slate-800 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-3 flex-1">
              {/* Collected By Filter */}
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-slate-400">Collected By:</span>
                <select
                  value={selectedCollector}
                  onChange={(e) => {
                    setSelectedCollector(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="py-2 px-3 bg-slate-900 border border-slate-700 hover:border-emerald-500/50 rounded-xl text-xs font-bold text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  <option value="ALL">All Collectors</option>
                  {availableCollectors.map((c) => {
                    const matched = summaryByCollector.find((s) => s.collected_by === c);
                    return (
                      <option key={c} value={c}>
                        {matched?.collector_name ? `${matched.collector_name} (${c})` : c}
                      </option>
                    );
                  })}
                </select>
              </div>

              {/* Method Filter */}
              <div className="flex items-center space-x-2">
                <span className="text-xs font-bold text-slate-400">Method:</span>
                <select
                  value={selectedMethod}
                  onChange={(e) => {
                    setSelectedMethod(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="py-2 px-3 bg-slate-900 border border-slate-700 hover:border-emerald-500/50 rounded-xl text-xs font-bold text-white focus:outline-none focus:border-emerald-500 cursor-pointer"
                >
                  <option value="ALL">All Methods</option>
                  {detailMethodOptions.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              {/* Search Box */}
              <div className="relative min-w-[200px] flex-1">
                <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={detailSearch}
                  onChange={(e) => {
                    setDetailSearch(e.target.value);
                    setCurrentPage(1);
                  }}
                  placeholder="Search ID, Name, Address, Collected By, Method..."
                  className="w-full py-2 pl-9 pr-8 bg-slate-900 border border-slate-700 focus:border-emerald-500 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none"
                />
                {detailSearch && (
                  <button
                    type="button"
                    onClick={() => setDetailSearch('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Rows Per Page */}
            <div className="flex items-center space-x-2">
              <span className="text-xs font-bold text-slate-400">Show:</span>
              <select
                value={perPage}
                onChange={(e) => {
                  const val = e.target.value === 'ALL' ? 'ALL' : Number(e.target.value);
                  setPerPage(val);
                  setCurrentPage(1);
                }}
                className="py-2 px-2.5 bg-slate-900 border border-slate-700 rounded-xl text-xs font-bold text-white focus:outline-none cursor-pointer"
              >
                <option value={25}>25</option>
                <option value={50}>50</option>
                <option value={100}>100</option>
                <option value="ALL">All ({filteredDetails.length})</option>
              </select>
            </div>
          </div>

          {/* Collection Details Table */}
          <div className="glass-card rounded-2xl border border-slate-800 shadow-2xl overflow-hidden">
            <div className="overflow-x-auto custom-scroll">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-900 border-b border-slate-800 text-[11px] font-black uppercase tracking-wider text-slate-300">
                    <th className="py-3 px-3 w-12 text-center border-r border-slate-800">#</th>
                    <th className="py-3 px-3 border-r border-slate-800">ID</th>
                    <th className="py-3 px-3 border-r border-slate-800">Date</th>
                    <th className="py-3 px-3 border-r border-slate-800">Name</th>
                    <th className="py-3 px-3 border-r border-slate-800">Address</th>
                    <th className="py-3 px-3 border-r border-slate-800 text-right">Collection Account (৳)</th>
                    <th className="py-3 px-3 border-r border-slate-800 text-center w-44">
                      <span className="inline-flex items-center space-x-1">
                        <span>Method</span>
                        <Edit3 className="w-3 h-3 text-emerald-400" />
                      </span>
                    </th>
                    <th className="py-3 px-3 border-r border-slate-800">Collected By</th>
                    <th className="py-3 px-3 text-center w-20">Print</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 text-xs text-slate-200">
                  {loading ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        <RefreshCw className="w-6 h-6 animate-spin text-emerald-400 mx-auto mb-2" />
                        <span className="font-bold">Loading collection details...</span>
                      </td>
                    </tr>
                  ) : paginatedDetails.length === 0 ? (
                    <tr>
                      <td colSpan={9} className="py-12 text-center text-slate-400">
                        <Receipt className="w-10 h-10 text-slate-600 mx-auto mb-2" />
                        <p className="font-bold text-white text-sm">No collection details found</p>
                        <p className="text-xs text-slate-500 mt-1">
                          {records.length === 0
                            ? 'Click "Fetch Live from EasyEBilling" above to sync records for this date range.'
                            : 'Adjust your Collected By, Method, or Search filters.'}
                        </p>
                      </td>
                    </tr>
                  ) : (
                    paginatedDetails.map((row, idx) => {
                      const sl =
                        perPage === 'ALL'
                          ? idx + 1
                          : (Math.min(currentPage, totalPages) - 1) * perPage + idx + 1;
                      const currentMethod = row.method || 'CASH';
                      const isCustomEditing = customEditRowId === row.id;
                      const hasPreset = detailMethodOptions.some(
                        (opt) => opt.toLowerCase() === currentMethod.toLowerCase()
                      );

                      return (
                        <tr key={row.id} className="hover:bg-slate-800/40 transition-colors">
                          <td className="py-2.5 px-3 text-center border-r border-slate-800 text-slate-500 font-mono text-[11px]">
                            {sl}
                          </td>
                          <td className="py-2.5 px-3 border-r border-slate-800 font-bold text-indigo-300 font-mono whitespace-nowrap">
                            {row.customer_id}
                          </td>
                          <td className="py-2.5 px-3 border-r border-slate-800 text-slate-300 whitespace-nowrap font-mono text-[11px]">
                            {row.collected_date_label || row.collection_date || '—'}
                          </td>
                          <td className="py-2.5 px-3 border-r border-slate-800 font-semibold text-white">
                            {row.customer_name || '—'}
                          </td>
                          <td
                            className="py-2.5 px-3 border-r border-slate-800 text-slate-300 text-[11px] max-w-[280px]"
                            title={row.address || ''}
                          >
                            <div className="line-clamp-2">{row.address || '—'}</div>
                          </td>
                          <td className="py-2.5 px-3 border-r border-slate-800 text-right font-black text-emerald-400 font-mono whitespace-nowrap">
                            ৳ {fmtNum(row.amount)}
                          </td>
                          <td className="py-2 px-3 border-r border-slate-800 text-center">
                            {isCustomEditing ? (
                              <div className="flex items-center space-x-1">
                                <input
                                  type="text"
                                  value={customMethodInput}
                                  onChange={(e) => setCustomMethodInput(e.target.value)}
                                  onKeyDown={(e) => {
                                    if (e.key === 'Enter') {
                                      e.preventDefault();
                                      handleMethodUpdate(row, customMethodInput);
                                    } else if (e.key === 'Escape') {
                                      setCustomEditRowId(null);
                                    }
                                  }}
                                  placeholder="Method..."
                                  autoFocus
                                  className="w-24 py-1 px-2 bg-slate-950 border border-emerald-500 rounded-lg text-[11px] font-bold text-white focus:outline-none"
                                />
                                <button
                                  type="button"
                                  onClick={() => handleMethodUpdate(row, customMethodInput)}
                                  className="p-1 bg-emerald-500 text-slate-950 rounded-md hover:bg-emerald-400 cursor-pointer"
                                  title="Save Method"
                                >
                                  <Check className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => setCustomEditRowId(null)}
                                  className="p-1 bg-slate-800 text-slate-300 rounded-md hover:bg-slate-700 cursor-pointer"
                                  title="Cancel"
                                >
                                  <X className="w-3 h-3" />
                                </button>
                              </div>
                            ) : (
                              <div className="inline-flex items-center space-x-1.5">
                                <select
                                  value={currentMethod}
                                  disabled={savingRowId === row.id}
                                  onChange={(e) => {
                                    const val = e.target.value;
                                    if (val === '__CUSTOM__') {
                                      setCustomEditRowId(row.id);
                                      setCustomMethodInput('');
                                    } else {
                                      handleMethodUpdate(row, val);
                                    }
                                  }}
                                  className={`py-1 px-2 rounded-lg text-[11px] font-extrabold border cursor-pointer focus:outline-none transition ${getMethodStyle(
                                    currentMethod
                                  )}`}
                                >
                                  {!hasPreset && (
                                    <option value={currentMethod} className="bg-slate-900 text-white">
                                      {currentMethod}
                                    </option>
                                  )}
                                  {detailMethodOptions.map((opt) => (
                                    <option key={opt} value={opt} className="bg-slate-900 text-white">
                                      {opt}
                                    </option>
                                  ))}
                                  <option value="__CUSTOM__" className="bg-slate-900 text-amber-300">
                                    + Custom...
                                  </option>
                                </select>
                                {savingRowId === row.id && (
                                  <RefreshCw className="w-3 h-3 animate-spin text-emerald-400" />
                                )}
                              </div>
                            )}
                          </td>
                          <td className="py-2.5 px-3 border-r border-slate-800 text-slate-200 font-semibold whitespace-nowrap">
                            {row.collector_name ? (
                              <div>
                                <span className="text-white font-bold">{row.collector_name}</span>
                                <span className="block text-[10px] text-slate-400 font-normal">
                                  {row.collected_by}
                                </span>
                              </div>
                            ) : (
                              row.collected_by
                            )}
                          </td>
                          <td className="py-2.5 px-3 text-center">
                            {row.easyebilling_id && !row.easyebilling_id.startsWith('eb_') ? (
                              <a
                                href={`https://catv.easyebilling.com/collection/${row.easyebilling_id}`}
                                target="_blank"
                                rel="noreferrer"
                                className="inline-flex items-center space-x-1 px-2 py-1 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 hover:text-white border border-slate-700 text-[11px] font-bold transition"
                                title="Open receipt on EasyEBilling"
                              >
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            ) : (
                              <span className="text-slate-600">—</span>
                            )}
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
                {filteredDetails.length > 0 && (
                  <tfoot>
                    <tr className="bg-slate-950 font-black border-t-2 border-slate-700 text-white text-xs">
                      <td colSpan={5} className="py-3 px-3 text-right border-r border-slate-800 text-slate-300 uppercase tracking-wider">
                        Total Collection ({filteredDetails.length} Entries):
                      </td>
                      <td className="py-3 px-3 text-right border-r border-slate-800 text-emerald-400 text-sm font-mono">
                        ৳ {fmtNum(filteredDetailsTotal)}
                      </td>
                      <td colSpan={3} className="py-3 px-3 text-slate-400 font-medium">
                        {selectedCollector === 'ALL' ? 'All Collectors' : selectedCollector}
                      </td>
                    </tr>
                  </tfoot>
                )}
              </table>
            </div>

            {/* Pagination */}
            {perPage !== 'ALL' && totalPages > 1 && (
              <div className="p-4 border-t border-slate-800 flex items-center justify-between text-xs text-slate-400">
                <div>
                  Showing {paginatedDetails.length} of {filteredDetails.length} entries
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    disabled={currentPage === 1}
                    className="py-1.5 px-3 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg font-bold text-white transition disabled:opacity-40 flex items-center space-x-1 cursor-pointer"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span>Prev</span>
                  </button>
                  <span className="font-bold text-white px-2">
                    Page {Math.min(currentPage, totalPages)} of {totalPages}
                  </span>
                  <button
                    type="button"
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    disabled={currentPage >= totalPages}
                    className="py-1.5 px-3 bg-slate-900 hover:bg-slate-800 border border-slate-700 rounded-lg font-bold text-white transition disabled:opacity-40 flex items-center space-x-1 cursor-pointer"
                  >
                    <span>Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
      {/* ========================================================= */}
      {/* 5. COLLECTOR RECEIVE / HISAB MODAL */}
      {/* ========================================================= */}
      {receiveModalRow && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 backdrop-blur-sm p-4 animate-fade-in">
          <div className="glass-card w-full max-w-lg rounded-2xl border border-slate-700 shadow-2xl overflow-hidden bg-slate-900">
            <div className="p-5 border-b border-slate-800 flex items-center justify-between">
              <div className="flex items-center space-x-3">
                <div className="p-2.5 rounded-xl bg-emerald-500/15 text-emerald-400 border border-emerald-500/30">
                  <Calculator className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="text-base font-black text-white">Collector Receive & Method Breakdown</h3>
                  <p className="text-xs text-slate-400">
                    {receiveModalRow.collector_name
                      ? `${receiveModalRow.collector_name} (${receiveModalRow.collected_by})`
                      : receiveModalRow.collected_by}{' '}
                    • {fromDate === toDate ? fromDate : `${fromDate} to ${toDate}`}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setReceiveModalRow(null)}
                className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSaveReceive} className="p-5 space-y-5">
              {/* Breakdown Box: Cash vs Other Methods */}
              <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-4 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-slate-300 font-bold">
                    CASH Collection ({receiveModalRow.cash_count} receipts)
                  </span>
                  <span className="font-mono font-black text-emerald-400 text-sm">
                    {fmtNum(receiveModalRow.cash_amount)}
                  </span>
                </div>

                <div className="border-t border-slate-800 pt-2.5 space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-slate-300 font-bold">
                      Other Methods ({receiveModalRow.other_count} receipts)
                    </span>
                    <span className="font-mono font-black text-amber-300 text-sm">
                      {fmtNum(receiveModalRow.other_amount)}
                    </span>
                  </div>
                  {(receiveModalRow.methods || []).filter(
                    (m) => (m.method || '').toUpperCase() !== 'CASH'
                  ).length > 0 ? (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(receiveModalRow.methods || [])
                        .filter((m) => (m.method || '').toUpperCase() !== 'CASH')
                        .map((m) => (
                          <span
                            key={m.method}
                            className={`px-2 py-0.5 rounded-md text-[11px] font-bold border ${getMethodStyle(
                              m.method
                            )}`}
                          >
                            {m.method} ({m.count}): {fmtNum(m.amount)}
                          </span>
                        ))}
                    </div>
                  ) : (
                    <p className="text-[11px] text-slate-500 italic">No non-cash collections</p>
                  )}
                </div>

                <div className="border-t border-slate-800 pt-2.5 flex items-center justify-between text-xs">
                  <span className="text-white font-black uppercase tracking-wide">
                    Total Collection (Cash + Other)
                  </span>
                  <span className="font-mono font-black text-white text-base">
                    {fmtNum(receiveModalRow.total_amount)}
                  </span>
                </div>
              </div>

              {/* Received Cash Input */}
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-300">
                    Received Cash Amount
                  </label>
                  <button
                    type="button"
                    onClick={() => setReceiveCashInput(String(receiveModalRow.cash_amount ?? 0))}
                    className="text-[11px] font-bold text-emerald-400 hover:underline cursor-pointer"
                  >
                    Fill Full Cash ({fmtNum(receiveModalRow.cash_amount)})
                  </button>
                </div>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={receiveCashInput}
                  onChange={(e) => setReceiveCashInput(e.target.value)}
                  className="w-full py-2.5 px-3.5 bg-slate-950 border border-slate-700 focus:border-emerald-500 rounded-xl text-sm font-black font-mono text-white focus:outline-none"
                  required
                />

                {/* Live Difference Indicator */}
                {(() => {
                  const entered = Number(receiveCashInput) || 0;
                  const diff = entered - (Number(receiveModalRow.cash_amount) || 0);
                  if (Math.abs(diff) < 0.01) {
                    return (
                      <div className="text-[11px] font-bold text-emerald-400 flex items-center space-x-1.5">
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        <span>Exact Cash Match (Difference: 0.00)</span>
                      </div>
                    );
                  }
                  if (diff < 0) {
                    return (
                      <div className="text-[11px] font-bold text-rose-400 flex items-center space-x-1.5">
                        <AlertTriangle className="w-3.5 h-3.5" />
                        <span>Cash Short / Due: {fmtNum(Math.abs(diff))}</span>
                      </div>
                    );
                  }
                  return (
                    <div className="text-[11px] font-bold text-amber-300 flex items-center space-x-1.5">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      <span>Extra Cash Received: +{fmtNum(diff)}</span>
                    </div>
                  );
                })()}
              </div>

              {/* Other Methods Verified + Note */}
              <div className="space-y-3">
                {receiveModalRow.other_amount > 0 && (
                  <label className="flex items-center space-x-2 text-xs text-slate-300 font-semibold cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={receiveOtherVerified}
                      onChange={(e) => setReceiveOtherVerified(e.target.checked)}
                      className="rounded border-slate-600 bg-slate-900 text-emerald-500 focus:ring-emerald-500"
                    />
                    <span>Other methods ({fmtNum(receiveModalRow.other_amount)}) verified</span>
                  </label>
                )}

                <div>
                  <label className="block text-xs font-bold text-slate-300 mb-1">
                    Note / Remarks (Optional)
                  </label>
                  <input
                    type="text"
                    value={receiveNote}
                    onChange={(e) => setReceiveNote(e.target.value)}
                    placeholder="e.g. Cash handed over at office"
                    className="w-full py-2 px-3 bg-slate-950 border border-slate-700 focus:border-emerald-500 rounded-xl text-xs text-white placeholder:text-slate-500 focus:outline-none"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-slate-800">
                <div>
                  {receiveModalRow.receive_record?.id && (
                    <button
                      type="button"
                      disabled={savingReceive}
                      onClick={() => handleDeleteReceive(receiveModalRow.receive_record.id)}
                      className="py-2 px-3 bg-rose-500/10 hover:bg-rose-500/20 text-rose-300 border border-rose-500/30 rounded-xl text-xs font-bold inline-flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Reset</span>
                    </button>
                  )}
                </div>
                <div className="flex items-center space-x-2">
                  <button
                    type="button"
                    onClick={() => setReceiveModalRow(null)}
                    className="py-2 px-4 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-xl text-xs font-bold cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={savingReceive}
                    className="py-2 px-4 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-slate-950 font-black rounded-xl text-xs inline-flex items-center space-x-1.5 shadow-lg shadow-emerald-500/20 cursor-pointer disabled:opacity-50"
                  >
                    {savingReceive ? (
                      <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    ) : (
                      <Check className="w-3.5 h-3.5" />
                    )}
                    <span>{savingReceive ? 'Saving...' : 'Save Receive'}</span>
                  </button>
                </div>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
