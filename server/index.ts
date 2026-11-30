import { createApp } from './app.ts';
import { openDb } from './db.ts';
const db = await openDb();
const app = await createApp(db);
const port = Number(process.env.PORT) || 8787;
app.listen(port, () => console.log(`API + app on http://localhost:${port}`));
