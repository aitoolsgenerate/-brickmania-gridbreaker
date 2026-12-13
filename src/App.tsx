import { useCallback, useEffect, useState } from 'react';
import { GameView } from './components/GameView';
import { HowToPlayModal } from './components/HowToPlayModal';
import { LevelSelectModal } from './components/LevelSelectModal';
import { MenuScreen } from './components/MenuScreen';
import { SettingsModal } from './components/SettingsModal';
import type {
  GameHudSnapshot,
  GameScreen,
  GameSettings,
  ProgressData,
} from './types/game';
import { arcadeAudio } from './utils/audio';
import {
  loadProgress,
  loadSettings,
  resetProgressStorage,
  saveProgress,
  saveSettings,
} from './utils/storage';

export default function App() {
  const [screen, setScreen] = useState<GameScreen>('MAIN_MENU');
  const [selectedLevel, setSelectedLevel] = useState<number>(1);
  const [progress, setProgress] = useState<ProgressData>(() => loadProgress());
  const [settings, setSettings] = useState<GameSettings>(() => loadSettings());

  const [showLevelSelect, setShowLevelSelect] = useState(false);
  const [showHowToPlay, setShowHowToPlay] = useState(false);
  const [showSettings, setShowSettings] = useState(false);

  // Sync audio preferences with Web Audio synthesizer
  useEffect(() => {
    arcadeAudio.setSoundEnabled(settings.soundEnabled);
    arcadeAudio.setMusicEnabled(settings.musicEnabled);
  }, [settings.soundEnabled, settings.musicEnabled]);

  const handleUpdateSettings = useCallback((next: GameSettings) => {
    arcadeAudio.unlock();
    setSettings(next);
    saveSettings(next);
  }, []);

  const handleToggleSound = useCallback(() => {
    arcadeAudio.unlock();
    setSettings((prev) => {
      const next = { ...prev, soundEnabled: !prev.soundEnabled };
      saveSettings(next);
      return next;
    });
  }, []);

  const handleStartGame = useCallback(
    (levelNumber?: number) => {
      arcadeAudio.unlock();
      const target = levelNumber ?? progress.unlockedLevel;
      setSelectedLevel(target);
      setShowLevelSelect(false);
      setScreen('PLAYING');
    },
    [progress.unlockedLevel]
  );

  const handleHighScoreUpdate = useCallback((score: number) => {
    setProgress((prev) => {
      if (score <= prev.highScore) return prev;
      const next: ProgressData = { ...prev, highScore: score };
      saveProgress(next);
      return next;
    });
  }, []);

  const handleLevelComplete = useCallback((snapshot: GameHudSnapshot) => {
    setProgress((prev) => {
      const prevLevelBest = prev.levelBestScores[snapshot.level] ?? 0;
      const completedSet = new Set(prev.completedLevels);
      completedSet.add(snapshot.level);

      const next: ProgressData = {
        highScore: Math.max(prev.highScore, snapshot.score),
        unlockedLevel: Math.max(prev.unlockedLevel, snapshot.level + 1),
        levelBestScores: {
          ...prev.levelBestScores,
          [snapshot.level]: Math.max(prevLevelBest, snapshot.levelScore),
        },
        completedLevels: Array.from(completedSet).sort((a, b) => a - b),
      };
      saveProgress(next);
      return next;
    });
    setScreen('LEVEL_COMPLETE');
  }, []);

  const handleGameOver = useCallback((snapshot: GameHudSnapshot) => {
    setProgress((prev) => {
      const prevLevelBest = prev.levelBestScores[snapshot.level] ?? 0;
      const next: ProgressData = {
        ...prev,
        highScore: Math.max(prev.highScore, snapshot.score),
        levelBestScores: {
          ...prev.levelBestScores,
          [snapshot.level]: Math.max(prevLevelBest, snapshot.levelScore),
        },
      };
      saveProgress(next);
      return next;
    });
    setScreen('GAME_OVER');
  }, []);

  const handleResetProgress = useCallback(() => {
    const fresh = resetProgressStorage();
    setProgress(fresh);
    setSelectedLevel(1);
  }, []);

  return (
    <>
      {screen === 'MAIN_MENU' ? (
        <MenuScreen
          progress={progress}
          soundEnabled={settings.soundEnabled}
          onPlayGame={handleStartGame}
          onOpenLevelSelect={() => setShowLevelSelect(true)}
          onOpenHowToPlay={() => setShowHowToPlay(true)}
          onOpenSettings={() => setShowSettings(true)}
          onToggleSound={handleToggleSound}
        />
      ) : (
        <GameView
          initialLevel={selectedLevel}
          highScore={progress.highScore}
          settings={settings}
          screen={screen}
          onChangeScreen={(next) => setScreen(next)}
          onLevelComplete={handleLevelComplete}
          onGameOver={handleGameOver}
          onHighScoreUpdate={handleHighScoreUpdate}
          onToggleSound={handleToggleSound}
          onOpenSettings={() => setShowSettings(true)}
          onExitToMenu={() => setScreen('MAIN_MENU')}
        />
      )}

      {showLevelSelect && (
        <LevelSelectModal
          progress={progress}
          onSelectLevel={(lvl) => handleStartGame(lvl)}
          onClose={() => setShowLevelSelect(false)}
        />
      )}

      {showHowToPlay && (
        <HowToPlayModal onClose={() => setShowHowToPlay(false)} />
      )}

      {showSettings && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={handleUpdateSettings}
          onResetProgress={handleResetProgress}
          onClose={() => setShowSettings(false)}
        />
      )}
    </>
  );
}
