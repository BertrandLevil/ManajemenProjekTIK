/**
 * Notifikasi status aksi API global untuk seluruh halaman ComicID.
 * Mencakup request mutasi: POST, PUT, PATCH, dan DELETE.
 */
const STATUS_STYLE = `
#comicid-action-status { position: fixed; top: 22px; right: 22px; z-index: 99999; display: flex; flex-direction: column; gap: 10px; width: min(360px, calc(100vw - 32px)); pointer-events: none; }
.comicid-status-toast { display: flex; align-items: flex-start; gap: 11px; padding: 13px 15px; border-radius: 12px; background: #fff; color: #202124; border: 1px solid #e5e7eb; box-shadow: 0 8px 28px rgba(0,0,0,.14); font: 500 13px/1.45 Inter, system-ui, sans-serif; opacity: 0; transform: translateY(-8px); transition: opacity .18s ease, transform .18s ease; }
.comicid-status-toast.is-visible { opacity: 1; transform: translateY(0); }
.comicid-status-icon { flex: 0 0 21px; width: 21px; height: 21px; display: grid; place-items: center; border-radius: 50%; font-weight: 800; }
.comicid-status-toast.is-loading .comicid-status-icon { color: #2563eb; background: #dbeafe; }
.comicid-status-toast.is-info .comicid-status-icon { color: #1d4ed8; background: #dbeafe; }
.comicid-status-toast.is-warning .comicid-status-icon { color: #b45309; background: #fef3c7; }
.comicid-status-toast.is-success .comicid-status-icon { color: #15803d; background: #dcfce7; }
.comicid-status-toast.is-error .comicid-status-icon { color: #b91c1c; background: #fee2e2; }
.comicid-status-toast strong { display: block; margin-bottom: 1px; font-size: 13px; }
.comicid-status-toast span { color: #60646c; font-weight: 400; }
@media (prefers-reduced-motion: reduce) { .comicid-status-toast { transition: none; } }
`;
const LOGOUT_NOTICE_KEY = 'comicid_logout_notice_pending';

function getStatusHost() {
    let host = document.getElementById('comicid-action-status');
    if (!host) {
        if (!document.getElementById('comicid-action-status-style')) {
            const style = document.createElement('style');
            style.id = 'comicid-action-status-style';
            style.textContent = STATUS_STYLE;
            document.head.appendChild(style);
        }
        host = document.createElement('div');
        host.id = 'comicid-action-status';
        host.setAttribute('aria-live', 'polite');
        host.setAttribute('aria-atomic', 'false');
        document.body.appendChild(host);
    }
    return host;
}

export function clearActionStatuses() {
    document.getElementById('comicid-action-status')?.replaceChildren();
}

function createStatus(title, detail, state = 'loading') {
    const toast = document.createElement('div');
    toast.className = `comicid-status-toast is-${state}`;
    toast.setAttribute('role', state === 'error' ? 'alert' : 'status');
    const icon = document.createElement('div');
    icon.className = 'comicid-status-icon';
    icon.textContent = state === 'loading' ? '…' : state === 'success' ? '✓' : state === 'info' ? 'i' : '!';
    const content = document.createElement('div');
    const heading = document.createElement('strong');
    heading.textContent = title;
    const description = document.createElement('span');
    description.textContent = detail;
    content.append(heading, description);
    toast.append(icon, content);
    getStatusHost().appendChild(toast);
    requestAnimationFrame(() => toast.classList.add('is-visible'));
    return { toast, icon, heading, description };
}

export function showActionNotice(title, detail, state = 'info', duration = 3500) {
    const status = createStatus(title, detail, state);
    window.setTimeout(() => {
        status.toast.classList.remove('is-visible');
        window.setTimeout(() => status.toast.remove(), 220);
    }, duration);
    return status;
}

function finishStatus(status, title, detail, state) {
    status.toast.className = `comicid-status-toast is-${state} is-visible`;
    status.icon.textContent = state === 'success' ? '✓' : '!';
    status.heading.textContent = title;
    status.description.textContent = detail;
    window.setTimeout(() => {
        status.toast.classList.remove('is-visible');
        window.setTimeout(() => status.toast.remove(), 220);
    }, state === 'success' ? 3000 : 5000);
}

