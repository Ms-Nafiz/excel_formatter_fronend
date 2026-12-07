import React, { useState, useEffect, useMemo } from 'react';
import * as XLSX from 'xlsx';
import api from '../services/api';
import {
  TrendingDown,
  TrendingUp,
  Users,
  UserMinus,
  Calendar,
  RefreshCw,
  Search,
  Filter,
  Download,
  Printer,
  MapPin,
  Building2,
  Tv,
  CheckCircle2,
  AlertCircle,
  ChevronRight,
  ArrowRight,
  Layers,
  Sparkles,
  Clock,
  RotateCcw,
  Shield,
  Zap,
  DollarSign
} from 'lucide-react';

// In-memory cache for fast zero-latency switches
const dropReportCache = {};

// Helper to parse "Month Year" into comparable timestamp
const parseMonthYearToTimestamp = (monthStr) => {
  if (!monthStr || typeof monthStr !== 'string') return 0;
  const cleaned = monthStr.trim().replace(/-/g, ' ');
  const t1 = Date.parse(`1 ${cleaned}`);
  if (!isNaN(t1)) return t1;
  const t2 = Date.parse(cleaned);
  return !isNaN(t2) ? t2 : 0;
};

const compareMonthsAsc = (m1, m2) => {
  return parseMonthYearToTimestamp(m1) - parseMonthYearToTimestamp(m2);
};

