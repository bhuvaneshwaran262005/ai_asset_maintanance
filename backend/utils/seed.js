import 'dotenv/config';
import connectDB from '../config/db.js';
import ServiceItem from '../models/ServiceItem.js';

const DEFAULT_ITEMS = [
  {
    name: 'Laptop',
    icon: 'laptop',
    description: 'Screen replacement, battery, keyboard, motherboard & OS diagnostics',
    isActive: true,
  },
  {
    name: 'TV',
    icon: 'tv',
    description: 'LED, OLED, QLED display repair, power board & HDMI port servicing',
    isActive: true,
  },
  {
    name: 'Fridge',
    icon: 'fridge',
    description: 'Compressor, thermostat, cooling gas refill & door seal repair',
    isActive: true,
  },
  {
    name: 'Fan',
    icon: 'fan',
    description: 'Ceiling, pedestal & exhaust fan motor winding, capacitor & regulator repair',
    isActive: true,
  },
  {
    name: 'AC',
    icon: 'ac',
    description: 'Split & window AC servicing, gas charging, PCB & leak repair',
    isActive: true,
  },
  {
    name: 'Washing Machine',
    icon: 'washing-machine',
    description: 'Front-load & top-load drum, drain pump, motor & PCB servicing',
    isActive: true,
  },
  {
    name: 'Microwave',
    icon: 'microwave',
    description: 'Magnetron, touch panel, heating element & turntable repair',
    isActive: true,
  },
];

const seedServiceItems = async () => {
  try {
    await connectDB();

    for (const item of DEFAULT_ITEMS) {
      await ServiceItem.findOneAndUpdate(
        { name: item.name },
        { $setOnInsert: item },
        { upsert: true, new: true }
      );
    }

    console.log('Default service items seeded successfully.');
    process.exit(0);
  } catch (err) {
    console.error('Error seeding service items:', err.message);
    process.exit(1);
  }
};

seedServiceItems();
