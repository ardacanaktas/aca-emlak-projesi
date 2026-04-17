document.addEventListener("DOMContentLoaded", () => {
  const currentPath = window.location.pathname;
  const aktifKullanici = JSON.parse(localStorage.getItem("kullanici"));

  // DİNAMİK NAVBAR (ÇIKIŞ YAP GİZLİ, İSİM ÇIKIYOR, FAVORİLER SOLDAYKEN)
  try {
    const navHesapLi = document.getElementById("navHesapKismi");
    const navLinksUl = document.querySelector(".nav-links");

    if (aktifKullanici) {
      if (navLinksUl && !document.getElementById("navFavoriLink")) {
        const favoriLi = document.createElement("li");
        favoriLi.id = "navFavoriLink";
        favoriLi.innerHTML = `<a href="favorilerim.html" style="color: #f39c12; text-decoration: none; font-size: 15px; font-weight: bold; transition: 0.3s;" onmouseover="this.style.opacity='0.7'" onmouseout="this.style.opacity='1'">★ Favorilerim</a>`;
        navLinksUl.insertBefore(favoriLi, navLinksUl.firstElementChild);
      }

      if (navHesapLi) {
        let kullaniciAdi =
          aktifKullanici.ad_soyad ||
          aktifKullanici.ad ||
          aktifKullanici.isim ||
          aktifKullanici.kullanici_adi ||
          "";
        if (!kullaniciAdi && aktifKullanici.email) {
          kullaniciAdi = aktifKullanici.email.split("@")[0];
        }
        navHesapLi.innerHTML = `<a href="profil.html" style="color: #e74c3c; font-weight: bold; text-decoration: none; font-size: 15px; transition: 0.3s; display: flex; align-items: center; gap: 5px;" onmouseover="this.style.opacity='0.8'" onmouseout="this.style.opacity='1'">&#128100; ${kullaniciAdi}</a>`;
      }
    } else {
      if (navHesapLi) {
        navHesapLi.innerHTML = `<a href="giris.html" style="color: #ffffff; border: 1px solid #ffffff; padding: 6px 15px; border-radius: 4px; font-weight: bold; text-decoration: none; font-size: 14px; transition: 0.3s;" onmouseover="this.style.backgroundColor='#ffffff'; this.style.color='#000000'" onmouseout="this.style.backgroundColor='transparent'; this.style.color='#ffffff'">Giriş Yap</a>`;
      }
    }
  } catch (error) {
    console.error("Navbar güncellenirken hata:", error);
  }

  if (
    currentPath.includes("index.html") ||
    currentPath === "/" ||
    currentPath === ""
  )
    ilanlariListeleIndex();
  if (currentPath.includes("ilan_detay.html")) ilanDetayiniYukle();

  // KAYIT OLMA EKRANI (Hızlı Kayıt)
  const kayitFormu = document.getElementById("kayitFormu");
  const adim1 = document.getElementById("kayitAdim1");
  const adim2 = document.getElementById("kayitAdim2");
  const btnDevamEt = document.getElementById("btnDevamEt");
  const btnGeri = document.getElementById("btnGeri");
  const kayitMesaj = document.getElementById("kayitMesaj");

  if (kayitFormu && btnDevamEt && btnGeri) {
    btnDevamEt.addEventListener("click", () => {
      const email = document.getElementById("kayitEmail").value.trim();
      const sifre = document.getElementById("kayitSifre").value;
      const sifreTekrar = document.getElementById("kayitSifreTekrar").value;

      if (!email || !sifre || !sifreTekrar) {
        kayitMesaj.textContent = "Lütfen e-posta ve şifre alanlarını doldurun.";
        kayitMesaj.style.color = "red";
        return;
      }

      const gmailRegex = /^[a-zA-Z0-9._%+-]+@gmail\.com$/;
      if (!gmailRegex.test(email)) {
        kayitMesaj.textContent = "Hata: Sadece @gmail.com uzantılı adresler ile kayıt olabilirsiniz.";
        kayitMesaj.style.color = "red";
        return;
      }

      if (sifre !== sifreTekrar) {
        kayitMesaj.textContent = "Hata: Şifreler uyuşmuyor!";
        kayitMesaj.style.color = "red";
        return;
      }

      kayitMesaj.textContent = "";
      adim1.style.display = "none";
      adim2.style.display = "block";
    });

    btnGeri.addEventListener("click", () => {
      adim2.style.display = "none";
      adim1.style.display = "block";
      kayitMesaj.textContent = "";
    });

    kayitFormu.addEventListener("submit", async (e) => {
      e.preventDefault();
      const ad_soyad = document.getElementById("kayitAd").value;
      const sifre = document.getElementById("kayitSifre").value;
      const dogum_tarihi = document.getElementById("kayitDogum").value;
      const telefon = document.getElementById("kayitTelefon").value;
      const email = document.getElementById("kayitEmail").value.trim(); 

      if (!ad_soyad || !dogum_tarihi || !telefon) {
        kayitMesaj.textContent = "Tüm bilgileri doldurun.";
        kayitMesaj.style.color = "red";
        return;
      }

      kayitMesaj.textContent = "Kaydınız oluşturuluyor...";
      kayitMesaj.style.color = "#1a73e8";

      try {
        const response = await fetch("/api/kayit", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ ad_soyad, email, sifre, dogum_tarihi, telefon }),
        });
        const data = await response.json();
        
        kayitMesaj.textContent = data.mesaj;
        kayitMesaj.style.color = response.ok ? "green" : "red";
        
        if (response.ok) {
          setTimeout(() => {
            kayitFormu.reset();
            adim2.style.display = "none";
            adim1.style.display = "block";
            kayitMesaj.textContent = "";
          }, 2000); 
        }
      } catch (error) {
        kayitMesaj.textContent = "Sunucuya bağlanılamadı. Terminalden 'node server.js' çalıştırın.";
        kayitMesaj.style.color = "red";
      }
    });
  }

  // GİRİŞ YAPMA EKRANI
  const girisFormu = document.getElementById("girisFormu");
  if (girisFormu) {
    girisFormu.addEventListener("submit", async (e) => {
      e.preventDefault();
      const email = document.getElementById("girisEmail").value;
      const sifre = document.getElementById("girisSifre").value;
      const mesajKutusu = document.getElementById("girisMesaj");

      try {
        const response = await fetch("/api/giris", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, sifre }),
        });
        const data = await response.json();
        if (response.ok) {
          mesajKutusu.style.color = "green";
          mesajKutusu.textContent = "Giriş başarılı!";
          localStorage.setItem("kullanici", JSON.stringify(data.kullanici));
          setTimeout(() => {
            window.location.href = "index.html";
          }, 1000);
        } else {
          mesajKutusu.textContent = data.mesaj;
          mesajKutusu.style.color = "red";
        }
      } catch (error) {
        mesajKutusu.textContent = "Bağlantı hatası.";
        mesajKutusu.style.color = "red";
      }
    });
  }
});

