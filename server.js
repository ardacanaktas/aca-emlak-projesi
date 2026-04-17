const express = require("express");
const mysql = require("mysql2");
const path = require("path");

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// ==========================================
// VERİTABANI BAĞLANTISI
// ==========================================
const db = mysql.createPool({
  host: "127.0.0.1",
  user: "root",
  password: "ArdaEcem1114", // DİKKAT: Kendi şifreni buraya gir!
  database: "aca_emlak_db",
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0,
});

db.getConnection((err, connection) => {
  if (err) console.error("MySQL Bağlantı Hatası:", err.message);
  else {
    console.log("MySQL veritabanına başarıyla bağlanıldı.");
    connection.release();
  }
});

// ==========================================
// API YOLLARI - MÜŞTERİ KISMI
// ==========================================

app.post("/api/kayit", (req, res) => {
  const { ad_soyad, email, sifre, dogum_tarihi, telefon } = req.body;

  if (!email || !email.endsWith("@gmail.com")) {
      return res.status(400).json({ mesaj: "Güvenlik ihlali: Geçersiz e-posta formatı." });
  }
  if (!/^\d{10}$/.test(telefon)) {
      return res.status(400).json({ mesaj: "Telefon numarası eksik veya hatalı (Örn: 5XX XXX XX XX)." });
  }

  db.query(
    `INSERT INTO Kullanicilar (ad_soyad, email, sifre, dogum_tarihi, telefon) VALUES (?, ?, ?, ?, ?)`,
    [ad_soyad, email, sifre, dogum_tarihi, telefon],
    (err, results) => {
      if (err) {
        if (err.code === 'ER_DUP_ENTRY') {
            if (err.sqlMessage.includes('telefon')) return res.status(400).json({ mesaj: "Bu telefon numarası sisteme zaten kayıtlı." });
            return res.status(400).json({ mesaj: "Bu e-posta adresi zaten kullanılıyor." });
        }
        return res.status(500).json({ mesaj: "Veritabanı hatası." });
      }
      res.status(201).json({ mesaj: "Kayıt başarıyla tamamlandı! Giriş yapabilirsiniz." });
    }
  );
});

app.post("/api/giris", (req, res) => {
  const { email, sifre } = req.body;
  db.query(
    "SELECT * FROM Kullanicilar WHERE email = ? AND sifre = ?",
    [email, sifre],
    (err, results) => {
      if (err) return res.status(500).json({ mesaj: "Sunucu hatası." });
      const row = results[0];
      if (!row)
        return res.status(401).json({ mesaj: "E-posta veya şifre hatalı." });

      res.json({
        mesaj: "Giriş başarılı",
        kullanici: {
          id: row.id,
          ad_soyad: row.ad_soyad,
          email: row.email,
          rol: row.rol,
          uyelik_tipi: row.uyelik_tipi,
        },
      });
    },
  );
});

