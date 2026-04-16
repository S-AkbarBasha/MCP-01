import { connectDB, disconnectDB } from "./config/db.js";
import { User } from "./models/User.js";

const users = [
  {
    name: "Citizen Demo",
    email: "citizen@example.com",
    password: "password123",
    role: "citizen",
    ward: "Ward 1",
  },
  {
    name: "Staff Demo",
    email: "staff@example.com",
    password: "password123",
    role: "staff",
    ward: "Ward 1",
  },
  {
    name: "Officer Demo",
    email: "officer@example.com",
    password: "password123",
    role: "officer",
    ward: "Ward 1",
  },
];

async function seed() {
  await connectDB();
  for (const user of users) {
    const exists = await User.findOne({ email: user.email }).lean();
    if (!exists) {
      await User.create(user);
      console.log(`Created ${user.role}: ${user.email}`);
    }
  }
  await disconnectDB();
}

seed()
  .then(() => {
    console.log("Seed completed");
    process.exit(0);
  })
  .catch((err) => {
    console.error(err);
    process.exit(1);
  });
