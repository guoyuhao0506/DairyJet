import React from "react";

const formatDuration = (minutes) => {
  const h = Math.floor(minutes / 60);
  const m = minutes % 60;
  if (h === 0) return `${m} min`;
  if (m === 0) return `${h} h`;
  return `${h} h ${m} min`;
};

const FlightCard = ({ flight, onBook }) => {
  const departureTime = new Date(flight.departureTime).toLocaleString("en-NZ", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: flight.departureTimezone,
  });

  const arrivalTime = new Date(flight.arrivalTime).toLocaleString("en-AU", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: flight.arrivalTimezone,
  });

  // 检查是否为中转航班（包含经停点）
  const isTransferFlight = flight.isDirect === false && (flight.transferInfo || (flight.stops && flight.stops.length > 0));

  return (
    <div className={`rounded-2xl shadow-lg overflow-hidden transition hover:shadow-xl p-4 flex flex-col md:flex-row md:items-start ${
      isTransferFlight 
        ? 'bg-gradient-to-r from-blue-50 to-indigo-50 border-2 border-blue-200' 
        : 'bg-white border border-gray-100'
    }`}>
      {/* 左侧：图片和航班类型标识 */}
      <div className="relative">
        <img
          src={flight.routeImage || (flight.legs && flight.legs[0]?.routeImage)}
          alt={flight.aircraftModel}
          className="w-full md:w-52 h-40 object-cover rounded-lg"
        />
        {/* 航班类型标签 */}
        <div className={`absolute top-2 left-2 px-3 py-1 rounded-full text-xs font-bold ${
          isTransferFlight 
            ? 'bg-blue-600 text-white' 
            : 'bg-green-600 text-white'
        }`}>
          {isTransferFlight ? '🔄 TRANSFER' : '✈️ DIRECT'}
        </div>
      </div>

      {/* 中间：航班信息 */}
      <div className="flex-1 px-4 mt-4 md:mt-0">
        <div className="flex items-center gap-2 mb-2">
          <h3 className="text-xl font-bold text-indigo-700">
            {flight.departureCity} → {flight.arrivalCity}
          </h3>
          {isTransferFlight && (
            <span className="text-xs bg-blue-100 text-blue-800 px-2 py-1 rounded-full font-medium">
              Multi-leg
            </span>
          )}
        </div>
        
        {/* 中转航班特殊显示 */}
        {isTransferFlight ? (
          <div className="mt-2">
            <p className="text-sm text-gray-500 mb-3">
              <span className="font-medium">{flight.flightNumber}</span>
              &nbsp;|&nbsp; {flight.aircraftModel}
            </p>
            
            {/* 经停点信息卡片 */}
            <div className="bg-blue-100 rounded-lg border-2 border-blue-300 p-4 mb-3">
              <div className="flex items-center gap-2 mb-2">
                <span className="text-lg">🔄</span>
                <p className="text-sm font-bold text-blue-900">
                  {flight.stops && flight.stops.length > 0 
                    ? `Stops via ${flight.stops.map(stop => stop.city).join(', ')}`
                    : flight.transferInfo 
                      ? `Transfer via ${flight.transferInfo.hubAirport}`
                      : 'Multi-leg Flight'
                  }
                </p>
              </div>
              
              {/* 显示经停点详细信息 */}
              {flight.stops && flight.stops.length > 0 && (
                <div className="mt-2 space-y-2">
                  {flight.stops.map((stop, index) => (
                    <div key={index} className="text-xs text-blue-800 bg-blue-50 px-3 py-2 rounded">
                      <div className="flex justify-between items-center">
                        <span className="font-medium">Stop {index + 1}: {stop.city} ({stop.airport})</span>
                        <span className="text-blue-600">{stop.durationMinutes}min</span>
                      </div>
                      <div className="text-blue-700 mt-1">
                        Arrive: {new Date(stop.arrivalTime).toLocaleString("en-NZ", {
                          timeStyle: "short",
                          timeZone: stop.timezone
                        })}
                        &nbsp;|&nbsp;
                        Depart: {new Date(stop.departureTime).toLocaleString("en-NZ", {
                          timeStyle: "short", 
                          timeZone: stop.timezone
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
              
              {/* 显示传统中转信息（向后兼容） */}
              {flight.transferInfo && (
                <div>
                  <p className="text-xs text-blue-700 mb-2">
                    Transfer time: {flight.transferInfo.transferTimeFormatted}
                  </p>
                  
                  {/* 显示航班段信息 */}
                  {flight.legs && flight.legs.length > 0 && (
                    <div className="mt-2 space-y-1">
                      {flight.legs.map((leg, index) => (
                        <div key={index} className="text-xs text-blue-800 bg-blue-50 px-2 py-1 rounded">
                          <span className="font-medium">Leg {index + 1}:</span> {leg.flightNumber} 
                          ({leg.departureAirport} → {leg.arrivalAirport})
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        ) : (
          <p className="text-sm text-gray-500 mt-1">
            Flight <span className="font-medium">{flight.flightNumber}</span>
            &nbsp;|&nbsp; {flight.aircraftModel}
          </p>
        )}

        {/* 时间信息 */}
        <div className="bg-gray-50 rounded-lg p-3 mt-2">
          <p className="text-gray-600 text-sm">
            🛫 <strong>{departureTime}</strong> ({flight.departureAirport})
          </p>
          <p className="text-gray-600 text-sm">
            🛬 <strong>{arrivalTime}</strong> ({flight.arrivalAirport})
          </p>
          <p className="text-gray-600 text-sm mt-1">
            ⏱ Duration: <strong>{formatDuration(flight.durationMinutes)}</strong>
            &nbsp;|&nbsp; 💺 Seats:{" "}
            <strong>
              {flight.availableSeats}/{flight.totalSeats}
            </strong>
          </p>
        </div>
        
        {/* 价格信息 */}
        <div className="mt-3">
          {isTransferFlight ? (
            <div className="bg-green-50 border border-green-200 rounded-lg p-3">
              <p className="text-lg font-bold text-green-700">
                Total Price: NZD ${flight.totalPrice?.toLocaleString() || flight.price?.toLocaleString()}
              </p>
              <p className="text-xs text-green-600 mt-1">
                Includes all flight segments
              </p>
            </div>
          ) : (
            <p className="text-lg font-bold text-indigo-600">
              NZD ${flight.price?.toLocaleString()}
            </p>
          )}
        </div>
      </div>

      {/* 右侧：预订按钮 */}
      <div className="md:self-start mt-4 md:mt-0">
        <button
          onClick={onBook}
          className={`flex items-center gap-2 px-4 py-2 rounded-full shadow hover:scale-105 transition-transform text-white font-medium ${
            isTransferFlight
              ? 'bg-gradient-to-r from-blue-600 to-indigo-600'
              : 'bg-gradient-to-r from-green-500 to-emerald-500'
          }`}
        >
          {isTransferFlight ? '🔄 Book Transfer' : '✈️ Book Direct'}
        </button>
      </div>
    </div>
  );
};

export default FlightCard;