export default function CustomerDropReportView({ refreshTrigger, defaultMonth }) {
  const [loading, setLoading] = useState(false);
  const [availableMonths, setAvailableMonths] = useState([]);
  const [activeDataMonths, setActiveDataMonths] = useState([]);
  const [baseMonth, setBaseMonth] = useState('');
  const [compareMonth, setCompareMonth] = useState('');
  const [reportData, setReportData] = useState(null);
  const [error, setError] = useState(null);

  // Sub-tabs: 'collector' | 'area' | 'customers'
  const [activeSubTab, setActiveSubTab] = useState('collector');

  // Filters within sub-views
  const [collectorSearch, setCollectorSearch] = useState('');
  const [collectorOnlyDecreased, setCollectorOnlyDecreased] = useState(false);

  const [areaSearch, setAreaSearch] = useState('');
  const [areaOnlyDecreased, setAreaOnlyDecreased] = useState(false);

  // Dropped Customers Table Filters
  const [customerSearch, setCustomerSearch] = useState('');
  const [selectedCollectorFilter, setSelectedCollectorFilter] = useState('ALL');
  const [selectedAreaFilter, setSelectedAreaFilter] = useState('ALL');
  const [selectedTypeFilter, setSelectedTypeFilter] = useState('ALL');
  const [customerPage, setCustomerPage] = useState(1);
  const [customerPageSize, setCustomerPageSize] = useState(25);

  // Active Quick Filter tag
  const [activeQuickFilter, setActiveQuickFilter] = useState('1m');

  // 1. Fetch available target months list
  const fetchMonths = async () => {
    try {
      const res = await api.get('/excel/target-months');
      const availMonths = res.data?.months || [];
      const activeMonths = res.data?.active_data_months || [];
      setAvailableMonths(availMonths);
      setActiveDataMonths(activeMonths);

      // Chronologically sorted months with data
      const sortedActive = [...activeMonths].sort(compareMonthsAsc);

      if (!baseMonth || !compareMonth) {
        if (sortedActive.length >= 2) {
          const latest = sortedActive[sortedActive.length - 1];
          const prev = sortedActive[sortedActive.length - 2];
          setBaseMonth(prev);
          setCompareMonth(latest);
          setActiveQuickFilter('1m');
        } else if (sortedActive.length === 1) {
          setBaseMonth(sortedActive[0]);
          setCompareMonth(sortedActive[0]);
        } else if (availMonths.length >= 2) {
          setBaseMonth(availMonths[1]);
          setCompareMonth(availMonths[0]);
        }
      }
    } catch (err) {
      console.error('Failed to load target months for drop report:', err);
    }
  };

  useEffect(() => {
    fetchMonths();
  }, [refreshTrigger]);

  // 2. Fetch Customer Decrease Report
  const loadReport = async (fromM, toM, forceRefresh = false) => {
    const fMonth = fromM || baseMonth;
    const tMonth = toM || compareMonth;

    if (!fMonth || !tMonth) return;

    // Ensure chronological order
    let actualBase = fMonth;
    let actualCompare = tMonth;
    if (compareMonthsAsc(actualBase, actualCompare) > 0) {
      actualBase = tMonth;
      actualCompare = fMonth;
      setBaseMonth(actualBase);
      setCompareMonth(actualCompare);
    }

    const cacheKey = `${actualBase}___${actualCompare}`;
    if (!forceRefresh && dropReportCache[cacheKey]) {
      setReportData(dropReportCache[cacheKey]);
      setLoading(false);
      setError(null);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const res = await api.get('/excel/target-decrease-report', {
        params: {
          base_month: actualBase,
          compare_month: actualCompare,
        },
      });

      const data = res.data?.data || null;
      dropReportCache[cacheKey] = data;
      setReportData(data);
    } catch (err) {
      console.error('Failed to fetch target decrease report:', err);
      setError(err.response?.data?.message || 'Failed to fetch customer decrease report.');
      setReportData(null);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (baseMonth && compareMonth) {
      loadReport(baseMonth, compareMonth, false);
    }
  }, [baseMonth, compareMonth]);

  useEffect(() => {
    if (refreshTrigger > 0) {
      Object.keys(dropReportCache).forEach((k) => delete dropReportCache[k]);
      if (baseMonth && compareMonth) {
        loadReport(baseMonth, compareMonth, true);
      }
    }
  }, [refreshTrigger]);

  // Handle Quick Filter selection
  const handleQuickFilter = (type) => {
    setActiveQuickFilter(type);
    const sorted = [...(activeDataMonths.length > 0 ? activeDataMonths : availableMonths)].sort(compareMonthsAsc);
    if (sorted.length === 0) return;

    const latest = sorted[sorted.length - 1];
    setCompareMonth(latest);

    if (type === '1m') {
      // Previous 1 Month
      if (sorted.length >= 2) {
        setBaseMonth(sorted[sorted.length - 2]);
      } else {
        setBaseMonth(latest);
      }
    } else if (type === '3m') {
      // Last 3 Months
      const targetIdx = Math.max(0, sorted.length - 4);
      setBaseMonth(sorted[targetIdx]);
    } else if (type === '6m') {
      // Last 6 Months
      const targetIdx = Math.max(0, sorted.length - 7);
      setBaseMonth(sorted[targetIdx]);
    } else if (type === '1y') {
      // Last 1 Year (12 months)
      const targetIdx = Math.max(0, sorted.length - 13);
      setBaseMonth(sorted[targetIdx]);
    } else if (type === 'all') {
      // All Time
      setBaseMonth(sorted[0]);
    }
  };

  const handleBaseChange = (newBase) => {
    setActiveQuickFilter('custom');
    setBaseMonth(newBase);
  };

  const handleCompareChange = (newCompare) => {
    setActiveQuickFilter('custom');
    setCompareMonth(newCompare);
  };

  // Safe formatting helpers
  const formatCurrency = (val) => {
    const num = Number(val) || 0;
    return num.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 2 });
  };

  const formatDiff = (num, isCurrency = false) => {
    const val = Number(num) || 0;
    const formatted = isCurrency ? formatCurrency(Math.abs(val)) + ' ৳' : Math.abs(val);
    if (val < 0) {
      return (
        <span className="inline-flex items-center space-x-1 text-rose-400 font-bold">
          <TrendingDown className="w-3.5 h-3.5" />
          <span>-{formatted}</span>
        </span>
      );
    } else if (val > 0) {
      return (
        <span className="inline-flex items-center space-x-1 text-emerald-400 font-bold">
          <TrendingUp className="w-3.5 h-3.5" />
          <span>+{formatted}</span>
        </span>
      );
    }
    return <span className="text-slate-400 font-medium">0</span>;
  };

  // Filtered Collectors
  const filteredCollectors = useMemo(() => {
    if (!reportData?.collector_stats) return [];
    return reportData.collector_stats.filter((c) => {
      if (collectorOnlyDecreased && !c.is_decreased) return false;
      if (collectorSearch.trim()) {
        const query = collectorSearch.toLowerCase();
        return c.collector_name.toLowerCase().includes(query);
      }
      return true;
    });
  }, [reportData, collectorOnlyDecreased, collectorSearch]);

  // Filtered Areas
  const filteredAreas = useMemo(() => {
    if (!reportData?.area_stats) return [];
    return reportData.area_stats.filter((a) => {
      if (areaOnlyDecreased && !a.is_decreased) return false;
      if (areaSearch.trim()) {
        const query = areaSearch.toLowerCase();
        return a.area_name.toLowerCase().includes(query);
      }
      return true;
    });
  }, [reportData, areaOnlyDecreased, areaSearch]);

  // Filtered Dropped Customers
  const filteredDroppedCustomers = useMemo(() => {
    if (!reportData?.dropped_customers) return [];
    return reportData.dropped_customers.filter((c) => {
      if (selectedCollectorFilter !== 'ALL' && c.collector_name !== selectedCollectorFilter) {
        return false;
      }
      if (selectedAreaFilter !== 'ALL' && c.area_name !== selectedAreaFilter) {
        return false;
      }
      if (selectedTypeFilter !== 'ALL') {
        const isDigital = c.customer_type?.toLowerCase().includes('digital');
        if (selectedTypeFilter === 'Digital' && !isDigital) return false;
        if (selectedTypeFilter === 'Analog' && isDigital) return false;
      }
      if (customerSearch.trim()) {
        const q = customerSearch.toLowerCase();
        const matchId = String(c.customer_id || '').toLowerCase().includes(q);
        const matchName = String(c.full_name || '').toLowerCase().includes(q);
        const matchAddr = String(c.add_combined || '').toLowerCase().includes(q);
        const matchBldg = String(c.building_name || '').toLowerCase().includes(q);
        return matchId || matchName || matchAddr || matchBldg;
      }
      return true;
    });
  }, [reportData, selectedCollectorFilter, selectedAreaFilter, selectedTypeFilter, customerSearch]);

  // Paginated Dropped Customers
  const paginatedCustomers = useMemo(() => {
    const start = (customerPage - 1) * customerPageSize;
    return filteredDroppedCustomers.slice(start, start + customerPageSize);
  }, [filteredDroppedCustomers, customerPage, customerPageSize]);

  const totalCustomerPages = Math.ceil(filteredDroppedCustomers.length / customerPageSize) || 1;

  // Jump from collector or area to dropped customers
  const handleInspectCollectorCustomers = (collectorName) => {
    setSelectedCollectorFilter(collectorName);
    setSelectedAreaFilter('ALL');
    setActiveSubTab('customers');
    setCustomerPage(1);
  };

  const handleInspectAreaCustomers = (areaName) => {
    setSelectedAreaFilter(areaName);
    setSelectedCollectorFilter('ALL');
    setActiveSubTab('customers');
    setCustomerPage(1);
  };

  // Export full Excel workbook
  const handleExportExcel = () => {
    if (!reportData) return;

    try {
      const wb = XLSX.utils.book_new();

      // Sheet 1: Collector Wise Decrease
      const colRows = [
        ['CCL - Monthly Collector Decrease Report'],
        [`Base Month: ${baseMonth} | Compare Month: ${compareMonth}`],
        [],
        [
          'Collector Name',
          `Base Cust (${baseMonth})`,
          `Compare Cust (${compareMonth})`,
          'Cust Diff (Komce)',
          `Base Rent (৳)`,
          `Compare Rent (৳)`,
          'Rent Diff (৳)',
          `Base Target (৳)`,
          `Compare Target (৳)`,
          'Target Diff (৳)',
          'Dropped Cust Count',
          'Lost Rent (৳)',
          'Lost Target (৳)'
        ]
      ];

      (reportData.collector_stats || []).forEach((c) => {
        colRows.push([
          c.collector_name,
          c.base_customer_count,
          c.compare_customer_count,
          c.customer_diff,
          c.base_rent,
          c.compare_rent,
          c.rent_diff,
          c.base_target,
          c.compare_target,
          c.target_diff,
          c.dropped_count,
          c.lost_rent,
          c.lost_target
        ]);
      });

      // Collector Grand Total
      const s = reportData.summary || {};
      colRows.push([
        'Grand Total',
        s.base_total_customers,
        s.compare_total_customers,
        s.total_customer_diff,
        s.base_total_rent,
        s.compare_total_rent,
        s.total_rent_diff,
        s.base_total_target,
        s.compare_total_target,
        s.total_target_diff,
        s.total_dropped_count,
        s.total_lost_rent,
        s.total_lost_target
      ]);

      const wsCol = XLSX.utils.aoa_to_sheet(colRows);
      XLSX.utils.book_append_sheet(wb, wsCol, 'Collector_Decrease');

      // Sheet 2: Area Wise Decrease
      const areaRows = [
        ['CCL - Monthly Area Decrease Report'],
        [`Base Month: ${baseMonth} | Compare Month: ${compareMonth}`],
        [],
        [
          'Area Name',
          `Base Cust (${baseMonth})`,
          `Compare Cust (${compareMonth})`,
          'Cust Diff (Komce)',
          `Base Rent (৳)`,
          `Compare Rent (৳)`,
          'Rent Diff (৳)',
          `Base Target (৳)`,
          `Compare Target (৳)`,
          'Target Diff (৳)',
          'Dropped Cust Count',
          'Lost Rent (৳)',
          'Lost Target (৳)'
        ]
      ];

      (reportData.area_stats || []).forEach((a) => {
        areaRows.push([
          a.area_name,
          a.base_customer_count,
          a.compare_customer_count,
          a.customer_diff,
          a.base_rent,
          a.compare_rent,
          a.rent_diff,
          a.base_target,
          a.compare_target,
          a.target_diff,
          a.dropped_count,
          a.lost_rent,
          a.lost_target
        ]);
      });

      areaRows.push([
        'Grand Total',
        s.base_total_customers,
        s.compare_total_customers,
        s.total_customer_diff,
        s.base_total_rent,
        s.compare_total_rent,
        s.total_rent_diff,
        s.base_total_target,
        s.compare_total_target,
        s.total_target_diff,
        s.total_dropped_count,
        s.total_lost_rent,
        s.total_lost_target
      ]);

      const wsArea = XLSX.utils.aoa_to_sheet(areaRows);
      XLSX.utils.book_append_sheet(wb, wsArea, 'Area_Decrease');

      // Sheet 3: Dropped Customers Detail
      const custRows = [
        ['CCL - Disconnected / Dropped Customers List'],
        [`Comparing ${baseMonth} vs ${compareMonth} | Total Dropped: ${reportData.dropped_customers?.length || 0}`],
        [],
        [
          'SL',
          'Customer ID',
          'Customer Name',
          'Collector Name',
          'Area Name',
          'Building / Address',
          'Type',
          'Category',
          'Monthly Rent (৳)',
          'Target (৳)'
        ]
      ];

      (reportData.dropped_customers || []).forEach((dc, idx) => {
        custRows.push([
          idx + 1,
          dc.customer_id,
          dc.full_name,
          dc.collector_name,
          dc.area_name,
          dc.add_combined || dc.building_name || '',
          dc.customer_type,
          dc.category,
          dc.monthly_rent,
          dc.target || dc.monthly_rent
        ]);
      });

      const wsCust = XLSX.utils.aoa_to_sheet(custRows);
      XLSX.utils.book_append_sheet(wb, wsCust, 'Dropped_Customers');

      const fileName = `Customer_Decrease_Report_${baseMonth.replace(/\s+/g, '_')}_vs_${compareMonth.replace(/\s+/g, '_')}.xlsx`;
      XLSX.writeFile(wb, fileName);
    } catch (err) {
      console.error('Failed to export excel:', err);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const summary = reportData?.summary || {};

  return (
    <div className="space-y-6">
      {/* Print Styles */}
      <style>{`
        @media print {
          aside, nav, header, footer, .no-print, .no-print * {
            display: none !important;
          }
          #printable-drop-report,
          #printable-drop-report * {
            visibility: visible !important;
          }
          #printable-drop-report {
            display: block !important;
            position: static !important;
            width: 100% !important;
            background: #ffffff !important;
            color: #000000 !important;
            padding: 10px !important;
          }
          #printable-drop-report table {
            width: 100% !important;
            border-collapse: collapse !important;
            border: 1px solid #333333 !important;
          }
          #printable-drop-report th, #printable-drop-report td {
            border: 1px solid #666666 !important;
            padding: 5px 8px !important;
            color: #000000 !important;
          }
        }
      `}</style>

      {/* Top Controls Card: Quick Filters & Month Selectors */}
      <div className="glass-card p-5 rounded-2xl border border-slate-800 space-y-4 no-print shadow-xl">
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          {/* Quick Filters Pill Bar */}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold text-slate-300 flex items-center space-x-1 mr-1">
              <Zap className="w-3.5 h-3.5 text-amber-400" />
              <span>Quick Filter:</span>
            </span>

            <button
              onClick={() => handleQuickFilter('1m')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1 cursor-pointer border ${
                activeQuickFilter === '1m'
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span>Previous Month (১ মাস)</span>
            </button>

            <button
              onClick={() => handleQuickFilter('3m')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1 cursor-pointer border ${
                activeQuickFilter === '3m'
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span>Last 3 Months (গত ৩ মাস)</span>
            </button>

            <button
              onClick={() => handleQuickFilter('6m')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1 cursor-pointer border ${
                activeQuickFilter === '6m'
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span>Last 6 Months (গত ৬ মাস)</span>
            </button>

            <button
              onClick={() => handleQuickFilter('1y')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1 cursor-pointer border ${
                activeQuickFilter === '1y'
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span>Last 1 Year (গত ১ বছর)</span>
            </button>

            <button
              onClick={() => handleQuickFilter('all')}
              className={`px-3 py-1.5 rounded-xl text-xs font-bold transition flex items-center space-x-1 cursor-pointer border ${
                activeQuickFilter === 'all'
                  ? 'bg-amber-500 text-slate-950 border-amber-400 shadow-md shadow-amber-500/20'
                  : 'bg-slate-900 text-slate-300 border-slate-800 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <span>All Time (সর্বমোট)</span>
            </button>
          </div>

          {/* Action Buttons: Refresh, Export, Print */}
          <div className="flex items-center space-x-2 shrink-0">
            <button
              onClick={() => loadReport(baseMonth, compareMonth, true)}
              disabled={loading}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-900 text-slate-300 hover:text-white border border-slate-700 hover:border-slate-600 transition flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
              title="Force recalculate and refresh data"
            >
              <RefreshCw className={`w-3.5 h-3.5 text-amber-400 ${loading ? 'animate-spin' : ''}`} />
              <span>{loading ? 'Calculating...' : 'Refresh'}</span>
            </button>

            <button
              onClick={handleExportExcel}
              disabled={!reportData || loading}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-lg shadow-emerald-600/20 transition flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
              title="Download full multi-sheet report as Excel .xlsx"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export Excel</span>
            </button>

            <button
              onClick={handlePrint}
              disabled={!reportData || loading}
              className="px-3.5 py-2 rounded-xl text-xs font-bold bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition flex items-center space-x-1.5 cursor-pointer disabled:opacity-50"
              title="Print current report"
            >
              <Printer className="w-3.5 h-3.5" />
              <span>Print</span>
            </button>
          </div>
        </div>

        {/* Custom Month Selectors Bar */}
        <div className="pt-3 border-t border-slate-800/80 flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-3">
            {/* From Month */}
            <div className="flex items-center space-x-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5">
              <Calendar className="w-3.5 h-3.5 text-amber-400 shrink-0" />
              <span className="text-xs font-medium text-slate-400">From (ভিত্তি মাস):</span>
              <select
                value={baseMonth}
                onChange={(e) => handleBaseChange(e.target.value)}
                className="bg-transparent text-xs font-bold text-amber-300 focus:outline-none cursor-pointer"
              >
                {availableMonths.map((m, idx) => {
                  const hasData = activeDataMonths.includes(m);
                  return (
                    <option key={`base-${m}-${idx}`} value={m} className="bg-slate-950 text-white">
                      {m} {hasData ? '✓' : ''}
                    </option>
                  );
                })}
              </select>
            </div>

            <ArrowRight className="w-4 h-4 text-slate-500 shrink-0 hidden sm:block" />

            {/* To Month */}
            <div className="flex items-center space-x-2 bg-slate-950 border border-slate-800 rounded-xl px-3 py-1.5">
              <Calendar className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span className="text-xs font-medium text-slate-400">To (তুলনামূলক মাস):</span>
              <select
                value={compareMonth}
                onChange={(e) => handleCompareChange(e.target.value)}
                className="bg-transparent text-xs font-bold text-emerald-300 focus:outline-none cursor-pointer"
              >
                {availableMonths.map((m, idx) => {
                  const hasData = activeDataMonths.includes(m);
                  return (
                    <option key={`comp-${m}-${idx}`} value={m} className="bg-slate-950 text-white">
                      {m} {hasData ? '✓' : ''}
                    </option>
                  );
                })}
              </select>
            </div>
          </div>

          <div className="text-xs text-slate-400">
            Comparing <span className="font-bold text-amber-300">{baseMonth || '---'}</span> vs{' '}
            <span className="font-bold text-emerald-300">{compareMonth || '---'}</span>
          </div>
        </div>
      </div>

      {/* KPI Cards Row */}
      {reportData && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 no-print">
          {/* Card 1: Customer Net Change */}
          <div className="glass-card p-5 rounded-2xl border border-slate-800 relative overflow-hidden bg-gradient-to-br from-slate-900/80 to-slate-950">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Customers Change (কাস্টমার পরিবর্তন)
              </span>
              <div
                className={`p-2 rounded-xl ${
                  summary.total_customer_diff < 0
                    ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                }`}
              >
                {summary.total_customer_diff < 0 ? (
                  <TrendingDown className="w-4 h-4" />
                ) : (
                  <TrendingUp className="w-4 h-4" />
                )}
              </div>
            </div>
            <div className="flex items-baseline space-x-2">
              <span
                className={`text-2xl font-black ${
                  summary.total_customer_diff < 0 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {summary.total_customer_diff > 0 ? '+' : ''}
                {summary.total_customer_diff}
              </span>
              <span className="text-xs text-slate-400 font-medium">Net Subscribers</span>
            </div>
            <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
              <span>Base: <strong className="text-slate-200">{summary.base_total_customers}</strong></span>
              <span>➔</span>
              <span>Compare: <strong className="text-slate-200">{summary.compare_total_customers}</strong></span>
            </div>
          </div>

          {/* Card 2: Dropped Accounts (Lost Subscribers) */}
          <div className="glass-card p-5 rounded-2xl border border-rose-900/30 relative overflow-hidden bg-gradient-to-br from-rose-950/20 to-slate-950">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-rose-300 uppercase tracking-wider">
                Dropped Customers (সংযোগ বিচ্ছিন্ন)
              </span>
              <div className="p-2 rounded-xl bg-rose-500/10 text-rose-400 border border-rose-500/20">
                <UserMinus className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline space-x-2">
              <span className="text-2xl font-black text-rose-400">{summary.total_dropped_count}</span>
              <span className="text-xs text-slate-400 font-medium">Accounts Churned</span>
            </div>
            <div className="mt-2 pt-2 border-t border-rose-900/30 flex items-center justify-between text-[11px] text-rose-300/80">
              <span>Lost Rent: <strong>{formatCurrency(summary.total_lost_rent)} ৳</strong></span>
              <span>Lost Target: <strong>{formatCurrency(summary.total_lost_target)} ৳</strong></span>
            </div>
          </div>

          {/* Card 3: Monthly Rent Change */}
          <div className="glass-card p-5 rounded-2xl border border-slate-800 relative overflow-hidden bg-gradient-to-br from-slate-900/80 to-slate-950">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Monthly Rent Change (রেন্ট পরিবর্তন)
              </span>
              <div
                className={`p-2 rounded-xl ${
                  summary.total_rent_diff < 0
                    ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                }`}
              >
                <DollarSign className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline space-x-2">
              <span
                className={`text-2xl font-black ${
                  summary.total_rent_diff < 0 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {summary.total_rent_diff > 0 ? '+' : ''}
                {formatCurrency(summary.total_rent_diff)} ৳
              </span>
            </div>
            <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
              <span>Base: <strong className="text-slate-200">{formatCurrency(summary.base_total_rent)} ৳</strong></span>
              <span>➔</span>
              <span>Now: <strong className="text-slate-200">{formatCurrency(summary.compare_total_rent)} ৳</strong></span>
            </div>
          </div>

          {/* Card 4: Target Amount Change */}
          <div className="glass-card p-5 rounded-2xl border border-slate-800 relative overflow-hidden bg-gradient-to-br from-slate-900/80 to-slate-950">
            <div className="flex items-center justify-between mb-2">
              <span className="text-xs font-bold text-slate-400 uppercase tracking-wider">
                Target Amount Change (টার্গেট টাকা পরিবর্তন)
              </span>
              <div
                className={`p-2 rounded-xl ${
                  summary.total_target_diff < 0
                    ? 'bg-rose-500/10 text-rose-400 border border-rose-500/20'
                    : 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20'
                }`}
              >
                <TrendingDown className="w-4 h-4" />
              </div>
            </div>
            <div className="flex items-baseline space-x-2">
              <span
                className={`text-2xl font-black ${
                  summary.total_target_diff < 0 ? 'text-rose-400' : 'text-emerald-400'
                }`}
              >
                {summary.total_target_diff > 0 ? '+' : ''}
                {formatCurrency(summary.total_target_diff)} ৳
              </span>
            </div>
            <div className="mt-2 pt-2 border-t border-slate-800/80 flex items-center justify-between text-[11px] text-slate-400">
              <span>Base: <strong className="text-slate-200">{formatCurrency(summary.base_total_target)} ৳</strong></span>
              <span>➔</span>
              <span>Now: <strong className="text-slate-200">{formatCurrency(summary.compare_total_target)} ৳</strong></span>
            </div>
          </div>
        </div>
      )}

      {/* Main Sub-Views Selector Navigation */}
      <div className="glass-card p-2 rounded-2xl border border-slate-800 flex items-center justify-between gap-3 no-print">
        <div className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-950/80 rounded-xl border border-slate-800">
          <button
            onClick={() => setActiveSubTab('collector')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center space-x-2 cursor-pointer ${
              activeSubTab === 'collector'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <Users className="w-3.5 h-3.5" />
            <span>Collector Wise Decrease (কালেক্টর ভিত্তিক হ্রাস)</span>
            {reportData?.collector_stats && (
              <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-slate-900/60 font-semibold">
                {reportData.collector_stats.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveSubTab('area')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center space-x-2 cursor-pointer ${
              activeSubTab === 'area'
                ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>Area Wise Decrease (এরিয়া ভিত্তিক হ্রাস)</span>
            {reportData?.area_stats && (
              <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-slate-900/60 font-semibold">
                {reportData.area_stats.length}
              </span>
            )}
          </button>

          <button
            onClick={() => setActiveSubTab('customers')}
            className={`px-4 py-2 rounded-lg text-xs font-bold transition flex items-center space-x-2 cursor-pointer ${
              activeSubTab === 'customers'
                ? 'bg-rose-500 text-white shadow-md shadow-rose-500/20'
                : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
            }`}
          >
            <UserMinus className="w-3.5 h-3.5" />
            <span>Dropped Customers List (ড্রপ হওয়া কাস্টমার তালিকা)</span>
            {reportData?.dropped_customers && (
              <span className="ml-1 text-[10px] px-1.5 py-0.2 rounded-full bg-slate-900/60 font-semibold">
                {reportData.dropped_customers.length}
              </span>
            )}
          </button>
        </div>
      </div>

      {/* Loading & Error States */}
      {loading && (
        <div className="glass-card p-12 rounded-2xl border border-slate-800 text-center space-y-3">
          <RefreshCw className="w-8 h-8 text-amber-400 animate-spin mx-auto" />
          <h3 className="text-base font-bold text-white">Analyzing Customer & Target Decrease Data...</h3>
          <p className="text-xs text-slate-400">Comparing active billing records between {baseMonth} and {compareMonth}.</p>
        </div>
      )}

      {error && !loading && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center space-x-3">
          <AlertCircle className="w-5 h-5 shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Printable Report Wrapper */}
      <div id="printable-drop-report">
        {/* ========================================================= */}
        {/* SUB-VIEW 1: COLLECTOR WISE DECREASE TABLE */}
        {/* ========================================================= */}
        {!loading && activeSubTab === 'collector' && (
          <div className="glass-card p-5 rounded-2xl border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
              <div>
                <h3 className="text-base font-bold text-white flex items-center space-x-2">
                  <Users className="w-4 h-4 text-amber-400" />
                  <span>Collector Wise Customer & Revenue Loss Report</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Showing customer reduction, rent reduction, and target drop for each collector.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={collectorSearch}
                    onChange={(e) => setCollectorSearch(e.target.value)}
                    placeholder="Search collector..."
                    className="pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500 w-44"
                  />
                </div>

                <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={collectorOnlyDecreased}
                    onChange={(e) => setCollectorOnlyDecreased(e.target.checked)}
                    className="w-4 h-4 rounded text-amber-500 focus:ring-amber-500 bg-slate-950 border-slate-700 cursor-pointer accent-amber-500"
                  />
                  <span>Show Only Decreased (যাদের কমেছে)</span>
                </label>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-900/90 text-slate-300 font-bold border-b border-slate-800">
                    <th className="py-3 px-3">Collector Name</th>
                    <th className="py-3 px-3 text-right">Base Cust ({baseMonth})</th>
                    <th className="py-3 px-3 text-right">Now Cust ({compareMonth})</th>
                    <th className="py-3 px-3 text-right bg-rose-950/20 text-rose-300">Cust Komce (Diff)</th>
                    <th className="py-3 px-3 text-right">Base Rent (৳)</th>
                    <th className="py-3 px-3 text-right">Now Rent (৳)</th>
                    <th className="py-3 px-3 text-right bg-rose-950/20 text-rose-300">Rent Diff (৳)</th>
                    <th className="py-3 px-3 text-right">Base Target (৳)</th>
                    <th className="py-3 px-3 text-right">Now Target (৳)</th>
                    <th className="py-3 px-3 text-right bg-amber-950/30 text-amber-300 font-extrabold">Target Diff (৳)</th>
                    <th className="py-3 px-3 text-center bg-rose-950/30 text-rose-300 font-bold">Dropped Accounts</th>
                    <th className="py-3 px-3 text-right text-rose-300">Lost Target (৳)</th>
                    <th className="py-3 px-3 text-center no-print">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-medium">
                  {filteredCollectors.map((c, idx) => (
                    <tr
                      key={`collector-${c.collector_name}-${idx}`}
                      className="hover:bg-slate-800/40 transition group"
                    >
                      <td className="py-2.5 px-3 font-bold text-white flex items-center space-x-2">
                        <Users className="w-3.5 h-3.5 text-amber-400/80 shrink-0" />
                        <span>{c.collector_name}</span>
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-300">{c.base_customer_count}</td>
                      <td className="py-2.5 px-3 text-right text-slate-300">{c.compare_customer_count}</td>
                      <td className="py-2.5 px-3 text-right bg-rose-950/10">
                        {formatDiff(c.customer_diff)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-300">{formatCurrency(c.base_rent)}</td>
                      <td className="py-2.5 px-3 text-right text-slate-300">{formatCurrency(c.compare_rent)}</td>
                      <td className="py-2.5 px-3 text-right bg-rose-950/10">
                        {formatDiff(c.rent_diff, true)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-300">{formatCurrency(c.base_target)}</td>
                      <td className="py-2.5 px-3 text-right text-slate-300">{formatCurrency(c.compare_target)}</td>
                      <td className="py-2.5 px-3 text-right bg-amber-950/20 font-bold">
                        {formatDiff(c.target_diff, true)}
                      </td>
                      <td className="py-2.5 px-3 text-center bg-rose-950/20">
                        {c.dropped_count > 0 ? (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                            {c.dropped_count} Dropped
                          </span>
                        ) : (
                          <span className="text-slate-500">0</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right text-rose-300 font-bold">
                        {c.lost_target > 0 ? `${formatCurrency(c.lost_target)} ৳` : '0 ৳'}
                      </td>
                      <td className="py-2.5 px-3 text-center no-print">
                        {c.dropped_count > 0 && (
                          <button
                            onClick={() => handleInspectCollectorCustomers(c.collector_name)}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white transition flex items-center space-x-1 mx-auto cursor-pointer"
                            title={`Inspect ${c.dropped_count} dropped customers of ${c.collector_name}`}
                          >
                            <span>View ({c.dropped_count})</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}

                  {/* Collector Grand Total Row */}
                  <tr className="bg-slate-900/90 font-bold text-white border-t-2 border-slate-700">
                    <td className="py-3 px-3 uppercase tracking-wider text-amber-400">Grand Total</td>
                    <td className="py-3 px-3 text-right">{summary.base_total_customers}</td>
                    <td className="py-3 px-3 text-right">{summary.compare_total_customers}</td>
                    <td className="py-3 px-3 text-right bg-rose-950/30 font-black">
                      {formatDiff(summary.total_customer_diff)}
                    </td>
                    <td className="py-3 px-3 text-right">{formatCurrency(summary.base_total_rent)} ৳</td>
                    <td className="py-3 px-3 text-right">{formatCurrency(summary.compare_total_rent)} ৳</td>
                    <td className="py-3 px-3 text-right bg-rose-950/30 font-black">
                      {formatDiff(summary.total_rent_diff, true)}
                    </td>
                    <td className="py-3 px-3 text-right">{formatCurrency(summary.base_total_target)} ৳</td>
                    <td className="py-3 px-3 text-right">{formatCurrency(summary.compare_total_target)} ৳</td>
                    <td className="py-3 px-3 text-right bg-amber-950/40 text-amber-300 font-black">
                      {formatDiff(summary.total_target_diff, true)}
                    </td>
                    <td className="py-3 px-3 text-center bg-rose-950/40 text-rose-300 font-black">
                      {summary.total_dropped_count} Dropped
                    </td>
                    <td className="py-3 px-3 text-right text-rose-300 font-black">
                      {formatCurrency(summary.total_lost_target)} ৳
                    </td>
                    <td className="py-3 px-3 no-print"></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* SUB-VIEW 2: AREA WISE DECREASE TABLE */}
        {/* ========================================================= */}
        {!loading && activeSubTab === 'area' && (
          <div className="glass-card p-5 rounded-2xl border border-slate-800 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
              <div>
                <h3 className="text-base font-bold text-white flex items-center space-x-2">
                  <MapPin className="w-4 h-4 text-emerald-400" />
                  <span>Area Wise Customer & Revenue Loss Report</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Showing customer reduction, rent reduction, and target drop for each area.
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={areaSearch}
                    onChange={(e) => setAreaSearch(e.target.value)}
                    placeholder="Search area..."
                    className="pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-emerald-500 w-44"
                  />
                </div>

                <label className="flex items-center space-x-2 text-xs text-slate-300 cursor-pointer select-none">
                  <input
                    type="checkbox"
                    checked={areaOnlyDecreased}
                    onChange={(e) => setAreaOnlyDecreased(e.target.checked)}
                    className="w-4 h-4 rounded text-emerald-500 focus:ring-emerald-500 bg-slate-950 border-slate-700 cursor-pointer accent-emerald-500"
                  />
                  <span>Show Only Decreased (যাদের কমেছে)</span>
                </label>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-900/90 text-slate-300 font-bold border-b border-slate-800">
                    <th className="py-3 px-3">Area Name</th>
                    <th className="py-3 px-3 text-right">Base Cust ({baseMonth})</th>
                    <th className="py-3 px-3 text-right">Now Cust ({compareMonth})</th>
                    <th className="py-3 px-3 text-right bg-rose-950/20 text-rose-300">Cust Komce (Diff)</th>
                    <th className="py-3 px-3 text-right">Base Rent (৳)</th>
                    <th className="py-3 px-3 text-right">Now Rent (৳)</th>
                    <th className="py-3 px-3 text-right bg-rose-950/20 text-rose-300">Rent Diff (৳)</th>
                    <th className="py-3 px-3 text-right">Base Target (৳)</th>
                    <th className="py-3 px-3 text-right">Now Target (৳)</th>
                    <th className="py-3 px-3 text-right bg-amber-950/30 text-amber-300 font-extrabold">Target Diff (৳)</th>
                    <th className="py-3 px-3 text-center bg-rose-950/30 text-rose-300 font-bold">Dropped Accounts</th>
                    <th className="py-3 px-3 text-right text-rose-300">Lost Target (৳)</th>
                    <th className="py-3 px-3 text-center no-print">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-medium">
                  {filteredAreas.map((a, idx) => (
                    <tr
                      key={`area-${a.area_name}-${idx}`}
                      className="hover:bg-slate-800/40 transition group"
                    >
                      <td className="py-2.5 px-3 font-bold text-white flex items-center space-x-2">
                        <MapPin className="w-3.5 h-3.5 text-emerald-400/80 shrink-0" />
                        <span>{a.area_name}</span>
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-300">{a.base_customer_count}</td>
                      <td className="py-2.5 px-3 text-right text-slate-300">{a.compare_customer_count}</td>
                      <td className="py-2.5 px-3 text-right bg-rose-950/10">
                        {formatDiff(a.customer_diff)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-300">{formatCurrency(a.base_rent)}</td>
                      <td className="py-2.5 px-3 text-right text-slate-300">{formatCurrency(a.compare_rent)}</td>
                      <td className="py-2.5 px-3 text-right bg-rose-950/10">
                        {formatDiff(a.rent_diff, true)}
                      </td>
                      <td className="py-2.5 px-3 text-right text-slate-300">{formatCurrency(a.base_target)}</td>
                      <td className="py-2.5 px-3 text-right text-slate-300">{formatCurrency(a.compare_target)}</td>
                      <td className="py-2.5 px-3 text-right bg-amber-950/20 font-bold">
                        {formatDiff(a.target_diff, true)}
                      </td>
                      <td className="py-2.5 px-3 text-center bg-rose-950/20">
                        {a.dropped_count > 0 ? (
                          <span className="px-2 py-0.5 rounded-full text-[11px] font-bold bg-rose-500/20 text-rose-300 border border-rose-500/30">
                            {a.dropped_count} Dropped
                          </span>
                        ) : (
                          <span className="text-slate-500">0</span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-right text-rose-300 font-bold">
                        {a.lost_target > 0 ? `${formatCurrency(a.lost_target)} ৳` : '0 ৳'}
                      </td>
                      <td className="py-2.5 px-3 text-center no-print">
                        {a.dropped_count > 0 && (
                          <button
                            onClick={() => handleInspectAreaCustomers(a.area_name)}
                            className="px-2.5 py-1 rounded-lg text-[11px] font-bold bg-slate-800 hover:bg-rose-600 text-slate-300 hover:text-white transition flex items-center space-x-1 mx-auto cursor-pointer"
                            title={`Inspect ${a.dropped_count} dropped customers in ${a.area_name}`}
                          >
                            <span>View ({a.dropped_count})</span>
                            <ChevronRight className="w-3 h-3" />
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}

                  {/* Area Grand Total Row */}
                  <tr className="bg-slate-900/90 font-bold text-white border-t-2 border-slate-700">
                    <td className="py-3 px-3 uppercase tracking-wider text-emerald-400">Grand Total</td>
                    <td className="py-3 px-3 text-right">{summary.base_total_customers}</td>
                    <td className="py-3 px-3 text-right">{summary.compare_total_customers}</td>
                    <td className="py-3 px-3 text-right bg-rose-950/30 font-black">
                      {formatDiff(summary.total_customer_diff)}
                    </td>
                    <td className="py-3 px-3 text-right">{formatCurrency(summary.base_total_rent)} ৳</td>
                    <td className="py-3 px-3 text-right">{formatCurrency(summary.compare_total_rent)} ৳</td>
                    <td className="py-3 px-3 text-right bg-rose-950/30 font-black">
                      {formatDiff(summary.total_rent_diff, true)}
                    </td>
                    <td className="py-3 px-3 text-right">{formatCurrency(summary.base_total_target)} ৳</td>
                    <td className="py-3 px-3 text-right">{formatCurrency(summary.compare_total_target)} ৳</td>
                    <td className="py-3 px-3 text-right bg-amber-950/40 text-amber-300 font-black">
                      {formatDiff(summary.total_target_diff, true)}
                    </td>
                    <td className="py-3 px-3 text-center bg-rose-950/40 text-rose-300 font-black">
                      {summary.total_dropped_count} Dropped
                    </td>
                    <td className="py-3 px-3 text-right text-rose-300 font-black">
                      {formatCurrency(summary.total_lost_target)} ৳
                    </td>
                    <td className="py-3 px-3 no-print"></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* ========================================================= */}
        {/* SUB-VIEW 3: DETAILED DROPPED CUSTOMERS LIST */}
        {/* ========================================================= */}
        {!loading && activeSubTab === 'customers' && (
          <div className="glass-card p-5 rounded-2xl border border-slate-800 space-y-4">
            <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-3 no-print">
              <div>
                <h3 className="text-base font-bold text-white flex items-center space-x-2">
                  <UserMinus className="w-4 h-4 text-rose-400" />
                  <span>Dropped / Disconnected Customers Details</span>
                </h3>
                <p className="text-xs text-slate-400">
                  Customers active in {baseMonth} but absent / disconnected in {compareMonth}.
                </p>
              </div>

              {/* Filters Bar */}
              <div className="flex flex-wrap items-center gap-2">
                {/* Search */}
                <div className="relative">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    value={customerSearch}
                    onChange={(e) => {
                      setCustomerSearch(e.target.value);
                      setCustomerPage(1);
                    }}
                    placeholder="Search by ID, Name, Address..."
                    className="pl-8 pr-3 py-1.5 bg-slate-950 border border-slate-800 rounded-xl text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-rose-500 w-52"
                  />
                </div>

                {/* Collector Filter */}
                <select
                  value={selectedCollectorFilter}
                  onChange={(e) => {
                    setSelectedCollectorFilter(e.target.value);
                    setCustomerPage(1);
                  }}
                  className="bg-slate-950 text-xs font-semibold text-slate-300 border border-slate-800 rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-rose-500 cursor-pointer"
                >
                  <option value="ALL">All Collectors</option>
                  {(reportData?.collector_stats || []).map((c) => (
                    <option key={`opt-col-${c.collector_name}`} value={c.collector_name}>
                      {c.collector_name} ({c.dropped_count})
                    </option>
                  ))}
                </select>

                {/* Area Filter */}
                <select
                  value={selectedAreaFilter}
                  onChange={(e) => {
                    setSelectedAreaFilter(e.target.value);
                    setCustomerPage(1);
                  }}
                  className="bg-slate-950 text-xs font-semibold text-slate-300 border border-slate-800 rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-rose-500 cursor-pointer"
                >
                  <option value="ALL">All Areas</option>
                  {(reportData?.area_stats || []).map((a) => (
                    <option key={`opt-area-${a.area_name}`} value={a.area_name}>
                      {a.area_name} ({a.dropped_count})
                    </option>
                  ))}
                </select>

                {/* Type Filter */}
                <select
                  value={selectedTypeFilter}
                  onChange={(e) => {
                    setSelectedTypeFilter(e.target.value);
                    setCustomerPage(1);
                  }}
                  className="bg-slate-950 text-xs font-semibold text-slate-300 border border-slate-800 rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-rose-500 cursor-pointer"
                >
                  <option value="ALL">All Types</option>
                  <option value="Analog">Analog</option>
                  <option value="Digital">Digital</option>
                </select>

                {(selectedCollectorFilter !== 'ALL' ||
                  selectedAreaFilter !== 'ALL' ||
                  selectedTypeFilter !== 'ALL' ||
                  customerSearch) && (
                  <button
                    onClick={() => {
                      setSelectedCollectorFilter('ALL');
                      setSelectedAreaFilter('ALL');
                      setSelectedTypeFilter('ALL');
                      setCustomerSearch('');
                      setCustomerPage(1);
                    }}
                    className="p-1.5 rounded-lg bg-slate-800 text-slate-400 hover:text-white transition cursor-pointer"
                    title="Reset filters"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {/* Customers Table */}
            <div className="overflow-x-auto rounded-xl border border-slate-800">
              <table className="w-full text-xs text-left border-collapse">
                <thead>
                  <tr className="bg-slate-900/90 text-slate-300 font-bold border-b border-slate-800">
                    <th className="py-3 px-3 w-12 text-center">SL</th>
                    <th className="py-3 px-3">Customer ID</th>
                    <th className="py-3 px-3">Customer Name</th>
                    <th className="py-3 px-3">Collector Name</th>
                    <th className="py-3 px-3">Area Name</th>
                    <th className="py-3 px-3">Building / Address</th>
                    <th className="py-3 px-3 text-center">Type</th>
                    <th className="py-3 px-3 text-center">Category</th>
                    <th className="py-3 px-3 text-right">Monthly Rent</th>
                    <th className="py-3 px-3 text-right text-amber-300">Target</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-800/60 font-medium">
                  {paginatedCustomers.length > 0 ? (
                    paginatedCustomers.map((cust, idx) => (
                      <tr
                        key={`dropped-${cust.id}-${cust.customer_id}-${idx}`}
                        className="hover:bg-slate-800/40 transition"
                      >
                        <td className="py-2.5 px-3 text-center text-slate-400">
                          {(customerPage - 1) * customerPageSize + idx + 1}
                        </td>
                        <td className="py-2.5 px-3 font-mono font-bold text-amber-400">
                          {cust.customer_id}
                        </td>
                        <td className="py-2.5 px-3 font-bold text-white">
                          {cust.full_name}
                        </td>
                        <td className="py-2.5 px-3 text-slate-300">
                          {cust.collector_name}
                        </td>
                        <td className="py-2.5 px-3 text-slate-300">
                          {cust.area_name}
                        </td>
                        <td className="py-2.5 px-3 text-slate-400 max-w-xs truncate" title={cust.add_combined}>
                          {cust.add_combined || cust.building_name || 'N/A'}
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span
                            className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                              cust.customer_type?.toLowerCase().includes('digital')
                                ? 'bg-indigo-500/20 text-indigo-300 border border-indigo-500/30'
                                : 'bg-slate-800 text-slate-300'
                            }`}
                          >
                            {cust.customer_type || 'Analog'}
                          </span>
                        </td>
                        <td className="py-2.5 px-3 text-center">
                          <span className="text-[11px] text-slate-300">{cust.category || 'Army'}</span>
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-slate-200">
                          {formatCurrency(cust.monthly_rent)} ৳
                        </td>
                        <td className="py-2.5 px-3 text-right font-bold text-amber-400">
                          {formatCurrency(cust.target || cust.monthly_rent)} ৳
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={10} className="py-8 text-center text-slate-400">
                        No dropped customers matched the current search / filter criteria.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            {filteredDroppedCustomers.length > customerPageSize && (
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-3 border-t border-slate-800/80 text-xs text-slate-400 no-print">
                <div>
                  Showing {(customerPage - 1) * customerPageSize + 1} to{' '}
                  {Math.min(customerPage * customerPageSize, filteredDroppedCustomers.length)} of{' '}
                  <strong className="text-white">{filteredDroppedCustomers.length}</strong> dropped customers
                </div>

                <div className="flex items-center space-x-2">
                  <button
                    onClick={() => setCustomerPage((p) => Math.max(1, p - 1))}
                    disabled={customerPage === 1}
                    className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-40 transition cursor-pointer"
                  >
                    Previous
                  </button>
                  <span className="text-slate-300 font-bold px-2">
                    Page {customerPage} of {totalCustomerPages}
                  </span>
                  <button
                    onClick={() => setCustomerPage((p) => Math.min(totalCustomerPages, p + 1))}
                    disabled={customerPage === totalCustomerPages}
                    className="px-3 py-1 rounded-lg bg-slate-900 border border-slate-800 text-slate-300 hover:text-white disabled:opacity-40 transition cursor-pointer"
                  >
                    Next
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
