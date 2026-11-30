/**
 * Katalog tarif destinasi.
 *
 * Data destinasi tetap berada di frontend (js/data.js). Salinan ringkas ini
 * hanya dipakai server untuk memvalidasi destinasi dan menghitung ulang tarif,
 * sehingga nominal dari client tidak pernah dipercaya.
 */
const DESTINATIONS = [
  {
    id: 'pantai-tanjung-bayur',
    slug: 'pantai-tanjung-bayur',
    name: 'Pantai Tanjung Bayur',
    category: 'Pantai',
    priceWeekday: 15000,
    priceWeekend: 15000,
    priceChild: 8000,
    bookingMode: 'simulation',
    addons: [
      { id: 'gazebo', label: 'Sewa Gazebo Tepi Pantai', price: 50000 },
      { id: 'tikar', label: 'Tikar & Peralatan Piknik', price: 20000 },
    ],
  },
  {
    id: 'pantai-mangrove-pendopo',
    slug: 'pantai-mangrove-pendopo',
    name: 'Pantai Mangrove Pendopo',
    category: 'Ekowisata',
    priceWeekday: 20000,
    priceWeekend: 20000,
    priceChild: 10000,
    bookingMode: 'simulation',
    addons: [
      { id: 'bibit', label: 'Paket Edukasi Bibit Mangrove', price: 25000 },
      { id: 'gazebo', label: 'Sewa Pendopo Istirahat', price: 50000 },
    ],
  },
  {
    id: 'pasar-tumpah-pringgondani',
    slug: 'pasar-tumpah-pringgondani',
    name: 'Pasar Tumpah Pringgondani',
    category: 'Pasar Wisata',
    priceWeekday: 0,
    priceWeekend: 0,
    priceChild: 0,
    bookingMode: 'info-simulation',
    addons: [
      { id: 'kupon-kayu', label: 'Estimasi Penukaran Uang Kayu Kuliner', price: 25000 },
    ],
  },
  {
    id: 'kolam-renang-teritip',
    slug: 'kolam-renang-teritip',
    name: 'Kolam Renang Teritip',
    category: 'Rekreasi Air',
    priceWeekday: 25000,
    priceWeekend: 35000,
    priceChild: 15000,
    bookingMode: 'simulation',
    addons: [
      { id: 'pelampung', label: 'Sewa Pelampung Anak/Dewasa', price: 10000 },
      { id: 'gazebo', label: 'Sewa Gazebo Tepi Kolam', price: 50000 },
    ],
  },
  {
    id: 'pemancingan-pondok-nipah',
    slug: 'pemancingan-pondok-nipah',
    name: 'Pemancingan Pondok Nipah',
    category: 'Pemancingan',
    priceWeekday: 10000,
    priceWeekend: 10000,
    priceChild: 5000,
    bookingMode: 'simulation',
    addons: [
      { id: 'alat-pancing', label: 'Sewa Alat Pancing & Umpan', price: 35000 },
      { id: 'gazebo-besar', label: 'Sewa Gazebo Besar Keluarga', price: 50000 },
    ],
  },
  {
    id: 'penangkaran-buaya-teritip',
    slug: 'penangkaran-buaya-teritip',
    name: 'Penangkaran Buaya Teritip',
    category: 'Konservasi & Satwa',
    priceWeekday: 25000,
    priceWeekend: 30000,
    priceChild: 15000,
    bookingMode: 'simulation',
    addons: [
      { id: 'pakan', label: 'Paket Pakan Atraksi Buaya', price: 20000 },
      { id: 'panduan', label: 'Tur Edukasi Konservasi Kelompok', price: 45000 },
    ],
  },
  {
    id: 'pantai-madani-teritip',
    slug: 'pantai-madani-teritip',
    name: 'Pantai Madani Teritip',
    category: 'Pantai',
    priceWeekday: 0,
    priceWeekend: 0,
    priceChild: 0,
    bookingMode: 'info-simulation',
    addons: [],
  },
  {
    id: 'tambak-soka-teritip',
    slug: 'tambak-soka-teritip',
    name: 'Tambak Soka Teritip',
    category: 'Wisata Edukasi',
    priceWeekday: 0,
    priceWeekend: 0,
    priceChild: 0,
    bookingMode: 'info-simulation',
    addons: [
      {
        id: 'tur-soka',
        label: 'Paket Pendampingan Edukasi Tambak (Simulasi)',
        price: 30000,
      },
    ],
  },
  {
    id: 'sentra-industri-kecil-teritip',
    slug: 'sentra-industri-kecil-teritip',
    name: 'Sentra Industri Kecil Teritip',
    category: 'Wisata Belanja',
    priceWeekday: 0,
    priceWeekend: 0,
    priceChild: 0,
    bookingMode: 'info-simulation',
    addons: [
      {
        id: 'paket-oleholeh',
        label: 'Estimasi Paket Oleh-oleh UMKM Teritip (Simulasi)',
        price: 50000,
      },
    ],
  },
];

const byId = new Map(DESTINATIONS.map((item) => [item.id, item]));

function getDestination(id) {
  return byId.get(id) || null;
}

module.exports = { DESTINATIONS, getDestination };
