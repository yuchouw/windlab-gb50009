/**
 * Report & Presentation Export Module
 * Generates:
 *  - Clean formal white-background Rich HTML (Word/WPS pasteable)
 *  - Uniform dark-twilight calculation sheet preview (prints crisp black-on-white A4)
 *  - 16:9 Presentation Slide preview (warm twilight plum + solar amber OR light mode)
 *  - Crisp 1920x1080 Presentation Slide PNG embedding unblurred HD-2D pixel-art snapshot
 *  - Clean GFM Markdown summary
 */
(function (root) {
  'use strict';

  const DATA = root.GBWind.DATA;
  const ENGINE = root.GBWind.ENGINE;
  const CATALOG = root.GBWind.CATALOG;

  function roundHalfAway(v, d = 2) {
    const n = Number(v);
    if (!Number.isFinite(n)) return 0;
    const p = Math.pow(10, d);
    const sign = n < 0 ? -1 : 1;
    return (sign * Math.round(Math.abs(n) * p + 1e-9)) / p;
  }

  function fmt(v, d = 2) {
    return roundHalfAway(v, d).toFixed(d);
  }

  function fmtSigned(v, d = 2) {
    const r = roundHalfAway(v, d);
    if (Math.abs(r) < 1e-9) return (0).toFixed(d);
    return (r > 0 ? '+' : '') + r.toFixed(d);
  }

  function fmtMu(v) {
    if (CATALOG && typeof CATALOG.fmtMu === 'function') return CATALOG.fmtMu(v);
    return fmtSigned(v, 2);
  }

  function escapeHtml(str) {
    return String(str || '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }

  function topoTitle(topo, lang) {
    const mapZh = {
      flat: '平坦或稍有起伏地形 (第8.2.1条)',
      peak: '山峰地形 (第8.2.2条第1款, κ=2.2)',
      slope: '山坡地形 (第8.2.2条第1款, κ=1.4)',
      basin: '山间盆地/谷地闭塞地形 (第8.2.2条第2款)',
      gorge: '与风向一致的谷口/山口 (第8.2.2条第3款)',
      offshore: '远海海面及海岛 (第8.2.3条, 表8.2.3)'
    };
    const mapEn = {
      flat: 'Flat or gently rolling terrain (Clause 8.2.1)',
      peak: 'Mountain peak (Clause 8.2.2-1, κ=2.2)',
      slope: 'Escarpment / hill slope (Clause 8.2.2-1, κ=1.4)',
      basin: 'Sheltered basin / valley (Clause 8.2.2-2)',
      gorge: 'Wind-aligned gorge / pass (Clause 8.2.2-3)',
      offshore: 'Offshore sea / island (Clause 8.2.3, Table 8.2.3)'
    };
    return (lang === 'en' ? mapEn : mapZh)[topo.type] || topo.type;
  }

  function computeSummaryModel(ctx) {
    const { site, rows, meta } = ctx;
    const pInfo = ENGINE.calcBasicWindPressure(site);
    const roughness = site.topo.type === 'offshore' ? 'A' : site.roughness;
    const rMeta = DATA.ROUGHNESS_META[roughness];
    const muZFlat = ENGINE.calcMuZ(site.z, roughness);
    const topoRes = ENGINE.calcTopoEta(site.topo, site.z);
    const betaRes = ENGINE.calcBetaZ({ ...site, roughness }, site.z, pInfo.w0);
    const betaGz = ENGINE.calcBetaGz(site.z, roughness);
    const speedInfo = ENGINE.calcWindSpeed(
      muZFlat * topoRes.eta * pInfo.w0,
      (site.altitude || 0) + (topoRes.groundElev || 0) + site.z
    );

    let maxPos = null;
    let maxNeg = null;
    for (const r of rows) {
      if (r.eval.wk >= 0 && (!maxPos || r.eval.wk > maxPos.eval.wk)) maxPos = r;
      if (r.eval.wk < 0 && (!maxNeg || r.eval.wk < maxNeg.eval.wk)) maxNeg = r;
    }

    return {
      projectName: meta.projectName || '拟建工程风荷载计算',
      engineer: meta.engineer || '结构设计部',
      date: meta.date || new Date().toISOString().slice(0, 10),
      locationLabel: site.useCity && site.city ? `${site.city.province} · ${site.city.city}` : '自定义基本风压',
      pInfo,
      roughness,
      rMeta,
      muZFlat,
      topoRes,
      betaRes,
      betaGz,
      speedInfo,
      rows,
      maxPos,
      maxNeg
    };
  }

  /**
   * Formal white-background Rich HTML strictly for Word / WPS clipboard paste.
   */
  function buildReportHtml(ctx) {
    const m = computeSummaryModel(ctx);
    const s = ctx.site;
    const trRows = m.rows.map((r, idx) => `
      <tr>
        <td style="border:1px solid #CBD5E1;padding:6px 8px;text-align:center;">${idx + 1}</td>
        <td style="border:1px solid #CBD5E1;padding:6px 8px;">${escapeHtml(r.item.tableRef)} · ${escapeHtml(r.item.titleZh)}</td>
        <td style="border:1px solid #CBD5E1;padding:6px 8px;">${escapeHtml(r.surface.labelZh)}</td>
        <td style="border:1px solid #CBD5E1;padding:6px 8px;text-align:center;">${r.eval.track === 'cladding' ? '围护结构' : '主体结构'}</td>
        <td style="border:1px solid #CBD5E1;padding:6px 8px;text-align:right;">${fmtMu(r.eval.muEffective)}</td>
        <td style="border:1px solid #CBD5E1;padding:6px 8px;text-align:right;">${fmt(r.eval.dynamicFactor, 2)}</td>
        <td style="border:1px solid #CBD5E1;padding:6px 8px;text-align:right;">${fmt(r.eval.muZFlat, 2)}</td>
        <td style="border:1px solid #CBD5E1;padding:6px 8px;text-align:right;">${fmt(r.eval.eta, 2)}</td>
        <td style="border:1px solid #CBD5E1;padding:6px 8px;text-align:right;font-weight:700;color:${r.eval.wk >= 0 ? '#BE123C' : '#0F766E'};">${fmtSigned(r.eval.wk, 3)}</td>
        <td style="border:1px solid #CBD5E1;padding:6px 8px;text-align:right;font-weight:700;">${fmtSigned(r.eval.wd, 3)}</td>
      </tr>
    `).join('');

    const detailBlocks = m.rows.map((r, idx) => {
      const steps = ENGINE.buildCalculationSteps(s, r.item, r.surface, r.eval, 'zh');
      const itemsHtml = steps.map((st, sIdx) =>
        `<li style="margin:2px 0;"><strong>${sIdx + 1}. ${escapeHtml(st.title)} (${escapeHtml(st.clause)})</strong> → ${escapeHtml(st.resultLabel)} = <strong>${escapeHtml(st.resultValue)}</strong>：${escapeHtml(st.lines.join('；'))}</li>`
      ).join('');
      return `
        <div style="margin:6px 0 10px;padding:8px 10px;border:1px solid #E2E8F0;border-radius:4px;background:#F8FAFC;">
          <div style="font-size:12px;font-weight:700;color:#0F172A;margin-bottom:4px;">[${idx + 1}] ${escapeHtml(r.item.tableRef)} · ${escapeHtml(r.surface.labelZh)}（${r.eval.track === 'cladding' ? '围护结构' : '主体结构'}）</div>
          <ul style="margin:0;padding-left:18px;font-size:12px;color:#334155;">${itemsHtml}</ul>
        </div>
      `;
    }).join('');

    return `
      <div style="font-family:'Noto Sans SC','Microsoft YaHei',sans-serif;background:#FFFFFF;color:#0F172A;line-height:1.6;max-width:860px;padding:12px;">
        <h3 style="margin:0 0 6px;font-size:18px;border-bottom:2px solid #0284C7;padding-bottom:6px;color:#0F172A;">
          ${escapeHtml(m.projectName)} 风荷载计算书摘要 (GB 50009-2012)
        </h3>
        <p style="margin:0 0 12px;font-size:13px;color:#475569;">
          设计人员: ${escapeHtml(m.engineer)} | 日期: ${escapeHtml(m.date)} | 地点: ${escapeHtml(m.locationLabel)} | 荷载分项系数 γ_W = ${fmt(s.gammaW, 1)}
        </p>

        <h4 style="margin:12px 0 6px;font-size:14px;color:#0284C7;">1. 基本风压与场地地形参数</h4>
        <ul style="margin:0 0 10px;padding-left:20px;font-size:13px;color:#1E293B;">
          <li>重现期 R = ${m.pInfo.returnPeriod} 年，基本风压 w_0 = ${fmt(m.pInfo.w0, 2)} kN/m²（第8.1.2条${m.pInfo.below030 ? '，已按不小于 0.30 kN/m² 控制' : ''}）</li>
          <li>地面粗糙度类别: ${escapeHtml(m.rMeta.nameZh)}，计算高度 z = ${fmt(s.z, 1)} m，表8.2.1风压高度变化系数 μ_z = ${fmt(m.muZFlat, 3)}</li>
          <li>地形条件: ${escapeHtml(topoTitle(s.topo, 'zh'))}，地形修正系数 ${escapeHtml(m.topoRes.formulaText)}，有效高度变化系数 η·μ_z = ${fmt(m.muZFlat * m.topoRes.eta, 3)}（等效风速 v_z = ${fmt(m.speedInfo.speed, 1)} m/s）</li>
          <li>顺风向风振系数: ${m.betaRes.applied ? `触发第8.4.1条，T_1 = ${fmt(s.T1, 2)} s，阻尼比 ζ_1 = ${fmt(s.zeta1, 2)}，β_z = ${fmt(m.betaRes.betaZ, 3)} (R=${fmt(m.betaRes.R, 3)}, B_z=${fmt(m.betaRes.Bz, 3)})` : '未触发第8.4.1条，取 β_z = 1.000'}；围护阵风系数 β_gz = ${fmt(m.betaGz, 2)}（表8.6.1）</li>
        </ul>

        <h4 style="margin:12px 0 6px;font-size:14px;color:#0284C7;">2. 多部位风荷载计算汇总表</h4>
        <table style="border-collapse:collapse;width:100%;font-size:12px;margin-bottom:10px;background:#FFFFFF;color:#0F172A;">
          <thead>
            <tr style="background:#EFF6FF;color:#0F172A;">
              <th style="border:1px solid #CBD5E1;padding:6px 8px;">序号</th>
              <th style="border:1px solid #CBD5E1;padding:6px 8px;text-align:left;">规范条文及类别</th>
              <th style="border:1px solid #CBD5E1;padding:6px 8px;text-align:left;">受力面/区段</th>
              <th style="border:1px solid #CBD5E1;padding:6px 8px;">计算轨</th>
              <th style="border:1px solid #CBD5E1;padding:6px 8px;text-align:right;">μ_s / μ_sl</th>
              <th style="border:1px solid #CBD5E1;padding:6px 8px;text-align:right;">β_z / β_gz</th>
              <th style="border:1px solid #CBD5E1;padding:6px 8px;text-align:right;">μ_z</th>
              <th style="border:1px solid #CBD5E1;padding:6px 8px;text-align:right;">η</th>
              <th style="border:1px solid #CBD5E1;padding:6px 8px;text-align:right;">标准值 w_k (kN/m²)</th>
              <th style="border:1px solid #CBD5E1;padding:6px 8px;text-align:right;">设计值 w_d (kN/m²)</th>
            </tr>
          </thead>
          <tbody>
            ${trRows || '<tr><td colspan="10" style="border:1px solid #CBD5E1;padding:10px;text-align:center;">请先在参数与体型页选择至少一个受力面</td></tr>'}
          </tbody>
        </table>

        ${detailBlocks ? `<h4 style="margin:12px 0 6px;font-size:14px;color:#0284C7;">3. 各部位计算过程明细</h4>${detailBlocks}` : ''}

        <p style="margin:8px 0 0;font-size:12px;color:#475569;">
          控制工况包络: 最大正压 w_k = ${m.maxPos ? fmtSigned(m.maxPos.eval.wk, 3) + ' kN/m² (' + escapeHtml(m.maxPos.surface.labelZh) + ')' : '无'}；
          最大负压(吸力) w_k = ${m.maxNeg ? fmtSigned(m.maxNeg.eval.wk, 3) + ' kN/m² (' + escapeHtml(m.maxNeg.surface.labelZh) + ')' : '无'}。
          组合值系数 ψ_c = 0.60，频遇值系数 ψ_f = 0.40，准永久值系数 ψ_q = 0.00（第8.1.4条）。
        </p>
      </div>
    `;
  }

  /**
   * Uniform dark-themed on-screen report preview that turns clean black-on-white in @media print.
   */
  function buildReportPreviewHtml(ctx) {
    const m = computeSummaryModel(ctx);
    const s = ctx.site;
    const trRows = m.rows.map((r, idx) => `
      <tr>
        <td class="center">${idx + 1}</td>
        <td>${escapeHtml(r.item.tableRef)} · ${escapeHtml(r.item.titleZh)}</td>
        <td>${escapeHtml(r.surface.labelZh)}</td>
        <td class="center">${r.eval.track === 'cladding' ? '围护结构' : '主体结构'}</td>
        <td class="num">${fmtMu(r.eval.muEffective)}</td>
        <td class="num">${fmt(r.eval.dynamicFactor, 2)}</td>
        <td class="num">${fmt(r.eval.muZFlat, 2)}</td>
        <td class="num">${fmt(r.eval.eta, 2)}</td>
        <td class="num ${r.eval.wk >= 0 ? 'val-pos' : 'val-neg'}"><strong>${fmtSigned(r.eval.wk, 3)}</strong></td>
        <td class="num"><strong>${fmtSigned(r.eval.wd, 3)}</strong></td>
      </tr>
    `).join('');

    const previewDetails = m.rows.map((r, idx) => {
      const steps = ENGINE.buildCalculationSteps(s, r.item, r.surface, r.eval, 'zh');
      const itemsHtml = steps.map((st, sIdx) =>
        `<li><strong>${sIdx + 1}. ${escapeHtml(st.title)} (${escapeHtml(st.clause)})</strong> → ${escapeHtml(st.resultLabel)} = <strong>${escapeHtml(st.resultValue)}</strong>：${escapeHtml(st.lines.join('；'))}</li>`
      ).join('');
      return `
        <div class="calc-sheet-proc-block">
          <div class="calc-sheet-proc-title">[${idx + 1}] ${escapeHtml(r.item.tableRef)} · ${escapeHtml(r.surface.labelZh)}（${r.eval.track === 'cladding' ? '围护结构' : '主体结构'}）</div>
          <ul class="calc-sheet-list calc-sheet-proc-list">${itemsHtml}</ul>
        </div>
      `;
    }).join('');

    return `
      <div class="calc-sheet-preview">
        <div class="calc-sheet-banner">
          <h3>${escapeHtml(m.projectName)} · 风荷载计算书摘要 (GB 50009-2012)</h3>
          <span class="calc-sheet-note-pill">复制至 Word / 打印自动转为白底正式表格</span>
        </div>
        <p class="calc-sheet-meta">
          设计人员: ${escapeHtml(m.engineer)} | 日期: ${escapeHtml(m.date)} | 地点: ${escapeHtml(m.locationLabel)} | 分项系数 γ_W = ${fmt(s.gammaW, 1)}
        </p>

        <h4 class="calc-sheet-sec-title">1. 基本风压与场地地形参数</h4>
        <ul class="calc-sheet-list">
          <li>重现期 R = ${m.pInfo.returnPeriod} 年，基本风压 w_0 = ${fmt(m.pInfo.w0, 2)} kN/m²（第8.1.2条${m.pInfo.below030 ? '，已按不小于 0.30 kN/m² 控制' : ''}）</li>
          <li>地面粗糙度类别: ${escapeHtml(m.rMeta.nameZh)}，计算高度 z = ${fmt(s.z, 1)} m，表8.2.1风压高度变化系数 μ_z = ${fmt(m.muZFlat, 3)}</li>
          <li>地形条件: ${escapeHtml(topoTitle(s.topo, 'zh'))}，${escapeHtml(m.topoRes.formulaText)}，有效 η·μ_z = ${fmt(m.muZFlat * m.topoRes.eta, 3)}（等效风速 v_z = ${fmt(m.speedInfo.speed, 1)} m/s）</li>
          <li>顺风向风振系数: ${m.betaRes.applied ? `触发第8.4.1条，T_1 = ${fmt(s.T1, 2)} s，阻尼比 ζ_1 = ${fmt(s.zeta1, 2)}，β_z = ${fmt(m.betaRes.betaZ, 3)} (R=${fmt(m.betaRes.R, 3)}, B_z=${fmt(m.betaRes.Bz, 3)})` : '未触发第8.4.1条，取 β_z = 1.000'}；围护阵风系数 β_gz = ${fmt(m.betaGz, 2)}（表8.6.1）</li>
        </ul>

        <h4 class="calc-sheet-sec-title">2. 多部位风荷载计算汇总表</h4>
        <table class="calc-sheet-table">
          <thead>
            <tr>
              <th class="center">序号</th>
              <th>规范条文及类别</th>
              <th>受力面/区段</th>
              <th class="center">计算轨</th>
              <th class="num">μ_s/μ_sl</th>
              <th class="num">β</th>
              <th class="num">μ_z</th>
              <th class="num">η</th>
              <th class="num">w_k (kN/m²)</th>
              <th class="num">w_d (kN/m²)</th>
            </tr>
          </thead>
          <tbody>
            ${trRows || '<tr><td colspan="10" class="center">请先在参数与体型页选择至少一个受力面</td></tr>'}
          </tbody>
        </table>

        ${previewDetails ? `<h4 class="calc-sheet-sec-title">3. 各部位计算过程明细</h4>${previewDetails}` : ''}

        <p class="calc-sheet-foot">
          控制工况包络: 最大正压 w_k = ${m.maxPos ? fmtSigned(m.maxPos.eval.wk, 3) + ' kN/m² (' + escapeHtml(m.maxPos.surface.labelZh) + ')' : '无'}；
          最大负压(吸力) w_k = ${m.maxNeg ? fmtSigned(m.maxNeg.eval.wk, 3) + ' kN/m² (' + escapeHtml(m.maxNeg.surface.labelZh) + ')' : '无'}。
          组合值系数 ψ_c = 0.60，频遇值系数 ψ_f = 0.40，准永久值系数 ψ_q = 0.00（第8.1.4条）。
        </p>
      </div>
    `;
  }

  function buildMarkdown(ctx) {
    const m = computeSummaryModel(ctx);
    const s = ctx.site;
    const lines = [
      `## ${m.projectName} · 风荷载计算摘要 (GB 50009-2012)`,
      ``,
      `- **地点与基准**: ${m.locationLabel} | 重现期 R = ${m.pInfo.returnPeriod} 年 | 基本风压 w₀ = ${fmt(m.pInfo.w0, 2)} kN/m²`,
      `- **场地粗糙度与高度**: ${m.rMeta.shortZh} | 计算高度 z = ${fmt(s.z, 1)} m | μ_z = ${fmt(m.muZFlat, 3)}`,
      `- **地形修正**: ${topoTitle(s.topo, 'zh')} | η = ${fmt(m.topoRes.eta, 3)} | 等效 η·μ_z = ${fmt(m.muZFlat * m.topoRes.eta, 3)}`,
      `- **动力与阵风系数**: 主体 β_z = ${fmt(m.betaRes.betaZ, 3)} | 围护 β_gz = ${fmt(m.betaGz, 2)} | 分项系数 γ_W = ${fmt(s.gammaW, 1)}`,
      ``,
      `| # | 规范条款 | 受力部位 | μ_s/μ_sl | β | μ_z | η | w_k (kN/m²) | w_d (kN/m²) |`,
      `| :---: | :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: |`
    ];
    m.rows.forEach((r, idx) => {
      lines.push(
        `| ${idx + 1} | ${r.item.tableRef} ${r.item.titleZh} | ${r.surface.labelZh} | ${fmtMu(r.eval.muEffective)} | ${fmt(r.eval.dynamicFactor, 2)} | ${fmt(r.eval.muZFlat, 2)} | ${fmt(r.eval.eta, 2)} | **${fmtSigned(r.eval.wk, 3)}** | ${fmtSigned(r.eval.wd, 3)} |`
      );
    });
    if (m.rows.length > 0) {
      lines.push('');
      lines.push('### 各部位计算过程明细');
      m.rows.forEach((r, idx) => {
        lines.push('');
        lines.push(`#### [${idx + 1}] ${r.item.tableRef} · ${r.surface.labelZh}（${r.eval.track === 'cladding' ? '围护结构' : '主体结构'}）`);
        const steps = ENGINE.buildCalculationSteps(s, r.item, r.surface, r.eval, 'zh');
        steps.forEach((st, sIdx) => {
          lines.push(`- **${sIdx + 1}. ${st.title} (${st.clause})** → \`${st.resultLabel} = ${st.resultValue}\`：${st.lines.join('；')}`);
        });
      });
    }
    lines.push('');
    lines.push(`> 控制正压: ${m.maxPos ? fmtSigned(m.maxPos.eval.wk, 3) + ' kN/m²' : '无'} | 控制负压: ${m.maxNeg ? fmtSigned(m.maxNeg.eval.wk, 3) + ' kN/m²' : '无'} | 组合系数 ψ_c=0.60, ψ_f=0.40`);
    return lines.join('\n');
  }

  function buildSlidePreviewHtml(ctx, thumbDataUrl, theme = 'dark') {
    const m = computeSummaryModel(ctx);
    const themeClass = theme === 'light' ? 'is-light' : 'is-dark';
    const topRows = m.rows.slice(0, 8);
    const tableRows = topRows.map(r => `
      <tr>
        <td>${escapeHtml(r.item.tableRef)}</td>
        <td>${escapeHtml(r.surface.labelZh)}</td>
        <td class="num">${fmtMu(r.eval.muEffective)}</td>
        <td class="num">${fmt(r.eval.dynamicFactor, 2)}</td>
        <td class="num ${r.eval.wk >= 0 ? 'pos' : 'neg'}">${fmtSigned(r.eval.wk, 3)}</td>
        <td class="num">${fmtSigned(r.eval.wd, 3)}</td>
      </tr>
    `).join('');

    return `
      <div class="ppt-slide-card ${themeClass}">
        <div class="ppt-slide-header">
          <div>
            <h3>${escapeHtml(m.projectName)}</h3>
            <p>${escapeHtml(m.locationLabel)} · ${escapeHtml(m.rMeta.shortZh)} · GB 50009-2012 风荷载取值汇报</p>
          </div>
          <div class="ppt-slide-meta">${escapeHtml(m.date)} · ${escapeHtml(m.engineer)}</div>
        </div>
        <div class="ppt-slide-grid">
          <div class="ppt-slide-left">
            <div class="ppt-snap-frame">
              ${thumbDataUrl ? `<img class="ppt-pixel-snap" id="ppt-slide-snap-img" src="${thumbDataUrl}" alt="HD-2D twilight pixel-art terrain snapshot"/>` : ''}
            </div>
            <div class="ppt-kpi-grid">
              <div><span>基本风压 w₀</span><strong>${fmt(m.pInfo.w0, 2)} kN/m²</strong></div>
              <div class="is-gold"><span>地形修正 η</span><strong>${fmt(m.topoRes.eta, 2)}</strong></div>
              <div><span>有效 η·μ_z</span><strong>${fmt(m.muZFlat * m.topoRes.eta, 2)}</strong></div>
              <div><span>控制正/负压</span><strong>${m.maxPos ? fmtSigned(m.maxPos.eval.wk, 2) : '0.00'} / ${m.maxNeg ? fmtSigned(m.maxNeg.eval.wk, 2) : '0.00'}</strong></div>
            </div>
          </div>
          <div class="ppt-slide-right">
            <div class="ppt-table-box">
              <table class="ppt-table">
                <thead>
                  <tr><th>条文</th><th>部位</th><th class="num">μ_s/μ_sl</th><th class="num">β</th><th class="num">w_k</th><th class="num">w_d</th></tr>
                </thead>
                <tbody>${tableRows || '<tr><td colspan="6">未选择受力部位</td></tr>'}</tbody>
              </table>
            </div>
            ${m.rows.length > 8 ? `<div class="ppt-more">另含 ${m.rows.length - 8} 项，完整表见计算书导出</div>` : ''}
          </div>
        </div>
      </div>
    `;
  }

  /**
   * Render a crisp 1920x1080 Presentation Slide PNG (Warm Twilight Plum + Solar Amber OR Clean Light)
   * embedding the UNBLURRED HD-2D twilight pixel-art terrain canvas snapshot.
   */
  function exportSlidePng(ctx, pixelSnapCanvas, theme = 'dark') {
    const m = computeSummaryModel(ctx);
    const isDark = theme !== 'light';
    const canvas = document.createElement('canvas');
    canvas.width = 1920;
    canvas.height = 1080;
    const c = canvas.getContext('2d');

    if (isDark) {
      // Warm twilight plum atmospheric gradient backdrop (zero spaced dots)
      const bgGrad = c.createLinearGradient(0, 0, 1920, 1080);
      bgGrad.addColorStop(0, '#171026');
      bgGrad.addColorStop(0.55, '#110D1B');
      bgGrad.addColorStop(1, '#1E142D');
      c.fillStyle = bgGrad;
      c.fillRect(0, 0, 1920, 1080);

      // Soft warm solar amber atmospheric glow
      const glow = c.createRadialGradient(340, 110, 10, 340, 110, 680);
      glow.addColorStop(0, 'rgba(245, 166, 91, 0.18)');
      glow.addColorStop(0.55, 'rgba(249, 112, 104, 0.06)');
      glow.addColorStop(1, 'rgba(17, 13, 27, 0)');
      c.fillStyle = glow;
      c.fillRect(0, 0, 1920, 1080);

      // Subtle warm twilight bottom glow
      const lowGlow = c.createRadialGradient(1560, 980, 10, 1560, 980, 620);
      lowGlow.addColorStop(0, 'rgba(249, 112, 104, 0.11)');
      lowGlow.addColorStop(1, 'rgba(17, 13, 27, 0)');
      c.fillStyle = lowGlow;
      c.fillRect(0, 0, 1920, 1080);

      // Top solar amber accent bar
      const topBar = c.createLinearGradient(0, 0, 1920, 0);
      topBar.addColorStop(0, '#FCD38D');
      topBar.addColorStop(0.5, '#F5A65B');
      topBar.addColorStop(1, '#F97068');
      c.fillStyle = topBar;
      c.fillRect(0, 0, 1920, 10);
    } else {
      c.fillStyle = '#F8FAFC';
      c.fillRect(0, 0, 1920, 1080);
      c.fillStyle = '#B45309';
      c.fillRect(0, 0, 1920, 12);
    }

    const ink = isDark ? '#FAF4EE' : '#0F172A';
    const muted = isDark ? '#BEA9BE' : '#475569';
    const cardBg = isDark ? '#1A1228' : '#FFFFFF';
    const cardBorder = isDark ? 'rgba(246, 185, 133, 0.28)' : '#CBD5E1';
    const headerRowBg = isDark ? '#241838' : '#FFF7ED';
    const zebraBg = isDark ? 'rgba(36, 24, 56, 0.45)' : '#F8FAFC';
    const accent = isDark ? '#F5A65B' : '#B45309';
    const gold = isDark ? '#FCD38D' : '#B45309';
    const posCol = isDark ? '#F97068' : '#BE123C';
    const negCol = isDark ? '#4FD1C5' : '#0F766E';

    // Header Title
    c.fillStyle = ink;
    c.font = '800 46px "Plus Jakarta Sans", "Noto Sans SC", sans-serif';
    c.fillText(`${m.projectName} · 风荷载设计取值`, 80, 92);

    c.fillStyle = muted;
    c.font = '500 23px "Plus Jakarta Sans", "Noto Sans SC", sans-serif';
    c.fillText(`GB 50009-2012 | ${m.locationLabel} | ${m.rMeta.shortZh} | ${topoTitle(ctx.site.topo, 'zh')}`, 80, 138);

    c.textAlign = 'right';
    c.fillStyle = muted;
    c.fillText(`${m.engineer} · ${m.date}`, 1840, 92);
    c.textAlign = 'left';

    // Left frame: High-res unblurred HD-2D twilight stage snapshot
    c.fillStyle = cardBg;
    c.fillRect(80, 180, 760, 444);
    c.strokeStyle = isDark ? 'rgba(245, 166, 91, 0.48)' : cardBorder;
    c.lineWidth = 2;
    c.strokeRect(80, 180, 760, 444);

    if (pixelSnapCanvas) {
      c.save();
      c.imageSmoothingEnabled = true;
      c.imageSmoothingQuality = 'high';
      c.drawImage(pixelSnapCanvas, 92, 192, 736, 420);
      c.restore();
    }

    // Left bottom 4 KPI tiles
    const kpis = [
      [`基本风压 w₀ (R=${m.pInfo.returnPeriod}y)`, `${fmt(m.pInfo.w0, 2)} kN/m²`, ink],
      ['地形修正系数 η', fmt(m.topoRes.eta, 3), gold],
      ['有效高度系数 η·μ_z', fmt(m.muZFlat * m.topoRes.eta, 3), accent],
      ['控制正/负 w_k (kN/m²)', `${m.maxPos ? fmtSigned(m.maxPos.eval.wk, 2) : '0.00'} / ${m.maxNeg ? fmtSigned(m.maxNeg.eval.wk, 2) : '0.00'}`, ink]
    ];
    kpis.forEach((k, idx) => {
      const col = idx % 2;
      const row = Math.floor(idx / 2);
      const kx = 80 + col * 390;
      const ky = 652 + row * 164;
      c.fillStyle = cardBg;
      c.fillRect(kx, ky, 370, 144);
      c.strokeStyle = idx === 1 && isDark ? 'rgba(252, 211, 141, 0.50)' : cardBorder;
      c.strokeRect(kx, ky, 370, 144);
      c.fillStyle = muted;
      c.font = '600 21px "Plus Jakarta Sans", "Noto Sans SC", sans-serif';
      c.fillText(k[0], kx + 24, ky + 48);
      c.fillStyle = k[2];
      c.font = '800 38px "Plus Jakarta Sans", "Noto Sans SC", sans-serif';
      c.fillText(k[1], kx + 24, ky + 108);
    });

    // Right panel: Multi-case load schedule table
    c.fillStyle = cardBg;
    c.fillRect(872, 180, 968, 780);
    c.strokeStyle = cardBorder;
    c.strokeRect(872, 180, 968, 780);

    c.fillStyle = headerRowBg;
    c.fillRect(873, 181, 966, 58);
    c.fillStyle = isDark ? gold : ink;
    c.font = '700 22px "Plus Jakarta Sans", "Noto Sans SC", sans-serif';
    const colsX = [896, 1052, 1340, 1460, 1580, 1715];
    ['规范条文', '受力面/区段', 'μ_s/μ_sl', 'β', 'w_k (kN/m²)', 'w_d (kN/m²)'].forEach((h, i) => {
      c.fillText(h, colsX[i], 218);
    });

    const maxShow = m.rows.slice(0, 11);
    maxShow.forEach((r, idx) => {
      const ry = 286 + idx * 60;
      if (idx % 2 === 1) {
        c.fillStyle = zebraBg;
        c.fillRect(874, ry - 36, 964, 58);
      }
      c.fillStyle = isDark ? accent : muted;
      c.font = '600 20px "Plus Jakarta Sans", "Noto Sans SC", sans-serif';
      c.fillText(r.item.tableRef, colsX[0], ry);

      c.fillStyle = ink;
      const label = r.surface.labelZh.length > 13 ? r.surface.labelZh.slice(0, 12) + '…' : r.surface.labelZh;
      c.fillText(label, colsX[1], ry);
      c.fillText(fmtMu(r.eval.muEffective), colsX[2], ry);
      c.fillText(fmt(r.eval.dynamicFactor, 2), colsX[3], ry);

      c.fillStyle = r.eval.wk >= 0 ? posCol : negCol;
      c.font = '800 22px "Plus Jakarta Sans", "Noto Sans SC", sans-serif';
      c.fillText(fmtSigned(r.eval.wk, 3), colsX[4], ry);

      c.fillStyle = ink;
      c.font = '600 21px "Plus Jakarta Sans", "Noto Sans SC", sans-serif';
      c.fillText(fmtSigned(r.eval.wd, 3), colsX[5], ry);
    });

    c.fillStyle = muted;
    c.font = '500 20px "Plus Jakarta Sans", "Noto Sans SC", sans-serif';
    c.fillText(`γ_W = ${fmt(ctx.site.gammaW, 1)} | ψ_c = 0.60, ψ_f = 0.40 | 风载工坊 WINDLAB · GB 50009-2012`, 80, 1028);

    const a = document.createElement('a');
    a.download = `${(m.projectName || 'wind-load').replace(/\s+/g, '_')}_slide_${isDark ? 'twilight' : 'light'}.png`;
    a.href = canvas.toDataURL('image/png');
    a.click();
  }

  async function copyRichHtml(html, plainText) {
    if (navigator.clipboard && window.ClipboardItem) {
      try {
        const item = new ClipboardItem({
          'text/html': new Blob([html], { type: 'text/html' }),
          'text/plain': new Blob([plainText], { type: 'text/plain' })
        });
        await navigator.clipboard.write([item]);
        return true;
      } catch (_) {}
    }
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(plainText);
        return true;
      } catch (_) {}
    }
    const ta = document.createElement('textarea');
    ta.value = plainText;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    const ok = document.execCommand('copy');
    document.body.removeChild(ta);
    return ok;
  }

  root.GBWind = root.GBWind || {};
  root.GBWind.REPORT = {
    computeSummaryModel,
    buildReportHtml,
    buildReportPreviewHtml,
    buildMarkdown,
    buildSlidePreviewHtml,
    exportSlidePng,
    copyRichHtml
  };
})(typeof globalThis !== 'undefined' ? globalThis : this);
