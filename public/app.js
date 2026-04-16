document.addEventListener('DOMContentLoaded', () => {
    
    const currentPath = window.location.pathname;
    const aktifKullanici = JSON.parse(localStorage.getItem('kullanici'));

    // DİNAMİK NAVBAR
    try {
        if (aktifKullanici) {
            const tumLinkler = document.querySelectorAll('a');
            tumLinkler.forEach(link => {
                const href = link.getAttribute('href');
                const metin = link.textContent;
                
                if ((href && href.includes('giris.html')) || (metin && metin.includes('Giriş'))) {
                    const gosterilecekIsim = aktifKullanici.ad_soyad ? aktifKullanici.ad_soyad : "Hesabım";
                    link.innerHTML = `&#128100; ${gosterilecekIsim}`;
                    link.href = "profil.html"; 
                    link.style.color = "#e74c3c";
                    link.style.fontWeight = "bold";
                    
                    if (!link.nextElementSibling || !link.nextElementSibling.classList.contains('cikis-btn')) {
                        const cikis = document.createElement('a');
                        cikis.className = 'cikis-btn';
                        cikis.href = "#";
                        cikis.innerHTML = "(Çıkış Yap)";
                        cikis.style.fontSize = "13px";
                        cikis.style.color = "#aeb9c2";
                        cikis.style.marginLeft = "10px";
                        cikis.style.cursor = "pointer";                       
                        cikis.onclick = (e) => {
                            e.preventDefault();
                            localStorage.removeItem('kullanici');
                            window.location.reload();
                        };
                        link.insertAdjacentElement('afterend', cikis);
                    }
                }
            });
        }
    } catch (error) { console.error("Navbar güncellenirken hata:", error); }

    if (currentPath.includes('index.html') || currentPath === '/' || currentPath === '') ilanlariListeleIndex();
    if (currentPath.includes('ilan_detay.html')) ilanDetayiniYukle();

    // KAYIT OLMA EKRANI

    const kayitFormu = document.getElementById('kayitFormu');
    const adim1 = document.getElementById('kayitAdim1');
    const adim2 = document.getElementById('kayitAdim2');
    const btnDevamEt = document.getElementById('btnDevamEt');
    const btnGeri = document.getElementById('btnGeri');
    const kayitMesaj = document.getElementById('kayitMesaj');

    if (kayitFormu && btnDevamEt && btnGeri) {
        btnDevamEt.addEventListener('click', () => {
            const email = document.getElementById('kayitEmail').value;
            const sifre = document.getElementById('kayitSifre').value;
            const sifreTekrar = document.getElementById('kayitSifreTekrar').value;

            if(!email || !sifre || !sifreTekrar) { kayitMesaj.textContent = "Lütfen e-posta ve şifre alanlarını doldurun."; kayitMesaj.style.color = "red"; return; }
            if (sifre !== sifreTekrar) { kayitMesaj.textContent = "Hata: Şifreler uyuşmuyor!"; kayitMesaj.style.color = "red"; return; }

            kayitMesaj.textContent = ""; adim1.style.display = "none"; adim2.style.display = "block";
        });

        btnGeri.addEventListener('click', () => { adim2.style.display = "none"; adim1.style.display = "block"; kayitMesaj.textContent = ""; });

        kayitFormu.addEventListener('submit', async (e) => {
            e.preventDefault();
            const ad_soyad = document.getElementById('kayitAd').value;
            const email = document.getElementById('kayitEmail').value;
            const sifre = document.getElementById('kayitSifre').value;
            const dogum_tarihi = document.getElementById('kayitDogum').value;
            const telefon = document.getElementById('kayitTelefon').value;

            if(!ad_soyad || !dogum_tarihi || !telefon) { kayitMesaj.textContent = "Tüm bilgileri doldurun."; kayitMesaj.style.color = "red"; return; }

            const secilenTarih = new Date(dogum_tarihi); const bugun = new Date();
            let yas = bugun.getFullYear() - secilenTarih.getFullYear();
            const ayFarki = bugun.getMonth() - secilenTarih.getMonth();
            if (ayFarki < 0 || (ayFarki === 0 && bugun.getDate() < secilenTarih.getDate())) yas--;

            if (yas < 18) { kayitMesaj.textContent = "18 yaşından büyük olmalısınız."; kayitMesaj.style.color = "red"; return; }

            kayitMesaj.textContent = 'Kaydınız oluşturuluyor...'; kayitMesaj.style.color = '#1a73e8';

            try {
                const response = await fetch('/api/kayit', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ ad_soyad, email, sifre, dogum_tarihi, telefon }) });
                const data = await response.json();
                kayitMesaj.textContent = data.mesaj; kayitMesaj.style.color = response.ok ? 'green' : 'red';
                if(response.ok) { kayitFormu.reset(); adim2.style.display = "none"; adim1.style.display = "block"; }
            } catch (error) { kayitMesaj.textContent = 'Sunucuya bağlanılamadı.'; kayitMesaj.style.color = 'red'; }
        });
    }

    // GİRİŞ YAPMA EKRANI

    const girisFormu = document.getElementById('girisFormu');
    if (girisFormu) {
        girisFormu.addEventListener('submit', async (e) => {
            e.preventDefault();
            const email = document.getElementById('girisEmail').value;
            const sifre = document.getElementById('girisSifre').value;
            const mesajKutusu = document.getElementById('girisMesaj');

            try {
                const response = await fetch('/api/giris', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email, sifre }) });
                const data = await response.json();
                if (response.ok) {
                    mesajKutusu.style.color = 'green'; mesajKutusu.textContent = 'Giriş başarılı!';
                    localStorage.setItem('kullanici', JSON.stringify(data.kullanici));
                    setTimeout(() => { window.location.href = 'index.html'; }, 1000);
                } else { mesajKutusu.textContent = data.mesaj; mesajKutusu.style.color = 'red'; }
            } catch (error) { mesajKutusu.textContent = 'Bağlantı hatası.'; mesajKutusu.style.color = 'red'; }
        });
    }

    // İLAN OLUŞTURMA

    const kapsamliForm = document.getElementById('kapsamliIlanFormu');
    if (kapsamliForm) {
        kapsamliForm.addEventListener('submit', async (e) => {
            e.preventDefault();
            const aktifKullanici = JSON.parse(localStorage.getItem('kullanici'));
            const mesajKutusu = document.getElementById('formMesaj');

            if (!aktifKullanici) { mesajKutusu.textContent = 'Önce giriş yapmalısınız!'; mesajKutusu.style.color = 'red'; return; }

            mesajKutusu.textContent = 'Resimler işleniyor...'; mesajKutusu.style.color = '#1a73e8';

            const resimInput = document.getElementById('ilanResimSecici');
            let resimlerVerisi = "";

            if (resimInput.files.length > 0) {
                const base64Cevirici = (file) => new Promise((resolve, reject) => {
                    const reader = new FileReader(); reader.readAsDataURL(file);
                    reader.onload = () => resolve(reader.result); reader.onerror = error => reject(error);
                });
                const cevirilenResimler = await Promise.all(Array.from(resimInput.files).map(file => base64Cevirici(file)));
                resimlerVerisi = cevirilenResimler.join('|#|');
            } else {
                resimlerVerisi = "https://images.unsplash.com/photo-1560518883-ce09059eeffa?ixlib=rb-1.2.1&auto=format&fit=crop&w=800&q=80";
            }

            const ilanVerisi = {
                kullanici_id: aktifKullanici.id, baslik: document.getElementById('ilanBaslik').value, fiyat: document.getElementById('ilanFiyat').value,
                aciklama: document.getElementById('ilanAciklama').value, il: document.getElementById('ilanIl').value, ilce: document.getElementById('ilanIlce').value,
                mahalle: document.getElementById('ilanMahalle').value, emlak_tipi: document.getElementById('ilanEmlakTipi').value, m2: document.getElementById('ilanM2').value,
                oda_sayisi: document.getElementById('ilanOdaSayisi').value, bina_yasi: document.getElementById('ilanBinaYasi').value, isitma: document.getElementById('ilanIsitma').value,
                kat: document.getElementById('ilanKat').value, aidat: document.getElementById('ilanAidat').value || 0, depozito: document.getElementById('ilanDepozito').value || 0,
                tapu_durumu: document.getElementById('ilanTapu').value, kimden: document.getElementById('ilanKimden').value, resimler: resimlerVerisi
            };

            try {
                const response = await fetch('/api/ilanlar', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(ilanVerisi) });
                const data = await response.json();
                if(response.ok) {
                    mesajKutusu.textContent = 'İlan eklendi ve onaya gönderildi.'; mesajKutusu.style.color = 'green';
                    kapsamliForm.reset(); document.getElementById('ilanIlce').disabled = true; document.getElementById('ilanMahalle').disabled = true;
                    if(document.getElementById('resimSecimMetni')) document.getElementById('resimSecimMetni').textContent = 'Fotoğrafları Seçmek İçin Tıklayın';
                } else { mesajKutusu.textContent = data.mesaj; mesajKutusu.style.color = 'red'; }
            } catch (error) { mesajKutusu.textContent = 'Bağlantı hatası.'; mesajKutusu.style.color = 'red'; }
        });
    }
}); 

