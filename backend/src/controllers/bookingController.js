import Invoice from "../models/Invoice.js";
import Flight from "../models/Flight.js";
import MultiLegBooking from "../models/MultiLegBooking.js";

// 创建订单
export const createBooking = async (req, res) => {
  try {
    const { userId, flightId, passenger, paymentMethod } = req.body;

    // 检查航班是否存在
    const flight = await Flight.findById(flightId);
    if (!flight) {
      return res.status(404).json({ message: "航班不存在" });
    }

    // 检查座位是否还有剩余
    if (flight.availableSeats <= 0) {
      return res.status(400).json({ message: "该航班已无可用座位" });
    }

    // 计算价格（基础价格 + 15% 税费）
    const basePrice = flight.price;
    const tax = basePrice * 0.15;
    const total = basePrice + tax;

    // 创建发票
    const invoice = new Invoice({
      reference: `INV${Date.now()}`,
      userId,
      flightId: flight._id,
      flightNumber: flight.flightNumber,
      departureCity: flight.departureCity,
      arrivalCity: flight.arrivalCity,
      departureTime: flight.departureTime,
      arrivalTime: flight.arrivalTime,
      departureAirport: flight.departureAirport,
      arrivalAirport: flight.arrivalAirport,
      price: {
        basePrice,
        tax,
        total,
      },
      passenger,
      payment: {
        method: paymentMethod || "credit_card",
        status: "pending",
      },
    });

    // 保存订单
    await invoice.save();

    // 更新航班座位数
    await Flight.findByIdAndUpdate(flightId, {
      $inc: { availableSeats: -1 },
    });

    res.status(201).json({
      message: "订票成功",
      invoice,
    });
  } catch (error) {
    console.error("创建订单错误:", error);
    res.status(500).json({
      message: "订单创建失败",
      error: error.message,
    });
  }
};

// 获取订单详情
export const getBookingByReference = async (req, res) => {
  try {
    const { reference } = req.params;
    const invoice = await Invoice.findOne({ reference }).populate("flightId");

    if (!invoice) {
      return res.status(404).json({ message: "订单不存在" });
    }

    res.json(invoice);
  } catch (error) {
    console.error("获取订单错误:", error);
    res.status(500).json({
      message: "获取订单失败",
      error: error.message,
    });
  }
};

// 获取用户订单列表
export const getUserBookings = async (req, res) => {
  try {
    const { userId } = req.params;

    const bookings = await Invoice.find({ userId })
      .sort({ createdAt: -1 })
      .populate("flightId");

    res.json(bookings);
  } catch (error) {
    console.error("获取用户订单错误:", error);
    res.status(500).json({
      message: "获取订单失败",
      error: error.message,
    });
  }
};

// 获取用户多段航班订单列表
export const getUserMultiLegBookings = async (req, res) => {
  try {
    const { userId } = req.params;

    const bookings = await MultiLegBooking.find({ userId })
      .sort({ createdAt: -1 })
      .populate("legs.flightId");

    res.json(bookings);
  } catch (error) {
    console.error("获取用户多段航班订单错误:", error);
    res.status(500).json({
      message: "获取多段航班订单失败",
      error: error.message,
    });
  }
};

