// Sorumlu: Recep — İlanlar
//   Ziyaretçi / öğrenci → yayındaki tüm ilanlar (GET /listings)
//   Koç                 → yalnızca kendi ilanları, pasifler dahil (GET /listings/mine)
//   Yönetici            → pasifler dahil tüm ilanlar (GET /listings/all)
import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api, { errorMessage } from '../../api/client';
import { useAuth } from '../../context/AuthContext';
import { Button, Card, Input, Modal, Loading } from '../../components';
import { ConfirmModal, RequestModal, Toast, formatPrice, useToast } from './shared';

const EMPTY_FORM = { title: '', description: '', subject: '', price: '' };
const EMPTY_FILTERS = { search: '', subject: '', sort: 'newest', maxPrice: '' };

const SORT_OPTIONS = [
  { value: 'newest', label: 'En yeni' },
  { value: 'price_asc', label: 'Fiyat: düşükten yükseğe' },
  { value: 'price_desc', label: 'Fiyat: yüksekten düşüğe' },
];

const shorten = (text, max = 140) =>
  !text ? 'Açıklama yok.' : text.length > max ? `${text.slice(0, max).trim()}…` : text;

export default function Listings() {
  const { user, hasRole } = useAuth();
  const navigate = useNavigate();
  const isCoach = hasRole('coach');
  const isStudent = hasRole('student');
  const isAdmin = hasRole('admin');

  const endpoint = isCoach ? '/listings/mine' : isAdmin ? '/listings/all' : '/listings';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState(EMPTY_FILTERS);
  const [subjects, setSubjects] = useState([]);
  const { toast, showToast, hideToast } = useToast();

  // İlan ekle / düzenle penceresi
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Silme onayı, yayın durumu değişimi, talep penceresi
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [togglingId, setTogglingId] = useState(null);
  const [reqListing, setReqListing] = useState(null);

  const hasFilters =
    filters.search.trim() !== '' || filters.subject !== '' || filters.maxPrice !== '' || filters.sort !== 'newest';

  const load = useCallback(async () => {
    try {
      const params = { sort: filters.sort };
      if (filters.search.trim()) params.search = filters.search.trim();
      if (filters.subject) params.subject = filters.subject;
      if (filters.maxPrice !== '') params.maxPrice = filters.maxPrice;
      const { data } = await api.get(endpoint, { params });
      setItems(Array.isArray(data) ? data : []);
      setError('');
    } catch (err) {
      setError(errorMessage(err, 'İlanlar yüklenemedi'));
    } finally {
      setLoading(false);
    }
  }, [endpoint, filters]);

  // Yazarken her tuşta istek atmamak için 300 ms bekle
  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

  // Branş filtresi seçenekleri
  useEffect(() => {
    api.get('/listings/subjects')
      .then(({ data }) => setSubjects(Array.isArray(data) ? data : []))
      .catch(() => setSubjects([]));
  }, []);

  const changeFilter = (e) => setFilters({ ...filters, [e.target.name]: e.target.value });

  // ---- Koç: ilan ekle / düzenle ----
  const openCreate = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setFormError('');
    setModalOpen(true);
  };

  const openEdit = (l) => {
    setEditingId(l.id);
    setForm({
      title: l.title || '',
      description: l.description || '',
      subject: l.subject || '',
      price: l.price ?? '',
    });
    setFormError('');
    setModalOpen(true);
  };

  const changeForm = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const save = async () => {
    if (!form.title.trim()) return setFormError('Başlık boş olamaz');
    if (form.price === '' || Number(form.price) < 0) return setFormError('Fiyat 0 veya daha büyük olmalı');

    setSaving(true);
    setFormError('');
    try {
      const body = {
        title: form.title,
        description: form.description,
        subject: form.subject,
        price: Number(form.price),
      };
      if (editingId) await api.put(`/listings/${editingId}`, body);
      else await api.post('/listings', body);
      setModalOpen(false);
      showToast(editingId ? 'İlan güncellendi' : 'İlan eklendi');
      await load();
    } catch (err) {
      setFormError(errorMessage(err, 'Kaydedilemedi'));
    } finally {
      setSaving(false);
    }
  };

  const toggleActive = async (l) => {
    setTogglingId(l.id);
    try {
      await api.put(`/listings/${l.id}`, { is_active: !l.is_active });
      showToast(l.is_active ? 'İlan yayından kaldırıldı' : 'İlan yeniden yayında');
      await load();
    } catch (err) {
      showToast(errorMessage(err, 'İlan güncellenemedi'), 'error');
    } finally {
      setTogglingId(null);
    }
  };

  const confirmDelete = async () => {
    setDeleting(true);
    try {
      const { data } = await api.delete(`/listings/${toDelete.id}`);
      showToast(data.mesaj || 'İlan silindi');
      setToDelete(null);
      await load();
    } catch (err) {
      showToast(errorMessage(err, 'Silinemedi'), 'error');
    } finally {
      setDeleting(false);
    }
  };

  const title = isCoach ? '📢 İlanlarım' : isAdmin ? '📢 Tüm İlanlar' : '🔎 Koç İlanları';

  return (
    <div>
      <div className="flex-between" style={{ marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>{title}</h2>
        {isCoach && <Button variant="accent" onClick={openCreate}>+ İlan ekle</Button>}
      </div>

      {/* Filtreler */}
      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div style={{ flex: 2, minWidth: 200 }}>
          <Input label="Ara" name="search" placeholder="Başlık ya da açıklama..." value={filters.search} onChange={changeFilter} />
        </div>
        <div style={{ flex: 1, minWidth: 150 }}>
          <Input label="Branş" as="select" name="subject" value={filters.subject} onChange={changeFilter}>
            <option value="">Tüm branşlar</option>
            {subjects.map((s) => <option key={s} value={s}>{s}</option>)}
          </Input>
        </div>
        <div style={{ flex: 1, minWidth: 180 }}>
          <Input label="Sırala" as="select" name="sort" value={filters.sort} onChange={changeFilter}>
            {SORT_OPTIONS.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
          </Input>
        </div>
        <div style={{ flex: 1, minWidth: 130 }}>
          <Input label="En çok fiyat (₺)" type="number" min="0" name="maxPrice" value={filters.maxPrice} onChange={changeFilter} />
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <Card>
          {hasFilters ? (
            <div className="flex-between">
              <span className="text-muted">Aramanıza uygun ilan bulunamadı.</span>
              <Button variant="secondary" onClick={() => setFilters(EMPTY_FILTERS)}>Filtreleri temizle</Button>
            </div>
          ) : isCoach ? (
            <div className="flex-between">
              <span className="text-muted">Henüz ilanın yok. İlk ilanını ekleyerek öğrencilere ulaş.</span>
              <Button variant="accent" onClick={openCreate}>+ İlan ekle</Button>
            </div>
          ) : (
            <span className="text-muted">Şu an yayında ilan yok.</span>
          )}
        </Card>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
          {items.map((l) => {
            const mine = isCoach && l.coach_id === user?.id;
            const showStatus = isCoach || isAdmin;
            return (
              <Card
                key={l.id}
                title={l.is_active ? <Link to={`/listings/${l.id}`}>{l.title}</Link> : l.title}
                subtitle={[l.subject || 'Genel', !isCoach && l.coach_name ? `Koç: ${l.coach_name}` : null]
                  .filter(Boolean)
                  .join(' · ')}
                action={
                  showStatus && (
                    <span className={`badge ${l.is_active ? 'badge-success' : 'badge-warning'}`}>
                      {l.is_active ? 'Yayında' : 'Pasif'}
                    </span>
                  )
                }
              >
                <p>{shorten(l.description)}</p>
                <div className="flex-between">
                  <b>{formatPrice(l.price)}</b>
                  <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                    {mine && (
                      <>
                        <Button variant="secondary" loading={togglingId === l.id} onClick={() => toggleActive(l)}>
                          {l.is_active ? 'Yayından kaldır' : 'Yayına al'}
                        </Button>
                        <Button variant="secondary" onClick={() => openEdit(l)}>Düzenle</Button>
                        <Button variant="danger" onClick={() => setToDelete(l)}>Sil</Button>
                      </>
                    )}
                    {isStudent && (
                      <Button variant="primary" onClick={() => setReqListing(l)}>Talep gönder</Button>
                    )}
                    {!user && (
                      <Button variant="primary" onClick={() => navigate(`/listings/${l.id}`)}>İncele</Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      {/* İlan ekle / düzenle */}
      <Modal
        open={modalOpen}
        onClose={() => setModalOpen(false)}
        title={editingId ? 'İlanı düzenle' : 'Yeni ilan'}
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalOpen(false)}>Vazgeç</Button>
            <Button variant="accent" loading={saving} onClick={save} style={{ marginLeft: 8 }}>Kaydet</Button>
          </>
        }
      >
        <Input label="Başlık" name="title" maxLength={150} value={form.title} onChange={changeForm} />
        <Input label="Branş" name="subject" maxLength={50} placeholder="Matematik, Fen..." value={form.subject} onChange={changeForm} />
        <Input label="Açıklama" as="textarea" name="description" value={form.description} onChange={changeForm} />
        <Input label="Fiyat (₺)" name="price" type="number" min="0" value={form.price} onChange={changeForm} />
        {formError && <span className="form-error">{formError}</span>}
      </Modal>

      {/* Silme onayı */}
      <ConfirmModal
        open={Boolean(toDelete)}
        title="İlanı sil"
        message={toDelete ? `"${toDelete.title}" ilanı silinsin mi? Talebi olan ilanlar silinmez, pasife alınır.` : ''}
        confirmText="Sil"
        loading={deleting}
        onConfirm={confirmDelete}
        onClose={() => setToDelete(null)}
      />

      {/* Öğrenci: talep gönder */}
      <RequestModal
        listing={reqListing}
        onClose={() => setReqListing(null)}
        onSent={() => {
          setReqListing(null);
          showToast('Talebin koça gönderildi. "Taleplerim" sayfasından takip edebilirsin.');
        }}
      />

      <Toast toast={toast} onClose={hideToast} />
    </div>
  );
}