// AKILLI RESİM ÇÖZÜCÜ

function resimleriParcala(resimMetni) {
    if (!resimMetni) return ['https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?w=500&q=60'];
    if (resimMetni.includes('|#|')) return resimMetni.split('|#|'); // Yeni çoklu resimler
    if (resimMetni.startsWith('data:image')) return [resimMetni]; // Yeni TEK resim (Virgülü bölmez!)
    return resimMetni.split(','); // Eski sahte Unsplash resimleri
}

// GLOBAL FONKSİYONLAR

window.kullaniciCikisYap = function(e) {
    if(e) e.preventDefault(); localStorage.removeItem('kullanici'); window.location.reload();
};

async function ilanlariListeleIndex() {
    const ilanGrid = document.querySelector('.ilan-grid');
    if (!ilanGrid) return;
    try {
        const response = await fetch('/api/ilanlar/hepsi', { cache: 'no-store' });
        const ilanlar = await response.json();
        ilanGrid.innerHTML = ''; 

        if (ilanlar.length > 0) {
            ilanlar.forEach(ilan => {
                const resimDizisi = resimleriParcala(ilan.resimler);
                const ilkResim = resimDizisi[0];
                
                ilanGrid.innerHTML += `
                    <div class="ilan-karti" onclick="gitIlanDetay(${ilan.id})">
                        <img src="${ilkResim}" alt="${ilan.baslik}" style="width:100%; height:200px; object-fit:cover;">
                        <p>${ilan.baslik}</p>
                    </div>
                `;
            });
        } else {
            ilanGrid.innerHTML = '<div style="grid-column: 1 / -1; text-align: center; padding: 50px; font-size: 18px; color: #555; font-weight: bold;">Şu an yayında olan onaylı bir ilan bulunmuyor. İlk ilanı sen ver!</div>';
        }
    } catch (error) { console.error('Hata:', error); }
}

