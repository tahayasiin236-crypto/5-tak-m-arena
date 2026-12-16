# 5 TAKIM ARENA — Render başlangıç paketi

Bu ilk teknik sürüm:
- TikTok LIVE hediyelerini Node.js sunucusunda dinler.
- Eşleşen 1 jeton hediyesini ilgili takıma otomatik puan olarak ekler.
- Beş takımın skorunu tarayıcıya anlık SSE ile gönderir.
- Lideri otomatik hesaplar; lider değişince ekranda duyuru gösterir.
- Telefon tarayıcısından takım marş dosyaları seçilebilir.

## Takım / hediye eşleşmesi
- Beşiktaş: GG
- Fenerbahçe: Gül (Rose eş anlamlısı da tanımlı)
- Trabzonspor: Dondurma Külahı (Ice Cream Cone eş anlamlısı da tanımlı)
- Galatasaray: Parlıyorsun
- Amedspor: TikTok

Bu hediye adları TikTok'un LIVE olayında gönderdiği adla birebir örtüşmezse `server.js` içindeki `giftAliases` listesine gelen gerçek hediye adını eklemek gerekir. Eşleşmeyen hediyeler puan yazmaz; ekranda adı görünür.

## Render'a kurulum
1. Paketi bir GitHub deposuna yükleyin (ZIP'i açıp içindeki dosyaları depo köküne koyun).
2. Render → New → Web Service → GitHub deposunu seçin.
3. Runtime: Node.
4. Build Command: `npm install`
5. Start Command: `npm start`
6. Environment Variables bölümüne `TIKTOK_USERNAME` ekleyin. Değer: TikTok kullanıcı adınız, @ işareti olmadan.
7. Deploy tamamlanınca Render adresini açın. `/health` adresi sunucu durumunu gösterir.

## Önemli notlar
- Bu bağlantı TikTok'un resmî API'si değildir; üçüncü taraf bir Node.js bağlantı kütüphanesi kullanır. TikTok tarafındaki değişiklikler bağlantıyı etkileyebilir.
- İlk denemeyi kendi LIVE yayınınız açıkken yapın. Sunucu LIVE kapalıyken bağlantı kuramayabilir.
- Tarayıcıda marşların otomatik başlaması için önce bir kez **Sesi etkinleştir** düğmesine dokunulmalıdır. Tarayıcı/telefon ses politikaları bunu gerektirebilir.
- Marş dosyaları seçildiği tarayıcıda kalır; sayfa verileri temizlenirse tekrar seçmeniz gerekir.
- Render hizmetinin ücretsiz planında uyku/çalışma sınırları olabilir. Kesintisiz canlı yayın için seçilen Render planının sürekli çalışma koşullarını kontrol edin.
- TikTok hediye adlarının bölgesel/yerel gösterimi değişebilir. Eşleşmeyen hediye adını ekranın altındaki son hediye satırından kontrol edip `giftAliases` listesine ekleyin.
- Puan sıfırlama düğmesi herkese açık ilk prototip içindir. Yayına geçmeden önce yönetici koruması eklenmelidir.

## Yerel test
Node.js 24+ kurulu bilgisayarda:
```bash
npm install
TIKTOK_USERNAME=kullanici_adiniz npm start
```
Sonra `http://localhost:10000` adresini açın.

## Netlify ekranını ayrı yayınlamak (isteğe bağlı)
- Netlify'a `public/index.html` dosyasını statik site olarak yükleyin.
- Netlify adresini şu şekilde açın: `https://SİTENİZ.netlify.app/?api=https://RENDER-SERVİSİNİZ.onrender.com`
- Böylece ekran Netlify'dan, TikTok hediye dinleyicisi Render'dan çalışır. İlk testte her ikisini aynı Render servisi üzerinden kullanmak daha kolaydır.
