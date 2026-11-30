// Ayyan Cattle Farm - Admin Dashboard JS

function showToast(msg, type = 'success') {
  let container = document.querySelector('.toast-container');
  if (!container) {
    container = document.createElement('div');
    container.className = 'toast-container';
    document.body.appendChild(container);
  }
  const toast = document.createElement('div');
  toast.className = `toast ${type}`;
  toast.innerHTML = `<span class="material-symbols-outlined text-base">${type === 'success' ? 'check_circle' : 'error'}</span><span>${msg}</span>`;
  container.appendChild(toast);
  setTimeout(() => { toast.style.opacity = '0'; toast.style.transition = 'opacity 0.3s'; setTimeout(() => toast.remove(), 300); }, 2800);
}

// Status dropdowns - AJAX update
document.addEventListener('DOMContentLoaded', () => {
  document.querySelectorAll('.status-select').forEach(select => {
    // Set initial color attribute
    select.setAttribute('data-status', select.value);

    select.addEventListener('change', async function () {
      const id = this.dataset.id;
      const status = this.value;
      this.setAttribute('data-status', status);
      try {
        const csrfMeta = document.querySelector('meta[name="csrf-token"]');
        const csrfToken = csrfMeta ? csrfMeta.getAttribute('content') : '';

        const res = await fetch(`/admin/animals/${id}/status`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'CSRF-Token': csrfToken,
          },
          body: JSON.stringify({ status, _csrf: csrfToken }),
        });
        const data = await res.json();
        if (data.success) showToast(`Status updated to "${status}"`, 'success');
        else showToast('Error: ' + (data.error || 'Unknown'), 'error');
      } catch (e) {
        showToast('Network error', 'error');
      }
    });
  });

  // Add Animal Modal
  const addBtn = document.getElementById('addAnimalBtn');
  const modal = document.getElementById('addAnimalModal');
  const closeBtn = document.getElementById('closeModal');

  if (addBtn && modal) {
    addBtn.addEventListener('click', () => modal.classList.add('active'));
  }
  if (closeBtn && modal) {
    closeBtn.addEventListener('click', () => modal.classList.remove('active'));
  }
  if (modal) {
    modal.addEventListener('click', (e) => {
      if (e.target === modal) modal.classList.remove('active');
    });
  }

  // Auto-generate Tag ID
  const tagInput = document.getElementById('newTagId');
  if (tagInput && !tagInput.value) {
    const num = Math.floor(1000 + Math.random() * 9000);
    tagInput.value = `ANM-${num}`;
  }

  // Flash message auto-dismiss
  document.querySelectorAll('.flash-success, .flash-error').forEach(el => {
    setTimeout(() => { el.style.opacity = '0'; el.style.transition = 'opacity 0.5s'; setTimeout(() => el.remove(), 500); }, 4000);
  });
});
