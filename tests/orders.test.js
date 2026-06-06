const { describe, it, beforeEach } = require('node:test');
const assert = require('node:assert/strict');
const request = require('supertest');
const { createApp } = require('../src/app');
const { OrderRepository } = require('../src/services/orderService');
const {
  validateOrderPayload,
  canTransitionStatus,
  sortOrders,
  filterOrders
} = require('../src/models/order');

const sampleOrder = {
  customerName: 'Ana García',
  products: [{ name: 'Laptop', quantity: 1 }],
  shippingAddress: {
    street: 'Calle 123',
    city: 'Bogotá',
    country: 'Colombia'
  }
};

describe('Modelo de pedidos', () => {
  it('valida payload completo', () => {
    assert.deepEqual(validateOrderPayload(sampleOrder), []);
  });

  it('rechaza productos vacíos', () => {
    const errors = validateOrderPayload({ ...sampleOrder, products: [] });
    assert.ok(errors.length > 0);
  });

  it('permite transiciones válidas de estado', () => {
    assert.equal(canTransitionStatus('Pendiente', 'En Proceso'), true);
    assert.equal(canTransitionStatus('Pendiente', 'Entregado'), true);
    assert.equal(canTransitionStatus('Entregado', 'Enviado'), false);
  });

  it('filtra y ordena pedidos', () => {
    const orders = [
      { customerName: 'Ana', status: 'Pendiente', createdAt: '2026-01-02T00:00:00.000Z' },
      { customerName: 'Luis', status: 'Enviado', createdAt: '2026-01-01T00:00:00.000Z' }
    ];

    const filtered = filterOrders(orders, { status: 'Pendiente' });
    assert.equal(filtered.length, 1);

    const sorted = sortOrders(orders, 'createdAt', 'asc');
    assert.equal(sorted[0].customerName, 'Luis');
  });
});

describe('API REST /api/orders', () => {
  let app;

  beforeEach(() => {
    app = createApp({
      orderRepository: new OrderRepository({ useMemory: true })
    });
  });

  it('responde health check', async () => {
    const response = await request(app).get('/api/orders/health');
    assert.equal(response.status, 200);
    assert.equal(response.body.status, 'ok');
  });

  it('crea un pedido', async () => {
    const response = await request(app).post('/api/orders').send(sampleOrder);

    assert.equal(response.status, 201);
    assert.equal(response.body.status, 'Pendiente');
    assert.ok(response.body.orderId);
  });

  it('lista pedidos con filtro por estado', async () => {
    await request(app).post('/api/orders').send(sampleOrder);

    const response = await request(app).get('/api/orders?status=Pendiente');
    assert.equal(response.status, 200);
    assert.equal(response.body.count, 1);
  });

  it('actualiza el estado del pedido', async () => {
    const created = await request(app).post('/api/orders').send(sampleOrder);
    const orderId = created.body.orderId;

    const response = await request(app)
      .patch(`/api/orders/${orderId}/status`)
      .send({ status: 'En Proceso' });

    assert.equal(response.status, 200);
    assert.equal(response.body.status, 'En Proceso');
  });

  it('retorna 404 para pedido inexistente', async () => {
    const response = await request(app).get('/api/orders/no-existe');
    assert.equal(response.status, 404);
  });
});
