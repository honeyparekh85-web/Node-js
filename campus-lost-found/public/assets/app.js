(() => {
  const page = document.body.dataset.page;
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => Array.from(root.querySelectorAll(selector));

  function escapeHtml(value = '') {
    return String(value).replace(/[&<>"']/g, (character) => ({
      '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
    }[character]));
  }

  function dateLabel(value) {
    const date = new Date(value);
    if (!Number.isFinite(date.getTime())) return 'Date not available';
    return date.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  }

  function dateInput(value) {
    const date = new Date(value);
    return Number.isFinite(date.getTime()) ? date.toISOString().slice(0, 10) : '';
  }

  async function api(url, options = {}) {
    const request = { credentials: 'same-origin', ...options, headers: { ...(options.headers || {}) } };
    if (options.body && typeof options.body !== 'string') {
      request.headers['Content-Type'] = 'application/json';
      request.body = JSON.stringify(options.body);
    }
    const response = await fetch(url, request);
    const data = await response.json().catch(() => ({}));
    if (!response.ok) throw new Error(data.error || 'The request could not be completed.');
    return data;
  }

  function showFeedback(element, message, kind = '') {
    if (!element) return;
    element.textContent = message;
    element.className = `feedback${kind ? ` ${kind}` : ''}`;
  }

  function formObject(form) {
    return Object.fromEntries(new FormData(form).entries());
  }

  function statusClass(status) {
    if (status === 'Found') return 'status-found';
    if (status === 'Returned') return 'status-returned';
    return '';
  }

  async function updateNavigation() {
    try {
      const { user } = await api('/api/auth/me');
      if (!user) return;
      $$('[data-auth-link]').forEach((link) => {
        link.href = user.role === 'admin' ? '/admin' : '/dashboard';
        link.textContent = 'Dashboard';
      });
      $$('[data-report-link]').forEach((link) => {
        link.href = user.role === 'admin' ? '/admin' : '/dashboard';
        link.textContent = user.role === 'admin' ? 'Admin dashboard' : 'Report an item';
      });
      const navUser = $('#nav-user');
      if (navUser) navUser.textContent = user.name;
    } catch (_error) {
      // Public pages remain useful if the session lookup fails.
    }
  }

  async function loadPublicItems(params = new URLSearchParams()) {
    const container = $('#recent-items');
    const feedback = $('#home-message');
    if (!container) return;
    container.innerHTML = '<div class="loading-note">Gathering reports…</div>';
    try {
      const { items } = await api(`/api/items?${params.toString()}`);
      if (!items.length) {
        container.innerHTML = '<div class="empty-state">No reports match that search yet. Try another word or category, or post a report of your own.</div>';
        return;
      }
      container.innerHTML = items.map((item) => `
        <article class="item-card">
          <div class="d-flex justify-content-between align-items-start gap-2">
            <span class="status-pill ${statusClass(item.status)}">${escapeHtml(item.status)}</span>
            <span class="small text-muted">${escapeHtml(item.category)}</span>
          </div>
          <h3>${escapeHtml(item.title)}</h3>
          <p>${escapeHtml(item.description)}</p>
          <div class="item-meta"><span>${escapeHtml(item.location)}</span><span>${escapeHtml(dateLabel(item.date))}</span></div>
        </article>`).join('');
      showFeedback(feedback, '');
    } catch (error) {
      container.innerHTML = '<div class="empty-state">We couldn’t load the noticeboard just now.</div>';
      showFeedback(feedback, error.message, 'error');
    }
  }

  async function submitForm(form, endpoint, options = {}) {
    const feedback = $('.feedback', form);
    const button = $('button[type="submit"]', form);
    const oldText = button ? button.textContent : '';
    if (button) {
      button.disabled = true;
      button.textContent = options.pendingText || 'Please wait…';
    }
    try {
      const result = await api(endpoint, {
        method: options.method || 'POST',
        body: formObject(form)
      });
      if (options.onSuccess) await options.onSuccess(result);
      if (options.reset !== false) form.reset();
      if (options.successText) showFeedback(feedback, options.successText, 'success');
      return result;
    } catch (error) {
      showFeedback(feedback, error.message, 'error');
      return null;
    } finally {
      if (button) {
        button.disabled = false;
        button.textContent = oldText;
      }
    }
  }

  function redirectFor(user) {
    window.location.assign(user.role === 'admin' ? '/admin' : '/dashboard');
  }

  async function initHome() {
    await updateNavigation();
    loadPublicItems();
    const form = $('#search-form');
    form?.addEventListener('submit', (event) => {
      event.preventDefault();
      loadPublicItems(new URLSearchParams([...new FormData(form).entries()].filter(([, value]) => value)));
    });
  }

  function initContact() {
    const form = $('#contact-form');
    form?.addEventListener('submit', (event) => {
      event.preventDefault();
      submitForm(form, '/api/contact', { successText: 'Your note is on its way. Thanks for getting in touch.' });
    });
    updateNavigation();
  }

  function initAuth() {
    const login = $('#login-form');
    login?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const result = await submitForm(login, '/api/auth/login', { reset: false });
      if (result?.user) redirectFor(result.user);
    });
    const register = $('#register-form');
    register?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const result = await submitForm(register, '/api/auth/register', { reset: false });
      if (result?.user) redirectFor(result.user);
    });
    const adminLogin = $('#admin-login-form');
    adminLogin?.addEventListener('submit', async (event) => {
      event.preventDefault();
      const result = await submitForm(adminLogin, '/api/admin/auth/login', { reset: false });
      if (result?.user) redirectFor(result.user);
    });
  }

  async function initDashboard() {
    const profileForm = $('#profile-form');
    const itemForm = $('#item-form');
    const list = $('#my-items');
    let user;

    try {
      ({ user } = await api('/api/auth/me'));
      $('#welcome-name').textContent = user.name;
      $('#nav-user').textContent = user.name;
      profileForm.elements.name.value = user.name;
      profileForm.elements.email.value = user.email;
    } catch (_error) {
      window.location.assign('/login');
      return;
    }

    async function refreshItems() {
      list.innerHTML = '<div class="loading-note">Loading your reports…</div>';
      try {
        const { items } = await api('/api/items/mine');
        if (!items.length) {
          list.innerHTML = '<div class="empty-state">You haven’t posted a report yet. Start with the form below.</div>';
          return;
        }
        list.innerHTML = items.map((item) => `
          <article class="my-item">
            <div>
              <span class="status-pill ${statusClass(item.status)}">${escapeHtml(item.status)}</span>
              <h3>${escapeHtml(item.title)}</h3>
              <p>${escapeHtml(item.category)} · ${escapeHtml(item.location)} · ${escapeHtml(dateLabel(item.date))}</p>
              <p class="mt-1">${escapeHtml(item.description)}</p>
            </div>
            <div class="my-item-actions">
              <button class="btn btn-outline-ink" type="button" data-edit-item="${escapeHtml(item._id)}">Edit</button>
              <button class="btn btn-outline-danger" type="button" data-delete-item="${escapeHtml(item._id)}">Delete</button>
            </div>
          </article>`).join('');
        list.dataset.items = JSON.stringify(items);
      } catch (error) {
        list.innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`;
      }
    }
    await refreshItems();

    profileForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const result = await submitForm(profileForm, '/api/auth/profile', {
        method: 'PUT', reset: false, successText: 'Your profile has been updated.'
      });
      if (result?.user) {
        $('#welcome-name').textContent = result.user.name;
        $('#nav-user').textContent = result.user.name;
      }
    });

    const passwordForm = $('#password-form');
    passwordForm.addEventListener('submit', (event) => {
      event.preventDefault();
      submitForm(passwordForm, '/api/auth/change-password', { successText: 'Your password has been updated.' });
    });

    function clearItemForm() {
      itemForm.reset();
      itemForm.elements.id.value = '';
      $('#item-form-title').textContent = 'Tell us what happened';
      itemForm.elements.date.value = new Date().toISOString().slice(0, 10);
      showFeedback($('.feedback', itemForm), '');
    }

    $('#new-item-button').addEventListener('click', () => {
      clearItemForm();
      itemForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
      itemForm.elements.title.focus();
    });
    $('#cancel-item-edit').addEventListener('click', clearItemForm);
    itemForm.elements.date.value = new Date().toISOString().slice(0, 10);
    itemForm.addEventListener('submit', async (event) => {
      event.preventDefault();
      const id = itemForm.elements.id.value;
      const result = await submitForm(itemForm, id ? `/api/items/${encodeURIComponent(id)}` : '/api/items', {
        method: id ? 'PUT' : 'POST',
        successText: id ? 'Your report has been updated.' : 'Your report has been posted.'
      });
      if (result) {
        clearItemForm();
        await refreshItems();
      }
    });

    list.addEventListener('click', async (event) => {
      const edit = event.target.closest('[data-edit-item]');
      const remove = event.target.closest('[data-delete-item]');
      const items = JSON.parse(list.dataset.items || '[]');
      if (edit) {
        const item = items.find((record) => record._id === edit.dataset.editItem);
        if (!item) return;
        itemForm.elements.id.value = item._id;
        itemForm.elements.title.value = item.title;
        itemForm.elements.status.value = item.status;
        itemForm.elements.category.value = item.category;
        itemForm.elements.location.value = item.location;
        itemForm.elements.date.value = dateInput(item.date);
        itemForm.elements.description.value = item.description;
        $('#item-form-title').textContent = 'Update your report';
        showFeedback($('.feedback', itemForm), '');
        itemForm.scrollIntoView({ behavior: 'smooth', block: 'center' });
        itemForm.elements.title.focus();
      } else if (remove && window.confirm('Delete this report? This can’t be undone.')) {
        try {
          await api(`/api/items/${encodeURIComponent(remove.dataset.deleteItem)}`, { method: 'DELETE' });
          showFeedback($('#dashboard-message'), 'Report deleted.', 'success');
          await refreshItems();
          if (itemForm.elements.id.value === remove.dataset.deleteItem) clearItemForm();
        } catch (error) {
          showFeedback($('#dashboard-message'), error.message, 'error');
        }
      }
    });
  }

  async function initAdminLogin() {
    const result = await api('/api/auth/me').catch(() => ({ user: null }));
    if (result.user?.role === 'admin') window.location.assign('/admin');
  }

  async function initAdmin() {
    try {
      const { user } = await api('/api/auth/me');
      $('#nav-user').textContent = user.name;
    } catch (_error) {
      window.location.assign('/admin/login');
      return;
    }

    const adminFeedback = $('#admin-message');
    const itemRows = $('#admin-items');
    const userRows = $('#admin-users');
    const messageList = $('#admin-messages');
    let items = [];
    let users = [];
    let messages = [];

    async function loadStats() {
      const { stats } = await api('/api/admin/stats');
      const values = [stats.users, stats.items, stats.lost, stats.found, stats.returned, stats.unreadMessages];
      $$('#admin-stats .stat-card strong').forEach((element, index) => { element.textContent = values[index]; });
    }

    async function loadItems() {
      itemRows.innerHTML = '<tr><td colspan="5" class="text-muted">Loading reports…</td></tr>';
      const query = new URLSearchParams();
      if ($('#admin-search').value.trim()) query.set('q', $('#admin-search').value.trim());
      if ($('#admin-status').value) query.set('status', $('#admin-status').value);
      try {
        ({ items } = await api(`/api/admin/items?${query}`));
        if (!items.length) {
          itemRows.innerHTML = '<tr><td colspan="5" class="text-muted py-4">No reports match those filters.</td></tr>';
          return;
        }
        itemRows.innerHTML = items.map((item) => `
          <tr>
            <td><strong>${escapeHtml(item.title)}</strong><div class="small text-muted">${escapeHtml(dateLabel(item.date))}</div></td>
            <td>${escapeHtml(item.category)}<div class="small text-muted">${escapeHtml(item.location)}</div></td>
            <td>${escapeHtml(item.owner?.name || 'Unknown')}<div class="small text-muted">${escapeHtml(item.owner?.email || '')}</div></td>
            <td><select class="form-select form-select-sm" aria-label="Change status for ${escapeHtml(item.title)}" data-status-item="${escapeHtml(item._id)}"><option ${item.status === 'Lost' ? 'selected' : ''}>Lost</option><option ${item.status === 'Found' ? 'selected' : ''}>Found</option><option ${item.status === 'Returned' ? 'selected' : ''}>Returned</option></select></td>
            <td class="text-end text-nowrap"><button class="btn btn-outline-ink btn-sm" type="button" data-admin-edit="${escapeHtml(item._id)}">Edit</button> <button class="btn btn-outline-danger btn-sm" type="button" data-admin-delete="${escapeHtml(item._id)}">Delete</button></td>
          </tr>`).join('');
      } catch (error) {
        itemRows.innerHTML = `<tr><td colspan="5" class="text-danger">${escapeHtml(error.message)}</td></tr>`;
      }
    }

    async function loadUsers() {
      userRows.innerHTML = '<tr><td colspan="6" class="text-muted">Loading members…</td></tr>';
      try {
        ({ users } = await api('/api/admin/users'));
        if (!users.length) {
          userRows.innerHTML = '<tr><td colspan="6" class="text-muted py-4">No members have registered yet.</td></tr>';
          return;
        }
        userRows.innerHTML = users.map((member) => `
          <tr><td><strong>${escapeHtml(member.name)}</strong></td><td>${escapeHtml(member.email)}</td><td>${escapeHtml(member.role)}</td><td>${escapeHtml(dateLabel(member.createdAt))}</td><td><span class="status-pill ${member.isActive ? 'status-found' : 'status-returned'}">${member.isActive ? 'Active' : 'Inactive'}</span></td><td class="text-end">${member.role === 'user' ? `<button class="btn btn-outline-ink btn-sm" type="button" data-toggle-user="${escapeHtml(member._id)}" data-active="${member.isActive}">${member.isActive ? 'Deactivate' : 'Reactivate'}</button>` : '<span class="small text-muted">Admin</span>'}</td></tr>`).join('');
      } catch (error) {
        userRows.innerHTML = `<tr><td colspan="6" class="text-danger">${escapeHtml(error.message)}</td></tr>`;
      }
    }

    async function loadMessages() {
      messageList.innerHTML = '<p class="text-muted">Loading messages…</p>';
      try {
        ({ messages } = await api('/api/admin/messages'));
        if (!messages.length) {
          messageList.innerHTML = '<div class="empty-state">No contact notes yet. New submissions will appear here.</div>';
          return;
        }
        messageList.innerHTML = messages.map((message) => `
          <article class="message-card ${message.isRead ? '' : 'unread'}">
            <div class="d-flex flex-wrap justify-content-between gap-2"><div><h3>${escapeHtml(message.subject)}</h3><span class="small text-muted">${escapeHtml(message.name)} · ${escapeHtml(dateLabel(message.createdAt))}</span></div><span class="status-pill ${message.isRead ? 'status-returned' : ''}">${message.isRead ? 'Read' : 'Unread'}</span></div>
            <p>${escapeHtml(message.message)}</p>
            <div class="message-actions"><a href="mailto:${encodeURIComponent(message.email)}">${escapeHtml(message.email)}</a><button type="button" class="btn btn-outline-ink btn-sm" data-toggle-message="${escapeHtml(message._id)}" data-read="${message.isRead}">${message.isRead ? 'Mark unread' : 'Mark read'}</button><button type="button" class="btn btn-outline-danger btn-sm" data-delete-message="${escapeHtml(message._id)}">Delete</button></div>
          </article>`).join('');
      } catch (error) {
        messageList.innerHTML = `<div class="empty-state">${escapeHtml(error.message)}</div>`;
      }
    }

    await Promise.all([loadStats(), loadItems(), loadUsers(), loadMessages()]);

    $$('.admin-tab').forEach((tab) => tab.addEventListener('click', () => {
      $$('.admin-tab').forEach((entry) => entry.classList.toggle('active', entry === tab));
      $$('[data-admin-section]').forEach((section) => section.classList.toggle('d-none', section.dataset.adminSection !== tab.dataset.adminTab));
    }));

    let searchTimer;
    $('#admin-search').addEventListener('input', () => {
      clearTimeout(searchTimer);
      searchTimer = setTimeout(loadItems, 250);
    });
    $('#admin-status').addEventListener('change', loadItems);

    itemRows.addEventListener('change', async (event) => {
      const select = event.target.closest('[data-status-item]');
      if (!select) return;
      try {
        await api(`/api/admin/items/${encodeURIComponent(select.dataset.statusItem)}/status`, { method: 'PATCH', body: { status: select.value } });
        showFeedback(adminFeedback, 'Report status updated.', 'success');
        await loadStats();
      } catch (error) {
        showFeedback(adminFeedback, error.message, 'error');
        await loadItems();
      }
    });

    const modalElement = $('#admin-item-modal');
    const itemModal = window.bootstrap ? bootstrap.Modal.getOrCreateInstance(modalElement) : null;
    itemRows.addEventListener('click', async (event) => {
      const editButton = event.target.closest('[data-admin-edit]');
      const deleteButton = event.target.closest('[data-admin-delete]');
      if (editButton) {
        const item = items.find((record) => record._id === editButton.dataset.adminEdit);
        if (!item) return;
        const form = $('#admin-item-form');
        form.elements.id.value = item._id;
        form.elements.title.value = item.title;
        form.elements.status.value = item.status;
        form.elements.category.value = item.category;
        form.elements.location.value = item.location;
        form.elements.date.value = dateInput(item.date);
        form.elements.description.value = item.description;
        showFeedback($('.feedback', form), '');
        itemModal?.show();
        if (!itemModal) modalElement.style.display = 'block';
      } else if (deleteButton && window.confirm('Permanently remove this report?')) {
        try {
          await api(`/api/admin/items/${encodeURIComponent(deleteButton.dataset.adminDelete)}`, { method: 'DELETE' });
          showFeedback(adminFeedback, 'Report removed from the noticeboard.', 'success');
          await Promise.all([loadItems(), loadStats()]);
        } catch (error) {
          showFeedback(adminFeedback, error.message, 'error');
        }
      }
    });

    $('#admin-item-form').addEventListener('submit', async (event) => {
      event.preventDefault();
      const form = event.currentTarget;
      const id = form.elements.id.value;
      const result = await submitForm(form, `/api/admin/items/${encodeURIComponent(id)}`, {
        method: 'PUT', reset: false, successText: 'Report details saved.'
      });
      if (result) {
        itemModal?.hide();
        showFeedback(adminFeedback, 'Report details saved.', 'success');
        await Promise.all([loadItems(), loadStats()]);
      }
    });

    userRows.addEventListener('click', async (event) => {
      const button = event.target.closest('[data-toggle-user]');
      if (!button) return;
      try {
        await api(`/api/admin/users/${encodeURIComponent(button.dataset.toggleUser)}`, {
          method: 'PATCH', body: { isActive: button.dataset.active !== 'true' }
        });
        showFeedback(adminFeedback, 'Member account updated.', 'success');
        await loadUsers();
      } catch (error) {
        showFeedback(adminFeedback, error.message, 'error');
      }
    });

    messageList.addEventListener('click', async (event) => {
      const toggle = event.target.closest('[data-toggle-message]');
      const remove = event.target.closest('[data-delete-message]');
      try {
        if (toggle) {
          await api(`/api/admin/messages/${encodeURIComponent(toggle.dataset.toggleMessage)}`, {
            method: 'PATCH', body: { isRead: toggle.dataset.read !== 'true' }
          });
        } else if (remove) {
          if (!window.confirm('Delete this contact note?')) return;
          await api(`/api/admin/messages/${encodeURIComponent(remove.dataset.deleteMessage)}`, { method: 'DELETE' });
        } else return;
        await Promise.all([loadMessages(), loadStats()]);
      } catch (error) {
        showFeedback(adminFeedback, error.message, 'error');
      }
    });
  }

  $$('[data-logout]').forEach((button) => button.addEventListener('click', async () => {
    try {
      await api('/api/auth/logout', { method: 'POST' });
      window.location.assign('/');
    } catch (error) {
      window.alert(error.message);
    }
  }));

  if (page === 'home') initHome();
  else if (page === 'contact') initContact();
  else if (page === 'login' || page === 'register' || page === 'admin-login') {
    initAuth();
    if (page === 'admin-login') initAdminLogin();
  } else if (page === 'dashboard') initDashboard();
  else if (page === 'admin-dashboard') initAdmin();
  else updateNavigation();
})();
