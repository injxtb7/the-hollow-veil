/* The Hollow Veil — MUSIC SAMPLE + ROLLOUT BATCHES 1-2 (branch
   gandalf-music-sample, off build 220 e8d05e0). Real-recording area music
   behind HV2.MUSIC_SAMPLE (default ON in this branch). Every area theme,
   plus the boss and ending mode themes, now plays a real pre-1926
   recording instead of the synthesized tune; only the title theme stays
   synth (and silent by default — the Wayfaring Stranger title-song work
   owns the title screen). The whole synth Theme engine is untouched.
   With the flag off (HV2.MUSIC_SAMPLE = false) the game behaves exactly
   as build 220.

   How it works: watches what the Theme engine wants (Theme.want). When the
   wanted theme has a recording, the synth music bus is faded down and the
   recording loops through its own deck into the music bus (so the Music
   volume slider and mute still govern it). On any theme change, boss fight,
   rhythm mode, or mute, it hands back to the synth.

   Tracks (full provenance: ~/workspace/hollow-veil-music-rework/PROVENANCE.md).
   All compositions traditional / public domain; all recordings published
   before 1926 — public domain in the US on both layers. Loops are
   phrase-matched whole tune cycles with a 3s raised-cosine crossfade into
   the pre-roll, 55 Hz high-pass, level-matched to the town sample
   (RMS -25.6 dBFS), MP3 mono (96 kbps; 80 kbps for the quiet violin
   sides, per the audit's size strategy).

     town            "Arkansaw Traveler" — Gilliland & Robertson, Victor
                     18956-B, rec. Jun 30 1922. Loop 66.5s.
     post_oak_ridge  "Cripple Creek" — Fiddlin' Powers & Family, Victor
                     matrix B-30597, rec. Aug 19 1924 (DAHR: instrumental
                     ensemble). Covers Post Oak Ridge + 5 biome-woods areas.
     white_stag_woods "Sallie Gooden" — A. C. (Eck) Robertson, Victor
                     18956-A, rec. Jun 30 1922. Covers White-Stag Woods +
                     the three bluff areas.
     under_karst     "Cluck Old Hen" — Fiddlin' Powers & Family, Edison
                     Diamond Disc 52083, matrix 10620, rec. Oct 6 1925.
                     Covers the four cave areas.
     drowned_shore   "First Waltz" — Marconi Brothers (accordion duet),
                     Columbia A2891, 1918; Auguste Durand, 1880s. Covers
                     Crooked River, Drowned Shore, Ferry Crossing.
   Batch 2:
     fog_caves       "Fifth Nocturne" (Leybach) — Maud Powell, violin,
                     Victor, 1917. Loop 32.9s.
     pine_churchyard "Ave Maria" (Schubert/Wilhelmj) — Mischa Elman,
                     violin, Victor, 1919. Loop 32.9s.
     burned_mill     "The Swan" (Saint-Saens) — Maud Powell, Victor, 1914.
                     Covers Burned Mill + Harthall Ruins. Loop 32.7s.
     wisp_bottoms    "The Smiler" (Wenrich) — Fred Van Eps, banjo, Edison
                     51514, rec. Feb 25 1925. Loop 31.8s.
     ilas_cabin      "Silver Threads Among the Gold" (Danks) — Maud
                     Powell, Victor, 1914. Loop 33.0s.
     cedar_glade     "Mississippi Sawyer" — Don Richardson, fiddle,
                     Columbia, rec. Apr 16 1916. Loop 33.7s.
     stillwater_hollow "Slavonic Cradle Song" (Neruda) — Maud Powell,
                     Monarch, 1904. Loop 30.0s.
     crossroads      "Southern Blues" (Ferera) — Ferera & Paaluhi, slide
                     guitars, Edison 51616, rec. Sep 4 1925. Covers The
                     Crossroads + Devil's Promenade. Loop 42.4s.
     howler_run      "Grey Eagle" — Uncle "Am" Stuart, fiddle, Vocalion,
                     rec. Jun 6 1924. Loop 36.6s.
     spanish_mine    "Largo" (Handel) — Maud Powell, Victor, 1916. Covers
                     The Spanish Mine, Sinkhole Country, Lead Camp.
                     Loop 66.8s.
     harthall_hearth "The Missouri Waltz" (Logan/Eppel) — Jaudas' Society
                     Orchestra, Edison, 1917. Loop 48.6s.
     boss            "Sugar in the Gourd" — Fiddlin' Powers & Family,
                     Edison Diamond Disc 52083, matrix 10623, rec.
                     Oct 7 1925 (same disc/session as Cluck Old Hen).
                     Loop 43.8s.
     ending          "Meditation" from Thais (Massenet) — Mischa Elman,
                     violin, HMV, 1917. Loop 42.1s. */
