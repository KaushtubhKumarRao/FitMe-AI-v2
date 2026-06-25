import { DBService } from "./server/services/dbService";
import * as dotenv from "dotenv";

dotenv.config();

async function run() {
  console.log("=== DB SERVICE CONNECTIVITY TEST ===");
  const connected = await DBService.connect();
  console.log("Is Connected to DB:", connected);
  console.log("Is Mongo Connected:", DBService.isMongoConnected);

  try {
    // Let's find all users
    const users = await DBService.users.find();
    console.log(`\nFound ${users.length} users in database:`);
    for (const u of users) {
      console.log(` - ID: ${u.id}, Email: ${u.email}, Weight: ${u.weight} kg`);
    }

    // Let's find all workouts
    const workouts = await DBService.workouts.find({});
    console.log(`\nFound ${workouts.length} workouts in database:`);
    for (const w of workouts) {
      console.log(` - ID: ${w.id || w._id}, Title: ${w.title}, Date: ${w.date}, UserId: ${w.userId}, totalDuration: ${w.totalDuration}, totalCaloriesBurned: ${w.totalCaloriesBurned}`);
      console.log("   Exercises:", JSON.stringify(w.exercises, null, 2));
    }
  } catch (err: any) {
    console.error("Error querying db:", err);
  }
}

run();
