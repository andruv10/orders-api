const ORDER_STATUSES = ['Pendiente', 'En Proceso', 'Enviado', 'Entregado'];

const STATUS_TRANSITIONS = {
  Pendiente: ['En Proceso', 'Entregado'],
  'En Proceso': ['Enviado', 'Entregado'],
  Enviado: ['Entregado'],
  Entregado: []
};

function validateOrderPayload(payload, { partial = false } = {}) {
  const errors = [];

  if (!partial || payload.customerName !== undefined) {
    if (!payload.customerName || typeof payload.customerName !== 'string') {
      errors.push('customerName es obligatorio y debe ser texto');
    }
  }

  if (!partial || payload.products !== undefined) {
    if (!Array.isArray(payload.products) || payload.products.length === 0) {
      errors.push('products debe ser un arreglo con al menos un producto');
    } else {
      payload.products.forEach((product, index) => {
        if (!product?.name || typeof product.name !== 'string') {
          errors.push(`products[${index}].name es obligatorio`);
        }
        if (!Number.isInteger(product?.quantity) || product.quantity <= 0) {
          errors.push(`products[${index}].quantity debe ser un entero mayor a 0`);
        }
      });
    }
  }

  if (!partial || payload.shippingAddress !== undefined) {
    const address = payload.shippingAddress;
    if (!address || typeof address !== 'object') {
      errors.push('shippingAddress es obligatorio');
    } else {
      ['street', 'city', 'country'].forEach((field) => {
        if (!address[field] || typeof address[field] !== 'string') {
          errors.push(`shippingAddress.${field} es obligatorio`);
        }
      });
    }
  }

  return errors;
}

function canTransitionStatus(currentStatus, nextStatus) {
  if (!ORDER_STATUSES.includes(nextStatus)) {
    return false;
  }
  return STATUS_TRANSITIONS[currentStatus]?.includes(nextStatus) ?? false;
}

function buildOrderRecord(payload, id, createdAt = new Date().toISOString()) {
  return {
    orderId: id,
    customerName: payload.customerName.trim(),
    products: payload.products.map((product) => ({
      name: product.name.trim(),
      quantity: product.quantity
    })),
    shippingAddress: {
      street: payload.shippingAddress.street.trim(),
      city: payload.shippingAddress.city.trim(),
      country: payload.shippingAddress.country.trim(),
      zipCode: payload.shippingAddress.zipCode?.trim() || null
    },
    status: 'Pendiente',
    createdAt,
    updatedAt: createdAt
  };
}

function sortOrders(orders, sortBy = 'createdAt', sortOrder = 'desc') {
  const direction = sortOrder === 'asc' ? 1 : -1;

  return [...orders].sort((a, b) => {
    if (sortBy === 'status') {
      return a.status.localeCompare(b.status) * direction;
    }

    const left = new Date(a[sortBy] || a.createdAt).getTime();
    const right = new Date(b[sortBy] || b.createdAt).getTime();
    return (left - right) * direction;
  });
}

function filterOrders(orders, { status, customerName } = {}) {
  return orders.filter((order) => {
    if (status && order.status !== status) {
      return false;
    }

    if (customerName && !order.customerName.toLowerCase().includes(customerName.toLowerCase())) {
      return false;
    }

    return true;
  });
}

module.exports = {
  ORDER_STATUSES,
  STATUS_TRANSITIONS,
  validateOrderPayload,
  canTransitionStatus,
  buildOrderRecord,
  sortOrders,
  filterOrders
};
