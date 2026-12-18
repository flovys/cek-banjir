import {
  Timestamp,
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
} from 'firebase/firestore';
import { REPORT_TTL_MS, isReportExpired } from '../utils/reportHelpers';
import { db } from './firebase';

const COLLECTION_NAME = 'flood_reports';

export const WATER_LEVELS = ['semata_kaki', 'selutut', 'tidak_bisa_lewat'];

/**
 * Menghapus laporan kedaluwarsa (> 5 jam) dari Firestore secara paralel
 * dan mengembalikan daftar laporan aktif serta daftar ID yang terhapus.
 */
export async function purgeExpiredReports(reportsList = [], nowMs = Date.now()) {
  const activeReports = [];
  const expiredReports = [];

  for (const report of reportsList) {
    if (isReportExpired(report, nowMs)) {
      expiredReports.push(report);
    } else {
      activeReports.push(report);
    }
  }

  if (expiredReports.length > 0) {
    await Promise.allSettled(
      expiredReports
        .filter((item) => Boolean(item?.id))
        .map((item) => deleteDoc(doc(db, COLLECTION_NAME, item.id)))
    );
  }

  return {
    activeReports,
    expiredIds: expiredReports.map((item) => item.id).filter(Boolean),
  };
}

/**
 * Mengambil seluruh laporan banjir aktif dari koleksi flood_reports,
 * otomatis menghapus laporan yang berusia >= 5 jam, dan mengurutkan terbaru.
 */
export async function fetchReports() {
  const reportsRef = collection(db, COLLECTION_NAME);
  const q = query(reportsRef, orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);

  const allReports = snapshot.docs.map((docSnap) => ({
    id: docSnap.id,
    ...docSnap.data(),
  }));

  const { activeReports } = await purgeExpiredReports(allReports);
  return activeReports;
}

/**
 * Menambahkan laporan banjir baru ke koleksi flood_reports dengan masa aktif 5 jam.
 * @param {Object} data
 * @param {string} data.locationName
 * @param {'semata_kaki' | 'selutut' | 'tidak_bisa_lewat'} data.waterLevel
 * @param {string} data.description
 * @param {number} data.lat
 * @param {number} data.lng
 * @param {string} [data.imageUrl]
 * @param {string} [data.timestampText]
 * @param {Object} user
 */
export async function createReport(data, user) {
  if (!user?.uid) {
    throw new Error(
      'Anda harus login dengan Google terlebih dahulu untuk mengirim laporan.'
    );
  }

  if (!WATER_LEVELS.includes(data.waterLevel)) {
    throw new Error(
      `Invalid waterLevel "${data.waterLevel}". Expected one of: ${WATER_LEVELS.join(', ')}`
    );
  }

  const expiresAt = Timestamp.fromMillis(Date.now() + REPORT_TTL_MS);

  const payload = {
    locationName: data.locationName,
    waterLevel: data.waterLevel,
    description: data.description ?? '',
    lat: Number(data.lat),
    lng: Number(data.lng),
    imageUrl: data.imageUrl ?? '',
    timestampText: data.timestampText ?? '',
    userId: user.uid,
    userName: user.displayName || 'Warga',
    userEmail: user.email || '',
    createdAt: serverTimestamp(),
    expiresAt,
  };

  const reportsRef = collection(db, COLLECTION_NAME);
  const docRef = await addDoc(reportsRef, payload);

  return {
    id: docRef.id,
    ...payload,
  };
}

/**
 * Memperbarui laporan banjir yang sudah ada berdasarkan ID dokumen Firestore.
 */
export async function updateReport(id, data) {
  if (!id) {
    throw new Error('ID laporan tidak valid untuk diperbarui.');
  }

  if (!WATER_LEVELS.includes(data.waterLevel)) {
    throw new Error(
      `Invalid waterLevel "${data.waterLevel}". Expected one of: ${WATER_LEVELS.join(', ')}`
    );
  }

  const payload = {
    locationName: data.locationName,
    waterLevel: data.waterLevel,
    description: data.description ?? '',
    lat: Number(data.lat),
    lng: Number(data.lng),
    imageUrl: data.imageUrl ?? '',
    timestampText: data.timestampText ?? '',
    updatedAt: serverTimestamp(),
  };

  const reportRef = doc(db, COLLECTION_NAME, id);
  await updateDoc(reportRef, payload);

  return {
    id,
    ...payload,
  };
}

/**
 * Menghapus laporan banjir berdasarkan ID dokumen Firestore.
 */
export async function deleteReport(id) {
  if (!id) {
    throw new Error('ID laporan tidak valid untuk dihapus.');
  }

  const reportRef = doc(db, COLLECTION_NAME, id);
  await deleteDoc(reportRef);
  return id;
}