function gitIlanDetay(id) { window.location.href = `ilan_detay.html?id=${id}`; }

async function ilanDetayiniYukle() {
    const urlParams = new URLSearchParams(window.location.search);
    const ilanId = urlParams.get('id');
    if (!ilanId) return; 

    try {
        const response = await fetch(`/api/ilanlar/tek/${ilanId}`, { cache: 'no-store' });
        const ilan = await response.json();
        if (!response.ok) return;

        document.querySelector('.detay-baslik').textContent = ilan.baslik;
        document.querySelector('.fiyat-kutu').textContent = `${ilan.fiyat.toLocaleString('tr-TR')} TL`;
        document.querySelector('.konum-link').textContent = `${ilan.il} / ${ilan.ilce} / ${ilan.mahalle}`;
        
        document.querySelector('.ilan-no').textContent = ilan.id;
        document.querySelector('table tr:nth-child(2) td').textContent = ilan.eklenme_tarihi ? ilan.eklenme_tarihi.substring(0,10) : 'Belirtilmemiş';
        document.querySelector('table tr:nth-child(3) td').textContent = ilan.emlak_tipi;
        document.querySelector('table tr:nth-child(4) td').textContent = ilan.depozito;
        document.querySelector('table tr:nth-child(5) td').textContent = ilan.m2;
        document.querySelector('table tr:nth-child(6) td').textContent = ilan.oda_sayisi;
        document.querySelector('table tr:nth-child(7) td').textContent = ilan.bina_yasi;
        document.querySelector('table tr:nth-child(8) td').textContent = ilan.isitma;
        document.querySelector('table tr:nth-child(9) td').textContent = ilan.kat;
        document.querySelector('table tr:nth-child(10) td').textContent = ilan.aidat;
        document.querySelector('table tr:nth-child(11) td').textContent = ilan.tapu_durumu;
        document.querySelector('.ilan-sahibi').textContent = ilan.kimden;

        document.getElementById('ilanDetayAciklama').innerHTML = ilan.aciklama.replace(/\n/g, '<br>');

        if(ilan.resimler) {
            window.resimler = resimleriParcala(ilan.resimler); 
            document.getElementById('sliderResim').src = window.resimler[0];
        }
    } catch (error) { console.error('Hata:', error); }
}

