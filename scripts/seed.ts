import { addActivities } from "./add-activities";
import { withDatabase } from "./connect";

withDatabase(async (db) => console.log(await addActivities(db)));
