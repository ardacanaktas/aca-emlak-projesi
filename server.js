const express = require("express");
const sqlite3 = require("sqlite3").verbose();
const path = require("path");

const app = express();
const PORT = 3000;

// LİMİT ARTIRIMI
app.use(express.json({ limit: "50mb" }));
app.use(express.urlencoded({ limit: "50mb", extended: true }));
app.use(express.static(path.join(__dirname, "public")));

// VERİTABANI BAĞLANTISI VE TABLOLAR
const db = new sqlite3.Database("./veritabani.sqlite", (err) => {
  if (err) {
    console.error("Veritabanı bağlantı hatası:", err.message);
  } else {
    console.log("SQLite veritabanına başarıyla bağlanıldı.");
    tablolariOlustur();
  }
});

function tablolariOlustur() {
  db.serialize(() => {
    db.run(
      `CREATE TABLE IF NOT EXISTS Kullanicilar (id INTEGER PRIMARY KEY AUTOINCREMENT, ad_soyad TEXT, email TEXT UNIQUE, sifre TEXT, dogum_tarihi TEXT, telefon TEXT, rol TEXT DEFAULT 'kullanici')`,
    );

    db.run(
      `CREATE TABLE IF NOT EXISTS Ilanlar (id INTEGER PRIMARY KEY AUTOINCREMENT, kullanici_id INTEGER, baslik TEXT, aciklama TEXT, fiyat REAL, il TEXT, ilce TEXT, mahalle TEXT, emlak_tipi TEXT, m2 INTEGER, oda_sayisi TEXT, bina_yasi TEXT, isitma TEXT, kat TEXT, aidat REAL, depozito REAL, tapu_durumu TEXT, kimden TEXT, resimler TEXT, durum TEXT DEFAULT 'beklemede', eklenme_tarihi TEXT DEFAULT CURRENT_TIMESTAMP, islem_tarihi TEXT, red_sebebi TEXT, FOREIGN KEY (kullanici_id) REFERENCES Kullanicilar (id))`,
    );

    db.get(
      "SELECT * FROM Kullanicilar WHERE email = 'admin@acaemlak.com'",
      (err, row) => {
        if (!row) {
          db.run(
            `INSERT INTO Kullanicilar (ad_soyad, email, sifre, rol) VALUES ('Sistem Yöneticisi', 'admin@acaemlak.com', 'admin123', 'admin')`,
          );
          console.log("Sistem Notu: Varsayılan Yönetici hesabı oluşturuldu.");
        }
      },
    );
    console.log("Tablolar hazır durumda.");
  });
}

// ==========================================
// API YOLLARI - MÜŞTERİ KISMI
// ==========================================

app.post("/api/kayit", (req, res) => {
  const { ad_soyad, email, sifre, dogum_tarihi, telefon } = req.body;
  db.run(
    `INSERT INTO Kullanicilar (ad_soyad, email, sifre, dogum_tarihi, telefon) VALUES (?, ?, ?, ?, ?)`,
    [ad_soyad, email, sifre, dogum_tarihi, telefon],
    function (err) {
      if (err)
        return res
          .status(400)
          .json({ mesaj: "Bu e-posta adresi zaten kullanılıyor." });
      res.status(201).json({ mesaj: "Kayıt başarılı! Giriş yapabilirsiniz." });
    },
  );
});

app.post("/api/giris", (req, res) => {
  const { email, sifre } = req.body;
  db.get(
    "SELECT * FROM Kullanicilar WHERE email = ? AND sifre = ?",
    [email, sifre],
    (err, row) => {
      if (err || !row)
        return res.status(401).json({ mesaj: "E-posta veya şifre hatalı." });
      res.json({
        mesaj: "Giriş başarılı",
        kullanici: {
          id: row.id,
          ad_soyad: row.ad_soyad,
          email: row.email,
          rol: row.rol,
        },
      });
    },
  );
});

app.post("/api/ilanlar", (req, res) => {
  const {
    kullanici_id, baslik, aciklama, fiyat, il, ilce, mahalle, emlak_tipi, m2, oda_sayisi, bina_yasi, isitma, kat, aidat, depozito, tapu_durumu, kimden, resimler,
  } = req.body;
  const sql = `INSERT INTO Ilanlar (kullanici_id, baslik, aciklama, fiyat, il, ilce, mahalle, emlak_tipi, m2, oda_sayisi, bina_yasi, isitma, kat, aidat, depozito, tapu_durumu, kimden, resimler) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`;
  db.run(
    sql,
    [
      kullanici_id, baslik, aciklama, fiyat, il, ilce, mahalle, emlak_tipi, m2, oda_sayisi, bina_yasi, isitma, kat, aidat, depozito, tapu_durumu, kimden, resimler,
    ],
    function (err) {
      if (err)
        return res
          .status(500)
          .json({ mesaj: "İlan eklenirken bir hata oluştu." });
      res
        .status(201)
        .json({ mesaj: "İlan başarıyla oluşturuldu ve onaya gönderildi!" });
    },
  );
});

