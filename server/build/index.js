'use strict';

function __values(o) {
  var s = typeof Symbol === "function" && Symbol.iterator,
    m = s && o[s],
    i = 0;
  if (m) return m.call(o);
  if (o && typeof o.length === "number") return {
    next: function next() {
      if (o && i >= o.length) o = void 0;
      return {
        value: o && o[i++],
        done: !o
      };
    }
  };
  throw new TypeError(s ? "Object is not iterable." : "Symbol.iterator is not defined.");
}
function __read(o, n) {
  var m = typeof Symbol === "function" && o[Symbol.iterator];
  if (!m) return o;
  var i = m.call(o),
    r,
    ar = [],
    e;
  try {
    while ((n === void 0 || n-- > 0) && !(r = i.next()).done) ar.push(r.value);
  } catch (error) {
    e = {
      error: error
    };
  } finally {
    try {
      if (r && !r.done && (m = i["return"])) m.call(i);
    } finally {
      if (e) throw e.error;
    }
  }
  return ar;
}
function __spreadArray(to, from, pack) {
  if (pack || arguments.length === 2) for (var i = 0, l = from.length, ar; i < l; i++) {
    if (ar || !(i in from)) {
      if (!ar) ar = Array.prototype.slice.call(from, 0, i);
      ar[i] = from[i];
    }
  }
  return to.concat(ar || Array.prototype.slice.call(from));
}
typeof SuppressedError === "function" ? SuppressedError : function (error, suppressed, message) {
  var e = new Error(message);
  return e.name = "SuppressedError", e.error = error, e.suppressed = suppressed, e;
};

var Opcodes = {
  SubmitTurnAction: 1,
  ClientReady: 2,
  SnapshotPublic: 101,
  TurnStart: 102,
  PlayerSubmitted: 103,
  TurnResolvedPublic: 104,
  GameOver: 105,
  SnapshotPrivate: 201,
  HandDelta: 202
};

function normalizeAndValidateConfig(cfg) {
  var e_1, _a;
  var _b, _c, _d;
  var maxPlayers = Math.max(2, Math.min(8, (_b = cfg.maxPlayers) !== null && _b !== void 0 ? _b : 8));
  var turnMs = Math.max(3000, Math.min(120000, (_c = cfg.turnMs) !== null && _c !== void 0 ? _c : 20000));
  var teamLayout = Array.isArray(cfg.teamLayout) ? cfg.teamLayout.slice() : [];
  var sum = teamLayout.reduce(function (a, b) {
    return a + b;
  }, 0);
  if (sum <= 0 || sum > 8) {
    throw new Error('Invalid teamLayout: sum must be 1..8');
  }
  if (sum > maxPlayers) {
    throw new Error('Invalid config: teamLayout sum exceeds maxPlayers');
  }
  try {
    for (var teamLayout_1 = __values(teamLayout), teamLayout_1_1 = teamLayout_1.next(); !teamLayout_1_1.done; teamLayout_1_1 = teamLayout_1.next()) {
      var n = teamLayout_1_1.value;
      if (!Number.isInteger(n) || n <= 0) throw new Error('Invalid teamLayout: sizes must be positive ints');
    }
  } catch (e_1_1) {
    e_1 = {
      error: e_1_1
    };
  } finally {
    try {
      if (teamLayout_1_1 && !teamLayout_1_1.done && (_a = teamLayout_1["return"])) _a.call(teamLayout_1);
    } finally {
      if (e_1) throw e_1.error;
    }
  }
  var mode = (_d = cfg.mode) !== null && _d !== void 0 ? _d : teamLayout.every(function (n) {
    return n === 1;
  }) ? 'FFA' : 'TEAM';
  return {
    mode: mode,
    teamLayout: teamLayout,
    turnMs: turnMs,
    maxPlayers: maxPlayers
  };
}

function makeAutoAction() {
  return {
    type: 'pass'
  };
}

function makePublicSnapshot(state) {
  return {
    matchId: state.matchId,
    config: state.config,
    turnId: state.turnId,
    phase: state.phase,
    deadlineUnixMs: state.deadlineUnixMs,
    players: Array.from(state.players.values()).map(function (p) {
      return {
        userId: p.userId,
        displayName: p.displayName,
        teamId: p.teamId,
        connected: p.connected,
        submittedTurnId: p.submittedTurnId,
        handSize: p.hand.length
      };
    })
  };
}
function makePrivateSnapshot(state, player) {
  return {
    turnId: state.turnId,
    hand: player.hand.slice()
  };
}

