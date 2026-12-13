import 'dotenv/config';
import connectDB from '../config/db.js';
import ServiceItem from '../models/ServiceItem.js';

const DEFAULT_ITEMS = [
  {
    name: 'Laptop',
    image: '/items/laptop.jpg',
    description: 'Screen replacement, battery, keyboard, motherboard & OS diagnostics',
    isActive: true,
  },
  {
    name: 'TV',
    image: '/items/tv.jpg',
    description: 'LED, OLED, QLED display repair, power board & HDMI port servicing',
    isActive: true,
  },
  {
    name: 'Fridge',
    image: '/items/fridge.jpg',
    description: 'Compressor, thermostat, cooling gas refill & door seal repair',
    isActive: true,
  },
  {
    name: 'Fan',
    image: '/items/fan.jpg',
    description: 'Ceiling, pedestal & exhaust fan motor winding, capacitor & regulator repair',
    isActive: true,
  },
  {
    name: 'AC',
    image: '/items/ac.jpg',
    description: 'Split & window AC servicing, gas charging, PCB & leak repair',
    isActive: true,
  },
  {
    name: 'Washing Machine',
    image: '/items/washing-machine.jpg',
    description: 'Front-load & top-load drum, drain pump, motor & PCB servicing',
    isActive: true,
  },
  {
    name: 'Microwave',
    image: '/items/microwave.jpg',
    description: 'Magnetron, touch panel, heating element & turntable repair',
    isActive: true,
  },
  {
    name: 'Smartphone',
    image: '/items/smartphone.jpg',
    description: 'Cracked screen replacement, battery, charging port & speaker repair',
    isActive: true,
  },
  {
    name: 'Printer',
    image: '/items/printer.jpg',
    description: 'Inkjet & laser paper jam, printhead cleaning, toner & Wi-Fi setup',
    isActive: true,
  },
  {
    name: 'Water Purifier',
    image: '/items/water-purifier.jpg',
    description: 'RO/UV filter & membrane replacement, booster pump & leak servicing',
    isActive: true,
  },
  {
    name: 'Geyser',
    image: '/items/geyser.jpg',
    description: 'Electric & instant water heater coil, thermostat & safety valve repair',
    isActive: true,
  },
  {
    name: 'Inverter & UPS',
    image: '/items/inverter.jpg',
    description: 'Home inverter & UPS battery, PCB charging & backup diagnostics',
    isActive: true,
  },
];

const seedServiceItems = async () => {
  try {
    await connectDB();

    for (const item of DEFAULT_ITEMS) {
      await ServiceItem.findOneAndUpdate(
        { name: item.name },
        {
          $set: { image: item.image, description: item.description },
          $setOnInsert: { name: item.name, isActive: item.isActive },
        },
        { upsert: true, new: true }
      );
    }

    console.log(`Seeded ${DEFAULT_ITEMS.length} service items with images.`);
    process.exit(0);
  } catch (err) {
    console.error('Error seeding service items:', err.message);
    process.exit(1);
  }
};

seedServiceItems();
