import mongoose from 'mongoose';
import dotenv from 'dotenv';
import moment from 'moment-timezone';
dotenv.config();

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://columbusk:columbusk@cluster0.g8i2ghp.mongodb.net/airline?retryWrites=true&w=majority&appName=Cluster0';

mongoose.connect(MONGODB_URI).then(async () => {
  const Flight = (await import('./src/models/Flight.js')).default;
  
  console.log('🔍 Checking NZQN → NZTL flights UTC times:');
  const allQnToTl = await Flight.find({ departureAirport: 'NZQN', arrivalAirport: 'NZTL' }).limit(3);
  allQnToTl.forEach(f => {
    console.log('  ' + f.flightNumber + ':');
    console.log('    Raw time:', f.departureTime);
    console.log('    UTC time:', moment(f.departureTime).utc().format());
    console.log('    Local time:', moment(f.departureTime).format());
    console.log('    Is in 2025-10-12 range:', f.departureTime >= new Date('2025-10-12T00:00:00.000Z') && f.departureTime <= new Date('2025-10-12T23:59:59.999Z'));
    console.log('');
  });
  
  console.log('🔍 Checking NZTL → NZNE flights UTC times:');
  const allTlToNe = await Flight.find({ departureAirport: 'NZTL', arrivalAirport: 'NZNE' }).limit(3);
  allTlToNe.forEach(f => {
    console.log('  ' + f.flightNumber + ':');
    console.log('    Raw time:', f.departureTime);
    console.log('    UTC time:', moment(f.departureTime).utc().format());
    console.log('    Local time:', moment(f.departureTime).format());
    console.log('    Is in 2025-10-12 range:', f.departureTime >= new Date('2025-10-12T00:00:00.000Z') && f.departureTime <= new Date('2025-10-12T23:59:59.999Z'));
    console.log('');
  });
  
  mongoose.connection.close();
}).catch(console.error);