app.post("/api/ilanlar", (req, res) => {
  const { kullanici_id, baslik, aciklama, fiyat, il, ilce, mahalle, emlak_tipi, m2, oda_sayisi, bina_yasi, isitma, kat, aidat, depozito, tapu_durumu, kimden, resimler } = req.body;

  db.query("SELECT uyelik_tipi, kalan_ilan_hakki FROM Kullanicilar WHERE id = ?", [kullanici_id], (err, results) => {
      if (err || results.length === 0) return res.status(500).json({ mesaj: "Kullanıcı bilgisi alınamadı." });

      const user = results[0];
      if (user.uyelik_tipi === "standart" && user.kalan_ilan_hakki <= 0) {
        return res.status(403).json({ mesaj: "Ücretsiz ilan hakkınız doldu! Sınırsız ilan için PRO üyeliğe geçin.", limitDoldu: true });
      }

      const sql = `INSERT INTO Ilanlar (kullanici_id, baslik, aciklama, fiyat, il, ilce, mahalle, emlak_tipi, m2, oda_sayisi, bina_yasi, isitma, kat, aidat, depozito, tapu_durumu, kimden, resimler) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
      db.query(sql, [kullanici_id, baslik, aciklama, fiyat, il, ilce, mahalle, emlak_tipi, m2, oda_sayisi, bina_yasi, isitma, kat, aidat, depozito, tapu_durumu, kimden, resimler], (err, results) => {
          if (err) return res.status(500).json({ mesaj: "İlan eklenirken hata oluştu." });
          if (user.uyelik_tipi === "standart") {
            db.query("UPDATE Kullanicilar SET kalan_ilan_hakki = kalan_ilan_hakki - 1 WHERE id = ?", [kullanici_id]);
          }
          res.status(201).json({ mesaj: "İlan başarıyla oluşturuldu ve onaya gönderildi!" });
        }
      );
    }
  );
});

app.put("/api/kullanici/pro-yap", (req, res) => {
  const { id } = req.body;
  db.query("UPDATE Kullanicilar SET uyelik_tipi = 'pro', kalan_ilan_hakki = 999 WHERE id = ?", [id], (err) => {
      if (err) return res.status(500).json({ mesaj: "Sistem hatası." });
      res.json({ mesaj: "Ödeme Başarılı! Artık PRO üyesiniz." });
    }
  );
});

app.get("/api/ilanlar/hepsi", (req, res) => {
  let sql = "SELECT * FROM Ilanlar WHERE durum = 'onaylandi'";
  let params = [];
  const { tip, il, ilce, minFiyat, maxFiyat, minM2, maxM2, oda_sayisi, kat, isitma, kimden } = req.query;

  if (tip) { sql += " AND emlak_tipi LIKE ?"; params.push("%" + tip + "%"); }
  if (il) { sql += " AND il = ?"; params.push(il); }
  if (ilce) { sql += " AND ilce LIKE ?"; params.push("%" + ilce + "%"); }
  if (minFiyat) { sql += " AND CAST(fiyat AS DECIMAL(15,2)) >= ?"; params.push(Number(minFiyat)); }
  if (maxFiyat) { sql += " AND CAST(fiyat AS DECIMAL(15,2)) <= ?"; params.push(Number(maxFiyat)); }
  if (minM2) { sql += " AND m2 >= ?"; params.push(Number(minM2)); }
  if (maxM2) { sql += " AND m2 <= ?"; params.push(Number(maxM2)); }
  if (oda_sayisi) { sql += " AND oda_sayisi = ?"; params.push(oda_sayisi); }
  if (kat) { sql += " AND kat = ?"; params.push(kat); }
  if (isitma) { sql += " AND isitma = ?"; params.push(isitma); }
  if (kimden) { sql += " AND kimden = ?"; params.push(kimden); }

  sql += " ORDER BY id DESC";

  db.query(sql, params, (err, rows) => {
    if (err) return res.status(500).json({ mesaj: "İlanlar çekilemedi." });
    res.json(rows);
  });
});

app.get("/api/ilanlar/tek/:id", (req, res) => {
  db.query("SELECT * FROM Ilanlar WHERE id = ?", [req.params.id], (err, results) => {
      const row = results[0];
      if (err || !row) return res.status(404).json({ mesaj: "İlan bulunamadı." });
      res.json(row);
    });
});

app.get("/api/kullanici/:id", (req, res) => {
  db.query("SELECT ad_soyad, email, dogum_tarihi, telefon FROM Kullanicilar WHERE id = ?", [req.params.id], (err, results) => {
      const row = results[0];
      if (err || !row) return res.status(404).json({ mesaj: "Kullanıcı bulunamadı." });
      res.json(row);
    });
});

app.put("/api/kullanici/guncelle", (req, res) => {
  const { id, email, telefon } = req.body;
  db.query("UPDATE Kullanicilar SET email = ?, telefon = ? WHERE id = ?", [email, telefon, id], (err, results) => {
      if (err) return res.status(500).json({ mesaj: "Hata." });
      res.json({ mesaj: "Bilgiler güncellendi!" });
    });
});

app.get("/api/kullanici/:id/ilanlar", (req, res) => {
  db.query("SELECT * FROM Ilanlar WHERE kullanici_id = ? ORDER BY id DESC", [req.params.id], (err, rows) => {
      if (err) return res.status(500).json({ mesaj: "Hata." });
      res.json(rows);
    });
});

app.put("/api/kullanici/ilanlar/:id/tam-guncelle", (req, res) => {
  const ilanId = req.params.id;
  const { baslik, aciklama, fiyat, il, ilce, mahalle, emlak_tipi, m2, oda_sayisi, bina_yasi, isitma, kat, aidat, depozito, tapu_durumu, kimden, resimler } = req.body;
  const sql = `UPDATE Ilanlar SET baslik=?, aciklama=?, fiyat=?, il=?, ilce=?, mahalle=?, emlak_tipi=?, m2=?, oda_sayisi=?, bina_yasi=?, isitma=?, kat=?, aidat=?, depozito=?, tapu_durumu=?, kimden=?, resimler=?, durum='beklemede' WHERE id=?`;
  db.query(sql, [baslik, aciklama, fiyat, il, ilce, mahalle, emlak_tipi, m2, oda_sayisi, bina_yasi, isitma, kat, aidat, depozito, tapu_durumu, kimden, resimler, ilanId], (err, results) => {
      if (err) return res.status(500).json({ mesaj: "İlan güncellenirken hata oluştu." });
      res.json({ mesaj: "İlan başarıyla güncellendi!" });
    });
});

app.delete("/api/kullanici/ilanlar/:id", (req, res) => {
  const { id } = req.params;
  db.query("DELETE FROM Ilanlar WHERE id = ?", [id], (err, results) => {
    if (err) return res.status(500).json({ mesaj: "Hata oluştu." });
    res.json({ mesaj: "İlan başarıyla silindi." });
  });
});

// ==========================================
// API YOLLARI - FAVORİ SİSTEMİ
// ==========================================
app.post("/api/favoriler/toggle", (req, res) => {
  const { kullanici_id, ilan_id } = req.body;
  db.query("SELECT * FROM Favoriler WHERE kullanici_id = ? AND ilan_id = ?", [kullanici_id, ilan_id], (err, results) => {
      if (err) return res.status(500).json({ mesaj: "Sistem hatası." });
      if (results.length > 0) {
        db.query("DELETE FROM Favoriler WHERE kullanici_id = ? AND ilan_id = ?", [kullanici_id, ilan_id], () => {
            res.json({ durum: "silindi", mesaj: "İlan favorilerden çıkarıldı." });
          });
      } else {
        db.query("INSERT INTO Favoriler (kullanici_id, ilan_id) VALUES (?, ?)", [kullanici_id, ilan_id], () => {
            res.json({ durum: "eklendi", mesaj: "İlan favorilere eklendi!" });
          });
      }
    });
});

app.get("/api/kullanici/:id/favori-idleri", (req, res) => {
  db.query("SELECT ilan_id FROM Favoriler WHERE kullanici_id = ?", [req.params.id], (err, rows) => {
      if (err) return res.status(500).json({ mesaj: "Hata" });
      res.json(rows.map((row) => row.ilan_id));
    });
});

app.get("/api/kullanici/:id/favoriler", (req, res) => {
  const sql = `SELECT i.* FROM Ilanlar i JOIN Favoriler f ON i.id = f.ilan_id WHERE f.kullanici_id = ? ORDER BY f.eklenme_tarihi DESC`;
  db.query(sql, [req.params.id], (err, rows) => {
    if (err) return res.status(500).json({ mesaj: "Hata" });
    res.json(rows);
  });
});

// ==========================================
// API YOLLARI - ADMİN KISMI
// ==========================================
app.post("/api/admin/giris", (req, res) => {
  const { email, sifre } = req.body;
  db.query("SELECT * FROM Kullanicilar WHERE email = ? AND sifre = ?", [email, sifre], (err, results) => {
      const row = results[0];
      if (err || !row) return res.status(401).json({ mesaj: "E-posta veya şifre hatalı." });
      if (row.rol !== "admin") return res.status(403).json({ mesaj: "Erişim Reddedildi." });
      res.json({ mesaj: "Yönetici girişi başarılı.", kullanici: { id: row.id, ad_soyad: row.ad_soyad, email: row.email, rol: row.rol }});
    });
});

app.get("/api/admin/ilanlar", (req, res) => {
  db.query("SELECT * FROM Ilanlar ORDER BY id DESC", [], (err, rows) => {
    if (err) return res.status(500).json({ mesaj: "Hata oluştu." });
    res.json(rows);
  });
});

app.get("/api/admin/ilanlar/:id", (req, res) => {
  const { id } = req.params;
  db.query("SELECT * FROM Ilanlar WHERE id = ?", [id], (err, results) => {
    const row = results[0];
    if (err || !row) return res.status(404).json({ error: "İlan bulunamadı" });
    res.json(row);
  });
});

app.put("/api/admin/ilanlar/:id/onayla", (req, res) => {
  const { id } = req.params;
  const tarih = new Date().toLocaleString("tr-TR");
  db.query("UPDATE Ilanlar SET durum = 'onaylandi', islem_tarihi = ?, red_sebebi = NULL WHERE id = ?", [tarih, id], (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ mesaj: "İlan başarıyla yayına alındı." });
    });
});

app.put("/api/admin/ilanlar/:id/reddet", (req, res) => {
  const { id } = req.params;
  const { sebep } = req.body;
  const tarih = new Date().toLocaleString("tr-TR");
  db.query("UPDATE Ilanlar SET durum = 'reddedildi', islem_tarihi = ?, red_sebebi = ? WHERE id = ?", [tarih, sebep, id], (err) => {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ mesaj: "İlan reddedildi ve müşteriye bilgi geçildi." });
    });
});

app.put("/api/admin/ilanlar/:id/yayindan-kaldir", (req, res) => {
  const { id } = req.params;
  const tarih = new Date().toLocaleString("tr-TR");
  db.query("UPDATE Ilanlar SET durum = 'beklemede', islem_tarihi = ? WHERE id = ?", [tarih, id], (err) => {
      if (err) return res.status(500).json({ mesaj: "Hata oluştu." });
      res.json({ mesaj: "İlan yayından kaldırıldı." });
    });
});

app.delete("/api/admin/ilanlar/:id", (req, res) => {
  const { id } = req.params;
  const tarih = new Date().toLocaleString("tr-TR");
  db.query("UPDATE Ilanlar SET durum = 'silindi', islem_tarihi = ? WHERE id = ?", [tarih, id], (err) => {
      if (err) return res.status(500).json({ mesaj: "Hata oluştu." });
      res.json({ mesaj: "İlan başarıyla loglara taşındı." });
    });
});

app.listen(PORT, () => {
  console.log(`Sunucu http://localhost:${PORT} adresinde çalışıyor...`);
});