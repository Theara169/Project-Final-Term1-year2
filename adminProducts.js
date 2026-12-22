// js/pages/adminProducts.js
import { inventoryService } from '../services/inventoryService.js';

const tableBody = document.getElementById('productsTableBody');
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const addProductBtn = document.getElementById('addProductBtn');

const modal = document.getElementById('productModal');
const modalTitle = document.getElementById('modalTitle');
const productForm = document.getElementById('productForm');
const cancelModalBtn = document.getElementById('cancelModalBtn');

const productIdInput = document.getElementById('productId');
const productNameInput = document.getElementById('productName');
const productCategoryInput = document.getElementById('productCategory');
const productPriceInput = document.getElementById('productPrice');
const productStatusInput = document.getElementById('productStatus');
const productImageInput = document.getElementById('productImage');

let products = [];

async function loadProducts() {
  try {
    products = await inventoryService.getProducts();
    renderProducts();
  } catch (err) {
    tableBody.innerHTML = `<tr><td colspan="5" style="color:red;">Error: ${err.message}</td></tr>`;
  }
}

function renderProducts() {
  const query = searchInput.value.trim().toLowerCase();
  const category = categoryFilter.value;

  const filtered = products.filter((p) => {
    const matchesName = p.name.toLowerCase().includes(query);
    const matchesCategory = category === 'All' || p.category === category;
    return matchesName && matchesCategory;
  });

  if (filtered.length === 0) {
    tableBody.innerHTML = `<tr><td colspan="5">No products found.</td></tr>`;
    return;
  }

  tableBody.innerHTML = filtered
    .map(
      (p) => `
      <tr>
        <td><strong>${escapeHtml(p.name)}</strong></td>
        <td>${escapeHtml(p.category)}</td>
        <td>$${Number(p.price).toFixed(2)}</td>
        <td>
          <span class="badge ${p.status === 'Active' ? 'badge-active' : 'badge-inactive'}">
            ${escapeHtml(p.status)}
          </span>
        </td>
        <td>
          <button class="btn-secondary" data-action="edit" data-id="${p.id}">Edit</button>
          <button class="btn-danger" data-action="delete" data-id="${p.id}">Delete</button>
        </td>
      </tr>`
    )
    .join('');
}

function openModal(product = null) {
  if (product) {
    modalTitle.textContent = 'Edit Product';
    productIdInput.value = product.id;
    productNameInput.value = product.name;
    productCategoryInput.value = product.category;
    productPriceInput.value = product.price;
    productStatusInput.value = product.status;
    productImageInput.value = product.image || '';
  } else {
    modalTitle.textContent = 'Add Product';
    productForm.reset();
    productIdInput.value = '';
  }
  modal.classList.add('open');
}

function closeModal() {
  modal.classList.remove('open');
  productForm.reset();
}

function escapeHtml(text) {
  const div = document.createElement('div');
  div.textContent = String(text ?? '');
  return div.innerHTML;
}

addProductBtn.addEventListener('click', () => openModal());
cancelModalBtn.addEventListener('click', closeModal);
modal.addEventListener('click', (e) => {
  if (e.target === modal) closeModal();
});

searchInput.addEventListener('input', renderProducts);
categoryFilter.addEventListener('change', renderProducts);

productForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  const id = productIdInput.value;
  const payload = {
    name: productNameInput.value.trim(),
    category: productCategoryInput.value,
    price: Number(productPriceInput.value),
    status: productStatusInput.value,
    image: productImageInput.value.trim(),
  };

  try {
    if (id) {
      await inventoryService.updateProduct(id, payload);
    } else {
      await inventoryService.createProduct(payload);
    }
    closeModal();
    await loadProducts();
  } catch (err) {
    alert(`Failed to save product: ${err.message}`);
  }
});

tableBody.addEventListener('click', async (e) => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;

  const { action, id } = btn.dataset;
  const product = products.find((p) => String(p.id) === String(id));
  if (!product) return;

  if (action === 'edit') {
    openModal(product);
  } else if (action === 'delete') {
    if (!confirm(`Delete "${product.name}"?`)) return;
    try {
      await inventoryService.deleteProduct(id);
      await loadProducts();
    } catch (err) {
      alert(`Failed to delete product: ${err.message}`);
    }
  }
});

loadProducts();