function getRequestInfo(input, init) {
    const method = String(init?.method || input?.method || 'GET').toUpperCase();
    let path = '';
    try {
        path = new URL(typeof input === 'string' ? input : input.url, window.location.href).pathname;
    } catch { /* Non-standard request input. */ }
    return { method, path };
}

function actionLabel(method, path) {
    const normalized = path.toLowerCase();
    const labels = [
        ['/api/login', 'login'], ['/api/register', 'registrasi'], ['/api/logout', 'logout'],
        ['/api/user/profile', 'profil'], ['/api/user/avatar', 'foto profil'],
        ['/api/admin/users', 'data pengguna'], ['/api/comics/verify', 'verifikasi komik'],
        ['/api/comics', 'data komik'], ['/api/chapters', 'data bab'],
        ['/api/chapter-pages', 'halaman komik'], ['/api/categories', 'kategori'],
        ['/api/reviews', 'ulasan'], ['/api/bookmarks', 'bookmark'], ['/api/history', 'riwayat baca'],
        ['/api/payment', 'pembayaran'], ['/api/creator-requests', 'pengajuan kreator'],
        ['/api/creator-upgrades', 'upgrade kreator'], ['/api/royalty', 'royalti']
    ];
    const match = labels.find(([prefix]) => normalized.startsWith(prefix));
    const resource = match?.[1] || (path.split('/').filter(Boolean).pop() || 'data').replace(/[-_]/g, ' ');
    const verb = ({ POST: 'Menyimpan', PUT: 'Memperbarui', PATCH: 'Memperbarui', DELETE: 'Menghapus' })[method] || 'Memproses';
    if (method === 'POST' && normalized.endsWith('/login')) return 'Login';
    if (method === 'POST' && normalized.endsWith('/logout')) return 'Logout';
    return `${verb} ${resource}`;
}

async function responseIndicatesFailure(response) {
    if (!response.ok) return true;
    try {
        const contentType = response.headers.get('content-type') || '';
        if (!contentType.includes('application/json')) return false;
        const payload = await response.clone().json();
        return payload?.success === false || Boolean(payload?.error);
    } catch {
        return false;
    }
}

export function installActionStatus() {
    window.comicIdNotify = showActionNotice;
    if (window.__comicIdActionStatusInstalled || typeof window.fetch !== 'function') return;
    window.__comicIdActionStatusInstalled = true;
    const originalFetch = window.fetch.bind(window);

    window.fetch = async function (input, init) {
        const { method, path } = getRequestInfo(input, init);
        const shouldShow =
            ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method) &&
            path.startsWith('/api/') &&
            !(method === 'POST' && path.toLowerCase() === '/api/ads') &&
            !(method === 'POST' && path.toLowerCase() === '/api/comics/view') &&
            !path.toLowerCase().endsWith('/api/logout');
        const label = actionLabel(method, path);
        const status = shouldShow ? createStatus('Sedang diproses', `${label}…`) : null;

        try {
            const response = await originalFetch(input, init);
            if (status) {
                const failed = await responseIndicatesFailure(response);
                if (failed) {
                    finishStatus(status, 'Gagal', `${label} gagal (HTTP ${response.status}).`, 'error');
                } else {
                    finishStatus(status, 'Berhasil', `${label} berhasil.`, 'success');
                }
            }
            return response;
        } catch (error) {
            if (status) finishStatus(status, 'Koneksi bermasalah', `${label} tidak dapat diselesaikan. Periksa koneksi lalu coba lagi.`, 'error');
            throw error;
        }
    };

    if (sessionStorage.getItem(LOGOUT_NOTICE_KEY) === '1') {
        sessionStorage.removeItem(LOGOUT_NOTICE_KEY);
        const status = createStatus('Logout berhasil', 'Anda telah keluar dari akun.', 'success');
        window.setTimeout(() => {
            status.toast.classList.remove('is-visible');
            window.setTimeout(() => status.toast.remove(), 220);
        }, 3000);
    }
}
