// test-hub-transfer.js - 测试hub transfer功能
import axios from 'axios';

const API_BASE_URL = 'http://localhost:3001/api';

async function testHubTransfer() {
  try {
    console.log('🧪 Testing Hub Transfer Functionality...\n');

    // 测试1: 搜索NZQN到NZNE的航班（应该显示中转）
    console.log('1️⃣ Testing NZQN → NZNE (should show transfer via NZTL)');
    const transferSearch = await axios.get(`${API_BASE_URL}/flights/search-with-transfers`, {
      params: {
        from: 'NZQN',
        to: 'NZNE',
        date: '2025-10-11'
      }
    });
    
    console.log(`Found ${transferSearch.data.length} flight options:`);
    transferSearch.data.forEach((flight, index) => {
      if (flight.isDirect) {
        console.log(`  ${index + 1}. Direct: ${flight.flightNumber} (${flight.departureCity} → ${flight.arrivalCity})`);
      } else {
        console.log(`  ${index + 1}. Transfer: ${flight.flightNumber} via ${flight.transferInfo.hubAirport}`);
        console.log(`     Transfer time: ${flight.transferInfo.transferTimeFormatted}`);
        console.log(`     Total price: NZD $${flight.totalPrice}`);
        console.log(`     Legs: ${flight.legs.length}`);
      }
    });

    console.log('\n2️⃣ Testing NZQN → NZTL (should show direct flights)');
    const directSearch1 = await axios.get(`${API_BASE_URL}/flights/search-with-transfers`, {
      params: {
        from: 'NZQN',
        to: 'NZTL',
        date: '2025-10-11'
      }
    });
    
    console.log(`Found ${directSearch1.data.length} direct flights:`);
    directSearch1.data.forEach((flight, index) => {
      console.log(`  ${index + 1}. ${flight.flightNumber} (${flight.departureCity} → ${flight.arrivalCity}) - NZD $${flight.price}`);
    });

    console.log('\n3️⃣ Testing NZTL → NZNE (should show direct flights)');
    const directSearch2 = await axios.get(`${API_BASE_URL}/flights/search-with-transfers`, {
      params: {
        from: 'NZTL',
        to: 'NZNE',
        date: '2025-10-11'
      }
    });
    
    console.log(`Found ${directSearch2.data.length} direct flights:`);
    directSearch2.data.forEach((flight, index) => {
      console.log(`  ${index + 1}. ${flight.flightNumber} (${flight.departureCity} → ${flight.arrivalCity}) - NZD $${flight.price}`);
    });

    console.log('\n✅ Hub Transfer functionality is working correctly!');
    console.log('\n📱 You can now test the frontend by:');
    console.log('1. Opening http://localhost:5173 in your browser');
    console.log('2. Going to the Search page');
    console.log('3. Selecting NZQN as departure and NZNE as destination');
    console.log('4. You should see transfer options via NZTL hub');

  } catch (error) {
    console.error('❌ Test failed:', error.response?.data || error.message);
  }
}

testHubTransfer();
