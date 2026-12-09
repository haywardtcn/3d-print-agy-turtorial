export type Lang = 'zh' | 'en';

export interface SectionMeta {
  id: string;
  num: string;
  railTitle: string;
}

export interface SliceParamCopy {
  id: string;
  label: string;
  target: number;
  decimals: number;
  unit: string;
  note: string;
}

export interface SiteCopy {
  nav: SectionMeta[];
  preloaderStatus: {
    printing: string;
    accelerating: string;
    complete: string;
  };
  hero: {
    caption: string;
    scrollCue: string;
  };
  slicing: {
    heading: string;
    params: SliceParamCopy[];
  };
  sanding: {
    heading: string;
    processLabel: string;
    processValue: string;
    roughnessLabel: string;
    toleranceLabel: string;
    toleranceValue: string;
    toolPassLabel: string;
  };
  assembled: {
    heading: string;
    hint: string;
    scramble: string;
    reset: string;
  };
  contact: {
    heading: string;
    commissionLine: string;
    email: string;
    copyBtn: string;
    copiedBtn: string;
    studioSpec: string;
  };
}

export const COPY: Record<Lang, SiteCopy> = {
  zh: {
    nav: [
      { id: 'section-01', num: '01', railTitle: '準備模型' },
      { id: 'section-02', num: '02', railTitle: '切片設定' },
      { id: 'section-03', num: '03', railTitle: '手工打磨' },
      { id: 'section-04', num: '04', railTitle: '成品組裝' },
      { id: 'section-05', num: '05', railTitle: '聯絡我們' },
    ],
    preloaderStatus: {
      printing: '絲材進給與首層校準中',
      accelerating: '資源就緒 — 加速完成列印',
      complete: '列印完成',
    },
    hero: {
      caption: '專注客製化小型精密 3D 物件 — 逐層構築・職人手修',
      scrollCue: '向下滾動',
    },
    slicing: {
      heading: 'SLICING',
      params: [
        { id: 'layer', label: '層高精細度', target: 80, decimals: 0, unit: 'µm', note: '精密微層積' },
        { id: 'walls', label: '外壁迴圈數', target: 4, decimals: 0, unit: 'LOOPS', note: '1.60 mm 結構壁' },
        { id: 'infill', label: '螺旋填充率', target: 35, decimals: 0, unit: '%', note: 'Gyroid 均勻配重' },
        { id: 'temp', label: '噴嘴恆溫值', target: 215, decimals: 0, unit: '°C', note: '啞光工程級線材' },
        { id: 'parts', label: '獨立拆件數', target: 27, decimals: 0, unit: 'PCS', note: '軸芯・角塊・邊塊・蓋' },
      ],
    },
    sanding: {
      heading: 'REFINING',
      processLabel: '職人手工工序',
      processValue: '細目砂紙塊與修邊銼刀 (#400 → #1200 → #2500)',
      roughnessLabel: '表面粗糙度 Ra',
      toleranceLabel: '配合間隙公差',
      toleranceValue: '± 25 µm',
      toolPassLabel: '外表面法線貼合精磨',
    },
    assembled: {
      heading: 'ASSEMBLED',
      hint: '按住方塊表面上下左右扭轉單層 · 拖曳空白處旋轉視角',
      scramble: '隨機打亂',
      reset: '還原方塊',
    },
    contact: {
      heading: 'CONTACT US',
      commissionLine: '小型客製化 3D 產品設計、結構拆件與手工精修委託',
      email: 'studio@strata-craft.hk',
      copyBtn: '複製電郵',
      copiedBtn: '已複製',
      studioSpec: 'STRATA BESPOKE 3D STUDIO · PRECISION SMALL OBJECTS',
    },
  },
  en: {
    nav: [
      { id: 'section-01', num: '01', railTitle: 'MODEL PREP' },
      { id: 'section-02', num: '02', railTitle: 'SLICING' },
      { id: 'section-03', num: '03', railTitle: 'HAND SANDING' },
      { id: 'section-04', num: '04', railTitle: 'ASSEMBLED' },
      { id: 'section-05', num: '05', railTitle: 'CONTACT US' },
    ],
    preloaderStatus: {
      printing: 'FEEDING FILAMENT & CALIBRATING FIRST LAYER',
      accelerating: 'ASSETS READY — ACCELERATING FINAL PASS',
      complete: 'BUILD COMPLETE',
    },
    hero: {
      caption: 'BESPOKE SMALL-OBJECT 3D PRINTING STUDIO — LAYERED & HAND-FINISHED',
      scrollCue: 'SCROLL',
    },
    slicing: {
      heading: 'SLICING',
      params: [
        { id: 'layer', label: 'Layer Height', target: 80, decimals: 0, unit: 'µm', note: 'Micro-layer step' },
        { id: 'walls', label: 'Perimeter Loops', target: 4, decimals: 0, unit: 'LOOPS', note: '1.60 mm shell' },
        { id: 'infill', label: 'Gyroid Infill', target: 35, decimals: 0, unit: '%', note: 'Balanced inertia' },
        { id: 'temp', label: 'Nozzle Temp', target: 215, decimals: 0, unit: '°C', note: 'Matte polymer' },
        { id: 'parts', label: 'Exploded Parts', target: 27, decimals: 0, unit: 'PCS', note: 'Core, corners, edges' },
      ],
    },
    sanding: {
      heading: 'REFINING',
      processLabel: 'Artisan Process',
      processValue: 'Sanding Block & Needle File (#400 → #1200 → #2500)',
      roughnessLabel: 'Surface Roughness Ra',
      toleranceLabel: 'Fit Tolerance',
      toleranceValue: '± 25 µm',
      toolPassLabel: 'Surface-normal tangential passes',
    },
    assembled: {
      heading: 'ASSEMBLED',
      hint: 'DRAG CUBE FACES TO TWIST LAYERS · DRAG EMPTY SPACE TO ORBIT',
      scramble: 'SCRAMBLE',
      reset: 'RESET',
    },
    contact: {
      heading: 'CONTACT US',
      commissionLine: 'Bespoke small-batch 3D product engineering, slicing & hand finishing',
      email: 'studio@strata-craft.hk',
      copyBtn: 'COPY EMAIL',
      copiedBtn: 'COPIED',
      studioSpec: 'STRATA BESPOKE 3D STUDIO · PRECISION SMALL OBJECTS',
    },
  },
};
