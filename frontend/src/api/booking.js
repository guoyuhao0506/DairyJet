import axios from "axios";

const API_BASE_URL = "/api";
// 创建机票预订
export const createBooking = async (bookingData) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/bookings`, bookingData);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || "预订失败，请稍后重试");
  }
};

// 根据订单号获取预订详情
export const getBookingByReference = async (reference) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/bookings/${reference}`);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || "获取订单信息失败");
  }
};

// 构造预订数据的辅助函数
export const prepareBookingData = (
  flight,
  passenger,
  paymentMethod = "credit_card"
) => {
  return {
    flightId: flight._id,
    passenger: {
      name: passenger.name,
      email: passenger.email,
      phone: passenger.phone,
    },
    paymentMethod,
  };
};

// 获取用户历史订单
export const getUserBookings = async (userId) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/bookings/user/${userId}`);
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message || "Failed to fetch bookings"
    );
  }
};

// 取消订单
export const cancelBooking = async (reference) => {
  try {
    const response = await axios.post(
      `${API_BASE_URL}/bookings/${reference}/cancel`
    );
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message || "Failed to cancel booking"
    );
  }
};

// 创建多段航班预订
export const createMultiLegBooking = async (bookingData) => {
  try {
    const response = await axios.post(`${API_BASE_URL}/bookings/multi-leg`, bookingData);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || "多段航班预订失败，请稍后重试");
  }
};

// 根据订单号获取多段航班预订详情
export const getMultiLegBookingByReference = async (reference) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/bookings/multi-leg/${reference}`);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || "获取多段航班订单信息失败");
  }
};

// 获取用户多段航班预订列表
export const getUserMultiLegBookings = async (userId) => {
  try {
    const response = await axios.get(`${API_BASE_URL}/bookings/multi-leg/user/${userId}`);
    return response.data;
  } catch (error) {
    throw new Error(error.response?.data?.message || "获取多段航班预订列表失败");
  }
};

// 取消多段航班预订
export const cancelMultiLegBooking = async (reference) => {
  try {
    const response = await axios.post(
      `${API_BASE_URL}/bookings/multi-leg/${reference}/cancel`
    );
    return response.data;
  } catch (error) {
    throw new Error(
      error.response?.data?.message || "Failed to cancel multi-leg booking"
    );
  }
};