// starts the server
import { app } from './app';
import { config } from './config';
import { startScheduler } from './jobs/scheduler';

app.listen(config.port, () => {
  console.log(`Server running on http://localhost:${config.port}`);
});

startScheduler();
