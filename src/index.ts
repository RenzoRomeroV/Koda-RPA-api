import express from 'express';
import cors from 'cors';
import * as dotenv from 'dotenv';
import swaggerUi from 'swagger-ui-express';
import { specs } from './docs/swagger.js';
import authRoutes from './routes/auth.routes.js';
import configRoutes from './routes/config.routes.js';
import paymentRoutes from './routes/payment.routes.js';
import opportunityRoutes from './routes/opportunity.routes.js';
import userRoutes from './routes/user.routes.js';
import aiRoutes from './routes/ai.routes.js';
import companyRoutes from './routes/company.routes.js';


dotenv.config();

const app = express();
const port = process.env.PORT || 3000;

// Routes

app.use(cors({
  origin: true,
  credentials: true
}));

app.use(express.json());

// Swagger Documentation
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(specs));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/config', configRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/opportunities', opportunityRoutes);
app.use('/api/users', userRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/company', companyRoutes);


// Health check
app.get('/', (req, res) => {
  res.send('Koda API (Professional Rebuild) is running. Visit /api-docs for documentation.');
});

app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
  console.log(`Swagger docs available at http://localhost:${port}/api-docs`);
});
