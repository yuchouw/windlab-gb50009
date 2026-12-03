/**
 * Main Application Controller for GB 50009-2012 WINDLAB
 * 3-Tab Blurred-Backdrop Game Cockpit + Smart 2-Step Shape Factor Studio
 */
(function (root) {
  'use strict';

  const { DATA, ENGINE, CATALOG, REPORT } = root.GBWind;

  const I18N = {
    zh: {
      tabStage: '实景风场',
      tabParams: '参数与体型',
      tabOutput: '计算与输出',
      lblMissionPreset: '工程场景预设',
      btnSavedConfigs: '方案存档',
      savedModalTitle: '保存与加载参数方案',
      btnSaveNow: '保存当前',
      btnExportJson: '导出 JSON',
      btnImportJson: '导入 JSON',
      headerCta: '导出摘要',
      hudW0: '基本风压 w₀',
      hudMuz: '高度系数 μ_z',
      hudEta: '地形修正 η',
      hudEff: '有效 η·μ_z',
      hudVz: '等效风速 v_z',
      stageEditHint: '调参 →',
      dockRough: '粗糙度',
      dockTopo: '地形',
      dockMood: '日光',
      dockPos: '位置',
      dockShape: '模型形态',
      moodSunrise: '柔阴',
      moodSunset: '日光',
      moodLantern: '午后',
      moodCycle: '巡航',
      btnResetView: '视角复位',
      posA: 'A',
      posABShort: '中坡',
      posB: 'B 顶',
      posBCShort: '台地',
      posC: 'C',
      roughA: '近海',
      roughB: '丘陵',
      roughC: '城市',
      roughD: '密集',
      topoFlat: '平坦',
      topoPeak: '山峰 κ=2.2',
      topoPeakShort: '山峰',
      topoSlope: '山坡 κ=1.4',
      topoSlopeShort: '山坡',
      topoBasin: '盆地',
      topoGorge: '谷口',
      topoOffshore: '远海海岛',
      topoOffshoreShort: '海岛',
      ctrlCityTitle: '基本风压 w₀ (表E.5 / 第8.1.2条)',
      lblProvince: '省市筛选',
      lblCity: '城市/气象站',
      lblReturnPeriod: '重现期 R (年)',
      lblManualW0: '自定义 w₀ (kN/m²)',
      lblUseCity: '查表',
      ctrlRoughnessTitle: '地面粗糙度与地形 (第8.2节)',
      ctrlStructTitle: '建筑几何与风振参数 (第8.4 / 8.6节)',
      lblHbldg: '总高 H (m)',
      lblZeval: '计算 z (m)',
      lblBbldg: '迎风宽 B (m)',
      lblCalcTrack: '计算轨道',
      trackMain: '主体 8.1.1-1',
      trackCladding: '围护 8.1.1-2',
      lblGammaW: '分项 γ_W',
      lblT1: '自振周期 T₁ (s)',
      btnEstT1: '附录F估算',
      lblZeta1: '结构阻尼比 ζ₁',
      lblCladArea: '从属面积 A (m²)',
      lblInternalMode: '内部压力 (8.3.5)',
      lblSceneAtmosphere: '背景实景光影',
      stepFlowText: '先选小图标体型 → 右侧蓝图调参与点选受力面',
      shapesTitle: '体型系数装配工作台 (表8.3.1 & 表8.3.3)',
      presetIndustrial: '典型厂房',
      presetHighrise: '高层建筑',
      presetMountain: '山地+雨篷',
      presetCladding: '围护角区',
      catAll: '全部 44',
      catEnclosed: '封闭屋面 1-25',
      catOpen: '开敞顶盖 26-29',
      catPlan: '平面高层 30-31',
      catStruct: '构筑物 32-39',
      catClad: '围护局部 8.3.3',
      btnClearSel: '清空清单',
      paneCatalogTitle: '选择体型图标',
      paneSurfacesTitle: '点选受力面加入清单',
      btnPreviewOnStage: '实景预览',
      btnSelectAllType: '全选此体型',
      btnRemoveType: '移出清单',
      loadoutDockTitle: '当前装配清单',
      btnJumpOutput: '查看计算与输出 →',
      customShapeTitle: '添加自定义风洞/专项体型',
      lblIsRoof: '屋面构件',
      btnAddCustom: '加入清单',
      scheduleTitle: '高度风压剖面与多工况荷载汇总',
      scheduleTableTitle: '多工况荷载与计算过程明细',
      scheduleExpandHint: '点击任意行展开该行各列公式与推导步骤',
      btnExpandAllSteps: '展开全部步骤',
      btnCollapseAllSteps: '收起全部步骤',
      btnBackParams: '← 调整体型参数',
      btnBackStage: '返回实景风场',
      profileChartTitle: '沿建筑高度风压剖面 (0 ~ H)',
      envMaxPos: '控制最大正压 w_k',
      envMaxNeg: '控制最大吸力 w_k',
      envComb: '组合值 ψ_c·w_k (0.6)',
      envFreq: '频遇值 ψ_f·w_k (0.4)',
      thCode: '规范条文',
      thSurface: '受力部位',
      thMu: 'μ_s/μ_sl',
      thBeta: 'β',
      thMuz: 'μ_z',
      thEta: 'η',
      thWk: 'w_k (kN/m²)',
      thWd: 'w_d (kN/m²)',
      thBar: '风压方向',
      summaryTitle: '结构计算书与汇报演示摘要导出',
      summaryDesc: '嵌入高清三维建筑模型视图，支持 1920×1080 PNG 汇报卡导出及白底规范计算表一键粘贴至 Word / WPS。',
      lblProjectName: '项目名称',
      lblEngineer: '计算/校对人',
      lblDate: '计算日期',
      tabReport: '计算书报告 (Word)',
      tabSlide: '汇报演示卡 (PPT 16:9)',
      tabMarkdown: 'Markdown 文本',
      slideDark: '深灰展示版',
      slideLight: '浅色建筑版',
      btnCopySummary: '复制当前摘要',
      btnDownloadPng: '下载高清 PNG (1920×1080)',
      btnPrintPdf: '打印 / 另存 PDF'
    },
    en: {
      tabStage: 'Live Stage',
      tabParams: 'Parameters',
      tabOutput: 'Output',
      lblMissionPreset: 'Mission preset',
      btnSavedConfigs: 'Saved',
      savedModalTitle: 'Save & Load Parameters',
      btnSaveNow: 'Save Current',
      btnExportJson: 'Export JSON',
      btnImportJson: 'Import JSON',
      headerCta: 'Export',
      hudW0: 'Basic w₀',
      hudMuz: 'Exposure μ_z',
      hudEta: 'Topo η',
      hudEff: 'Eff η·μ_z',
      hudVz: 'Speed v_z',
      stageEditHint: 'Tune →',
      dockRough: 'Terrain',
      dockTopo: 'Topo',
      dockMood: 'Light',
      dockPos: 'Pos',
      dockShape: 'Model',
      moodSunrise: 'Overcast',
      moodSunset: 'Daylight',
      moodLantern: 'Afternoon',
      moodCycle: 'Cycle',
      btnResetView: 'Reset view',
      posA: 'A',
      posABShort: 'Mid',
      posB: 'B Top',
      posBCShort: 'Lee',
      posC: 'C',
      roughA: 'Coast',
      roughB: 'Hills',
      roughC: 'Urban',
      roughD: 'CBD',
      topoFlat: 'Flat',
      topoPeak: 'Peak κ=2.2',
      topoPeakShort: 'Peak',
      topoSlope: 'Slope κ=1.4',
      topoSlopeShort: 'Slope',
      topoBasin: 'Basin',
      topoGorge: 'Gorge',
      topoOffshore: 'Offshore',
      topoOffshoreShort: 'Sea',
      ctrlCityTitle: 'Basic Wind Pressure w₀ (Table E.5 / Cl. 8.1.2)',
      lblProvince: 'Province',
      lblCity: 'City / Station',
      lblReturnPeriod: 'Return Period R (yr)',
      lblManualW0: 'Custom w₀ (kN/m²)',
      lblUseCity: 'Table',
      ctrlRoughnessTitle: 'Roughness & Topography (Sec. 8.2)',
      ctrlStructTitle: 'Geometry & Dynamics (Sec. 8.4 / 8.6)',
      lblHbldg: 'Height H (m)',
      lblZeval: 'Eval z (m)',
      lblBbldg: 'Width B (m)',
      lblCalcTrack: 'Design Track',
      trackMain: 'Main 8.1.1-1',
      trackCladding: 'Clad 8.1.1-2',
      lblGammaW: 'Factor γ_W',
      lblT1: 'Period T₁ (s)',
      btnEstT1: 'Est. App. F',
      lblZeta1: 'Damping ζ₁',
      lblCladArea: 'Trib. Area A (m²)',
      lblInternalMode: 'Internal Press. (8.3.5)',
      lblSceneAtmosphere: 'Live Backdrop Lighting',
      stepFlowText: 'Select compact icon first → tune blueprint & surfaces on right',
      shapesTitle: 'Shape Factor Loadout Studio (Tables 8.3.1 & 8.3.3)',
      presetIndustrial: 'Industrial',
      presetHighrise: 'High-Rise',
      presetMountain: 'Mountain+Canopy',
      presetCladding: 'Cladding Zones',
      catAll: 'All 44',
      catEnclosed: 'Enclosed 1-25',
      catOpen: 'Canopies 26-29',
      catPlan: 'High-Rise 30-31',
      catStruct: 'Structures 32-39',
      catClad: 'Cladding 8.3.3',
      btnClearSel: 'Clear',
      paneCatalogTitle: 'Pick Structure Icon',
      paneSurfacesTitle: 'Toggle Surfaces into Schedule',
      btnPreviewOnStage: 'View Live',
      btnSelectAllType: 'Select All',
      btnRemoveType: 'Remove',
      loadoutDockTitle: 'Active Loadout',
      btnJumpOutput: 'View Output & Export →',
      customShapeTitle: 'Add Custom Wind-Tunnel / Special Entry',
      lblIsRoof: 'Roof',
      btnAddCustom: 'Add Entry',
      scheduleTitle: 'Vertical Wind Profile & Multi-Case Load Schedule',
      scheduleTableTitle: 'Load Schedule & Step-by-Step Procedure',
      scheduleExpandHint: 'Click any row to inspect formulas for every column',
      btnExpandAllSteps: 'Expand All Steps',
      btnCollapseAllSteps: 'Collapse All',
      btnBackParams: '← Parameters',
      btnBackStage: 'Live Stage',
      profileChartTitle: 'Wind Profile Along Height (0 to H)',
      envMaxPos: 'Governing +w_k',
      envMaxNeg: 'Governing -w_k',
      envComb: 'Comb. ψ_c·w_k (0.6)',
      envFreq: 'Freq. ψ_f·w_k (0.4)',
      thCode: 'Clause',
      thSurface: 'Surface / Zone',
      thMu: 'μ_s/μ_sl',
      thBeta: 'β',
      thMuz: 'μ_z',
      thEta: 'η',
      thWk: 'w_k (kN/m²)',
      thWd: 'w_d (kN/m²)',
      thBar: 'Direction',
      summaryTitle: 'Calculation Report & Presentation Export',
      summaryDesc: 'Embeds the high-resolution Three.js architectural maquette into 16:9 PNG slides and copies formal tables for Word / WPS.',
      lblProjectName: 'Project Name',
      lblEngineer: 'Engineer',
      lblDate: 'Date',
      tabReport: 'Report (Word)',
      tabSlide: 'Slide (PPT 16:9)',
      tabMarkdown: 'Markdown',
      slideDark: 'Slate Dark',
      slideLight: 'Light Swiss',
      btnCopySummary: 'Copy Summary',
      btnDownloadPng: 'Download PNG (1920×1080)',
      btnPrintPdf: 'Print / PDF'
    }
  };

  const state = {
    lang: 'zh',
    activeTab: 'stage',
    sceneMood: 'sunset',
    activePreset: 'mountain_canopy',
    site: {
      useCity: true,
      province: '北京',
      city: DATA.CITY_TABLE_E5[0],
      returnPeriod: 50,
      manualW0: 0.45,
      enforceMin030: true,
      roughness: 'B',
      topo: {
        type: 'peak',
        H: 80,
        tanAlpha: 0.25,
        leeTanAlpha: 0.25,
        pos: 0,
        basinEta: 0.80,
        gorgeEta: 1.35,
        seaDistKm: 50
      },
      H_bldg: 40,
      z: 40,
      B: 24,
      structType: 'highrise',
      T1: 0.80,
      zeta1: 0.05,
      calcTrack: 'main',
      gammaW: 1.4,
      claddingAreaA: 2.0,
      internalMode: 'enclosed',
      openingRatio: 0.15,
      altitude: 54.0,
      w0: 0.45
    },
    catalogFilter: {
      category: 'all',
      search: ''
    },
    focusedItemId: '8.3.1-02',
    selectedItems: {},
    customEntries: [],
    expandedRows: new Set(),
    expandedRowsSeeded: false,
    exportMode: 'slide',
    slideTheme: 'light',
    meta: {
      projectName: '山脊观景平台与配套建筑',
      engineer: '结构工程组',
      date: new Date().toISOString().slice(0, 10)
    }
  };

  let stageController = null;
  let lastRows = [];
  let snapRafId = 0;

  function fallbackIconSvg(item) {
    const isTall = item.category === 'plan_highrise' || item.category === 'structures';
    if (isTall) {
      return `<svg viewBox="0 0 56 40" width="56" height="40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
        <line x1="6" y1="35" x2="50" y2="35" stroke="#C9C4B8" stroke-width="1.3" stroke-linecap="round"/>
        <rect x="20" y="7" width="16" height="28" rx="1.5" fill="rgba(31,78,121,0.08)" stroke="#18181B" stroke-width="1.6"/>
        <path d="M8,18 L15,18 M12,15 L15,18 L12,21" fill="none" stroke="#1F4E79" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
      </svg>`;
    }
    return `<svg viewBox="0 0 56 40" width="56" height="40" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <line x1="6" y1="35" x2="50" y2="35" stroke="#C9C4B8" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M16,35 L16,19 L28,10 L40,19 L40,35 Z" fill="rgba(31,78,121,0.08)" stroke="#18181B" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M7,21 L13,21 M10.5,18.5 L13,21 L10.5,23.5" fill="none" stroke="#1F4E79" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </svg>`;
  }

  function shortCodeOf(item) {
    if (item.id === '8.3.3-protrude') return '8.3.3(2)';
    return item.id;
  }

  function shortTitleOf(item, isEn) {
    if (isEn) return item.shortTitleEn || item.titleEn;
    return item.shortTitleZh || item.titleZh;
  }

  function getItemParams(item) {
    if (state.selectedItems[item.id]) return state.selectedItems[item.id].params;
    if (!item._cachedParams) {
      item._cachedParams = {};
      for (const p of item.params) item._cachedParams[p.key] = p.default;
    }
    return item._cachedParams;
  }

  function setItemParam(item, key, val) {
    const params = getItemParams(item);
    params[key] = val;
    if (state.selectedItems[item.id]) {
      state.selectedItems[item.id].params = params;
    }
  }

  function getFocusedItem() {
    return CATALOG.getShapeById(state.focusedItemId) || CATALOG.SHAPE_CATALOG[1] || CATALOG.SHAPE_CATALOG[0];
  }

  function getFocusedShapeVisual() {
    const item = getFocusedItem();
    const params = getItemParams(item);
    const surfaces = item.computeSurfaces(params);
    return {
      id: item.id,
      itemNo: item.itemNo,
      mode: item.mode,
      category: item.category,
      params: { ...params },
      surfaces
    };
  }

  function setActiveTab(tabName) {
    if (!['stage', 'params', 'output'].includes(tabName)) return;
    state.activeTab = tabName;
    document.body.setAttribute('data-tab', tabName);

    document.querySelectorAll('#main-tab-bar .game-tab').forEach(btn => {
      const active = btn.getAttribute('data-tab') === tabName;
      btn.classList.toggle('is-active', active);
      btn.setAttribute('aria-selected', active ? 'true' : 'false');
    });

    document.querySelectorAll('[data-tab-panel]').forEach(panel => {
      panel.hidden = panel.getAttribute('data-tab-panel') !== tabName;
    });

    if (tabName === 'output') {
      scheduleSlideSnapshotRefresh();
    }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }

  function setSceneMood(mood) {
    if (!['sunrise', 'sunset', 'lantern', 'cycle'].includes(mood)) return;
    state.sceneMood = mood;
    document.querySelectorAll('[data-mood]').forEach(btn => {
      btn.classList.toggle('is-active', btn.getAttribute('data-mood') === mood);
    });
    scheduleSlideSnapshotRefresh();
  }

  function focusItem(itemId) {
    const item = CATALOG.getShapeById(itemId);
    if (!item) return;
    state.focusedItemId = item.id;
    renderIconGrid();
    renderInspector();
    renderLoadoutDock();
    renderStageShapeControls();
    scheduleSlideSnapshotRefresh();
  }

  function selectItemSurfaces(itemId, paramOverrides, surfaceKeys) {
    const item = CATALOG.getShapeById(itemId);
    if (!item) return;
    const params = {};
    for (const p of item.params) params[p.key] = p.default;
    Object.assign(params, paramOverrides || {});
    const computed = item.computeSurfaces(params);
    const chosen = new Set(surfaceKeys && surfaceKeys.length ? surfaceKeys : computed.map(s => s.key));
    state.selectedItems[itemId] = { params, surfaces: chosen };
  }

  function initSelectionsPreset(presetName) {
    state.activePreset = presetName;
    state.selectedItems = {};
    state.expandedRows.clear();
    state.expandedRowsSeeded = false;
    if (presetName === 'industrial') {
      selectItemSurfaces('8.3.1-02', { alpha: 15 }, ['wind_wall', 'wind_roof', 'lee_roof', 'lee_wall', 'side_wall']);
      selectItemSurfaces('8.3.1-16', { alpha: 15 }, ['b_canopy']);
      state.focusedItemId = '8.3.1-02';
      state.site.calcTrack = 'main';
      state.site.roughness = 'B';
      state.site.topo.type = 'flat';
      state.site.H_bldg = 18;
      state.site.z = 18;
    } else if (presetName === 'highrise') {
      selectItemSurfaces('8.3.1-31', { db: 1.5 }, ['wind', 'lee', 'side', 'drag']);
      state.focusedItemId = '8.3.1-31';
      state.site.calcTrack = 'main';
      state.site.roughness = 'D';
      state.site.topo.type = 'flat';
      state.site.H_bldg = 120;
      state.site.z = 120;
      state.site.T1 = 2.4;
    } else if (presetName === 'cladding_zones') {
      selectItemSurfaces('8.3.3-01', {}, ['wind', 'Sa', 'Sb', 'lee']);
      selectItemSurfaces('8.3.3-02', { alpha: 10, hdRatio: 0.6 }, ['Ra_neg', 'Rb_neg', 'Rc_neg']);
      selectItemSurfaces('8.3.3-protrude', {}, ['protrude']);
      state.focusedItemId = '8.3.3-01';
      state.site.calcTrack = 'cladding';
      state.site.roughness = 'C';
      state.site.topo.type = 'flat';
    } else {
      selectItemSurfaces('8.3.1-02', { alpha: 15 }, ['wind_wall', 'wind_roof', 'lee_roof', 'lee_wall']);
      selectItemSurfaces('8.3.1-29-1', { alpha: 15 }, ['a_mu1', 'a_mu2', 'a_mu3', 'a_mu4']);
      state.focusedItemId = '8.3.1-02';
      state.site.calcTrack = 'main';
      state.site.roughness = 'B';
      state.site.topo.type = 'peak';
      state.site.topo.pos = 0;
      state.site.H_bldg = 40;
      state.site.z = 40;
    }
    syncPresetUi();
    syncSiteInputsToDom();
    renderTopoParamsControls();
    renderIconGrid();
    renderInspector();
    renderSavedConfigsList();
    recomputeAndRender();
  }

  function syncPresetUi() {
    const hdrSel = document.getElementById('header-preset-select');
    if (hdrSel) hdrSel.value = state.activePreset;
    document.querySelectorAll('.preset-btn[data-preset]').forEach(btn => {
      btn.classList.toggle('is-active', btn.getAttribute('data-preset') === state.activePreset);
    });
  }

  function buildCityDropdowns() {
    const provSel = document.getElementById('province-select');
    const citySel = document.getElementById('city-select');
    const provinces = Array.from(new Set(DATA.CITY_TABLE_E5.map(c => c.province)));
    provSel.innerHTML = `<option value="__ALL__">${state.lang === 'en' ? 'All provinces' : '全部省市'}</option>` +
      provinces.map(p => `<option value="${p}">${p}</option>`).join('');
    provSel.value = state.site.province;

    function refillCities() {
      const prov = provSel.value;
      const list = prov === '__ALL__' ? DATA.CITY_TABLE_E5 : DATA.CITY_TABLE_E5.filter(c => c.province === prov);
      citySel.innerHTML = list.map(c => {
        const label = state.lang === 'en' ? `${c.en} (${c.r50 ?? '--'})` : `${c.city} (${c.r50 ?? '--'})`;
        return `<option value="${c.city}">${label}</option>`;
      }).join('');
      if (list.some(c => c.city === state.site.city.city)) {
        citySel.value = state.site.city.city;
      } else if (list.length) {
        state.site.city = list[0];
        citySel.value = list[0].city;
      }
    }

    refillCities();
    if (!provSel._bound) {
      provSel._bound = true;
      provSel.addEventListener('change', () => {
        state.site.province = provSel.value;
        refillCities();
        const found = DATA.CITY_TABLE_E5.find(c => c.city === citySel.value);
        if (found) {
          state.site.city = found;
          state.site.altitude = found.alt;
        }
        recomputeAndRender();
      });
    }
    if (!citySel._bound) {
      citySel._bound = true;
      citySel.addEventListener('change', () => {
        const found = DATA.CITY_TABLE_E5.find(c => c.city === citySel.value);
        if (found) {
          state.site.city = found;
          state.site.altitude = found.alt;
          state.site.useCity = true;
          document.getElementById('use-city-check').checked = true;
        }
        recomputeAndRender();
      });
    }
  }

  function populateQuickShapeSelect() {
    const sel = document.getElementById('stage-quick-shape');
    if (!sel) return;
    const isEn = state.lang === 'en';
    sel.innerHTML = CATALOG.SHAPE_CATALOG.map(item =>
      `<option value="${item.id}">${shortCodeOf(item)} · ${shortTitleOf(item, isEn)}</option>`
    ).join('');
    sel.value = state.focusedItemId;
  }

  function renderStageShapeControls() {
    const isEn = state.lang === 'en';
    const focused = getFocusedItem();
    const refEl = document.getElementById('stage-shape-ref');
    const nameEl = document.getElementById('stage-shape-name');
    if (refEl) refEl.textContent = shortCodeOf(focused);
    if (nameEl) nameEl.textContent = shortTitleOf(focused, isEn);

    const quickSel = document.getElementById('stage-quick-shape');
    if (quickSel) quickSel.value = focused.id;

    // Render active loadout pills (plus focused item if not in loadout yet)
    const host = document.getElementById('stage-shape-pills');
    if (!host) return;
    const pillIds = [];
    for (const item of CATALOG.SHAPE_CATALOG) {
      if (state.selectedItems[item.id] && state.selectedItems[item.id].surfaces.size > 0) {
        pillIds.push(item.id);
      }
    }
    if (!pillIds.includes(focused.id)) {
      pillIds.unshift(focused.id);
    }

    host.innerHTML = pillIds.slice(0, 5).map(id => {
      const it = CATALOG.getShapeById(id);
      if (!it) return '';
      const active = it.id === focused.id;
      return `<button type="button" class="stage-morph-btn${active ? ' is-active' : ''}" data-stage-shape="${it.id}">${shortTitleOf(it, isEn)}</button>`;
    }).join('');

    host.querySelectorAll('[data-stage-shape]').forEach(btn => {
      btn.addEventListener('click', () => {
        focusItem(btn.getAttribute('data-stage-shape'));
      });
    });
  }

  function renderTopoParamsControls() {
    const box = document.getElementById('topo-params-box');
    const snapWrap = document.getElementById('stage-snap-wrap');
    const t = state.site.topo;
    const isEn = state.lang === 'en';

    if (t.type === 'peak' || t.type === 'slope') {
      const capped = t.tanAlpha > 0.30;
      const snaps = [
        [-1, 'A'],
        [-0.5, isEn ? 'Mid' : '中坡'],
        [0, isEn ? 'B Top' : 'B 顶'],
        [0.5, isEn ? 'Lee' : '台地'],
        [1, 'C']
      ];
      const snapsHtml = snaps.map(([pVal, lbl]) =>
        `<button type="button" class="seg-btn${Math.abs(t.pos - pVal) < 0.08 ? ' is-active' : ''}" data-pos="${pVal}">${lbl}</button>`
      ).join('');
      box.innerHTML = `
        <label class="slider-field">
          <div class="slider-head">
            <span>${isEn ? 'Hill Height H' : '山体全高 H'}</span>
            <span class="param-val-readout" id="val-topo-H">${t.H} m</span>
          </div>
          <input type="range" id="topo-H-range" min="10" max="500" step="5" value="${t.H}" />
        </label>
        <label class="slider-field">
          <div class="slider-head">
            <span>${isEn ? 'Windward Slope tanα' : '迎风坡度 tanα'}</span>
            <span class="slider-val-group">
              <span class="cap-badge" id="badge-tan-cap"${capped ? '' : ' hidden'}>${isEn ? 'cap 0.30' : '限 0.30'}</span>
              <span class="param-val-readout" id="val-topo-tan">${t.tanAlpha.toFixed(2)}</span>
            </span>
          </div>
          <input type="range" id="topo-tan-range" min="0.05" max="0.60" step="0.01" value="${t.tanAlpha.toFixed(2)}" />
        </label>
        <div class="segmented" style="display:grid;grid-template-columns:repeat(5,minmax(0,1fr));width:100%;" role="group" aria-label="Slope position presets">
          ${snapsHtml}
        </div>
      `;
      document.getElementById('topo-H-range').addEventListener('input', e => {
        t.H = Math.max(10, Number(e.target.value) || 80);
        document.getElementById('val-topo-H').textContent = `${t.H} m`;
        recomputeAndRender();
      });
      document.getElementById('topo-tan-range').addEventListener('input', e => {
        t.tanAlpha = Math.max(0.05, Number(e.target.value) || 0.25);
        document.getElementById('val-topo-tan').textContent = t.tanAlpha.toFixed(2);
        document.getElementById('badge-tan-cap').hidden = t.tanAlpha <= 0.30;
        recomputeAndRender();
      });
      box.querySelectorAll('[data-pos]').forEach(btn => {
        btn.addEventListener('click', () => {
          t.pos = Number(btn.getAttribute('data-pos'));
          recomputeAndRender();
        });
      });
      if (snapWrap) snapWrap.hidden = false;
    } else if (t.type === 'basin') {
      box.innerHTML = `
        <label class="slider-field">
          <div class="slider-head">
            <span>${isEn ? 'Basin Shelter η (0.75 ~ 0.85)' : '盆地折减系数 η (0.75 ~ 0.85)'}</span>
            <span class="param-val-readout" id="val-topo-basin">${t.basinEta.toFixed(2)}</span>
          </div>
          <input type="range" id="topo-basin-range" min="0.75" max="0.85" step="0.01" value="${t.basinEta}" />
        </label>
      `;
      document.getElementById('topo-basin-range').addEventListener('input', e => {
        t.basinEta = Number(e.target.value);
        document.getElementById('val-topo-basin').textContent = t.basinEta.toFixed(2);
        recomputeAndRender();
      });
      if (snapWrap) snapWrap.hidden = true;
    } else if (t.type === 'gorge') {
      box.innerHTML = `
        <label class="slider-field">
          <div class="slider-head">
            <span>${isEn ? 'Gorge Speedup η (1.20 ~ 1.50)' : '谷口加速系数 η (1.20 ~ 1.50)'}</span>
            <span class="param-val-readout" id="val-topo-gorge">${t.gorgeEta.toFixed(2)}</span>
          </div>
          <input type="range" id="topo-gorge-range" min="1.20" max="1.50" step="0.01" value="${t.gorgeEta}" />
        </label>
      `;
      document.getElementById('topo-gorge-range').addEventListener('input', e => {
        t.gorgeEta = Number(e.target.value);
        document.getElementById('val-topo-gorge').textContent = t.gorgeEta.toFixed(2);
        recomputeAndRender();
      });
      if (snapWrap) snapWrap.hidden = true;
    } else if (t.type === 'offshore') {
      box.innerHTML = `
        <label class="slider-field">
          <div class="slider-head">
            <span>${isEn ? 'Distance from Coast L (Table 8.2.3)' : '距海岸距离 L (表8.2.3 按A类)'}</span>
            <span class="param-val-readout" id="val-topo-sea">${t.seaDistKm} km</span>
          </div>
          <input type="range" id="topo-sea-range" min="10" max="100" step="5" value="${t.seaDistKm}" />
        </label>
      `;
      document.getElementById('topo-sea-range').addEventListener('input', e => {
        t.seaDistKm = Number(e.target.value);
        document.getElementById('val-topo-sea').textContent = `${t.seaDistKm} km`;
        recomputeAndRender();
      });
      if (snapWrap) snapWrap.hidden = true;
    } else {
      box.innerHTML = `<div class="field-hint">${isEn ? 'Flat terrain: η = 1.000 (Clause 8.2.1)' : '平坦或稍有起伏地形：η 恒取 1.000（第8.2.1条）'}</div>`;
      if (snapWrap) snapWrap.hidden = true;
    }
  }

  function syncSiteInputsToDom() {
    document.getElementById('return-period-select').value = String(state.site.returnPeriod);
    document.getElementById('manual-w0-input').value = state.site.manualW0;
    document.getElementById('use-city-check').checked = Boolean(state.site.useCity);
    document.getElementById('bldg-h-input').value = state.site.H_bldg;
    document.getElementById('bldg-z-input').value = state.site.z;
    document.getElementById('bldg-b-input').value = state.site.B;
    document.getElementById('bldg-t1-input').value = state.site.T1;
    document.getElementById('bldg-zeta-select').value = String(state.site.zeta1);
    document.getElementById('clad-area-input').value = state.site.claddingAreaA;
    document.getElementById('internal-mode-select').value = state.site.internalMode;
    const projInp = document.getElementById('meta-project-input');
    const engInp = document.getElementById('meta-engineer-input');
    const dateInp = document.getElementById('meta-date-input');
    if (projInp) projInp.value = state.meta.projectName || '';
    if (engInp) engInp.value = state.meta.engineer || '';
    if (dateInp) dateInp.value = state.meta.date || '';

    document.querySelectorAll('#calc-track-segmented .seg-btn').forEach(btn => {
      btn.classList.toggle('is-active', btn.getAttribute('data-track') === state.site.calcTrack);
    });
    document.querySelectorAll('#gamma-w-segmented .seg-btn').forEach(btn => {
      btn.classList.toggle('is-active', Number(btn.getAttribute('data-gamma')) === state.site.gammaW);
    });
    document.querySelectorAll('[data-topo]').forEach(btn => {
      btn.classList.toggle('is-active', btn.getAttribute('data-topo') === state.site.topo.type);
    });
    document.querySelectorAll('[data-mood]').forEach(btn => {
      btn.classList.toggle('is-active', btn.getAttribute('data-mood') === state.sceneMood);
    });

    document.getElementById('main-dynamic-box').hidden = state.site.calcTrack === 'cladding';
    document.getElementById('cladding-options-box').hidden = state.site.calcTrack !== 'cladding';
  }

  /* ============================================================
     SAVE & LOAD PARAMETER CONFIGURATIONS (localStorage + JSON)
     ============================================================ */
  const SAVED_CONFIGS_KEY = 'windlab_gb50009_saved_v1';

  function readSavedConfigs() {
    try {
      const raw = window.localStorage.getItem(SAVED_CONFIGS_KEY);
      const parsed = raw ? JSON.parse(raw) : [];
      return Array.isArray(parsed) ? parsed : [];
    } catch (_) {
      return [];
    }
  }

  function writeSavedConfigs(list) {
    try {
      window.localStorage.setItem(SAVED_CONFIGS_KEY, JSON.stringify(list));
      return true;
    } catch (_) {
      return false;
    }
  }

  function serializeCurrentSettings(name) {
    const selected = {};
    let surfCount = 0;
    for (const [id, entry] of Object.entries(state.selectedItems)) {
      if (!entry || !entry.surfaces || entry.surfaces.size === 0) continue;
      selected[id] = {
        params: { ...(entry.params || {}) },
        surfaces: Array.from(entry.surfaces)
      };
      surfCount += entry.surfaces.size;
    }
    const c = state.site.city;
    return {
      version: 1,
      id: `cfg-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      name: (name || state.meta.projectName || 'WINDLAB Config').trim(),
      savedAt: new Date().toISOString(),
      summary: {
        city: state.site.useCity && c ? c.city : `w₀=${state.site.manualW0}`,
        roughness: state.site.roughness,
        topo: state.site.topo.type,
        surfaces: surfCount + state.customEntries.length
      },
      data: {
        site: {
          ...state.site,
          city: c ? { province: c.province, city: c.city } : null,
          topo: { ...state.site.topo }
        },
        selectedItems: selected,
        customEntries: state.customEntries.map(x => ({ ...x })),
        focusedItemId: state.focusedItemId,
        sceneMood: state.sceneMood,
        exportMode: state.exportMode,
        slideTheme: state.slideTheme,
        meta: { ...state.meta }
      }
    };
  }

  function applySavedSettings(record) {
    const payload = (record && record.data) ? record.data : record;
    if (!payload || !payload.site) return false;
    const sIn = payload.site;

    // Resolve city from Table E.5 by province + city
    let matchedCity = state.site.city;
    if (sIn.city && sIn.city.city) {
      const found = DATA.CITY_TABLE_E5.find(
        c => c.city === sIn.city.city && (!sIn.city.province || c.province === sIn.city.province)
      );
      if (found) matchedCity = found;
    }

    state.site = {
      ...state.site,
      ...sIn,
      city: matchedCity,
      province: matchedCity ? matchedCity.province : (sIn.province || state.site.province),
      topo: { ...state.site.topo, ...(sIn.topo || {}) }
    };

    // Hydrate selectedItems (with graceful migration for legacy 8.3.1-29 -> 8.3.1-29-1 / -2)
    state.selectedItems = {};
    if (payload.selectedItems && typeof payload.selectedItems === 'object') {
      for (const [rawId, entry] of Object.entries(payload.selectedItems)) {
        const surfArr = Array.isArray(entry && entry.surfaces) ? entry.surfaces : [];
        if (!surfArr.length) continue;
        if (rawId === '8.3.1-29') {
          const mono = surfArr.filter(k => k.startsWith('a_'));
          const butt = surfArr.filter(k => k.startsWith('c_'));
          if (mono.length) selectItemSurfaces('8.3.1-29-1', entry.params || {}, mono);
          if (butt.length) selectItemSurfaces('8.3.1-29-2', entry.params || {}, butt);
        } else if (CATALOG.getShapeById(rawId)) {
          const item = CATALOG.getShapeById(rawId);
          const mergedParams = {};
          for (const p of item.params) mergedParams[p.key] = p.default;
          Object.assign(mergedParams, entry.params || {});
          const validKeys = new Set(item.computeSurfaces(mergedParams).map(s => s.key));
          const filtered = surfArr.filter(k => validKeys.has(k));
          selectItemSurfaces(rawId, entry.params || {}, filtered.length ? filtered : null);
        }
      }
    }

    state.customEntries = Array.isArray(payload.customEntries)
      ? payload.customEntries.map(x => ({ ...x }))
      : [];

    let nextFocus = payload.focusedItemId || state.focusedItemId;
    if (nextFocus === '8.3.1-29') nextFocus = '8.3.1-29-1';
    if (CATALOG.getShapeById(nextFocus)) state.focusedItemId = nextFocus;

    if (payload.sceneMood && ['sunrise', 'sunset', 'lantern', 'cycle'].includes(payload.sceneMood)) {
      state.sceneMood = payload.sceneMood;
    }
    if (payload.meta && typeof payload.meta === 'object') {
      state.meta = { ...state.meta, ...payload.meta };
    }
    if (payload.slideTheme === 'light' || payload.slideTheme === 'dark') {
      state.slideTheme = payload.slideTheme;
      document.querySelectorAll('#slide-theme-switch .seg-btn').forEach(b => {
        b.classList.toggle('is-active', b.getAttribute('data-slide-theme') === state.slideTheme);
      });
    }

    state.expandedRows.clear();
    state.expandedRowsSeeded = false;
    buildCityDropdowns();
    syncSiteInputsToDom();
    renderTopoParamsControls();
    renderIconGrid();
    renderInspector();
    renderSavedConfigsList();
    recomputeAndRender();
    return true;
  }

  function showSavedFeedback(msg) {
    const el = document.getElementById('saved-configs-feedback');
    if (!el) return;
    el.textContent = msg;
    clearTimeout(el._tid);
    el._tid = setTimeout(() => { el.textContent = ''; }, 3200);
  }

  function renderSavedConfigsList() {
    const list = readSavedConfigs();
    const isEn = state.lang === 'en';
    const countBadge = document.getElementById('saved-configs-count');
    if (countBadge) {
      countBadge.textContent = String(list.length);
      countBadge.hidden = list.length === 0;
    }
    const host = document.getElementById('saved-configs-list');
    if (!host) return;
    if (!list.length) {
      host.innerHTML = `<div class="saved-empty">${isEn ? 'No saved configurations yet.' : '暂无已保存方案，输入名称后点击保存。'}</div>`;
      return;
    }
    host.innerHTML = list.map(cfg => {
      const dt = cfg.savedAt ? cfg.savedAt.slice(0, 16).replace('T', ' ') : '';
      const sum = cfg.summary || {};
      const metaLine = `${sum.city || ''} · ${sum.roughness || 'B'} · ${sum.topo || 'flat'} · ${sum.surfaces || 0}${isEn ? ' surf' : '面'} · ${dt}`;
      return `
        <div class="saved-item-card">
          <div class="saved-item-info">
            <span class="saved-item-name" title="${escHtml(cfg.name)}">${escHtml(cfg.name)}</span>
            <span class="saved-item-meta" title="${escHtml(metaLine)}">${escHtml(metaLine)}</span>
          </div>
          <div class="saved-item-actions">
            <button type="button" class="btn-ghost-xs" data-load-cfg="${escHtml(cfg.id)}">${isEn ? 'Load' : '加载'}</button>
            <button type="button" class="row-remove-btn" data-del-cfg="${escHtml(cfg.id)}" aria-label="Delete">×</button>
          </div>
        </div>
      `;
    }).join('');

    host.querySelectorAll('[data-load-cfg]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const cid = btn.getAttribute('data-load-cfg');
        const found = readSavedConfigs().find(c => c.id === cid);
        if (found && applySavedSettings(found)) {
          showSavedFeedback(isEn ? `Loaded "${found.name}"` : `已加载方案「${found.name}」`);
        }
      });
    });

    host.querySelectorAll('[data-del-cfg]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const cid = btn.getAttribute('data-del-cfg');
        const next = readSavedConfigs().filter(c => c.id !== cid);
        writeSavedConfigs(next);
        renderSavedConfigsList();
      });
    });
  }

  /* ============================================================
     SMART 2-STEP SHAPE FACTOR STUDIO (LEFT GRID + RIGHT INSPECTOR)
     ============================================================ */
  function renderIconGrid() {
    const grid = document.getElementById('shape-icon-grid');
    const cat = state.catalogFilter.category;
    const q = state.catalogFilter.search.trim().toLowerCase();
    const isEn = state.lang === 'en';

    const filtered = CATALOG.SHAPE_CATALOG.filter(item => {
      if (cat !== 'all' && item.category !== cat) return false;
      if (!q) return true;
      const hay = `${item.id} ${item.tableRef} ${item.titleZh} ${item.titleEn} ${item.shortTitleZh || ''} ${item.shortTitleEn || ''} ${item.notesZh}`.toLowerCase();
      return hay.includes(q);
    });

    document.getElementById('catalog-match-count').textContent = isEn
      ? `${filtered.length} code types`
      : `${filtered.length} 项规范体型`;

    grid.innerHTML = '';
    if (!filtered.length) {
      grid.innerHTML = `<div class="empty-catalog-msg">${isEn ? 'No matching shape factor types.' : '未找到匹配的规范体型，请调整搜索关键词。'}</div>`;
      return;
    }

    for (const item of filtered) {
      const selEntry = state.selectedItems[item.id];
      const count = selEntry ? selEntry.surfaces.size : 0;
      const isFocused = state.focusedItemId === item.id;
      const iconMarkup = typeof item.renderIconSvg === 'function' ? item.renderIconSvg() : fallbackIconSvg(item);
      const shortName = shortTitleOf(item, isEn);

      const tile = document.createElement('button');
      tile.type = 'button';
      tile.className = `shape-icon-tile${count > 0 ? ' is-in-loadout' : ''}${isFocused ? ' is-focused' : ''}`;
      tile.setAttribute('role', 'option');
      tile.setAttribute('aria-selected', isFocused ? 'true' : 'false');
      tile.title = `${item.tableRef} · ${isEn ? item.titleEn : item.titleZh}`;
      tile.innerHTML = `
        ${count > 0 ? `<span class="tile-count-badge">${isEn ? count : `${count}面`}</span>` : ''}
        <div class="tile-icon-box">${iconMarkup}</div>
        <span class="tile-code">${shortCodeOf(item)}</span>
        <span class="tile-name">${shortName}</span>
      `;
      tile.addEventListener('click', () => {
        focusItem(item.id);
      });
      grid.appendChild(tile);
    }
  }

  function renderInspector() {
    const item = getFocusedItem();
    const isEn = state.lang === 'en';
    const params = getItemParams(item);
    const surfaces = item.computeSurfaces(params);
    const selEntry = state.selectedItems[item.id];
    const selectedCount = selEntry ? selEntry.surfaces.size : 0;

    document.getElementById('insp-ref').textContent = item.tableRef;
    document.getElementById('insp-mode').textContent = item.mode === 'cladding'
      ? (isEn ? 'Cladding 8.3.3' : '围护局部 8.3.3')
      : (isEn ? 'Main 8.3.1' : '主体结构 8.3.1');
    document.getElementById('insp-title').textContent = isEn ? item.titleEn : item.titleZh;
    document.getElementById('insp-diagram').innerHTML = item.renderSvg(params, surfaces);
    document.getElementById('insp-note').textContent = isEn ? item.notesEn : item.notesZh;
    document.getElementById('insp-surface-status').textContent = isEn
      ? `${selectedCount} / ${surfaces.length} active`
      : `已选 ${selectedCount} / ${surfaces.length} 面`;
    document.getElementById('insp-remove-item').disabled = selectedCount === 0;

    // Parameter controls
    const paramsHost = document.getElementById('insp-params');
    paramsHost.innerHTML = item.params.map(p => {
      const val = params[p.key];
      const lbl = isEn ? p.labelEn : p.labelZh;
      const isFull = item.params.length === 1 || p.type === 'select';
      if (p.type === 'select') {
        const optsHtml = p.options.map(o =>
          `<option value="${o.value}"${String(o.value) === String(val) ? ' selected' : ''}>${isEn ? o.labelEn : o.labelZh}</option>`
        ).join('');
        return `
          <label class="blueprint-param-row${isFull ? ' is-full' : ''}">
            <div class="blueprint-param-head"><span>${lbl}</span></div>
            <select data-param="${p.key}">${optsHtml}</select>
          </label>
        `;
      }
      return `
        <label class="blueprint-param-row${isFull ? ' is-full' : ''}">
          <div class="blueprint-param-head">
            <span>${lbl}</span>
            <strong data-param-readout="${p.key}">${val}</strong>
          </div>
          <input type="range" data-param="${p.key}" min="${p.min}" max="${p.max}" step="${p.step}" value="${val}" />
        </label>
      `;
    }).join('');

    paramsHost.querySelectorAll('[data-param]').forEach(inp => {
      const evt = inp.tagName === 'SELECT' ? 'change' : 'input';
      inp.addEventListener(evt, e => {
        const pKey = e.target.getAttribute('data-param');
        const rawVal = inp.tagName === 'SELECT' ? e.target.value : Number(e.target.value);
        setItemParam(item, pKey, rawVal);
        const nextParams = getItemParams(item);
        const nextSurfaces = item.computeSurfaces(nextParams);
        document.getElementById('insp-diagram').innerHTML = item.renderSvg(nextParams, nextSurfaces);
        const ro = paramsHost.querySelector(`[data-param-readout="${pKey}"]`);
        if (ro) ro.textContent = rawVal;
        updateInspectorSurfaceReadouts(item, nextSurfaces);
        recomputeAndRender();
      });
    });

    renderInspectorSurfaces(item, surfaces);
  }

  function escHtml(str) {
    return String(str == null ? '' : str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function formatInspectorMuLabel(s, ev) {
    const rawTxt = CATALOG.fmtMu(s.mu);
    if (Math.abs(ev.muEffective - s.mu) > 1e-4) {
      return `${rawTxt} → ${CATALOG.fmtMu(ev.muEffective)}`;
    }
    return rawTxt;
  }

  function renderInspectorSurfaces(item, surfaces) {
    const isEn = state.lang === 'en';
    const selEntry = state.selectedItems[item.id];
    const host = document.getElementById('insp-surfaces');

    host.innerHTML = surfaces.map(s => {
      const checked = Boolean(selEntry && selEntry.surfaces.has(s.key));
      const ev = ENGINE.evaluateSurface(state.site, item, s);
      const muClass = ev.muEffective >= 0 ? 'mu-pos' : 'mu-neg';
      const lbl = isEn ? s.labelEn : s.labelZh;
      const wkText = `${ev.wk > 0 ? '+' : ''}${ev.wk.toFixed(2)} kN/m²`;
      const muChanged = Math.abs(ev.muEffective - s.mu) > 1e-4;
      const muTitle = muChanged
        ? (isEn
          ? `Diagram μ = ${CATALOG.fmtMu(s.mu)} → Effective ${ev.muSymbol} = ${CATALOG.fmtMu(ev.muEffective)} (see Output tab for full derivation)`
          : `图示 μ = ${CATALOG.fmtMu(s.mu)} → 有效 ${ev.muSymbol} = ${CATALOG.fmtMu(ev.muEffective)}（详见计算与输出页步骤）`)
        : '';
      return `
        <button type="button" class="surface-toggle-btn${checked ? ' is-checked' : ''}" data-surface="${s.key}" aria-pressed="${checked ? 'true' : 'false'}" title="${escHtml(muTitle || lbl)}">
          <span class="surf-left">
            <span class="surf-led" aria-hidden="true"></span>
            <span class="surf-name">${escHtml(lbl)}</span>
          </span>
          <span class="surf-telemetry">
            <span class="surface-mu ${muClass}">${formatInspectorMuLabel(s, ev)}</span>
            <span class="surface-wk">${wkText}</span>
          </span>
        </button>
      `;
    }).join('');

    host.querySelectorAll('[data-surface]').forEach(btn => {
      btn.addEventListener('click', () => {
        const skey = btn.getAttribute('data-surface');
        const params = getItemParams(item);
        if (!state.selectedItems[item.id]) {
          state.selectedItems[item.id] = { params: { ...params }, surfaces: new Set() };
        }
        if (state.selectedItems[item.id].surfaces.has(skey)) {
          state.selectedItems[item.id].surfaces.delete(skey);
        } else {
          state.selectedItems[item.id].surfaces.add(skey);
        }
        if (state.selectedItems[item.id].surfaces.size === 0) {
          delete state.selectedItems[item.id];
        }
        renderIconGrid();
        renderInspector();
        recomputeAndRender();
      });
    });
  }

  function updateInspectorSurfaceReadouts(item, surfaces) {
    const host = document.getElementById('insp-surfaces');
    if (!host) return;
    const btns = host.querySelectorAll('[data-surface]');
    if (btns.length !== surfaces.length) {
      renderInspectorSurfaces(item, surfaces);
      return;
    }
    surfaces.forEach((s, idx) => {
      const btn = btns[idx];
      if (!btn) return;
      const ev = ENGINE.evaluateSurface(state.site, item, s);
      const muSpan = btn.querySelector('.surface-mu');
      const wkSpan = btn.querySelector('.surface-wk');
      if (muSpan) {
        muSpan.textContent = formatInspectorMuLabel(s, ev);
        muSpan.className = `surface-mu ${ev.muEffective >= 0 ? 'mu-pos' : 'mu-neg'}`;
      }
      if (wkSpan) {
        wkSpan.textContent = `${ev.wk > 0 ? '+' : ''}${ev.wk.toFixed(2)} kN/m²`;
      }
    });
  }

  function renderLoadoutDock() {
    const host = document.getElementById('loadout-chips');
    const isEn = state.lang === 'en';
    const chips = [];

    for (const item of CATALOG.SHAPE_CATALOG) {
      const sel = state.selectedItems[item.id];
      if (!sel || sel.surfaces.size === 0) continue;
      const isFocused = state.focusedItemId === item.id;
      const name = shortTitleOf(item, isEn);
      chips.push(`
        <span class="loadout-chip${isFocused ? ' is-focused' : ''}">
          <button type="button" class="loadout-chip-btn" data-chip-focus="${item.id}">
            <span>${shortCodeOf(item)} ${name}</span>
            <span class="chip-count">${isEn ? sel.surfaces.size : `${sel.surfaces.size}面`}</span>
          </button>
          <button type="button" class="chip-remove" data-chip-remove="${item.id}" aria-label="Remove ${name}">×</button>
        </span>
      `);
    }

    for (const c of state.customEntries) {
      chips.push(`
        <span class="loadout-chip">
          <span class="loadout-chip-btn">
            <span>${c.name}</span>
            <span class="chip-count">${CATALOG.fmtMu(c.mu)}</span>
          </span>
          <button type="button" class="chip-remove" data-custom-remove="${c.id}" aria-label="Remove ${c.name}">×</button>
        </span>
      `);
    }

    host.innerHTML = chips.length
      ? chips.join('')
      : `<span class="loadout-empty-note">${isEn ? 'No surfaces selected yet. Click an icon above to add surfaces.' : '清单为空，请点击上方小图标并在右侧点选受力面。'}</span>`;

    host.querySelectorAll('[data-chip-focus]').forEach(btn => {
      btn.addEventListener('click', () => {
        focusItem(btn.getAttribute('data-chip-focus'));
      });
    });
    host.querySelectorAll('[data-chip-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        delete state.selectedItems[btn.getAttribute('data-chip-remove')];
        renderIconGrid();
        renderInspector();
        recomputeAndRender();
      });
    });
    host.querySelectorAll('[data-custom-remove]').forEach(btn => {
      btn.addEventListener('click', () => {
        const cid = btn.getAttribute('data-custom-remove');
        state.customEntries = state.customEntries.filter(c => c.id !== cid);
        recomputeAndRender();
      });
    });
  }

  /* ============================================================
     LUMINOUS DARK HEIGHT PROFILE SVG
     ============================================================ */
  function renderProfileChart(series) {
    const host = document.getElementById('profile-svg-host');
    const isEn = state.lang === 'en';
    const W = 400;
    const H = 296;
    const pad = { l: 44, r: 18, t: 36, b: 36 };
    const iw = W - pad.l - pad.r;
    const ih = H - pad.t - pad.b;

    const maxZ = Math.max(10, state.site.H_bldg);
    const maxVal = Math.max(2.5, ...series.map(pt => pt.muZEff));

    const xOf = v => pad.l + (v / maxVal) * iw;
    const yOf = z => pad.t + ih - (z / maxZ) * ih;

    const flatPts = series.map(pt => `${xOf(pt.muZFlat).toFixed(1)},${yOf(pt.z).toFixed(1)}`).join(' ');
    const effPts = series.map(pt => `${xOf(pt.muZEff).toFixed(1)},${yOf(pt.z).toFixed(1)}`).join(' ');
    const areaPath = `M${xOf(0).toFixed(1)},${yOf(series[0].z).toFixed(1)} ` +
      series.map(pt => `L${xOf(pt.muZEff).toFixed(1)},${yOf(pt.z).toFixed(1)}`).join(' ') +
      ` L${xOf(0).toFixed(1)},${yOf(series[series.length - 1].z).toFixed(1)} Z`;

    const zMark = state.site.z;
    const curPt = series.reduce((best, pt) => Math.abs(pt.z - zMark) < Math.abs(best.z - zMark) ? pt : best, series[0]);
    const cx = xOf(curPt.muZEff).toFixed(1);
    const cy = yOf(curPt.z).toFixed(1);

    let gridLines = '';
    for (let i = 0; i <= 4; i++) {
      const zv = (maxZ * i) / 4;
      const yy = yOf(zv);
      gridLines += `<line x1="${pad.l}" y1="${yy}" x2="${W - pad.r}" y2="${yy}" stroke="#E6E3DC" stroke-width="1"/>`;
      gridLines += `<text x="${pad.l - 7}" y="${yy + 3}" text-anchor="end" font-size="10.5" fill="#5F5C55">${zv.toFixed(0)}m</text>`;
    }
    const stepX = maxVal > 6 ? 2 : 1;
    for (let v = 0; v <= Math.floor(maxVal); v += stepX) {
      const xx = xOf(v);
      gridLines += `<line x1="${xx}" y1="${pad.t}" x2="${xx}" y2="${H - pad.b}" stroke="#E6E3DC" stroke-width="1"/>`;
      gridLines += `<text x="${xx}" y="${H - pad.b + 16}" text-anchor="middle" font-size="10.5" fill="#5F5C55">${v.toFixed(1)}</text>`;
    }

    host.innerHTML = `
      <svg viewBox="0 0 ${W} ${H}" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <linearGradient id="effAreaGrad" x1="0" y1="0" x2="1" y2="0">
            <stop offset="0%" stop-color="#1F4E79" stop-opacity="0.03"/>
            <stop offset="100%" stop-color="#1F4E79" stop-opacity="0.16"/>
          </linearGradient>
        </defs>
        <line x1="${pad.l}" y1="14" x2="${pad.l + 18}" y2="14" stroke="#1F4E79" stroke-width="2.4"/>
        <text x="${pad.l + 24}" y="17.5" text-anchor="start" font-size="10.5" font-weight="700" fill="#1F4E79">${isEn ? 'Solid: η·μ_z' : '实线: 修正 η·μ_z'}</text>
        <line x1="${W - pad.r - 114}" y1="14" x2="${W - pad.r - 96}" y2="14" stroke="#8D8980" stroke-width="1.6" stroke-dasharray="4,3"/>
        <text x="${W - pad.r}" y="17.5" text-anchor="end" font-size="10.5" font-weight="600" fill="#5F5C55">${isEn ? 'Dashed: Flat μ_z' : '虚线: 平坦 μ_z'}</text>
        ${gridLines}
        <line x1="${pad.l}" y1="${pad.t}" x2="${pad.l}" y2="${H - pad.b}" stroke="#B8B3A8" stroke-width="1.2"/>
        <line x1="${pad.l}" y1="${H - pad.b}" x2="${W - pad.r}" y2="${H - pad.b}" stroke="#B8B3A8" stroke-width="1.2"/>
        <path d="${areaPath}" fill="url(#effAreaGrad)"/>
        <polyline fill="none" stroke="#8D8980" stroke-width="1.6" stroke-dasharray="5,4" points="${flatPts}"/>
        <polyline fill="none" stroke="#1F4E79" stroke-width="2.4" points="${effPts}"/>
        <line x1="${pad.l}" y1="${cy}" x2="${cx}" y2="${cy}" stroke="rgba(185,58,43,0.45)" stroke-width="1" stroke-dasharray="3,3"/>
        <circle cx="${cx}" cy="${cy}" r="7" fill="rgba(185,58,43,0.16)"/>
        <circle cx="${cx}" cy="${cy}" r="4" fill="#B93A2B" stroke="#FFFFFF" stroke-width="1.5"/>
        <text x="${W / 2}" y="${H - 5}" text-anchor="middle" font-size="10.5" fill="#5F5C55">${isEn ? 'Exposure Coefficient (μ_z vs η·μ_z)' : '风压高度变化系数 (μ_z 与 η·μ_z)'}</text>
      </svg>
    `;
    document.getElementById('profile-meta-note').textContent = `z=${state.site.z}m · μ_z=${curPt.muZFlat.toFixed(2)} · η·μ_z=${curPt.muZEff.toFixed(2)}`;
  }

  /* ============================================================
     RECOMPUTE & FULL SYNC
     ============================================================ */
  function recomputeAndRender() {
    const pInfo = ENGINE.calcBasicWindPressure(state.site);
    state.site.w0 = pInfo.w0;
    const roughness = state.site.topo.type === 'offshore' ? 'A' : state.site.roughness;
    const rMeta = DATA.ROUGHNESS_META[roughness];
    const muZFlat = ENGINE.calcMuZ(state.site.z, roughness);
    const topoRes = ENGINE.calcTopoEta(state.site.topo, state.site.z);
    const muZEff = muZFlat * topoRes.eta;
    const speedInfo = ENGINE.calcWindSpeed(
      muZEff * pInfo.w0,
      (state.site.altitude || 0) + (topoRes.groundElev || 0) + state.site.z
    );

    // Sync Stage HUD & Tab 2 Mini Telemetry
    document.getElementById('hud-w0').textContent = `${pInfo.w0.toFixed(2)} kN/m²`;
    document.getElementById('hud-muz').textContent = muZFlat.toFixed(2);
    document.getElementById('hud-eta').textContent = topoRes.eta.toFixed(2);
    document.getElementById('hud-eff').textContent = muZEff.toFixed(2);
    document.getElementById('hud-vz').textContent = `${speedInfo.speed.toFixed(1)} m/s`;
    document.getElementById('param-w0-val').textContent = pInfo.w0.toFixed(2);
    document.getElementById('param-muz-val').textContent = muZFlat.toFixed(2);
    document.getElementById('param-eta-val').textContent = topoRes.eta.toFixed(2);

    document.getElementById('topo-formula-line').textContent = topoRes.formulaText;
    const clauseTag = document.getElementById('topo-clause-tag');
    if (clauseTag) clauseTag.textContent = topoRes.clause || '8.2.2';
    document.getElementById('roughness-desc').textContent = state.lang === 'en' ? rMeta.nameEn : rMeta.nameZh;

    // Clause 8.1.2 warning
    const warnEl = document.getElementById('w0-warning');
    if (pInfo.below030) {
      warnEl.hidden = false;
      warnEl.textContent = state.lang === 'en'
        ? `Raw w₀=${pInfo.rawW0.toFixed(2)} < 0.30; clamped to 0.30 kN/m² per Clause 8.1.2.`
        : `第8.1.2条强制规定: 50年以上基本风压不得小于 0.30 kN/m²（已从 ${pInfo.rawW0.toFixed(2)} 自动控制为 0.30）。`;
    } else {
      warnEl.hidden = true;
    }

    if (state.site.useCity) {
      document.getElementById('manual-w0-input').value = pInfo.w0.toFixed(2);
    }

    // Highlight roughness, topo & snap controls across both Tab 1 & Tab 2
    document.querySelectorAll('[data-roughness]').forEach(btn => {
      btn.classList.toggle('is-active', btn.getAttribute('data-roughness') === roughness);
    });
    document.querySelectorAll('[data-topo]').forEach(btn => {
      btn.classList.toggle('is-active', btn.getAttribute('data-topo') === state.site.topo.type);
    });
    document.querySelectorAll('[data-pos]').forEach(btn => {
      btn.classList.toggle('is-active', Math.abs(Number(btn.getAttribute('data-pos')) - state.site.topo.pos) < 0.08);
    });

    // Refresh inspector surface live w_k values
    const focused = getFocusedItem();
    if (focused) {
      updateInspectorSurfaceReadouts(focused, focused.computeSurfaces(getItemParams(focused)));
    }

    // Build rows from selectedItems + customEntries
    const rows = [];
    for (const item of CATALOG.SHAPE_CATALOG) {
      const sel = state.selectedItems[item.id];
      if (!sel || sel.surfaces.size === 0) continue;
      const surfaces = item.computeSurfaces(sel.params);
      for (const s of surfaces) {
        if (!sel.surfaces.has(s.key)) continue;
        rows.push({
          id: `${item.id}::${s.key}`,
          item,
          surface: s,
          eval: ENGINE.evaluateSurface(state.site, item, s)
        });
      }
    }
    for (const c of state.customEntries) {
      rows.push({
        id: c.id,
        item: { id: c.id, tableRef: '自定义', mode: state.site.calcTrack, titleZh: c.name, titleEn: c.name },
        surface: { key: 'custom', labelZh: c.name, labelEn: c.name, mu: c.mu, isRoof: c.isRoof },
        eval: ENGINE.evaluateSurface(state.site, { mode: state.site.calcTrack }, { mu: c.mu, isRoof: c.isRoof })
      });
    }
    lastRows = rows;

    // Header badge + Loadout Dock summary
    const navCount = document.getElementById('nav-loadout-count');
    if (navCount) navCount.textContent = String(rows.length);

    const itemCount = Object.keys(state.selectedItems).length + state.customEntries.length;
    const maxPos = rows.reduce((best, r) => (r.eval.wk >= 0 && (!best || r.eval.wk > best.eval.wk) ? r : best), null);
    const maxNeg = rows.reduce((best, r) => (r.eval.wk < 0 && (!best || r.eval.wk < best.eval.wk) ? r : best), null);

    document.getElementById('selection-count-text').textContent = state.lang === 'en'
      ? `${itemCount} types · ${rows.length} surfaces`
      : `已选 ${itemCount} 类体型 · ${rows.length} 个受力面`;
    document.getElementById('selection-envelope-text').textContent =
      `+${maxPos ? maxPos.eval.wk.toFixed(2) : '0.00'} / ${maxNeg ? maxNeg.eval.wk.toFixed(2) : '0.00'} kN/m²`;

    renderLoadoutDock();
    renderStageShapeControls();

    // Governing KPI Strip
    document.getElementById('env-pos').textContent = maxPos ? `+${maxPos.eval.wk.toFixed(3)} kN/m²` : '0.000 kN/m²';
    document.getElementById('env-neg').textContent = maxNeg ? `${maxNeg.eval.wk.toFixed(3)} kN/m²` : '0.000 kN/m²';
    const maxAbs = Math.max(maxPos ? maxPos.eval.wk : 0, maxNeg ? Math.abs(maxNeg.eval.wk) : 0);
    document.getElementById('env-comb').textContent = `${(0.6 * maxAbs).toFixed(3)} kN/m²`;
    document.getElementById('env-freq').textContent = `${(0.4 * maxAbs).toFixed(3)} kN/m²`;

    // Wind Load Schedule Table + Expandable Calculation Procedure
    renderScheduleTable(rows);

    renderProfileChart(ENGINE.calcProfileSeries(state.site));
    renderExportPreview();
    scheduleSlideSnapshotRefresh();
  }

  function renderCalculationDrawerHtml(r) {
    const isEn = state.lang === 'en';
    const steps = ENGINE.buildCalculationSteps(state.site, r.item, r.surface, r.eval, state.lang);
    const trackBadge = r.eval.track === 'cladding'
      ? (isEn ? 'Cladding Track · Eq. (8.1.1-2)' : '围护结构轨道 · 式(8.1.1-2)')
      : (isEn ? 'Main Structure Track · Eq. (8.1.1-1)' : '主体结构轨道 · 式(8.1.1-1)');
    const surfName = isEn ? r.surface.labelEn : r.surface.labelZh;
    const itemName = isEn ? (r.item.titleEn || r.item.titleZh) : r.item.titleZh;
    const cardsHtml = steps.map((st, idx) => {
      const valClass = st.id === 'wk' || st.id === 'mu'
        ? (r.eval.wk >= 0 ? 'val-pos' : 'val-neg')
        : '';
      return `
        <div class="calc-step-card" data-step="${st.id}">
          <div class="calc-step-head">
            <span class="calc-step-num">${idx + 1}</span>
            <span class="calc-step-title">${escHtml(st.title)}</span>
            <span class="calc-step-clause">${escHtml(st.clause)}</span>
            <span class="calc-step-result ${valClass}">${escHtml(st.resultLabel)} = <strong>${escHtml(st.resultValue)}</strong></span>
          </div>
          <div class="calc-step-lines">
            ${st.lines.map(ln => `<div class="calc-step-line">${escHtml(ln)}</div>`).join('')}
          </div>
        </div>
      `;
    }).join('');
    return `
      <div class="calc-steps-drawer">
        <div class="calc-drawer-banner">
          <span class="calc-drawer-title">${escHtml(r.item.tableRef)} · ${escHtml(itemName)} — <strong>${escHtml(surfName)}</strong></span>
          <span class="calc-drawer-track">${escHtml(trackBadge)} · z = ${r.eval.zEval.toFixed(1)} m</span>
        </div>
        <div class="calc-steps-grid">${cardsHtml}</div>
      </div>
    `;
  }

  function updateToggleAllStepsButton(rows) {
    const btn = document.getElementById('toggle-all-steps-btn');
    if (!btn) return;
    const dict = I18N[state.lang] || I18N.zh;
    const allExpanded = rows.length > 0 && rows.every(r => state.expandedRows.has(r.id));
    btn.textContent = allExpanded ? dict.btnCollapseAllSteps : dict.btnExpandAllSteps;
    btn.disabled = rows.length === 0;
  }

  function renderScheduleTable(rows) {
    const validIds = new Set(rows.map(r => r.id));
    for (const id of Array.from(state.expandedRows)) {
      if (!validIds.has(id)) state.expandedRows.delete(id);
    }
    if (!state.expandedRowsSeeded && rows.length > 0) {
      state.expandedRows.add(rows[0].id);
      state.expandedRowsSeeded = true;
    }

    const maxScale = Math.max(0.5, ...rows.map(r => Math.abs(r.eval.wk)));
    const tbody = document.getElementById('schedule-tbody');
    const isEn = state.lang === 'en';
    tbody.innerHTML = rows.map(r => {
      const wk = r.eval.wk;
      const pct = Math.min(48, Math.round((Math.abs(wk) / maxScale) * 46));
      const isPos = wk >= 0;
      const barStyle = isPos ? `left:50%;width:${pct}%;` : `right:50%;width:${pct}%;`;
      const surfName = isEn ? r.surface.labelEn : r.surface.labelZh;
      const codeShort = r.item.id === '8.3.3-protrude' ? '8.3.3(2)' : (r.item.id.startsWith('8.3.') ? `表${r.item.id}` : r.item.tableRef);
      const isExpanded = state.expandedRows.has(r.id);
      const muDiffers = Math.abs(r.eval.muEffective - r.eval.muRaw) > 1e-4;
      const muCellHtml = muDiffers
        ? `<span class="mu-eff-val">${CATALOG.fmtMu(r.eval.muEffective)}</span><span class="mu-raw-sub" title="${isEn ? 'Raw diagram shape factor' : '图示原始体型系数'}">← ${CATALOG.fmtMu(r.eval.muRaw)}</span>`
        : CATALOG.fmtMu(r.eval.muEffective);

      const mainRow = `
        <tr class="schedule-data-row${isExpanded ? ' is-expanded' : ''}" data-row-id="${escHtml(r.id)}">
          <td class="col-exp">
            <button type="button" class="row-expand-btn" data-toggle-row="${escHtml(r.id)}" aria-expanded="${isExpanded ? 'true' : 'false'}" title="${isEn ? 'Toggle calculation steps' : '展开/收起计算过程'}">${isExpanded ? '▾' : '▸'}</button>
          </td>
          <td class="cell-code" title="${escHtml(r.item.tableRef)}">${escHtml(codeShort)}</td>
          <td class="cell-surface" title="${escHtml(surfName)}">${escHtml(surfName)}</td>
          <td class="num cell-mu ${isPos ? 'val-pos' : 'val-neg'}">${muCellHtml}</td>
          <td class="num">${r.eval.dynamicFactor.toFixed(2)}</td>
          <td class="num">${r.eval.muZFlat.toFixed(2)}</td>
          <td class="num">${r.eval.eta.toFixed(2)}</td>
          <td class="num ${isPos ? 'val-pos' : 'val-neg'}"><strong>${(wk > 0 ? '+' : '') + wk.toFixed(3)}</strong></td>
          <td class="num">${(r.eval.wd > 0 ? '+' : '') + r.eval.wd.toFixed(3)}</td>
          <td><div class="pressure-bar-track"><div class="pressure-bar-fill ${isPos ? 'is-pos' : 'is-neg'}" style="${barStyle}"></div></div></td>
          <td class="col-act"><button type="button" class="row-remove-btn" data-remove="${escHtml(r.id)}" aria-label="Remove">×</button></td>
        </tr>
      `;
      const detailRow = isExpanded
        ? `<tr class="calc-detail-row"><td colspan="11">${renderCalculationDrawerHtml(r)}</td></tr>`
        : '';
      return mainRow + detailRow;
    }).join('') || `<tr><td colspan="11" style="text-align:center;color:var(--muted);padding:18px;">${isEn ? 'Select surfaces in the Parameters tab.' : '请在「参数与体型」页选择至少一个受力面'}</td></tr>`;

    updateToggleAllStepsButton(rows);

    tbody.querySelectorAll('tr.schedule-data-row').forEach(tr => {
      tr.addEventListener('click', e => {
        if (e.target.closest('[data-remove]')) return;
        const rid = tr.getAttribute('data-row-id');
        if (state.expandedRows.has(rid)) state.expandedRows.delete(rid);
        else state.expandedRows.add(rid);
        renderScheduleTable(lastRows);
      });
    });

    tbody.querySelectorAll('[data-remove]').forEach(btn => {
      btn.addEventListener('click', e => {
        e.stopPropagation();
        const rid = btn.getAttribute('data-remove');
        state.expandedRows.delete(rid);
        if (rid.includes('::')) {
          const [itemId, skey] = rid.split('::');
          if (state.selectedItems[itemId]) {
            state.selectedItems[itemId].surfaces.delete(skey);
            if (state.selectedItems[itemId].surfaces.size === 0) delete state.selectedItems[itemId];
          }
          renderIconGrid();
          renderInspector();
        } else {
          state.customEntries = state.customEntries.filter(c => c.id !== rid);
        }
        recomputeAndRender();
      });
    });
  }

  function renderExportPreview() {
    const host = document.getElementById('export-preview-box');
    const themeSwitch = document.getElementById('slide-theme-switch');
    if (themeSwitch) themeSwitch.hidden = state.exportMode !== 'slide';

    const ctx = { site: state.site, rows: lastRows, meta: state.meta };
    if (state.exportMode === 'report') {
      host.innerHTML = REPORT.buildReportPreviewHtml(ctx);
    } else if (state.exportMode === 'slide') {
      const snap = stageController ? stageController.snapshotPixelCanvas() : null;
      const thumbUrl = snap ? snap.toDataURL('image/png') : '';
      host.innerHTML = REPORT.buildSlidePreviewHtml(ctx, thumbUrl, state.slideTheme);
    } else {
      const md = REPORT.buildMarkdown(ctx);
      host.innerHTML = `<pre class="markdown-pre"></pre>`;
      host.querySelector('pre').textContent = md;
    }
  }

  function scheduleSlideSnapshotRefresh() {
    if (snapRafId) cancelAnimationFrame(snapRafId);
    snapRafId = requestAnimationFrame(() => {
      snapRafId = requestAnimationFrame(() => {
        snapRafId = 0;
        if (state.exportMode !== 'slide' || !stageController) return;
        const img = document.getElementById('ppt-slide-snap-img');
        const snap = stageController.snapshotPixelCanvas();
        if (img && snap) {
          img.src = snap.toDataURL('image/png');
        }
      });
    });
  }

  function applyLanguage() {
    const dict = I18N[state.lang];
    document.querySelectorAll('[data-i18n]').forEach(el => {
      const key = el.getAttribute('data-i18n');
      if (dict[key]) el.textContent = dict[key];
    });
    document.documentElement.lang = state.lang === 'en' ? 'en' : 'zh-CN';
    buildCityDropdowns();
    populateQuickShapeSelect();
    renderTopoParamsControls();
    renderIconGrid();
    renderInspector();
    renderSavedConfigsList();
    recomputeAndRender();
  }

  function bindEvents() {
    // 3-Tab Game Switcher + Shortcuts
    document.querySelectorAll('#main-tab-bar .game-tab').forEach(btn => {
      btn.addEventListener('click', () => setActiveTab(btn.getAttribute('data-tab')));
    });
    document.getElementById('brand-home-btn').addEventListener('click', () => setActiveTab('stage'));
    document.getElementById('header-export-btn').addEventListener('click', () => setActiveTab('output'));
    document.getElementById('stage-shape-status-btn').addEventListener('click', () => setActiveTab('params'));
    document.getElementById('insp-preview-stage').addEventListener('click', () => setActiveTab('stage'));
    document.getElementById('jump-to-output-btn').addEventListener('click', () => setActiveTab('output'));
    document.getElementById('back-to-params-btn').addEventListener('click', () => setActiveTab('params'));
    document.getElementById('back-to-stage-btn').addEventListener('click', () => setActiveTab('stage'));

    const toggleAllStepsBtn = document.getElementById('toggle-all-steps-btn');
    if (toggleAllStepsBtn) {
      toggleAllStepsBtn.addEventListener('click', () => {
        const allExpanded = lastRows.length > 0 && lastRows.every(r => state.expandedRows.has(r.id));
        if (allExpanded) {
          state.expandedRows.clear();
        } else {
          lastRows.forEach(r => state.expandedRows.add(r.id));
        }
        state.expandedRowsSeeded = true;
        renderScheduleTable(lastRows);
      });
    }

    // Language switch
    document.querySelectorAll('[data-lang]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.lang = btn.getAttribute('data-lang');
        document.querySelectorAll('[data-lang]').forEach(b => b.classList.toggle('is-active', b === btn));
        applyLanguage();
      });
    });

    // Header mission preset select & Tab 2 preset buttons
    document.getElementById('header-preset-select').addEventListener('change', e => {
      initSelectionsPreset(e.target.value);
    });

    // Save & Load Parameter Settings Popover
    const savedBtn = document.getElementById('saved-configs-btn');
    const savedPopover = document.getElementById('saved-configs-popover');
    const savedClose = document.getElementById('saved-configs-close');
    const saveNameInp = document.getElementById('save-config-name');
    const saveNowBtn = document.getElementById('save-config-btn');
    const exportJsonBtn = document.getElementById('export-config-json-btn');
    const importJsonBtn = document.getElementById('import-config-json-btn');
    const importFileInp = document.getElementById('import-config-file');

    function setSavedPopoverOpen(open) {
      if (!savedPopover || !savedBtn) return;
      savedPopover.hidden = !open;
      savedBtn.setAttribute('aria-expanded', open ? 'true' : 'false');
      if (open) {
        if (saveNameInp && !saveNameInp.value.trim()) {
          saveNameInp.value = state.meta.projectName || '';
        }
        renderSavedConfigsList();
      }
    }

    if (savedBtn && savedPopover) {
      savedBtn.addEventListener('click', e => {
        e.stopPropagation();
        setSavedPopoverOpen(savedPopover.hidden);
      });
      if (savedClose) {
        savedClose.addEventListener('click', () => setSavedPopoverOpen(false));
      }
      document.addEventListener('click', e => {
        if (!savedPopover.hidden && !savedPopover.contains(e.target) && !savedBtn.contains(e.target)) {
          setSavedPopoverOpen(false);
        }
      });
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && !savedPopover.hidden) setSavedPopoverOpen(false);
      });
    }

    if (saveNowBtn) {
      const doSave = () => {
        const isEn = state.lang === 'en';
        const name = (saveNameInp ? saveNameInp.value.trim() : '') || state.meta.projectName || (isEn ? 'Saved Config' : '风荷载参数方案');
        const record = serializeCurrentSettings(name);
        const list = readSavedConfigs();
        list.unshift(record);
        if (list.length > 30) list.length = 30;
        if (writeSavedConfigs(list)) {
          if (saveNameInp) saveNameInp.value = '';
          renderSavedConfigsList();
          showSavedFeedback(isEn ? `Saved "${record.name}"` : `已保存方案「${record.name}」`);
        } else {
          showSavedFeedback(isEn ? 'Storage unavailable.' : '浏览器存储不可用，请使用导出 JSON。');
        }
      };
      saveNowBtn.addEventListener('click', doSave);
      if (saveNameInp) {
        saveNameInp.addEventListener('keydown', e => {
          if (e.key === 'Enter') { e.preventDefault(); doSave(); }
        });
      }
    }

    if (exportJsonBtn) {
      exportJsonBtn.addEventListener('click', () => {
        const isEn = state.lang === 'en';
        const name = (saveNameInp ? saveNameInp.value.trim() : '') || state.meta.projectName || 'windlab-config';
        const record = serializeCurrentSettings(name);
        const blob = new Blob([JSON.stringify(record, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${name.replace(/[\\/:*?"<>|]+/g, '_')}.windlab.json`;
        a.click();
        setTimeout(() => URL.revokeObjectURL(url), 1000);
        showSavedFeedback(isEn ? 'Exported JSON file.' : '已导出参数 JSON 文件');
      });
    }

    if (importJsonBtn && importFileInp) {
      importJsonBtn.addEventListener('click', () => importFileInp.click());
      importFileInp.addEventListener('change', e => {
        const isEn = state.lang === 'en';
        const file = e.target.files && e.target.files[0];
        if (!file) return;
        const reader = new FileReader();
        reader.onload = () => {
          try {
            const parsed = JSON.parse(String(reader.result || ''));
            if (applySavedSettings(parsed)) {
              const nm = (parsed && parsed.name) || file.name.replace(/\.json$/i, '');
              const list = readSavedConfigs();
              list.unshift(serializeCurrentSettings(nm));
              if (list.length > 30) list.length = 30;
              writeSavedConfigs(list);
              renderSavedConfigsList();
              showSavedFeedback(isEn ? `Imported "${nm}"` : `已导入方案「${nm}」`);
            } else {
              showSavedFeedback(isEn ? 'Invalid JSON format.' : 'JSON 格式无效');
            }
          } catch (_) {
            showSavedFeedback(isEn ? 'Failed to parse JSON.' : 'JSON 文件解析失败');
          }
          importFileInp.value = '';
        };
        reader.readAsText(file);
      });
    }
    document.querySelectorAll('.preset-btn[data-preset]').forEach(btn => {
      btn.addEventListener('click', () => {
        initSelectionsPreset(btn.getAttribute('data-preset'));
      });
    });

    // Quick live building shape select on Tab 1 bottom dock
    document.getElementById('stage-quick-shape').addEventListener('change', e => {
      focusItem(e.target.value);
    });

    document.querySelectorAll('[data-mood]').forEach(btn => {
      btn.addEventListener('click', () => setSceneMood(btn.getAttribute('data-mood')));
    });

    const resetViewBtn = document.getElementById('stage-reset-view-btn');
    if (resetViewBtn) {
      resetViewBtn.addEventListener('click', () => {
        if (stageController && typeof stageController.resetView === 'function') {
          stageController.resetView();
        }
      });
    }

    const dockToggleBtn = document.getElementById('stage-dock-toggle');
    const bottomDock = document.getElementById('stage-bottom-dock');
    if (dockToggleBtn && bottomDock) {
      dockToggleBtn.addEventListener('click', () => {
        const compact = bottomDock.classList.toggle('is-compact');
        dockToggleBtn.textContent = compact ? '▴' : '▾';
        dockToggleBtn.setAttribute('aria-expanded', compact ? 'false' : 'true');
      });
    }

    // Roughness controls (synced across Tab 1 & Tab 2)
    document.querySelectorAll('[data-roughness]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.site.roughness = btn.getAttribute('data-roughness');
        if (state.site.topo.type === 'offshore') {
          state.site.topo.type = 'flat';
          renderTopoParamsControls();
        }
        recomputeAndRender();
      });
    });

    // Topography mode controls (synced across Tab 1 & Tab 2)
    document.querySelectorAll('[data-topo]').forEach(btn => {
      btn.addEventListener('click', () => {
        state.site.topo.type = btn.getAttribute('data-topo');
        renderTopoParamsControls();
        recomputeAndRender();
      });
    });

    // Position snaps
    document.querySelectorAll('#topo-snap-group .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.site.topo.pos = Number(btn.getAttribute('data-pos'));
        recomputeAndRender();
      });
    });

    // Basic wind pressure
    document.getElementById('return-period-select').addEventListener('change', e => {
      state.site.returnPeriod = Number(e.target.value);
      recomputeAndRender();
    });
    document.getElementById('use-city-check').addEventListener('change', e => {
      state.site.useCity = e.target.checked;
      recomputeAndRender();
    });
    document.getElementById('manual-w0-input').addEventListener('input', e => {
      state.site.useCity = false;
      document.getElementById('use-city-check').checked = false;
      state.site.manualW0 = Number(e.target.value) || 0.30;
      recomputeAndRender();
    });

    // Building geometry & dynamics
    document.getElementById('bldg-h-input').addEventListener('input', e => {
      const H = Math.max(3, Number(e.target.value) || 20);
      state.site.H_bldg = H;
      if (state.site.z > H) {
        state.site.z = H;
        document.getElementById('bldg-z-input').value = H;
      }
      recomputeAndRender();
    });
    document.getElementById('bldg-z-input').addEventListener('input', e => {
      state.site.z = Math.max(0, Number(e.target.value) || 0);
      recomputeAndRender();
    });
    document.getElementById('bldg-b-input').addEventListener('input', e => {
      state.site.B = Math.max(2, Number(e.target.value) || 20);
      recomputeAndRender();
    });

    document.querySelectorAll('#calc-track-segmented .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.site.calcTrack = btn.getAttribute('data-track');
        syncSiteInputsToDom();
        recomputeAndRender();
      });
    });
    document.querySelectorAll('#gamma-w-segmented .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.site.gammaW = Number(btn.getAttribute('data-gamma'));
        syncSiteInputsToDom();
        recomputeAndRender();
      });
    });

    document.getElementById('bldg-t1-input').addEventListener('input', e => {
      state.site.T1 = Math.max(0.05, Number(e.target.value) || 0.2);
      recomputeAndRender();
    });
    document.getElementById('bldg-zeta-select').addEventListener('change', e => {
      state.site.zeta1 = Number(e.target.value);
      recomputeAndRender();
    });
    document.getElementById('est-t1-btn').addEventListener('click', () => {
      const t1 = ENGINE.estimatePeriodT1(state.site);
      state.site.T1 = Math.round(t1 * 100) / 100;
      document.getElementById('bldg-t1-input').value = state.site.T1;
      recomputeAndRender();
    });
    document.getElementById('clad-area-input').addEventListener('input', e => {
      state.site.claddingAreaA = Math.max(0.1, Number(e.target.value) || 1);
      recomputeAndRender();
    });
    document.getElementById('internal-mode-select').addEventListener('change', e => {
      state.site.internalMode = e.target.value;
      recomputeAndRender();
    });

    // Catalog filters & inspector quick actions
    document.querySelectorAll('#category-tabs .tab-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.catalogFilter.category = btn.getAttribute('data-cat');
        document.querySelectorAll('#category-tabs .tab-btn').forEach(b => b.classList.toggle('is-active', b === btn));
        renderIconGrid();
      });
    });
    document.getElementById('shape-search-input').addEventListener('input', e => {
      state.catalogFilter.search = e.target.value;
      renderIconGrid();
    });
    document.getElementById('clear-selection-btn').addEventListener('click', () => {
      state.selectedItems = {};
      state.customEntries = [];
      renderIconGrid();
      renderInspector();
      recomputeAndRender();
    });

    document.getElementById('insp-select-all').addEventListener('click', () => {
      const item = getFocusedItem();
      const params = getItemParams(item);
      const surfaces = item.computeSurfaces(params);
      state.selectedItems[item.id] = { params: { ...params }, surfaces: new Set(surfaces.map(s => s.key)) };
      renderIconGrid();
      renderInspector();
      recomputeAndRender();
    });
    document.getElementById('insp-remove-item').addEventListener('click', () => {
      const item = getFocusedItem();
      delete state.selectedItems[item.id];
      renderIconGrid();
      renderInspector();
      recomputeAndRender();
    });

    document.getElementById('add-custom-btn').addEventListener('click', () => {
      const name = document.getElementById('custom-name-input').value.trim() || '自定义部位';
      const mu = Number(document.getElementById('custom-mu-input').value);
      const isRoof = document.getElementById('custom-roof-check').checked;
      if (!Number.isFinite(mu)) return;
      state.customEntries.push({ id: `custom-${Date.now()}`, name, mu, isRoof });
      document.getElementById('custom-name-input').value = '';
      recomputeAndRender();
    });

    // Export studio
    document.getElementById('meta-date-input').value = state.meta.date;
    document.getElementById('meta-project-input').addEventListener('input', e => {
      state.meta.projectName = e.target.value;
      renderExportPreview();
    });
    document.getElementById('meta-engineer-input').addEventListener('input', e => {
      state.meta.engineer = e.target.value;
      renderExportPreview();
    });
    document.getElementById('meta-date-input').addEventListener('change', e => {
      state.meta.date = e.target.value;
      renderExportPreview();
    });

    document.querySelectorAll('#export-mode-tabs .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.exportMode = btn.getAttribute('data-export');
        document.querySelectorAll('#export-mode-tabs .seg-btn').forEach(b => b.classList.toggle('is-active', b === btn));
        renderExportPreview();
        scheduleSlideSnapshotRefresh();
      });
    });

    document.querySelectorAll('#slide-theme-switch .seg-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        state.slideTheme = btn.getAttribute('data-slide-theme');
        document.querySelectorAll('#slide-theme-switch .seg-btn').forEach(b => b.classList.toggle('is-active', b === btn));
        renderExportPreview();
      });
    });

    document.getElementById('copy-summary-btn').addEventListener('click', async () => {
      const ctx = { site: state.site, rows: lastRows, meta: state.meta };
      const md = REPORT.buildMarkdown(ctx);
      const html = REPORT.buildReportHtml(ctx);
      const ok = state.exportMode === 'markdown'
        ? await REPORT.copyRichHtml(md, md)
        : await REPORT.copyRichHtml(html, md);
      const fb = document.getElementById('copy-feedback');
      fb.textContent = ok
        ? (state.lang === 'en' ? 'Copied to clipboard! Paste formal table directly into Word, WPS, or PowerPoint.' : '已复制到剪贴板，可直接粘贴至 Word / WPS 计算书（白底正式表格）或 PowerPoint。')
        : (state.lang === 'en' ? 'Copy failed; please select preview text manually.' : '复制受限，请手动全选预览区域复制。');
      setTimeout(() => { fb.textContent = ''; }, 3600);
    });

    document.getElementById('download-png-btn').addEventListener('click', () => {
      const ctx = { site: state.site, rows: lastRows, meta: state.meta };
      const snap = stageController ? stageController.snapshotPixelCanvas() : null;
      REPORT.exportSlidePng(ctx, snap, state.slideTheme);
    });

    document.getElementById('print-pdf-btn').addEventListener('click', () => {
      state.exportMode = 'report';
      document.querySelectorAll('#export-mode-tabs .seg-btn').forEach(b => {
        b.classList.toggle('is-active', b.getAttribute('data-export') === 'report');
      });
      renderExportPreview();
      window.print();
    });
  }

  function bootApp() {
    buildCityDropdowns();
    populateQuickShapeSelect();
    renderTopoParamsControls();
    bindEvents();

    const canvas = document.getElementById('terrain-canvas');
    const stageMod = root.GBWind && root.GBWind.TERRAIN_STAGE;
    if (stageMod && typeof stageMod.createStage === 'function') {
      stageController = stageMod.createStage(canvas, {
        getState: () => ({
          ...state.site,
          lang: state.lang,
          sceneMood: state.sceneMood,
          shapeVisual: getFocusedShapeVisual()
        }),
        onDragPosition: (pos) => {
          state.site.topo.pos = pos;
          recomputeAndRender();
        },
        onDragSeaDist: (km) => {
          state.site.topo.seaDistKm = km;
          renderTopoParamsControls();
          recomputeAndRender();
        }
      });
    }

    setActiveTab('stage');
    initSelectionsPreset('mountain_canopy');
    renderSavedConfigsList();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', bootApp);
  } else {
    bootApp();
  }
})(typeof globalThis !== 'undefined' ? globalThis : this);
