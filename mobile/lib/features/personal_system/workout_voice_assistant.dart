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
  readSplit,
  readCooldown,
  hydrate,
  tempoStart,
  tempoStop,
  unknown,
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
  Timer? _tempoTimer;
  int _tempoRep = 0;

  bool get isTempoRunning => _tempoTimer?.isActive ?? false;
  int get currentTempoRep => _tempoRep;

  Future<void> ensureInit() async {
    if (!_ttsReady) {
      _ttsReady = true;
      try {
        await _tts.setLanguage('en-IN');
      } catch (_) {
        try {
          await _tts.setLanguage('en-US');
        } catch (_) {}
      }
      try {
        await _tts.setSpeechRate(0.50);
        await _tts.setPitch(1.0);
        await _tts.setVolume(1.0);
      } catch (_) {}
    }
  }

  Future<void> speak(String text, {bool interrupt = true}) async {
    if (!enabled || text.trim().isEmpty) return;
    await ensureInit();
    try {
      if (interrupt) await _tts.stop();
      await _tts.speak(text);
    } catch (_) {}
  }

  Future<void> stopSpeaking() async {
    stopTempoCounter();
    try {
      await _tts.stop();
    } catch (_) {}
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
        listenFor: const Duration(seconds: 7),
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
    final repMatch = RegExp(r'(\d+)\s*(rep|reps)').firstMatch(lower);
    final wtMatch = RegExp(r'(\d+(?:\.\d+)?)\s*(kg|kilo|kilos|lbs)').firstMatch(lower);
    if (repMatch != null || wtMatch != null) {
      return ParsedVoiceCommand(
        intent: VoiceIntent.logRepsWeight,
        raw: raw,
        reps: repMatch != null ? int.tryParse(repMatch.group(1)!) : null,
        weightKg: wtMatch != null ? double.tryParse(wtMatch.group(1)!) : null,
      );
    }

    if (lower.contains('stop tempo') || lower.contains('stop count')) {
      return ParsedVoiceCommand(intent: VoiceIntent.tempoStop, raw: raw);
    }
    if (lower.contains('tempo') || lower.contains('count rep') || lower.contains('pace')) {
      return ParsedVoiceCommand(intent: VoiceIntent.tempoStart, raw: raw);
    }
    if (lower.contains('finish') || lower.contains('complete day') || lower.contains('end workout')) {
      return ParsedVoiceCommand(intent: VoiceIntent.finishWorkout, raw: raw);
    }
    if (lower.contains('pause') || lower.contains('stop timer') || lower.contains('hold')) {
      return ParsedVoiceCommand(intent: VoiceIntent.pauseWorkout, raw: raw);
    }
    if (lower.contains('log set') || lower.contains('done set') || lower.contains('set done') || lower.contains('complete set')) {
      return ParsedVoiceCommand(intent: VoiceIntent.logSet, raw: raw);
    }
    if (lower.contains('next') || lower.contains('skip')) {
      return ParsedVoiceCommand(intent: VoiceIntent.nextExercise, raw: raw);
    }
    if (lower.contains('prev') || lower.contains('back')) {
      return ParsedVoiceCommand(intent: VoiceIntent.prevExercise, raw: raw);
    }
    if (lower.contains('rest') || lower.contains('timer')) {
      return ParsedVoiceCommand(intent: VoiceIntent.startRest, raw: raw);
    }
    if (lower.contains('cool') || lower.contains('stretch')) {
      return ParsedVoiceCommand(intent: VoiceIntent.readCooldown, raw: raw);
    }
    if (lower.contains('split') || lower.contains('warm') || lower.contains('read')) {
      return ParsedVoiceCommand(intent: VoiceIntent.readSplit, raw: raw);
    }
    if (lower.contains('water') || lower.contains('hydrat') || lower.contains('drink')) {
      return ParsedVoiceCommand(intent: VoiceIntent.hydrate, raw: raw);
    }
    if (lower.contains('start') || lower.contains('begin') || lower.contains('go')) {
      return ParsedVoiceCommand(intent: VoiceIntent.startWorkout, raw: raw);
    }
    return ParsedVoiceCommand(intent: VoiceIntent.unknown, raw: raw);
  }

  // ==================== GUIDED VOICE FLOWS ====================

  Future<void> speakPreWorkoutBrief(int dayNum, PersonalDayPlan day, int completedDays, int maxPushups) async {
    final firstEx = day.exercises.isNotEmpty ? day.exercises.first.name : 'your session';
    await speak(
      'Pre-workout check-in! Today is Day $dayNum, ${day.title}. '
      'You have $completedDays days completed and a pushup P R of $maxPushups. '
      'First exercise is $firstEx. Hydrate, lock in your posture, and say start when ready.',
    );
  }

  Future<void> speakDailySplitAndWarmup(int dayNum, PersonalDayPlan day) async {
    final exList = day.exercises.map((e) => '${e.name}, ${e.sets} sets of ${e.reps}').join('. ');
    final wu = day.warmup.take(3).join(', ');
    await speak(
      'Day $dayNum split: ${day.title}. Focus: ${day.focus}. '
      'Warm up with: $wu. '
      'Main exercises: $exList.',
    );
  }

  Future<void> speakCooldownAndStretch(List<String> cooldown) async {
    await speak(
      'Cooldown and stretch reminder: ${cooldown.join(', ')}. '
      'Breathe deep for 60 seconds and drink 250 milliliters of water.',
    );
  }

  Future<void> speakRestAndNextExercise(int restSec, String? nextExerciseName) async {
    final nextCue = nextExerciseName != null ? ' Next up: $nextExerciseName.' : '';
    await speak('Set logged! Rest for $restSec seconds.$nextCue');
  }

  Future<void> speakRestCountdownTick(int secLeft) async {
    if (secLeft == 10) {
      await speak('10 seconds left. Get into position.', interrupt: false);
    } else if (secLeft == 3 || secLeft == 2 || secLeft == 1) {
      await speak('$secLeft', interrupt: true);
    } else if (secLeft == 0) {
      await speak('Rest complete! Begin your next set.', interrupt: true);
    }
  }

  Future<void> speakPrCallout(String metric, int newValue) async {
    await speak('New Personal Record! $metric reached $newValue! Incredible progress.');
  }

  Future<void> speakHydrationReminder() async {
    await speak('Hydration and posture check! Drink two sips of water and roll your shoulders back.');
  }

  Future<void> speakPostWorkoutSummary(int dayNum, PersonalDayPlan day, int doneSets, int kcal, int xp) async {
    await speak(
      'Workout complete! Great job finishing Day $dayNum, ${day.title}. '
      'You completed $doneSets sets, burned around $kcal calories, and earned $xp X P. '
      'Stretch well and hit your post-workout protein meal.',
    );
  }

  void startTempoCounter({
    int targetReps = 10,
    int cadenceMs = 2400,
    required void Function(int rep) onRepTick,
    required VoidCallback onDone,
  }) {
    stopTempoCounter();
    _tempoRep = 0;
    speak('Tempo counter started. Controlled pace, $targetReps reps.');
    _tempoTimer = Timer.periodic(Duration(milliseconds: cadenceMs), (t) {
      _tempoRep++;
      onRepTick(_tempoRep);
      if (_tempoRep >= targetReps) {
        t.cancel();
        speak('$_tempoRep! Great set!', interrupt: true);
        onDone();
      } else {
        speak('$_tempoRep', interrupt: true);
      }
    });
  }

  void stopTempoCounter() {
    _tempoTimer?.cancel();
    _tempoTimer = null;
  }

  void dispose() {
    _tempoTimer?.cancel();
    try {
      _tts.stop();
      _stt.stop();
    } catch (_) {}
  }
}
