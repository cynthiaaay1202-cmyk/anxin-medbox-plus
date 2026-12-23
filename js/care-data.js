/* Local demonstration store for the family and clinician views. */
(function (global) {
  'use strict';
  var key = /\.github\.io$/i.test(global.location.hostname) ? 'anxin_three_care_v1' : 'anxin_care_v1';
  var grace = 30;
  var people = [
    { id: 'wang', name: '王阿姨', familyName: '王秀兰', relation: '妈妈', code: 'AX1001', meds: ['降压药', '钙片'] },
    { id: 'li', name: '李叔叔', familyName: '李国强', relation: '爸爸', code: 'AX1002', meds: ['降糖药', '维生素'] },
    { id: 'local', name: '本机老人', relation: '老人端联动', code: 'AX1003' }
  ];
  var reviews = {
    wang: { visitAgo: 21, items: [
      { cadence: 2, checks: [12, 13, 12, 17], perCourse: 28, prescribed: 2, sincePrescription: 39 },
      { cadence: 1, checks: [5, 6, 6, 8], perCourse: 14, prescribed: 2, sincePrescription: 17 }
    ] },
    li: { visitAgo: 16, items: [
      { cadence: 2, checks: [12, 11, 13, 16], perCourse: 14, prescribed: 3, sincePrescription: 28 },
      { cadence: 1, checks: [5, 5, 6, 7], perCourse: 14, prescribed: 2, sincePrescription: 11 }
    ] }
  };

  function day(daysAgo) {
    var d = new Date();
    if (daysAgo) d.setDate(d.getDate() - daysAgo);
    return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-');
  }

  function load() {
    try {
      var saved = JSON.parse(localStorage.getItem(key));
      if (saved && saved.version === 1) return saved;
    } catch (_) {}
    var fresh = { version: 1, bindings: ['wang', 'li'], local: null, events: {}, read: {} };
    fresh.events[eventKey(day(), 'wang', 'noon')] = { status: 'present', observedMinute: 13 * 60 };
    save(fresh, false);
    return fresh;
  }

  function save(s, notify) {
    try {
      localStorage.setItem(key, JSON.stringify(s));
    } catch (_) { return false; }
    if (notify !== false) global.dispatchEvent(new Event('care-update'));
    return true;
  }

  function person(s, id) {
    var p = people.find(function (item) { return item.id === id; });
    return p && (id !== 'local' || s.local) ? p : null;
  }

  function record(s, p, date) {
    if (p.id === 'local') {
      return s.local && s.local.date === date ? s.local : { meds: [], doses: [] };
    }
    var doses = [
      { id: 'morning', label: '早起后', time: '07:30' },
      { id: 'noon', label: '午饭后', time: '12:30' },
      { id: 'night', label: '睡前', time: '21:00' }
    ];
    return {
      meds: p.meds,
      doses: doses.map(function (d, i) {
        d.meds = [p.meds[i === 2 ? 1 : 0]];
        d.status = i === 0 ? 'taken' : 'pending';
        d.takenAt = i === 0 ? '07:35' : '';
        return d;
      })
    };
  }

  // Only the seeded patients have historical prescription and confirmation data.
  function review(s, p) {
    var sample = reviews[p.id];
    if (!sample) return {
      meds: p.id === 'local' && s.local ? s.local.meds : [], items: [], available: false
    };
    var elapsed = 0;
    var periods = [7, 7, 7, 9].map(function (length, i) {
      var from = day(29 - elapsed);
      elapsed += length;
      return {
        from: from, to: day(30 - elapsed),
        planned: sample.items.reduce(function (sum, row) { return sum + row.cadence * length; }, 0),
        confirmed: sample.items.reduce(function (sum, row) { return sum + row.checks[i]; }, 0)
      };
    });
    var items = sample.items.map(function (row, i) {
      return Object.assign({}, row, {
        name: p.meds[i],
        planned: elapsed * row.cadence,
        confirmed: row.checks.reduce(function (sum, value) { return sum + value; }, 0),
        completed: Math.floor(row.sincePrescription / row.perCourse),
        partial: row.sincePrescription % row.perCourse
      });
    });
    return {
      available: true, items: items, periods: periods, visitDate: day(sample.visitAgo),
      from: day(29), to: day(),
      planned: items.reduce(function (sum, row) { return sum + row.planned; }, 0),
      confirmed: items.reduce(function (sum, row) { return sum + row.confirmed; }, 0)
    };
  }

  function eventKey(date, id, doseId) { return [date, id, doseId].join('/'); }

  function dueMinutes(time) {
    if (!/^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(time)) return null;
    var fields = time.split(':');
    return +fields[0] * 60 + +fields[1];
  }

  function alerts(s, date) {
    var list = [];
    s.bindings.forEach(function (id) {
      var p = person(s, id);
      if (!p) return;
      record(s, p, date).doses.forEach(function (d) {
        var eid = eventKey(date, id, d.id);
        var e = s.events[eid];
        var due = dueMinutes(d.time);
        if (d.status !== 'taken' && e && e.status === 'present' &&
            due !== null && e.observedMinute >= due + grace) {
          list.push({ id: eid, person: p, dose: d, event: e, read: !!s.read[eid] });
        }
      });
    });
    return list.sort(function (a, b) { return b.event.observedMinute - a.event.observedMinute; });
  }

  function bind(code) {
    var s = load();
    var p = people.find(function (item) { return item.code === code; });
    if (!p || !person(s, p.id)) return '没有找到可绑定的老人，请检查体验码或先在老人端开启联动。';
    if (s.bindings.indexOf(p.id) !== -1) return '这位老人已经绑定。';
    if (s.bindings.length >= 2) return '已绑定两位老人，请先释放一个绑定位置。';
    s.bindings.push(p.id);
    return save(s) ? '' : '无法保存绑定，请检查浏览器存储设置。';
  }

  function unbind(id) {
    var s = load();
    s.bindings = s.bindings.filter(function (item) { return item !== id; });
    return save(s);
  }

  function simulate(id, doseId, status) {
    var s = load(), date = day(), p = person(s, id);
    if (!p || s.bindings.indexOf(id) === -1) return false;
    var d = record(s, p, date).doses.find(function (item) { return item.id === doseId; });
    if (!d || d.status === 'taken') return false;
    var due = dueMinutes(d.time);
    if (due === null) return false;
    var eid = eventKey(date, id, doseId);
    if (status === 'unknown') delete s.events[eid];
    else s.events[eid] = { status: status === 'removed' ? 'removed' : 'present',
      observedMinute: due + (status === 'early' ? 0 : grace) };
    // Keep acknowledgements keyed by the original daily alert, even if a signal is replayed.
    Object.keys(s.events).concat(Object.keys(s.read)).forEach(function (k) {
      if (k.split('/')[0] !== date) { delete s.events[k]; delete s.read[k]; }
    });
    return save(s);
  }

  function markRead(id) {
    var s = load();
    if (!alerts(s, day()).some(function (a) { return a.id === id; })) return false;
    s.read[id] = true;
    return save(s);
  }

  function summary(state) {
    var meds = (state.meds || []).filter(function (m) { return m.active; });
    function name(m) { return String(m.name || '').slice(0, 60); }
    return {
      date: day(),
      meds: meds.map(name),
      doses: (state.doses || []).map(function (d) {
        return { id: d.id, label: d.label, time: d.time, status: d.status, takenAt: d.takenAt,
          meds: meds.filter(function (m) { return (d.medIds || []).indexOf(m.id) !== -1; }).map(name) };
      }).filter(function (d) { return d.meds.length > 0; })
    };
  }

  function setSharing(state, enabled) {
    var s = load();
    var token = enabled ? Date.now().toString(36) + Math.random().toString(36).slice(2) : null;
    s.local = enabled ? Object.assign(summary(state), { token: token }) : null;
    if (!enabled) {
      s.bindings = s.bindings.filter(function (id) { return id !== 'local'; });
      Object.keys(s.events).concat(Object.keys(s.read)).forEach(function (id) {
        if (id.split('/')[1] === 'local') { delete s.events[id]; delete s.read[id]; }
      });
    }
    if (!save(s)) return false;
    state.portalShareToken = token;
    return true;
  }

  function sharing(state) {
    var local = load().local;
    return !!(local && local.token === state.portalShareToken);
  }

  function sync(state) {
    if (!state || !state.loggedIn || !state.portalShareToken) return;
    var s = load();
    if (!s.local || s.local.token !== state.portalShareToken || s.local.date !== day()) return;
    var updated = Object.assign(summary(state), { token: state.portalShareToken });
    if (JSON.stringify(updated) === JSON.stringify(s.local)) return;
    s.local = updated;
    save(s);
  }

  global.CareData = { key: key, day: day, load: load, person: person, record: record, review: review,
    patients: function (s) { return people.filter(function (p) { return person(s, p.id); }); },
    eventKey: eventKey, alerts: alerts, bind: bind, unbind: unbind, simulate: simulate,
    markRead: markRead, sharing: sharing, setSharing: setSharing, sync: sync };
})(window);
