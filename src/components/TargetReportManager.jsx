import React, { useState, useEffect, useMemo } from 'react';
import api from '../services/api';
import { useAuth } from '../context/AuthContext';
import AppLogo from './AppLogo';
import {
  Target,
  Download,
  RefreshCw,
  ShieldAlert,
  FileSpreadsheet,
  Building2,
  Printer,
  MapPin,
  Search,
  Layers,
  Users,
  Calendar,
  Filter,
  X,
  TrendingUp,
  CheckCircle2
} from 'lucide-react';

export default function TargetReportManager({ isAuthenticated, onOpenAuth }) {
  const auth = useAuth();
  const isAuth = isAuthenticated !== undefined ? isAuthenticated : Boolean(auth?.user);
  const handleOpenAuth = onOpenAuth || (() => {});

  const [loading, setLoading] = useState(false);
  const [reportResult, setReportResult] = useState(null);
  const [error, setError] = useState(null);
  const [availableMonths, setAvailableMonths] = useState([]);
  const [selectedMonth, setSelectedMonth] = useState('');

  // View mode: 'collector' | 'area' | 'type_area' | 'combined'
  const [activeTab, setActiveTab] = useState('area'); // Default to 'area' as requested by user
  const [areaSearch, setAreaSearch] = useState('');
  const [areaTypeFilter, setAreaTypeFilter] = useState('ALL'); // 'ALL' | 'Analog' | 'Digital'

  // Load available billing months
  useEffect(() => {
    if (!isAuth) return;
    const fetchMonths = async () => {
      try {
        const res = await api.get('/excel/target-months');
        if (res.data?.months && Array.isArray(res.data.months)) {
          setAvailableMonths(res.data.months);
          if (res.data.months.length > 0 && !selectedMonth) {
            setSelectedMonth(res.data.months[0]);
          }
        }
      } catch (err) {
        console.error('Failed to load target months:', err);
      }
    };
    fetchMonths();
  }, [isAuth]);

  const handleGenerateReport = async () => {
    if (!isAuth) {
      handleOpenAuth();
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const payload = selectedMonth ? { billing_month: selectedMonth } : {};
      const res = await api.post('/excel/target-report', payload);
      setReportResult(res.data);
    } catch (err) {
      console.error('Target report generation error:', err);
      setError(
        err.response?.data?.message ||
        'Failed to generate target report. Please ensure at least one Excel file has been processed.'
      );
    } finally {
      setLoading(false);
    }
  };

  const fmtNum = (val) => {
    const num = Number(val);
    if (val === undefined || val === null || isNaN(num) || num === 0) return '-';
    return num.toLocaleString('en-US', { minimumFractionDigits: 0, maximumFractionDigits: 0 });
  };

  const calcSectionTotal = (list, key) => {
    if (!list || !Array.isArray(list)) return 0;
    return list.reduce((sum, item) => sum + (parseFloat(item[key]) || 0), 0);
  };

  // Collector-wise lists from report result
  const analogList = useMemo(() => reportResult?.stats?.analog_stats || [], [reportResult]);
  const digitalList = useMemo(() => reportResult?.stats?.digital_stats || [], [reportResult]);

  // Area-wise lists from backend
  const rawAreaList = useMemo(() => reportResult?.stats?.area_stats || [], [reportResult]);
  const analogAreaList = useMemo(() => reportResult?.stats?.analog_area_stats || [], [reportResult]);
  const digitalAreaList = useMemo(() => reportResult?.stats?.digital_area_stats || [], [reportResult]);

  // Filtered Area list based on search and type filter
  const filteredAreaList = useMemo(() => {
    let sourceList = rawAreaList;
    if (areaTypeFilter === 'Analog') {
      sourceList = analogAreaList.length > 0 ? analogAreaList : rawAreaList;
    } else if (areaTypeFilter === 'Digital') {
      sourceList = digitalAreaList.length > 0 ? digitalAreaList : rawAreaList;
    }

    if (!areaSearch.trim()) return sourceList;
    const q = areaSearch.toLowerCase().trim();
    return sourceList.filter(item => 
      (item.area_name && item.area_name.toLowerCase().includes(q)) ||
      (item.collector_name && item.collector_name.toLowerCase().includes(q))
    );
  }, [rawAreaList, analogAreaList, digitalAreaList, areaTypeFilter, areaSearch]);

  // Filtered Type & Area lists
  const filteredAnalogAreaList = useMemo(() => {
    if (!areaSearch.trim()) return analogAreaList;
    const q = areaSearch.toLowerCase().trim();
    return analogAreaList.filter(item => item.area_name && item.area_name.toLowerCase().includes(q));
  }, [analogAreaList, areaSearch]);

  const filteredDigitalAreaList = useMemo(() => {
    if (!areaSearch.trim()) return digitalAreaList;
    const q = areaSearch.toLowerCase().trim();
    return digitalAreaList.filter(item => item.area_name && item.area_name.toLowerCase().includes(q));
  }, [digitalAreaList, areaSearch]);

  // Collector Totals
  const analogTotalCount = calcSectionTotal(analogList, 'count_of_id');
  const analogTotalRent = calcSectionTotal(analogList, 'sum_of_rent');
  const analogTotalDue = calcSectionTotal(analogList, 'sum_of_due');
  const analogTotalAdv = calcSectionTotal(analogList, 'sum_of_advnc');
  const analogTotalActual = calcSectionTotal(analogList, 'sum_of_actual_bill');
  const analogTotalFifty = calcSectionTotal(analogList, 'sum_of_50');
  const analogTotalTarget = calcSectionTotal(analogList, 'sum_of_target');

  const digitalTotalCount = calcSectionTotal(digitalList, 'count_of_id');
  const digitalTotalRent = calcSectionTotal(digitalList, 'sum_of_rent');
  const digitalTotalDue = calcSectionTotal(digitalList, 'sum_of_due');
  const digitalTotalAdv = calcSectionTotal(digitalList, 'sum_of_advnc');
  const digitalTotalActual = calcSectionTotal(digitalList, 'sum_of_actual_bill');
  const digitalTotalFifty = calcSectionTotal(digitalList, 'sum_of_50');
  const digitalTotalTarget = calcSectionTotal(digitalList, 'sum_of_target');

  const grandCount = analogTotalCount + digitalTotalCount;
  const grandRent = analogTotalRent + digitalTotalRent;
  const grandDue = analogTotalDue + digitalTotalDue;
  const grandAdv = analogTotalAdv + digitalTotalAdv;
  const grandActual = analogTotalActual + digitalTotalActual;
  const grandFifty = analogTotalFifty + digitalTotalFifty;
  const grandTarget = analogTotalTarget + digitalTotalTarget;

  // Area Totals
  const areaTotalCount = calcSectionTotal(filteredAreaList, 'count_of_id');
  const areaTotalRent = calcSectionTotal(filteredAreaList, 'sum_of_rent');
  const areaTotalDue = calcSectionTotal(filteredAreaList, 'sum_of_due');
  const areaTotalAdv = calcSectionTotal(filteredAreaList, 'sum_of_advnc');
  const areaTotalActual = calcSectionTotal(filteredAreaList, 'sum_of_actual_bill');
  const areaTotalFifty = calcSectionTotal(filteredAreaList, 'sum_of_50');
  const areaTotalTarget = calcSectionTotal(filteredAreaList, 'sum_of_target');

  // Type & Area Totals
  const typeAnalogAreaTotalTarget = calcSectionTotal(filteredAnalogAreaList, 'sum_of_target');
  const typeDigitalAreaTotalTarget = calcSectionTotal(filteredDigitalAreaList, 'sum_of_target');

  // Top Area by Target
  const topArea = useMemo(() => {
    if (!filteredAreaList || filteredAreaList.length === 0) return null;
    return [...filteredAreaList].sort((a, b) => (b.sum_of_target || 0) - (a.sum_of_target || 0))[0];
  }, [filteredAreaList]);

  if (!isAuth) {
    return null;
  }

  return (
    <div className="glass-card rounded-2xl p-6 border border-slate-800 shadow-xl mb-8">
      
      {/* Header Bar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-800">
        <div className="flex items-center space-x-3">
          <div className="p-2.5 rounded-xl bg-gradient-to-br from-amber-500/20 to-orange-500/10 text-amber-400 border border-amber-500/30">
            <Target className="w-6 h-6" />
          </div>
          <div>
            <div className="flex items-center space-x-2">
              <h2 className="text-lg font-bold text-white">Chittagong Communications Target Report Engine</h2>
              <span className="px-2 py-0.5 text-[10px] font-bold bg-amber-500/20 text-amber-300 border border-amber-500/30 rounded-md">
                Area & Collector
              </span>
            </div>
            <p className="text-xs text-slate-400">
              Generate target collection breakdown by Area, Collector & Customer Type (Analog vs Digital)
            </p>
          </div>
        </div>

        {/* Action Controls: Month Picker & Generate Button */}
        <div className="flex flex-wrap items-center gap-3">
          {availableMonths.length > 0 && (
            <div className="relative min-w-[160px]">
              <Calendar className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <select
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="w-full pl-8 pr-3 py-2 bg-slate-900 border border-slate-700 rounded-xl text-xs font-semibold text-slate-200 focus:outline-none focus:border-amber-500 transition cursor-pointer"
              >
                {availableMonths.map((m) => (
                  <option key={m} value={m} className="bg-slate-900 text-white">
                    {m}
                  </option>
                ))}
              </select>
            </div>
          )}

          <button
            onClick={handleGenerateReport}
            disabled={loading}
            className="px-4 py-2.5 bg-gradient-to-r from-amber-500 to-orange-500 hover:opacity-90 disabled:opacity-50 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-amber-500/20 transition flex items-center justify-center space-x-2 cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            <span>{loading ? 'Generating Report...' : 'Generate Target Report'}</span>
          </button>
        </div>
      </div>

      {error && (
        <div className="p-4 rounded-xl bg-rose-500/10 border border-rose-500/30 text-rose-300 text-xs flex items-center space-x-3 mb-4">
          <ShieldAlert className="w-5 h-5 flex-shrink-0 text-rose-400" />
          <span>{error}</span>
        </div>
      )}

      {/* Generated Report Matching Layout */}
      {reportResult && reportResult.stats && (
        <div className="space-y-6 animate-fade-in bg-slate-900/60 p-6 rounded-2xl border border-slate-800">
          
          {/* Company Title, Logo & Month */}
          <div className="flex flex-col items-center justify-center space-y-2 mb-4 pb-4 border-b border-slate-800">
            <AppLogo size="lg" />
            <div className="text-center">
              <h1 className="text-2xl sm:text-3xl font-extrabold text-white tracking-wide">
                Chittagong Communications Ltd
              </h1>
              <p className="text-sm font-semibold text-amber-400 mt-1">
                {reportResult.stats.month_label || `Target for the month of ${selectedMonth || 'Current Month'}`}
              </p>
            </div>
          </div>

          {/* View Tab Switcher (Area Wise / Collector Wise / Combined) */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pb-3 border-b border-slate-800/80">
            <div className="flex items-center space-x-1.5 p-1 bg-slate-950/70 border border-slate-800 rounded-xl">
              <button
                type="button"
                onClick={() => setActiveTab('area')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-2 ${
                  activeTab === 'area'
                    ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <MapPin className="w-3.5 h-3.5" />
                <span>Area Wise Target</span>
                {rawAreaList.length > 0 && (
                  <span className={`px-1.5 py-0.2 rounded text-[10px] ${
                    activeTab === 'area' ? 'bg-slate-950/20 text-slate-950' : 'bg-slate-800 text-amber-400'
                  }`}>
                    {rawAreaList.length}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('type_area')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-2 ${
                  activeTab === 'type_area'
                    ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Type & Area Wise</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('collector')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-2 ${
                  activeTab === 'collector'
                    ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Collector Wise Target</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('combined')}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-bold transition flex items-center space-x-2 ${
                  activeTab === 'combined'
                    ? 'bg-amber-500 text-slate-950 shadow-md shadow-amber-500/30'
                    : 'text-slate-400 hover:text-white hover:bg-slate-800/60'
                }`}
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>All Combined</span>
              </button>
            </div>

            {/* Filter controls when Area tab is selected */}
            {(activeTab === 'area' || activeTab === 'type_area') && (
              <div className="flex items-center space-x-2 w-full sm:w-auto">
                <div className="relative flex-1 sm:w-56">
                  <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={areaSearch}
                    onChange={(e) => setAreaSearch(e.target.value)}
                    placeholder="Search area..."
                    className="w-full pl-8 pr-8 py-1.5 bg-slate-950/80 border border-slate-800 rounded-lg text-xs text-slate-200 placeholder-slate-500 focus:outline-none focus:border-amber-500 transition"
                  />
                  {areaSearch && (
                    <button
                      onClick={() => setAreaSearch('')}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                {activeTab === 'area' && (
                  <select
                    value={areaTypeFilter}
                    onChange={(e) => setAreaTypeFilter(e.target.value)}
                    className="px-2.5 py-1.5 bg-slate-950/80 border border-slate-800 rounded-lg text-xs font-medium text-slate-300 focus:outline-none focus:border-amber-500"
                  >
                    <option value="ALL">All Types</option>
                    <option value="Analog">Analog</option>
                    <option value="Digital">Digital</option>
                  </select>
                )}
              </div>
            )}
          </div>

          {/* KPI Summary Cards for Area View */}
          {(activeTab === 'area' || activeTab === 'type_area' || activeTab === 'combined') && (
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Target</p>
                <p className="text-lg font-black text-amber-400 mt-1 font-mono">৳{fmtNum(grandTarget)}</p>
              </div>

              <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Areas</p>
                <p className="text-lg font-black text-indigo-400 mt-1 font-mono">
                  {rawAreaList.length} <span className="text-xs font-normal text-slate-400">zones</span>
                </p>
              </div>

              <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Total Customers</p>
                <p className="text-lg font-black text-emerald-400 mt-1 font-mono">{fmtNum(grandCount)}</p>
              </div>

              <div className="p-3.5 bg-slate-950/60 rounded-xl border border-slate-800/80">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">Top Target Area</p>
                <p className="text-xs font-bold text-white mt-1 truncate" title={topArea?.area_name || 'N/A'}>
                  {topArea?.area_name || 'N/A'}
                </p>
                <p className="text-[10px] font-mono text-amber-300">৳{fmtNum(topArea?.sum_of_target || 0)}</p>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 1: AREA WISE TARGET TABLE (PRIMARY REQUESTED FEATURE)     */}
          {/* ============================================================== */}
          {(activeTab === 'area' || activeTab === 'combined') && (
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <h3 className="text-sm font-bold text-amber-400 flex items-center space-x-2">
                  <MapPin className="w-4 h-4" />
                  <span>Area Wise Target Breakdown ({filteredAreaList.length} Areas)</span>
                </h3>
                {areaTypeFilter !== 'ALL' && (
                  <span className="text-[11px] font-semibold text-slate-400">
                    Showing: <span className="text-amber-300 font-bold">{areaTypeFilter}</span> only
                  </span>
                )}
              </div>

              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-left text-xs border-collapse font-mono">
                  <thead>
                    <tr className="bg-slate-950 border-b border-slate-800 text-slate-300 font-bold text-[11px]">
                      <th className="py-2.5 px-3 border-r border-slate-800 w-10 text-center">#</th>
                      <th className="py-2.5 px-3 border-r border-slate-800">Area Name</th>
                      <th className="py-2.5 px-3 border-r border-slate-800 text-right">Customer</th>
                      <th className="py-2.5 px-3 border-r border-slate-800 text-right">Rent</th>
                      <th className="py-2.5 px-3 border-r border-slate-800 text-right">Due</th>
                      <th className="py-2.5 px-3 border-r border-slate-800 text-right">Advnc</th>
                      <th className="py-2.5 px-3 border-r border-slate-800 text-right">Actual Bill</th>
                      <th className="py-2.5 px-3 border-r border-slate-800 text-right">50%</th>
                      <th className="py-2.5 px-3 text-right">Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50 text-[11px] text-slate-200">
                    {filteredAreaList.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="py-8 text-center text-slate-400">
                          No area records found matching your query.
                        </td>
                      </tr>
                    ) : (
                      filteredAreaList.map((item, idx) => (
                        <tr key={`area-${idx}`} className="hover:bg-slate-800/40 transition">
                          <td className="py-1.5 px-3 border-r border-slate-800 text-center text-slate-500 font-mono">
                            {idx + 1}
                          </td>
                          <td className="py-1.5 px-3 border-r border-slate-800 font-semibold text-white">
                            <div className="flex items-center space-x-1.5">
                              <MapPin className="w-3 h-3 text-amber-400/70 flex-shrink-0" />
                              <span>{item.area_name || 'Unassigned / Unmapped Area'}</span>
                            </div>
                          </td>
                          <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.count_of_id)}</td>
                          <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_rent)}</td>
                          <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_due)}</td>
                          <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_advnc)}</td>
                          <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_actual_bill)}</td>
                          <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_50)}</td>
                          <td className="py-1.5 px-3 text-right font-bold text-amber-300">{fmtNum(item.sum_of_target)}</td>
                        </tr>
                      ))
                    )}

                    {/* Area Total Row */}
                    <tr className="bg-slate-950 font-extrabold border-t-2 border-b-4 border-slate-700 text-white text-xs">
                      <td className="py-2.5 px-3 border-r border-slate-800 text-center">Σ</td>
                      <td className="py-2.5 px-3 border-r border-slate-800">Area Total ({filteredAreaList.length})</td>
                      <td className="py-2.5 px-3 border-r border-slate-800 text-right">{fmtNum(areaTotalCount)}</td>
                      <td className="py-2.5 px-3 border-r border-slate-800 text-right">{fmtNum(areaTotalRent)}</td>
                      <td className="py-2.5 px-3 border-r border-slate-800 text-right">{fmtNum(areaTotalDue)}</td>
                      <td className="py-2.5 px-3 border-r border-slate-800 text-right">{fmtNum(areaTotalAdv)}</td>
                      <td className="py-2.5 px-3 border-r border-slate-800 text-right">{fmtNum(areaTotalActual)}</td>
                      <td className="py-2.5 px-3 border-r border-slate-800 text-right">{fmtNum(areaTotalFifty)}</td>
                      <td className="py-2.5 px-3 text-right text-amber-400 text-sm">{fmtNum(areaTotalTarget)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 2: TYPE & AREA BREAKDOWN (ANALOG & DIGITAL AREAS)         */}
          {/* ============================================================== */}
          {activeTab === 'type_area' && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-indigo-300 flex items-center space-x-2">
                <Layers className="w-4 h-4" />
                <span>Type & Area Target Breakdown</span>
              </h3>

              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-left text-xs border-collapse font-mono">
                  <thead>
                    <tr className="bg-slate-950 border-b border-slate-800 text-slate-300 font-bold text-[11px]">
                      <th className="py-2.5 px-3 border-r border-slate-800">Type</th>
                      <th className="py-2.5 px-3 border-r border-slate-800">Area Name</th>
                      <th className="py-2.5 px-3 border-r border-slate-800 text-right">Customer</th>
                      <th className="py-2.5 px-3 border-r border-slate-800 text-right">Rent</th>
                      <th className="py-2.5 px-3 border-r border-slate-800 text-right">Due</th>
                      <th className="py-2.5 px-3 border-r border-slate-800 text-right">Advnc</th>
                      <th className="py-2.5 px-3 border-r border-slate-800 text-right">Actual Bill</th>
                      <th className="py-2.5 px-3 border-r border-slate-800 text-right">50%</th>
                      <th className="py-2.5 px-3 text-right">Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50 text-[11px] text-slate-200">
                    {/* Analog Header */}
                    <tr className="bg-slate-900/80 font-bold text-indigo-300">
                      <td className="py-2 px-3 border-r border-slate-800">Analog</td>
                      <td colSpan={8}></td>
                    </tr>

                    {filteredAnalogAreaList.map((item, idx) => (
                      <tr key={`an-area-${idx}`} className="hover:bg-slate-800/40 transition">
                        <td className="py-1.5 px-3 border-r border-slate-800"></td>
                        <td className="py-1.5 px-3 border-r border-slate-800 font-semibold text-white">{item.area_name}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.count_of_id)}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_rent)}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_due)}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_advnc)}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_actual_bill)}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_50)}</td>
                        <td className="py-1.5 px-3 text-right font-bold text-amber-300">{fmtNum(item.sum_of_target)}</td>
                      </tr>
                    ))}

                    {/* Analog Area Total */}
                    <tr className="bg-slate-900 font-bold border-y border-slate-700 text-white">
                      <td className="py-2 px-3 border-r border-slate-800">Analog Area Total</td>
                      <td className="py-2 px-3 border-r border-slate-800"></td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(calcSectionTotal(filteredAnalogAreaList, 'count_of_id'))}</td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(calcSectionTotal(filteredAnalogAreaList, 'sum_of_rent'))}</td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(calcSectionTotal(filteredAnalogAreaList, 'sum_of_due'))}</td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(calcSectionTotal(filteredAnalogAreaList, 'sum_of_advnc'))}</td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(calcSectionTotal(filteredAnalogAreaList, 'sum_of_actual_bill'))}</td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(calcSectionTotal(filteredAnalogAreaList, 'sum_of_50'))}</td>
                      <td className="py-2 px-3 text-right text-amber-400">{fmtNum(typeAnalogAreaTotalTarget)}</td>
                    </tr>

                    {/* Digital Header */}
                    <tr className="bg-slate-900/80 font-bold text-emerald-400">
                      <td className="py-2 px-3 border-r border-slate-800">Digital</td>
                      <td colSpan={8}></td>
                    </tr>

                    {filteredDigitalAreaList.map((item, idx) => (
                      <tr key={`dig-area-${idx}`} className="hover:bg-slate-800/40 transition">
                        <td className="py-1.5 px-3 border-r border-slate-800"></td>
                        <td className="py-1.5 px-3 border-r border-slate-800 font-semibold text-white">{item.area_name}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.count_of_id)}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_rent)}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_due)}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_advnc)}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_actual_bill)}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_50)}</td>
                        <td className="py-1.5 px-3 text-right font-bold text-emerald-300">{fmtNum(item.sum_of_target)}</td>
                      </tr>
                    ))}

                    {/* Digital Area Total */}
                    <tr className="bg-slate-900 font-bold border-y border-slate-700 text-white">
                      <td className="py-2 px-3 border-r border-slate-800">Digital Area Total</td>
                      <td className="py-2 px-3 border-r border-slate-800"></td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(calcSectionTotal(filteredDigitalAreaList, 'count_of_id'))}</td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(calcSectionTotal(filteredDigitalAreaList, 'sum_of_rent'))}</td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(calcSectionTotal(filteredDigitalAreaList, 'sum_of_due'))}</td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(calcSectionTotal(filteredDigitalAreaList, 'sum_of_advnc'))}</td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(calcSectionTotal(filteredDigitalAreaList, 'sum_of_actual_bill'))}</td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(calcSectionTotal(filteredDigitalAreaList, 'sum_of_50'))}</td>
                      <td className="py-2 px-3 text-right text-emerald-400">{fmtNum(typeDigitalAreaTotalTarget)}</td>
                    </tr>

                    {/* Grand Total Row */}
                    <tr className="bg-slate-950 font-extrabold border-t-2 border-b-4 border-slate-600 text-white text-xs">
                      <td className="py-3 px-3 border-r border-slate-800">Grand Total</td>
                      <td className="py-3 px-3 border-r border-slate-800"></td>
                      <td className="py-3 px-3 border-r border-slate-800 text-right">{fmtNum(grandCount)}</td>
                      <td className="py-3 px-3 border-r border-slate-800 text-right">{fmtNum(grandRent)}</td>
                      <td className="py-3 px-3 border-r border-slate-800 text-right">{fmtNum(grandDue)}</td>
                      <td className="py-3 px-3 border-r border-slate-800 text-right">{fmtNum(grandAdv)}</td>
                      <td className="py-3 px-3 border-r border-slate-800 text-right">{fmtNum(grandActual)}</td>
                      <td className="py-3 px-3 border-r border-slate-800 text-right">{fmtNum(grandFifty)}</td>
                      <td className="py-3 px-3 text-right text-amber-400 text-sm">{fmtNum(grandTarget)}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* ============================================================== */}
          {/* VIEW 3: COLLECTOR WISE TARGET TABLE (ORIGINAL VIEW)            */}
          {/* ============================================================== */}
          {(activeTab === 'collector' || activeTab === 'combined') && (
            <div className="space-y-2">
              <h3 className="text-sm font-bold text-slate-300 flex items-center space-x-2">
                <Users className="w-4 h-4 text-amber-400" />
                <span>Collector Wise Target Breakdown</span>
              </h3>

              <div className="overflow-x-auto rounded-xl border border-slate-800">
                <table className="w-full text-left text-xs border-collapse font-mono">
                  <thead>
                    <tr className="bg-slate-950 border-b border-slate-800 text-slate-300 font-bold text-[11px]">
                      <th className="py-2.5 px-3 border-r border-slate-800">Type</th>
                      <th className="py-2.5 px-3 border-r border-slate-800">Collector</th>
                      <th className="py-2.5 px-3 border-r border-slate-800 text-right">Customer</th>
                      <th className="py-2.5 px-3 border-r border-slate-800 text-right">Rent</th>
                      <th className="py-2.5 px-3 border-r border-slate-800 text-right">Due</th>
                      <th className="py-2.5 px-3 border-r border-slate-800 text-right">Advnc</th>
                      <th className="py-2.5 px-3 border-r border-slate-800 text-right">Actual Bill</th>
                      <th className="py-2.5 px-3 border-r border-slate-800 text-right">50%</th>
                      <th className="py-2.5 px-3 text-right">Target</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-800/50 text-[11px] text-slate-200">
                    
                    {/* --- ANALOG GROUP --- */}
                    <tr className="bg-slate-900/80 font-bold text-indigo-300">
                      <td className="py-2 px-3 border-r border-slate-800">Analog</td>
                      <td colSpan={8}></td>
                    </tr>

                    {analogList.map((item, idx) => (
                      <tr key={`analog-${idx}`} className="hover:bg-slate-800/40 transition">
                        <td className="py-1.5 px-3 border-r border-slate-800"></td>
                        <td className="py-1.5 px-3 border-r border-slate-800 font-semibold text-white">{item.collector_name}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.count_of_id)}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_rent)}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_due)}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_advnc)}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_actual_bill)}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_50)}</td>
                        <td className="py-1.5 px-3 text-right font-bold text-amber-300">{fmtNum(item.sum_of_target)}</td>
                      </tr>
                    ))}

                    {/* Analog Total Row */}
                    <tr className="bg-slate-900 font-bold border-y border-slate-700 text-white">
                      <td className="py-2 px-3 border-r border-slate-800">Analog Total</td>
                      <td className="py-2 px-3 border-r border-slate-800"></td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(analogTotalCount)}</td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(analogTotalRent)}</td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(analogTotalDue)}</td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(analogTotalAdv)}</td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(analogTotalActual)}</td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(analogTotalFifty)}</td>
                      <td className="py-2 px-3 text-right text-amber-400">{fmtNum(analogTotalTarget)}</td>
                    </tr>

                    {/* --- DIGITAL GROUP --- */}
                    <tr className="bg-slate-900/80 font-bold text-emerald-400">
                      <td className="py-2 px-3 border-r border-slate-800">Digital</td>
                      <td colSpan={8}></td>
                    </tr>

                    {digitalList.map((item, idx) => (
                      <tr key={`digital-${idx}`} className="hover:bg-slate-800/40 transition">
                        <td className="py-1.5 px-3 border-r border-slate-800"></td>
                        <td className="py-1.5 px-3 border-r border-slate-800 font-semibold text-white">{item.collector_name}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.count_of_id)}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_rent)}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_due)}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_advnc)}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_actual_bill)}</td>
                        <td className="py-1.5 px-3 border-r border-slate-800 text-right">{fmtNum(item.sum_of_50)}</td>
                        <td className="py-1.5 px-3 text-right font-bold text-emerald-300">{fmtNum(item.sum_of_target)}</td>
                      </tr>
                    ))}

                    {/* Digital Total Row */}
                    <tr className="bg-slate-900 font-bold border-y border-slate-700 text-white">
                      <td className="py-2 px-3 border-r border-slate-800">Digital Total</td>
                      <td className="py-2 px-3 border-r border-slate-800"></td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(digitalTotalCount)}</td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(digitalTotalRent)}</td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(digitalTotalDue)}</td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(digitalTotalAdv)}</td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(digitalTotalActual)}</td>
                      <td className="py-2 px-3 border-r border-slate-800 text-right">{fmtNum(digitalTotalFifty)}</td>
                      <td className="py-2 px-3 text-right text-emerald-400">{fmtNum(digitalTotalTarget)}</td>
                    </tr>

                    {/* --- GRAND TOTAL ROW --- */}
                    <tr className="bg-slate-950 font-extrabold border-t-2 border-b-4 border-slate-600 text-white text-xs">
                      <td className="py-3 px-3 border-r border-slate-800">Grand Total</td>
                      <td className="py-3 px-3 border-r border-slate-800"></td>
                      <td className="py-3 px-3 border-r border-slate-800 text-right">{fmtNum(grandCount)}</td>
                      <td className="py-3 px-3 border-r border-slate-800 text-right">{fmtNum(grandRent)}</td>
                      <td className="py-3 px-3 border-r border-slate-800 text-right">{fmtNum(grandDue)}</td>
                      <td className="py-3 px-3 border-r border-slate-800 text-right">{fmtNum(grandAdv)}</td>
                      <td className="py-3 px-3 border-r border-slate-800 text-right">{fmtNum(grandActual)}</td>
                      <td className="py-3 px-3 border-r border-slate-800 text-right">{fmtNum(grandFifty)}</td>
                      <td className="py-3 px-3 text-right text-amber-400 text-sm">{fmtNum(grandTarget)}</td>
                    </tr>

                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* Footer Signature */}
          <div className="pt-8 text-center space-y-1 text-xs text-slate-400">
            <p className="tracking-widest font-mono">_________________________</p>
            <p className="font-semibold text-slate-300">Prepared By</p>
          </div>

          {/* Download & Print Action Buttons */}
          <div className="flex items-center justify-end space-x-3 pt-4 border-t border-slate-800">
            <button
              onClick={() => window.print()}
              className="py-3 px-5 bg-slate-800 hover:bg-slate-700 text-amber-300 border border-amber-500/30 font-bold text-xs rounded-xl shadow-lg transition flex items-center space-x-2 cursor-pointer"
            >
              <Printer className="w-4 h-4 text-amber-400" />
              <span>Print Target Report</span>
            </button>

            {reportResult.download_url && (
              <a
                href={reportResult.download_url}
                download
                className="py-3 px-6 bg-amber-500 hover:bg-amber-400 text-slate-950 font-bold text-xs rounded-xl shadow-lg shadow-amber-500/20 transition flex items-center space-x-2"
              >
                <Download className="w-4 h-4" />
                <span>Download Target Report (.xlsx)</span>
              </a>
            )}
          </div>

        </div>
      )}

    </div>
  );
}