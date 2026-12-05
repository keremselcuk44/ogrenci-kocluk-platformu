// Sorumlu: Emir Ali — Yönetici Paneli (İstatistikler, Kullanıcı Yönetimi, İlan Denetimi)
import { useCallback, useEffect, useMemo, useState } from 'react';
import api from '../../api/client';
import { getStoredUser } from '../../api/socket';
import NotificationCenter from '../chat/NotificationCenter';
import './Admin.css';

const ROLE_LABELS = {
  student: 'Öğrenci',
  coach: 'Koç',
  admin: 'Yönetici',
};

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

export default function Admin() {
  const currentUser = useMemo(() => getStoredUser(), []);

  const [tab, setTab] = useState('users');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [listings, setListings] = useState([]);
  const [search, setSearch] = useState('');
  const [roleFilter, setRoleFilter] = useState('');
  const [loading, setLoading] = useState(false);
  const [busyId, setBusyId] = useState(null);
  const [errorMsg, setErrorMsg] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState('');

  const loadAll = useCallback(async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const [statsRes, usersRes, listingsRes] = await Promise.all([
        api.get('/admin/stats'),
        api.get('/admin/users', {
          params: {
            ...(roleFilter ? { role: roleFilter } : {}),
            ...(search.trim() ? { search: search.trim() } : {}),
          },
        }),
        api.get('/admin/listings'),
      ]);

      setStats(statsRes.data);
      setUsers(Array.isArray(usersRes.data.users) ? usersRes.data.users : []);
      setListings(Array.isArray(listingsRes.data.listings) ? listingsRes.data.listings : []);
    } catch (err) {
      const status = err.response?.status;
      if (status === 401 || status === 403) {
        setErrorMsg(
          'Bu panele erişim için yönetici (admin@koc.com) hesabıyla giriş yapmanız gerekiyor.'
        );
      } else {
        setErrorMsg(err.response?.data?.hata || 'Yönetici paneli verileri yüklenemedi.');
      }
    } finally {
      setLoading(false);
    }
  }, [roleFilter, search]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);

  const handleToggleBan = async (user) => {
    const actionLabel = user.is_active ? 'engellemek' : 'engelini kaldırmak';
    if (!window.confirm(`${user.name} (${user.email}) kullanıcısını ${actionLabel} istiyor musunuz?`)) {
      return;
    }

    setBusyId(`user-${user.id}`);
    setFeedbackMsg('');
    setErrorMsg('');
    try {
      const { data } = await api.patch(`/admin/users/${user.id}/ban`, {
        is_active: !user.is_active,
      });
      setUsers((prev) => prev.map((u) => (u.id === user.id ? data.user : u)));
      setFeedbackMsg(data.mesaj || 'Kullanıcı durumu güncellendi.');
      const statsRes = await api.get('/admin/stats');
      setStats(statsRes.data);
    } catch (err) {
      setErrorMsg(err.response?.data?.hata || 'Kullanıcı durumu değiştirilemedi.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteListing = async (listing) => {
    if (!window.confirm(`"${listing.title}" ilanını kalıcı olarak silmek istiyor musunuz?`)) {
      return;
    }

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
      setErrorMsg(err.response?.data?.hata || 'İlan silinemedi.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div>
      <div className="admin-header">
        <h2>🛡️ Yönetici Paneli</h2>
        <div className="admin-header-actions">
          <button type="button" className="admin-refresh-btn" onClick={loadAll} disabled={loading}>
            {loading ? 'Yenileniyor...' : '↻ Yenile'}
          </button>
          <NotificationCenter userId={currentUser?.id} />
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
        </div>

        <div className="admin-stat-card green">
          <div className="admin-stat-label">Koç İlanları</div>
          <div className="admin-stat-value">{stats?.listings?.total ?? '-'}</div>
          <div className="admin-stat-sub">
            {stats?.listings ? `${stats.listings.active} aktif ilan yayında` : 'Veri bekleniyor'}
          </div>
        </div>

        <div className="admin-stat-card amber">
          <div className="admin-stat-label">Koçluk Talepleri</div>
          <div className="admin-stat-value">{stats?.requests?.total ?? '-'}</div>
          <div className="admin-stat-sub">
            {stats?.requests
              ? `${stats.requests.pending} beklemede · ${stats.requests.approved} onaylı · ${stats.requests.completed} tamamlandı`
              : 'Veri bekleniyor'}
          </div>
        </div>

        <div className="admin-stat-card purple">
          <div className="admin-stat-label">Platform Aktivitesi</div>
          <div className="admin-stat-value">{stats?.activity?.messages ?? '-'}</div>
          <div className="admin-stat-sub">
            {stats?.activity
              ? `mesaj · ${stats.activity.exams} deneme · ${stats.activity.notifications} bildirim`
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
          👥 Kullanıcılar ({users.length})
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
                      {loading ? 'Kullanıcılar yükleniyor...' : 'Gösterilecek kullanıcı yok.'}
                    </td>
                  </tr>
                ) : (
                  users.map((u) => {
                    const isSelf = currentUser && Number(currentUser.id) === Number(u.id);
                    return (
                      <tr key={u.id}>
                        <td>#{u.id}</td>
                        <td>
                          <b>{u.name}</b>
                        </td>
                        <td>{u.email}</td>
                        <td>
                          <span className={`admin-pill role-${u.role}`}>
                            {ROLE_LABELS[u.role] || u.role}
                          </span>
                        </td>
                        <td>
                          <span className={`admin-pill ${u.is_active ? 'active' : 'banned'}`}>
                            {u.is_active ? 'Aktif' : 'Engelli'}
                          </span>
                        </td>
                        <td>{formatDate(u.created_at)}</td>
                        <td>
                          <button
                            type="button"
                            className={`admin-action-btn ${u.is_active ? 'danger' : 'success'}`}
                            disabled={isSelf || busyId === `user-${u.id}`}
                            onClick={() => handleToggleBan(u)}
                            title={isSelf ? 'Kendi hesabınızı engelleyemezsiniz' : ''}
                          >
                            {busyId === `user-${u.id}`
                              ? '...'
                              : u.is_active
                                ? 'Engelle'
                                : 'Engeli Kaldır'}
                          </button>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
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
                    <td colSpan={7} style={{ textAlign: 'center', color: '#64748b', padding: 20 }}>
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
                      <td>
                        {item.coach_name || `Koç #${item.coach_id}`}
                        {item.coach_email && (
                          <div style={{ fontSize: 12, color: '#64748b' }}>{item.coach_email}</div>
                        )}
                      </td>
                      <td>{item.price} ₺</td>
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
                          onClick={() => handleDeleteListing(item)}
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
    </div>
  );
}
