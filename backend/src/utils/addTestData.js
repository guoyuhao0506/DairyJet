// utils/addTestData.js - 添加测试数据用于hub transfer功能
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

const addTestData = async () => {
  try {
    // 1. 检查并添加机场
    const airportsToAdd = [
      {
        name: "Queenstown",
        airport_name: "Queenstown Airport",
        icao_code: "NZQN",
        country: "New Zealand",
        timezone: "Pacific/Auckland"
      },
      {
        name: "Sydney",
        airport_name: "Sydney Kingsford Smith Airport",
        icao_code: "YSSY",
        country: "Australia",
        timezone: "Australia/Sydney"
      }
    ];

    for (const airportData of airportsToAdd) {
      let airport = await Airport.findOne({ icao_code: airportData.icao_code });
      if (!airport) {
        airport = new Airport(airportData);
        await airport.save();
        console.log(`✅ Added ${airportData.name} Airport (${airportData.icao_code})`);
      } else {
        console.log(`✅ ${airportData.name} Airport (${airportData.icao_code}) already exists`);
      }
    }

    // 2. 检查并添加新的路线数据
    const newRoutes = [
      {
        routeName: "Queenstown to Lake Tekapo",
        description: "A daily service from Queenstown to Lake Tekapo using a Cirrus aircraft.",
        from: "NZQN",
        to: "NZTL",
        aircraftId: "SF50",
        days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        returnDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        departTime: "09:00",
        returnTime: "16:00",
        flightTimeMinutes: 90,
        type: "regional",
        image: "https://images.unsplash.com/photo-1506905925346-14b5e5b7f884?w=400"
      },
      {
        routeName: "Lake Tekapo to Dairy Flat",
        description: "A daily service from Lake Tekapo to Dairy Flat using a HondaJet.",
        from: "NZTL",
        to: "NZNE",
        aircraftId: "HJE",
        days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        returnDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        departTime: "11:00",
        returnTime: "14:00",
        flightTimeMinutes: 120,
        type: "regional",
        image: "https://images.unsplash.com/photo-1506905925346-14b5e5b7f884?w=400"
      },
      {
        routeName: "Palmerston North to Sydney",
        description: "A daily service from Palmerston North to Sydney with asymmetric stops. Outbound flights stop at Rotorua, while return flights are direct.",
        from: "NZNE",
        to: "YSSY",
        aircraftId: "HJE",
        days: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        returnDays: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
        departTime: "08:00",
        returnTime: "16:00",
        flightTimeMinutes: 300,
        type: "international",
        image: "https://images.unsplash.com/photo-1436491865332-7a61a109cc05?w=400",
        stops: {
          departure: ["NZRO"],
          return: []
        },
        stopDurationMinutes: 45
      }
    ];

    for (const routeData of newRoutes) {
      let existingRoute = await Route.findOne({ 
        from: routeData.from, 
        to: routeData.to 
      });
      
      if (!existingRoute) {
        const route = new Route(routeData);
        await route.save();
        console.log(`✅ Added route: ${routeData.routeName}`);
      } else {
        console.log(`✅ Route already exists: ${routeData.routeName}`);
      }
    }

    // 3. 生成未来7天的测试航班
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

      // 生成未来7天的航班
      for (let i = 0; i < 7; i++) {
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

          // 设置本地时间
          const depTimeLocal = baseDate
            .clone()
            .tz(depAirport.timezone)
            .set({
              hour: isDeparture ? 9 : 15,
              minute: 0,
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
                // 计算到经停点的飞行时间（简化计算）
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
            price: calculateFlightPrice(totalFlightTime, aircraft.model),
            aircraftId: aircraft.aircraftId,
            aircraftModel: aircraft.model,
            aircraftImage: aircraft.image,
            routeImage: route.image,
            departureCity: depAirport.name,
            arrivalCity: arrAirport.name,
            departureAirport: depAirport.icao_code,
            arrivalAirport: arrAirport.icao_code,
            departureTimezone: depAirport.timezone,
            arrivalTimezone: arrAirport.timezone,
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

    // 删除现有的未来航班并插入新的
    await Flight.deleteMany({ departureTime: { $gte: new Date() } });
    await Flight.insertMany(flights);
    console.log(`✅ Generated ${flights.length} test flights for the next 7 days`);

    console.log("\n🎯 Test Data Summary:");
    console.log("- Added Queenstown Airport (NZQN)");
    console.log("- Added Queenstown ↔ Lake Tekapo routes");
    console.log("- Added Lake Tekapo ↔ Dairy Flat routes");
    console.log("- Generated test flights for hub transfer testing");
    console.log("\n📋 Test Scenarios:");
    console.log("1. Search NZQN → NZNE (should show transfer via NZTL)");
    console.log("2. Search NZQN → NZTL (direct flight)");
    console.log("3. Search NZTL → NZNE (direct flight)");

  } catch (error) {
    console.error("❌ Error adding test data:", error);
  } finally {
    mongoose.connection.close();
  }
};

addTestData();
