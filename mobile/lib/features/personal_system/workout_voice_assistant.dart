import 'dart:async';
import 'package:flutter/foundation.dart';
import 'package:flutter_tts/flutter_tts.dart';
import 'package:speech_to_text/speech_to_text.dart';
import 'personal_system_models.dart';

enum VoiceIntent {
  startWorkout,
  pauseWorkout,
  finishWorkout,
  nextExercise,
  prevExercise,
  logSet,
  logRepsWeight,
  startRest,
  addRest15,
  readSplit,
  readCooldown,
  formCue,
  swapExercise,
  statusReport,
  motivate,
  repeatLast,
  hydrate,
  tempoStart,
  tempoStop,
  askAi,
}

class ParsedVoiceCommand {
  final VoiceIntent intent;
  final int? reps;
  final double? weightKg;
  final String raw;

  const ParsedVoiceCommand({
    required this.intent,
    required this.raw,
    this.reps,
    this.weightKg,
  });
}

class WorkoutVoiceAssistant {
  final FlutterTts _tts = FlutterTts();
  final SpeechToText _stt = SpeechToText();

  bool _ttsReady = false;
  bool _sttReady = false;
  bool enabled = true;
  bool teluguMode = false;
  String _lastSpoken = '';
  double speechRate = 0.50;
  Timer? _tempoTimer;
  Timer? _plankTimer;
  int _tempoRep = 0;
  int _plankSec = 0;

  bool get isTempoRunning => _tempoTimer?.isActive ?? false;
  bool get isPlankRunning => _plankTimer?.isActive ?? false;
  int get currentTempoRep => _tempoRep;
  int get currentPlankSec => _plankSec;

  Future<void> ensureInit() async {
    if (!_ttsReady) {
      _ttsReady = true;
      await _applyLanguage();
      try {
        await _tts.setSpeechRate(0.49);
        await _tts.setPitch(1.0);
        await _tts.setVolume(1.0);
      } catch (_) {}
    }
  }

  Future<void> _applyLanguage() async {
    final lang = teluguMode ? 'te-IN' : 'en-IN';
    try {
      await _tts.setLanguage(lang);
    } catch (_) {
      try {
        await _tts.setLanguage('en-US');
      } catch (_) {}
    }
  }

  Future<void> setSpeechRate(double rate) async {
    speechRate = rate.clamp(0.35, 0.70);
    await ensureInit();
    try {
      await _tts.setSpeechRate(speechRate);
    } catch (_) {}
  }

  Future<void> setTeluguMode(bool v) async {
    teluguMode = v;
    await ensureInit();
    await _applyLanguage();
    await speak(v ? 'Telugu voice output is now active.' : 'English voice output is now active.');
  }

  Future<void> speak(String text, {bool interrupt = true}) async {
    if (!enabled || text.trim().isEmpty) return;
    _lastSpoken = text;
    await ensureInit();
    try {
      if (interrupt) await _tts.stop();
      await _tts.speak(text);
    } catch (_) {}
  }

  Future<void> repeatLast() async {
    if (_lastSpoken.isNotEmpty) {
      await speak(_lastSpoken);
    } else {
      await speak(teluguMode ? 'ఇంకా ఏ సమాచారం లేదు.' : 'Nothing to repeat yet.');
    }
  }

  Future<void> stopSpeaking() async {
    stopTempoCounter();
    stopPlankAudioTimer();
    try {
      await _tts.stop();
    } catch (_) {}
  }

  Future<void> speakBreathingAndPosture() async {
    await speak('Posture check! Pull shoulders back, brace your core, inhale for 3 seconds, and exhale steadily.');
  }