// AKILLI RESİM ÇÖZÜCÜ
function resimleriParcala(resimMetni) {
  if (!resimMetni)
    return ["https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=500&q=60"];
  if (resimMetni.includes("|#|")) return resimMetni.split("|#|");
  if (resimMetni.startsWith("data:image")) return [resimMetni];
  return resimMetni.split(",");
}

// GLOBAL FONKSİYONLAR
window.kullaniciCikisYap = function (e) {
  if (e) e.preventDefault();
  localStorage.removeItem("kullanici");
  window.location.reload();
};

// ANA SAYFADA İLANLARI LİSTELEME VE FİLTRELEME
async function ilanlariListeleIndex(event) {
  if (event) event.preventDefault();

  const tipRadyo = document.querySelector('input[name="ilanTipi"]:checked');
  const tip = tipRadyo ? tipRadyo.value : "";
  const minFiyat = document.getElementById("minFiyatInput") ? document.getElementById("minFiyatInput").value : "";
  const maxFiyat = document.getElementById("maxFiyatInput") ? document.getElementById("maxFiyatInput").value : "";
  const minM2 = document.getElementById("minM2Input") ? document.getElementById("minM2Input").value : "";
  const maxM2 = document.getElementById("maxM2Input") ? document.getElementById("maxM2Input").value : "";

  const params = new URLSearchParams();
  if (tip) params.append("tip", tip);
  if (minFiyat) params.append("minFiyat", minFiyat);
  if (maxFiyat) params.append("maxFiyat", maxFiyat);
  if (minM2) params.append("minM2", minM2);
  if (maxM2) params.append("maxM2", maxM2);

  const ilanGrid = document.querySelector(".ilan-grid") || document.querySelector(".ilan-merkezi");
  if (!ilanGrid) return;

  ilanGrid.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; padding: 50px; color: white;">İlanlar Aranıyor...</div>';

  let favoriIdleri = [];
  const aktifKullanici = JSON.parse(localStorage.getItem("kullanici"));
  if (aktifKullanici) {
    try {
      const favRes = await fetch(`/api/kullanici/${aktifKullanici.id}/favori-idleri`);
      if (favRes.ok) favoriIdleri = await favRes.json();
    } catch (e) {
      console.error("Favoriler çekilemedi");
    }
  }

  try {
    const response = await fetch(`/api/ilanlar/hepsi?${params.toString()}`, { cache: "no-store" });
    const ilanlar = await response.json();

    ilanGrid.innerHTML = "";

    if (ilanlar.length > 0) {
      ilanlar.forEach((ilan) => {
        const resimDizisi = resimleriParcala(ilan.resimler);
        const ilkResim = resimDizisi[0];
        const formatliFiyat = Number(ilan.fiyat).toLocaleString("tr-TR");

        const isFavori = favoriIdleri.includes(ilan.id);
        const yildizRengi = isFavori ? "#f39c12" : "#ccc";

        const kartHtml = `
                <div style="background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,0.3); transition: transform 0.2s; cursor:pointer; display: flex; flex-direction: column; position: relative;" onmouseover="this.style.transform='scale(1.02)'" onmouseout="this.style.transform='scale(1)'" onclick="window.location.href='ilan_detay.html?id=${ilan.id}'">
                    
                    <button onclick="favoriDegistir(${ilan.id}, event, this)" style="position: absolute; top: 10px; right: 10px; background: rgba(0,0,0,0.7); border: none; border-radius: 50%; width: 35px; height: 35px; cursor: pointer; display: flex; justify-content: center; align-items: center; transition: 0.3s; z-index: 10;" onmouseover="this.style.transform='scale(1.1)'" onmouseout="this.style.transform='scale(1)'">
                        <span style="color: ${yildizRengi}; font-size: 22px; line-height: 1; margin-top: -2px;">★</span>
                    </button>

                    <img src="${ilkResim}" alt="${ilan.baslik}" style="width: 100%; height: 180px; object-fit: cover; border-bottom: 3px solid #e74c3c;">
                    
                    <div style="padding: 15px; flex-grow: 1;">
                        <h4 style="margin: 0 0 10px 0; color: #222; font-size: 15px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis;">${ilan.baslik}</h4>
                        <div style="color: #e74c3c; font-weight: bold; font-size: 18px; margin-bottom: 8px;">${formatliFiyat} TL</div>
                        <div style="color: #555; font-size: 13px; font-weight: 500;">📍 ${ilan.il || ""} - ${ilan.ilce || ""}</div>
                        <div style="display:flex; justify-content: space-between; color: #777; font-size: 12px; margin-top: 10px; border-top: 1px solid #eee; padding-top: 10px;">
                            <span>🛏️ ${ilan.oda_sayisi || "-"}</span>
                            <span>📐 ${ilan.m2 || "0"} m²</span>
                        </div>
                    </div>
                </div>
                `;
        ilanGrid.innerHTML += kartHtml;
      });
    } else {
      ilanGrid.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; padding: 50px; font-size: 18px; color: #fff; font-weight: bold;">Bu kriterlere uygun ilan bulunamadı.</div>';
    }
  } catch (error) {
    console.error("Hata:", error);
  }
}