// FİLTRELEME VE TÜM İLANLARI ÇEKME
app.get("/api/ilanlar/hepsi", (req, res) => {
  let sql = "SELECT * FROM Ilanlar WHERE durum = 'onaylandi'";
  let params = [];

  const { tip, il, ilce, minFiyat, maxFiyat, minM2, maxM2, oda_sayisi, kat, isitma, kimden } = req.query;

  if (tip) { 
    sql += " AND emlak_tipi LIKE ?"; 
    params.push('%' + tip + '%'); 
  }
  
  if (il) { sql += " AND il = ?"; params.push(il); }
  if (ilce) { sql += " AND ilce LIKE ?"; params.push('%' + ilce + '%'); } 
  
  if (minFiyat) { sql += " AND CAST(fiyat AS REAL) >= ?"; params.push(Number(minFiyat)); }
  if (maxFiyat) { sql += " AND CAST(fiyat AS REAL) <= ?"; params.push(Number(maxFiyat)); }
  
  if (minM2) { sql += " AND CAST(m2 AS REAL) >= ?"; params.push(Number(minM2)); }
  if (maxM2) { sql += " AND CAST(m2 AS REAL) <= ?"; params.push(Number(maxM2)); }
  
  if (oda_sayisi) { sql += " AND oda_sayisi = ?"; params.push(oda_sayisi); }
  if (kat) { sql += " AND kat = ?"; params.push(kat); }
  if (isitma) { sql += " AND isitma = ?"; params.push(isitma); }
  if (kimden) { sql += " AND kimden = ?"; params.push(kimden); }

  sql += " ORDER BY id DESC";

  db.all(sql, params, (err, rows) => {
    if (err) {
      console.error("SQL Hatası:", err.message);
      return res.status(500).json({ mesaj: "İlanlar çekilemedi." });
    }
    res.json(rows);
  });
});

app.get("/api/ilanlar/tek/:id", (req, res) => {
  db.get("SELECT * FROM Ilanlar WHERE id = ?", [req.params.id], (err, row) => {
    if (err || !row) return res.status(404).json({ mesaj: "İlan bulunamadı." });
    res.json(row);
  });
});

// ==========================================
// API YOLLARI - PROFİL VE KULLANICI İŞLEMLERİ
// ==========================================

app.get("/api/kullanici/:id", (req, res) => {
  db.get(
    "SELECT ad_soyad, email, dogum_tarihi, telefon FROM Kullanicilar WHERE id = ?",
    [req.params.id],
    (err, row) => {
      if (err || !row)
        return res.status(404).json({ mesaj: "Kullanıcı bulunamadı." });
      res.json(row);
    },
  );
});

app.put("/api/kullanici/guncelle", (req, res) => {
  const { id, email, telefon } = req.body;
  db.run(
    "UPDATE Kullanicilar SET email = ?, telefon = ? WHERE id = ?",
    [email, telefon, id],
    function (err) {
      if (err) return res.status(500).json({ mesaj: "Hata." });
      res.json({ mesaj: "Bilgiler güncellendi!" });
    },
  );
});

app.get("/api/kullanici/:id/ilanlar", (req, res) => {
  db.all(
    "SELECT * FROM Ilanlar WHERE kullanici_id = ? ORDER BY id DESC",
    [req.params.id],
    (err, rows) => {
      if (err) return res.status(500).json({ mesaj: "Hata." });
      res.json(rows);
    },
  );
});

// İlanın TÜM Bilgilerini Güncelleme (Kullanıcı Tarafı)
app.put("/api/kullanici/ilanlar/:id/tam-guncelle", (req, res) => {
  const ilanId = req.params.id;
  const {
    baslik, aciklama, fiyat, il, ilce, mahalle, emlak_tipi, m2, oda_sayisi, bina_yasi, isitma, kat, aidat, depozito, tapu_durumu, kimden, resimler,
  } = req.body;

  const sql = `UPDATE Ilanlar SET baslik=?, aciklama=?, fiyat=?, il=?, ilce=?, mahalle=?, emlak_tipi=?, m2=?, oda_sayisi=?, bina_yasi=?, isitma=?, kat=?, aidat=?, depozito=?, tapu_durumu=?, kimden=?, resimler=?, durum='beklemede' WHERE id=?`;

  db.run(
    sql,
    [
      baslik, aciklama, fiyat, il, ilce, mahalle, emlak_tipi, m2, oda_sayisi, bina_yasi, isitma, kat, aidat, depozito, tapu_durumu, kimden, resimler, ilanId,
    ],
    function (err) {
      if (err)
        return res
          .status(500)
          .json({ mesaj: "İlan güncellenirken hata oluştu." });
      res.json({ mesaj: "İlan başarıyla güncellendi!" });
    },
  );
});


