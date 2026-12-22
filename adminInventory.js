// js/pages/adminInventory.js
import { inventoryService } from '../services/inventoryService.js';

const tableBody = document.getElementById('inventoryTableBody');
const searchInput = document.getElementById('searchInput');
const stockFilter = document.getElementById('stockFilter');
const addItemBtn = document.getElementById('addItemBtn');

const modal = document.getElementById('itemModal');
const itemForm = document.getElementById('itemForm');
const cancelItemModalBtn = document.getElementById('cancelItemModalBtn');

const skuInput = document.getElementById('skuInput');
const itemNameInput = document.getElementById('itemNameInput');
const stockInput = document.getElementById('stockInput');
const thresholdInput = document.getElementById('thresholdInput');
const unitInput = document.getElementById('unitInput');

let inventory = [];

function getStockStatus(item) {
  if (item.stock <= 0) return { label: 'Out of Stock', className: 'badge-out' };
  if (item.stock <= item.lowStockThreshold) return { label: 'Low Stock', className: 'badge-low' };
  return { label: 'In Stock', className: 'badge-ok' };
}

async function loadInventory() {
  try {
    inventory = await inventoryService.getInventory();
    renderInventory();
  } catch (err) {
    tableBody.innerHTML = `<tr><td colspan="6" style="color:red;">Error: ${err.message}</td></tr>`;
  }
}

function renderInventory() {
  const query = searchInput.value.trim().toLowerCase();
  const filter = stockFilter.value;

  const filtered = inventory.filter((item) => {
    const status = getStockStatus(item).label;
    const matchesQuery =
      item.itemName.toLowerCase().includes(query) ||
      item.sku.toLowerCase().includes(query);
    const matchesFilter = filter === 'All' || status === filter;
    return matchesQuery && matchesFilter;
  });

  if (filtered.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="6">No inventory items found.</td></tr>`;
    return;
  }

  tableBody.innerHTML = filtered
    .map((item) => {
      const status = getStockStatus(item);
      return `
        <tr>
          <td><code>${escapeHtml(item.sku)}</code></td>
          <td><strong>${escapeHtml(item.itemName)}</strong></td>
          <td>${item.stock} ${escapeHtml(item.unit)}</td>
          <td>${item.lowStockThreshold}</td>
          <td><span class="badge ${status.className}">${status.label}</span></td>
          <td>
            <button class="btn-secondary" data-action="dec" data-id="${item.id}">-1</button>
            <button class="btn-secondary" data-action="inc" data-id="${item.id}">+1</button>
            <button class="btn-primary" data-action="set" data-id="${item.id}">Set</button>
            <button class="btn-danger" data-action="delete" data-id="${item.id}">×</button>
          </td>
        </tr>`;
    })
    .join('');
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = String(text ?? '');
  return div.innerHTML;
}

addItemBtn.addEventListener('click', () => modal.classList.add('open'));
cancelItemModalBtn.addEventListener('click', () => {
  modal.classList.remove('open');
  itemForm.reset();
});
modal.addEventListener('click', (e) => {
  if (e.target === modal) modal.classList.remove('open');
});

searchInput.addEventListener('input', renderInventory);
stockFilter.addEventListener('change', renderInventory);

itemForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const payload = {
    sku: skuInput.value.trim(),
    itemName: itemNameInput.value.trim(),
    stock: Number(stockInput.value),
    lowStockThreshold: Number(thresholdInput.value),
    unit: unitInput.value.trim(),
  };

  try {
    await inventoryService.addInventoryItem(payload);
    modal.classList.remove('open');
    itemForm.reset();
    await loadInventory();
  } catch (err) {
    alert(`Failed to add item: ${err.message}`);
  }
});

tableBody.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;

  const { action, id } = btn.dataset;
  const item = inventory.find((i) => String(i.id) === String(id));
  if (!item) return;

  try {
    if (action === 'inc') {
      await inventoryService.updateStock(id, item.stock + 1);
    } else if (action === 'dec') {
      await inventoryService.updateStock(id, Math.max(0, item.stock - 1));
    } else if (action === 'set') {
      const value = prompt(`Set new stock for ${item.itemName}:`, item.stock);
      if (value === null) return;
      const parsed = Number(value);
      if (Number.isNaN(parsed) || parsed < 0) {
        alert('Please enter a valid non-negative number.');
        return;
      }
      await inventoryService.updateStock(id, parsed);
    } else if (action === 'delete') {
      if (!confirm(`Delete "${item.itemName}" from inventory?`)) return;
      await inventoryService.deleteInventoryItem(id);
    }
    await loadInventory();
  } catch (err) {
    alert(`Action failed: ${err.message}`);
  }
});

loadInventory();