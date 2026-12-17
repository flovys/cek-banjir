export const WATER_LEVEL_META = {
  semata_kaki: {
    label: 'Semata Kaki',
    pinColor: '#469A72',
    dotClass: 'bg-[#469A72]',
    badgeClass: 'bg-[#469A72]/15 text-[#22583F] border-[#469A72]/40',
  },
  selutut: {
    label: 'Selutut',
    pinColor: '#D4873E',
    dotClass: 'bg-[#D4873E]',
    badgeClass: 'bg-[#D4873E]/20 text-[#734214] border-[#D4873E]/45',
  },
  tidak_bisa_lewat: {
    label: 'Tidak Bisa Lewat',
    pinColor: '#C24E4A',
    dotClass: 'bg-[#C24E4A]',
    badgeClass: 'bg-[#C24E4A]/18 text-[#7B2825] border-[#C24E4A]/45',
  },
};

export const WATER_LEVEL_FILTERS = [
  {
    value: 'all',
    label: 'Semua',
    dotClass: null,
  },
  {
    value: 'semata_kaki',
    label: WATER_LEVEL_META.semata_kaki.label,
    dotClass: WATER_LEVEL_META.semata_kaki.dotClass,
  },
  {
    value: 'selutut',
    label: WATER_LEVEL_META.selutut.label,
    dotClass: WATER_LEVEL_META.selutut.dotClass,
  },
  {
    value: 'tidak_bisa_lewat',
    label: WATER_LEVEL_META.tidak_bisa_lewat.label,
    dotClass: WATER_LEVEL_META.tidak_bisa_lewat.dotClass,
  },
];

export function getWaterLevelMeta(waterLevel) {
  return (
    WATER_LEVEL_META[waterLevel] ?? {
      label: waterLevel || 'Tidak Diketahui',
      pinColor: '#6D89A6',
      dotClass: 'bg-[#6D89A6]',
      badgeClass: 'bg-[#AFC3D4]/40 text-[#263C59] border-[#6D89A6]/40',
    }
  );
}
