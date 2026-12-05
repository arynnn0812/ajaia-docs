import "dotenv/config";
import { init } from "./db.js";
import app from "./app.js";

const port = Number(process.env.PORT) || 3001;

init()
  .then(() => app.listen(port, () => console.log(`API listening on http://localhost:${port}`)))
  .catch((err) => {
    console.error("Failed to start:", err);
    process.exit(1);
  });
