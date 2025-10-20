import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import DatePicker from "react-datepicker";
import "react-datepicker/dist/react-datepicker.css";
import moment from "moment";

import { searchFlights, getAllFlights, searchFlightsWithTransfers } from "../api/flights";
import FlightCard from "../components/FlightCard";

const AIRPORTS = [
  { code: "NZCI", name: "Chatham Islands" },
  { code: "NZGB", name: "Claris" },
  { code: "NZNE", name: "Dairy Flat" },
  { code: "NZQN", name: "Queenstown" },
  { code: "NZRO", name: "Rotorua" },
  { code: "NZTL", name: "Lake Tekapo" },
  { code: "YMML", name: "Melbourne" },
  { code: "YSSY", name: "Sydney" },
];

const Search = () => {
  const [from, setFrom] = useState("NZNE");
  const [to, setTo] = useState("YMML");
  const [date, setDate] = useState(new Date());
  const [flights, setFlights] = useState([]);
  const [loading, setLoading] = useState(false);
  const [filter, setFilter] = useState("all"); // "all", "direct", "transfer"
  const navigate = useNavigate();

  // 页面加载时获取全部航班
  useEffect(() => {
    const fetchAllFlights = async () => {
      setLoading(true);
      const result = await getAllFlights();
      console.log("All flights fetched:", result);

      setFlights(result);
      setLoading(false);
    };
    fetchAllFlights();
  }, []);

  const handleSearch = async () => {
    if (!date) return;
    setLoading(true);
    const d = moment(date).format("YYYY-MM-DD");
    
    try {
      // 使用新的包含中转的搜索功能
      const result = await searchFlightsWithTransfers(from, to, d);
      setFlights(result);
    } catch (error) {
      console.error("Search error:", error);
      // 如果中转搜索失败，回退到普通搜索
      try {
        const result = await searchFlights(from, to, d);
        setFlights(result);
      } catch (fallbackError) {
        console.error("Fallback search error:", fallbackError);
        setFlights([]);
      }
    }
    
    setLoading(false);
  };

  // 所有机场都可以作为目的地
  const availableDestinations = AIRPORTS;

  // 过滤航班
  const filteredFlights = flights.filter(flight => {
    if (filter === "direct") return flight.isDirect === true;
    if (filter === "transfer") return flight.isDirect === false;
    return true; // "all"
  });

  // 统计航班类型
  const directCount = flights.filter(f => f.isDirect === true).length;
  const transferCount = flights.filter(f => f.isDirect === false).length;

  return (
    <div className="min-h-screen px-4 py-10 bg-gradient-to-br from-blue-50 to-white">
      <div className="max-w-4xl mx-auto bg-white p-8 rounded-2xl shadow-xl">
        <h2 className="text-4xl font-bold text-indigo-700 mb-8 text-center">
          ✈️ Search Your Flight
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-8">
          <div>
            <label className="block text-gray-700 font-medium mb-1">From</label>
            <select
              value={from}
              onChange={(e) => setFrom(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-400"
            >
              {AIRPORTS.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-gray-700 font-medium mb-1">To</label>
            <select
              value={to}
              onChange={(e) => setTo(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-400"
            >
              {availableDestinations.map((d) => (
                <option key={d.code} value={d.code}>
                  {d.name} ({d.code})
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-gray-700 font-medium mb-1">
              Departure Date
            </label>
            <DatePicker
              selected={date}
              onChange={(d) => setDate(d)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-400"
              dateFormat="yyyy-MM-dd"
            />
          </div>

          <div className="flex items-end">
            <button
              onClick={handleSearch}
              className="w-full bg-gradient-to-r from-indigo-500 to-purple-500 text-white font-semibold py-2 rounded-lg shadow hover:opacity-90 transition"
            >
              {loading ? "Searching..." : "Search"}
            </button>
          </div>
        </div>

        <div>
          {/* 航班统计和筛选器 */}
          {flights.length > 0 && (
            <div className="mb-6">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 mb-4">
                <h3 className="text-2xl font-semibold text-gray-800">
                  Available Flights ({flights.length})
                </h3>
                
                {/* 筛选器 */}
                <div className="flex gap-2">
                  <button
                    onClick={() => setFilter("all")}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                      filter === "all"
                        ? "bg-indigo-600 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    All ({flights.length})
                  </button>
                  <button
                    onClick={() => setFilter("direct")}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                      filter === "direct"
                        ? "bg-green-600 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    ✈️ Direct ({directCount})
                  </button>
                  <button
                    onClick={() => setFilter("transfer")}
                    className={`px-4 py-2 rounded-lg text-sm font-medium transition ${
                      filter === "transfer"
                        ? "bg-blue-600 text-white"
                        : "bg-gray-100 text-gray-700 hover:bg-gray-200"
                    }`}
                  >
                    🔄 Transfer ({transferCount})
                  </button>
                </div>
              </div>

              {/* 航班类型统计 */}
              <div className="flex gap-4 text-sm text-gray-600">
                {directCount > 0 && (
                  <div className="flex items-center gap-1">
                    <span className="w-3 h-3 bg-green-500 rounded-full"></span>
                    <span>{directCount} Direct flights</span>
                  </div>
                )}
                {transferCount > 0 && (
                  <div className="flex items-center gap-1">
                    <span className="w-3 h-3 bg-blue-500 rounded-full"></span>
                    <span>{transferCount} Transfer flights</span>
                  </div>
                )}
              </div>
            </div>
          )}

          {loading ? (
            <div className="text-center py-8">
              <div className="inline-block animate-spin rounded-full h-8 w-8 border-b-2 border-indigo-600"></div>
              <p className="mt-2 text-gray-600">Fetching flights...</p>
            </div>
          ) : filteredFlights.length > 0 ? (
            <div className="space-y-4">
              {filteredFlights.map((flight) => (
                <FlightCard
                  key={flight.flightNumber}
                  flight={flight}
                  onBook={() => {
                    if (flight.isDirect === false && flight.legs) {
                      // 多段航班，跳转到多段航班预订页面
                      const flightData = encodeURIComponent(JSON.stringify(flight));
                      navigate(`/multi-leg-booking/${flightData}`);
                    } else {
                      // 直飞航班，跳转到普通预订页面
                      navigate(`/booking/${flight._id}`);
                    }
                  }}
                />
              ))}
            </div>
          ) : flights.length > 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-500">
                No {filter === "all" ? "" : filter} flights found for the selected criteria.
              </p>
              <button
                onClick={() => setFilter("all")}
                className="mt-2 text-indigo-600 hover:text-indigo-800 font-medium"
              >
                Show all flights
              </button>
            </div>
          ) : (
            <div className="text-center py-8">
              <p className="text-gray-500">
                Please adjust search criteria and try again.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default Search;
