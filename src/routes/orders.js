const express = require('express');
const { ORDER_STATUSES } = require('../models/order');

function createOrdersRouter(orderRepository) {
  const router = express.Router();

  router.get('/health', (_req, res) => {
    res.json({ status: 'ok', service: 'orders-api' });
  });

  router.post('/', async (req, res, next) => {
    try {
      const order = await orderRepository.create(req.body);
      res.status(201).json(order);
    } catch (error) {
      next(error);
    }
  });

  router.get('/', async (req, res, next) => {
    try {
      const { status, customerName, sortBy, sortOrder } = req.query;

      if (status && !ORDER_STATUSES.includes(status)) {
        return res.status(400).json({
          message: `status inválido. Valores permitidos: ${ORDER_STATUSES.join(', ')}`
        });
      }

      const orders = await orderRepository.findAll({
        status,
        customerName,
        sortBy: sortBy || 'createdAt',
        sortOrder: sortOrder || 'desc'
      });

      res.json({ count: orders.length, items: orders });
    } catch (error) {
      next(error);
    }
  });

  router.get('/:orderId', async (req, res, next) => {
    try {
      const order = await orderRepository.findById(req.params.orderId);

      if (!order) {
        return res.status(404).json({ message: 'Pedido no encontrado' });
      }

      res.json(order);
    } catch (error) {
      next(error);
    }
  });

  router.patch('/:orderId/status', async (req, res, next) => {
    try {
      const { status } = req.body;

      if (!status) {
        return res.status(400).json({ message: 'status es obligatorio' });
      }

      const order = await orderRepository.updateStatus(req.params.orderId, status);
      res.json(order);
    } catch (error) {
      next(error);
    }
  });

  return router;
}

module.exports = { createOrdersRouter };
