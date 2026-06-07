import React, { useEffect, useState } from 'react';
import axios from 'axios';

const API_BASE = '/api';

export default function ESPDataDisplay() {
  const [espData, setEspData] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchESPData();
    const interval = setInterval(fetchESPData, 5000);
    return () => clearInterval(interval);
  }, []);

  const fetchESPData = async () => {
    try {
      const response = await axios.get(`${API_BASE}/esp-get/`);
      let dataArray = response.data;
      if (!Array.isArray(dataArray)) {
        dataArray = [dataArray];
      }
      setEspData(dataArray);
      setLoading(false);
    } catch (error) {
      console.error('Error fetching ESP data:', error);
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="soft-section soft-section-inner">
        <div className="text-center text-[#64748B]">Loading ESP data...</div>
      </div>
    );
  }

  if (!espData || espData.length === 0) {
    return (
      <div className="soft-section soft-section-inner">
        <div className="text-center text-[#64748B]">
          ⚠️ No ESP data received yet. Waiting for sensors...
        </div>
      </div>
    );
  }

  return (
    <div className="soft-section soft-section-inner">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-lg font-semibold text-[#0F172A]">
          🔴 LIVE ESP SENSOR DATA
        </h3>
        <div className="flex items-center space-x-2">
          <div className="h-2 w-2 rounded-full bg-[#10B981] animate-pulse"></div>
          <span className="text-xs text-[#64748B]">Real-time</span>
        </div>
      </div>
      
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {espData.map((data) => (
          <div key={data.id} className="stat-card border-l-4 border-l-[#0EA5E9]">
            <div className="mb-3 flex items-center justify-between">
              <span className="font-medium text-[#0F172A]">{data.hydro_name}</span>
              <span className="text-xs text-[#10B981]">🟢 LIVE</span>
            </div>
            <div className="space-y-2">
              <div className="flex justify-between">
                <span className="text-[#64748B]">Distance:</span>
                <span className="text-[#0EA5E9] font-mono font-bold">{data.distance_cm} cm</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Current:</span>
                <span className="text-[#0EA5E9] font-mono font-bold">{data.current_amps} A</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#64748B]">Last Update:</span>
                <span className="text-[#94A3B8] text-xs">
                  {new Date(data.timestamp).toLocaleTimeString()}
                </span>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
