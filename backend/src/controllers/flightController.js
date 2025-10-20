import Flight from "../models/Flight.js";
import moment from "moment-timezone";

export const searchFlights = async (req, res) => {
  try {
    const { from, to, date } = req.query;

    // 验证参数
    if (!from || !to || !date) {
      return res.status(400).json({
        error: "Missing required parameters: from, to, or date",
      });
    }

    // 验证日期格式
    if (!moment(date, "YYYY-MM-DD", true).isValid()) {
      return res.status(400).json({
        error: "Invalid date format. Please use YYYY-MM-DD",
      });
    }

    // 计算日期范围（考虑新西兰时区）
    const startOfDay = moment.tz(date, 'Pacific/Auckland').startOf("day").utc().toDate();
    const endOfDay = moment.tz(date, 'Pacific/Auckland').endOf("day").utc().toDate();

    // 查询数据库
    const flights = await Flight.find({
      departureAirport: from,
      arrivalAirport: to,
      departureTime: {
        $gte: startOfDay,
        $lte: endOfDay,
      },
    }).sort({ departureTime: 1 }); // 按起飞时间升序排序

    // 定义枢纽机场
    const hubs = ["NZNE", "NZTL"];
    
    // 判断是否为直飞航班（起点或终点是枢纽）
    const flightsWithType = flights.map(flight => ({
      ...flight.toObject(),
      isDirect: hubs.includes(from) || hubs.includes(to),
      transferInfo: null
    }));

    res.json(flightsWithType);
  } catch (error) {
    console.error("Error searching flights:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};

export const getAllFlights = async (req, res) => {
  try {
    // 从MongoDB获取所有航班
    const flights = await Flight.find({})
      .sort({ departureTime: 1 }) // 默认按起飞时间升序排序
      .limit(1000); // 限制最大返回1000条记录防止性能问题

    // 定义枢纽机场
    const hubs = ["NZNE", "NZTL"];
    
    // 为每个航班添加类型信息
    const flightsWithType = flights.map(flight => ({
      ...flight.toObject(),
      isDirect: hubs.includes(flight.departureAirport) || hubs.includes(flight.arrivalAirport),
      transferInfo: null
    }));

    // 返回成功响应
    res.status(200).json(flightsWithType);
  } catch (error) {
    // 错误处理
    console.error("Error fetching flights:", error);
    res.status(500).json({
      success: false,
      message: "Failed to fetch flights",
      error: error.message,
    });
  }
};

/**
 * 根据ID获取单个航班详情
 */
export const getFlightById = async (req, res) => {
  try {
    // 从路由参数获取航班ID
    const flightId = req.params.id;
    console.log(`Fetching flight with ID: ${flightId}`);

    // 从MongoDB查询航班
    const flight = await Flight.findById(flightId);

    // 如果航班不存在
    if (!flight) {
      return res.status(404).json({
        success: false,
        message: `Flight with ID ${flightId} not found`,
      });
    }

    // 定义枢纽机场
    const hubs = ["NZNE", "NZTL"];
    
    // 为航班添加类型信息
    const flightWithType = {
      ...flight.toObject(),
      isDirect: hubs.includes(flight.departureAirport) || hubs.includes(flight.arrivalAirport),
      transferInfo: null
    };

    // 返回成功响应
    res.status(200).json(flightWithType);
  } catch (error) {
    // 错误处理
    console.error(`Error fetching flight with ID ${req.params.id}:`, error);

    // 处理无效ID格式
    if (error.name === "CastError") {
      return res.status(400).json({
        success: false,
        message: "Invalid flight ID format",
      });
    }

    res.status(500).json({
      success: false,
      message: "Failed to fetch flight",
      error: error.message,
    });
  }
};

// 搜索包含中转的航班
export const searchFlightsWithTransfers = async (req, res) => {
  try {
    const { from, to, date } = req.query;

    // 验证参数
    if (!from || !to || !date) {
      return res.status(400).json({
        error: "Missing required parameters: from, to, or date",
      });
    }

    // 验证日期格式
    if (!moment(date, "YYYY-MM-DD", true).isValid()) {
      return res.status(400).json({
        error: "Invalid date format. Please use YYYY-MM-DD",
      });
    }

    // 计算日期范围（考虑新西兰时区）
    const startOfDay = moment.tz(date, 'Pacific/Auckland').startOf("day").utc().toDate();
    const endOfDay = moment.tz(date, 'Pacific/Auckland').endOf("day").utc().toDate();

    // 定义枢纽机场
    const hubs = ["NZNE", "NZTL"];

    // 首先搜索直飞航班（包括有经停点的航班）
    const directFlights = await Flight.find({
      departureAirport: from,
      arrivalAirport: to,
      departureTime: {
        $gte: startOfDay,
        $lte: endOfDay,
      },
    }).sort({ departureTime: 1 });

    console.log(`🔍 Found ${directFlights.length} direct flights from ${from} to ${to}`);

    // 处理直飞航班，包括有经停点的航班
    const processedDirectFlights = directFlights.map(flight => {
      const flightObj = flight.toObject();
      
      // 如果航班有经停点，标记为非直飞
      if (flightObj.stops && flightObj.stops.length > 0) {
        return {
          ...flightObj,
          isDirect: false,
          transferInfo: {
            hubAirport: flightObj.stops[0].airport,
            transferTimeFormatted: `${flightObj.stops[0].durationMinutes} minutes`,
            totalTransferTime: flightObj.stops.reduce((total, stop) => total + stop.durationMinutes, 0)
          }
        };
      } else {
        return {
          ...flightObj,
          isDirect: true,
          transferInfo: null
        };
      }
    });

    // 如果起点或终点是枢纽，只返回直飞航班（包括经停航班）
    if (hubs.includes(from) || hubs.includes(to)) {
      return res.json(processedDirectFlights);
    }

    // 搜索需要中转的航班
    const transferOptions = [];

    for (const hub of hubs) {
      console.log(`🔍 Searching for transfers via hub: ${hub}`);
      
      // 第一段：从起点到枢纽
      const firstLeg = await Flight.find({
        departureAirport: from,
        arrivalAirport: hub,
        departureTime: {
          $gte: startOfDay,
          $lte: endOfDay,
        },
      }).sort({ departureTime: 1 });

      console.log(`  First leg (${from} → ${hub}): Found ${firstLeg.length} flights`);

      // 第二段：从枢纽到终点
      const secondLeg = await Flight.find({
        departureAirport: hub,
        arrivalAirport: to,
        departureTime: {
          $gte: startOfDay,
          $lte: endOfDay,
        },
      }).sort({ departureTime: 1 });

      console.log(`  Second leg (${hub} → ${to}): Found ${secondLeg.length} flights`);

      // 匹配可行的中转组合
      for (const first of firstLeg) {
        for (const second of secondLeg) {
          const firstArrival = moment.utc(first.arrivalTime);
          const secondDeparture = moment.utc(second.departureTime);
          
          // 确保中转时间至少30分钟，最多24小时
          const transferTimeMinutes = secondDeparture.diff(firstArrival, 'minutes');
          
          // 额外验证：确保第二段航班在第一段到达之后起飞
          if (transferTimeMinutes >= 30 && transferTimeMinutes <= 1440 && secondDeparture.isAfter(firstArrival)) {
            const totalPrice = first.price + second.price;
            const totalDuration = first.durationMinutes + second.durationMinutes + transferTimeMinutes;
            
            transferOptions.push({
              isDirect: false,
              transferInfo: {
                hubAirport: hub,
                transferTimeMinutes: transferTimeMinutes,
                transferTimeFormatted: `${Math.floor(transferTimeMinutes / 60)}h ${transferTimeMinutes % 60}m`
              },
              legs: [first, second],
              totalPrice: totalPrice,
              totalDuration: totalDuration,
              departureTime: first.departureTime,
              arrivalTime: second.arrivalTime,
              departureAirport: first.departureAirport,
              arrivalAirport: second.arrivalAirport,
              departureCity: first.departureCity,
              arrivalCity: second.arrivalCity,
              // 为前端兼容性添加这些字段
              _id: `transfer_${first._id}_${second._id}`,
              flightNumber: `${first.flightNumber} → ${second.flightNumber}`,
              aircraftModel: `${first.aircraftModel} → ${second.aircraftModel}`,
              availableSeats: Math.min(first.availableSeats, second.availableSeats),
              totalSeats: Math.min(first.totalSeats, second.totalSeats),
              price: totalPrice,
              durationMinutes: totalDuration
            });
          }
        }
      }
    }

    // 按总价格排序
    transferOptions.sort((a, b) => a.totalPrice - b.totalPrice);

    console.log(`📊 Total transfer options found: ${transferOptions.length}`);
    transferOptions.forEach((option, index) => {
      console.log(`  ${index + 1}. ${option.flightNumber} - NZD $${option.totalPrice} (${option.transferInfo.transferTimeFormatted} transfer)`);
    });

    // 合并直飞航班和转机航班
    const allFlights = [...processedDirectFlights, ...transferOptions];
    
    // 按出发时间排序
    allFlights.sort((a, b) => new Date(a.departureTime) - new Date(b.departureTime));

    console.log(`📊 Total flights found: ${allFlights.length} (${processedDirectFlights.length} direct + ${transferOptions.length} transfers)`);

    res.json(allFlights);
  } catch (error) {
    console.error("Error searching flights with transfers:", error);
    res.status(500).json({ error: "Internal server error" });
  }
};