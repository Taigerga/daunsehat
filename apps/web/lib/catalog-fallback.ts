import type { PlantDetail } from "@workspace/shared"

export const CATALOG_FALLBACK: PlantDetail[] = [
  {
    "id": "plant-apel",
    "slug": "apel",
    "nameEn": "Apple",
    "nameId": "Apel",
    "description": "Tanaman buah apel (Malus domestica) yang tumbuh baik di dataran tinggi dengan suhu sejuk.",
    "diseaseCount": 3,
    "hasDisease": true,
    "diseases": [
      {
        "id": "disease-0",
        "classIndex": 0,
        "className": "Apple___Apple_scab",
        "nameId": "Bercak Daun Apel (Apple Scab)",
        "isHealthy": false,
        "severity": "MEDIUM",
        "description": "Penyakit jamur yang menyerang daun dan buah apel, menurunkan kualitas buah dan hasil panen.",
        "symptoms": "Bercak zaitun sampai hitam pada permukaan daun, kadang berbulu halus; buah muda berbintik gelap dan dapat retak.",
        "causes": "Jamur Venturia inaequalis yang bertahan pada daun gugur; sporanya menyebar saat cuaca lembap dan hujan awal musim.",
        "prevention": "Bersihkan daun gugur, pangkas agar sirkulasi udara baik, tanam varietas tahan, dan gunakan fungisida preventif saat tunas pecah.",
        "treatment": "Aplikasi fungisida berbahan aktif kaptan atau miklobutanil sesuai dosis label, diulang tiap 7–10 hari selama cuaca basah.",
        "plant": {
          "id": "plant-apel",
          "slug": "apel",
          "nameId": "Apel",
          "nameEn": "Apple"
        }
      },
      {
        "id": "disease-1",
        "classIndex": 1,
        "className": "Apple___Black_rot",
        "nameId": "Busuk Buah Hitam Apel (Black Rot)",
        "isHealthy": false,
        "severity": "HIGH",
        "description": "Penyakit jamur yang membusukkan buah apel dan menimbulkan bercak mata katak pada daun.",
        "symptoms": "Buah membusuk kecokelatan lalu menghitam dan mengerut; daun berbintik cokelat dengan tepi ungu menyerupai mata katak.",
        "causes": "Jamur Botryosphaeria obtusa yang bertahan pada buah kering (mumi) dan kayu mati di pohon.",
        "prevention": "Buang buah mumi dan ranting mati, jaga vigor tanaman, dan lakukan pemangkasan sanitasi setiap musim.",
        "treatment": "Pangkas bagian terinfeksi, aplikasikan fungisida tembaga atau kaptan pada fase rentan, dan musnahkan buah bergejala.",
        "plant": {
          "id": "plant-apel",
          "slug": "apel",
          "nameId": "Apel",
          "nameEn": "Apple"
        }
      },
      {
        "id": "disease-2",
        "classIndex": 2,
        "className": "Apple___Cedar_apple_rust",
        "nameId": "Karat Apel (Cedar Apple Rust)",
        "isHealthy": false,
        "severity": "MEDIUM",
        "description": "Penyakit karat yang memerlukan dua inang: apel dan tanaman juniper/cemara.",
        "symptoms": "Bercak kuning cerah di atas daun dengan bintil oranye di bawahnya; pada buah muncul lesi oranye.",
        "causes": "Jamur Gymnosporangium juniperi-virginianae yang berpindah dari juniper ke apel saat musim hujan.",
        "prevention": "Hindari menanam apel dekat juniper, pilih varietas tahan, dan lakukan penyemprotan preventif saat tunas membuka.",
        "treatment": "Gunakan fungisida berbahan aktif miklobutanil pada awal musim; pangkas gall pada juniper di sekitar kebun.",
        "plant": {
          "id": "plant-apel",
          "slug": "apel",
          "nameId": "Apel",
          "nameEn": "Apple"
        }
      },
      {
        "id": "disease-3",
        "classIndex": 3,
        "className": "Apple___healthy",
        "nameId": "Apel Sehat",
        "isHealthy": true,
        "severity": "LOW",
        "description": "Daun apel terdeteksi sehat tanpa gejala penyakit yang terlihat.",
        "symptoms": "Daun tampak hijau merata, tidak ada bercak, klorosis, atau tepi daun yang mengering.",
        "causes": "Tidak ada patogen aktif. Kondisi ini adalah daun sehat pada tanaman yang dirawat dengan baik.",
        "prevention": "Lanjutkan penyiraman teratur, pemupukan berimbang, dan pemeriksaan daun berkala agar gejala dini cepat ditemukan.",
        "treatment": "Tidak diperlukan pengobatan. Cukup pertahankan perawatan rutin dan kebersihan area tanam.",
        "plant": {
          "id": "plant-apel",
          "slug": "apel",
          "nameId": "Apel",
          "nameEn": "Apple"
        }
      }
    ]
  },
  {
    "id": "plant-blueberry",
    "slug": "blueberry",
    "nameEn": "Blueberry",
    "nameId": "Blueberry",
    "description": "Tanaman blueberry (Vaccinium spp.) dengan buah beri biru kaya antioksidan, cocok di dataran tinggi lembap.",
    "diseaseCount": 0,
    "hasDisease": false,
    "diseases": [
      {
        "id": "disease-4",
        "classIndex": 4,
        "className": "Blueberry___healthy",
        "nameId": "Blueberry Sehat",
        "isHealthy": true,
        "severity": "LOW",
        "description": "Daun blueberry terdeteksi sehat tanpa gejala penyakit yang terlihat.",
        "symptoms": "Daun tampak hijau merata, tidak ada bercak, klorosis, atau tepi daun yang mengering.",
        "causes": "Tidak ada patogen aktif. Kondisi ini adalah daun sehat pada tanaman yang dirawat dengan baik.",
        "prevention": "Lanjutkan penyiraman teratur, pemupukan berimbang, dan pemeriksaan daun berkala agar gejala dini cepat ditemukan.",
        "treatment": "Tidak diperlukan pengobatan. Cukup pertahankan perawatan rutin dan kebersihan area tanam.",
        "plant": {
          "id": "plant-blueberry",
          "slug": "blueberry",
          "nameId": "Blueberry",
          "nameEn": "Blueberry"
        }
      }
    ]
  },
  {
    "id": "plant-ceri",
    "slug": "ceri",
    "nameEn": "Cherry",
    "nameId": "Ceri",
    "description": "Tanaman ceri (Prunus avium) yang menghasilkan buah berbiji kecil dengan rasa manis-asam.",
    "diseaseCount": 1,
    "hasDisease": true,
    "diseases": [
      {
        "id": "disease-5",
        "classIndex": 5,
        "className": "Cherry___Powdery_mildew",
        "nameId": "Embun Tepung Ceri (Powdery Mildew)",
        "isHealthy": false,
        "severity": "MEDIUM",
        "description": "Penyakit jamur yang membentuk lapisan tepung putih pada daun muda dan pucuk ceri.",
        "symptoms": "Lapisan putih bertepung pada permukaan daun, daun muda menggulung dan pertumbuhan pucuk terhambat.",
        "causes": "Jamur Podosphaera clandestina yang berkembang pada kelembapan tinggi dengan suhu sedang dan sirkulasi udara buruk.",
        "prevention": "Pangkas tajuk agar berventilasi, hindari pemupukan nitrogen berlebihan, dan tanam di lokasi dengan sinar matahari cukup.",
        "treatment": "Semprotkan fungisida sulfur atau kalium bikarbonat, ulangi tiap 7–14 hari sampai gejala baru berhenti muncul.",
        "plant": {
          "id": "plant-ceri",
          "slug": "ceri",
          "nameId": "Ceri",
          "nameEn": "Cherry"
        }
      },
      {
        "id": "disease-6",
        "classIndex": 6,
        "className": "Cherry___healthy",
        "nameId": "Ceri Sehat",
        "isHealthy": true,
        "severity": "LOW",
        "description": "Daun ceri terdeteksi sehat tanpa gejala penyakit yang terlihat.",
        "symptoms": "Daun tampak hijau merata, tidak ada bercak, klorosis, atau tepi daun yang mengering.",
        "causes": "Tidak ada patogen aktif. Kondisi ini adalah daun sehat pada tanaman yang dirawat dengan baik.",
        "prevention": "Lanjutkan penyiraman teratur, pemupukan berimbang, dan pemeriksaan daun berkala agar gejala dini cepat ditemukan.",
        "treatment": "Tidak diperlukan pengobatan. Cukup pertahankan perawatan rutin dan kebersihan area tanam.",
        "plant": {
          "id": "plant-ceri",
          "slug": "ceri",
          "nameId": "Ceri",
          "nameEn": "Cherry"
        }
      }
    ]
  },
  {
    "id": "plant-jagung",
    "slug": "jagung",
    "nameEn": "Corn",
    "nameId": "Jagung",
    "description": "Tanaman jagung (Zea mays) yang menjadi sumber karbohidrat utama dan ditanam luas di Indonesia.",
    "diseaseCount": 3,
    "hasDisease": true,
    "diseases": [
      {
        "id": "disease-7",
        "classIndex": 7,
        "className": "Corn___Cercospora_leaf_spot Gray_leaf_spot",
        "nameId": "Bercak Daun Kelabu Jagung (Gray Leaf Spot)",
        "isHealthy": false,
        "severity": "HIGH",
        "description": "Penyakit jamur pada jagung yang menimbulkan lesi memanjang abu-abu dan menurunkan fotosintesis.",
        "symptoms": "Lesi memanjang berbentuk persegi panjang berwarna kelabu hingga cokelat, sejajar tulang daun, menyatu saat parah.",
        "causes": "Jamur Cercospora zeae-maydis yang bertahan pada sisa tanaman dan menyebar pada kelembapan tinggi.",
        "prevention": "Rotasi tanaman dengan non-graminae, olah tanah untuk membenamkan residu, dan gunakan hibrida toleran.",
        "treatment": "Aplikasikan fungisida golongan strobilurin saat gejala awal muncul pada fase vegetatif akhir.",
        "plant": {
          "id": "plant-jagung",
          "slug": "jagung",
          "nameId": "Jagung",
          "nameEn": "Corn"
        }
      },
      {
        "id": "disease-8",
        "classIndex": 8,
        "className": "Corn___Common_rust",
        "nameId": "Karat Daun Jagung (Common Rust)",
        "isHealthy": false,
        "severity": "MEDIUM",
        "description": "Penyakit karat yang menutupi daun jagung dengan pustul cokelat kemerahan.",
        "symptoms": "Pustul kecil cokelat kemerahan pada kedua permukaan daun, pecah dan mengeluarkan serbuk spora.",
        "causes": "Jamur Puccinia sorghi yang terbawa angin dari tanaman jagung lain atau inang alternatif.",
        "prevention": "Tanam varietas tahan, atur waktu tanam serempak, dan hindari kepadatan tanam berlebihan.",
        "treatment": "Fungisida berbahan aktif azoksistrobin atau propikonazol bila serangan mencapai daun di atas tongkol.",
        "plant": {
          "id": "plant-jagung",
          "slug": "jagung",
          "nameId": "Jagung",
          "nameEn": "Corn"
        }
      },
      {
        "id": "disease-9",
        "classIndex": 9,
        "className": "Corn___Northern_Leaf_Blight",
        "nameId": "Hawar Daun Utara Jagung (Northern Leaf Blight)",
        "isHealthy": false,
        "severity": "HIGH",
        "description": "Penyakit hawar daun yang menimbulkan lesi panjang seperti cerutu pada jagung.",
        "symptoms": "Lesi panjang 3–15 cm berbentuk cerutu, kelabu kehijauan lalu cokelat, dimulai dari daun bawah.",
        "causes": "Jamur Exserohilum turcicum yang bertahan pada residu jagung dan menyebar saat malam lembap.",
        "prevention": "Gunakan hibrida tahan, rotasi tanaman, dan bersihkan sisa tanaman setelah panen.",
        "treatment": "Fungisida berbahan aktif mankozeb atau azoksistrobin pada gejala awal, terutama fase menjelang berbunga.",
        "plant": {
          "id": "plant-jagung",
          "slug": "jagung",
          "nameId": "Jagung",
          "nameEn": "Corn"
        }
      },
      {
        "id": "disease-10",
        "classIndex": 10,
        "className": "Corn___healthy",
        "nameId": "Jagung Sehat",
        "isHealthy": true,
        "severity": "LOW",
        "description": "Daun jagung terdeteksi sehat tanpa gejala penyakit yang terlihat.",
        "symptoms": "Daun tampak hijau merata, tidak ada bercak, klorosis, atau tepi daun yang mengering.",
        "causes": "Tidak ada patogen aktif. Kondisi ini adalah daun sehat pada tanaman yang dirawat dengan baik.",
        "prevention": "Lanjutkan penyiraman teratur, pemupukan berimbang, dan pemeriksaan daun berkala agar gejala dini cepat ditemukan.",
        "treatment": "Tidak diperlukan pengobatan. Cukup pertahankan perawatan rutin dan kebersihan area tanam.",
        "plant": {
          "id": "plant-jagung",
          "slug": "jagung",
          "nameId": "Jagung",
          "nameEn": "Corn"
        }
      }
    ]
  },
  {
    "id": "plant-anggur",
    "slug": "anggur",
    "nameEn": "Grape",
    "nameId": "Anggur",
    "description": "Tanaman anggur (Vitis vinifera) yang dibudidayakan untuk buah segar maupun bahan olahan.",
    "diseaseCount": 3,
    "hasDisease": true,
    "diseases": [
      {
        "id": "disease-11",
        "classIndex": 11,
        "className": "Grape___Black_rot",
        "nameId": "Busuk Hitam Anggur (Black Rot)",
        "isHealthy": false,
        "severity": "HIGH",
        "description": "Penyakit jamur paling merugikan pada anggur karena merusak buah hingga tak bisa dipanen.",
        "symptoms": "Bercak cokelat pada daun dengan tepi gelap, buah mengeras, menghitam, lalu mengerut menjadi mumi.",
        "causes": "Jamur Guignardia bidwellii yang bertahan pada buah mumi dan tunas lama.",
        "prevention": "Buang buah mumi, pangkas sanitasi, jaga kanopi tidak terlalu rimbun, dan gunakan fungisida preventif sejak tunas.",
        "treatment": "Aplikasi fungisida miklobutanil atau mankozeb sesuai jadwal, terutama saat bunga dan buah muda rentan.",
        "plant": {
          "id": "plant-anggur",
          "slug": "anggur",
          "nameId": "Anggur",
          "nameEn": "Grape"
        }
      },
      {
        "id": "disease-12",
        "classIndex": 12,
        "className": "Grape___Esca_(Black_Measles)",
        "nameId": "Penyakit Esca Anggur (Black Measles)",
        "isHealthy": false,
        "severity": "HIGH",
        "description": "Penyakit kompleks pada kayu anggur yang menyebabkan daun belang dan buah berbintik.",
        "symptoms": "Daun bergaris kuning di antara tulang daun (tiger stripe), buah berbintik gelap, dan kayu membusuk perlahan.",
        "causes": "Kompleks jamur pembusuk kayu seperti Phaeomoniella chlamydospora dan Phaeoacremonium yang masuk lewat luka pangkas.",
        "prevention": "Lindungi luka pangkas dengan pasta, gunakan alat pangkas bersih, dan hindari pangkas saat cuaca basah.",
        "treatment": "Tidak ada obat kuratif; pangkas bagian bergejala, perbaiki drainase, dan ganti tanaman yang sudah parah.",
        "plant": {
          "id": "plant-anggur",
          "slug": "anggur",
          "nameId": "Anggur",
          "nameEn": "Grape"
        }
      },
      {
        "id": "disease-13",
        "classIndex": 13,
        "className": "Grape___Leaf_blight_(Isariopsis_Leaf_Spot)",
        "nameId": "Bercak Daun Isariopsis Anggur",
        "isHealthy": false,
        "severity": "MEDIUM",
        "description": "Penyakit bercak daun yang membuat daun anggur mengering dan gugur lebih awal.",
        "symptoms": "Bercak cokelat gelap bersudut pada daun, tepi daun menguning, dan daun gugur sebelum waktunya.",
        "causes": "Jamur Pseudocercospora vitis yang berkembang pada kelembapan tinggi di akhir musim hujan.",
        "prevention": "Perbaiki sirkulasi kanopi, hindari penyiraman yang membasahi daun, dan bersihkan daun gugur.",
        "treatment": "Fungisida tembaga atau mankozeb saat gejala pertama terlihat, ulangi sesuai interval label.",
        "plant": {
          "id": "plant-anggur",
          "slug": "anggur",
          "nameId": "Anggur",
          "nameEn": "Grape"
        }
      },
      {
        "id": "disease-14",
        "classIndex": 14,
        "className": "Grape___healthy",
        "nameId": "Anggur Sehat",
        "isHealthy": true,
        "severity": "LOW",
        "description": "Daun anggur terdeteksi sehat tanpa gejala penyakit yang terlihat.",
        "symptoms": "Daun tampak hijau merata, tidak ada bercak, klorosis, atau tepi daun yang mengering.",
        "causes": "Tidak ada patogen aktif. Kondisi ini adalah daun sehat pada tanaman yang dirawat dengan baik.",
        "prevention": "Lanjutkan penyiraman teratur, pemupukan berimbang, dan pemeriksaan daun berkala agar gejala dini cepat ditemukan.",
        "treatment": "Tidak diperlukan pengobatan. Cukup pertahankan perawatan rutin dan kebersihan area tanam.",
        "plant": {
          "id": "plant-anggur",
          "slug": "anggur",
          "nameId": "Anggur",
          "nameEn": "Grape"
        }
      }
    ]
  },
  {
    "id": "plant-jeruk",
    "slug": "jeruk",
    "nameEn": "Orange",
    "nameId": "Jeruk",
    "description": "Tanaman jeruk (Citrus sinensis) yang banyak dibudidayakan di dataran rendah hingga menengah.",
    "diseaseCount": 1,
    "hasDisease": true,
    "diseases": [
      {
        "id": "disease-15",
        "classIndex": 15,
        "className": "Orange___Haunglongbing_(Citrus_greening)",
        "nameId": "Huanglongbing / Citrus Greening",
        "isHealthy": false,
        "severity": "HIGH",
        "description": "Penyakit bakteri paling berbahaya pada jeruk dan belum ada obat yang menyembuhkan tanaman terinfeksi.",
        "symptoms": "Daun menguning tidak simetris (blotchy mottle), tulang daun tetap hijau, buah kecil dan tidak rata, tanaman merana.",
        "causes": "Bakteri Candidatus Liberibacter asiaticus yang ditularkan kutu loncat jeruk (diaphorina citri) dan bibit terinfeksi.",
        "prevention": "Gunakan bibit bersertifikat bebas penyakit, kendalikan psyllid, dan karantina tanaman baru sebelum ditanam.",
        "treatment": "Tidak ada obat kuratif. Kendalikan vektor dengan insektisida, beri nutrisi tambahan, dan cabut tanaman yang sangat parah.",
        "plant": {
          "id": "plant-jeruk",
          "slug": "jeruk",
          "nameId": "Jeruk",
          "nameEn": "Orange"
        }
      }
    ]
  },
  {
    "id": "plant-persik",
    "slug": "persik",
    "nameEn": "Peach",
    "nameId": "Persik",
    "description": "Tanaman persik (Prunus persica) dengan buah berdaging lembut, tumbuh di daerah berhawa sejuk.",
    "diseaseCount": 1,
    "hasDisease": true,
    "diseases": [
      {
        "id": "disease-16",
        "classIndex": 16,
        "className": "Peach___Bacterial_spot",
        "nameId": "Bercak Bakteri Persik (Bacterial Spot)",
        "isHealthy": false,
        "severity": "MEDIUM",
        "description": "Penyakit bakteri yang menimbulkan bercak pada daun, buah, dan ranting muda persik.",
        "symptoms": "Bercak kecil cokelat keunguan, daun berlubang, buah berbintik gelap dan kadang mengeluarkan getah.",
        "causes": "Bakteri Xanthomonas arboricola pv. pruni yang menyebar lewat percikan air hujan dan alat pangkas.",
        "prevention": "Gunakan varietas tahan, hindari penyiraman percikan, pangkas agar cepat kering, dan sterilkan alat pangkas.",
        "treatment": "Semprotan tembaga pada musim dorman dan awal pertumbuhan; kurangi infeksi dengan pemangkasan sanitasi.",
        "plant": {
          "id": "plant-persik",
          "slug": "persik",
          "nameId": "Persik",
          "nameEn": "Peach"
        }
      },
      {
        "id": "disease-17",
        "classIndex": 17,
        "className": "Peach___healthy",
        "nameId": "Persik Sehat",
        "isHealthy": true,
        "severity": "LOW",
        "description": "Daun persik terdeteksi sehat tanpa gejala penyakit yang terlihat.",
        "symptoms": "Daun tampak hijau merata, tidak ada bercak, klorosis, atau tepi daun yang mengering.",
        "causes": "Tidak ada patogen aktif. Kondisi ini adalah daun sehat pada tanaman yang dirawat dengan baik.",
        "prevention": "Lanjutkan penyiraman teratur, pemupukan berimbang, dan pemeriksaan daun berkala agar gejala dini cepat ditemukan.",
        "treatment": "Tidak diperlukan pengobatan. Cukup pertahankan perawatan rutin dan kebersihan area tanam.",
        "plant": {
          "id": "plant-persik",
          "slug": "persik",
          "nameId": "Persik",
          "nameEn": "Peach"
        }
      }
    ]
  },
  {
    "id": "plant-paprika",
    "slug": "paprika",
    "nameEn": "Bell Pepper",
    "nameId": "Paprika",
    "description": "Tanaman paprika (Capsicum annuum) dengan buah tebal dan rasa manis, cocok di dataran tinggi.",
    "diseaseCount": 1,
    "hasDisease": true,
    "diseases": [
      {
        "id": "disease-18",
        "classIndex": 18,
        "className": "Pepper,_bell___Bacterial_spot",
        "nameId": "Bercak Bakteri Paprika (Bacterial Spot)",
        "isHealthy": false,
        "severity": "HIGH",
        "description": "Penyakit bakteri yang merusak daun dan buah paprika sehingga hasil panen turun drastis.",
        "symptoms": "Bercak kecil berair berwarna cokelat tua, daun menguning dan gugur, buah berbintik kasar dan keriput.",
        "causes": "Bakteri Xanthomonas euvesicatoria yang terbawa benih, percikan air, dan sisa tanaman sebelumnya.",
        "prevention": "Pakai benih bebas patogen, rotasi tanaman, hindari penyiraman dari atas, dan sanitasi alat pertanian.",
        "treatment": "Semprot tembaga dikombinasikan mankozeb dapat menekan penyebaran; buang tanaman yang sudah berat.",
        "plant": {
          "id": "plant-paprika",
          "slug": "paprika",
          "nameId": "Paprika",
          "nameEn": "Bell Pepper"
        }
      },
      {
        "id": "disease-19",
        "classIndex": 19,
        "className": "Pepper,_bell___healthy",
        "nameId": "Paprika Sehat",
        "isHealthy": true,
        "severity": "LOW",
        "description": "Daun paprika terdeteksi sehat tanpa gejala penyakit yang terlihat.",
        "symptoms": "Daun tampak hijau merata, tidak ada bercak, klorosis, atau tepi daun yang mengering.",
        "causes": "Tidak ada patogen aktif. Kondisi ini adalah daun sehat pada tanaman yang dirawat dengan baik.",
        "prevention": "Lanjutkan penyiraman teratur, pemupukan berimbang, dan pemeriksaan daun berkala agar gejala dini cepat ditemukan.",
        "treatment": "Tidak diperlukan pengobatan. Cukup pertahankan perawatan rutin dan kebersihan area tanam.",
        "plant": {
          "id": "plant-paprika",
          "slug": "paprika",
          "nameId": "Paprika",
          "nameEn": "Bell Pepper"
        }
      }
    ]
  },
  {
    "id": "plant-kentang",
    "slug": "kentang",
    "nameEn": "Potato",
    "nameId": "Kentang",
    "description": "Tanaman kentang (Solanum tuberosum) yang ditanam untuk umbinya, biasanya di dataran tinggi.",
    "diseaseCount": 2,
    "hasDisease": true,
    "diseases": [
      {
        "id": "disease-20",
        "classIndex": 20,
        "className": "Potato___Early_blight",
        "nameId": "Hawar Daun Awal Kentang (Early Blight)",
        "isHealthy": false,
        "severity": "MEDIUM",
        "description": "Penyakit jamur yang menimbulkan bercak bercincin konsentris pada daun kentang.",
        "symptoms": "Bercak cokelat gelap dengan cincin konsentris (target spot), dimulai dari daun tua di bagian bawah.",
        "causes": "Jamur Alternaria solani yang bertahan pada sisa tanaman dan tanah, diperparah kelembapan tinggi.",
        "prevention": "Rotasi tanaman, jaga nutrisi (terutama kalium), jarak tanam cukup, dan hindari daun basah terlalu lama.",
        "treatment": "Fungisida berbahan aktif klorotalonil atau mankozeb, diulang tiap 7–10 hari saat serangan berlanjut.",
        "plant": {
          "id": "plant-kentang",
          "slug": "kentang",
          "nameId": "Kentang",
          "nameEn": "Potato"
        }
      },
      {
        "id": "disease-21",
        "classIndex": 21,
        "className": "Potato___Late_blight",
        "nameId": "Hawar Daun Akhir Kentang (Late Blight)",
        "isHealthy": false,
        "severity": "HIGH",
        "description": "Penyakit paling merusak pada kentang yang dapat menghabiskan pertanaman dalam hitungan hari.",
        "symptoms": "Bercak basah kehijauan sampai cokelat kehitaman pada daun, tepi berwarna putih di pagi lembap, umbi membusuk.",
        "causes": "Oomycete Phytophthora infestans yang menyebar sangat cepat pada suhu sejuk dan kelembapan tinggi.",
        "prevention": "Gunakan benih sehat, tanam varietas tahan, jaga jarak tanam, dan pantau prakiraan cuaca untuk penyemprotan preventif.",
        "treatment": "Segera aplikasikan fungisida sistemik (misalnya metalaksil atau dimetomorf) dan musnahkan bagian bergejala agar tidak menular.",
        "plant": {
          "id": "plant-kentang",
          "slug": "kentang",
          "nameId": "Kentang",
          "nameEn": "Potato"
        }
      },
      {
        "id": "disease-22",
        "classIndex": 22,
        "className": "Potato___healthy",
        "nameId": "Kentang Sehat",
        "isHealthy": true,
        "severity": "LOW",
        "description": "Daun kentang terdeteksi sehat tanpa gejala penyakit yang terlihat.",
        "symptoms": "Daun tampak hijau merata, tidak ada bercak, klorosis, atau tepi daun yang mengering.",
        "causes": "Tidak ada patogen aktif. Kondisi ini adalah daun sehat pada tanaman yang dirawat dengan baik.",
        "prevention": "Lanjutkan penyiraman teratur, pemupukan berimbang, dan pemeriksaan daun berkala agar gejala dini cepat ditemukan.",
        "treatment": "Tidak diperlukan pengobatan. Cukup pertahankan perawatan rutin dan kebersihan area tanam.",
        "plant": {
          "id": "plant-kentang",
          "slug": "kentang",
          "nameId": "Kentang",
          "nameEn": "Potato"
        }
      }
    ]
  },
  {
    "id": "plant-frambos",
    "slug": "frambos",
    "nameEn": "Raspberry",
    "nameId": "Raspberry",
    "description": "Tanaman raspberry (Rubus idaeus) dengan buah beri merah yang tumbuh baik di suhu sejuk.",
    "diseaseCount": 0,
    "hasDisease": false,
    "diseases": [
      {
        "id": "disease-23",
        "classIndex": 23,
        "className": "Raspberry___healthy",
        "nameId": "Raspberry Sehat",
        "isHealthy": true,
        "severity": "LOW",
        "description": "Daun raspberry terdeteksi sehat tanpa gejala penyakit yang terlihat.",
        "symptoms": "Daun tampak hijau merata, tidak ada bercak, klorosis, atau tepi daun yang mengering.",
        "causes": "Tidak ada patogen aktif. Kondisi ini adalah daun sehat pada tanaman yang dirawat dengan baik.",
        "prevention": "Lanjutkan penyiraman teratur, pemupukan berimbang, dan pemeriksaan daun berkala agar gejala dini cepat ditemukan.",
        "treatment": "Tidak diperlukan pengobatan. Cukup pertahankan perawatan rutin dan kebersihan area tanam.",
        "plant": {
          "id": "plant-frambos",
          "slug": "frambos",
          "nameId": "Raspberry",
          "nameEn": "Raspberry"
        }
      }
    ]
  },
  {
    "id": "plant-kedelai",
    "slug": "kedelai",
    "nameEn": "Soybean",
    "nameId": "Kedelai",
    "description": "Tanaman kedelai (Glycine max) sumber protein nabati utama, ditanam di lahan kering maupun sawah.",
    "diseaseCount": 0,
    "hasDisease": false,
    "diseases": [
      {
        "id": "disease-24",
        "classIndex": 24,
        "className": "Soybean___healthy",
        "nameId": "Kedelai Sehat",
        "isHealthy": true,
        "severity": "LOW",
        "description": "Daun kedelai terdeteksi sehat tanpa gejala penyakit yang terlihat.",
        "symptoms": "Daun tampak hijau merata, tidak ada bercak, klorosis, atau tepi daun yang mengering.",
        "causes": "Tidak ada patogen aktif. Kondisi ini adalah daun sehat pada tanaman yang dirawat dengan baik.",
        "prevention": "Lanjutkan penyiraman teratur, pemupukan berimbang, dan pemeriksaan daun berkala agar gejala dini cepat ditemukan.",
        "treatment": "Tidak diperlukan pengobatan. Cukup pertahankan perawatan rutin dan kebersihan area tanam.",
        "plant": {
          "id": "plant-kedelai",
          "slug": "kedelai",
          "nameId": "Kedelai",
          "nameEn": "Soybean"
        }
      }
    ]
  },
  {
    "id": "plant-labu",
    "slug": "labu",
    "nameEn": "Squash",
    "nameId": "Labu",
    "description": "Tanaman labu (Cucurbita spp.) yang tumbuh merambat dan berbuah besar.",
    "diseaseCount": 1,
    "hasDisease": true,
    "diseases": [
      {
        "id": "disease-25",
        "classIndex": 25,
        "className": "Squash___Powdery_mildew",
        "nameId": "Embun Tepung Labu (Powdery Mildew)",
        "isHealthy": false,
        "severity": "MEDIUM",
        "description": "Penyakit jamur yang menutupi permukaan daun labu dengan lapisan tepung putih.",
        "symptoms": "Bercak putih bertepung pada daun, daun menguning lalu kering, pertumbuhan tanaman terhambat.",
        "causes": "Jamur Podosphaera xanthii yang menyebar lewat angin pada kondisi kering dengan kelembapan malam tinggi.",
        "prevention": "Jaga jarak tanam, siram pada pagi hari, pilih varietas toleran, dan hindari pemupukan nitrogen berlebihan.",
        "treatment": "Semprotkan sulfur, kalium bikarbonat, atau fungisida golongan triazol sesuai dosis, ulangi tiap 7 hari.",
        "plant": {
          "id": "plant-labu",
          "slug": "labu",
          "nameId": "Labu",
          "nameEn": "Squash"
        }
      }
    ]
  },
  {
    "id": "plant-stroberi",
    "slug": "stroberi",
    "nameEn": "Strawberry",
    "nameId": "Stroberi",
    "description": "Tanaman stroberi (Fragaria x ananassa) dengan buah merah manis, ditanam di dataran tinggi.",
    "diseaseCount": 1,
    "hasDisease": true,
    "diseases": [
      {
        "id": "disease-26",
        "classIndex": 26,
        "className": "Strawberry___Leaf_scorch",
        "nameId": "Bercak Daun Gosong Stroberi (Leaf Scorch)",
        "isHealthy": false,
        "severity": "MEDIUM",
        "description": "Penyakit jamur yang membuat daun stroberi tampak seperti terbakar.",
        "symptoms": "Bercak kecil keunguan pada daun yang membesar menjadi cokelat, tepi daun mengering tampak gosong.",
        "causes": "Jamur Diplocarpon earlianum yang bertahan pada daun tua dan menyebar saat daun sering basah.",
        "prevention": "Buang daun tua, jaga drainase bedengan, hindari siram dari atas, dan atur jarak tanam.",
        "treatment": "Fungisida berbahan aktif kaptan atau miklobutanil; pangkas daun bergejala agar spora tidak menyebar.",
        "plant": {
          "id": "plant-stroberi",
          "slug": "stroberi",
          "nameId": "Stroberi",
          "nameEn": "Strawberry"
        }
      },
      {
        "id": "disease-27",
        "classIndex": 27,
        "className": "Strawberry___healthy",
        "nameId": "Stroberi Sehat",
        "isHealthy": true,
        "severity": "LOW",
        "description": "Daun stroberi terdeteksi sehat tanpa gejala penyakit yang terlihat.",
        "symptoms": "Daun tampak hijau merata, tidak ada bercak, klorosis, atau tepi daun yang mengering.",
        "causes": "Tidak ada patogen aktif. Kondisi ini adalah daun sehat pada tanaman yang dirawat dengan baik.",
        "prevention": "Lanjutkan penyiraman teratur, pemupukan berimbang, dan pemeriksaan daun berkala agar gejala dini cepat ditemukan.",
        "treatment": "Tidak diperlukan pengobatan. Cukup pertahankan perawatan rutin dan kebersihan area tanam.",
        "plant": {
          "id": "plant-stroberi",
          "slug": "stroberi",
          "nameId": "Stroberi",
          "nameEn": "Strawberry"
        }
      }
    ]
  },
  {
    "id": "plant-tomat",
    "slug": "tomat",
    "nameEn": "Tomato",
    "nameId": "Tomat",
    "description": "Tanaman tomat (Solanum lycopersicum) yang menjadi komoditas hortikultura populer di Indonesia.",
    "diseaseCount": 9,
    "hasDisease": true,
    "diseases": [
      {
        "id": "disease-28",
        "classIndex": 28,
        "className": "Tomato___Bacterial_spot",
        "nameId": "Bercak Bakteri Tomat (Bacterial Spot)",
        "isHealthy": false,
        "severity": "MEDIUM",
        "description": "Penyakit bakteri yang menimbulkan bercak kecil pada daun dan buah tomat.",
        "symptoms": "Bercak kecil berair cokelat gelap dengan halo kuning, daun berlubang, buah berbintik kasar.",
        "causes": "Bakteri Xanthomonas spp. yang terbawa benih, percikan air, dan alat pertanian yang terkontaminasi.",
        "prevention": "Gunakan benih bersertifikat, rotasi tanaman, hindari penyiraman dari atas, dan sanitasi alat.",
        "treatment": "Semprotan tembaga membantu menekan penyebaran; buang bagian tanaman yang sudah terinfeksi berat.",
        "plant": {
          "id": "plant-tomat",
          "slug": "tomat",
          "nameId": "Tomat",
          "nameEn": "Tomato"
        }
      },
      {
        "id": "disease-29",
        "classIndex": 29,
        "className": "Tomato___Early_blight",
        "nameId": "Hawar Daun Awal Tomat (Early Blight)",
        "isHealthy": false,
        "severity": "MEDIUM",
        "description": "Penyakit jamur umum pada tomat yang menimbulkan bercak bercincin pada daun bawah.",
        "symptoms": "Bercak cokelat dengan cincin konsentris, halo kuning, dimulai pada daun tua lalu naik ke atas.",
        "causes": "Jamur Alternaria solani yang bertahan di sisa tanaman dan tanah, dipicu cuaca lembap dan tanaman lemah.",
        "prevention": "Rotasi tanaman, mulsa untuk mencegah cipratan tanah, pemupukan berimbang, dan pangkas daun bawah.",
        "treatment": "Fungisida klorotalonil atau mankozeb tiap 7–10 hari; buang daun bergejala untuk mengurangi sumber spora.",
        "plant": {
          "id": "plant-tomat",
          "slug": "tomat",
          "nameId": "Tomat",
          "nameEn": "Tomato"
        }
      },
      {
        "id": "disease-30",
        "classIndex": 30,
        "className": "Tomato___Late_blight",
        "nameId": "Hawar Daun Akhir Tomat (Late Blight)",
        "isHealthy": false,
        "severity": "HIGH",
        "description": "Penyakit yang menyebar sangat cepat pada cuaca sejuk dan lembap, dapat memusnahkan pertanaman.",
        "symptoms": "Bercak basah kehijauan sampai cokelat kehitaman pada daun, batang menghitam, buah membusuk keras.",
        "causes": "Oomycete Phytophthora infestans yang sporanya terbawa angin dan hujan.",
        "prevention": "Jaga sirkulasi udara, hindari kelembapan berlebih, gunakan varietas tahan, dan pantau cuaca.",
        "treatment": "Fungisida sistemik segera saat gejala muncul, musnahkan tanaman berat, dan jangan kompos sisa terinfeksi.",
        "plant": {
          "id": "plant-tomat",
          "slug": "tomat",
          "nameId": "Tomat",
          "nameEn": "Tomato"
        }
      },
      {
        "id": "disease-31",
        "classIndex": 31,
        "className": "Tomato___Leaf_Mold",
        "nameId": "Kapang Daun Tomat (Leaf Mold)",
        "isHealthy": false,
        "severity": "MEDIUM",
        "description": "Penyakit jamur yang sering muncul pada tomat di greenhouse dengan kelembapan tinggi.",
        "symptoms": "Bercak kuning pucat di atas daun dan lapisan beludru zaitun di bawah daun, daun menggulung dan gugur.",
        "causes": "Jamur Passalora fulva (Cladosporium fulvum) yang berkembang pada kelembapan di atas 85%.",
        "prevention": "Tingkatkan ventilasi, kurangi kelembapan, atur jarak tanam, dan gunakan varietas tahan.",
        "treatment": "Fungisida berbahan aktif klorotalonil atau tembaga; pangkas daun bawah yang bergejala.",
        "plant": {
          "id": "plant-tomat",
          "slug": "tomat",
          "nameId": "Tomat",
          "nameEn": "Tomato"
        }
      },
      {
        "id": "disease-32",
        "classIndex": 32,
        "className": "Tomato___Septoria_leaf_spot",
        "nameId": "Bercak Daun Septoria Tomat",
        "isHealthy": false,
        "severity": "MEDIUM",
        "description": "Penyakit jamur yang menimbulkan banyak bercak kecil pada daun tomat dan menyebabkan defoliasi.",
        "symptoms": "Bercak kecil bulat dengan pusat kelabu dan tepi gelap, titik-titik hitam (piknidia) di tengah bercak.",
        "causes": "Jamur Septoria lycopersici yang bertahan pada sisa tanaman dan gulma inang.",
        "prevention": "Mulsa, rotasi tanaman, sanitasi sisa tanaman, dan hindari membasahi daun.",
        "treatment": "Fungisida klorotalonil atau tembaga, ulangi sesuai label; pangkas daun bawah yang terinfeksi.",
        "plant": {
          "id": "plant-tomat",
          "slug": "tomat",
          "nameId": "Tomat",
          "nameEn": "Tomato"
        }
      },
      {
        "id": "disease-33",
        "classIndex": 33,
        "className": "Tomato___Spider_mites Two-spotted_spider_mite",
        "nameId": "Tungau Laba-laba Tomat (Spider Mites)",
        "isHealthy": false,
        "severity": "MEDIUM",
        "description": "Serangan hama tungau yang menghisap cairan daun dan membuat daun berbintik serta berjaring halus.",
        "symptoms": "Bintik kuning halus pada daun, permukaan bawah berjaring tipis, daun mengering dan rontok saat parah.",
        "causes": "Tungau Tetranychus urticae yang cepat berkembang pada cuaca panas dan kering.",
        "prevention": "Jaga kelembapan, hindari stres air, tanam tanaman penarik musuh alami, dan periksa bawah daun berkala.",
        "treatment": "Semprot sabun insektisida atau minyak nimba; untuk serangan berat gunakan akarisida sesuai dosis dan rotasi bahan aktif.",
        "plant": {
          "id": "plant-tomat",
          "slug": "tomat",
          "nameId": "Tomat",
          "nameEn": "Tomato"
        }
      },
      {
        "id": "disease-34",
        "classIndex": 34,
        "className": "Tomato___Target_Spot",
        "nameId": "Bercak Target Tomat (Target Spot)",
        "isHealthy": false,
        "severity": "MEDIUM",
        "description": "Penyakit jamur yang menimbulkan bercak bercincin pada daun dan buah tomat.",
        "symptoms": "Bercak cokelat dengan pola cincin konsentris, sering di daun tengah, buah dapat berbintik cekung.",
        "causes": "Jamur Corynespora cassiicola yang menyebar pada kelembapan tinggi dan sirkulasi buruk.",
        "prevention": "Perbaiki ventilasi, hindari kepadatan tanam, rotasi tanaman, dan sanitasi sisa tanaman.",
        "treatment": "Fungisida difenokonazol atau azoksistrobin dapat menekan penyebaran; buang bagian bergejala.",
        "plant": {
          "id": "plant-tomat",
          "slug": "tomat",
          "nameId": "Tomat",
          "nameEn": "Tomato"
        }
      },
      {
        "id": "disease-35",
        "classIndex": 35,
        "className": "Tomato___Tomato_Yellow_Leaf_Curl_Virus",
        "nameId": "Virus Keriting Kuning Daun Tomat (TYLCV)",
        "isHealthy": false,
        "severity": "HIGH",
        "description": "Penyakit virus yang membuat daun tomat mengeriting dan tanaman kerdil sehingga panen hilang.",
        "symptoms": "Daun kecil menggulung ke atas, menguning di tepi, tanaman kerdil, bunga gugur dan buah tidak terbentuk.",
        "causes": "Tomato yellow leaf curl virus yang ditularkan kutu kebul (Bemisia tabaci) dan benih/bibit terinfeksi.",
        "prevention": "Gunakan varietas tahan, pasang mulsa plastik perak, kelambu, dan kendalikan kutu kebul sejak awal.",
        "treatment": "Tidak ada obat kuratif; cabut tanaman bergejala dan kendalikan vektor dengan insektisida selektif.",
        "plant": {
          "id": "plant-tomat",
          "slug": "tomat",
          "nameId": "Tomat",
          "nameEn": "Tomato"
        }
      },
      {
        "id": "disease-36",
        "classIndex": 36,
        "className": "Tomato___Tomato_mosaic_virus",
        "nameId": "Virus Mosaik Tomat (Tomato Mosaic Virus)",
        "isHealthy": false,
        "severity": "HIGH",
        "description": "Penyakit virus yang menimbulkan pola mosaik pada daun dan menurunkan produksi buah.",
        "symptoms": "Daun belang hijau muda-tua (mosaik), mengeriting, tanaman kerdil, buah matang tidak merata.",
        "causes": "Tomato mosaic virus yang sangat stabil, menular lewat benih, tangan, alat, dan sisa tanaman.",
        "prevention": "Gunakan benih bebas virus, cuci tangan dan alat dengan desinfektan, hindari merokok dekat tanaman.",
        "treatment": "Tidak ada pengobatan; cabut dan musnahkan tanaman terinfeksi agar tidak menular ke tanaman lain.",
        "plant": {
          "id": "plant-tomat",
          "slug": "tomat",
          "nameId": "Tomat",
          "nameEn": "Tomato"
        }
      },
      {
        "id": "disease-37",
        "classIndex": 37,
        "className": "Tomato___healthy",
        "nameId": "Tomat Sehat",
        "isHealthy": true,
        "severity": "LOW",
        "description": "Daun tomat terdeteksi sehat tanpa gejala penyakit yang terlihat.",
        "symptoms": "Daun tampak hijau merata, tidak ada bercak, klorosis, atau tepi daun yang mengering.",
        "causes": "Tidak ada patogen aktif. Kondisi ini adalah daun sehat pada tanaman yang dirawat dengan baik.",
        "prevention": "Lanjutkan penyiraman teratur, pemupukan berimbang, dan pemeriksaan daun berkala agar gejala dini cepat ditemukan.",
        "treatment": "Tidak diperlukan pengobatan. Cukup pertahankan perawatan rutin dan kebersihan area tanam.",
        "plant": {
          "id": "plant-tomat",
          "slug": "tomat",
          "nameId": "Tomat",
          "nameEn": "Tomato"
        }
      }
    ]
  }
] as PlantDetail[]
