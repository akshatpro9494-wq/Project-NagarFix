import express from 'express';
import { createApiRouter } from '../server/routes/apiRouter';

const app = express();
app.use('/api', createApiRouter());

export default app;
