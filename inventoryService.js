// js/services/inventoryService.js

const API_BASE_URL = '/api'; // Update this to match your backend base URL
const USE_MOCK = true; // Set to false once your backend API is ready

const STORAGE_KEY_PRODUCTS = 'codecup_products';
const STORAGE_KEY_INVENTORY = 'codecup_inventory';

// Initial sample data for testing
const DEFAULT_PRODUCTS = [
  { id: 1, name: 'Iced Latte', category: 'Coffee', price: 2.75, status: 'Active', image: '' },
  { id: 2, name: 'Cappuccino', category: 'Coffee', price: 2.50, status: 'Active', image: '' },
  { id: 3, name: 'Matcha Latte', category: 'Tea', price: 3.25, status: 'Active', image: '' },
  { id: 4, name: 'Butter Croissant', category: 'Bakery', price: 2.00, status: 'Active', image: '' },
];

const DEFAULT_INVENTORY = [
  { id: 1, productId: 1, sku: 'CF-LAT-01', itemName: 'Iced Latte', stock: 45, lowStockThreshold: 10, unit: 'cups' },
  { id: 2, productId: 2, sku: 'CF-CAP-02', itemName: 'Cappuccino', stock: 8, lowStockThreshold: 10, unit: 'cups' },
  { id: 3, productId: 3, sku: 'TE-MAT-01', itemName: 'Matcha Latte', stock: 0, lowStockThreshold: 10, unit: 'cups' },
  { id: 4, productId: 4, sku: 'BK-CRO-01', itemName: 'Butter Croissant', stock: 22, lowStockThreshold: 8, unit: 'pcs' },
];

function getLocal(key, fallback) {
  const data = localStorage.getItem(key);
  if (!data) {
    localStorage.setItem(key, JSON.stringify(fallback));
    return [...fallback];
  }
  return JSON.parse(data);
}

function setLocal(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

async function request(endpoint, options = {}) {
  const token = localStorage.getItem('token');
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(errorText || `Request failed (${response.status})`);
  }

  return response.status === 204 ? null : response.json();
}

export const inventoryService = {
  // ---------------- PRODUCTS ----------------
  async getProducts() {
    if (USE_MOCK) return getLocal(STORAGE_KEY_PRODUCTS, DEFAULT_PRODUCTS);
    return request('/products');
  },

  async createProduct(productData) {
    if (USE_MOCK) {
      const products = getLocal(STORAGE_KEY_PRODUCTS, DEFAULT_PRODUCTS);
      const newProduct = { ...productData, id: Date.now() };
      products.push(newProduct);
      setLocal(STORAGE_KEY_PRODUCTS, products);
      return newProduct;
    }
    return request('/products', {
      method: 'POST',
      body: JSON.stringify(productData),
    });
  },

  async updateProduct(id, productData) {
    if (USE_MOCK) {
      const products = getLocal(STORAGE_KEY_PRODUCTS, DEFAULT_PRODUCTS);
      const index = products.findIndex((p) => String(p.id) === String(id));
      if (index === -1) throw new Error('Product not found');
      products[index] = { ...products[index], ...productData };
      setLocal(STORAGE_KEY_PRODUCTS, products);
      return products[index];
    }
    return request(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(productData),
    });
  },

  async deleteProduct(id) {
    if (USE_MOCK) {
      const products = getLocal(STORAGE_KEY_PRODUCTS, DEFAULT_PRODUCTS);
      const filtered = products.filter((p) => String(p.id) !== String(id));
      setLocal(STORAGE_KEY_PRODUCTS, filtered);
      return true;
    }
    return request(`/products/${id}`, {
      method: 'DELETE',
    });
  },

  // ---------------- INVENTORY ----------------
  async getInventory() {
    if (USE_MOCK) return getLocal(STORAGE_KEY_INVENTORY, DEFAULT_INVENTORY);
    return request('/inventory');
  },

  async addInventoryItem(itemData) {
    if (USE_MOCK) {
      const inventory = getLocal(STORAGE_KEY_INVENTORY, DEFAULT_INVENTORY);
      const newItem = { ...itemData, id: Date.now() };
      inventory.push(newItem);
      setLocal(STORAGE_KEY_INVENTORY, inventory);
      return newItem;
    }
    return request('/inventory', {
      method: 'POST',
      body: JSON.stringify(itemData),
    });
  },

  async updateStock(id, newStock, lowStockThreshold) {
    if (USE_MOCK) {
      const inventory = getLocal(STORAGE_KEY_INVENTORY, DEFAULT_INVENTORY);
      const index = inventory.findIndex((item) => String(item.id) === String(id));
      if (index === -1) throw new Error('Inventory item not found');
      inventory[index].stock = Number(newStock);
      if (lowStockThreshold !== undefined) {
        inventory[index].lowStockThreshold = Number(lowStockThreshold);
      }
      setLocal(STORAGE_KEY_INVENTORY, inventory);
      return inventory[index];
    }
    return request(`/inventory/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ stock: Number(newStock), lowStockThreshold }),
    });
  },

  async deleteInventoryItem(id) {
    if (USE_MOCK) {
      const inventory = getLocal(STORAGE_KEY_INVENTORY, DEFAULT_INVENTORY);
      const filtered = inventory.filter((item) => String(item.id) !== String(id));
      setLocal(STORAGE_KEY_INVENTORY, filtered);
      return true;
    }
    return request(`/inventory/${id}`, {
      method: 'DELETE',
    });
  },
};