// 创建多段航班订单
export const createMultiLegBooking = async (req, res) => {
  try {
    const { userId, legs, passenger, paymentMethod, transferInfo } = req.body;

    // 验证参数
    if (!legs || !Array.isArray(legs) || legs.length < 2) {
      return res.status(400).json({ message: "多段航班至少需要两段" });
    }

    // 检查所有航班是否存在且有座位
    const flightIds = legs.map(leg => leg.flightId);
    const flights = await Flight.find({ _id: { $in: flightIds } });
    
    if (flights.length !== flightIds.length) {
      return res.status(404).json({ message: "部分航班不存在" });
    }

    // 检查座位可用性
    for (const flight of flights) {
      if (flight.availableSeats <= 0) {
        return res.status(400).json({ message: `航班 ${flight.flightNumber} 已无可用座位` });
      }
    }

    // 计算总价格
    const basePrice = flights.reduce((sum, flight) => sum + flight.price, 0);
    const tax = basePrice * 0.15;
    const total = basePrice + tax;

    // 创建多段航班订单
    const multiLegBooking = new MultiLegBooking({
      reference: `MLB${Date.now()}`,
      userId,
      legs: legs.map((leg, index) => ({
        flightId: leg.flightId,
        flightNumber: flights[index].flightNumber,
        departureAirport: flights[index].departureAirport,
        arrivalAirport: flights[index].arrivalAirport,
        departureCity: flights[index].departureCity,
        arrivalCity: flights[index].arrivalCity,
        departureTime: flights[index].departureTime,
        arrivalTime: flights[index].arrivalTime,
        durationMinutes: flights[index].durationMinutes,
        price: flights[index].price,
      })),
      totalPrice: {
        basePrice,
        tax,
        total,
      },
      passenger,
      payment: {
        method: paymentMethod || "credit_card",
        status: "pending",
      },
      transferInfo,
    });

    // 保存订单
    await multiLegBooking.save();

    // 更新所有航班的座位数
    for (const flightId of flightIds) {
      await Flight.findByIdAndUpdate(flightId, {
        $inc: { availableSeats: -1 },
      });
    }

    res.status(201).json({
      message: "多段航班订票成功",
      booking: multiLegBooking,
    });
  } catch (error) {
    console.error("创建多段航班订单错误:", error);
    res.status(500).json({
      message: "多段航班订单创建失败",
      error: error.message,
    });
  }
};

// 获取多段航班订单详情
export const getMultiLegBookingByReference = async (req, res) => {
  try {
    const { reference } = req.params;
    const booking = await MultiLegBooking.findOne({ reference }).populate("legs.flightId");

    if (!booking) {
      return res.status(404).json({ message: "多段航班订单不存在" });
    }

    res.json(booking);
  } catch (error) {
    console.error("获取多段航班订单错误:", error);
    res.status(500).json({
      message: "获取多段航班订单失败",
      error: error.message,
    });
  }
};

// 取消订单
export const cancelBooking = async (req, res) => {
  try {
    const { reference } = req.params;

    // 查找订单
    const invoice = await Invoice.findOne({ reference });

    if (!invoice) {
      return res.status(404).json({ message: "订单不存在" });
    }

    // 检查订单是否已经取消
    if (invoice.status === "cancelled") {
      return res.status(400).json({ message: "订单已经取消" });
    }

    // 更新订单状态
    invoice.status = "cancelled";
    await invoice.save();

    // 恢复航班座位
    await Flight.findByIdAndUpdate(invoice.flightId, {
      $inc: { availableSeats: 1 },
    });

    res.json({
      message: "订单已取消",
      invoice,
    });
  } catch (error) {
    console.error("取消订单错误:", error);
    res.status(500).json({
      message: "取消订单失败",
      error: error.message,
    });
  }
};

// 取消多段航班订单
export const cancelMultiLegBooking = async (req, res) => {
  try {
    const { reference } = req.params;

    // 查找多段航班订单
    const booking = await MultiLegBooking.findOne({ reference });

    if (!booking) {
      return res.status(404).json({ message: "多段航班订单不存在" });
    }

    // 检查订单是否已经取消
    if (booking.status === "cancelled") {
      return res.status(400).json({ message: "订单已经取消" });
    }

    // 更新订单状态
    booking.status = "cancelled";
    await booking.save();

    // 恢复所有航班的座位
    for (const leg of booking.legs) {
      await Flight.findByIdAndUpdate(leg.flightId, {
        $inc: { availableSeats: 1 },
      });
    }

    res.json({
      message: "多段航班订单已取消",
      booking,
    });
  } catch (error) {
    console.error("取消多段航班订单错误:", error);
    res.status(500).json({
      message: "取消多段航班订单失败",
      error: error.message,
    });
  }
};
