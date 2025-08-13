'use client';
import React, { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import toast from 'react-hot-toast';

const GEOAPIFY_API_KEY = process.env.NEXT_PUBLIC_GEOAPIFY_API_KEY!;

export default function SoilForm() {
  const router = useRouter();

  const [formData, setFormData] = useState({
    location: '',
    ph: '',
    moisture: '',
    soilType: '',
  });

  const [errors, setErrors] = useState({
    location: '',
    ph: '',
    moisture: '',
    soilType: '',
  });

  const [file, setFile] = useState<File | null>(null);
  const [liveData, setLiveData] = useState<null | {
    temperature: number;
    rainfall: number;
    sunlight: number;
    moisture: number;
  }>(null);

  const [suggestions, setSuggestions] = useState<
    { name: string; lat: number; lon: number }[]
  >([]);
  const [debouncedQuery, setDebouncedQuery] = useState('');
  const [loadingLiveData, setLoadingLiveData] = useState(false);

  // Debounce location input
  useEffect(() => {
    const timeout = setTimeout(() => {
      setDebouncedQuery(formData.location);
    }, 400);
    return () => clearTimeout(timeout);
  }, [formData.location]);

  // Fetch city suggestions
  useEffect(() => {
    if (debouncedQuery.length < 3) {
      setSuggestions([]);
      return;
    }

    const fetchSuggestions = async () => {
      try {
        const res = await fetch(
          `https://api.geoapify.com/v1/geocode/autocomplete?text=${debouncedQuery}&limit=5&filter=countrycode:in&apiKey=${GEOAPIFY_API_KEY}`
        );
        const data = await res.json();
        const results = data.features.map((item: any) => ({
          name: item.properties.formatted,
          lat: item.properties.lat,
          lon: item.properties.lon,
        }));
        setSuggestions(results);
      } catch (error) {
        console.error('Geoapify autocomplete failed', error);
      }
    };

    fetchSuggestions();
  }, [debouncedQuery]);

  // Handle city selection
  const handleLocationSelect = (sug: { name: string; lat: number; lon: number }) => {
    setFormData(prev => ({ ...prev, location: sug.name }));
    setSuggestions([]);
    fetchLiveData(sug.lat, sug.lon);
  };

  // Fetch live weather/climate data
  const fetchLiveData = async (lat: number, lon: number) => {
    setLoadingLiveData(true);
    try {
      const res = await fetch(
        `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,precipitation,soil_moisture_0_to_10cm,uv_index&daily=precipitation_sum&timezone=auto`
      );
      const data = await res.json();
      console.log("Weather API response:", data);
      const result = {
        temperature: data.current.temperature_2m,
        rainfall: data.daily?.precipitation_sum?.[0] ?? 0,
        moisture: data.current.soil_moisture_0_to_10cm,
        sunlight: data.current.uv_index,
      };
      setLiveData(result);
      localStorage.setItem('liveData', JSON.stringify(result));
    } catch (err) {
      toast.error('Failed to fetch climate data.');
      console.error(err);
    }
    setLoadingLiveData(false);
  };

  const validate = () => {
    const newErrors = {
      location: formData.location ? '' : 'Location is required.',
      soilType: formData.soilType ? '' : 'Soil Type is required.',
      ph: formData.ph && !isNaN(Number(formData.ph)) ? '' : 'Valid pH is required.',
      moisture: formData.moisture && !isNaN(Number(formData.moisture)) ? '' : 'Valid moisture is required.',
    };
    setErrors(newErrors);
    return Object.values(newErrors).every(err => !err);
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validate()) {
      toast.error('Please fix the form errors.');
      return;
    }

    try {
      const res = await fetch('http://localhost:3001/soil', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData),
      });

      if (!res.ok) throw new Error('Submission failed');
      toast.success('Soil data submitted!');
      setTimeout(() => router.push('/'), 1500);
    } catch (err) {
      console.error(err);
      toast.error('Failed to submit soil data.');
    }
  };

  const handleFileUpload = async () => {
    if (!file) {
      toast.error('Please choose a file');
      return;
    }

    const formDataFile = new FormData();
    formDataFile.append('file', file);

    try {
      const res = await fetch('http://localhost:3001/upload', {
        method: 'POST',
        body: formDataFile,
      });

      const result = await res.json();

      if (!res.ok) throw new Error(result.error || 'Upload failed');

      toast.success('File uploaded and data extracted!');
      setTimeout(() => router.push('/'), 1500);
    } catch (err) {
      console.error(err);
      toast.error('File upload failed.');
    }
  };

  return (
    <div className="min-h-screen bg-gray-100 flex items-center justify-center px-4 py-10">
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-2xl bg-white rounded-2xl shadow-lg p-8 space-y-6 relative"
      >
        <h2 className="text-2xl font-bold text-green-700 text-center">Submit Soil Data</h2>

        {/* Location Input with Suggestions */}
        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Location</label>
          <input
            type="text"
            name="location"
            value={formData.location}
            onChange={handleChange}
            className={`w-full border rounded-lg px-4 py-2 focus:ring-2 ${
              errors.location ? 'border-red-500' : 'focus:ring-green-400'
            }`}
            placeholder="Start typing a city..."
            autoComplete="off"
          />
          {errors.location && <p className="text-red-500 text-sm mt-1">{errors.location}</p>}
          {suggestions.length > 0 && (
            <ul className="absolute z-10 bg-white border rounded-md mt-1 w-full max-h-48 overflow-y-auto shadow-md">
              {suggestions.map((sug, idx) => (
                <li
                  key={idx}
                  onClick={() => handleLocationSelect(sug)}
                  className="px-4 py-2 hover:bg-green-100 cursor-pointer text-sm"
                >
                  {sug.name}
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Other Inputs */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Soil Type</label>
            <input
              type="text"
              name="soilType"
              value={formData.soilType}
              onChange={handleChange}
              className={`w-full border rounded-lg px-4 py-2 focus:ring-2 ${
                errors.soilType ? 'border-red-500' : 'focus:ring-green-400'
              }`}
              placeholder="e.g., Clay"
            />
            {errors.soilType && <p className="text-red-500 text-sm mt-1">{errors.soilType}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">pH Level</label>
            <input
              type="number"
              step="0.1"
              name="ph"
              value={formData.ph}
              onChange={handleChange}
              className={`w-full border rounded-lg px-4 py-2 focus:ring-2 ${
                errors.ph ? 'border-red-500' : 'focus:ring-green-400'
              }`}
              placeholder="e.g., 6.5"
            />
            {errors.ph && <p className="text-red-500 text-sm mt-1">{errors.ph}</p>}
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Moisture (%)</label>
            <input
              type="number"
              step="0.1"
              name="moisture"
              value={formData.moisture}
              onChange={handleChange}
              className={`w-full border rounded-lg px-4 py-2 focus:ring-2 ${
                errors.moisture ? 'border-red-500' : 'focus:ring-green-400'
              }`}
              placeholder="e.g., 40"
            />
            {errors.moisture && <p className="text-red-500 text-sm mt-1">{errors.moisture}</p>}
          </div>
        </div>

        {/* File Upload Section */}
        <div className="pt-4 border-t">
          <label className="block text-sm font-medium text-gray-700 mb-1">Upload File (Excel or PDF)</label>
          <input
            type="file"
            accept=".xlsx, .xls, .pdf"
            onChange={(e) => setFile(e.target.files?.[0] || null)}
            className="w-full border rounded-lg px-4 py-2"
          />
          <button
            type="button"
            onClick={handleFileUpload}
            className="mt-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold py-2 px-4 rounded-lg transition"
          >
            Upload & Parse File
          </button>
        </div>

        <button
          type="submit"
          className="w-full mt-6 bg-green-600 hover:bg-green-700 text-white font-semibold py-2 px-4 rounded-lg transition"
        >
          Submit Soil Data
        </button>
      </form>
    </div>
  );
}