// TIKLANAN YILDIZI DOLDURMA/BOŞALTMA MOTORU
window.favoriDegistir = async function (ilanId, event, btnElement) {
  event.stopPropagation(); 
  const aktifKullanici = JSON.parse(localStorage.getItem("kullanici"));

  if (!aktifKullanici) {
    alert("Favorilere eklemek için önce giriş yapmalısınız.");
    window.location.href = "giris.html";
    return;
  }

  try {
    const response = await fetch("/api/favoriler/toggle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kullanici_id: aktifKullanici.id, ilan_id: ilanId }),
    });
    const data = await response.json();

    if (response.ok) {
      const yildizSpan = btnElement.querySelector("span");
      if (data.durum === "eklendi") {
        yildizSpan.style.color = "#f39c12"; 
      } else {
        yildizSpan.style.color = "#ccc"; 
      }
    }
  } catch (error) {
    console.error("Favori işlemi başarısız:", error);
  }
};

function gitIlanDetay(id) {
  window.location.href = `ilan_detay.html?id=${id}`;
}

async function ilanDetayiniYukle() {
  const urlParams = new URLSearchParams(window.location.search);
  const ilanId = urlParams.get("id");
  if (!ilanId) return;

  try {
    const response = await fetch(`/api/ilanlar/tek/${ilanId}`, { cache: "no-store" });
    const ilan = await response.json();
    if (!response.ok) return;

    document.querySelector(".detay-baslik").textContent = ilan.baslik;
    document.querySelector(".fiyat-kutu").textContent = `${ilan.fiyat.toLocaleString("tr-TR")} TL`;
    document.querySelector(".konum-link").textContent = `${ilan.il} / ${ilan.ilce} / ${ilan.mahalle}`;

    document.querySelector(".ilan-no").textContent = ilan.id;
    document.querySelector("table tr:nth-child(2) td").textContent = ilan.eklenme_tarihi ? ilan.eklenme_tarihi.substring(0, 10) : "Belirtilmemiş";
    document.querySelector("table tr:nth-child(3) td").textContent = ilan.emlak_tipi;
    document.querySelector("table tr:nth-child(4) td").textContent = ilan.depozito;
    document.querySelector("table tr:nth-child(5) td").textContent = ilan.m2;
    document.querySelector("table tr:nth-child(6) td").textContent = ilan.oda_sayisi;
    document.querySelector("table tr:nth-child(7) td").textContent = ilan.bina_yasi;
    document.querySelector("table tr:nth-child(8) td").textContent = ilan.isitma;
    document.querySelector("table tr:nth-child(9) td").textContent = ilan.kat;
    document.querySelector("table tr:nth-child(10) td").textContent = ilan.aidat;
    document.querySelector("table tr:nth-child(11) td").textContent = ilan.tapu_durumu;
    document.querySelector(".ilan-sahibi").textContent = ilan.kimden;
    document.getElementById("ilanDetayAciklama").innerHTML = ilan.aciklama.replace(/\n/g, "<br>");

    const aktifKullanici = JSON.parse(localStorage.getItem("kullanici"));
    if (aktifKullanici) {
      try {
        const favRes = await fetch(`/api/kullanici/${aktifKullanici.id}/favori-idleri`);
        if (favRes.ok) {
          const favoriIdleri = await favRes.json();
          if (favoriIdleri.includes(Number(ilanId))) {
            document.getElementById("detayYildiz").style.color = "#f39c12"; 
            document.getElementById("detayFavoriMetin").textContent = "Favorilerde";
          }
        }
      } catch (e) {
        console.error("Favori durumu çekilemedi");
      }
    }

    if (ilan.resimler) {
      window.resimler = resimleriParcala(ilan.resimler);
      document.getElementById("sliderResim").src = window.resimler[0];
    }
  } catch (error) {
    console.error("Hata:", error);
  }
}

window.ilanDetayFavoriTetikle = async function () {
  const urlParams = new URLSearchParams(window.location.search);
  const ilanId = urlParams.get("id");
  const aktifKullanici = JSON.parse(localStorage.getItem("kullanici"));

  if (!aktifKullanici) {
    alert("Favorilere eklemek için önce giriş yapmalısınız.");
    window.location.href = "giris.html";
    return;
  }

  try {
    const response = await fetch("/api/favoriler/toggle", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ kullanici_id: aktifKullanici.id, ilan_id: ilanId }),
    });
    const data = await response.json();

    if (response.ok) {
      const yildiz = document.getElementById("detayYildiz");
      const metin = document.getElementById("detayFavoriMetin");

      if (data.durum === "eklendi") {
        yildiz.style.color = "#f39c12"; 
        metin.textContent = "Favorilerde";
      } else {
        yildiz.style.color = "#ccc"; 
        metin.textContent = "Favorilere Ekle";
      }
    }
  } catch (error) {
    console.error("Favori işlemi başarısız:", error);
  }
};