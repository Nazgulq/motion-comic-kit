# Motion Comic Kit

Bir plan listesi ve birkaç hareketsiz görselden dikey, kısa format bölüm
üretir — hareket eden bir kamera, kendi kendini kuran bir ses yatağı ve
konuşmayla sesi birbirinden ayıran altyazılarla.

Reels, Shorts ve TikTok için seri kurgu üretenler için; kare kare animasyon
yapmadan.

*For the English version see [README.md](README.md)*

---

## Fikir

Yapay zekâ görsel araçları güzel ama hareketsiz kareler veriyor. Video
modelleri hareket ediyor ama karakterinizin yüzü planlar arasında değişiyor.

Bu kit üçüncü yolu kullanıyor — animatik ve hareketli çizgi romanın onlarca
yıldır kullandığı yol: kareler dursun, **kamera** hareket etsin. Bir yüze
doğru yavaş bir yaklaşma, ağaç hattı boyunca bir kaydırma, iki ayrı hızda
sürüklenen sis. Otuz saniyelik bir hikâyeyi taşımaya bu yeter ve karakteriniz
her planda aynı görünür, çünkü aynı görsel.

Her şey kod olduğu için bir bölüm, karşılaştırabileceğiniz ve yeniden
zamanlayabileceğiniz bir metin dosyası.

## İçindekiler

| | |
|---|---|
| **Kamera** | yaklaşma, uzaklaşma, kaydırma, dalış; iki el kamerası profili |
| **Atmosfer** | iki katmanlı paralaks sis, film greni, 8 mm titreşimi ve ışık sızması |
| **Bindirme** | hareketsiz görselin içindeki tek bir nesneyi canlandırma — örnekte pusula ibresi |
| **Ses** | bir zaman çizelgesinden sentezlenen ses yatağı. İndirilecek örnek yok |
| **Kısma** | yatak, altyazı zamanlarını okuyup anlatımın altında kendini kısıyor |
| **Altyazı** | konuşma, ses ve kapanış; her biri ayrı biçimde |
| **Birleşik levhalar** | görsel aracının verdiği ızgarayı bulup tek tek karelere ayırma |
| **Anlatım** | ikinci bir ffmpeg kurmadan ses kırpma, seviyeleme ve yumuşatma |

## Hızlı başlangıç

```bash
git clone https://github.com/Nazgulq/motion-comic-kit.git
cd motion-comic-kit
npm install
npm run sound     # ses yatağını üret
npm run render    # örnek bölümü render et
```

Sonuç `out/episode01.mp4` — 1080×1920, 24 saniye.

**Başlamak için görsele ihtiyacınız yok.** Her plan, açıklamasıyla birlikte
numaralı bir yer tutucu kart basıyor; yani tek bir görsel üretmeden önce
bütün bölümü kurgulayıp zamanlayabilirsiniz. `media/episode01/` içine
`02.png` koyduğunuz anda plan 02 onu kullanmaya başlar. Ayarlanacak başka bir
şey yok.

```bash
npm run studio    # tarayıcıda önizleme
npm run draft     # film greni olmadan, kat kat hızlı
```

## Bölüm yazmak

Normalde dokunacağınız tek dosya `src/episode.js`. Bir plan şöyle görünür:

```js
{
  id: '04', start: s(8), length: s(3.5), image: '04.png',
  move: 'push',
  effect: {
    handheld: 'breath',
    compass: { x: 0.515, y: 0.437, length: 0.255, tilt: 34 },
  },
  note: 'Bir kadranın fotoğrafı, üzerinde canlandırılmış ibre.',
}
```

Altyazı ise şöyle:

```js
{ start: s(14.8), end: s(17.2), kind: 'sound', text: 'Orman sustu.' }
```

Altyazılar plan sınırlarına değil kendi zaman çizelgesine bağlı, yani bir
satır kesmenin üzerinden geçebilir. Genellikle istediğiniz de budur.

### Üç altyazı türü

`voice` konuşulan anlatım. `close` kapanış kartının altındaki son satır.

Asıl açıklanmaya değer olan `sound`. Kısa format videonun yarısı sesi kapalı
izleniyor. Hikâyenizdeki bir an sesin içinde yaşıyorsa — bir gürültünün
kesilmesi, bir kapı, ekran dışından bir ses — sessiz izleyen onu tamamen
kaçırır. Bu yüzden sesler, konuşmadan görünür biçimde farklı kendi
altyazısını alıyor. Hiçbir maliyeti yok ve izleyicinizin çoğu için hikâyeyi
bütün tutuyor.

### Anlatım

Ses kayıtlarınızı `voice` altyazılarının sırasına göre `voice-1.wav`,
`voice-2.wav` diye adlandırıp `media/audio/` içine koyun, sonra:

```bash
npm run narration
```

Sessizlikleri kırpar, bütün kayıtları aynı seviyeye getirir, kenarları
yumuşatır. Her kaydın gerçek süresini yazar — **bunları altyazı
aralıklarınızla karşılaştırın.** Altyazısından uzun süren bir kayıt, bir
bölümü bozuk hissettirmenin en hızlı yoludur.

Sonra kendi kendilerine bağlanır: *n*. `voice` altyazısı, tam kendi başlangıç
karesinde `voice-n.wav` dosyasını çalar. Zamanlama iki kez girilmez.