var moduleName = 'opencardgame_match';
var encoder = function encoder(payload) {
  return JSON.stringify(payload);
};
function nowMs() {
  return Date.now();
}
function computeTeamIdForJoin(state) {
  var e_1, _a;
  var teamLayout = state.config.teamLayout;
  var teamSlots = teamLayout.slice();
  var counts = new Array(teamLayout.length).fill(0);
  try {
    for (var _b = __values(state.players.values()), _c = _b.next(); !_c.done; _c = _b.next()) {
      var p = _c.value;
      counts[p.teamId]++;
    }
  } catch (e_1_1) {
    e_1 = {
      error: e_1_1
    };
  } finally {
    try {
      if (_c && !_c.done && (_a = _b["return"])) _a.call(_b);
    } finally {
      if (e_1) throw e_1.error;
    }
  }
  for (var i = 0; i < teamSlots.length; i++) {
    if (counts[i] < teamSlots[i]) return i;
  }
  return 0;
}
function listAllPresences(state) {
  var e_2, _a;
  var out = [];
  try {
    for (var _b = __values(state.players.values()), _c = _b.next(); !_c.done; _c = _b.next()) {
      var p = _c.value;
      out.push.apply(out, __spreadArray([], __read(p.presences), false));
    }
  } catch (e_2_1) {
    e_2 = {
      error: e_2_1
    };
  } finally {
    try {
      if (_c && !_c.done && (_a = _b["return"])) _a.call(_b);
    } finally {
      if (e_2) throw e_2.error;
    }
  }
  return out;
}
function sendPublicSnapshot(state, dispatcher) {
  dispatcher.broadcastMessage(Opcodes.SnapshotPublic, encoder(makePublicSnapshot(state)), listAllPresences(state), null, true);
}
function sendPrivateSnapshot(state, dispatcher, player) {
  dispatcher.broadcastMessage(Opcodes.SnapshotPrivate, encoder(makePrivateSnapshot(state, player)), player.presences, null, true);
}
function dealStartingHand(player) {
  player.hand = ['C001', 'C002', 'C003'];
}
function startPlanningPhase(state, dispatcher) {
  var e_3, _a, e_4, _b;
  state.phase = 'PLANNING';
  state.turnId += 1;
  state.deadlineUnixMs = nowMs() + state.config.turnMs;
  try {
    for (var _c = __values(state.players.values()), _d = _c.next(); !_d.done; _d = _c.next()) {
      var p = _d.value;
      p.submittedTurnId = undefined;
      p.submittedAction = undefined;
      p.submittedIsAuto = undefined;
    }
  } catch (e_3_1) {
    e_3 = {
      error: e_3_1
    };
  } finally {
    try {
      if (_d && !_d.done && (_a = _c["return"])) _a.call(_c);
    } finally {
      if (e_3) throw e_3.error;
    }
  }
  var msg = {
    turnId: state.turnId,
    deadlineUnixMs: state.deadlineUnixMs
  };
  dispatcher.broadcastMessage(Opcodes.TurnStart, encoder(msg), listAllPresences(state), null, true);
  sendPublicSnapshot(state, dispatcher);
  try {
    for (var _e = __values(state.players.values()), _f = _e.next(); !_f.done; _f = _e.next()) {
      var p = _f.value;
      sendPrivateSnapshot(state, dispatcher, p);
    }
  } catch (e_4_1) {
    e_4 = {
      error: e_4_1
    };
  } finally {
    try {
      if (_f && !_f.done && (_b = _e["return"])) _b.call(_e);
    } finally {
      if (e_4) throw e_4.error;
    }
  }
}
function allEligiblePlayersSubmitted(state) {
  var e_5, _a;
  try {
    for (var _b = __values(state.players.values()), _c = _b.next(); !_c.done; _c = _b.next()) {
      var p = _c.value;
      if (!p.connected) continue;
      if (p.submittedTurnId !== state.turnId) return false;
    }
  } catch (e_5_1) {
    e_5 = {
      error: e_5_1
    };
  } finally {
    try {
      if (_c && !_c.done && (_a = _b["return"])) _a.call(_b);
    } finally {
      if (e_5) throw e_5.error;
    }
  }
  return true;
}
function resolveTurn(state, dispatcher) {
  var e_6, _a;
  var _b, _c;
  state.phase = 'RESOLVE';
  var publicEvents = [];
  try {
    for (var _d = __values(state.players.values()), _e = _d.next(); !_e.done; _e = _d.next()) {
      var p = _e.value;
      if (p.submittedTurnId !== state.turnId) {
        p.submittedTurnId = state.turnId;
        p.submittedAction = makeAutoAction();
        p.submittedIsAuto = true;
        var submitted = {
          userId: p.userId,
          turnId: state.turnId,
          isAuto: true
        };
        dispatcher.broadcastMessage(Opcodes.PlayerSubmitted, encoder(submitted), listAllPresences(state), null, true);
      }
      publicEvents.push({
        type: 'player_action',
        userId: p.userId,
        actionType: (_c = (_b = p.submittedAction) === null || _b === void 0 ? void 0 : _b.type) !== null && _c !== void 0 ? _c : 'unknown',
        isAuto: !!p.submittedIsAuto
      });
    }
  } catch (e_6_1) {
    e_6 = {
      error: e_6_1
    };
  } finally {
    try {
      if (_e && !_e.done && (_a = _d["return"])) _a.call(_d);
    } finally {
      if (e_6) throw e_6.error;
    }
  }
  var msg = {
    turnId: state.turnId,
    events: publicEvents
  };
  dispatcher.broadcastMessage(Opcodes.TurnResolvedPublic, encoder(msg), listAllPresences(state), null, true);
  startPlanningPhase(state, dispatcher);
}
function matchInit(ctx, logger, nk, params) {
  var _a;
  var config = normalizeAndValidateConfig((_a = params === null || params === void 0 ? void 0 : params.config) !== null && _a !== void 0 ? _a : {});
  var state = {
    matchId: ctx.matchId,
    config: config,
    phase: 'LOBBY',
    turnId: 0,
    deadlineUnixMs: undefined,
    players: new Map()
  };
  var label = JSON.stringify({
    mode: config.mode,
    teamLayout: config.teamLayout,
    maxPlayers: config.maxPlayers
  });
  logger.info('matchInit: %s', label);
  return {
    state: state,
    tickRate: 10,
    label: label
  };
}
function matchJoinAttempt(ctx, logger, nk, dispatcher, tick, state, presence, metadata) {
  if (state.players.size >= state.config.maxPlayers) return {
    state: state,
    accept: false,
    rejectMessage: 'match_full'
  };
  if (state.phase === 'GAMEOVER') return {
    state: state,
    accept: false,
    rejectMessage: 'match_over'
  };
  return {
    state: state,
    accept: true
  };
}
function matchJoin(ctx, logger, nk, dispatcher, tick, state, presences) {
  var e_7, _a, e_8, _b;
  try {
    for (var presences_1 = __values(presences), presences_1_1 = presences_1.next(); !presences_1_1.done; presences_1_1 = presences_1.next()) {
      var presence = presences_1_1.value;
      var userId = presence.userId;
      var existing = state.players.get(userId);
      if (existing) {
        existing.presences.push(presence);
        existing.connected = true;
      } else {
        var teamId = computeTeamIdForJoin(state);
        var p = {
          userId: userId,
          displayName: presence.username,
          teamId: teamId,
          presences: [presence],
          connected: true,
          ready: false,
          hand: []
        };
        dealStartingHand(p);
        state.players.set(userId, p);
      }
    }
  } catch (e_7_1) {
    e_7 = {
      error: e_7_1
    };
  } finally {
    try {
      if (presences_1_1 && !presences_1_1.done && (_a = presences_1["return"])) _a.call(presences_1);
    } finally {
      if (e_7) throw e_7.error;
    }
  }
  sendPublicSnapshot(state, dispatcher);
  try {
    for (var presences_2 = __values(presences), presences_2_1 = presences_2.next(); !presences_2_1.done; presences_2_1 = presences_2.next()) {
      var presence = presences_2_1.value;
      var p = state.players.get(presence.userId);
      if (p) sendPrivateSnapshot(state, dispatcher, p);
    }
  } catch (e_8_1) {
    e_8 = {
      error: e_8_1
    };
  } finally {
    try {
      if (presences_2_1 && !presences_2_1.done && (_b = presences_2["return"])) _b.call(presences_2);
    } finally {
      if (e_8) throw e_8.error;
    }
  }
  return {
    state: state
  };
}
function matchLeave(ctx, logger, nk, dispatcher, tick, state, presences) {
  var e_9, _a;
  var _loop_1 = function _loop_1(presence) {
    var p = state.players.get(presence.userId);
    if (!p) return "continue";
    p.presences = p.presences.filter(function (pr) {
      return pr.sessionId !== presence.sessionId;
    });
    if (p.presences.length === 0) p.connected = false;
  };
  try {
    for (var presences_3 = __values(presences), presences_3_1 = presences_3.next(); !presences_3_1.done; presences_3_1 = presences_3.next()) {
      var presence = presences_3_1.value;
      _loop_1(presence);
    }
  } catch (e_9_1) {
    e_9 = {
      error: e_9_1
    };
  } finally {
    try {
      if (presences_3_1 && !presences_3_1.done && (_a = presences_3["return"])) _a.call(presences_3);
    } finally {
      if (e_9) throw e_9.error;
    }
  }
  sendPublicSnapshot(state, dispatcher);
  return {
    state: state
  };
}
function matchLoop(ctx, logger, nk, dispatcher, tick, state, messages) {
  var e_10, _a;
  try {
    for (var messages_1 = __values(messages), messages_1_1 = messages_1.next(); !messages_1_1.done; messages_1_1 = messages_1.next()) {
      var m = messages_1_1.value;
      var userId = m.sender.userId;
      var p = state.players.get(userId);
      if (!p) continue;
      if (m.opCode === Opcodes.ClientReady) {
        var msg = JSON.parse(nk.binaryToString(m.data));
        p.ready = !!msg.ready;
        continue;
      }
      if (m.opCode === Opcodes.SubmitTurnAction) {
        if (state.phase !== 'PLANNING') continue;
        var msg = JSON.parse(nk.binaryToString(m.data));
        if (msg.turnId !== state.turnId) continue;
        p.submittedTurnId = state.turnId;
        p.submittedAction = msg.action;
        p.submittedIsAuto = false;
        var submitted = {
          userId: p.userId,
          turnId: state.turnId
        };
        dispatcher.broadcastMessage(Opcodes.PlayerSubmitted, encoder(submitted), listAllPresences(state), null, true);
        continue;
      }
    }
  } catch (e_10_1) {
    e_10 = {
      error: e_10_1
    };
  } finally {
    try {
      if (messages_1_1 && !messages_1_1.done && (_a = messages_1["return"])) _a.call(messages_1);
    } finally {
      if (e_10) throw e_10.error;
    }
  }
  if (state.phase === 'LOBBY') {
    var connectedPlayers = Array.from(state.players.values()).filter(function (p) {
      return p.connected;
    });
    if (connectedPlayers.length >= 2 && connectedPlayers.every(function (p) {
      return p.ready;
    })) {
      startPlanningPhase(state, dispatcher);
    }
    return {
      state: state
    };
  }
  if (state.phase === 'PLANNING') {
    var timeUp = typeof state.deadlineUnixMs === 'number' && nowMs() >= state.deadlineUnixMs;
    if (timeUp || allEligiblePlayersSubmitted(state)) {
      resolveTurn(state, dispatcher);
    }
  }
  return {
    state: state
  };
}
function matchTerminate(ctx, logger, nk, dispatcher, tick, state, graceSeconds) {
  logger.info('matchTerminate: grace=%d', graceSeconds);
  return {
    state: state
  };
}
function matchSignal(ctx, logger, nk, dispatcher, tick, state, data) {
  return {
    state: state,
    data: data
  };
}

var rpcCreateMatch = function rpcCreateMatch(ctx, logger, nk, payload) {
  var _a;
  var req = payload ? JSON.parse(payload) : {};
  var config = normalizeAndValidateConfig((_a = req.config) !== null && _a !== void 0 ? _a : {});
  var matchId = nk.matchCreate('opencardgame_match', {
    config: config
  });
  var res = {
    matchId: matchId,
    config: config
  };
  return JSON.stringify(res);
};

function InitModule(ctx, logger, nk, initializer) {
  initializer.registerMatch(moduleName, {
    matchInit: matchInit,
    matchJoinAttempt: matchJoinAttempt,
    matchJoin: matchJoin,
    matchLeave: matchLeave,
    matchLoop: matchLoop,
    matchTerminate: matchTerminate,
    matchSignal: matchSignal
  });
  initializer.registerRpc('opencardgame_create_match', rpcCreateMatch);
  logger.info('OpenCardGame server logic loaded.');
}
!InitModule && InitModule.bind(null);