// ==========================================
// API YOLLARI - ADMİN KISMI
// ==========================================

app.post("/api/admin/giris", (req, res) => {
  const { email, sifre } = req.body;
  db.get(
    "SELECT * FROM Kullanicilar WHERE email = ? AND sifre = ?",
    [email, sifre],
    (err, row) => {
      if (err || !row)
        return res.status(401).json({ mesaj: "E-posta veya şifre hatalı." });
      if (row.rol !== "admin")
        return res.status(403).json({ mesaj: "Erişim Reddedildi." });
      res.json({
        mesaj: "Yönetici girişi başarılı.",
        kullanici: {
          id: row.id,
          ad_soyad: row.ad_soyad,
          email: row.email,
          rol: row.rol,
        },
      });
    },
  );
});

app.get("/api/admin/ilanlar", (req, res) => {
  db.all("SELECT * FROM Ilanlar ORDER BY id DESC", [], (err, rows) => {
    if (err) return res.status(500).json({ mesaj: "Hata oluştu." });
    res.json(rows);
  });
});

app.get("/api/admin/ilanlar/:id", (req, res) => {
  const { id } = req.params;
  db.get("SELECT * FROM Ilanlar WHERE id = ?", [id], (err, row) => {
    if (err) {
      console.error("Veritabanı Hatası:", err);
      return res.status(500).json({ error: err.message });
    }
    if (!row) {
      return res.status(404).json({ error: "İlan bulunamadı" });
    }
    res.json(row);
  });
});

// İlanı Onaylama (Tarih ile - Gelişmiş Versiyon)
app.put("/api/admin/ilanlar/:id/onayla", (req, res) => {
  const { id } = req.params;
  const tarih = new Date().toLocaleString("tr-TR");

  db.run(
    "UPDATE Ilanlar SET durum = 'onaylandi', islem_tarihi = ?, red_sebebi = NULL WHERE id = ?",
    [tarih, id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ mesaj: "İlan başarıyla yayına alındı." });
    },
  );
});

// İlanı Reddetme (Sebep ve Tarih ile)
app.put("/api/admin/ilanlar/:id/reddet", (req, res) => {
  const { id } = req.params;
  const { sebep } = req.body;
  const tarih = new Date().toLocaleString("tr-TR");

  db.run(
    "UPDATE Ilanlar SET durum = 'reddedildi', islem_tarihi = ?, red_sebebi = ? WHERE id = ?",
    [tarih, sebep, id],
    function (err) {
      if (err) return res.status(500).json({ error: err.message });
      res.json({ mesaj: "İlan reddedildi ve müşteriye bilgi geçildi." });
    },
  );
});

// Onaylanmış İlanı Yayından Kaldırma (Tekrar Beklemeye Alma)
app.put("/api/admin/ilanlar/:id/yayindan-kaldir", (req, res) => {
  const { id } = req.params;
  const tarih = new Date().toLocaleString("tr-TR");

  db.run(
    "UPDATE Ilanlar SET durum = 'beklemede', islem_tarihi = ? WHERE id = ?",
    [tarih, id],
    function (err) {
      if (err) return res.status(500).json({ mesaj: "Hata oluştu." });
      res.json({
        mesaj: "İlan yayından kaldırıldı ve tekrar onay bekleyenlere taşındı.",
      });
    },
  );
});

// İlanı Yumuşak Silme (Loglara Alma)
app.delete("/api/admin/ilanlar/:id", (req, res) => {
  const { id } = req.params;
  const tarih = new Date().toLocaleString("tr-TR");

  db.run(
    "UPDATE Ilanlar SET durum = 'silindi', islem_tarihi = ? WHERE id = ?",
    [tarih, id],
    function (err) {
      if (err) return res.status(500).json({ mesaj: "Hata oluştu." });
      res.json({ mesaj: "İlan başarıyla loglara taşındı." });
    },
  );
});

// SUNUCUYU BAŞLAT
app.listen(PORT, () => {
  console.log(`Sunucu http://localhost:${PORT} adresinde çalışıyor...`);
});