  Future<void> speakCircuitPreview(int dayNum, PersonalDayPlan day, int currentIdx) async {
    if (day.exercises.isEmpty) return;
    final cur = day.exercises[currentIdx.clamp(0, day.exercises.length - 1)];
    final next = currentIdx + 1 < day.exercises.length ? day.exercises[currentIdx + 1] : null;
    final nextTxt = next != null ? ' Next after this: ${next.name}, ${next.sets} sets of ${next.reps}.' : ' This is your final exercise.';
    await speak('Current exercise: ${cur.name}, ${cur.sets} sets of ${cur.reps}, rest ${cur.restSec} seconds.$nextTxt');
  }

  void startPlankAudioTimer({
    int targetSec = 30,
    required void Function(int secLeft) onTick,
    required VoidCallback onDone,
  }) {
    stopPlankAudioTimer();
    _plankSec = targetSec;
    speak('Plank hold started for $targetSec seconds. Keep hips level and breathe!');
    _plankTimer = Timer.periodic(const Duration(seconds: 1), (t) {
      _plankSec--;
      onTick(_plankSec);
      if (_plankSec == 15) {
        speak('Halfway there! 15 seconds left.', interrupt: false);
      } else if (_plankSec == 10) {
        speak('10 seconds left. Hold strong!', interrupt: false);
      } else if (_plankSec == 3 || _plankSec == 2 || _plankSec == 1) {
        speak('$_plankSec', interrupt: true);
      } else if (_plankSec <= 0) {
        t.cancel();
        speak('Plank complete! Great core hold.', interrupt: true);
        onDone();
      }
    });
  }

  void stopPlankAudioTimer() {
    _plankTimer?.cancel();
    _plankTimer = null;
  }

  Future<bool> startListening({
    required void Function(ParsedVoiceCommand cmd) onCommand,
    void Function(String partial)? onPartial,
    void Function(bool listening)? onListeningChanged,
    void Function(String error)? onError,
  }) async {
    try {
      if (!_sttReady) {
        _sttReady = await _stt.initialize(
          onStatus: (s) {
            if (s == 'done' || s == 'notListening') {
              onListeningChanged?.call(false);
            }
          },
          onError: (e) {
            onListeningChanged?.call(false);
            onError?.call(e.errorMsg);
          },
        );
      }
      if (!_sttReady) {
        onError?.call('Microphone permission or Speech service unavailable.');
        return false;
      }
      onListeningChanged?.call(true);
      await _stt.listen(
        localeId: teluguMode ? 'te_IN' : 'en_IN',
        listenFor: const Duration(seconds: 8),
        pauseFor: const Duration(seconds: 2),
        onResult: (res) {
          onPartial?.call(res.recognizedWords);
          if (res.finalResult && res.recognizedWords.trim().isNotEmpty) {
            onListeningChanged?.call(false);
            onCommand(parseCommand(res.recognizedWords));
          }
        },
      );
      return true;
    } catch (e) {
      onListeningChanged?.call(false);
      onError?.call(e.toString());
      return false;
    }
  }

  Future<void> stopListening() async {
    try {
      await _stt.stop();
    } catch (_) {}
  }

