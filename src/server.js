require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const app = express();

app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(path.join(__dirname, '..', 'uploads')));

app.use('/api/auth', require('./routes/auth.routes'));
app.use('/api/games', require('./routes/game.routes'));
app.use('/api/packages', require('./routes/package.routes'));
app.use('/api/transactions', require('./routes/transaction.routes'));
app.use('/api/users', require('./routes/user.routes'));
app.use('/api/profile', require('./routes/profile.routes'));
app.use(require('./middleware/errorHandler'));

app.listen(process.env.PORT || 3000, '0.0.0.0',
  () => console.log('GamePay API jalan di port ' + (process.env.PORT || 3000)));