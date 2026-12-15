import {
  addDoc,
  collection,
  getDocs,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore';
import { db } from './firebase';

const COLLECTION_NAME = 'flood_reports';

export const WATER_LEVELS = ['semata_kaki', 'selutut', 'tidak_bisa_lewat'];

/**
 * Mengambil seluruh laporan banjir dari koleksi flood_reports,
 * diurutkan berdasarkan createdAt terbaru (descending).
 */
export async function fetchReports() {
  const reportsRef = collection(db, COLLECTION_NAME);
  const q = query(reportsRef, orderBy('createdAt', 'desc'));
  const snapshot = await getDocs(q);

  return snapshot.docs.map((doc) => ({
    id: doc.id,
    ...doc.data(),
  }));
}

/**
 * Menambahkan laporan banjir baru ke koleksi flood_reports.
 * @param {Object} data
 * @param {string} data.locationName
 * @param {'semata_kaki' | 'selutut' | 'tidak_bisa_lewat'} data.waterLevel
 * @param {string} data.description
 * @param {number} data.lat
 * @param {number} data.lng
 * @param {string} [data.imageUrl]
 * @param {string} [data.timestampText]
 */
export async function createReport(data) {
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
    createdAt: serverTimestamp(),
  };

  const reportsRef = collection(db, COLLECTION_NAME);
  const docRef = await addDoc(reportsRef, payload);

  return {
    id: docRef.id,
    ...payload,
  };
}
