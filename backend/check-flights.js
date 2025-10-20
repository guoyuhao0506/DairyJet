import mongoose from 'mongoose';
import dotenv from 'dotenv';
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://columbusk:columbusk@cluster0.g8i2ghp.mongodb.net/airline?retryWrites=true&w=majority&appName=Cluster0';

mongoose.connect(MONGODB_URI).then(async () => {
  const Flight = (await import('./src/models/Flight.js')).default;
  
  console.log('🔍 Checking NZQN → NZTL flights for 2025-10-12:');
  const startDate = new Date('2025-10-12T00:00:00.000Z');
  const endDate = new Date('2025-10-12T23:59:59.999Z');
  const qnToTl = await Flight.find({ 
    departureAirport: 'NZQN', 
    arrivalAirport: 'NZTL',
    departureTime: {
      $gte: startDate,
      $lte: endDate
    }
  });
  console.log('Found', qnToTl.length, 'flights');
  qnToTl.forEach(f => console.log('  ' + f.flightNumber + ': ' + f.departureTime + ' → ' + f.arrivalTime));
  
  console.log('\n🔍 Checking all NZQN → NZTL flights:');
  const allQnToTl = await Flight.find({ departureAirport: 'NZQN', arrivalAirport: 'NZTL' }).limit(5);
  console.log('Found', allQnToTl.length, 'flights');
  allQnToTl.forEach(f => console.log('  ' + f.flightNumber + ': ' + f.departureTime + ' → ' + f.arrivalTime));
  
  mongoose.connection.close();
}).catch(console.error);
