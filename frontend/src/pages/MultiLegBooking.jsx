import React, { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { createMultiLegBooking } from "../api/booking";
import { fetchRandomUser } from "../api/user";

const MultiLegBooking = () => {
  const { flightData } = useParams(); // 从URL参数获取航班数据
  const navigate = useNavigate();

  const [flight, setFlight] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const storedUser = JSON.parse(localStorage.getItem("user") || "null");
  
  const [passenger, setPassenger] = useState({
    name: storedUser
      ? `${storedUser.title} ${storedUser.first_name} ${storedUser.last_name}`
      : "",
    email: storedUser ? storedUser.email : "",
    phone: storedUser ? storedUser.phone : "",
  });
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    try {
      // 从URL参数解析航班数据
      const decodedFlightData = JSON.parse(decodeURIComponent(flightData));
      setFlight(decodedFlightData);
      console.log("Multi-leg flight data:", decodedFlightData);
    } catch (err) {
      setError("Invalid flight data");
    } finally {
      setLoading(false);
    }
  }, [flightData]);

  const handlePhoneChange = (e) => {
    setPassenger((p) => ({ ...p, phone: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsSubmitting(true);

    try {
      // 验证用户是否登录
      if (!storedUser?._id) {
        throw new Error("Please go to home page to login first");
      }

      // 验证航班是否还有座位
      if (flight.availableSeats <= 0) {
        throw new Error("Sorry, no seats available for this flight");
      }

      // 验证手机号
      if (!passenger.phone) {
        throw new Error("Please enter your phone number");
      }

      // 准备多段航班预订数据
      const bookingData = {
        userId: storedUser._id,
        legs: flight.legs.map(leg => ({
          flightId: leg._id,
        })),
        passenger: {
          name: passenger.name,
          email: passenger.email,
          phone: passenger.phone,
        },
        paymentMethod: "credit_card",
        transferInfo: flight.transferInfo,
      };

      // 创建多段航班预订
      const response = await createMultiLegBooking(bookingData);

      // 预订成功
      alert("Multi-leg flight booking successful!");
      navigate(`/invoice/${response.booking.reference}`);
    } catch (error) {
      console.error("Multi-leg booking failed:", error);
      alert(error.message || "Booking failed, please try again later");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <p className="p-6">Loading...</p>;
  if (error || !flight) return <p className="p-6 text-red-600">{error}</p>;

  const depTime = new Date(flight.departureTime?.$date || flight.departureTime);
  const arrTime = new Date(flight.arrivalTime?.$date || flight.arrivalTime);

  const depLocal = depTime.toLocaleString("en-US", {
    timeZone: flight.departureTimezone,
  });
  const arrLocal = arrTime.toLocaleString("en-US", {
    timeZone: flight.arrivalTimezone,
  });

  return (
    <div className="max-w-4xl mx-auto mt-10 p-6 border border-gray-200 rounded-2xl shadow-sm bg-white space-y-6">
      {/* 顶部用户信息 */}
      {storedUser && (
        <div className="mb-4 p-4 bg-blue-100/40 border border-blue-200 rounded-lg">
          <p className="text-gray-700">
            👤 <strong>{passenger.name}</strong>
          </p>
          <p className="text-gray-600">📧 {passenger.email}</p>
        </div>
      )}

      {/* 页面标题 */}
      <h1 className="text-3xl font-bold text-gray-800 mb-4">
        ✈️ Multi-Leg Flight Booking
      </h1>

      {/* 价格展示 */}
      <div className="bg-blue-50 border border-blue-100 p-5 rounded-xl text-center">
        <p className="text-3xl font-bold text-blue-600">
          NZD ${flight.totalPrice?.toLocaleString() || flight.price?.toLocaleString()}
        </p>
        <p className="text-sm text-gray-500 mt-1">All taxes included</p>
      </div>

      {/* 航班详情 */}
      <div className="bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200 p-6 rounded-xl">
        <div className="flex items-center gap-3 mb-6">
          <span className="text-2xl">🔄</span>
          <h3 className="text-xl font-bold text-blue-900">Multi-Leg Flight Details</h3>
          <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-sm font-medium">
            Transfer Flight
          </span>
        </div>
        
        {/* 中转信息 */}
        {flight.transferInfo && (
          <div className="mb-6 p-4 bg-blue-100 rounded-lg border-2 border-blue-300">
            <div className="flex items-center gap-2 mb-2">
              <span className="text-lg">🛫</span>
              <p className="text-lg font-bold text-blue-900">
                Transfer via {flight.transferInfo.hubAirport}
              </p>
            </div>
            <p className="text-sm text-blue-700">
              Transfer time: {flight.transferInfo.transferTimeFormatted}
            </p>
          </div>
        )}

        {/* 航班段信息 */}
        {flight.legs && flight.legs.map((leg, index) => (
          <div key={index} className="mb-4 p-4 bg-white rounded-lg border border-gray-200 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <span className="bg-blue-600 text-white px-2 py-1 rounded-full text-xs font-bold">
                Leg {index + 1}
              </span>
              <p className="font-bold text-gray-800">
                {leg.flightNumber} ({leg.aircraftModel})
              </p>
            </div>
            
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <p className="text-sm font-medium text-gray-700 mb-1">Departure</p>
                <p className="text-sm text-gray-600">
                  {leg.departureCity} ({leg.departureAirport})
                </p>
              </div>
              <div>
                <p className="text-sm font-medium text-gray-700 mb-1">Arrival</p>
                <p className="text-sm text-gray-600">
                  {leg.arrivalCity} ({leg.arrivalAirport})
                </p>
              </div>
            </div>
            
            <div className="mt-3 flex justify-between items-center">
              <p className="text-sm text-gray-500">
                Duration: {Math.floor(leg.durationMinutes / 60)}h {leg.durationMinutes % 60}m
              </p>
              <p className="text-sm font-medium text-green-600">
                NZD ${leg.price?.toLocaleString()}
              </p>
            </div>
          </div>
        ))}

        {/* 总览信息 */}
        <div className="bg-white rounded-lg border border-gray-200 p-4 mt-4">
          <h4 className="font-bold text-gray-800 mb-3">Flight Summary</h4>
          <div className="grid grid-cols-2 gap-4 text-sm">
            <div>
              <p className="font-medium text-gray-700 mb-1">Total Duration</p>
              <p className="text-lg font-bold text-blue-600">
                ⏱ {Math.floor(flight.durationMinutes / 60)}h{" "}
                {flight.durationMinutes % 60}m
              </p>
            </div>
            <div>
              <p className="font-medium text-gray-700 mb-1">Available Seats</p>
              <p className="text-lg font-bold text-green-600">
                💺 {flight.availableSeats}/{flight.totalSeats}
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* 起降信息 */}
      <div className="bg-gray-50 border border-gray-100 p-5 rounded-xl text-sm space-y-3">
        <div>
          <p className="font-medium text-gray-800">🛫 Departure</p>
          <p>{depLocal}</p>
          <p className="text-gray-500">
            {flight.departureAirport} ({flight.departureTimezone})
          </p>
        </div>
        <div>
          <p className="font-medium text-gray-800">🛬 Arrival</p>
          <p>{arrLocal}</p>
          <p className="text-gray-500">
            {flight.arrivalAirport} ({flight.arrivalTimezone})
          </p>
        </div>
      </div>

      {/* 表单填写 */}
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Name
          </label>
          <input
            type="text"
            value={passenger.name}
            readOnly
            className="w-full border border-gray-300 rounded-lg px-4 py-2 bg-gray-100 text-gray-700"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Email
          </label>
          <input
            type="email"
            value={passenger.email}
            readOnly
            className="w-full border border-gray-300 rounded-lg px-4 py-2 bg-gray-100 text-gray-700"
          />
        </div>
        <div>
          <label className="block text-sm font-medium text-gray-700">
            Phone number
          </label>
          <input
            type="tel"
            value={passenger.phone}
            onChange={handlePhoneChange}
            required
            className="w-full border border-gray-300 rounded-lg px-4 py-2 text-gray-700"
          />
        </div>
        <button
          type="submit"
          disabled={isSubmitting}
          className={`w-full py-3 rounded-lg font-semibold text-white transition ${
            isSubmitting
              ? "bg-gray-400 cursor-not-allowed"
              : "bg-blue-600 hover:bg-blue-700"
          }`}
        >
          {isSubmitting ? "Processing..." : "✅ Confirm Multi-Leg Booking"}
        </button>
      </form>
    </div>
  );
};

export default MultiLegBooking;
