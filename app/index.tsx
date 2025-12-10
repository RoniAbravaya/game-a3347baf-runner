import React, { useState, useEffect } from 'react';
import { StatusBar } from 'expo-status-bar';
import AsyncStorage from '@react-native-async-storage/async-storage';
import MenuScreen from './screens/MenuScreen';
import GameScreen from './screens/GameScreen';
import ShopScreen from './screens/ShopScreen';

type Screen = 'menu' | 'game' | 'shop';

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<Screen>('menu');
  const [currentLevelId, setCurrentLevelId] = useState<number>(1);
  const [coins, setCoins] = useState<number>(0);
  const [lives, setLives] = useState<number>(5);

  // Load saved game data on app start
  useEffect(() => {
    loadGameData();
  }, []);

  const loadGameData = async () => {
    try {
      const savedCoins = await AsyncStorage.getItem('coins');
      const savedLives = await AsyncStorage.getItem('lives');
      
      if (savedCoins !== null) {
        setCoins(parseInt(savedCoins, 10));
      }
      if (savedLives !== null) {
        setLives(parseInt(savedLives, 10));
      }
    } catch (error) {
      console.log('Error loading game data:', error);
    }
  };

  const saveGameData = async (newCoins: number, newLives: number) => {
    try {
      await AsyncStorage.setItem('coins', newCoins.toString());
      await AsyncStorage.setItem('lives', newLives.toString());
    } catch (error) {
      console.log('Error saving game data:', error);
    }
  };

  const handleStartGame = (level: number) => {
    setCurrentLevelId(level);
    setCurrentScreen('game');
  };

  const handleOpenShop = () => {
    setCurrentScreen('shop');
  };

  const handleLevelComplete = () => {
    // Award coins for completing level
    const newCoins = coins + 50;
    setCoins(newCoins);
    saveGameData(newCoins, lives);
    setCurrentScreen('menu');
  };

  const handleGameOver = () => {
    // Reduce lives on game over
    const newLives = Math.max(0, lives - 1);
    setLives(newLives);
    saveGameData(coins, newLives);
    setCurrentScreen('menu');
  };

  const handleExitGame = () => {
    setCurrentScreen('menu');
  };

  const handleCloseShop = () => {
    setCurrentScreen('menu');
  };

  if (currentScreen === 'game') {
    return (
      <>
        <StatusBar style="light" />
        <GameScreen
          levelId={currentLevelId}
          onLevelComplete={handleLevelComplete}
          onGameOver={handleGameOver}
          onExit={handleExitGame}
        />
      </>
    );
  }

  if (currentScreen === 'shop') {
    return (
      <>
        <StatusBar style="light" />
        <ShopScreen onClose={handleCloseShop} />
      </>
    );
  }

  return (
    <>
      <StatusBar style="light" />
      <MenuScreen
        onStartGame={handleStartGame}
        onOpenShop={handleOpenShop}
      />
    </>
  );
}