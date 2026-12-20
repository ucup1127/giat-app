import {
  ActivityCategory,
  ActivityStatus,
  Locale,
  ParticipantStatus,
  PaymentStatus,
  PrismaClient,
  Role,
} from "@prisma/client";
import bcrypt from "bcryptjs";

const prisma = new PrismaClient();

async function main() {
  console.log("Seeding Giat database with high-energy community events...");

  const passwordHash = await bcrypt.hash("giat12345", 12);

  const bima = await prisma.user.upsert({
    where: { email: "bima@giat.app" },
    update: {},
    create: {
      name: "Bima Pratama",
      email: "bima@giat.app",
      phone: "081234567890",
      passwordHash,
      locale: Locale.id,
      role: Role.ADMIN,
      avatarUrl: null,
    },
  });

  const nadia = await prisma.user.upsert({
    where: { email: "nadia@giat.app" },
    update: {},
    create: {
      name: "Nadia Kartika",
      email: "nadia@giat.app",
      phone: "081298765432",
      passwordHash,
      locale: Locale.id,
      role: Role.USER,
      avatarUrl: null,
    },
  });

  const raka = await prisma.user.upsert({
    where: { email: "raka@giat.app" },
    update: {},
    create: {
      name: "Raka Wijaya",
      email: "raka@giat.app",
      phone: "081355501928",
      passwordHash,
      locale: Locale.en,
      role: Role.USER,
      avatarUrl: null,
    },
  });

  const seedSlugs = [
    "trip-santai-gunung-prau",
    "futsal-selasa-malam-gor",
    "touring-akhir-pekan-baturraden",
    "syuting-mv-indie-band-lokal",
    // clean older seed slugs if present
    "open-trip-dieng-2h1m",
    "futsal-malam-senayan",
    "syuting-film-pendek-senja",
  ];

  await prisma.activity.deleteMany({
    where: { slug: { in: seedSlugs } },
  });

  const now = new Date();
  const daysFromNow = (days: number, hour: number, minute = 0) => {
    const d = new Date(now);
    d.setDate(d.getDate() + days);
    d.setHours(hour, minute, 0, 0);
    return d;
  };

  // 1. Trip Santai Gunung Prau 🏕️
  await prisma.activity.create({
    data: {
      slug: "trip-santai-gunung-prau",
      hostId: bima.id,
      title: "Trip Santai Gunung Prau 🏕️",
      category: ActivityCategory.TRIP,
      description:
        "Kabur bentar dari deadline buat ngejar golden sunrise Prau 2.590 mdpl! Tempo santai ramah pemula, camp bareng di sabana, masak mie instan rame-rame sambil gitaran. Pulang bawa foto kece & teman baru, bukan drama uang kas!",
      location: "Basecamp Patak Banteng, Dieng (Tikum Jakarta: St. Gambir)",
      eventDate: daysFromNow(12, 20, 30),
      maxQuota: 15,
      feePerPerson: 285000,
      status: ActivityStatus.OPEN,
      paymentInfoJson: {
        bankName: "BCA",
        accountNumber: "5480192831",
        accountHolder: "Bima Pratama",
        qrisNote: "QRIS a.n. GIAT Kolektif — transfer pas biar gampang ACC!",
        instructions:
          "DP minimal Rp 150.000 buat ngunci kursi mobil. Pelunasan H-3. Tulis namamu di berita transfer ya!",
      },
      participants: {
        create: [
          {
            userId: bima.id,
            name: "Bima Pratama",
            contact: "081234567890",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 285000,
            assignedTask: "Sewa mobil bak & koordinasi basecamp",
          },
          {
            userId: nadia.id,
            name: "Nadia Kartika",
            contact: "081298765432",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 285000,
            assignedTask: "Belanja mie, beras & kopi susu",
          },
          {
            name: "Dimas Arya",
            contact: "081211122233",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 285000,
            assignedTask: "Bawa Tenda Kapasitas 4",
          },
          {
            name: "Rizky Ramadhan",
            contact: "085644455566",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.DP,
            amountPaid: 150000,
            assignedTask: "Bawa headlamp cadangan & powerbank",
          },
          {
            name: "Agung Nugroho",
            contact: "087899900011",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.UNPAID,
            amountPaid: 0,
            assignedTask: null,
          },
          {
            name: "Salsa Putri",
            contact: "081977788899",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 285000,
            assignedTask: "Kotak P3K & minyak kayu putih",
          },
          {
            name: "Tania Maharani",
            contact: "082133344455",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.DP,
            amountPaid: 150000,
            assignedTask: null,
          },
          {
            name: "Fajar Kurniawan",
            contact: "085266677788",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 285000,
            assignedTask: null,
          },
          {
            name: "Aldi Mahendra",
            contact: "085312341234",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 285000,
            assignedTask: null,
          },
          {
            userId: raka.id,
            name: "Raka Wijaya",
            contact: "081355501928",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 285000,
            assignedTask: null,
          },
          {
            name: "Dina Larasati",
            contact: "081244445555",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.DP,
            amountPaid: 150000,
            assignedTask: null,
          },
          {
            name: "Bagas Kara",
            contact: "081366667777",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.UNPAID,
            amountPaid: 0,
            assignedTask: null,
          },
        ],
      },
      taskItems: {
        create: [
          {
            title: "Bawa Tenda Kapasitas 4",
            assigneeName: "Dimas Arya",
            isCompleted: true,
          },
          {
            title: "Belanja logistik mie, beras & kopi",
            assigneeName: "Nadia Kartika",
            isCompleted: true,
          },
          {
            title: "Kotak P3K & obat mabuk perjalanan",
            assigneeName: "Salsa Putri",
            isCompleted: false,
          },
          {
            title: "Bawa Kompor & Gas Hi-Cook (2 kaleng)",
            assigneeName: null,
            isCompleted: false,
          },
          {
            title: "Nesting set & gelas lipat ramean",
            assigneeName: null,
            isCompleted: false,
          },
          {
            title: "Trash bag ukuran besar (zero waste!)",
            assigneeName: null,
            isCompleted: false,
          },
        ],
      },
      expenses: {
        create: [
          {
            title: "Sewa mobil bak & bensin basecamp",
            amount: 400000,
            paidBy: "Bima Pratama",
            receiptUrl: null,
          },
          {
            title: "Beli logistik mie, beras & kopi",
            amount: 150000,
            paidBy: "Nadia Kartika",
            receiptUrl: null,
          },
          {
            title: "Tiket masuk TN & simaksi awal",
            amount: 120000,
            paidBy: "Bima Pratama",
            receiptUrl: null,
          },
        ],
      },
      messages: {
        create: [
          {
            userId: bima.id,
            senderName: "Bima Pratama",
            isHost: true,
            content:
              "Halo semua! Titik kumpul Jakarta tetap di Stasiun Gambir Gate Timur jam 20.30 ya, jangan telat biar gak kejebak macet.",
          },
          {
            senderName: "Dimas Arya",
            isHost: false,
            content: "Siap mas, tenda kapasitas 4 udah aman di rumah. Nanti aku bawa langsung.",
          },
          {
            senderName: "Rizky Ramadhan",
            isHost: false,
            content: "Yang belum kebagian kompor & gas bisa ambil di tab Logistik ya!",
          },
        ],
      },
    },
  });

  // 2. Futsal Selasa Malam GOR ⚽ (FULL with waitlist)
  await prisma.activity.create({
    data: {
      slug: "futsal-selasa-malam-gor",
      hostId: raka.id,
      title: "Futsal Selasa Malam GOR ⚽",
      category: ActivityCategory.SPORTS,
      description:
        "Keringetan bareng abis kerja! Sistem 3 tim rotasi tiap 10 menit biar semua kebagian main, gak ada yang ngos-ngosan sendirian. Level santai — yang penting bawa sepatu indoor & jangan lupa bawa minum sendiri biar gak rebutan!",
      location: "GOR Senayan Arena, Lapangan B (Sintetis)",
      eventDate: daysFromNow(2, 19, 30),
      maxQuota: 10,
      feePerPerson: 45000,
      status: ActivityStatus.FULL,
      paymentInfoJson: {
        bankName: "Mandiri",
        accountNumber: "1240008819204",
        accountHolder: "Raka Wijaya",
        qrisNote: "Bisa juga GoPay / DANA ke 081355501928 — langsung ketok palu!",
        instructions:
          "Transfer pas Rp 45.000. Slot dilempar ke waitlist H-4 jam kalau belum ada kabar ya bro!",
      },
      participants: {
        create: [
          {
            userId: raka.id,
            name: "Raka Wijaya",
            contact: "081355501928",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 45000,
            assignedTask: "Booking GOR & bola cadangan",
          },
          {
            userId: bima.id,
            name: "Bima Pratama",
            contact: "081234567890",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 45000,
          },
          {
            name: "Arif Santoso",
            contact: "081122334455",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 45000,
            assignedTask: "Bawa rompi 2 warna",
          },
          {
            name: "Candra Wijaksono",
            contact: "081344556677",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.DP,
            amountPaid: 25000,
          },
          {
            name: "Dimas Saputra",
            contact: "081455667788",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 45000,
          },
          {
            name: "Eko Prasetyo",
            contact: "081566778899",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 45000,
          },
          {
            name: "Hendra Gunawan",
            contact: "081677889900",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 45000,
          },
          {
            name: "Iqbal Maulana",
            contact: "081788990011",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.UNPAID,
            amountPaid: 0,
          },
          {
            name: "Kevin Leo",
            contact: "081899001122",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 45000,
          },
          {
            name: "Yoga Pratama",
            contact: "082111223344",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 45000,
          },
          {
            name: "Lukman Hakim",
            contact: "081900112233",
            status: ParticipantStatus.WAITLIST,
            paymentStatus: PaymentStatus.UNPAID,
            amountPaid: 0,
          },
          {
            name: "Galih Perkasa",
            contact: "082200112233",
            status: ParticipantStatus.WAITLIST,
            paymentStatus: PaymentStatus.UNPAID,
            amountPaid: 0,
          },
        ],
      },
      taskItems: {
        create: [
          {
            title: "DP sewa lapangan GOR (2 jam)",
            assigneeName: "Raka Wijaya",
            isCompleted: true,
          },
          {
            title: "Bawa rompi tim 2 warna (10 pcs)",
            assigneeName: "Arif Santoso",
            isCompleted: true,
          },
          {
            title: "Bawa pompa bola & jarum pentil",
            assigneeName: null,
            isCompleted: false,
          },
          {
            title: "Es batu & spray dingin otot",
            assigneeName: null,
            isCompleted: false,
          },
        ],
      },
      expenses: {
        create: [
          {
            title: "Sewa Lapangan GOR 2 jam",
            amount: 380000,
            paidBy: "Raka Wijaya",
            receiptUrl: null,
          },
          {
            title: "Air mineral 1 dus & es batu",
            amount: 60000,
            paidBy: "Dimas Saputra",
            receiptUrl: null,
          },
        ],
      },
    },
  });

  // 3. Touring Akhir Pekan Baturraden 🏍️
  await prisma.activity.create({
    data: {
      slug: "touring-akhir-pekan-baturraden",
      hostId: bima.id,
      title: "Touring Akhir Pekan Baturraden 🏍️",
      category: ActivityCategory.TOURING,
      description:
        "Morning ride tipis-tipis naik ke sejuknya lereng Slamet! Formasi santai kecepatan aman, anti knalpot brong, wajib helm SNI & jaket riding. Stop ngopi di pinusan, makan mendoan hangat, balik sebelum sore.",
      location: "Alun-Alun Purwokerto (Parkir Timur)",
      eventDate: daysFromNow(6, 6, 30),
      maxQuota: 12,
      feePerPerson: 75000,
      status: ActivityStatus.OPEN,
      paymentInfoJson: {
        bankName: "SeaBank",
        accountNumber: "901283910211",
        accountHolder: "Bima Pratama",
        qrisNote: "Patungan buat ngopi, mendoan ramean & tiket lokawisata!",
        instructions: "Bensin isi masing-masing full tank sebelum kumpul ya.",
      },
      participants: {
        create: [
          {
            userId: bima.id,
            name: "Bima Pratama",
            contact: "081234567890",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 75000,
            assignedTask: "Road Captain & rute GPX",
          },
          {
            name: "Gilang Ramadhan",
            contact: "081911223344",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 75000,
            assignedTask: "Sweeper belakang + HT",
          },
          {
            name: "Danu Prasetyo",
            contact: "085711220099",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 75000,
          },
          {
            name: "Naufal Aziz",
            contact: "081277665544",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.DP,
            amountPaid: 40000,
          },
          {
            name: "Reno Mahendra",
            contact: "082144332211",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 75000,
          },
          {
            name: "Ilham Jaya",
            contact: "085611998877",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 75000,
          },
          {
            name: "Bayu Setiawan",
            contact: "087855667788",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 75000,
          },
          {
            name: "Fikri Hidayat",
            contact: "081388776655",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 75000,
          },
          {
            name: "Rizki Alfarizi",
            contact: "081522334499",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.UNPAID,
            amountPaid: 0,
          },
        ],
      },
      taskItems: {
        create: [
          {
            title: "Rute GPX & titik pom bensin aman",
            assigneeName: "Bima Pratama",
            isCompleted: true,
          },
          {
            title: "Bawa HT / intercom 2 unit buat sweeper",
            assigneeName: "Gilang Ramadhan",
            isCompleted: false,
          },
          {
            title: "Toolkit darurat & pompa ban portabel",
            assigneeName: null,
            isCompleted: false,
          },
          {
            title: "Reservasi meja panjang di kedai kopi pinus",
            assigneeName: null,
            isCompleted: false,
          },
        ],
      },
      expenses: {
        create: [
          {
            title: "DP Kopi & mendoan porsi ramean",
            amount: 220000,
            paidBy: "Bima Pratama",
            receiptUrl: null,
          },
        ],
      },
    },
  });

  // 4. Syuting MV Indie Band Lokal 🎬
  await prisma.activity.create({
    data: {
      slug: "syuting-mv-indie-band-lokal",
      hostId: nadia.id,
      title: "Syuting MV Indie Band Lokal 🎬",
      category: ActivityCategory.CREATIVE,
      description:
        "Bikin video klip one-take buat single perdana 'Hujan di Atas Seng'. Patungan murni buat konsumsi kru, properti lampu neon, dan sewa lensa anamorphic. Cocok buat kamu yang mau nambah portofolio film & kenalan sama skena musik lokal!",
      location: "Gudang Kopi Lama, Kemang Timur",
      eventDate: daysFromNow(9, 13, 0),
      maxQuota: 8,
      feePerPerson: 120000,
      status: ActivityStatus.OPEN,
      paymentInfoJson: {
        bankName: "BNI",
        accountNumber: "0881920334",
        accountHolder: "Nadia Kartika",
        qrisNote: "100% dana buat logistik set, makan kru & rental lensa!",
        instructions: "Call time jam 13.00 teng, dress code warna bumi / denim.",
      },
      participants: {
        create: [
          {
            userId: nadia.id,
            name: "Nadia Kartika",
            contact: "081298765432",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 120000,
            assignedTask: "Director & print shotlist",
          },
          {
            userId: bima.id,
            name: "Bima Pratama",
            contact: "081234567890",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 120000,
            assignedTask: "Behind the scenes (BTS)",
          },
          {
            name: "Reza Pahlevi",
            contact: "085822334455",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 120000,
            assignedTask: "DoP & lensa anamorphic",
          },
          {
            name: "Mila Puspita",
            contact: "085711223344",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.DP,
            amountPaid: 60000,
            assignedTask: "Konsumsi kru & snack malam",
          },
          {
            name: "Viko Ardiansyah",
            contact: "087744556677",
            status: ParticipantStatus.CONFIRMED,
            paymentStatus: PaymentStatus.PAID,
            amountPaid: 120000,
          },
        ],
      },
      taskItems: {
        create: [
          {
            title: "Booking sewa lensa anamorphic & tripod",
            assigneeName: "Reza Pahlevi",
            isCompleted: true,
          },
          {
            title: "Cetak shotlist & rundown (10 rangkap)",
            assigneeName: "Nadia Kartika",
            isCompleted: true,
          },
          {
            title: "Pesan makan malam kru & kopi galon",
            assigneeName: "Mila Puspita",
            isCompleted: false,
          },
          {
            title: "Bawa gaffer tape hitam & kabel roll 15m",
            assigneeName: null,
            isCompleted: false,
          },
          {
            title: "Properti lampu neon warm & smoke machine",
            assigneeName: null,
            isCompleted: false,
          },
        ],
      },
      expenses: {
        create: [
          {
            title: "DP sewa lensa anamorphic 1 hari",
            amount: 250000,
            paidBy: "Reza Pahlevi",
            receiptUrl: null,
          },
          {
            title: "Print shotlist, clapper & lakban",
            amount: 85000,
            paidBy: "Nadia Kartika",
            receiptUrl: null,
          },
        ],
      },
    },
  });

  console.log("Seed completed! 4 high-energy activities created.");
  console.log("Demo accounts (password: giat12345):");
  console.log("- bima@giat.app (ADMIN)");
  console.log("- nadia@giat.app (USER)");
  console.log("- raka@giat.app (USER)");
}

main()
  .catch((err) => {
    console.error("Seed error:", err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