> Ses işleme ffmpeg'e bırakılmak yerine elle yazıldı, çünkü Remotion'la gelen
> ffmpeg filtresiz derlenmiş — `silenceremove` yok, `loudnorm` yok. Node
> içinde yapmak, tek bir `npm install` dışında hiçbir şey gerektirmiyor.

## Örnek kullanmadan ses

`npm run sound`, bütün ses yatağını `src/episode.js` içindeki `SOUND`
bloğundan sentezler. Kütüphane yok, indirme yok, lisans sorunu yok.

Örnek 18.7 Hz'lik bir taşıyıcı üzerine kurulu — insan işitme sınırının
altında, yani telefon hoparlörüne ulaşan şey onun harmonikleri ve duymaktan
çok hissedilen bir basınç. Üstüne: filtrelenmiş gürültüden rüzgâr ve
yapraklar, hatıra parlamalarında metalik vuruşlar, bir saat tiki, kapanışın
altında alçak bir gümbürtü.

Asıl alınmaya değer parça kısma. Yatağı sonradan anlatıma karşı sıkıştırmak
yerine, üretici de render'ın kullandığı **aynı** altyazı zamanlarını okuyor ve
yatağı o aralıklarda **zaten kısık** yazıyor. Tek kaynak, karıştırma adımı
yok, ve bir satırı yeniden zamanladığınızda doğru kalmaya devam ediyor.

## Birleşik levhalarla çalışmak

Görsel araçları çoğu zaman tek dosyada ızgara hâlinde sonuç veriyor.

```bash
node scripts/find-grid.js sheet.png      # ayırıcı çizgileri bulur
node scripts/split-sheet.js sheet.png    # keser
```

`find-grid.js` paneller arasındaki koyu bantları okuyup hazır bir dikdörtgen
listesi basar. Satırların farklı sayıda sütunu olduğu durumları da kaldırır;
birleşik levhalarda bu sık görülür.

**Bir uyarı.** 1024 piksel genişliğindeki bir levhanın içindeki panel yaklaşık
340 piksel. Bunu 1080'e büyütmek, orada hiç olmayan ayrıntıyı var etmez.
Levhayı seçim yapmak için kullanın, sonra beğendiklerinizi tam boyutta
yeniden üretin.

### Bir konumu ölçmek

```bash
node scripts/find-grid.js photo.png --ruler
```

Üzerine yüzdelik ızgara çizilmiş `photo.ruler.png` dosyasını yazar.
İhtiyacınız olan konumu oran olarak okursunuz — yukarıdaki pusula merkezi de
böyle bulundu.

## Hareketsiz görselin içinde tek bir şeyi canlandırmak

Bir pusula fotoğrafı, bir fotoğraftır. İbresi dönen, aniden duran ve sonra
yavaşça geri kayan bir pusula ise hikâyenin bir anıdır.

```js
compass: { x: 0.515, y: 0.437, length: 0.255, tilt: 34 }
```

İnandırıcı kılan iki ayrıntı var:

**Eğim.** Fotoğraftaki bir kadran neredeyse hiçbir zaman tam karşıdan
görünmez; elips olarak okunur. İbre de aynı açıyla eğilmiş bir düzlemin
içinde döndürülüyor, böylece kadranın üzerinde daire çizmek yerine kadranı
takip ediyor. Kadranın piksel olarak enini ve boyunu ölçün, açı oranından
çıkar.

**Hareket bulanıklığı.** Bulanıklık, ibrenin bir önceki kareden bu yana ne
kadar döndüğünden hesaplanıyor. Onsuz, hızlı giden ibre kareden kareye
ışınlanıyormuş gibi görünür. Onunla, sondaki ani duruş oturur.

Fotoğrafta zaten bir ibre varsa önce onu yumuşatın:

```bash
node scripts/clean-dial.js media/episode01/04.png
```

Aynı yaklaşım mili olan her şeyde çalışır: saat ibresi, kadran, gösterge,
sallanan bir lamba.

## Dosya düzeni

```
src/episode.js        bölüm: planlar, altyazılar, ses çizelgesi
src/Renderer.jsx      render eden bileşen
src/effects.jsx       sarsıntı, sis, gren, 8 mm, ibre
scripts/              görsel ve ses araçları
media/episode01/      görselleriniz (02.png, 03.png, ...)
media/audio/          drone.wav ve voice-N.wav
out/                  render edilmiş video
```

## Notlar

`episode.js` içindeki plan kimlikleri dosya adlarıyla eşleşir; `id: '04'`,
`04.png` dosyasını arar. Sıralı olmayan kimlikler sorun değil — plan
çıkardıkça boşluk oluşması normaldir.

`src/available-media.js` her render öncesi üretilir, git'e girmez.

Film greni açık ara en pahalı efekt. `npm run draft` onu kapatır; son geçiş
dışında her şey için onu kullanın.

Örnek bölüm bir hikâye değil, özellik turudur. Değiştirin.

## Kullanılanlar

Render için [Remotion](https://remotion.dev), görseller için
[sharp](https://sharp.pixelplumbing.com). Node 20 ve üzeri.

## Lisans

MIT. [LICENSE](LICENSE) dosyasına bakın.
