import React, { useEffect, useState, useCallback } from 'react';
import axios from 'axios';

const API_BASE = '/api';

export default function TurbineMonitor({ selectedHydroId }) {
  const [turbineData, setTurbineData] = useState(null);
  const [loading, setLoading] = useState(true);

  const fetchTurbineData = useCallback(async () => {
    try {
      if (!selectedHydroId) {
        setTurbineData(null);
        setLoading(false);
        return;
      }

      const response = await axios.get(`${API_BASE}/turbine-data/?hydro_id=${selectedHydroId}`);
      const payload = Array.isArray(response.data) ? response.data[0] : response.data;
      setTurbineData(payload || null);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching turbine data:', error);
      setLoading(false);
    }
  }, [selectedHydroId]);

  useEffect(() => {
    setLoading(true);
    fetchTurbineData();
    const interval = setInterval(fetchTurbineData, 10000);
    return () => clearInterval(interval);
  }, [fetchTurbineData]);

  const getMetricBadge = (value, normalMax, criticalMax) => {
    if (value >= criticalMax) return { label: 'Above Normal', tone: 'status-chip-danger' };
    if (value >= normalMax) return { label: 'Warning', tone: 'status-chip-warning' };
    return { label: 'Normal', tone: 'status-chip-success' };
  };

  const getOilStatusBadge = (status) => {
    const colors = {
      'Severe': { label: 'Above Normal', tone: 'status-chip-danger' },
      'Moderate': { label: 'Warning', tone: 'status-chip-warning' },
      'Minor': { label: 'Minor', tone: 'status-chip-warning' },
      'Normal': { label: 'Normal', tone: 'status-chip-success' }
    };
    return colors[status] || { label: 'Normal', tone: 'status-chip-success' };
  };

  const getLubricationBadge = (status) => {
    const colors = {
      'Critical': { label: 'Above Normal', tone: 'status-chip-danger' },
      'Contaminated': { label: 'Warning', tone: 'status-chip-warning' },
      'Low': { label: 'Warning', tone: 'status-chip-warning' },
      'Optimal': { label: 'Normal', tone: 'status-chip-success' }
    };
    return colors[status] || { label: 'Normal', tone: 'status-chip-success' };
  };

  if (loading) {
    return (
      <div className="soft-section soft-section-inner">
        <div className="text-center text-[#64748B]">Loading turbine data...</div>
      </div>
    );
  }

  if (!selectedHydroId) {
    return (
      <div className="soft-section soft-section-inner">
        <div className="text-center text-[#64748B]">Select a hydropower station above to view turbine health.</div>
      </div>
    );
  }

  if (!turbineData) {
    return (
      <div className="soft-section soft-section-inner">
        <div className="text-center text-[#64748B]">⚠️ No turbine monitoring data available</div>
      </div>
    );
  }

  return (
    <div className="soft-section soft-section-inner surface-quiet space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h3 className="text-lg font-semibold tracking-tight text-[#0F172A]">
            🔧 {turbineData.hydro_name} - Turbine Health Monitor
          </h3>
          <p className="mt-1 text-xs text-[#64748B]">
            Last update: {new Date(turbineData.timestamp).toLocaleString()}
          </p>
        </div>
        <div className={`status-chip ${
          turbineData.turbine_efficiency > 85 ? 'status-chip-success' :
          turbineData.turbine_efficiency > 70 ? 'status-chip-warning' :
          'status-chip-danger'
        }`}>
          Efficiency: {turbineData.turbine_efficiency}%
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="stat-card surface-ice">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold text-[#0F172A]">Turbine RPM</span>
            <span className={`status-chip ${getMetricBadge(turbineData.turbine_rpm, 1200, 1500).tone}`}>
              {getMetricBadge(turbineData.turbine_rpm, 1200, 1500).label}
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-[#0F172A]">
            {turbineData.turbine_rpm}<span className="ml-1 text-base text-[#64748B]">RPM</span>
          </p>
        </div>

        <div className="stat-card surface-mint">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold text-[#0F172A]">Vibration Level</span>
            <span className={`status-chip ${getMetricBadge(turbineData.vibration_level, 3, 7).tone}`}>
              {getMetricBadge(turbineData.vibration_level, 3, 7).label}
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-[#0F172A]">
            {turbineData.vibration_level}<span className="ml-1 text-base text-[#64748B]">/10</span>
          </p>
        </div>

        <div className="stat-card surface-ice">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold text-[#0F172A]">Bearing Temperature</span>
            <span className={`status-chip ${getMetricBadge(turbineData.bearing_temperature_c, 70, 85).tone}`}>
              {getMetricBadge(turbineData.bearing_temperature_c, 70, 85).label}
            </span>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-[#0F172A]">
            {turbineData.bearing_temperature_c}<span className="ml-1 text-base text-[#64748B]">°C</span>
          </p>
        </div>

        <div className="stat-card surface-quiet">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold text-[#0F172A]">Power Output</span>
            <span className="status-chip status-chip-accent">Normal</span>
          </div>
          <p className="mt-3 text-3xl font-bold tracking-tight text-[#0EA5E9]">
            {turbineData.power_output_mw}<span className="ml-1 text-base text-[#64748B]">MW</span>
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div className="stat-card surface-quiet">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold text-[#0F172A]">Oil Leakage</span>
            <span className={`status-chip ${getOilStatusBadge(turbineData.oil_leakage_status).tone}`}>
              {getOilStatusBadge(turbineData.oil_leakage_status).label}
            </span>
          </div>
          <p className="mt-2 text-sm text-[#64748B]">{turbineData.oil_leakage_status}</p>
        </div>

        <div className="stat-card surface-mint">
          <div className="mb-2 flex items-center justify-between">
            <span className="text-sm font-semibold text-[#0F172A]">Lubrication</span>
            <span className={`status-chip ${getLubricationBadge(turbineData.lubrication_status).tone}`}>
              {getLubricationBadge(turbineData.lubrication_status).label}
            </span>
          </div>
          <p className="mt-2 text-sm text-[#64748B]">{turbineData.lubrication_status}</p>
        </div>
      </div>

      <div className="rounded-xl border border-[#94A3B8]/30 bg-[#E3E1D2] px-4 py-3">
        <div className="flex items-center justify-between gap-3">
          <span className="text-sm font-medium text-[#64748B]">Overall Health</span>
          {turbineData.turbine_rpm > 1400 || turbineData.bearing_temperature_c > 80 || turbineData.vibration_level > 6 || turbineData.oil_leakage_status === 'Severe' ? (
            <span className="status-chip status-chip-danger">🔴 CRITICAL - Immediate Maintenance Required</span>
          ) : turbineData.turbine_rpm > 1100 || turbineData.bearing_temperature_c > 65 || turbineData.vibration_level > 4 || turbineData.oil_leakage_status !== 'Normal' ? (
            <span className="status-chip status-chip-warning">🟡 Warning - Schedule Maintenance Soon</span>
          ) : (
            <span className="status-chip status-chip-success">✅ Normal - All Systems Operational</span>
          )}
        </div>
      </div>
    </div>
  );
}