  static ParsedVoiceCommand parseCommand(String raw) {
    final lower = raw.toLowerCase().trim();

    // Extract reps / weights if spoken
    final repMatch = RegExp(r'(\d+)\s*(rep|reps|రెప్స్)').firstMatch(lower);
    final wtMatch = RegExp(r'(\d+(?:\.\d+)?)\s*(kg|kilo|kilos|కేజీ)').firstMatch(lower);
    if (repMatch != null || wtMatch != null) {
      return ParsedVoiceCommand(
        intent: VoiceIntent.logRepsWeight,
        raw: raw,
        reps: repMatch != null ? int.tryParse(repMatch.group(1)!) : null,
        weightKg: wtMatch != null ? double.tryParse(wtMatch.group(1)!) : null,
      );
    }

    if (lower.contains('stop tempo') || lower.contains('stop count') || lower.contains('లెక్కింపు ఆపు')) {
      return ParsedVoiceCommand(intent: VoiceIntent.tempoStop, raw: raw);
    }
    if (lower.contains('tempo') || lower.contains('count rep') || lower.contains('pace') || lower.contains('లెక్కించు')) {
      return ParsedVoiceCommand(intent: VoiceIntent.tempoStart, raw: raw);
    }
    if (lower.contains('plus 15') || lower.contains('add 15') || lower.contains('15 sec') || lower.contains('పదిహేను')) {
      return ParsedVoiceCommand(intent: VoiceIntent.addRest15, raw: raw);
    }
    if (lower.contains('form') || lower.contains('how to') || lower.contains('mistake') || lower.contains('ఫామ్')) {
      return ParsedVoiceCommand(intent: VoiceIntent.formCue, raw: raw);
    }
    if (lower.contains('swap') || lower.contains('easier') || lower.contains('harder') || lower.contains('మార్చు')) {
      return ParsedVoiceCommand(intent: VoiceIntent.swapExercise, raw: raw);
    }
    if (lower.contains('status') || lower.contains('score') || lower.contains('progress') || lower.contains('ప్రోగ్రెస్')) {
      return ParsedVoiceCommand(intent: VoiceIntent.statusReport, raw: raw);
    }
    if (lower.contains('motivat') || lower.contains('arise') || lower.contains('hype') || lower.contains('మోటివేషన్')) {
      return ParsedVoiceCommand(intent: VoiceIntent.motivate, raw: raw);
    }
    if (lower.contains('repeat') || lower.contains('again') || lower.contains('మళ్ళీ')) {
      return ParsedVoiceCommand(intent: VoiceIntent.repeatLast, raw: raw);
    }
    if (lower.contains('finish') || lower.contains('complete day') || lower.contains('end workout') || lower.contains('పూర్తి')) {
      return ParsedVoiceCommand(intent: VoiceIntent.finishWorkout, raw: raw);
    }
    if (lower.contains('pause') || lower.contains('stop timer') || lower.contains('hold') || lower.contains('ఆపు')) {
      return ParsedVoiceCommand(intent: VoiceIntent.pauseWorkout, raw: raw);
    }
    if (lower.contains('log set') || lower.contains('done set') || lower.contains('set done') || lower.contains('complete set') || lower.contains('సెట్')) {
      return ParsedVoiceCommand(intent: VoiceIntent.logSet, raw: raw);
    }
    if (lower.contains('next') || lower.contains('skip') || lower.contains('తరువాత')) {
      return ParsedVoiceCommand(intent: VoiceIntent.nextExercise, raw: raw);
    }
    if (lower.contains('prev') || lower.contains('back') || lower.contains('వెనక్కి')) {
      return ParsedVoiceCommand(intent: VoiceIntent.prevExercise, raw: raw);
    }
    if (lower.contains('rest') || lower.contains('timer') || lower.contains('విశ్రాంతి')) {
      return ParsedVoiceCommand(intent: VoiceIntent.startRest, raw: raw);
    }
    if (lower.contains('cool') || lower.contains('stretch') || lower.contains('స్ట్రెచ్')) {
      return ParsedVoiceCommand(intent: VoiceIntent.readCooldown, raw: raw);
    }
    if (lower.contains('split') || lower.contains('warm') || lower.contains('read') || lower.contains('చదువు')) {
      return ParsedVoiceCommand(intent: VoiceIntent.readSplit, raw: raw);
    }
    if (lower.contains('water') || lower.contains('hydrat') || lower.contains('drink') || lower.contains('నీరు')) {
      return ParsedVoiceCommand(intent: VoiceIntent.hydrate, raw: raw);
    }
    if (lower == 'start' || lower == 'begin' || lower == 'go' || lower.contains('start workout') || lower.contains('మొదలు')) {
      return ParsedVoiceCommand(intent: VoiceIntent.startWorkout, raw: raw);
    }

    // Any natural question or "ask/coach ..." routes directly to Pradeep's Gemini AI Coach!
    return ParsedVoiceCommand(intent: VoiceIntent.askAi, raw: raw);
  }

