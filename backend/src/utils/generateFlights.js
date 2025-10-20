// utils/generateFlights.js
import mongoose from "mongoose";
import dotenv from "dotenv";
dotenv.config();
const MONGODB_URI =
  process.env.MONGODB_URI ||
  "mongodb+srv://columbusk:columbusk@cluster0.g8i2ghp.mongodb.net/airline?retryWrites=true&w=majority&appName=Cluster0";

mongoose
  .connect(MONGODB_URI)
  .then(() => console.log("✅ Connected to MongoDB"))
  .catch((err) => console.error("❌ MongoDB connection error:", err));

import Route from "../models/Route.js";
import Aircraft from "../models/Aircraft.js";
import Airport from "../models/Airport.js";
import Flight from "../models/Flight.js";
import moment from "moment-timezone";
import calculateFlightPrice from "./price.js";

const generateFlightsFor30Days = async () => {
  const routes = await Route.find();
  const aircrafts = await Aircraft.find();
  const airports = await Airport.find();

  const flights = [];
  const dayNameToNumber = {
    Sunday: 0,
    Monday: 1,
    Tuesday: 2,
    Wednesday: 3,
    Thursday: 4,
    Friday: 5,
    Saturday: 6,
  };

  for (const route of routes) {
    const fromAirport = airports.find((a) => a.icao_code === route.from);
    const toAirport = airports.find((a) => a.icao_code === route.to);
    const aircraft = aircrafts.find((a) => a.aircraftId === route.aircraftId);

    if (!fromAirport || !toAirport || !aircraft) continue;

    for (let i = 0; i < 30; i++) {
      const baseDate = moment().add(i, "days").startOf("day");

      const createFlight = async (type) => {
        const isDeparture = type === "departure";
        const days = isDeparture ? route.days : route.returnDays;
        const numericDays = (days || []).map((day) => dayNameToNumber[day]);
        const dow = baseDate.day();

        if (!numericDays.includes(dow)) return;

        // 确定出发和到达机场
        const depAirport = isDeparture ? fromAirport : toAirport;
        const arrAirport = isDeparture ? toAirport : fromAirport;

        // 获取经停点配置
        const stops = route.stops || { departure: [], return: [] };
        const routeStops = isDeparture ? stops.departure : stops.return;
        const isDirect = routeStops.length === 0;

        // 设置本地时间 - 为转机航班优化时间安排
        const hourOffset = Math.floor(Math.random() * 4); // 0-3小时随机偏移
        const baseHour = isDeparture ? 8 : 14; // 出发航班8点，返程航班14点
        const depTimeLocal = baseDate
          .clone()
          .tz(depAirport.timezone)
          .set({
            hour: baseHour + hourOffset,
            minute: Math.floor(Math.random() * 4) * 15, // 0, 15, 30, 45分钟
            second: 0,
            millisecond: 0,
          });

        // 转换为UTC时间
        let currentTimeUTC = depTimeLocal.clone().utc();
        const flightStops = [];
        let totalFlightTime = 0;

        // 处理经停点
        if (!isDirect) {
          const stopDuration = route.stopDurationMinutes || 30;
          
          for (let i = 0; i < routeStops.length; i++) {
            const stopAirportCode = routeStops[i];
            const stopAirport = airports.find(a => a.icao_code === stopAirportCode);
            
            if (stopAirport) {
              // 计算到经停点的飞行时间（简化计算，实际应该根据距离）
              const segmentTime = Math.floor(route.flightTimeMinutes / (routeStops.length + 1));
              const arrivalTimeUTC = currentTimeUTC.clone().add(segmentTime, "minutes");
              const departureTimeUTC = arrivalTimeUTC.clone().add(stopDuration, "minutes");
              
              flightStops.push({
                airport: stopAirportCode,
                city: stopAirport.name,
                timezone: stopAirport.timezone,
                arrivalTime: arrivalTimeUTC.toDate(),
                departureTime: departureTimeUTC.toDate(),
                durationMinutes: stopDuration
              });
              
              currentTimeUTC = departureTimeUTC;
              totalFlightTime += segmentTime + stopDuration;
            }
          }
        }

        // 计算最终到达时间
        const finalSegmentTime = isDirect ? route.flightTimeMinutes : Math.floor(route.flightTimeMinutes / (routeStops.length + 1));
        const arrTimeUTC = currentTimeUTC.clone().add(finalSegmentTime, "minutes");
        totalFlightTime += finalSegmentTime;

        // 转换为到达机场的本地时间
        const arrTimeLocal = arrTimeUTC.clone().tz(arrAirport.timezone);

        flights.push({
          flightNumber: `FL${Math.floor(1000 + Math.random() * 9000)}`,
          routeId: route._id,
          // 添加价格字段
          price: calculateFlightPrice(totalFlightTime, aircraft.model),
          aircraftId: aircraft.aircraftId,
          aircraftModel: aircraft.model,
          aircraftImage: aircraft.image,
          routeImage: route.image,
          departureCity: depAirport.name, // 使用机场数据中的name字段
          arrivalCity: arrAirport.name, // 使用机场数据中的name字段
          departureAirport: depAirport.icao_code,
          arrivalAirport: arrAirport.icao_code,
          // 新增时区字段 - 前端可以直接使用
          departureTimezone: depAirport.timezone,
          arrivalTimezone: arrAirport.timezone,
          // 时间字段存储UTC时间
          departureTime: depTimeLocal.clone().utc().toDate(),
          arrivalTime: arrTimeUTC.toDate(),
          durationMinutes: totalFlightTime,
          totalSeats: aircraft.capacity,
          availableSeats: aircraft.capacity,
          type,
          stops: flightStops,
          isDirect,
          createdAt: new Date(),
        });
      };

      await createFlight("departure");
      await createFlight("return");
    }
  }

  await Flight.deleteMany({ departureTime: { $gte: new Date() } });
  await Flight.insertMany(flights);
};

generateFlightsFor30Days()
  .then(() => {
    console.log("✅ Flights generated successfully with timezone data");
    mongoose.connection.close();
  })
  .catch((err) => {
    console.error("❌ Error generating flights:", err);
    mongoose.connection.close();
  });

export default generateFlightsFor30Days;
