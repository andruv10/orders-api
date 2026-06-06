const express = require('express');
const { createOrdersRouter } = require('./routes/orders');
const { errorHandler } = require('./middleware/errorHandler');
const { OrderRepository } = require('./services/orderService');

function createApp(options = {}) {
  const app = express();
  const orderRepository = options.orderRepository || new OrderRepository(options.repositoryOptions);

  app.use(express.json());
  app.use('/api/orders', createOrdersRouter(orderRepository));
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