  // ==================== BILINGUAL GUIDED VOICE FLOWS ====================

  Future<void> speakPreWorkoutBrief(int dayNum, PersonalDayPlan day, int completedDays, int maxPushups) async {
    final firstEx = day.exercises.isNotEmpty ? day.exercises.first.name : 'workout';
    if (teluguMode) {
      await speak(
        'ప్రీ వర్కౌట్ చెక్-ఇన్! ఈ రోజు డే $dayNum, ${day.title}. '
        'మీరు ఇప్పటివరకు $completedDays రోజులు పూర్తి చేశారు. '
        'మొదటి వ్యాయామం $firstEx. నీరు తాగి సిద్ధంగా ఉండండి!',
      );
    } else {
      await speak(
        'Pre-workout check-in! Today is Day $dayNum, ${day.title}. '
        'You have $completedDays days completed and a pushup P R of $maxPushups. '
        'First exercise is $firstEx. Hydrate, lock in your posture, and say start when ready.',
      );
    }
  }

  Future<void> speakDailySplitAndWarmup(int dayNum, PersonalDayPlan day) async {
    final exList = day.exercises.map((e) => '${e.name}, ${e.sets} sets of ${e.reps}').join('. ');
    final wu = day.warmup.take(3).join(', ');
    if (teluguMode) {
      await speak('డే $dayNum స్ప్లిట్: ${day.title}. వార్మ్ అప్: $wu. ప్రధాన వ్యాయామాలు: $exList.');
    } else {
      await speak('Day $dayNum split: ${day.title}. Focus: ${day.focus}. Warm up with: $wu. Main exercises: $exList.');
    }
  }

  Future<void> speakCooldownAndStretch(List<String> cooldown) async {
    if (teluguMode) {
      await speak('కూల్ డౌన్ మరియు స్ట్రెచింగ్: ${cooldown.join(', ')}. లోతుగా శ్వాస తీసుకొని నీరు తాగండి.');
    } else {
      await speak('Cooldown and stretch reminder: ${cooldown.join(', ')}. Breathe deep for 60 seconds and drink water.');
    }
  }

  Future<void> speakRestAndNextExercise(int restSec, String? nextExerciseName) async {
    if (teluguMode) {
      final nextCue = nextExerciseName != null ? ' తదుపరి వ్యాయామం: $nextExerciseName.' : '';
      await speak('సెట్ పూర్తయింది! $restSec సెకన్లు విశ్రాంతి తీసుకోండి.$nextCue');
    } else {
      final nextCue = nextExerciseName != null ? ' Next up: $nextExerciseName.' : '';
      await speak('Set logged! Rest for $restSec seconds.$nextCue');
    }
  }

  Future<void> speakRestCountdownTick(int secLeft) async {
    if (secLeft == 10) {
      await speak(teluguMode ? 'పది సెకన్లు మాత్రమే ఉన్నాయి. సిద్ధంగా ఉండండి.' : '10 seconds left. Get into position.', interrupt: false);
    } else if (secLeft == 3 || secLeft == 2 || secLeft == 1) {
      await speak('$secLeft', interrupt: true);
    } else if (secLeft == 0) {
      await speak(teluguMode ? 'విశ్రాంతి సమయం ముగిసింది! తదుపరి సెట్ మొదలుపెట్టండి.' : 'Rest complete! Begin your next set.', interrupt: true);
    }
  }

  Future<void> speakPrCallout(String metric, int newValue) async {
    if (teluguMode) {
      await speak('కొత్త పర్సనల్ రికార్డ్! $metric $newValue కి చేరుకుంది! అద్భుతం!');
    } else {
      await speak('New Personal Record! $metric reached $newValue! Incredible progress.');
    }
  }

  Future<void> speakHydrationReminder() async {
    if (teluguMode) {
      await speak('హైడ్రేషన్ రిమైండర్! రెండు గుక్కల నీరు తాగి భుజాలు నిటారుగా ఉంచండి.');
    } else {
      await speak('Hydration and posture check! Drink two sips of water and roll your shoulders back.');
    }
  }

