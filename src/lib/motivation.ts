/**
 * Günlük bildirimlerde dönen motive edici cümleler. Ünlülere atfedilmiş (çoğu zaman
 * kaynağı belirsiz) alıntılar yerine uygulamaya özgü, ders çalışmaya odaklı cümleler.
 */
export const MOTIVATION_MESSAGES = [
  'Bugün atacağın küçük bir adım, yarın gurur duyacağın bir yolun başlangıcı.',
  'Mükemmel olmak zorunda değilsin, sadece başlaman yeterli. 25 dakika ver, gerisi gelir.',
  'Başarı, her gün tekrarlanan küçük çabaların toplamıdır.',
  'Zor konu diye bir şey yok, henüz yeterince tekrar edilmemiş konu var.',
  'Bugün çalıştığın her dakika, sınav günü sana geri dönecek.',
  'Motivasyon seni başlatır, alışkanlık devam ettirir. Serini bozma!',
  'Telefonu kenara koy, kitabı aç. Gelecekteki sen teşekkür edecek.',
  'Yorulduğunda dinlen, ama vazgeçme.',
  'Bir sayfa bile olsa ilerleme ilerlemedir.',
  'Hedefine giden yol bugünkü planından geçiyor. Planına bir göz at.',
  'Odaklanmış bir saat, dağınık bir günden daha değerlidir.',
  'Disiplin, istemediğin anlarda da masaya oturabilmektir.',
  'Dün yapamadıysan sorun değil; bugün yeni bir sayfa.',
  'Rakibin dünkü halin. Bugün ondan bir adım öndesin.',
  'Hata yapmak öğrenmenin parçası. Yanlış çözdüğün soru, en iyi öğretmenin.',
  'Büyük hedefler küçük parçalara bölündüğünde korkutucu olmaktan çıkar.',
  'Bugün bir pomodoro, yarın bir alışkanlık, sonra bir başarı hikayesi.',
  'Ertelemek sadece yükü yarına taşır. Şimdi başla, hafifle.',
  'Emeğin hiçbir zaman boşa gitmez; bazen sadece meyvesini geç verir.',
  'Kendine inan. Buraya kadar gelebildiysen, devamını da getirebilirsin.',
  'Bugünün işini bugün bitirmek, yarına özgürlük bırakmaktır.',
  'Zihnin bir kas gibidir; çalıştırdıkça güçlenir.',
  'İlk 5 dakika en zorudur. Sayacı başlat, akış seni bulacak.',
  'Sınavlar bilgiyi değil, sabrı da ölçer. Sabrın seni kazandıracak.',
  'Her tekrar, bilgiyi biraz daha kalıcı hale getirir.',
  'Bugün sadece dünden biraz daha iyi olmaya çalış.',
  'Hayallerin, alarm çaldığında kalkmaya değer.',
  'Çalışmak için doğru anı bekleme; doğru an, başladığın andır.',
  'Kısa molalar ver, uzun soluklu düşün.',
  'Bir konuyu anladığın o an, bütün emeğe değer.',
  'Yavaş ilerlemek, hiç ilerlememekten her zaman iyidir.',
  'Bugün odaklanma günü. Dikkatini dağıtan her şeyi sessize al.',
  'Kendinle yarış, başkalarıyla değil.',
  'Başarının sırrı sıradan şeyleri sıra dışı bir istikrarla yapmaktır.',
  'Planını yap, sayacını kur, gerisini zamana bırak.',
  'Bugün öğrendiğin tek bir şey bile, dünden daha bilgili olduğun anlamına gelir.',
  'Yorgunluk geçer, gurur kalır.',
  'Zorlandığın yer, büyüdüğün yerdir.',
  'Hedefini hatırla: neden başladığını unutma.',
  'Küçük bir başlangıç yap; momentum gerisini halleder.',
  'Bugün kendine bir iyilik yap: bir odak seansı ayır.',
] as const;

/** Uzun süre uygulamaya girilmediğinde takvimin son bildiriminde kullanılır. */
export const COMEBACK_MESSAGE =
  'Bir süredir görüşemedik. Kaldığın yerden devam etmek için sadece 25 dakika yeter, hadi başlayalım!';

/**
 * Güne göre cümle seçer. 17 ile listedeki eleman sayısı (41, asal) aralarında asal olduğu
 * için ardışık 41 gün boyunca hiçbir cümle tekrar etmez.
 */
export function messageForDay(dayIndex: number) {
  const n = MOTIVATION_MESSAGES.length;
  return MOTIVATION_MESSAGES[(((dayIndex * 17) % n) + n) % n];
}

export function titleForHour(hour: number) {
  if (hour >= 5 && hour < 12) return 'Günaydın! Bugün senin günün';
  if (hour >= 12 && hour < 17) return 'Odaklanma vakti';
  if (hour >= 17 && hour < 22) return 'Günü güçlü bitir';
  return 'Yarına hazır mısın?';
}
