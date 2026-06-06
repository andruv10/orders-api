const { DynamoDBClient } = require('@aws-sdk/client-dynamodb');
const {
  DynamoDBDocumentClient,
  PutCommand,
  GetCommand,
  ScanCommand,
  UpdateCommand
} = require('@aws-sdk/lib-dynamodb');
const { v4: uuidv4 } = require('uuid');
const {
  validateOrderPayload,
  canTransitionStatus,
  buildOrderRecord,
  sortOrders,
  filterOrders
} = require('../models/order');

class OrderRepository {
  constructor(options = {}) {
    this.tableName = options.tableName || process.env.ORDERS_TABLE_NAME || 'Orders';
    this.useMemory = options.useMemory ?? process.env.USE_MEMORY_STORE === 'true';

    if (!this.useMemory) {
      const client = new DynamoDBClient({
        region: process.env.AWS_REGION || 'us-east-1'
      });
      this.docClient = DynamoDBDocumentClient.from(client);
    } else {
      this.memoryStore = new Map();
    }
  }

  async create(payload) {
    const errors = validateOrderPayload(payload);
    if (errors.length > 0) {
      const error = new Error(errors.join('; '));
      error.statusCode = 400;
      throw error;
    }

    const order = buildOrderRecord(payload, uuidv4());

    if (this.useMemory) {
      this.memoryStore.set(order.orderId, order);
      return order;
    }

    await this.docClient.send(
      new PutCommand({
        TableName: this.tableName,
        Item: order
      })
    );

    return order;
  }

  async findById(orderId) {
    if (this.useMemory) {
      return this.memoryStore.get(orderId) || null;
    }

    const result = await this.docClient.send(
      new GetCommand({
        TableName: this.tableName,
        Key: { orderId }
      })
    );

    return result.Item || null;
  }

  async findAll(filters = {}) {
    let orders;

    if (this.useMemory) {
      orders = Array.from(this.memoryStore.values());
    } else {
      const result = await this.docClient.send(
        new ScanCommand({ TableName: this.tableName })
      );
      orders = result.Items || [];
    }

    const filtered = filterOrders(orders, filters);
    return sortOrders(filtered, filters.sortBy, filters.sortOrder);
  }

  async updateStatus(orderId, nextStatus) {
    const order = await this.findById(orderId);

    if (!order) {
      const error = new Error('Pedido no encontrado');
      error.statusCode = 404;
      throw error;
    }

    if (!canTransitionStatus(order.status, nextStatus)) {
      const error = new Error(
        `Transición inválida de "${order.status}" a "${nextStatus}"`
      );
      error.statusCode = 400;
      throw error;
    }

    const updatedAt = new Date().toISOString();

    if (this.useMemory) {
      const updated = { ...order, status: nextStatus, updatedAt };
      this.memoryStore.set(orderId, updated);
      return updated;
    }

    const result = await this.docClient.send(
      new UpdateCommand({
        TableName: this.tableName,
        Key: { orderId },
        UpdateExpression: 'SET #status = :status, updatedAt = :updatedAt',
        ExpressionAttributeNames: { '#status': 'status' },
        ExpressionAttributeValues: {
          ':status': nextStatus,
          ':updatedAt': updatedAt
        },
        ReturnValues: 'ALL_NEW'
      })
    );

    return result.Attributes;
  }
}

module.exports = { OrderRepository };