  Future<void> speakFormCue(String exName, String cue, String avoid, String fix) async {
    if (teluguMode) {
      await speak('$exName ఫామ్ సూచన: $cue. జాగ్రత్త: $avoid. సరిదిద్దుకోండి: $fix.');
    } else {
      await speak('$exName form cue: $cue. Avoid: $avoid. Fix: $fix.');
    }
  }

  Future<void> speakStatusReport(int doneSets, int totalSets, int kcal, int aiRemaining) async {
    if (teluguMode) {
      await speak('మీ ప్రోగ్రెస్: $totalSets లో $doneSets సెట్స్ పూర్తయ్యాయి, సుమారు $kcal కేలరీలు. ఈ రోజు $aiRemaining AI ప్రశ్నలు మిగిలి ఉన్నాయి.');
    } else {
      await speak('Status update: $doneSets of $totalSets sets complete, around $kcal calories burned, and $aiRemaining AI coach queries left today.');
    }
  }

  Future<void> speakMotivation() async {
    if (teluguMode) {
      await speak('అరైజ్ హంటర్! ఈ ఒక్క సెట్ మిమ్మల్ని 55 కేజీల లక్ష్యానికి మరింత దగ్గర చేస్తుంది. ఆపకండి!');
    } else {
      await speak('Arise, Hunter! Every clean rep builds your 55 kilogram frame. Stay disciplined and finish strong!');
    }
  }

  Future<void> speakPostWorkoutSummary(int dayNum, PersonalDayPlan day, int doneSets, int kcal, int xp) async {
    if (teluguMode) {
      await speak('వర్కౌట్ పూర్తయింది! డే $dayNum లో $doneSets సెట్స్, $kcal కేలరీలు మరియు $xp ఎక్స్‌పీ సాధించారు. మంచి ప్రోటీన్ ఆహారం తీసుకోండి!');
    } else {
      await speak(
        'Workout complete! Great job finishing Day $dayNum, ${day.title}. '
        'You completed $doneSets sets, burned around $kcal calories, and earned $xp X P. '
        'Stretch well and hit your post-workout protein meal.',
      );
    }
  }

  static const List<String> _teNumbers = [
    'ఒకటి', 'రెండు', 'మూడు', 'నాలుగు', 'ఐదు',
    'ఆరు', 'ఏడు', 'ఎనిమిది', 'తొమ్మిది', 'పది',
    'పదకొండు', 'పన్నెండు',
  ];

  void startTempoCounter({
    int targetReps = 10,
    int cadenceMs = 2400,
    required void Function(int rep) onRepTick,
    required VoidCallback onDone,
  }) {
    stopTempoCounter();
    _tempoRep = 0;
    speak(teluguMode ? 'టెంపో కౌంటర్ మొదలైంది. $targetReps రెప్స్.' : 'Tempo counter started. Controlled pace, $targetReps reps.');
    _tempoTimer = Timer.periodic(Duration(milliseconds: cadenceMs), (t) {
      _tempoRep++;
      onRepTick(_tempoRep);
      final spokenNum = teluguMode && _tempoRep <= _teNumbers.length ? _teNumbers[_tempoRep - 1] : '$_tempoRep';
      if (_tempoRep >= targetReps) {
        t.cancel();
        speak(teluguMode ? '$spokenNum! అద్భుతమైన సెట్!' : '$spokenNum! Great set!', interrupt: true);
        onDone();
      } else {
        speak(spokenNum, interrupt: true);
      }
    });
  }

  void stopTempoCounter() {
    _tempoTimer?.cancel();
    _tempoTimer = null;
  }

  void dispose() {
    _tempoTimer?.cancel();
    _plankTimer?.cancel();
    try {
      _tts.stop();
      _stt.stop();
    } catch (_) {}
  }
}
