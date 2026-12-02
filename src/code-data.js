/**
 * GB 50009-2012 Load Code for the Design of Building Structures
 * Normative data tables transcribed directly from ref/GB50009-2012_建筑结构荷载规范.pdf
 */
(function (root) {
  'use strict';

  const HEIGHT_GRID = [
    5, 10, 15, 20, 30, 40, 50, 60, 70, 80, 90, 100,
    150, 200, 250, 300, 350, 400, 450, 500, 550
  ];

  // Table 8.2.1 Exposure factor for wind pressure μ_z
  const TABLE_8_2_1 = {
    A: [1.09, 1.28, 1.42, 1.52, 1.67, 1.79, 1.89, 1.97, 2.05, 2.12, 2.18, 2.23, 2.46, 2.64, 2.78, 2.91, 2.91, 2.91, 2.91, 2.91, 2.91],
    B: [1.00, 1.00, 1.13, 1.23, 1.39, 1.52, 1.62, 1.71, 1.79, 1.87, 1.93, 2.00, 2.25, 2.46, 2.63, 2.77, 2.91, 2.91, 2.91, 2.91, 2.91],
    C: [0.65, 0.65, 0.65, 0.74, 0.88, 1.00, 1.10, 1.20, 1.28, 1.36, 1.43, 1.50, 1.79, 2.03, 2.24, 2.43, 2.60, 2.76, 2.91, 2.91, 2.91],
    D: [0.51, 0.51, 0.51, 0.51, 0.51, 0.60, 0.69, 0.77, 0.84, 0.91, 0.98, 1.04, 1.33, 1.58, 1.81, 2.02, 2.22, 2.40, 2.58, 2.74, 2.91]
  };

  // Table 8.6.1 Gust factor β_gz for cladding/envelope structures
  const TABLE_8_6_1 = {
    A: [1.65, 1.60, 1.57, 1.55, 1.53, 1.51, 1.49, 1.48, 1.48, 1.47, 1.46, 1.46, 1.43, 1.42, 1.41, 1.40, 1.40, 1.40, 1.40, 1.40, 1.40],
    B: [1.70, 1.70, 1.66, 1.63, 1.59, 1.57, 1.55, 1.54, 1.52, 1.51, 1.50, 1.50, 1.47, 1.45, 1.43, 1.42, 1.41, 1.41, 1.41, 1.41, 1.41],
    C: [2.05, 2.05, 2.05, 1.99, 1.90, 1.85, 1.81, 1.78, 1.75, 1.73, 1.71, 1.69, 1.63, 1.59, 1.57, 1.54, 1.53, 1.51, 1.50, 1.50, 1.50],
    D: [2.40, 2.40, 2.40, 2.40, 2.40, 2.29, 2.20, 2.14, 2.09, 2.04, 2.01, 1.98, 1.87, 1.79, 1.74, 1.70, 1.67, 1.64, 1.62, 1.60, 1.59]
  };

  // Clauses 8.2.1, 8.4.3, 8.4.4, 8.4.5, Table 8.4.5-1, Appendix H.1.1
  const ROUGHNESS_META = {
    A: {
      code: 'A',
      nameZh: 'A类 · 近海海面/海岛/海岸/湖岸/沙漠',
      nameEn: 'Class A · Open sea, islands, coasts, deserts',
      shortZh: 'A类 · 开阔海面/海岸',
      shortEn: 'Class A · Coastal/Open',
      alpha: 0.12,
      I10: 0.12,
      kw: 1.28,
      Hmax: 300,
      zMin: 5,
      highrise: { k: 0.944, a1: 0.155 },
      tall: { k: 1.276, a1: 0.186 }
    },
    B: {
      code: 'B',
      nameZh: 'B类 · 田野/乡村/丛林/丘陵/稀疏乡镇',
      nameEn: 'Class B · Open country, hills, sparse towns',
      shortZh: 'B类 · 田野/丘陵',
      shortEn: 'Class B · Rural/Hills',
      alpha: 0.15,
      I10: 0.14,
      kw: 1.00,
      Hmax: 350,
      zMin: 10,
      highrise: { k: 0.670, a1: 0.187 },
      tall: { k: 0.910, a1: 0.218 }
    },
    C: {
      code: 'C',
      nameZh: 'C类 · 有密集建筑群的城市市区',
      nameEn: 'Class C · Urban area with dense buildings',
      shortZh: 'C类 · 城市市区',
      shortEn: 'Class C · Urban',
      alpha: 0.22,
      I10: 0.23,
      kw: 0.54,
      Hmax: 450,
      zMin: 15,
      highrise: { k: 0.295, a1: 0.261 },
      tall: { k: 0.404, a1: 0.292 }
    },
    D: {
      code: 'D',
      nameZh: 'D类 · 有密集建筑群且房屋较高的城市市区',
      nameEn: 'Class D · Dense high-rise city center',
      shortZh: 'D类 · 密集高层市区',
      shortEn: 'Class D · High-rise CBD',
      alpha: 0.30,
      I10: 0.39,
      kw: 0.26,
      Hmax: 550,
      zMin: 30,
      highrise: { k: 0.112, a1: 0.346 },
      tall: { k: 0.155, a1: 0.376 }
    }
  };

  // Table 8.4.5-2 Tapered tall structure background correction factor θ_v
  const TAPER_RATIO_GRID = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0];
  const TABLE_8_4_5_2 = [5.60, 3.30, 2.53, 2.08, 1.75, 1.50, 1.32, 1.20, 1.10, 1.00];

  // Appendix G Tables G.0.2 & G.0.3 First vibration mode shape φ_1(z)
  const PHI1_Z_GRID = [0.0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0];
  const APPENDIX_G_PHI1 = {
    highrise: [0.00, 0.02, 0.08, 0.17, 0.27, 0.38, 0.45, 0.67, 0.74, 0.86, 1.00],
    tall:     [0.00, 0.02, 0.06, 0.14, 0.23, 0.34, 0.46, 0.59, 0.79, 0.86, 1.00]
  };

  // Appendix E Table E.5 Representative cities & wind stations (kN/m^2)
  const CITY_TABLE_E5 = [
    { province: '北京', city: '北京市', en: 'Beijing', alt: 54.0, r10: 0.30, r50: 0.45, r100: 0.50 },
    { province: '天津', city: '天津市', en: 'Tianjin', alt: 3.3, r10: 0.30, r50: 0.50, r100: 0.60 },
    { province: '天津', city: '塘沽', en: 'Tanggu', alt: 3.2, r10: 0.40, r50: 0.55, r100: 0.65 },
    { province: '上海', city: '上海市', en: 'Shanghai', alt: 2.8, r10: 0.40, r50: 0.55, r100: 0.60 },
    { province: '重庆', city: '重庆市', en: 'Chongqing', alt: 259.1, r10: 0.25, r50: 0.40, r100: 0.45 },
    { province: '河北', city: '石家庄市', en: 'Shijiazhuang', alt: 80.5, r10: 0.25, r50: 0.35, r100: 0.40 },
    { province: '河北', city: '秦皇岛市', en: 'Qinhuangdao', alt: 2.1, r10: 0.35, r50: 0.45, r100: 0.50 },
    { province: '河北', city: '张家口市', en: 'Zhangjiakou', alt: 724.2, r10: 0.35, r50: 0.55, r100: 0.60 },
    { province: '河北', city: '唐山市', en: 'Tangshan', alt: 27.8, r10: 0.30, r50: 0.40, r100: 0.45 },
    { province: '河北', city: '保定市', en: 'Baoding', alt: 17.2, r10: 0.30, r50: 0.40, r100: 0.45 },
    { province: '山西', city: '太原市', en: 'Taiyuan', alt: 778.3, r10: 0.30, r50: 0.40, r100: 0.45 },
    { province: '山西', city: '大同市', en: 'Datong', alt: 1067.2, r10: 0.35, r50: 0.55, r100: 0.65 },
    { province: '内蒙古', city: '呼和浩特市', en: 'Hohhot', alt: 1063.0, r10: 0.35, r50: 0.55, r100: 0.60 },
    { province: '内蒙古', city: '包头市', en: 'Baotou', alt: 1067.2, r10: 0.35, r50: 0.55, r100: 0.60 },
    { province: '内蒙古', city: '满洲里市', en: 'Manzhouli', alt: 661.7, r10: 0.50, r50: 0.65, r100: 0.70 },
    { province: '辽宁', city: '沈阳市', en: 'Shenyang', alt: 42.8, r10: 0.40, r50: 0.55, r100: 0.60 },
    { province: '辽宁', city: '大连市', en: 'Dalian', alt: 91.5, r10: 0.40, r50: 0.65, r100: 0.75 },
    { province: '吉林', city: '长春市', en: 'Changchun', alt: 236.8, r10: 0.45, r50: 0.65, r100: 0.75 },
    { province: '黑龙江', city: '哈尔滨市', en: 'Harbin', alt: 142.3, r10: 0.35, r50: 0.55, r100: 0.70 },
    { province: '山东', city: '济南市', en: 'Jinan', alt: 51.6, r10: 0.30, r50: 0.45, r100: 0.50 },
    { province: '山东', city: '青岛市', en: 'Qingdao', alt: 76.0, r10: 0.45, r50: 0.60, r100: 0.70 },
    { province: '山东', city: '烟台市', en: 'Yantai', alt: 46.7, r10: 0.40, r50: 0.55, r100: 0.60 },
    { province: '山东', city: '威海市', en: 'Weihai', alt: 46.6, r10: 0.45, r50: 0.65, r100: 0.75 },
    { province: '山东', city: '泰安市泰山', en: 'Mount Tai', alt: 1533.7, r10: 0.65, r50: 0.85, r100: 0.95 },
    { province: '江苏', city: '南京市', en: 'Nanjing', alt: 8.9, r10: 0.25, r50: 0.40, r100: 0.45 },
    { province: '江苏', city: '无锡市', en: 'Wuxi', alt: 6.7, r10: 0.30, r50: 0.45, r100: 0.50 },
    { province: '江苏', city: '吴县东山', en: 'Suzhou Dongshan', alt: 17.5, r10: 0.30, r50: 0.45, r100: 0.50 },
    { province: '江苏', city: '常州市', en: 'Changzhou', alt: 4.9, r10: 0.25, r50: 0.40, r100: 0.45 },
    { province: '江苏', city: '南通市', en: 'Nantong', alt: 5.3, r10: 0.30, r50: 0.45, r100: 0.50 },
    { province: '江苏', city: '连云港', en: 'Lianyungang', alt: 3.7, r10: 0.35, r50: 0.55, r100: 0.65 },
    { province: '江苏', city: '徐州市', en: 'Xuzhou', alt: 41.0, r10: 0.25, r50: 0.35, r100: 0.40 },
    { province: '浙江', city: '杭州市', en: 'Hangzhou', alt: 41.7, r10: 0.30, r50: 0.45, r100: 0.50 },
    { province: '浙江', city: '宁波市', en: 'Ningbo', alt: 4.2, r10: 0.30, r50: 0.50, r100: 0.60 },
    { province: '浙江', city: '温州市', en: 'Wenzhou', alt: 6.0, r10: 0.35, r50: 0.60, r100: 0.70 },
    { province: '浙江', city: '舟山市', en: 'Zhoushan', alt: 35.7, r10: 0.50, r50: 0.85, r100: 1.00 },
    { province: '浙江', city: '嵊泗', en: 'Shengsi Island', alt: 79.6, r10: 0.85, r50: 1.30, r100: 1.55 },
    { province: '浙江', city: '临海市括苍山', en: 'Kuocang Mountain', alt: 1383.1, r10: 0.60, r50: 0.90, r100: 1.05 },
    { province: '安徽', city: '合肥市', en: 'Hefei', alt: 27.9, r10: 0.25, r50: 0.35, r100: 0.40 },
    { province: '安徽', city: '黄山', en: 'Huangshan Mountain', alt: 1840.4, r10: 0.50, r50: 0.70, r100: 0.80 },
    { province: '江西', city: '南昌市', en: 'Nanchang', alt: 46.7, r10: 0.30, r50: 0.45, r100: 0.55 },
    { province: '江西', city: '庐山', en: 'Mount Lu', alt: 1164.5, r10: 0.40, r50: 0.55, r100: 0.60 },
    { province: '福建', city: '福州市', en: 'Fuzhou', alt: 83.8, r10: 0.40, r50: 0.70, r100: 0.85 },
    { province: '福建', city: '厦门市', en: 'Xiamen', alt: 139.4, r10: 0.50, r50: 0.80, r100: 0.95 },
    { province: '福建', city: '平潭', en: 'Pingtan', alt: 32.4, r10: 0.75, r50: 1.30, r100: 1.60 },
    { province: '福建', city: '崇武', en: 'Chongwu', alt: 21.8, r10: 0.55, r50: 0.85, r100: 1.05 },
    { province: '陕西', city: '西安市', en: 'Xi\'an', alt: 397.5, r10: 0.25, r50: 0.35, r100: 0.40 },
    { province: '陕西', city: '华阴县华山', en: 'Mount Hua', alt: 2064.9, r10: 0.40, r50: 0.50, r100: 0.55 },
    { province: '甘肃', city: '兰州', en: 'Lanzhou', alt: 1517.2, r10: 0.20, r50: 0.30, r100: 0.35 },
    { province: '甘肃', city: '酒泉市', en: 'Jiuquan', alt: 1477.2, r10: 0.40, r50: 0.55, r100: 0.60 },
    { province: '宁夏', city: '银川', en: 'Yinchuan', alt: 1111.4, r10: 0.40, r50: 0.65, r100: 0.75 },
    { province: '青海', city: '西宁', en: 'Xining', alt: 2261.2, r10: 0.25, r50: 0.35, r100: 0.40 },
    { province: '青海', city: '格尔木市', en: 'Golmud', alt: 2807.6, r10: 0.30, r50: 0.40, r100: 0.45 },
    { province: '新疆', city: '乌鲁木齐市', en: 'Urumqi', alt: 917.9, r10: 0.40, r50: 0.60, r100: 0.70 },
    { province: '新疆', city: '阿拉山口', en: 'Alashankou Pass', alt: 284.8, r10: 0.95, r50: 1.35, r100: 1.55 },
    { province: '新疆', city: '克拉玛依市', en: 'Karamay', alt: 427.3, r10: 0.65, r50: 0.90, r100: 1.00 },
    { province: '新疆', city: '吐鲁番市', en: 'Turpan', alt: 34.5, r10: 0.50, r50: 0.85, r100: 1.00 },
    { province: '新疆', city: '喀什', en: 'Kashgar', alt: 1288.7, r10: 0.35, r50: 0.55, r100: 0.65 },
    { province: '河南', city: '郑州市', en: 'Zhengzhou', alt: 110.4, r10: 0.30, r50: 0.45, r100: 0.50 },
    { province: '河南', city: '洛阳市', en: 'Luoyang', alt: 137.1, r10: 0.25, r50: 0.40, r100: 0.45 },
    { province: '湖北', city: '武汉市', en: 'Wuhan', alt: 23.3, r10: 0.25, r50: 0.35, r100: 0.40 },
    { province: '湖北', city: '宜昌市', en: 'Yichang', alt: 133.1, r10: 0.20, r50: 0.30, r100: 0.35 },
    { province: '湖南', city: '长沙市', en: 'Changsha', alt: 44.9, r10: 0.25, r50: 0.35, r100: 0.40 },
    { province: '湖南', city: '南岳', en: 'Mount Heng (Nanyue)', alt: 1265.9, r10: 0.60, r50: 0.75, r100: 0.85 },
    { province: '广东', city: '广州市', en: 'Guangzhou', alt: 6.6, r10: 0.30, r50: 0.50, r100: 0.60 },
    { province: '广东', city: '深圳市', en: 'Shenzhen', alt: 18.2, r10: 0.45, r50: 0.75, r100: 0.90 },
    { province: '广东', city: '汕头市', en: 'Shantou', alt: 1.1, r10: 0.50, r50: 0.80, r100: 0.95 },
    { province: '广东', city: '湛江市', en: 'Zhanjiang', alt: 25.3, r10: 0.50, r50: 0.80, r100: 0.95 },
    { province: '广东', city: '汕尾', en: 'Shanwei', alt: 4.6, r10: 0.50, r50: 0.85, r100: 1.00 },
    { province: '广东', city: '惠阳', en: 'Huiyang', alt: 22.4, r10: 0.35, r50: 0.55, r100: 0.60 },
    { province: '广东', city: '台山县上川岛', en: 'Shangchuan Island', alt: 21.5, r10: 0.75, r50: 1.05, r100: 1.20 },
    { province: '广西', city: '南宁市', en: 'Nanning', alt: 73.1, r10: 0.25, r50: 0.35, r100: 0.40 },
    { province: '广西', city: '桂林市', en: 'Guilin', alt: 164.4, r10: 0.20, r50: 0.30, r100: 0.35 },
    { province: '广西', city: '北海市', en: 'Beihai', alt: 15.3, r10: 0.45, r50: 0.75, r100: 0.90 },
    { province: '广西', city: '涠洲岛', en: 'Weizhou Island', alt: 55.2, r10: 0.70, r50: 1.10, r100: 1.30 },
    { province: '海南', city: '海口市', en: 'Haikou', alt: 14.1, r10: 0.45, r50: 0.75, r100: 0.90 },
    { province: '海南', city: '三亚市', en: 'Sanya', alt: 5.5, r10: 0.50, r50: 0.85, r100: 1.05 },
    { province: '海南', city: '西沙岛', en: 'Xisha Islands', alt: 4.7, r10: 1.05, r50: 1.80, r100: 2.20 },
    { province: '四川', city: '成都市', en: 'Chengdu', alt: 506.1, r10: 0.20, r50: 0.30, r100: 0.35 },
    { province: '四川', city: '西昌市', en: 'Xichang', alt: 1590.9, r10: 0.20, r50: 0.30, r100: 0.35 },
    { province: '四川', city: '康定', en: 'Kangding', alt: 2615.7, r10: 0.30, r50: 0.35, r100: 0.40 },
    { province: '贵州', city: '贵阳市', en: 'Guiyang', alt: 1074.3, r10: 0.20, r50: 0.30, r100: 0.35 },
    { province: '贵州', city: '遵义市', en: 'Zunyi', alt: 843.9, r10: 0.20, r50: 0.30, r100: 0.35 },
    { province: '云南', city: '昆明市', en: 'Kunming', alt: 1891.4, r10: 0.20, r50: 0.30, r100: 0.35 },
    { province: '云南', city: '大理市', en: 'Dali', alt: 1990.5, r10: 0.45, r50: 0.65, r100: 0.75 },
    { province: '云南', city: '丽江', en: 'Lijiang', alt: 2393.2, r10: 0.25, r50: 0.30, r100: 0.35 },
    { province: '西藏', city: '拉萨市', en: 'Lhasa', alt: 3658.0, r10: 0.20, r50: 0.30, r100: 0.35 },
    { province: '西藏', city: '安多', en: 'Amdo', alt: 4800.0, r10: 0.45, r50: 0.75, r100: 0.90 },
    { province: '西藏', city: '林芝', en: 'Nyingchi', alt: 3000.0, r10: 0.25, r50: 0.35, r100: 0.45 },
    { province: '台湾', city: '台北', en: 'Taipei', alt: 8.0, r10: 0.40, r50: 0.70, r100: 0.85 },
    { province: '台湾', city: '台中', en: 'Taichung', alt: 78.0, r10: 0.50, r50: 0.80, r100: 0.90 },
    { province: '台湾', city: '台南', en: 'Tainan', alt: 14.0, r10: 0.60, r50: 0.85, r100: 1.00 },
    { province: '台湾', city: '宜兰', en: 'Yilan', alt: 9.0, r10: 1.10, r50: 1.85, r100: 2.30 },
    { province: '香港', city: '香港', en: 'Hong Kong', alt: 50.0, r10: 0.80, r50: 0.90, r100: 0.95 },
    { province: '香港', city: '横澜岛', en: 'Waglan Island', alt: 55.0, r10: 0.95, r50: 1.25, r100: 1.40 },
    { province: '澳门', city: '澳门', en: 'Macau', alt: 57.0, r10: 0.75, r50: 0.85, r100: 0.90 }
  ];

  const DATA = {
    HEIGHT_GRID,
    TABLE_8_2_1,
    TABLE_8_6_1,
    ROUGHNESS_META,
    TAPER_RATIO_GRID,
    TABLE_8_4_5_2,
    PHI1_Z_GRID,
    APPENDIX_G_PHI1,
    CITY_TABLE_E5
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = DATA;
  } else {
    root.GBWind = root.GBWind || {};
    root.GBWind.DATA = DATA;
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