(function (root) {
  "use strict";
  var HV2 = root.HV = root.HV || {};
  if (HV2.MUSIC_SAMPLE == null) HV2.MUSIC_SAMPLE = true;
  var A = HV2.Audio;
  if (!A || !A.Theme) return;
  var Theme = A.Theme;

  var TRACKS = {
    town:             { url: "./music/arkansaw-traveler-yarrow.mp3", gain: 0.22 },
    post_oak_ridge:   { url: "./music/cripple-creek-post-oak.mp3",   gain: 0.22 },
    white_stag_woods: { url: "./music/sallie-gooden-white-stag.mp3", gain: 0.22 },
    under_karst:      { url: "./music/cluck-old-hen-karst.mp3",      gain: 0.22 },
    drowned_shore:    { url: "./music/first-waltz-drowned-shore.mp3", gain: 0.22 },
    fog_caves:        { url: "./music/fifth-nocturne-fog-caves.mp3", gain: 0.22 },
    pine_churchyard:  { url: "./music/ave-maria-pine-churchyard.mp3", gain: 0.22 },
    burned_mill:      { url: "./music/the-swan-burned-mill.mp3",      gain: 0.22 },
    wisp_bottoms:     { url: "./music/the-smiler-wisp-bottoms.mp3",  gain: 0.22 },
    ilas_cabin:       { url: "./music/silver-threads-ilas-cabin.mp3", gain: 0.22 },
    cedar_glade:      { url: "./music/mississippi-sawyer-cedar-glade.mp3", gain: 0.22 },
    stillwater_hollow:{ url: "./music/cradle-song-stillwater.mp3",   gain: 0.22 },
    crossroads:       { url: "./music/southern-blues-crossroads.mp3", gain: 0.22 },
    howler_run:       { url: "./music/grey-eagle-howler-run.mp3",    gain: 0.22 },
    spanish_mine:     { url: "./music/largo-spanish-mine.mp3",       gain: 0.22 },
    harthall_hearth:  { url: "./music/missouri-waltz-harthall.mp3",  gain: 0.22 },
    boss:             { url: "./music/sugar-in-the-gourd-boss.mp3",  gain: 0.22 },
    ending:           { url: "./music/meditation-ending.mp3",        gain: 0.22 }
  };

  var MS = HV2.MusicSample = {
    tracks: TRACKS,
    fadeSec: 1.4,
    _bufs: {},                // themeName -> AudioBuffer
    _loading: {},             // themeName -> bool
    _loadErr: {},             // themeName -> string
    _src: null,
    _srcTheme: null,          // themeName the live source is playing
    _deck: null,              // GainNode -> A.music
    _startedAt: 0,
    _ducked: false,

    _ctx: function () { return A.ctx || null; },

    _ensureDeck: function () {
      var ctx = this._ctx();
      if (!ctx || !A.music) return null;
      if (this._deck && this._deck.context === ctx) return this._deck;
      var g = ctx.createGain();
      g.gain.value = 0;
      g.connect(A.music);
      this._deck = g;
      return g;
    },

    _load: function (name) {
      var ctx = this._ctx();
      if (!ctx || this._bufs[name] || this._loading[name]) return;
      this._loading[name] = true;
      var self = this;
      fetch(TRACKS[name].url)
        .then(function (r) { if (!r.ok) throw new Error("http " + r.status); return r.arrayBuffer(); })
        .then(function (ab) { return ctx.decodeAudioData(ab); })
        .then(function (buf) { self._bufs[name] = buf; self._loading[name] = false; self.tick(); })
        .catch(function (e) { self._loadErr[name] = String(e && e.message || e); self._loading[name] = false; });
    },

    _start: function (name) {
      var ctx = this._ctx(), deck = this._ensureDeck();
      if (!ctx || !deck || !this._bufs[name] || this._src) return;
      var src = ctx.createBufferSource();
      src.buffer = this._bufs[name];
      src.loop = true;
      src.connect(deck);
      var t = ctx.currentTime;
      deck.gain.cancelScheduledValues(t);
      deck.gain.setValueAtTime(Math.max(1e-4, deck.gain.value), t);
      deck.gain.linearRampToValueAtTime(TRACKS[name].gain, t + this.fadeSec);
      src.start(t);
      this._src = src;
      this._srcTheme = name;
      this._startedAt = t;
    },

    _stop: function () {
      var ctx = this._ctx();
      if (!this._src) { this._srcTheme = null; return; }
      var src = this._src, deck = this._deck;
      this._src = null;
      this._srcTheme = null;
      if (ctx && deck) {
        var t = ctx.currentTime;
        try {
          deck.gain.cancelScheduledValues(t);
          deck.gain.setValueAtTime(Math.max(1e-4, deck.gain.value), t);
          deck.gain.linearRampToValueAtTime(1e-4, t + this.fadeSec);
          src.stop(t + this.fadeSec + 0.05);
        } catch (e) { try { src.stop(); } catch (e2) {} }
      } else { try { src.stop(); } catch (e) {} }
    },

    _duck: function (on) {
      var ctx = this._ctx();
      if (!ctx) return;
      var bus = Theme._busNode && Theme._busNode(ctx);
      if (!bus) return;
      if (on && !this._ducked) {
        this._ducked = true;
        Theme._fadeTo(bus, 1e-4, this.fadeSec);
      } else if (!on && this._ducked) {
        this._ducked = false;
        Theme._fadeTo(bus, 1, this.fadeSec);
      } else if (on && this._ducked) {
        // self-heal: a late synth bake can re-fade the bus up; keep it down
        if (bus.gain.value > 0.02) Theme._fadeTo(bus, 1e-4, 0.3);
      }
    },

    // The recording that should be playing right now, or null.
    _want: function () {
      if (HV2.MUSIC_SAMPLE === false) return null;
      if (!this._ctx() || !A.music) return null;
      if (A.muted || (A.volume != null && A.volume <= 0.001)) return null;
      var g = HV2.Game;
      if (g && g.mode === "rhythm") return null;
      var w = Theme.want;
      return (w && TRACKS[w]) ? w : null;
    },

    tick: function () {
      var want = this._want();
      if (want) {
        if (!this._bufs[want]) { this._load(want); this._duck(true); return; }
        if (this._srcTheme !== want) {
          if (this._src) this._stop();
          this._start(want);
        }
        this._duck(true);
      } else {
        if (this._src) this._stop();
        this._duck(false);
      }
    },

    debugInfo: function () {
      var ctx = this._ctx();
      var pos = null, wraps = 0, per = {};
      for (var k in TRACKS) {
        per[k] = {
          loaded: !!this._bufs[k],
          loading: !!this._loading[k],
          loadErr: this._loadErr[k] || null,
          bufferSec: this._bufs[k] ? +this._bufs[k].duration.toFixed(2) : null,
          playing: this._srcTheme === k && !!this._src
        };
      }
      if (this._src && this._srcTheme && this._bufs[this._srcTheme] && ctx) {
        var el = ctx.currentTime - this._startedAt;
        var dur = this._bufs[this._srcTheme].duration;
        pos = +(el % dur).toFixed(2);
        wraps = Math.floor(el / dur);
      }
      return {
        flag: HV2.MUSIC_SAMPLE !== false,
        want: Theme.want,
        activeTheme: this._srcTheme,
        playing: !!this._src,
        posSec: pos,
        wraps: wraps,
        ducked: this._ducked,
        tracks: per
      };
    }
  };

  var _sync = Theme.sync.bind(Theme);
  Theme.sync = function () {
    var r = _sync();
    try { MS.tick(); } catch (e) {}
    return r;
  };
  if (typeof setInterval === "function") {
    var iv = setInterval(function () { try { MS.tick(); } catch (e) {} }, 600);
    if (iv && iv.unref) iv.unref();
  }
  try { MS.tick(); } catch (e) {}
})(typeof window !== "undefined" ? window : globalThis);
