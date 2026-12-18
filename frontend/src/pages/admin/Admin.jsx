// Sorumlu: Emir Ali — Yönetici Paneli (İstatistikler, Kullanıcı Yönetimi, İlan Denetimi)
import { useCallback, useEffect, useState } from 'react';
import api, { errorMessage } from '../../api/client';
import { Button, ConfirmDialog, Input, Modal } from '../../components';
import { ROLE_LABELS, useAuth } from '../../context/AuthContext';
import { useDocumentTitle } from '../../hooks/useDocumentTitle';
import './Admin.css';

const PAGE_SIZE = 10;

function formatDate(iso) {
  if (!iso) return '-';
  try {
    return new Date(iso).toLocaleDateString('tr-TR', {
      day: '2-digit',
      month: '2-digit',
      year: 'numeric',
    });
  } catch {
    return '-';
  }
}

function formatMoney(value) {
  const num = Number(value || 0);
  return `${num.toLocaleString('tr-TR', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} ₺`;
}

export default function Admin() {
  useDocumentTitle('Yönetici Paneli');
  const { user: currentUser } = useAuth(); // ProtectedRoute roles=['admin'] sayesinde her zaman dolu

  const [tab, setTab] = useState('users');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);

  const [listings, setListings] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [loading, setLoading] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  // Onay modalı (window.confirm yerine ortak Modal + Button)
  const [confirmState, setConfirmState] = useState(null);

  // Yeni koç hesabı oluşturma modalı
  const [coachModalOpen, setCoachModalOpen] = useState(false);
  const [coachForm, setCoachForm] = useState({ name: '', email: '', password: '' });
  const [creatingCoach, setCreatingCoach] = useState(false);

  const buildUserParams = useCallback(
    (targetPage) => ({
      page: targetPage,
      limit: PAGE_SIZE,
      ...(roleFilter ? { role: roleFilter } : {}),
      ...(statusFilter ? { isActive: statusFilter } : {}),
      ...(search.trim() ? { search: search.trim() } : {}),
    }),
    [roleFilter, statusFilter, search]
  );

  const loadStatsAndListings = useCallback(async () => {
    const [statsRes, listingsRes] = await Promise.all([
      api.get('/admin/stats'),
      api.get('/admin/listings'),
    ]);
    setStats(statsRes.data);
    setListings(Array.isArray(listingsRes.data.listings) ? listingsRes.data.listings : []);
  }, []);

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [statsRes, usersRes, listingsRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users', { params: buildUserParams(1) }),
        api.get('/admin/listings'),
      ]);

      setStats(statsRes.data);
      setUsers(Array.isArray(usersRes.data.users) ? usersRes.data.users : []);
      setTotalUsers(Number(usersRes.data.total) || 0);
      setPage(1);
      setHasMore(Boolean(usersRes.data.hasMore));
      setListings(Array.isArray(listingsRes.data.listings) ? listingsRes.data.listings : []);
    } catch (err) {
      setErrorMsg(errorMessage(err, 'Yönetici paneli verileri yüklenemedi.'));
    } finally {
      setLoading(false);
    }
  }, [buildUserParams]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleLoadMore = async () => {
    if (!hasMore || loadingMore) return;
    const nextPage = page + 1;
    setLoadingMore(true);
    setErrorMsg('');
    try {
      const { data } = await api.get('/admin/users', { params: buildUserParams(nextPage) });
      const incoming = Array.isArray(data.users) ? data.users : [];
      setUsers((prev) => {
        const ids = new Set(prev.map((u) => u.id));
        return [...prev, ...incoming.filter((u) => !ids.has(u.id))];
      });
      setTotalUsers(Number(data.total) || totalUsers);
      setPage(nextPage);
      setHasMore(Boolean(data.hasMore));
    } catch (err) {
      setErrorMsg(errorMessage(err, 'Daha fazla kullanıcı yüklenemedi.'));
    } finally {
      setLoadingMore(false);
    }
  };

  const executeToggleBan = async (targetUser) => {
    setBusyId(`user-${targetUser.id}`);
    setFeedbackMsg('');
    setErrorMsg('');
    try {
      const { data } = await api.patch(`/admin/users/${targetUser.id}/ban`, {
        is_active: !targetUser.is_active,
      });
      setUsers((prev) => prev.map((u) => (u.id === targetUser.id ? data.user : u)));
      setFeedbackMsg(data.mesaj || 'Kullanıcı durumu güncellendi.');
      const statsRes = await api.get('/admin/stats');
      setStats(statsRes.data);
    } catch (err) {
      setErrorMsg(errorMessage(err, 'Kullanıcı durumu değiştirilemedi.'));
    } finally {
      setBusyId(null);
    }
  };

  const requestToggleBan = (targetUser) => {
    const banning = targetUser.is_active;
    setConfirmState({
      title: banning ? 'Kullanıcıyı Engelle' : 'Engeli Kaldır',
      message: banning
        ? `${targetUser.name} (${targetUser.email}) engellenecek ve açık oturumu anında sonlandırılacak. Devam etmek istiyor musunuz?`
        : `${targetUser.name} (${targetUser.email}) kullanıcısının engeli kaldırılacak. Devam etmek istiyor musunuz?`,
      confirmLabel: banning ? 'Engelle' : 'Engeli Kaldır',
      confirmVariant: banning ? 'danger' : 'primary',
      onConfirm: () => executeToggleBan(targetUser),
    });
  };

  const executeRoleChange = async (targetUser, nextRole) => {
    setBusyId(`role-${targetUser.id}`);
    setFeedbackMsg('');
    setErrorMsg('');
    try {
      const { data } = await api.patch(`/admin/users/${targetUser.id}/role`, { role: nextRole });
      setUsers((prev) => prev.map((u) => (u.id === targetUser.id ? data.user : u)));
      setFeedbackMsg(`${targetUser.name} rolü "${ROLE_LABELS[nextRole] || nextRole}" olarak güncellendi.`);
      const statsRes = await api.get('/admin/stats');
      setStats(statsRes.data);
    } catch (err) {
      setErrorMsg(errorMessage(err, 'Kullanıcı rolü değiştirilemedi.'));
    } finally {
      setBusyId(null);
    }
  };

  const requestRoleChange = (targetUser, nextRole) => {
    if (nextRole === targetUser.role) return;
    setConfirmState({
      title: 'Rol Değişikliğini Onayla',
      message: `${targetUser.name} kullanıcısının rolü "${ROLE_LABELS[targetUser.role]}" → "${ROLE_LABELS[nextRole]}" olarak değiştirilecek. Onaylıyor musunuz?`,
      confirmLabel: 'Rolü Güncelle',
      confirmVariant: 'primary',
      onConfirm: () => executeRoleChange(targetUser, nextRole),
    });
  };

  const executeDeleteUser = async (targetUser) => {
    setBusyId(`del-user-${targetUser.id}`);
    setFeedbackMsg('');
    setErrorMsg('');
    try {
      await api.delete(`/admin/users/${targetUser.id}`);
      setUsers((prev) => prev.filter((u) => u.id !== targetUser.id));
      setTotalUsers((prev) => Math.max(0, prev - 1));
      setFeedbackMsg(`"${targetUser.name}" kullanıcısı kalıcı olarak silindi.`);
      await loadStatsAndListings();
    } catch (err) {
      setErrorMsg(errorMessage(err, 'Kullanıcı silinemedi.'));
    } finally {
      setBusyId(null);
    }
  };

  const requestDeleteUser = (targetUser) => {
    setConfirmState({
      title: 'Kullanıcıyı Kalıcı Olarak Sil',
      message: `${targetUser.name} (${targetUser.email}) ve bu hesaba bağlı ilan/talep/mesaj kayıtları kalıcı olarak silinecek. Bu işlem geri alınamaz. Devam etmek istiyor musunuz?`,
      confirmLabel: 'Kalıcı Olarak Sil',
      confirmVariant: 'danger',
      onConfirm: () => executeDeleteUser(targetUser),
    });
  };

  const executeDeleteListing = async (listing) => {
    setBusyId(`listing-${listing.id}`);
    setFeedbackMsg('');
    setErrorMsg('');
    try {
      await api.delete(`/admin/listings/${listing.id}`);
      setListings((prev) => prev.filter((item) => item.id !== listing.id));
      setFeedbackMsg(`"${listing.title}" ilanı silindi.`);
      const statsRes = await api.get('/admin/stats');
      setStats(statsRes.data);
    } catch (err) {
      setErrorMsg(errorMessage(err, 'İlan silinemedi.'));
    } finally {
      setBusyId(null);
    }
  };

  const requestDeleteListing = (listing) => {
    setConfirmState({
      title: 'İlanı Kalıcı Olarak Sil',
      message: `"${listing.title}" ilanını kalıcı olarak silmek istediğinize emin misiniz? Bu işlem geri alınamaz.`,
      confirmLabel: 'İlanı Sil',
      confirmVariant: 'danger',
      onConfirm: () => executeDeleteListing(listing),
    });
  };

  const handleCreateCoach = async (e) => {
    e.preventDefault();
    setCreatingCoach(true);
    setErrorMsg('');
    setFeedbackMsg('');
    try {
      const { data } = await api.post('/admin/coaches', coachForm);
      setCoachModalOpen(false);
      setCoachForm({ name: '', email: '', password: '' });
      setFeedbackMsg(`"${data.user.name}" koç hesabı oluşturuldu.`);
      await loadAll();
      await loadStatsAndListings();
    } catch (err) {
      setErrorMsg(errorMessage(err, 'Koç hesabı oluşturulamadı.'));
    } finally {
      setCreatingCoach(false);
    }
  };

  const handleConfirmProceed = async () => {
    const action = confirmState?.onConfirm;
    setConfirmState(null);
    if (action) await action();
  };

  return (
    <div>
      <div className="admin-header">
        <h2>🛡️ Yönetici Paneli</h2>
        <div className="admin-header-actions">
          <Button variant="primary" onClick={() => setCoachModalOpen(true)}>
            + Koç Hesabı Oluştur
          </Button>
          <button type="button" className="admin-refresh-btn" onClick={loadAll} disabled={loading}>
            {loading ? 'Yenileniyor...' : '↻ Yenile'}
          </button>
        </div>
      </div>

      {errorMsg && <div className="admin-alert error">⚠️ {errorMsg}</div>}
      {feedbackMsg && <div className="admin-alert success">✅ {feedbackMsg}</div>}

      {/* İstatistik Kartları */}
      <div className="admin-stats-grid">
        <div className="admin-stat-card">
          <div className="admin-stat-label">Toplam Kullanıcı</div>
          <div className="admin-stat-value">{stats?.users?.total ?? '-'}</div>
          <div className="admin-stat-sub">
            {stats?.users
              ? `${stats.users.students} öğrenci · ${stats.users.coaches} koç · ${stats.users.banned} engelli`
              : 'Veri bekleniyor'}
          </div>
          {stats?.users && (
            <div className="admin-stat-highlight">
              Son 7 gün: +{stats.users.new_last_7_days ?? 0} yeni kayıt
            </div>
          )}
        </div>

        <div className="admin-stat-card green">
          <div className="admin-stat-label">Koç İlanları</div>
          <div className="admin-stat-value">{stats?.listings?.total ?? '-'}</div>
          <div className="admin-stat-sub">
            {stats?.listings ? `${stats.listings.active} aktif ilan yayında` : 'Veri bekleniyor'}
          </div>
        </div>

        <div className="admin-stat-card amber">
          <div className="admin-stat-label">Aktif Talepler</div>
          <div className="admin-stat-value">{stats?.requests?.active ?? '-'}</div>
          <div className="admin-stat-sub">
            {stats?.requests
              ? `Toplam ${stats.requests.total} · ${stats.requests.pending} beklemede · ${stats.requests.approved} onaylı · ${stats.requests.paid} ödenmiş`
              : 'Veri bekleniyor'}
          </div>
        </div>

        <div className="admin-stat-card purple">
          <div className="admin-stat-label">Toplam Ödeme Tutarı</div>
          <div className="admin-stat-value">
            {stats?.activity ? formatMoney(stats.activity.total_revenue) : '-'}
          </div>
          <div className="admin-stat-sub">
            {stats?.activity
              ? `${stats.activity.payments} ödeme · ${stats.activity.messages} mesaj · ${stats.activity.exams} deneme`
              : 'Veri bekleniyor'}
          </div>
        </div>
      </div>

      {/* Sekmeler */}
      <div className="admin-tabs">
        <button
          type="button"
          className={`admin-tab-btn ${tab === 'users' ? 'active' : ''}`}
          onClick={() => setTab('users')}
        >
          👥 Kullanıcılar ({totalUsers})
        </button>
        <button
          type="button"
          className={`admin-tab-btn ${tab === 'listings' ? 'active' : ''}`}
          onClick={() => setTab('listings')}
        >
          📢 İlan Denetimi ({listings.length})
        </button>
      </div>

      {/* Kullanıcı Tablosu */}
      {tab === 'users' && (
        <div className="card">
          <div className="admin-toolbar">
            <input
              type="text"
              placeholder="Ad veya e-posta ile ara..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            <select value={roleFilter} onChange={(e) => setRoleFilter(e.target.value)}>
              <option value="">Tüm Roller</option>
              <option value="student">Öğrenci</option>
              <option value="coach">Koç</option>
              <option value="admin">Yönetici</option>
            </select>
            <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
              <option value="">Tüm Durumlar</option>
              <option value="true">Aktif</option>
              <option value="false">Engelli</option>
            </select>
          </div>

          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Ad Soyad</th>
                  <th>E-posta</th>
                  <th>Rol</th>
                  <th>Durum</th>
                  <th>Kayıt Tarihi</th>
                  <th>İşlem</th>
                </tr>
              </thead>
              <tbody>
                {users.length === 0 ? (
                  <tr>
                    <td colSpan={7} style={{ textAlign: 'center', color: '#64748b', padding: 20 }}>
                      {loading ? 'Kullanıcılar yükleniyor...' : 'Filtrelere uygun kullanıcı bulunamadı.'}
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const isSelf = Number(currentUser.id) === Number(u.id);
                    return (
                      <tr key={u.id}>
                        <td>#{u.id}</td>
                        <td>
                          <b>{u.name}</b>
                        </td>
                        <td>{u.email}</td>
                        <td>
                          {isSelf ? (
                            <span className={`admin-pill role-${u.role}`}>
                              {ROLE_LABELS[u.role] || u.role}
                            </span>
                          ) : (
                            <select
                              className="admin-role-select"
                              value={u.role}
                              disabled={busyId === `role-${u.id}`}
                              onChange={(e) => requestRoleChange(u, e.target.value)}
                              aria-label={`${u.name} rolü`}
                            >
                              <option value="student">Öğrenci</option>
                              <option value="coach">Koç</option>
                              <option value="admin">Yönetici</option>
                            </select>
                          )}
                        </td>
                        <td>
                          <span className={`admin-pill ${u.is_active ? 'active' : 'banned'}`}>
                            {u.is_active ? 'Aktif' : 'Engelli'}
                          </span>
                        </td>
                        <td>{formatDate(u.created_at)}</td>
                        <td>
                          <div className="admin-row-actions">
                            <button
                              type="button"
                              className={`admin-action-btn ${u.is_active ? 'warning' : 'success'}`}
                              disabled={isSelf || busyId === `user-${u.id}` || busyId === `del-user-${u.id}`}
                              onClick={() => requestToggleBan(u)}
                              title={isSelf ? 'Kendi hesabınızı engelleyemezsiniz' : ''}
                            >
                              {busyId === `user-${u.id}`
                                ? '...'
                                : u.is_active
                                  ? 'Engelle'
                                  : 'Engeli Kaldır'}
                            </button>
                            <button
                              type="button"
                              className="admin-action-btn danger"
                              disabled={isSelf || busyId === `del-user-${u.id}` || busyId === `user-${u.id}`}
                              onClick={() => requestDeleteUser(u)}
                              title={isSelf ? 'Kendi hesabınızı silemezsiniz' : 'Kullanıcıyı kalıcı olarak sil'}
                            >
                              {busyId === `del-user-${u.id}` ? '...' : 'Sil'}
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          <div className="admin-pagination">
            <span className="admin-pagination-info">
              Gösterilen: <b>{users.length}</b> / <b>{totalUsers}</b> kullanıcı
            </span>
            {hasMore && (
              <Button variant="secondary" onClick={handleLoadMore} disabled={loadingMore}>
                {loadingMore ? 'Yükleniyor...' : 'Daha Fazla Yükle'}
              </Button>
            )}
          </div>
        </div>
      )}

      {/* İlan Denetimi Tablosu */}
      {tab === 'listings' && (
        <div className="card">
          <div className="admin-table-wrap">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Başlık</th>
                  <th>Branş</th>
                  <th>Koç</th>
                  <th>Ücret</th>
                  <th>Durum</th>
                  <th>Tarih</th>
                  <th>İşlem</th>
                </tr>
              </thead>
              <tbody>
                {listings.length === 0 ? (
                  <tr>
                    <td colSpan={8} style={{ textAlign: 'center', color: '#64748b', padding: 20 }}>
                      {loading ? 'İlanlar yükleniyor...' : 'Kayıtlı ilan bulunamadı.'}
                    </td>
                  </tr>
                ) : (
                  listings.map((item) => (
                    <tr key={item.id}>
                      <td>#{item.id}</td>
                      <td>
                        <b>{item.title}</b>
                        {item.description && (
                          <div style={{ fontSize: 12, color: '#64748b' }}>{item.description}</div>
                        )}
                      </td>
                      <td>{item.subject || '-'}</td>
                      <td>
                        {item.coach_name || `Koç #${item.coach_id}`}
                        {item.coach_email && (
                          <div style={{ fontSize: 12, color: '#64748b' }}>{item.coach_email}</div>
                        )}
                      </td>
                      <td>{formatMoney(item.price)}</td>
                      <td>
                        <span className={`admin-pill ${item.is_active ? 'active' : 'banned'}`}>
                          {item.is_active ? 'Aktif' : 'Pasif'}
                        </span>
                      </td>
                      <td>{formatDate(item.created_at)}</td>
                      <td>
                        <button
                          type="button"
                          className="admin-action-btn danger"
                          disabled={busyId === `listing-${item.id}`}
                          onClick={() => requestDeleteListing(item)}
                        >
                          {busyId === `listing-${item.id}` ? '...' : 'İlanı Sil'}
                        </button>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Ortak Onay Penceresi (Kenan'ın ConfirmDialog bileşeni) */}
      <ConfirmDialog
        open={Boolean(confirmState)}
        title={confirmState?.title || 'Onay'}
        message={confirmState?.message}
        confirmLabel={confirmState?.confirmLabel || 'Onayla'}
        variant={confirmState?.confirmVariant || 'danger'}
        onConfirm={handleConfirmProceed}
        onCancel={() => setConfirmState(null)}
      />

      {/* Yeni Koç Hesabı Oluşturma Modalı */}
      <Modal
        open={coachModalOpen}
        onClose={() => setCoachModalOpen(false)}
        title="Yeni Koç Hesabı Oluştur"
      >
        <form onSubmit={handleCreateCoach} style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
          <Input
            label="Ad Soyad"
            placeholder="Örn. Ahmet Koç"
            value={coachForm.name}
            onChange={(e) => setCoachForm((p) => ({ ...p, name: e.target.value }))}
            required
          />
          <Input
            label="E-posta"
            type="email"
            placeholder="ahmet@koc.com"
            value={coachForm.email}
            onChange={(e) => setCoachForm((p) => ({ ...p, email: e.target.value }))}
            required
          />
          <Input
            label="Geçici Şifre"
            type="password"
            placeholder="En az 6 karakter"
            value={coachForm.password}
            onChange={(e) => setCoachForm((p) => ({ ...p, password: e.target.value }))}
            required
          />
          <div className="flex" style={{ justifyContent: 'flex-end', marginTop: 8 }}>
            <Button variant="secondary" type="button" onClick={() => setCoachModalOpen(false)}>
              İptal
            </Button>
            <Button variant="primary" type="submit" disabled={creatingCoach}>
              {creatingCoach ? 'Oluşturuluyor...' : 'Koç Oluştur'}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
