-- 1. Veritabanını oluştur ve kullanmaya başla
CREATE DATABASE IF NOT EXISTS aca_emlak_db CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE aca_emlak_db;

-- 2. Kullanicilar Tablosunu Oluştur
CREATE TABLE IF NOT EXISTS Kullanicilar (
    id INT AUTO_INCREMENT PRIMARY KEY,
    ad_soyad VARCHAR(255),
    email VARCHAR(255) UNIQUE,
    sifre VARCHAR(255),
    dogum_tarihi VARCHAR(50),
    telefon VARCHAR(50),
    rol VARCHAR(50) DEFAULT 'kullanici'
);

-- 3. Ilanlar Tablosunu Oluştur
CREATE TABLE IF NOT EXISTS Ilanlar (
    id INT AUTO_INCREMENT PRIMARY KEY,
    kullanici_id INT,
    baslik VARCHAR(255),
    aciklama TEXT,
    fiyat DECIMAL(15,2),
    il VARCHAR(100),
    ilce VARCHAR(100),
    mahalle VARCHAR(255),
    emlak_tipi VARCHAR(100),
    m2 INT,
    oda_sayisi VARCHAR(50),
    bina_yasi VARCHAR(50),
    isitma VARCHAR(50),
    kat VARCHAR(50),
    aidat DECIMAL(15,2),
    depozito DECIMAL(15,2),
    tapu_durumu VARCHAR(100),
    kimden VARCHAR(100),
    resimler LONGTEXT,
    durum VARCHAR(50) DEFAULT 'beklemede',
    eklenme_tarihi DATETIME DEFAULT CURRENT_TIMESTAMP,
    islem_tarihi VARCHAR(100),
    red_sebebi TEXT,
    FOREIGN KEY (kullanici_id) REFERENCES Kullanicilar(id) ON DELETE CASCADE
);

-- 4. Uygulamanın Varsayılan Yöneticisini Ekle
INSERT IGNORE INTO Kullanicilar (ad_soyad, email, sifre, rol) 
VALUES ('Sistem Yöneticisi', 'admin@acaemlak.com', 'admin123', 'admin');

ALTER TABLE Kullanicilar ADD COLUMN uyelik_tipi VARCHAR(50) DEFAULT 'standart';
ALTER TABLE Kullanicilar ADD COLUMN kalan_ilan_hakki INT DEFAULT 1;