/*
 * E16 scene model: enums, field descriptors and pure editing operations.
 * Works in the browser (window.E16) and in Node (module.exports) for tests.
 */
(function (root) {
  'use strict';

  // Enum tables. "sure" = verified in the OXI App or documented by the community project
  // github.com/brentvatne/oxi-e16-config. Values without "sure" occur in real scenes but are undocumented.
  const TURN_TYPES = {
    0: { label: 'Off', sure: true },
    1: { label: 'CC Rel1', sure: true },
    2: { label: 'CC Rel2', sure: true },
    3: { label: 'CC Abs', sure: true },
    4: { label: 'CC14', sure: true },
    5: { label: 'PC', sure: true },
    6: { label: 'PB', sure: true },
    7: { label: 'AT', sure: true },
    8: { label: 'Note', sure: true },
    9: { label: 'NRPN', sure: true },
    10: { label: 'Snapshot', sure: true },
    11: { label: 'Script', sure: true },  // used with scriptId in scenes that carry a Lua script
  };

  const PUSH_TYPES = {
    0: { label: 'Off', sure: true },
    1: { label: 'Note', sure: true },
    2: { label: 'CC', sure: true },
    3: { label: 'PC', sure: true },
    4: { label: 'Set to Default', sure: true },
    5: { label: 'AT', sure: true },
    6: { label: 'Navigation', sure: true },
    7: { label: 'Record', sure: true },
    8: { label: 'Play/Pause Rec', sure: true },
    12: { label: 'Script', sure: true },
  };

  // 1 is not documented anywhere; kept so existing files stay editable.
  const PUSH_MODES = {
    0: { label: 'Press only', sure: true },
    1: { label: 'Press + Release' },
    2: { label: 'Toggle', sure: true },
  };

  // Action output (port). 0-6, 12, 15 verified in the app, 13/14 from the community docs.
  // 7 and 8 are rejected by the app ("ControlMidiOutput: Invalid value").
  const ACTION_OUTPUTS = {
    0: { label: 'ALL', sure: true },
    1: { label: 'TRS1', sure: true }, 2: { label: 'TRS2', sure: true },
    3: { label: 'USB1', sure: true }, 4: { label: 'USB2', sure: true }, 5: { label: 'USB3', sure: true },
    6: { label: 'BLE', sure: true },
    12: { label: 'Page', sure: true },
    13: { label: 'ALL -BLE', sure: true }, 14: { label: 'ALL -USB', sure: true },
    15: { label: 'Page (15)', sure: true },
  };
  // Page output uses the same port list (verified in the app).
  const PAGE_OUTPUTS = {
    0: { label: 'ALL', sure: true },
    1: { label: 'TRS1', sure: true }, 2: { label: 'TRS2', sure: true }, 3: { label: 'USB1', sure: true },
    4: { label: 'USB2', sure: true }, 5: { label: 'USB3', sure: true }, 6: { label: 'BLE', sure: true },
    13: { label: 'ALL -BLE', sure: true }, 14: { label: 'ALL -USB', sure: true },
  };
  // Turn "mode" is the app's "Accel Mode" (14 = Scene verified in the app).
  const ACCEL_MODES = {
    0: { label: 'Div8', sure: true }, 1: { label: 'Div4', sure: true }, 2: { label: 'Div2', sure: true },
    3: { label: 'Acc0', sure: true }, 4: { label: 'Acc1', sure: true }, 5: { label: 'Acc2', sure: true },
    6: { label: 'Acc3', sure: true }, 7: { label: 'Acc4', sure: true },
    8: { label: 'LSp2', sure: true }, 9: { label: 'LSp4', sure: true }, 10: { label: 'LSp6', sure: true },
    14: { label: 'Scene', sure: true },
  };
  // Turn display (verified on the device). "pos" is the position in the device menu.
  const DISPLAYS = {
    0: { label: 'Off', sure: true, pos: 0 }, 10: { label: 'Standard', sure: true, pos: 1 },
    1: { label: '127', sure: true, pos: 2 }, 2: { label: '100', sure: true, pos: 3 },
    3: { label: '1000', sure: true, pos: 4 }, 4: { label: 'Bipolar', sure: true, pos: 5 },
    8: { label: '9999', sure: true, pos: 6 }, 11: { label: 'High Res', sure: true, pos: 7 },
    12: { label: 'Always On', sure: true, pos: 8 },
  };

  // E16 color palette 0..99, sampled from the app's color picker (10x10 grid, row-major).
  const PALETTE = [
    '#954aff', '#864aff', '#804aff', '#744aff', '#6b4aff', '#5f4aff', '#5242ff', '#4538ff', '#3730ff', '#3c36ff',
    '#3e3bff', '#4340ff', '#4242ff', '#4747ff', '#4d4fff', '#5254ff', '#5c6cff', '#6682ff', '#6e94ff', '#78a7ff',
    '#80a8ff', '#8aabff', '#91adff', '#99afff', '#9ea9ff', '#a6a7ff', '#b3abff', '#c0b0ff', '#cdb8ff', '#d7bdff',
    '#ceadff', '#c39cff', '#d7bdff', '#ebdeff', '#ffffff', '#ffe8f8', '#ffd9cf', '#f5ffb8', '#e8ffb2', '#d6ffab',
    '#ddff99', '#ebff87', '#f3ff85', '#f9ff85', '#fffd82', '#f5ffd9', '#b5faff', '#ffebff', '#ffc2ff', '#ffb0f7',
    '#ff9eed', '#ff8ce0', '#ff7ace', '#ff80bd', '#ff85ad', '#ff69aa', '#ff4da9', '#ff1c1c', '#ff1c1c', '#ff1c1c',
    '#ff1c1c', '#ff1c1c', '#ff1c1c', '#ff1c1c', '#ff42b4', '#ff42b4', '#ff42b4', '#ff40d2', '#ff3def', '#ff3dff',
    '#f23dff', '#e354ff', '#d969ff', '#d280ff', '#b175ff', '#8b6bff', '#8ca3ff', '#4f8aff', '#1281ff', '#128cff',
    '#1298ff', '#12a8ff', '#12b4ff', '#0dc6ff', '#05deff', '#00f2ff', '#00ffea', '#00ebbc', '#00d68f', '#00e08e',
    '#00e887', '#00eb8d', '#00f098', '#00f59f', '#00f7a5', '#00faaf', '#00ffb7', '#00f0b4', '#00e0ac', '#00d4a9',
  ];

  const WHITE = PALETTE.indexOf('#ffffff');

  const TURN_CC_TYPES = [1, 2, 3, 4];
  const PUSH_CC_TYPES = [2];

  const ROLES = ['d1', 'd2', 'push'];
  const ROLE_LABEL = { d1: 'Dest 1', d2: 'Dest 2', push: 'Push' };

  const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  function noteName(n) {
    if (!Number.isInteger(n) || n < 0 || n > 127) return '';
    return NOTE_NAMES[n % 12] + (Math.floor(n / 12) - 2);
  }

  function getAction(enc, role) {
    if (role === 'push') return enc.push_action;
    return enc.turn_actions ? enc.turn_actions[role === 'd1' ? 0 : 1] : undefined;
  }

  function typeTable(role) {
    return role === 'push' ? PUSH_TYPES : TURN_TYPES;
  }

  function typeLabel(role, type) {
    const t = typeTable(role)[type];
    return t ? t.label : 'Type ' + type;
  }

  function isCC(role, a) {
    if (!a) return false;
    return role === 'push' ? PUSH_CC_TYPES.includes(a.type) : TURN_CC_TYPES.includes(a.type);
  }

  /*
   * Key of the field holding the action's CC number. CC14 stores the MSB CC in nr2 and the LSB CC in nr1
   * (verified on the device: nr1 33 / nr2 1 shows as MSB 1, LSB 33); everything else uses nr1.
   */
  function ccKey(role, a) {
    return role !== 'push' && a && a.type === 4 ? 'nr2' : 'nr1';
  }
  function ccNumber(role, a) {
    return a ? a[ccKey(role, a)] : undefined;
  }

  // CC14 pairs as in the MIDI standard: MSB 0-31, LSB = MSB + 32 (32-63).
  const CC14_MSB_MAX = 31;
  const CC14_LSB = 32;

  /* Change an action's type. The CC number moves along between CC14 (MSB, nr2) and the other CC types (nr1). */
  function setActionType(role, a, type) {
    const cc = isCC(role, a) ? ccNumber(role, a) : null;
    const key = ccKey(role, a);
    a.type = type;
    if (cc === null || !isCC(role, a) || ccKey(role, a) === key) return;
    if (ccKey(role, a) === 'nr2') {
      a.nr2 = cc;
      if (cc + CC14_LSB <= 127) a.nr1 = cc + CC14_LSB;
    } else a.nr1 = cc;
  }

  /* CC14: set the MSB. The LSB follows (MSB + 32) while it is still paired with the old MSB, or still 0. */
  function setCC14Msb(a, msb) {
    const paired = a.nr1 === a.nr2 + CC14_LSB || a.nr1 === 0;
    a.nr2 = msb;
    if (paired && msb + CC14_LSB <= 127) a.nr1 = msb + CC14_LSB;
  }

  /*
   * Channel handling.
   * page.channel is stored as the MIDI channel 1..16 (verified: file 1 = app "1", file 12 = app "12").
   * action.channel: 0 = "Page" (verified), 1..16 = explicit MIDI channel.
   * All functions return the MIDI channel as 1..16.
   */
  function pageChannel(page) {
    return page.channel;
  }
  function setPageChannel(page, ch) {
    page.channel = ch;
  }
  function effectiveChannel(page, a, settings) {
    return a.channel > 0 ? a.channel : pageChannel(page, settings);
  }

  /* Field descriptors for the action editor, depending on role and type. */
  // Types whose nr2 has no meaning: turn Off, CC Rel1/2, CC Abs, PC, PB, AT; push Off, CC, PC, Set to Default, AT.
  const TURN_NR2_UNUSED = [0, 1, 2, 3, 5, 6, 7];
  const PUSH_NR2_UNUSED = [0, 2, 3, 4, 5];

  function actionFields(role, a, pages) {
    const f = [];
    const t = a.type;
    // Keys left out on purpose (unused for this type); their values are kept in the file as they are.
    const hidden = new Set();
    const chOpts = { 0: { label: 'Page', sure: true } };
    for (let i = 1; i <= 16; i++) chOpts[i] = { label: String(i), sure: true };

    f.push({ key: 'type', label: 'Type', kind: 'select', options: typeTable(role) });
    f.push({ key: 'channel', label: 'Channel', kind: 'select', options: chOpts });
    f.push({ key: 'output', label: 'Output', kind: 'select', options: ACTION_OUTPUTS,
      hint: '12 and 15 both show "Page"; the app rejects 7 and 8' });

    if (role !== 'push') {
      let n1 = 'nr1', n2 = 'nr2', range = [0, 127];
      if ([1, 2, 3].includes(t)) n1 = 'CC #';
      // CC14 and NRPN keep the LSB in nr1 and the MSB in nr2; the MSB is listed first, as on the E16.
      if (t === 4) { n1 = 'LSB (CC)'; n2 = 'MSB (CC)'; }
      if (t === 9) { n1 = 'LSB'; n2 = 'MSB'; range = [0, 16383]; }
      if (t === 6) range = [-8192, 8191];
      const nr1 = { key: 'nr1', label: n1, kind: 'num', min: 0, max: 127 };
      // nr2 is unused for Off, CC Rel/Abs, PC, PB and AT (the OXI App leaves stale values there).
      if (TURN_NR2_UNUSED.includes(t)) { hidden.add('nr2'); f.push(nr1); }
      else {
        const nr2 = { key: 'nr2', label: n2, kind: 'num', min: 0, max: 127, raw: ![4, 9].includes(t) };
        if ([4, 9].includes(t)) f.push(nr2, nr1); else f.push(nr1, nr2);
      }
      f.push({ key: 'lower', label: t === 8 ? 'Min Note' : 'Min', kind: 'num', min: range[0], max: range[1], note: t === 8 });
      f.push({ key: 'upper', label: t === 8 ? 'Max Note' : 'Max', kind: 'num', min: range[0], max: range[1], note: t === 8 });
      f.push({ key: 'defaultValue', label: 'Default', kind: 'num', min: range[0], max: range[1] });
      f.push({ key: 'mode', label: 'Accel Mode', kind: 'select', options: ACCEL_MODES });
      f.push({ key: 'display', label: 'Display', kind: 'select', options: DISPLAYS });
    } else {
      let n1 = 'nr1', n2 = 'nr2';
      if (t === 2) n1 = 'CC #';
      if (t === 1) n1 = 'Note';
      if (t === 3) n1 = 'PC #';
      f.push({ key: 'nr1', label: n1, kind: 'num', min: 0, max: 127, note: t === 1 });
      if (t === 6) {
        const opts = {};
        // nr2 = target page, 0-based (verified on the device).
        (pages || []).forEach((p, i) => { opts[i] = { label: 'P' + (i + 1) + ' ' + p.title, sure: true }; });
        f.push({ key: 'nr2', label: 'Target page', kind: 'select', options: opts });
      } else if (PUSH_NR2_UNUSED.includes(t)) {
        hidden.add('nr2');
      } else {
        f.push({ key: 'nr2', label: n2, kind: 'num', min: 0, max: 127, raw: true });
      }
      f.push({ key: 'mode', label: 'Behavior', kind: 'select', options: PUSH_MODES });
      if (t === 6) {
        f.push({ key: 'lower', label: 'lower', kind: 'num', min: 0, max: 65535, raw: true, hint: 'Navigation options, raw value' });
        f.push({ key: 'upper', label: 'upper', kind: 'num', min: 0, max: 65535, raw: true, hint: 'Navigation options, raw value' });
      } else {
        f.push({ key: 'lower', label: 'P.Val', kind: 'num', min: 0, max: 16383 });
        f.push({ key: 'upper', label: 'R.Val', kind: 'num', min: 0, max: 16383 });
      }
    }
    f.push({ key: 'instrument', label: 'Instrument', kind: 'num', min: 0, max: 255, raw: true, hint: '127 = none' });
    f.push({ key: 'parameter', label: 'Parameter', kind: 'num', min: 0, max: 255, raw: true });
    f.push({ key: 'scriptId', label: 'Script-ID', kind: 'num', min: 0, max: 255 });

    // Unknown keys from newer firmware stay editable as raw values.
    const known = new Set([...f.map(x => x.key), ...hidden]);
    Object.keys(a).forEach(k => {
      if (!known.has(k)) f.push({ key: k, label: k, kind: typeof a[k] === 'number' ? 'num' : 'text', raw: true });
    });
    return f;
  }

  /* Short text for a grid cell line. */
  function actionSummary(role, a, page, settings) {
    if (!a) return '';
    if (a.type === 0) return '';
    const lbl = typeLabel(role, a.type);
    const ch = a.channel > 0 ? ' Ch' + a.channel : '';
    if (role === 'push') {
      if (a.type === 6) return 'Nav → P' + (a.nr2 + 1);
      if (a.type === 2) return 'CC ' + a.nr1 + ch + (a.mode === 2 ? ' T' : '');
      if (a.type === 1) return noteName(a.nr1) + ch;
      if (a.type === 3) return 'PC ' + a.nr1 + ch;
      return lbl + ch;
    }
    if ([1, 2, 3].includes(a.type)) return (a.type === 3 ? 'CC ' : lbl + ' ') + a.nr1 + ch;
    if (a.type === 4) return 'CC14 ' + a.nr2 + '/' + a.nr1 + ch;
    if (a.type === 9) return 'NRPN ' + a.nr2 + '/' + a.nr1 + ch;
    return lbl + ch;
  }

  /*
   * Collect CC usage over the whole scene.
   * Returns Map "ch:cc" -> [{ p, e, role, part }].
   */
  function collectCCUses(scene, settings, opts) {
    opts = Object.assign({ d1: true, d2: true, push: true, lsb: true }, opts || {});
    const uses = new Map();
    const add = (ch, cc, u) => {
      if (!Number.isInteger(cc) || cc < 0 || cc > 127) return;
      const k = ch + ':' + cc;
      if (!uses.has(k)) uses.set(k, []);
      uses.get(k).push(u);
    };
    scene.pages.forEach((page, p) => {
      page.encoders.forEach((enc, e) => {
        ROLES.forEach(role => {
          if (!opts[role]) return;
          const a = getAction(enc, role);
          if (!isCC(role, a)) return;
          const ch = effectiveChannel(page, a, settings);
          const cc14 = role !== 'push' && a.type === 4;
          add(ch, ccNumber(role, a), { p, e, role, part: cc14 ? 'MSB' : '' });
          if (cc14 && opts.lsb) add(ch, a.nr1, { p, e, role, part: 'LSB' });
        });
      });
    });
    return uses;
  }

  /* Distinct encoders using one ch:cc (same encoder on d1 and push counts once). */
  function distinctOwners(list) {
    return new Set(list.map(u => u.p + '/' + u.e + '/' + u.role)).size;
  }

  function rangesText(nums) {
    const out = [];
    let i = 0;
    while (i < nums.length) {
      let j = i;
      while (j + 1 < nums.length && nums[j + 1] === nums[j] + 1) j++;
      out.push(i === j ? String(nums[i]) : nums[i] + '–' + nums[j]);
      i = j + 1;
    }
    return out.join(', ');
  }

  /* Order a list of encoder indices row-wise or column-wise on the 4x4 grid. */
  function orderIndices(indices, order) {
    const arr = indices.slice().sort((a, b) => a - b);
    if (order === 'col') arr.sort((a, b) => ((a % 4) * 4 + Math.floor(a / 4)) - ((b % 4) * 4 + Math.floor(b / 4)));
    return arr;
  }

  /*
   * Distribute CC numbers.
   * targets: [{p, e, role?}] in assignment order; a target without role uses o.role.
   * Counting runs per Page channel: every Page channel starts at o.start, Pages on the same channel continue
   * each other. An action with its own channel counts with the channel of its Page.
   * o: { role, start, step, skipUsed, setTypeIfOff, keepOther, remap, channel ('keep' | 0..16) }
   * remap: renumber the CC actions in use. Targets of type Off are left alone and use no CC number; a CC action
   * left without a CC is switched Off, so no old number stays behind as a duplicate.
   * A Push switched from Off to CC with P.Val and R.Val both 0 gets P.Val 127, so a press sends a value.
   * keepOther: leave actions alone that are neither Off nor a CC type (e.g. Page navigation,
   * Script, Note, PC); they don't consume a CC number.
   * CC14 targets are numbered first, as standard pairs: MSB from the start CC up to 31, LSB = MSB + 32, both
   * free. The other targets count from the start CC on their own and skip every CC given in this run.
   * Returns { assigned, last, overflow, overflow14, kept, offSkipped, cleared, pages, lsb, chans, firstOverflow }:
   * last is the highest CC given, overflow14 counts the CC14 targets left without a pair, cleared counts actions
   * switched Off by remap, pages maps a page index to the [lowest, highest] CC given there (CC14: the MSB),
   * lsb the same for the CC14 LSBs, chans maps a page index to its Page channel, firstOverflow is the first
   * target ({p, e, role}) left without a CC.
   */
  function distributeCC(scene, settings, targets, o) {
    const step = Math.max(1, o.step | 0);
    const start = o.start | 0;
    const roleOf = t => t.role || o.role;
    const actionOf = t => getAction(scene.pages[t.p].encoders[t.e], roleOf(t));
    const targetKey = new Set(targets.map(t => t.p + '/' + t.e + '/' + roleOf(t)));
    let used = null;
    if (o.skipUsed) {
      used = new Set();
      collectCCUses(scene, settings).forEach((list, k) => {
        if (list.some(u => !targetKey.has(u.p + '/' + u.e + '/' + u.role))) used.add(k);
      });
    }
    const taken = new Set();  // ch:cc given in this run
    const free = (ch, cc) => !taken.has(ch + ':' + cc) && !(used && used.has(ch + ':' + cc));
    const next = new Map(), next14 = new Map();  // Page channel -> next CC / next CC14 MSB
    let assigned = 0, last = null, overflow = 0, overflow14 = 0, kept = 0, offSkipped = 0, cleared = 0, firstOverflow = null;
    const pages = {}, lsb = {}, chans = {};
    const widen = (map, p, cc) => { const r = map[p] || (map[p] = [cc, cc]); r[0] = Math.min(r[0], cc); r[1] = Math.max(r[1], cc); };
    const isPair = t => roleOf(t) !== 'push' && !!actionOf(t) && actionOf(t).type === 4;
    for (const t of [...targets.filter(isPair), ...targets.filter(t => !isPair(t))]) {
      const role = roleOf(t);
      const page = scene.pages[t.p];
      const pch = pageChannel(page, settings);
      chans[t.p] = pch;
      const a = actionOf(t);
      if (!a) continue;
      if (o.remap && a.type === 0) { offSkipped++; continue; }
      if (o.keepOther && a.type !== 0 && !isCC(role, a)) { kept++; continue; }
      // A target without a free CC stays exactly as it was (no type or channel change).
      const newChannel = o.channel !== 'keep' && o.channel !== undefined ? Number(o.channel) : a.channel;
      const ch = effectiveChannel(page, Object.assign({}, a, { channel: newChannel }), settings);
      const pair = role !== 'push' && a.type === 4;
      const counter = pair ? next14 : next;
      const max = pair ? CC14_MSB_MAX : 127;
      let cc = counter.has(pch) ? counter.get(pch) : start;
      while (cc <= max && !(free(ch, cc) && (!pair || free(ch, cc + CC14_LSB)))) cc++;
      if (cc > max) {
        counter.set(pch, cc);
        overflow++;
        if (pair) overflow14++;
        if (!firstOverflow) firstOverflow = { p: t.p, e: t.e, role };
        if (o.remap && isCC(role, a)) { a.type = 0; cleared++; }
        continue;
      }
      if (!o.remap && o.setTypeIfOff && a.type === 0) {
        a.type = role === 'push' ? 2 : 3;
        if (role === 'push' && !a.lower && !a.upper) a.lower = 127;
      }
      a.channel = newChannel;
      if (pair) {
        a.nr2 = cc;
        a.nr1 = cc + CC14_LSB;
        taken.add(ch + ':' + a.nr1);
        widen(lsb, t.p, a.nr1);
      } else a.nr1 = cc;
      taken.add(ch + ':' + cc);
      widen(pages, t.p, cc);
      assigned++;
      last = Math.max(last === null ? 0 : last, pair ? cc + CC14_LSB : cc);
      counter.set(pch, cc + step);
    }
    return { assigned, last, overflow, overflow14, kept, offSkipped, cleared, pages, lsb, chans, firstOverflow };
  }

  /* E16 color index 0..99 -> CSS color from the app palette. */
  function colorCss(v) {
    if (!Number.isInteger(v) || v < 0) return '#888';
    if (v >= PALETTE.length) return '#f2f2f2';
    return PALETTE[v];
  }

  /*
   * Color science for the palette. Colors are compared in OKLab (Björn Ottosson, 2020), a perceptual space where
   * the distance between two colors matches how different they look; 0.02 is about the smallest visible step.
   */
  function hexToOklab(hex) {
    const lin = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
    const r = lin(parseInt(hex.slice(1, 3), 16)), g = lin(parseInt(hex.slice(3, 5), 16)), b = lin(parseInt(hex.slice(5, 7), 16));
    const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s];
  }
  const labDist = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]);
  const PALETTE_LAB = PALETTE.map(hexToOklab);
  // OKLCh: lightness, chroma, hue in degrees
  const PALETTE_LCH = PALETTE_LAB.map(([l, a, b]) => [l, Math.hypot(a, b), (Math.atan2(b, a) * 180 / Math.PI + 360) % 360]);
  const WHITISH_CHROMA = 0.06;  // below this a color reads as white on an LED ring
  const SAME_COLOR = 0.03;      // OKLab distance under which two palette colors count as the same
  const MIN_SPREAD = 0.08;      // smallest distance between two colors of an auto palette, while possible

  /*
   * The palette with near-identical colors merged: [{ rep, members }], members sorted by index. Within a group the
   * most saturated color represents it. Sorted around the hue wheel (from red), light to dark, white-ish colors last.
   */
  function paletteGroups(threshold) {
    const th = threshold === undefined ? SAME_COLOR : threshold;
    const order = PALETTE.map((_, i) => i).sort((x, y) => PALETTE_LCH[y][1] - PALETTE_LCH[x][1] || x - y);
    const groups = [];
    order.forEach(i => {
      const g = groups.find(gr => labDist(PALETTE_LAB[gr.rep], PALETTE_LAB[i]) < th);
      if (g) g.members.push(i); else groups.push({ rep: i, members: [i] });
    });
    groups.forEach(g => g.members.sort((x, y) => x - y));
    const key = g => {
      const [l, c, h] = PALETTE_LCH[g.rep];
      return c < WHITISH_CHROMA ? 1000 - l : ((h - 20 + 360) % 360) * 2 - l;
    };
    return groups.sort((x, y) => key(x) - key(y));
  }

  /*
   * Hue on the artist's red-yellow-blue wheel that Itten's harmonies are defined on (red opposite green, blue opposite
   * orange, yellow opposite violet), mapped piecewise from the RGB hue as color tools with an RYB wheel do.
   */
  const RYB_MAP = [[0, 0], [30, 60], [60, 120], [120, 180], [180, 210], [240, 240], [300, 300], [360, 360]];
  function wheelHue(hex) {
    const r = parseInt(hex.slice(1, 3), 16) / 255, g = parseInt(hex.slice(3, 5), 16) / 255, b = parseInt(hex.slice(5, 7), 16) / 255;
    const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b);
    if (!d) return 0;
    let h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
    for (let k = 1; k < RYB_MAP.length; k++) {
      const [x0, y0] = RYB_MAP[k - 1], [x1, y1] = RYB_MAP[k];
      if (h <= x1) return y0 + (y1 - y0) * (h - x0) / (x1 - x0);
    }
    return h;
  }
  const PALETTE_WHEEL = PALETTE.map(wheelHue);
  const hueGap = (x, y) => { const d = Math.abs(x - y) % 360; return d > 180 ? 360 - d : d; };

  // Colors the auto palettes choose from: one per group, no white-ish ones. The base keeps its exact index.
  function paletteCandidates(base) {
    return paletteGroups().filter(g => PALETTE_LCH[g.rep][1] >= WHITISH_CHROMA)
      .map(g => g.members.includes(base) ? base : g.rep);
  }
  /* Palette color closest to a target: hue on the wheel first, then OKLab lightness and chroma. */
  function nearestByHue(t, cands, avoid) {
    let best = null, bd = Infinity;
    cands.forEach(i => {
      if (avoid && avoid.has(i)) return;
      const d = hueGap(t.wheel, PALETTE_WHEEL[i]) / 180 + 0.3 * Math.abs(t.l - PALETTE_LCH[i][0]) + 0.3 * Math.abs(t.c - PALETTE_LCH[i][1]);
      if (d < bd) { bd = d; best = i; }
    });
    return best;
  }

  // Okabe & Ito (2008), "Color Universal Design": colors that stay distinguishable with color-vision deficiencies.
  // Black is left out (an LED ring that is off).
  const OKABE_ITO = ['#e69f00', '#56b4e9', '#009e73', '#f0e442', '#0072b2', '#d55e00', '#cc79a7'];
  // Itten's harmonies: hue offsets on the color wheel from the base color.
  const HARMONIES = {
    analogous: [0, 30, -30, 60, -60, 90],
    complementary: [0, 180],
    split: [0, 150, 210],
    triadic: [0, 120, 240],
    tetradic: [0, 90, 180, 270],
  };
  const AUTO_SCHEMES = {
    distinct: 'Distinct (Glasbey)',
    analogous: 'Analogous',
    complementary: 'Complementary',
    split: 'Split complementary',
    triadic: 'Triadic',
    tetradic: 'Tetradic',
    okabeito: 'Colorblind-safe (Okabe–Ito)',
  };

  /*
   * n palette indices for a color scheme, base = palette index the scheme starts from.
   * distinct: greedy farthest-point choice as in Glasbey et al. (2007), "Colour displays for categorical images":
   *   every next color is the one whose distance to the nearest color chosen so far is largest.
   * analogous ... tetradic: Itten's harmonies, target hues around the base on the red-yellow-blue wheel, each matched
   *   to the palette color nearest in hue (then in lightness and chroma to the base). When there are more groups than
   *   hues, the hues repeat with the next nearest unused color, so repeats are still told apart.
   * okabeito: the Okabe-Ito colors matched the same way, in their order.
   */
  function autoPalette(scheme, n, base) {
    if (!(base in PALETTE) || PALETTE_LCH[base][1] < WHITISH_CHROMA) base = null;
    const cands = paletteCandidates(base);
    if (base === null) base = cands[0];
    const out = [];
    const used = new Set();
    const take = i => { out.push(i); used.add(i); };
    if (scheme === 'distinct') {
      take(base);
      while (out.length < n) {
        if (used.size >= cands.length) used.clear();
        let best = null, bd = -1;
        cands.forEach(i => {
          if (used.has(i)) return;
          const d = Math.min(...[...used].map(j => labDist(PALETTE_LAB[i], PALETTE_LAB[j])), Infinity);
          if (d > bd) { bd = d; best = i; }
        });
        take(best);
      }
      return out.slice(0, n);
    }
    let targets;
    if (scheme === 'okabeito') {
      targets = OKABE_ITO.map(hex => { const [l, a, b] = hexToOklab(hex); return { wheel: wheelHue(hex), l, c: Math.hypot(a, b) }; });
    } else {
      const [l, c] = PALETTE_LCH[base];
      targets = (HARMONIES[scheme] || [0]).map(off => ({ wheel: (PALETTE_WHEEL[base] + off + 360) % 360, l, c }));
    }
    // Keep picks apart: a color too close to one already chosen is only used when nothing else is left.
    const tooClose = i => out.some(j => labDist(PALETTE_LAB[i], PALETTE_LAB[j]) < MIN_SPREAD);
    for (let k = 0; out.length < n; k++) {
      if (used.size >= cands.length) used.clear();
      const t = targets[k % targets.length];
      const pick = k === 0 && scheme !== 'okabeito' ? base
        : nearestByHue(t, cands.filter(i => !tooClose(i)), used) ?? nearestByHue(t, cands, used);
      take(pick);
    }
    return out;
  }

  function deepClone(o) { return JSON.parse(JSON.stringify(o)); }

  /* Icon: 32 bytes, 16 rows of 2 bytes, MSB is the leftmost pixel. */
  function iconGet(icon, x, y) {
    const b = icon[y * 2 + (x >> 3)];
    return (b >> (7 - (x & 7))) & 1;
  }
  function iconSet(icon, x, y, on) {
    const i = y * 2 + (x >> 3), m = 1 << (7 - (x & 7));
    icon[i] = on ? (icon[i] | m) : (icon[i] & ~m);
  }

  /*
   * Icon from pasted text. Accepts
   * - 16 rows of 16 pixels: ".", "0", "-", "_" or a space are off, any other character is on;
   * - 32 numbers 0-255, as in the scene file ("icon": [28, 0, ...]); hex when one of them has a-f or 0x;
   * - 64 hex digits in a row.
   * Returns { icon } (32 bytes) or { error }.
   */
  const ICON_OFF = '.0-_ ';
  function iconFromText(text) {
    text = String(text || '').replace(/\r/g, '');
    // 32 numbers
    const tokens = text.replace(/"?icon"?\s*:/i, '').replace(/[[\]{}"']/g, ' ').split(/[\s,;]+/).filter(Boolean);
    if (tokens.length === 32) {
      const hex = tokens.some(t => /^0x|[a-f]/i.test(t));
      const re = hex ? /^(0x)?[0-9a-f]{1,2}$/i : /^\d{1,3}$/;
      const icon = tokens.every(t => re.test(t)) ? tokens.map(t => parseInt(t.replace(/^0x/i, ''), hex ? 16 : 10)) : null;
      if (icon && icon.every(b => b <= 255)) return { icon };
    }
    // 64 hex digits
    const flat = text.replace(/\s+/g, '');
    if (/^(0x)?[0-9a-f]{64}$/i.test(flat)) return { icon: flat.replace(/^0x/i, '').match(/../g).map(h => parseInt(h, 16)) };
    // 16 x 16 pixels: as up to 16 lines (spaces count as off, missing rows at the end are off), or run together
    const lines = text.split('\n').map(l => l.replace(/\s+$/, ''));
    while (lines.length > 16 && lines[lines.length - 1] === '') lines.pop();
    while (lines.length > 16 && lines[0] === '') lines.shift();
    const widths = lines.map(l => [...l].length);
    let rows = null;
    if (lines.length <= 16 && Math.max(...widths) === 16) {
      rows = [...Array(16).keys()].map(y => [...(lines[y] || '').padEnd(16, '.')]);
    } else if ([...flat].length === 256) rows = [...Array(16).keys()].map(y => [...flat].slice(y * 16, y * 16 + 16));
    if (rows) {
      const icon = new Array(32).fill(0);
      rows.forEach((r, y) => r.forEach((ch, x) => { if (!ICON_OFF.includes(ch)) iconSet(icon, x, y, true); }));
      return { icon };
    }
    return { error: 'Not an icon. Paste 32 numbers (0–255), 64 hex digits, or 16 rows of 16 pixels ("#" on, "." off).' };
  }

  /*
   * Icon from 16x16 RGBA pixels (e.g. a scaled-down image). An image with transparency lights its opaque pixels,
   * one without lights its bright pixels.
   */
  function iconFromRGBA(data) {
    let transparent = false;
    for (let i = 3; i < data.length; i += 4) if (data[i] < 128) { transparent = true; break; }
    const icon = new Array(32).fill(0);
    for (let p = 0; p < 256; p++) {
      const [r, g, b, a] = [data[p * 4], data[p * 4 + 1], data[p * 4 + 2], data[p * 4 + 3]];
      const on = transparent ? a >= 128 : 0.299 * r + 0.587 * g + 0.114 * b >= 128;
      if (on) iconSet(icon, p % 16, p >> 4, true);
    }
    return icon;
  }

  /*
   * Navigation templates: Navigation pushes (type 6) stored relative to the page they sit on.
   * A template is { name, items: [{ enc, step, set }] }: encoder index 0..15, page offset
   * (wraps around all pages of the scene: P1 - 1 = P12) and the push fields written besides nr2 (the target page).
   * Pages form a grid of NAV_COLS columns like the E16 page selector, so ±NAV_COLS moves up/down.
   */
  const NAV_COLS = 4;
  const NAV_FIELDS = ['type', 'mode', 'channel', 'nr1', 'lower', 'upper', 'output'];
  const NAV_BASE = { type: 6, mode: 0, channel: 0, nr1: 0, lower: 0, upper: 0, output: 0 };
  const NAV_DEFAULT = {
    name: 'Row 1–4 (← ↑ ↓ →)', builtin: true,
    items: [
      { enc: 0, step: -1, set: Object.assign({}, NAV_BASE) },
      { enc: 1, step: -NAV_COLS, set: Object.assign({}, NAV_BASE) },
      { enc: 2, step: NAV_COLS, set: Object.assign({}, NAV_BASE) },
      { enc: 3, step: 1, set: Object.assign({}, NAV_BASE) },
    ],
  };
  const PUSH_EMPTY = { instrument: 127, parameter: 0, type: 0, display: 0, mode: 0, channel: 0, lower: 0, upper: 0, nr1: 0, nr2: 0, output: 0, scriptId: 0 };

  const mod = (a, n) => ((a % n) + n) % n;
  /* Offset from page p to target t, folded into -n/2 .. n/2. */
  function navStep(p, t, n) {
    let d = mod(t - p, n);
    if (d > n / 2) d -= n;
    return d;
  }
  /* Target page of a template item on page p (n pages). */
  function navTarget(p, it, n) { return mod(p + it.step, n); }
  /* Arrow for the grid moves, otherwise the signed offset. */
  function navStepLabel(it) {
    const arrows = { '-1': '←', '1': '→', [-NAV_COLS]: '↑', [NAV_COLS]: '↓' };
    return arrows[it.step] || (it.step > 0 ? '+' + it.step : String(it.step));
  }
  function navTemplateText(t) {
    return t.items.map(i => 'E' + (i.enc + 1) + ' ' + navStepLabel(i)).join(', ');
  }
  /* Template from the Page pushes of page p. Returns null when the page has none. */
  function navFromPage(scene, p, name) {
    const n = scene.pages.length;
    const items = [];
    scene.pages[p].encoders.forEach((enc, e) => {
      const a = enc.push_action;
      if (!a || a.type !== 6) return;
      const set = {};
      NAV_FIELDS.forEach(k => { if (k in a) set[k] = a[k]; });
      items.push({ enc: e, step: navStep(p, a.nr2, n), set });
    });
    return items.length ? { name: name, items } : null;
  }
  /*
   * Writes the template's pushes on the given pages. Other fields of the push are kept.
   * Returns { pushes, replaced }: replaced counts pushes that were neither Off nor Page before.
   */
  function applyNav(scene, pages, tpl) {
    const n = scene.pages.length;
    let pushes = 0, replaced = 0;
    pages.forEach(p => tpl.items.forEach(it => {
      const enc = scene.pages[p].encoders[it.enc];
      if (!enc) return;
      const old = enc.push_action || Object.assign({}, PUSH_EMPTY);
      if (old.type !== 0 && old.type !== 6) replaced++;
      enc.push_action = Object.assign({}, old, it.set, { nr2: navTarget(p, it, n) });
      pushes++;
    }));
    return { pushes, replaced };
  }
  /* Checks a parsed template list from storage; drops entries that do not fit. */
  function cleanNavTemplates(list) {
    if (!Array.isArray(list)) return [];
    return list.filter(t => t && typeof t.name === 'string' && Array.isArray(t.items) && t.items.length
      && t.items.every(i => Number.isInteger(i.enc) && i.enc >= 0 && i.enc < 16 && Number.isInteger(i.step) && i.set && typeof i.set === 'object'))
      .map(t => ({ name: t.name, items: t.items.map(i => ({ enc: i.enc, step: i.step, set: Object.assign({}, i.set) })) }));
  }

  /*
   * Page library entry: one or more consecutive pages with their settings, taken from a scene.
   * { format, version, device, name, scene, start, pages }: scene is the source scene's title, start the
   * 0-based index of the first page in the source scene; Navigation push targets are moved by (insert position - start) when inserted.
   */
  const PAGE_ENTRY_FORMAT = 'knobox-pages';
  function pagesToEntry(scene, from, count, name) {
    return { format: PAGE_ENTRY_FORMAT, version: 1, device: 'E16', name: name, scene: scene.title || '', start: from,
      pages: scene.pages.slice(from, from + count).map(p => deepClone(p)) };
  }
  /* Checks a parsed entry; returns an error text or null. */
  function checkPageEntry(x) {
    if (!x || x.format !== PAGE_ENTRY_FORMAT) return 'Not a knobOx page file.';
    if (typeof x.name !== 'string' || !Array.isArray(x.pages) || !x.pages.length) return 'No pages in the file.';
    if (!Number.isInteger(x.start) || x.start < 0) return 'Invalid start page.';
    for (const p of x.pages) {
      if (!Array.isArray(p.encoders) || p.encoders.length !== 16) return 'A page does not have 16 encoders.';
      for (const e of p.encoders) if (!e.push_action || !Array.isArray(e.turn_actions)) return 'Encoder without push_action/turn_actions.';
    }
    return null;
  }
  /*
   * Writes the entry's pages over the pages from index `at`. Navigation push targets move by the same
   * distance as the pages (wrapping around all pages). Returns { pages, navMoved, scripts } or null if
   * the entry does not fit. scripts counts Script actions, which refer to the scene's own script.
   */
  function insertPages(scene, entry, at) {
    const n = scene.pages.length;
    if (at < 0 || at + entry.pages.length > n) return null;
    const shift = at - entry.start;
    let navMoved = 0, scripts = 0;
    entry.pages.forEach((src, i) => {
      const p = deepClone(src);
      p.encoders.forEach(enc => {
        const pa = enc.push_action;
        if (pa.type === 6 && shift) { pa.nr2 = mod(pa.nr2 + shift, n); navMoved++; }
        if (pa.type === 12) scripts++;
        (enc.turn_actions || []).forEach(a => { if (a && a.type === 11) scripts++; });
      });
      scene.pages[at + i] = p;
    });
    return { pages: entry.pages.length, navMoved, scripts };
  }

  /*
   * Page change message: a Lua block appended to the scene script. On every page change (page.onPageChange) and,
   * optionally, when the scene loads (page.onInit with controller.getPage()), it sends a CC with the page number
   * (1-12) as value and/or SysEx F0 7D <id> <page> F7. Callbacks the script defines itself are called first.
   * The block sits between marker comments; the first one carries the settings, so they can be read back.
   */
  const PAGEMSG_START = '--knobOx:pages ';
  const PAGEMSG_END = '--/knobOx:pages';
  const PAGEMSG_NAME = 'knobOxPages';
  const PAGEMSG_DEFAULT = { cc: false, n: 100, ch: 16, sx: false, id: 1, out: 0, init: true };
  const PAGEMSG_RE = /(^|\n)--knobOx:pages ([^\n]*)\n[\s\S]*?\n--\/knobOx:pages[^\n]*(?=\n|$)/;
  const SCRIPT_MAX_BYTES = 8191;

  function clampInt(v, lo, hi, def) {
    v = Number(v);
    return Number.isInteger(v) ? Math.max(lo, Math.min(hi, v)) : def;
  }
  function pageMsgClean(c) {
    const d = PAGEMSG_DEFAULT;
    c = c || {};
    return {
      cc: !!c.cc, n: clampInt(c.n, 0, 127, d.n), ch: clampInt(c.ch, 1, 16, d.ch),
      sx: !!c.sx, id: clampInt(c.id, 0, 127, d.id), out: clampInt(c.out, 0, 15, d.out), init: c.init === undefined ? d.init : !!c.init,
    };
  }
  /* Settings of the block in the scene script, or null if there is none. */
  function pageMsgGet(scene) {
    const code = scene && scene.code;
    if (!code) return null;
    for (const text of [code.code, code.fullScript]) {
      const m = PAGEMSG_RE.exec(text || '');
      if (!m) continue;
      try { return pageMsgClean(JSON.parse(m[2])); } catch (e) { return pageMsgClean(null); }
    }
    return null;
  }
  function pageMsgLua(c) {
    c = pageMsgClean(c);
    const send = [];
    if (c.cc) send.push('midi.sendCC(' + c.out + ',' + (c.ch - 1) + ',' + c.n + ',p)');
    if (c.sx) send.push('midi.sendSysex(' + c.out + ',{0xF0,0x7D,' + c.id + ',p,0xF7})');
    return [
      PAGEMSG_START + JSON.stringify(c),
      'do',
      c.init ? 'local P,I=page.onPageChange,page.onInit' : 'local P=page.onPageChange',
      'local function s(p) ' + send.join(' ') + ' end',
      'page.onPageChange=function(a,b) if P then P(a,b) end s(b) end',
      c.init ? 'page.onInit=function() if I then I() end s(controller.getPage()) end' : null,
      'end',
      PAGEMSG_END,
    ].filter(Boolean).join('\n');
  }
  function stripPageMsg(text) {
    const t = (text || '').replace(PAGEMSG_RE, '');
    return t.trim() ? t.replace(/\n+$/, '\n') : '';
  }
  function appendBlock(text, block) {
    return text ? text.replace(/\n*$/, '\n') + block + '\n' : block + '\n';
  }
  /*
   * Write (or, with neither CC nor SysEx on, remove) the block in code.code, the script the E16 runs, and in
   * code.fullScript, the source the OXI App shows. A scene without a script gets the script name knobOxPages.
   * Returns the byte size of code.code.
   */
  function pageMsgSet(scene, cfg) {
    const c = pageMsgClean(cfg);
    const code = scene.code || (scene.code = { code: '', fullScript: '', scriptName: '' });
    const own = stripPageMsg(code.code);
    const src = stripPageMsg(code.fullScript);
    if (c.cc || c.sx) {
      const block = pageMsgLua(c);
      code.code = appendBlock(own, block);
      // The source gets the block too, unless it is missing while the script has code of its own.
      if (src || !own) code.fullScript = appendBlock(src, block);
      if (!code.scriptName) code.scriptName = PAGEMSG_NAME;
    } else {
      code.code = own;
      code.fullScript = src;
      if (!own.trim() && code.scriptName === PAGEMSG_NAME) code.scriptName = '';
    }
    return utf8Length(code.code);
  }
  function utf8Length(s) {
    return typeof TextEncoder !== 'undefined' ? new TextEncoder().encode(s || '').length : Buffer.byteLength(s || '', 'utf8');
  }

  function validateScene(s) {
    if (!s || typeof s !== 'object') return 'Not a JSON object.';
    if (!Array.isArray(s.pages)) return 'Field "pages" is missing.';
    for (const p of s.pages) {
      if (!Array.isArray(p.encoders)) return 'Page without "encoders".';
      for (const e of p.encoders) {
        if (!e.push_action || !Array.isArray(e.turn_actions)) return 'Encoder without push_action/turn_actions.';
      }
    }
    return null;
  }

  const api = {
    TURN_TYPES, PUSH_TYPES, PUSH_MODES, ROLES, ROLE_LABEL,
    ACTION_OUTPUTS, PAGE_OUTPUTS, ACCEL_MODES, DISPLAYS, PALETTE, WHITE,
    noteName, getAction, typeTable, typeLabel, isCC, ccKey, ccNumber, setActionType, setCC14Msb, CC14_MSB_MAX, CC14_LSB,
    pageChannel, setPageChannel, effectiveChannel,
    actionFields, actionSummary, collectCCUses, distinctOwners, rangesText,
    orderIndices, distributeCC, colorCss, paletteGroups, autoPalette, AUTO_SCHEMES, deepClone, iconGet, iconSet, iconFromText, iconFromRGBA, validateScene,
    NAV_DEFAULT, NAV_COLS, navStep, navTarget, navStepLabel, navTemplateText, navFromPage, applyNav, cleanNavTemplates,
    pagesToEntry, checkPageEntry, insertPages,
    PAGEMSG_DEFAULT, PAGEMSG_NAME, SCRIPT_MAX_BYTES, pageMsgGet, pageMsgLua, pageMsgSet, utf8Length,
  };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  else root.E16 = api;
})(typeof window !== 'undefined' ? window : globalThis);
