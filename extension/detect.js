// Reads the tab title. The reciter is named from the title only, not recognised by voice.
const clean = s => s.toLowerCase()
  .normalize('NFKD').replace(/[̀-ًͯ-ٰٟ]/g, '')
  .replace(/[أإآٱ]/g, 'ا').replace(/ة/g, 'ه').replace(/ى/g, 'ي')
  .replace(/['’`ʿʾ]/g, '').replace(/[^a-z0-9ء-ي]+/g, ' ').trim();
// Drop the article: "al-", "ash-", "ال".
const bare = s => clean(s).split(' ').filter(w => !/^(al|an|ar|as|ash|at|ad|az|adh)$/.test(w)).map(w => w.replace(/^ال(?=..)/, ''));

// Returns the surah number named in the title, or 0.
function findSurah(title) {
  const t = ' ' + bare(title).join(' ') + ' ';
  let best = 0, score = 0;
  quranSurahs.forEach((c, i) => {
    const joined = bare(c.name).join('');
    for (const name of [c.name, joined, c.ar]) {
      const n = bare(name).join(' ');
      if (!n) continue;
      let s = 0;
      if (['surah', 'surat', 'sura', 'سوره'].some(m => t.includes(` ${m} ${n} `))) s = 1000 + n.length;
      else if (n.length >= 4 && t.includes(` ${n} `)) s = n.length;
      if (s > score) { score = s; best = i + 1; }
    }
  });
  return best;
}

const RECITERS = [["Mishary Alafasy", "afasy العفاسي"], ["Abdul Rahman Al-Sudais", "sudais sudays السديس"], ["Saud Al-Shuraim", "shuraim shuraym الشريم"], ["Maher Al-Muaiqly", "muaiqly muaiqali maaiqli المعيقلي"], ["Saad Al-Ghamdi", "ghamdi ghamidi الغامدي"], ["Yasser Al-Dosari", "dosari dossari dussary الدوسري"], ["Abdul Basit Abdul Samad", "basit الباسط"], ["Mahmoud Khalil Al-Husary", "husary hussary الحصري"], ["Mohamed Siddiq Al-Minshawi", "minshawi minshawy المنشاوي"], ["Ahmed Al-Ajmy", "ajmy ajmi العجمي"], ["Nasser Al-Qatami", "qatami القطامي"], ["Fares Abbad", "abbad عباد"], ["Islam Sobhi", "sobhi صبحي"], ["Ali Al-Huthaify", "huthaify hudhaify الحذيفي"], ["Abu Bakr Al-Shatri", "shatri shatery الشاطري"], ["Hani Ar-Rifai", "rifai الرفاعي"], ["Idris Abkar", "abkar ابكر"], ["Khalid Al-Jalil", "jalil الجليل"], ["Raad Al-Kurdi", "kurdi الكردي"], ["Ayoub Mohammed", "ayoub ayyub ايوب"], ["Abdullah Basfar", "basfar بصفر"], ["Mohammed Al-Luhaidan", "luhaidan lohaidan اللحيدان"], ["Omar Hisham", "hisham هشام"], ["Ali Jaber", "jaber jabir جابر"]];

function findReciter(title) {
  const words = bare(title);
  const hit = RECITERS.find(([, keys]) => keys.split(' ').some(k => words.some(w => w === bare(k)[0] || w === 'al' + bare(k)[0])));
  return hit ? hit[0] : '';
}
