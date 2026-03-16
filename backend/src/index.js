const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');

dotenv.config();

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');
const uploadRoutes = require('./routes/upload');
const cronRoutes = require('./routes/cron');
const salesRoutes = require('./routes/sales');
const stocksRoutes = require('./routes/stocks');
const expensesRoutes = require('./routes/expenses');
const predictRoutes = require('./routes/predict');
const notificationsRoutes = require('./routes/notifications');
const aiRoutes = require('./routes/ai');
const shopsRoutes = require('./routes/shops');
const purchasesRoutes = require('./routes/purchases');

const app = express();
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Initialize SQLite/Sequelize models
const { sync } = require('./models_sql');
sync().then(() => console.log('SQLite DB synced')).catch(e => console.error('SQLite sync error', e));

app.use('/api/auth', authRoutes);
app.use('/api/products', productRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/cron', cronRoutes);
app.use('/api/sales', salesRoutes);
app.use('/api/stocks', stocksRoutes);
app.use('/api/expenses', expensesRoutes);
app.use('/api/predict', predictRoutes);
app.use('/api/notifications', notificationsRoutes);
app.use('/api/ai', aiRoutes);
app.use('/api/shops', shopsRoutes);
app.use('/api/purchases', purchasesRoutes);

app.get('/', (req, res) => res.send({ ok: true, msg: 'AI Shop Manager API' }));

const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
