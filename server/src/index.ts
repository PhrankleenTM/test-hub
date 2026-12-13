// starts the server
import { app } from './app';
import { config } from './config';
import { startScheduler } from './jobs/scheduler';

app.listen(config.port, () => {
  if (config.nodeEnv === 'production') {
    console.log(`API server listening on port ${config.port}`);
  } else {
    console.log(`Server running on http://localhost:${config.port}`);
  }
});

startScheduler();
