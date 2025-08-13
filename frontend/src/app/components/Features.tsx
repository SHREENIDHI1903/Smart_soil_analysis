'use client';
import { useEffect, useState } from 'react';
import { getMaterialSuggestions } from '@/utils/getMaterialSuggestions';

export default function Features() {
  const [latestData, setLatestData] = useState<null | {
    location: string;
    ph: number;
    moisture: number;
    soilType: string;
  }>(null);

  const [liveData, setLiveData] = useState<null | {
    temperature: number;
    rainfall: number;
    sunlight: number;
    moisture: number;
  }>(null);

  const [aiSuggestion, setAiSuggestion] = useState<string | null>(null);
  const [estimationError, setEstimationError] = useState(false);
  const [aiEstimation, setAiEstimation] = useState<string | null>(null);

  // Fetch latest soil data from backend
  useEffect(() => {
    const fetchLatest = async () => {
      try {
        const res = await fetch('http://localhost:3001/soil/latest');
        if (!res.ok) throw new Error('Failed to fetch latest soil data');
        const data = await res.json();
        setLatestData(data);
      } catch (err) {
        console.error('Latest soil fetch error:', err);
      }
    };
    fetchLatest();
  }, []);

  // Read live environmental data from localStorage
  useEffect(() => {
    const stored = localStorage.getItem('liveData');
    if (stored) {
      try {
        setLiveData(JSON.parse(stored));
      } catch (err) {
        console.error('Error parsing stored live data:', err);
      }
    }
  }, []);

  


  useEffect(() => {
  const fetchSuggestion = async () => {
    try {
      const stored = localStorage.getItem('liveData');
      if (!stored) return;

      const latest = await fetch('http://localhost:3001/soil/latest');
      const latestData = await latest.json();

      const response = await fetch('/api/ai-suggest', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...JSON.parse(stored),
          ...latestData
        }),
      });

      const data = await response.json();
      setAiSuggestion(data.suggestion);
    } catch (err) {
      console.error("Failed to fetch AI suggestion", err);
      const suggestions =
      latestData && liveData
        ? getMaterialSuggestions({
            soilType: latestData.soilType,
            ph: parseFloat(latestData.ph),
            moisture: parseFloat(latestData.moisture),
            temperature: liveData.temperature,
            rainfall: liveData.rainfall,
            sunlight: liveData.sunlight,
          })
        : [];
    }
  };

  fetchSuggestion();
}, []);

     // Get Smart Estimation (AI-powered)
  useEffect(() => {
    const fetchEstimation = async () => {
      if (!latestData || !liveData) return;

      try {
        const res = await fetch('/api/smart-estimate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            location: latestData.location,
            soilType: latestData.soilType,
            ph: latestData.ph,
            moisture: latestData.moisture,
            temperature: liveData.temperature,
            rainfall: liveData.rainfall,
            sunlight: liveData.sunlight,
          }),
        });

        const data = await res.json();
        if (data?.suggestion) {
          setAiEstimation(data.suggestion);
        } else {
          setEstimationError(true);
        }
      } catch (err) {
        console.error('Smart Estimation Failed:', err);
        setEstimationError(true);
      }
    };

    fetchEstimation();
  }, [latestData, liveData]);





  return (
    <section className="py-20 bg-green-50 text-center">
      <h2 className="text-3xl font-bold text-green-700 mb-8">Key Features</h2>

      <div className="space-y-10">
        {/* Soil Analysis */}
        <div>
          <h3 className="text-2xl font-semibold mb-3">🧪 Soil Analysis</h3>
          {latestData ? (
            <p className="text-gray-700">
              <strong>Location:</strong> {latestData.location} | <strong>Soil Type:</strong> {latestData.soilType} |{' '}
              <strong>pH:</strong> {latestData.ph} | <strong>Moisture:</strong> {latestData.moisture}%
            </p>
          ) : (
            <p className="text-gray-400">Loading soil data...</p>
          )}

          {liveData && (
            <div className="mt-6 p-4 bg-white border border-green-200 rounded-lg shadow-sm inline-block text-left max-w-xl mx-auto">
              <h4 className="text-xl font-semibold text-green-800 mb-2">🌦 Live Environmental Conditions</h4>
              <ul className="grid grid-cols-2 md:grid-cols-4 gap-4 text-sm text-gray-800">
                <li><strong>Temperature:</strong> {liveData.temperature} °C</li>
                <li><strong>Rainfall:</strong> {liveData.rainfall} mm</li>
                <li><strong>Sunlight (UV):</strong> {liveData.sunlight}</li>
                <li><strong>Soil Moisture:</strong> {liveData.moisture} m³/m³</li>
              </ul>
            </div>
          )}
        </div>

        {/* Material Suggestions */}
        <div>
            <h3 className="text-xl font-semibold">Material Suggestions</h3>
            {aiSuggestion ? (
              <div className="bg-white p-4 rounded shadow text-left">
                <h4 className="font-semibold text-green-700 mb-2">AI-Powered Suggestion</h4>
                <p className="text-gray-700 whitespace-pre-line">{aiSuggestion}</p>
              </div>
            ) : (
              <p className="text-gray-400">Fetching AI suggestion...</p>
            )}
          </div>


        {/* Smart Estimations */}
        <div>
          <h3 className="text-xl font-semibold">Smart Estimations</h3>
          {aiEstimation ? (
            <div className="bg-white text-left p-4 border border-green-100 rounded shadow-sm mt-2">
              <p className="text-gray-700 whitespace-pre-line">{aiEstimation}</p>
            </div>
          ) : estimationError ? (
            <p className="text-red-500">AI was unable to generate a smart estimation.</p>
          ) : (
            <p className="text-gray-400">Loading smart estimation...</p>
          )}
        </div>





      </div>
    </section>
  );
}
