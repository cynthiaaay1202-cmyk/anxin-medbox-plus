(function () {
  'use strict';
  var C = window.Components, D = window.CareData;
  var unreadSeen = [];
  var note = '<p class="care-note">' + C.icon('shieldCheck', '', 17) +
    '<span>本机演示 · 不连接真实药盒，不发送跨设备通知</span></p>';
  var escapeMap = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  function e(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (c) { return escapeMap[c]; });
  }
  function ic(name, size) { return C.icon(name, '', size || 22); }
  function go(path, label, icon, extra) {
    return '<button class="care-link ' + (extra || '') + '" type="button" data-go="' + path + '"' +
      (extra === 'is-current' ? ' aria-current="page"' : '') + '>' +
      (icon ? ic(icon, 19) : '') + '<span>' + label + '</span></button>';
  }
  function action(attr, value, label, extra) {
    return '<button class="care-link ' + (extra || '') + '" type="button" ' + attr + '="' +
      e(value) + '">' + label + '</button>';
  }
  function nav(active, s) {
    if (active === 'doctor') return '';
    var n = D.alerts(s, D.day()).filter(function (a) { return !a.read; }).length;
    return '<nav class="care-nav" aria-label="家属端导航">' +
      go('/care-family', '首页', 'home', active === 'home' ? 'is-current' : '') +
      go('/care-alerts', '提醒' + (n ? ' <b class="care-nav__badge">' + n + '</b>' : ''), 'bell', active === 'alerts' ? 'is-current' : '') +
      go('/care-bind', '绑定', 'users', active === 'bind' ? 'is-current' : '') + '</nav>';
  }
  function frame(opts, body, s) {
    return '<div class="page__body care-body' + (opts.kind === 'doctor' ? '' : ' care-body--family') + '"><header class="care-header">' +
      '<div class="care-brand"><span class="care-brand__icon">' + C.logo(24) + '</span><span>安心药匣</span></div>' +
      (opts.back ? go(opts.back, '返回', 'chevronLeft') : go('/roles', '切换端口', 'switchAccount')) +
      '</header><div class="care-hero">' +
      '<p class="care-kicker">' + (opts.kind === 'doctor' ? '医生端' : '家属端') + '</p>' +
      '<h1>' + opts.title + '</h1><p class="care-sub">' + opts.sub + '</p></div>' +
      body + note + '</div>' + nav(opts.active || opts.kind, s);
  }
  function count(record) {
    return record.doses.filter(function (d) { return d.status === 'taken'; }).length;
  }
  function avatar(p) {
    return '<span class="care-avatar care-avatar--' + p.id + '">' + e(p.name.charAt(0)) + '</span>';
  }
  function card(p, s, alerts) {
    var r = D.record(s, p, D.day());
    var n = alerts.filter(function (a) { return a.person.id === p.id; }).length;
    var relation = p.familyName ? p.relation : p.name;
    return '<article class="care-card care-person">' +
      '<span class="care-avatar care-avatar--' + p.id + '" aria-hidden="true">' + e(relation.charAt(0)) + '</span>' +
      '<p class="care-sub">' + e(p.familyName || p.relation) + '</p><h3>' + e(relation) + '</h3>' +
      '<p class="care-progress"><strong>' + count(r) + '</strong> / ' + r.doses.length + ' 顿已确认</p>' +
      '<p class="care-sub' + (n ? ' care-warn' : '') + '">' +
        (n ? n + ' 顿药仓未取' : '暂无未取提醒') + '</p>' +
      go('/care-elder/' + p.id, '查看' + e(relation) + '用药', null, 'care-link--filled') +
      '</article>';
  }
  function emptySlot() {
    return '<article class="care-card care-empty-slot"><span class="care-avatar">' + ic('plus') +
      '</span><h3>添加老人</h3><p class="care-sub">用绑定码关联老人</p>' +
      go('/care-bind', '前往绑定', null, 'care-link--filled') + '</article>';
  }
  function family(s) {
    var alerts = D.alerts(s, D.day());
    var unread = alerts.filter(function (a) { return !a.read; }).length;
    var cards = s.bindings.map(function (id) { return D.person(s, id); }).filter(Boolean)
      .map(function (p) { return card(p, s, alerts); });
    while (cards.length < 2) cards.push(emptySlot());
    return '<section class="care-inbox' + (alerts.length ? ' care-inbox--warn' : '') + '">' +
      '<div class="care-avatar">' + ic('bell') + '</div><div><h2>' +
      (alerts.length ? alerts.length + ' 顿用药待关注' : '暂无未取药提醒') + '</h2><p class="care-sub">' +
      (unread ? unread + ' 条未读提醒' : alerts.length ? '提醒已读，可继续跟进' : '有药仓未取时会在这里提示') +
      '</p></div>' + go('/care-alerts', '查看提醒') + '</section>' +
      '<div class="care-section"><h2>我关心的老人</h2><span class="care-sub">已绑定 ' + s.bindings.length + ' / 2</span></div>' +
      '<div class="care-grid">' + cards.join('') + '</div>';
  }
  function alertsPage(s) {
    var alerts = D.alerts(s, D.day());
    var inbox = alerts.length ? '<div class="care-stack">' + alerts.map(function (a) {
      return '<article class="care-card care-alert"><div class="care-section"><h2>' + a.person.name +
        ' · ' + e(a.dose.label) + '</h2><span class="care-chip care-chip--warn">' +
        (a.read ? '已读' : '未读') + '</span></div><p>计划 ' + e(a.dose.time) +
        ' · 药仓仍未取</p><p class="care-sub">尚无服药确认，可先和老人核对这一顿。</p>' +
        '<div class="care-controls">' +
        go('/care-elder/' + a.person.id, '查看用药', null, 'care-link--filled') +
        (a.read ? '' : action('data-care-read', a.id, '标记已读')) + '</div></article>';
    }).join('') + '</div>' : '<div class="care-card care-empty">' + ic('checkCircle', 32) +
      '<h2>当前没有待关注提醒</h2><p class="care-sub">可打开任一老人的用药详情，体验模拟药仓上报。</p></div>';
    return '<div class="care-stack">' + inbox +
      '<section class="care-card care-alert care-alert-example"><div class="care-section">' +
      '<h2>提醒示例</h2><span class="care-chip care-chip--warn">仅作演示</span></div>' +
      '<h3>王阿姨 · 午饭后药仓未取</h3>' +
      '<p>12:30 计划用药，13:00 药盒仍报告未取药。</p>' +
      '<p class="care-sub">可先联系老人核对。这条是示例，不计入未读提醒。</p>' +
      '<div class="care-controls">' +
      action('data-care-contact-example', '', ic('phone', 19) + '联系老人', 'care-link--filled') +
      '</div></section></div>';
  }
  function bindings(s) {
    return '<section class="care-card care-stack"><h2>已绑定 ' + s.bindings.length + ' / 2</h2>' +
      (s.bindings.length ? s.bindings.map(function (id) {
        var p = D.person(s, id);
        return p ? '<div class="care-listrow">' + avatar(p) + '<div><h3>' + e(p.familyName || p.name) +
          '</h3><p class="care-sub">' + p.relation + '</p></div>' +
          action('data-care-unbind', p.id, '解绑') + '</div>' : '';
      }).join('') : '<p class="care-sub">还没有绑定老人。</p>') + '</section>' +
      '<form class="care-card care-stack" data-care-bind><label for="care-code">输入老人绑定码</label>' +
      '<input id="care-code" name="code" type="text" maxlength="6" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="例如 AX1001" required>' +
      '<p class="care-sub">演示码：王阿姨 AX1001、李叔叔 AX1002。老人端开启联动后可用 AX1003。</p>' +
      '<p class="care-error" role="alert" hidden></p>' +
      '<button class="btn btn--primary btn--block" type="submit">确认绑定</button></form>';
  }
  function htime(min) {
    return String(Math.floor(min / 60) % 24).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0') +
      (min >= 1440 ? '（次日）' : '');
  }
  function doseRow(d, event, warning) {
    var selfReport = d.status === 'taken' ? '老人已确认' + (d.takenAt ? ' · ' + e(d.takenAt) : '') :
      d.status === 'missed' ? '记录为漏服' : '尚未确认服药';
    var sensor = !event ? '药仓未上报' : event.status === 'removed' ? '药仓已取药' : '药仓未取';
    return '<li class="care-dose"><div class="care-section"><h3>' + e(d.label) +
      ' <span class="care-sub num">' + e(d.time) + '</span></h3>' +
      '<span class="care-chip' + (warning ? ' care-chip--warn' : '') + '">' + sensor + '</span></div>' +
      '<p>' + d.meds.map(e).join('、') + '</p><p class="care-sub">' + selfReport +
      (event ? ' · 模拟上报 ' + htime(event.observedMinute) : '') + '</p></li>';
  }
  function details(p, s) {
    var date = D.day(), r = D.record(s, p, date);
    var events = D.alerts(s, date);
    var pending = r.doses.filter(function (d) { return d.status !== 'taken'; });
    var body = '<section class="care-card care-stack care-today"><div class="care-section"><h2>今日服药记录</h2>' +
      '<span class="care-chip">' + count(r) + ' / ' + r.doses.length + ' 顿已确认</span></div>' +
      (r.doses.length ? '<ul>' + r.doses.map(function (d) {
        var id = D.eventKey(date, p.id, d.id);
        return doseRow(d, s.events[id], events.some(function (a) { return a.id === id; }));
      }).join('') + '</ul>' : '<p class="care-sub">今天还没有可查看的用药计划。</p>') +
      '<p class="care-sub">药盒只记录有没有取药；服药情况以老人确认或实际核对为准。</p></section>';
    return body + (pending.length ? '<details class="care-card care-sim"><summary>模拟药仓上报</summary>' +
      '<div class="care-stack"><p class="care-sub">选一顿未确认的药。「超时仍未取」模拟在计划时间后 30 分钟上报，会触发家属端站内提醒。</p>' +
      '<label for="care-dose-select">用药顿次</label><select id="care-dose-select">' +
      pending.map(function (d) {
        return '<option value="' + e(d.id) + '">' + e(d.label) + ' · ' + e(d.time) + '</option>';
      }).join('') + '</select><div class="care-controls">' +
      action('data-care-sim', 'late', '超时仍未取', 'care-link--filled') +
      action('data-care-sim', 'removed', '已取药') +
      action('data-care-sim', 'early', '到点未取') +
      action('data-care-sim', 'unknown', '清除上报') + '</div></div></details>' : '');
  }

  function doctorCard(p, s) {
    var r = D.review(s, p);
    return '<article class="care-card care-person">' + avatar(p) + '<h3>' + p.name + '</h3>' +
      '<p class="care-sub">' + (r.available ? '近 30 天 · 已确认 ' + r.confirmed + ' / ' + r.planned + ' 次' :
        '暂无近期汇总') + '</p><p class="care-sub">' +
      (r.available ? '上次开药 ' + r.visitDate : '暂无处方记录') + '</p>' +
      go('/care-patient/' + p.id, '查看复诊摘要', null, 'care-link--filled') + '</article>';
  }

  function reviewChart(periods) {
    // The four x positions are categorical: each represents one consecutive date range.
    var points = periods.map(function (p, i) {
      var rate = Math.round(p.confirmed * 100 / p.planned);
      return { x: 62 + i * 74, y: 128 - rate, rate: rate, period: p };
    });
    var grid = [100, 75, 50, 25, 0].map(function (n) {
      var y = 128 - n;
      return '<line x1="49" x2="300" y1="' + y + '" y2="' + y + '"/>' +
        '<text x="43" y="' + (y + 4) + '" text-anchor="end">' + n + '%</text>';
    }).join('');
    var marks = points.map(function (p, i) {
      return '<circle cx="' + p.x + '" cy="' + p.y + '" r="4.5"/>' +
        '<text class="care-chart__value" text-anchor="middle" x="' + p.x + '" y="' + (p.y - 10) + '">' + p.rate + '%</text>' +
        '<text text-anchor="middle" x="' + p.x + '" y="152">第 ' + (i + 1) + ' 段</text>';
    }).join('');
    return '<figure class="care-chart"><figcaption>用药确认率趋势 <span class="care-sub">示例数据</span></figcaption>' +
      '<svg viewBox="0 0 310 161" role="img" aria-label="近 30 天四段用药确认率依次为 ' +
      points.map(function (p) { return p.rate + '%'; }).join('、') + '">' + grid +
      '<polyline points="' + points.map(function (p) { return p.x + ',' + p.y; }).join(' ') + '"/>' + marks +
      '</svg><details class="care-chart__details"><summary>查看每段统计</summary><ul>' +
      points.map(function (p, i) {
        var row = p.period;
        return '<li><span>第 ' + (i + 1) + ' 段 · ' + row.from + ' 至 ' + row.to + '</span>' +
          '<strong class="num">已确认 ' + row.confirmed + ' / ' + row.planned + ' 次 · ' + p.rate + '%</strong></li>';
      }).join('') + '</ul></details></figure>';
  }

  function doctorDetails(p, s) {
    var r = D.review(s, p);
    var overview = '<section class="care-card care-stack"><div class="care-section">' +
      '<h2>近期整体用药</h2><span class="care-chip">近 30 天</span></div>';
    var prescription = '<section class="care-card care-stack"><h2>上次开药与疗程</h2>';
    if (!r.available) {
      return overview + '<p>暂无近期用药汇总。</p><p class="care-sub">当前仅共享本机已登记的药名。</p></section>' +
        prescription + '<p>暂无上次处方或疗程记录。</p></section>' +
        (r.meds.length ? '<section class="care-card care-stack"><h2>本机已登记的药</h2><p>' +
          r.meds.map(e).join('、') + '</p></section>' : '');
    }
    var rate = Math.round(r.confirmed * 100 / r.planned);
    return overview + '<p class="care-sub">' + r.from + ' 至 ' + r.to + '</p>' +
      '<p class="care-review-stat num"><strong>' + rate + '%</strong> 已确认</p>' +
      '<p>已确认 ' + r.confirmed + ' / ' + r.planned + ' 次 · 未确认 ' + (r.planned - r.confirmed) + ' 次</p>' +
      reviewChart(r.periods) +
      '<p class="care-sub">每种药独立计次；未确认不等于漏服。</p></section>' +
      prescription + '<p class="care-sub">上次开药日期：' + r.visitDate + '</p>' +
      '<ul>' + r.items.map(function (row) {
        var progress = row.completed === row.prescribed ? '已完成本次处方所开的疗程' :
          '第 ' + (row.completed + 1) + ' 疗程已确认 ' + row.partial + ' / ' + row.perCourse + ' 次';
        return '<li class="care-dose care-course"><div class="care-section"><h3>' + e(row.name) +
          '</h3><span class="care-chip">完成 ' + row.completed + ' / ' + row.prescribed + ' 个疗程</span></div>' +
          '<p>上次开了 ' + row.prescribed + ' 个疗程 · 每疗程计划 ' + row.perCourse + ' 次</p>' +
          '<p class="care-sub">' + progress + '</p><p class="care-sub">近 30 天已确认 ' +
          row.confirmed + ' / ' + row.planned + ' 次</p></li>';
      }).join('') + '</ul><p class="care-sub">按上次处方后的确认记录统计。以上均为示例，不作为用药依据。</p></section>';
  }

  function attach(root, params) {
    unreadSeen = D.alerts(D.load(), D.day()).filter(function (a) { return !a.read; })
      .map(function (a) { return a.id; });
    var form = root.querySelector('[data-care-bind]');
    if (form) form.addEventListener('submit', function (ev) {
      ev.preventDefault();
      var error = D.bind(form.elements.code.value.trim().toUpperCase());
      if (error) {
        var message = form.querySelector('.care-error');
        message.textContent = error; message.hidden = false;
      } else App.toast('绑定成功');
    });
    root.addEventListener('click', function (ev) {
      var btn = ev.target.closest('[data-care-contact-example], [data-care-read], [data-care-unbind], [data-care-sim]');
      if (!btn) return;
      if (btn.hasAttribute('data-care-contact-example')) {
        App.confirm({
          title: '联系王阿姨',
          text: '可先问问午饭后这顿药是否已经吃了。这是演示，不会实际拨出电话。',
          okText: '模拟拨打',
          onOk: function () { App.toast('已模拟拨打给王阿姨'); }
        });
      } else if (btn.hasAttribute('data-care-read')) {
        D.markRead(btn.getAttribute('data-care-read'));
      } else if (btn.hasAttribute('data-care-unbind')) {
        var id = btn.getAttribute('data-care-unbind'), p = D.person(D.load(), id);
        if (!p) return;
        App.confirm({ title: '解绑' + p.name + '？',
          text: '解绑后，这位老人的用药情况和提醒将从家属端移除。', okText: '确认解绑',
          onOk: function () { App.toast(D.unbind(id) ? '已解绑' : '无法保存变更'); } });
      } else {
        var select = root.querySelector('#care-dose-select');
        if (!D.simulate(params[0], select.value, btn.getAttribute('data-care-sim'))) {
          App.toast('无法上报，请确认绑定、计划和浏览器存储设置');
        } else if (btn.getAttribute('data-care-sim') !== 'late') {
          App.toast('已更新模拟药仓状态');
        }
      }
    });
  }
  function register(name, title, render) {
    App.registerPage('care-' + name, { title: title, render: function (params) {
      return render(D.load(), params);
    }, mount: attach });
  }
  App.registerPage('roles', {
    title: '选择使用身份',
    render: function () {
      var roles = [
        ['elder', 'user', '老人端', '看用药提醒，记录每一顿药'],
        ['family', 'users', '家属端', '查看家人服药情况，接收未取药提醒'],
        ['doctor', 'clipboard', '医生端', '查看患者用药和复诊摘要']
      ];
      return '<div class="page__body care-body role-body"><header class="care-header">' +
        '<div class="care-brand"><span class="care-brand__icon">' + C.logo(24) + '</span><span>安心药匣</span></div>' +
        '</header><div class="care-hero">' +
        '<p class="care-kicker">已登录</p><h1>选择使用身份</h1>' +
        '<p class="care-sub">请选择你这次要使用的端口。</p></div>' +
        '<div class="role-list">' + roles.map(function (r) {
          return '<button type="button" class="care-card role-choice" data-role-choice="' + r[0] + '">' +
            '<span class="role-icon role-icon--' + r[0] + '">' + ic(r[1], 26) + '</span>' +
            '<span><strong>' + r[2] + '</strong><span class="care-sub">' + r[3] + '</span></span>' +
            ic('chevronRight', 20) + '</button>';
        }).join('') + '</div><div class="role-footer">' +
        '<p class="care-sub">演示账号可体验全部三个端口。</p>' +
        go('/login', '退出登录', 'logout') + '</div></div>';
    },
    mount: function (root) {
      root.addEventListener('click', function (ev) {
        var choice = ev.target.closest('[data-role-choice]');
        if (choice) App.chooseRole(choice.getAttribute('data-role-choice'));
      });
    }
  });
  register('family', '家属端', function (s) {
    return frame({ title: '家人用药', sub: '在这里看老人每一顿药的记录和药仓提醒。', active: 'home' }, family(s), s);
  });
  register('alerts', '家属提醒', function (s) {
    return frame({ title: '用药提醒', sub: '到点 30 分钟后仍收到药仓未取信号，才会提醒。', active: 'alerts' }, alertsPage(s), s);
  });
  register('bind', '绑定老人', function (s) {
    return frame({ title: '绑定老人', sub: '一个家属最多关注两位老人。', active: 'bind' }, bindings(s), s);
  });
  register('elder', '老人用药详情', function (s, params) {
    var p = s.bindings.indexOf(params[0]) !== -1 && D.person(s, params[0]);
    return frame({ title: p ? e(p.familyName ? p.relation : p.name) + '的用药' : '未找到绑定老人', sub: p ?
      e(p.familyName || p.relation) + ' · 今日用药与药仓状态' : '请回到家属首页选择已绑定的老人。', active: 'home', back: '/care-family' },
    p ? details(p, s) : '', s);
  });
  register('doctor', '医生端', function (s) {
    var cards = D.patients(s).map(function (p) { return doctorCard(p, s); }).join('');
    return frame({ title: '复诊工作台', kind: 'doctor', sub: '查看近期整体用药、上次开的药和各药疗程进度。' },
      '<div class="care-section"><h2>患者列表</h2><span class="care-chip">只读演示</span></div>' +
      '<div class="care-grid">' + cards + '</div>', s);
  });
  register('patient', '复诊摘要', function (s, params) {
    var p = D.person(s, params[0]);
    return frame({ title: p ? p.name + '的复诊摘要' : '未找到患者', kind: 'doctor',
      sub: p ? '近期用药与疗程 · 只读演示' : '请回到工作台选择可看的演示患者。', back: '/care-doctor' },
    p ? doctorDetails(p, s) : '', s);
  });

  window.CarePortals = { refresh: function () {
    var page = App.current;
    if (!page || page.name.indexOf('care-') !== 0) return;
    var s = D.load(), isFamily = !/^care-(doctor|patient)$/.test(page.name);
    var incoming = isFamily && D.alerts(s, D.day()).find(function (a) {
      return !a.read && unreadSeen.indexOf(a.id) === -1;
    });
    var old = page.el.querySelector('.care-body'), scroll = old.scrollTop;
    var sim = old.querySelector('.care-sim'), wasOpen = sim && sim.open;
    var selected = old.querySelector('#care-dose-select');
    var code = old.querySelector('#care-code');
    var oldCode = code && code.value;
    var oldValue = selected && selected.value;
    var codeFocused = code && code === document.activeElement;
    App.rerender();
    var body = App.current.el.querySelector('.care-body');
    var nextCode = body.querySelector('#care-code');
    if (nextCode && oldCode) nextCode.value = oldCode;
    if (codeFocused && nextCode) nextCode.focus({ preventScroll: true });
    sim = body.querySelector('.care-sim');
    if (sim && wasOpen) {
      sim.open = true;
      selected = sim.querySelector('select');
      if (Array.from(selected.options).some(function (o) { return o.value === oldValue; })) selected.value = oldValue;
    }
    body.scrollTop = scroll;
    if (incoming) App.toast(incoming.person.name + '有一顿药仓未取，请查看提醒');
  } };
})();
