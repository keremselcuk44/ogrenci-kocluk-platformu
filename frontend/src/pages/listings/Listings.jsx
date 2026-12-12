// Sorumlu: Recep
import { useEffect, useState, useCallback } from 'react';
import api from '../../api/client';
import { Button, Card, Input, Modal, Loading } from '../../components';

// Token'ın içinden { id, role } okur (giriş yoksa null)
function getUser() {
  try {
    const token = localStorage.getItem('token');
    if (!token) return null;
    const payload = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return JSON.parse(atob(payload));
  } catch {
    return null;
  }
}

const EMPTY_FORM = { title: '', description: '', subject: '', price: '' };

export default function Listings() {
  const user = getUser();
  const isCoach = user?.role === 'coach';
  const isStudent = user?.role === 'student';

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [message, setMessage] = useState('');

  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  // Talep gönderme penceresi
  const [reqListing, setReqListing] = useState(null);
  const [reqNote, setReqNote] = useState('');
  const [reqError, setReqError] = useState('');
  const [reqSending, setReqSending] = useState(false);

  const load = useCallback(async () => {
    try {
      const params = {};
      if (search.trim()) params.search = search.trim();
      if (maxPrice !== '') params.maxPrice = maxPrice;
      const { data } = await api.get('/listings', { params });
      setItems(data);
    } catch {
      setMessage('İlanlar yüklenemedi');
    } finally {
      setLoading(false);
    }
  }, [search, maxPrice]);

  // Yazarken her tuşta istek atmamak için 300 ms bekle
  useEffect(() => {
    const t = setTimeout(load, 300);
    return () => clearTimeout(t);
  }, [load]);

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

  const change = (e) => setForm({ ...form, [e.target.name]: e.target.value });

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
      setMessage(editingId ? 'İlan güncellendi' : 'İlan eklendi');
      await load();
    } catch (err) {
      setFormError(err.response?.data?.hata || 'Kaydedilemedi');
    } finally {
      setSaving(false);
    }
  };

  const remove = async (l) => {
    if (!window.confirm(`"${l.title}" ilanı silinsin mi?`)) return;
    try {
      const { data } = await api.delete(`/listings/${l.id}`);
      setMessage(data.mesaj);
      await load();
    } catch (err) {
      setMessage(err.response?.data?.hata || 'Silinemedi');
    }
  };

  const openRequest = (l) => {
    setReqListing(l);
    setReqNote('');
    setReqError('');
  };

  const sendRequest = async () => {
    setReqSending(true);
    setReqError('');
    try {
      await api.post('/requests', { listingId: reqListing.id, note: reqNote.trim() });
      setReqListing(null);
      setMessage('Talebin koça gönderildi. "Talepler" sayfasından takip edebilirsin.');
    } catch (err) {
      setReqError(err.response?.data?.hata || 'Talep gönderilemedi');
    } finally {
      setReqSending(false);
    }
  };

  return (
    <div>
      <div className="flex-between" style={{ marginBottom: 12 }}>
        <h2 style={{ margin: 0 }}>📢 Koç İlanları</h2>
        {isCoach && <Button variant="accent" onClick={openCreate}>+ İlan ekle</Button>}
      </div>

      <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap' }}>
        <div style={{ flex: 2, minWidth: 200 }}>
          <Input
            label="Ara"
            placeholder="Başlık ya da açıklama..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div style={{ flex: 1, minWidth: 140 }}>
          <Input
            label="En çok fiyat (₺)"
            type="number"
            min="0"
            value={maxPrice}
            onChange={(e) => setMaxPrice(e.target.value)}
          />
        </div>
      </div>

      {message && (
        <p className="text-muted" onClick={() => setMessage('')} style={{ cursor: 'pointer' }}>
          {message} ✕
        </p>
      )}

      {loading ? (
        <Loading />
      ) : items.length === 0 ? (
        <p className="text-muted">Aramanıza uygun ilan bulunamadı.</p>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 14 }}>
          {items.map((l) => {
            const mine = isCoach && l.coach_id === user.id;
            return (
              <Card key={l.id} title={l.title} subtitle={l.subject || 'Genel'}>
                <p>{l.description || 'Açıklama yok.'}</p>
                <div className="flex-between">
                  <b>{Number(l.price).toLocaleString('tr-TR')} ₺</b>
                  <div style={{ display: 'flex', gap: 8 }}>
                    {mine && (
                      <>
                        <Button variant="secondary" onClick={() => openEdit(l)}>Düzenle</Button>
                        <Button variant="danger" onClick={() => remove(l)}>Sil</Button>
                      </>
                    )}
                    {isStudent && (
                      <Button variant="primary" onClick={() => openRequest(l)}>
                        Talep gönder
                      </Button>
                    )}
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      )}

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
        <Input label="Başlık" name="title" value={form.title} onChange={change} />
        <Input label="Ders" name="subject" placeholder="Matematik, Fen..." value={form.subject} onChange={change} />
        <Input label="Açıklama" as="textarea" name="description" value={form.description} onChange={change} />
        <Input label="Fiyat (₺)" name="price" type="number" min="0" value={form.price} onChange={change} />
        {formError && <span className="form-error">{formError}</span>}
      </Modal>

      <Modal
        open={Boolean(reqListing)}
        onClose={() => setReqListing(null)}
        title="Koçluk talebi gönder"
        footer={
          <>
            <Button variant="secondary" onClick={() => setReqListing(null)}>Vazgeç</Button>
            <Button variant="accent" loading={reqSending} onClick={sendRequest} style={{ marginLeft: 8 }}>
              Talebi gönder
            </Button>
          </>
        }
      >
        {reqListing && (
          <>
            <p>
              <b>{reqListing.title}</b> · {Number(reqListing.price).toLocaleString('tr-TR')} ₺
            </p>
            <Input
              label="Koça notun (isteğe bağlı)"
              as="textarea"
              placeholder="Hedefin, sınavın, eksik olduğun konular..."
              value={reqNote}
              onChange={(e) => setReqNote(e.target.value)}
            />
            {reqError && <span className="form-error">{reqError}</span>}
          </>
        )}
      </Modal>
    </div>
  );
}