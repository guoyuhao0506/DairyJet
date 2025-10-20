import mongoose from 'mongoose';
import dotenv from 'dotenv';
import moment from 'moment-timezone';
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://columbusk:columbusk@cluster0.g8i2ghp.mongodb.net/airline?retryWrites=true&w=majority&appName=Cluster0';

mongoose.connect(MONGODB_URI).then(async () => {
  const Flight = (await import('./src/models/Flight.js')).default;
  
  console.log('🔍 Debugging transfer search...');
  
  const from = 'NZQN';
  const to = 'NZNE';
  const date = '2025-10-11';
  const startOfDay = moment.utc(date).startOf('day').toDate();
  const endOfDay = moment.utc(date).endOf('day').toDate();
  
  console.log('Search date range:', startOfDay, 'to', endOfDay);
  
  const hubs = ['NZNE', 'NZTL'];
  const transferOptions = [];

  for (const hub of hubs) {
    console.log(`\n🔍 Searching for transfers via hub: ${hub}`);
    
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
        
        console.log(`    Checking: ${first.flightNumber} → ${second.flightNumber}`);
        console.log(`      First arrival (UTC): ${firstArrival.format()}`);
        console.log(`      Second departure (UTC): ${secondDeparture.format()}`);
        console.log(`      Transfer time: ${transferTimeMinutes} minutes`);
        console.log(`      Valid: ${transferTimeMinutes >= 30 && transferTimeMinutes <= 1440}`);
        
        if (transferTimeMinutes >= 30 && transferTimeMinutes <= 1440) {
          const totalPrice = first.price + second.price;
          const totalDuration = first.durationMinutes + second.durationMinutes + transferTimeMinutes;
          
          const transferOption = {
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
            _id: `transfer_${first._id}_${second._id}`,
            flightNumber: `${first.flightNumber} → ${second.flightNumber}`,
            aircraftModel: `${first.aircraftModel} → ${second.aircraftModel}`,
            availableSeats: Math.min(first.availableSeats, second.availableSeats),
            totalSeats: Math.min(first.totalSeats, second.totalSeats),
            price: totalPrice,
            durationMinutes: totalDuration
          };
          
          transferOptions.push(transferOption);
          console.log(`      ✅ Added transfer option: ${transferOption.flightNumber}`);
        }
      }
    }
  }

  console.log(`\n📊 Total transfer options found: ${transferOptions.length}`);
  transferOptions.forEach((option, index) => {
    console.log(`  ${index + 1}. ${option.flightNumber} - NZD $${option.totalPrice} (${option.transferInfo.transferTimeFormatted} transfer)`);
  });
  
  mongoose.connection.close();
}).catch(console.error);
